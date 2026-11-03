"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import {
  WS_PATH,
  type PresenterMessage,
  type ScreenRole,
  type ServerMessage,
} from "./protocol"

const MAX_RETRY_MS = 5000

/** Connexion WebSocket à la « room » d'un entretien, avec reconnexion automatique */
export function usePresentationSocket(
  room: string,
  role: ScreenRole,
  onMessage?: (message: ServerMessage) => void
) {
  const [connected, setConnected] = useState(false)
  const socket = useRef<WebSocket | null>(null)
  const lastSent = useRef<string | null>(null)
  const onMessageRef = useRef(onMessage)

  useEffect(() => {
    onMessageRef.current = onMessage
  })

  useEffect(() => {
    let disposed = false
    let attempt = 0
    let timer: ReturnType<typeof setTimeout> | undefined

    function connect() {
      const protocol = location.protocol === "https:" ? "wss" : "ws"
      const params = new URLSearchParams({ room, role })
      const ws = new WebSocket(
        `${protocol}://${location.host}${WS_PATH}?${params}`
      )
      socket.current = ws

      ws.onopen = () => {
        attempt = 0
        setConnected(true)
        // Après une coupure, l'enquêteur republie l'écran courant
        if (role === "presenter" && lastSent.current) ws.send(lastSent.current)
      }
      ws.onmessage = (event) => {
        try {
          onMessageRef.current?.(
            JSON.parse(String(event.data)) as ServerMessage
          )
        } catch {
          // message illisible : ignoré
        }
      }
      ws.onclose = () => {
        setConnected(false)
        if (disposed) return
        timer = setTimeout(
          connect,
          Math.min(500 * 2 ** attempt++, MAX_RETRY_MS)
        )
      }
    }

    // Connexion différée d'un tick : en dev, le double montage de StrictMode
    // annule ainsi le premier effet avant qu'un socket ne soit ouvert puis coupé.
    timer = setTimeout(connect, 0)
    return () => {
      disposed = true
      clearTimeout(timer)
      socket.current?.close()
    }
  }, [room, role])

  const send = useCallback((message: PresenterMessage) => {
    const data = JSON.stringify(message)
    lastSent.current = data
    if (socket.current?.readyState === WebSocket.OPEN) socket.current.send(data)
  }, [])

  return { connected, send }
}
