// Serveur Next.js + WebSocket : relie l'écran enquêteur et l'écran prospect.
// Lancé directement par Node (types retirés à la volée) : `pnpm dev`.
import { createHash } from "node:crypto"
import * as http from "node:http"
import { createServer, type IncomingMessage } from "node:http"
import path from "node:path"

import Database from "better-sqlite3"
import next from "next"
import { WebSocketServer, type WebSocket } from "ws"

import type {
  PresentationState,
  PresenterMessage,
  ScreenRole,
  ServerMessage,
} from "./lib/presentation/protocol"

const dev =
  process.env.NODE_ENV !== "production" && !process.argv.includes("--prod")
if (!dev) Object.assign(process.env, { NODE_ENV: "production" })

const proxy = ["HTTPS_PROXY", "https_proxy", "HTTP_PROXY", "http_proxy"].some(
  (name) => process.env[name]
)
if (proxy) {
  const { setGlobalProxyFromEnv } = http as {
    setGlobalProxyFromEnv?: () => void
  }
  if (setGlobalProxyFromEnv) setGlobalProxyFromEnv()
  else
    console.warn(
      "Proxy défini mais ignoré par cette version de Node : passez à Node 24, ou lancez avec NODE_USE_ENV_PROXY=1"
    )
}

const port = Number(process.env.PORT) || 3000
// Local par défaut : l'app contient des données prospects sans authentification
const hostname = process.env.HOST || "localhost"

// Doit correspondre à SESSION_COOKIE (lib/auth/constants.ts)
const SESSION_COOKIE = "kennelo_session"
let sessionDb: Database.Database | null = null

/** Le WebSocket ne passe pas par Next : vérifie ici la session du cookie */
function hasValidSession(req: IncomingMessage) {
  const token = req.headers.cookie
    ?.split(";")
    .map((part) => part.trim().split("="))
    .find(([name]) => name === SESSION_COOKIE)?.[1]
  if (!token) return false
  try {
    // Lecture seule : la base et ses tables sont créées par l'app Next
    const dataDir = process.env.DATA_DIR || path.join(process.cwd(), "data")
    sessionDb ??= new Database(path.join(dataDir, "kennelo.db"), {
      readonly: true,
      fileMustExist: true,
    })
    const row = sessionDb
      .prepare(
        `select 1 from sessions s join users u on u.id = s.user_id
         where s.id = ? and s.expires_at > ? and u.status = 'active'`
      )
      .get(
        createHash("sha256").update(decodeURIComponent(token)).digest("hex"),
        Date.now()
      )
    return row !== undefined
  } catch {
    return false
  }
}

type Room = {
  state: PresentationState | null
  presenters: Set<WebSocket>
  screens: Set<WebSocket>
}

const rooms = new Map<string, Room>()

function getRoom(id: string) {
  let room = rooms.get(id)
  if (!room) {
    room = { state: null, presenters: new Set(), screens: new Set() }
    rooms.set(id, room)
  }
  return room
}

function send(ws: WebSocket, message: ServerMessage) {
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(message))
}

function broadcastPeers(room: Room) {
  for (const presenter of room.presenters) {
    send(presenter, { type: "peers", screens: room.screens.size })
  }
}

function isPresenterMessage(value: unknown): value is PresenterMessage {
  const message = value as PresenterMessage | null
  return (
    message?.type === "state" &&
    typeof message.state === "object" &&
    typeof message.state?.view?.kind === "string" &&
    typeof message.state.blackout === "boolean"
  )
}

function join(ws: WebSocket, roomId: string, role: ScreenRole) {
  const room = getRoom(roomId)

  if (role === "screen") {
    room.screens.add(ws)
    send(ws, { type: "state", state: room.state })
  } else {
    room.presenters.add(ws)
  }
  broadcastPeers(room)

  ws.on("message", (data) => {
    if (role !== "presenter") return
    let message: unknown
    try {
      message = JSON.parse(String(data))
    } catch {
      return
    }
    if (!isPresenterMessage(message)) return
    room.state = message.state
    for (const screen of room.screens)
      send(screen, { type: "state", state: room.state })
  })

  ws.on("close", () => {
    room.screens.delete(ws)
    room.presenters.delete(ws)
    if (room.screens.size === 0 && room.presenters.size === 0)
      rooms.delete(roomId)
    else broadcastPeers(room)
  })
}

const app = next({ dev, hostname, port })
const handle = app.getRequestHandler()
await app.prepare()
const handleNextUpgrade = app.getUpgradeHandler()

const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 })

const server = createServer((req, res) => {
  void handle(req, res)
})

server.on("upgrade", (req, socket, head) => {
  const url = new URL(
    req.url ?? "/",
    `http://${req.headers.host ?? "localhost"}`
  )
  // Doit correspondre à WS_PATH (import de type seulement côté serveur)
  if (url.pathname !== "/ws") {
    // HMR et autres upgrades internes de Next
    void handleNextUpgrade(req, socket, head)
    return
  }

  const roomId = url.searchParams.get("room") ?? ""
  const role = url.searchParams.get("role")
  if (
    !/^[\w-]{1,64}$/.test(roomId) ||
    (role !== "presenter" && role !== "screen") ||
    !hasValidSession(req)
  ) {
    socket.destroy()
    return
  }
  wss.handleUpgrade(req, socket, head, (ws) => join(ws, roomId, role))
})

server.listen(port, hostname, () => {
  console.log(
    `> Kennelo prêt sur http://${hostname}:${port} (${dev ? "dev" : "production"})`
  )
})
