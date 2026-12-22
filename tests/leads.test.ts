// POST /api/leads, contre l'app construite : `pnpm build`, puis `pnpm test`.
// Lance deux serveurs de production sur une base temporaire : l'un avec le
// secret, l'autre sans. Runner de test intégré à Node (node:test).
import assert from "node:assert/strict"
import { spawn, type ChildProcess } from "node:child_process"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { after, before, test } from "node:test"

import Database from "better-sqlite3"

const SECRET = "test-secret-not-for-production"
// Doivent correspondre à lib/leads/rate-limit.ts
const MAX_PER_VISITOR = 20
const MAX_REJECTED = 30

type Server = { url: string; dataDir: string; process: ChildProcess }
const servers: Server[] = []

async function startServer(port: number, secret: string | null) {
  const dataDir = mkdtempSync(path.join(tmpdir(), "kennelo-leads-"))
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    HOST: "127.0.0.1",
    PORT: String(port),
    DATA_DIR: dataDir,
  }
  delete env.LEADS_INGEST_SECRET
  if (secret) env.LEADS_INGEST_SECRET = secret
  const child = spawn(process.execPath, ["server.ts", "--prod"], {
    env,
    stdio: "ignore",
  })
  const server = { url: `http://127.0.0.1:${port}`, dataDir, process: child }
  servers.push(server)

  const deadline = Date.now() + 60_000
  while (Date.now() < deadline) {
    try {
      await fetch(`${server.url}/login`)
      return server
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 250))
    }
  }
  throw new Error(`Le serveur du port ${port} n'a pas démarré`)
}

let app: Server
let unconfigured: Server

before(async () => {
  ;[app, unconfigured] = await Promise.all([
    startServer(3901, SECRET),
    startServer(3902, null),
  ])
})

after(() => {
  for (const server of servers) {
    server.process.kill()
    rmSync(server.dataDir, { recursive: true, force: true })
  }
})

const lead = {
  name: "Jeanne Martin",
  organization: "Pension des Lilas",
  activity: "boarding",
  sites: "2-10",
  email: "jeanne@pension-des-lilas.example",
  phone: "06 12 34 56 78",
  message: "Les plannings du week-end.",
  locale: "fr",
}

// Appels sans secret valide envoyés au serveur `app`, tous tests confondus
let rejected = 0

function send(
  server: Server,
  body: unknown,
  { secret = SECRET, visitorIp = "198.51.100.1" } = {}
) {
  if (server === app && secret !== SECRET) rejected++
  return fetch(`${server.url}/api/leads`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${secret}`,
      // Posé par la Server Action de la landing
      "X-Visitor-IP": visitorIp,
    },
    body: JSON.stringify(body),
  })
}

test("401 sans le bon secret", async () => {
  const response = await send(app, lead, { secret: "wrong" })
  assert.equal(response.status, 401)
})

test("400 si un champ est invalide", async () => {
  const response = await send(app, { ...lead, name: " ", email: "jeanne" })
  assert.equal(response.status, 400)
  const { errors } = await response.json()
  assert.ok(errors.name)
  assert.ok(errors.email)
})

test("201 : prospect, contact et note créés", async () => {
  const response = await send(app, lead)
  assert.equal(response.status, 201)
  const { prospectId, duplicate } = await response.json()
  assert.equal(duplicate, false)

  const db = new Database(path.join(app.dataDir, "kennelo.db"), {
    readonly: true,
  })
  const prospect = db
    .prepare("select establishment, source from prospects where id = ?")
    .get(prospectId)
  assert.deepEqual(prospect, {
    establishment: "Pension des Lilas",
    source: "landing",
  })
  const contact = db
    .prepare("select name, email, phone from contacts where prospect_id = ?")
    .all(prospectId)
  assert.deepEqual(contact, [
    {
      name: "Jeanne Martin",
      email: "jeanne@pension-des-lilas.example",
      phone: "06 12 34 56 78",
    },
  ])
  const notes = db
    .prepare(
      "select content, done_at from activities where prospect_id = ? and type = 'note'"
    )
    .all(prospectId) as { content: string; done_at: number | null }[]
  db.close()
  assert.equal(notes.length, 1)
  assert.ok(notes[0].done_at)
  for (const part of [
    "Activité : Pension",
    "Établissements : 2 à 10",
    "Langue : fr",
    "Les plannings du week-end.",
  ])
    assert.ok(notes[0].content.includes(part), part)
})

test("200 : même e-mail, la note s'ajoute à la fiche existante", async () => {
  const first = await (await send(app, lead)).json()
  const response = await send(app, {
    ...lead,
    email: "Jeanne@Pension-des-Lilas.example",
    message: "Deuxième demande.",
    locale: "es",
  })
  assert.equal(response.status, 200)
  const { prospectId, duplicate } = await response.json()
  assert.equal(duplicate, true)
  assert.equal(prospectId, first.prospectId)

  const db = new Database(path.join(app.dataDir, "kennelo.db"), {
    readonly: true,
  })
  const counts = db
    .prepare(
      `select (select count(*) from prospects) as prospects,
              (select count(*) from contacts) as contacts,
              (select count(*) from activities where prospect_id = ?) as notes`
    )
    .get(prospectId)
  db.close()
  // 1 fiche, 1 contact, 3 notes : celle du test 201 et les deux d'ici
  assert.deepEqual(counts, { prospects: 1, contacts: 1, notes: 3 })
})

test("429 au-delà de la limite par visiteur, les autres visiteurs passent", async () => {
  const visitorIp = "203.0.113.50"
  // Corps invalide : compté sans rien créer
  for (let i = 0; i < MAX_PER_VISITOR; i++) {
    const response = await send(app, {}, { visitorIp })
    assert.equal(response.status, 400)
  }
  const blocked = await send(app, {}, { visitorIp })
  assert.equal(blocked.status, 429)
  assert.ok(Number(blocked.headers.get("retry-after")) > 0)

  const other = await send(app, {}, { visitorIp: "203.0.113.51" })
  assert.equal(other.status, 400)
})

test("429 pour les appels sans secret, sans toucher aux vraies demandes", async () => {
  // L'IP annoncée change à chaque appel : sans secret, elle est ignorée
  let i = 0
  while (rejected < MAX_REJECTED) {
    const response = await send(app, lead, {
      secret: "wrong",
      visitorIp: `192.0.2.${i++ % 250}`,
    })
    assert.equal(response.status, 401)
  }
  const blocked = await send(app, lead, {
    secret: "wrong",
    visitorIp: "192.0.2.251",
  })
  assert.equal(blocked.status, 429)

  const real = await send(app, {
    ...lead,
    email: "paul@toilettage-du-parc.example",
    organization: "Toilettage du Parc",
  })
  assert.equal(real.status, 201)
})

test("un visiteur dont l'IP est absente ou invalide n'a pas de quota à lui", async () => {
  // Compteur commun « inconnu » : les deux valeurs le partagent
  for (let i = 0; i < MAX_PER_VISITOR; i++) {
    const response = await send(app, {}, { visitorIp: "pas-une-ip" })
    assert.equal(response.status, 400)
  }
  const blocked = await send(app, {}, { visitorIp: "" })
  assert.equal(blocked.status, 429)
})

test("503 si LEADS_INGEST_SECRET n'est pas défini", async () => {
  const response = await send(unconfigured, lead)
  assert.equal(response.status, 503)
})
