"use client"

import { useState, useTransition } from "react"

import { Form } from "@/components/ui/form"
import { toastManager } from "@/components/ui/toast"
import type { FormResult } from "@/lib/auth/actions"

/** Formulaire relié à une action serveur : erreurs par champ, toast au succès */
export function ActionForm({
  action,
  success,
  reset = false,
  onDone,
  className,
  children,
}: {
  action: (formData: FormData) => Promise<FormResult>
  success: string
  /** Vide les champs après succès (mots de passe) */
  reset?: boolean
  onDone?: () => void
  className?: string
  children: (pending: boolean) => React.ReactNode
}) {
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, startTransition] = useTransition()

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)
    startTransition(async () => {
      const result = await action(formData)
      if (!result.ok) {
        setErrors(result.errors ?? {})
        if (result.message)
          toastManager.add({ type: "error", title: result.message })
        return
      }
      setErrors({})
      if (reset) form.reset()
      toastManager.add({ type: "success", title: success })
      onDone?.()
    })
  }

  return (
    <Form className={className} errors={errors} onSubmit={onSubmit}>
      {children(pending)}
    </Form>
  )
}
