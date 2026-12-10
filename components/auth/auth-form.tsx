"use client"

import Link from "next/link"
import { useActionState } from "react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardPanel,
  CardTitle,
} from "@/components/ui/card"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Form } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { loginForm, registerForm } from "@/lib/auth/actions"

type Mode = "login" | "register" | "setup"

const COPY: Record<
  Mode,
  { title: string; description: string; submit: string }
> = {
  login: {
    title: "Connexion",
    description: "Connectez-vous avec votre compte d'équipe.",
    submit: "Se connecter",
  },
  register: {
    title: "Demander un accès",
    description:
      "Un administrateur validera votre compte avant votre première connexion.",
    submit: "Envoyer la demande",
  },
  setup: {
    title: "Créer le compte administrateur",
    description:
      "Premier lancement : ce compte gérera l'équipe et reprendra les prospects déjà enregistrés.",
    submit: "Créer le compte",
  },
}

const linkClass = "text-foreground underline underline-offset-4"

export function AuthForm({ mode, next = "" }: { mode: Mode; next?: string }) {
  // En cas de succès, la connexion et la création d'admin redirigent
  const [state, formAction, pending] = useActionState(
    mode === "login" ? loginForm : registerForm,
    null
  )
  const copy = COPY[mode]
  const errors = state && !state.ok ? (state.errors ?? {}) : {}

  if (state?.ok && state.message)
    return (
      <Card>
        <CardHeader>
          <CardTitle>Demande envoyée</CardTitle>
          <CardDescription>{state.message}</CardDescription>
        </CardHeader>
        <CardFooter>
          <Button
            variant="outline"
            className="w-full"
            render={<Link href="/login" />}
          >
            Retour à la connexion
          </Button>
        </CardFooter>
      </Card>
    )

  return (
    <Card>
      <CardHeader>
        <CardTitle>{copy.title}</CardTitle>
        <CardDescription>{copy.description}</CardDescription>
      </CardHeader>
      <Form className="contents" errors={errors} action={formAction}>
        <CardPanel className="grid gap-4">
          {state && !state.ok && state.message && (
            <Alert variant="error">
              <AlertDescription>{state.message}</AlertDescription>
            </Alert>
          )}
          {mode !== "login" && (
            <Field name="name">
              <FieldLabel>Nom</FieldLabel>
              <Input
                required
                autoComplete="name"
                placeholder="Marie Dupont"
                defaultValue={state?.values?.name}
              />
              <FieldError />
            </Field>
          )}
          <Field name="email">
            <FieldLabel>E-mail</FieldLabel>
            <Input
              required
              type="email"
              autoComplete="email"
              autoFocus={mode === "login"}
              defaultValue={state?.values?.email}
            />
            <FieldError />
          </Field>
          <Field name="password">
            <FieldLabel>Mot de passe</FieldLabel>
            <Input
              required
              type="password"
              minLength={mode === "login" ? undefined : 8}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
            />
            <FieldError />
          </Field>
          <input type="hidden" name="next" value={next} />
        </CardPanel>
        <CardFooter className="flex-col gap-3">
          <Button type="submit" className="w-full" loading={pending}>
            {copy.submit}
          </Button>
          {mode === "login" && (
            <p className="text-sm text-muted-foreground">
              Pas encore de compte ?{" "}
              <Link href="/register" className={linkClass}>
                Demander un accès
              </Link>
            </p>
          )}
          {mode === "register" && (
            <p className="text-sm text-muted-foreground">
              Déjà un compte ?{" "}
              <Link href="/login" className={linkClass}>
                Se connecter
              </Link>
            </p>
          )}
        </CardFooter>
      </Form>
    </Card>
  )
}
