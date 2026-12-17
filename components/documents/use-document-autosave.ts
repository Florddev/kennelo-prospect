"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import { saveDocument } from "@/lib/documents/actions"
import type { SaveResult } from "@/lib/documents/service"

export type SaveState =
  | { status: "saved" | "pending" | "saving" }
  | { status: "error"; message: string }
  | { status: "conflict"; by: string | null; at: number }

/** `content: true` : le contenu a changé, il sera lu au moment de l'envoi */
type Pending = { title?: string; content?: true }

const DEBOUNCE_MS = 700
const RETRY_MS = 4000

const isEmpty = (p: Pending) => p.title === undefined && !p.content

/**
 * Enregistre le titre et le contenu peu après la frappe. Les envois sont
 * chaînés : un envoi ancien n'écrase jamais un plus récent. Si quelqu'un a
 * enregistré le document entre-temps, l'enregistrement s'arrête jusqu'à ce
 * que l'utilisateur garde sa version ou recharge celle de l'autre.
 */
export function useDocumentAutosave(
  id: string,
  initialVersion: number,
  getContent: () => string
) {
  const version = useRef(initialVersion)
  const pending = useRef<Pending>({})
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const chain = useRef<Promise<void>>(Promise.resolve())
  const blocked = useRef(false)
  const contentGetter = useRef(getContent)
  const [state, setState] = useState<SaveState>({ status: "saved" })

  useEffect(() => {
    contentGetter.current = getContent
  }, [getContent])

  // Les minuteries rappellent toujours la dernière version de runSave
  const runSaveRef = useRef<(force: boolean) => Promise<void>>(async () => {})
  const schedule = useCallback((delay: number) => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => void runSaveRef.current(false), delay)
  }, [])

  const runSave = useCallback(
    (force: boolean): Promise<void> => {
      clearTimeout(timer.current)
      chain.current = chain.current.then(async () => {
        const queued = pending.current
        if (isEmpty(queued)) return
        pending.current = {}
        setState({ status: "saving" })

        let result: SaveResult
        try {
          result = await saveDocument(
            id,
            {
              title: queued.title,
              content: queued.content ? contentGetter.current() : undefined,
            },
            version.current,
            force
          )
        } catch {
          result = { ok: false, message: "Connexion perdue" }
        }

        if (result.ok) {
          version.current = result.version
          blocked.current = false
          const more = !isEmpty(pending.current)
          setState({ status: more ? "pending" : "saved" })
          if (more) schedule(DEBOUNCE_MS)
          return
        }

        // Rien n'est perdu : ce qui n'est pas parti revient en attente
        pending.current = { ...queued, ...pending.current }
        if ("conflict" in result) {
          blocked.current = true
          setState({ status: "conflict", ...result.conflict })
          return
        }
        setState({ status: "error", message: result.message })
        schedule(RETRY_MS)
      })
      return chain.current
    },
    [id, schedule]
  )

  useEffect(() => {
    runSaveRef.current = runSave
  }, [runSave])

  const queue = useCallback(
    (patch: Pending) => {
      pending.current = { ...pending.current, ...patch }
      if (blocked.current) return
      setState({ status: "pending" })
      schedule(DEBOUNCE_MS)
    },
    [schedule]
  )

  /** Conflit : enregistre quand même la version de cet onglet */
  const overwrite = useCallback(() => runSave(true), [runSave])

  /** Conflit : abandonne les modifications de cet onglet (avant rechargement) */
  const discard = useCallback(() => {
    clearTimeout(timer.current)
    pending.current = {}
    blocked.current = true
  }, [])

  // Prévient avant de fermer l'onglet, et enregistre en quittant la page
  useEffect(() => {
    function onBeforeUnload(event: BeforeUnloadEvent) {
      if (!isEmpty(pending.current)) event.preventDefault()
    }
    window.addEventListener("beforeunload", onBeforeUnload)
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload)
      if (!blocked.current) void runSave(false)
    }
  }, [runSave])

  return { state, queue, overwrite, discard }
}
