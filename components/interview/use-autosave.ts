"use client"

import { useCallback, useEffect, useRef, useState } from "react"

import type { Answers } from "@/lib/interviews/answers"

export type SaveStatus = "saved" | "pending" | "saving" | "error"

const DEBOUNCE_MS = 800
const RETRY_MS = 3000

/**
 * Sauvegarde différée des questions modifiées. Les envois sont chaînés pour
 * qu'une réponse ancienne n'écrase jamais une plus récente.
 */
export function useAutosave(
  save: (batch: Answers) => Promise<void>,
  getAnswers: () => Answers
) {
  const dirty = useRef(new Set<string>())
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const chain = useRef<Promise<void>>(Promise.resolve())
  const retry = useRef<() => void>(() => {})
  const [status, setStatus] = useState<SaveStatus>("saved")

  const flush = useCallback((): Promise<void> => {
    clearTimeout(timer.current)
    if (dirty.current.size === 0) return chain.current

    const ids = [...dirty.current]
    dirty.current.clear()
    setStatus("saving")

    chain.current = chain.current.then(async () => {
      const answers = getAnswers()
      try {
        await save(Object.fromEntries(ids.map((id) => [id, answers[id] ?? {}])))
        if (dirty.current.size === 0) setStatus("saved")
      } catch {
        ids.forEach((id) => dirty.current.add(id))
        setStatus("error")
        timer.current = setTimeout(() => retry.current(), RETRY_MS)
      }
    })
    return chain.current
  }, [save, getAnswers])

  useEffect(() => {
    retry.current = () => void flush()
  }, [flush])

  const markDirty = useCallback(
    (questionId: string) => {
      dirty.current.add(questionId)
      setStatus("pending")
      clearTimeout(timer.current)
      timer.current = setTimeout(flush, DEBOUNCE_MS)
    },
    [flush]
  )

  useEffect(() => {
    function onBeforeUnload(event: BeforeUnloadEvent) {
      if (dirty.current.size > 0) event.preventDefault()
    }
    window.addEventListener("beforeunload", onBeforeUnload)
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload)
      clearTimeout(timer.current)
    }
  }, [])

  return { status, markDirty, flush }
}
