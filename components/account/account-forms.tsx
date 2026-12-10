"use client"

import { useState, useTransition } from "react"

import { ActionForm } from "@/components/action-form"
import { CopyButton } from "@/components/copy-button"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { CardFooter, CardPanel } from "@/components/ui/card"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  changePassword,
  generateApiToken,
  revokeApiToken,
  updateProfile,
} from "@/lib/auth/actions"
import { formatDateTime } from "@/lib/format"

export function ProfileForm({ name, email }: { name: string; email: string }) {
  return (
    <ActionForm
      action={updateProfile}
      success="Profil enregistré"
      className="contents"
    >
      {(pending) => (
        <>
          <CardPanel className="grid gap-4 sm:grid-cols-2">
            <Field name="name">
              <FieldLabel>Nom</FieldLabel>
              <Input required defaultValue={name} autoComplete="name" />
              <FieldError />
            </Field>
            <Field>
              <FieldLabel>E-mail</FieldLabel>
              <Input defaultValue={email} disabled />
            </Field>
          </CardPanel>
          <CardFooter>
            <Button type="submit" loading={pending}>
              Enregistrer
            </Button>
          </CardFooter>
        </>
      )}
    </ActionForm>
  )
}

export function PasswordForm() {
  return (
    <ActionForm
      action={changePassword}
      success="Mot de passe modifié"
      reset
      className="contents"
    >
      {(pending) => (
        <>
          <CardPanel className="grid gap-4 sm:grid-cols-2">
            <Field name="currentPassword">
              <FieldLabel>Mot de passe actuel</FieldLabel>
              <Input required type="password" autoComplete="current-password" />
              <FieldError />
            </Field>
            <Field name="password">
              <FieldLabel>Nouveau mot de passe</FieldLabel>
              <Input
                required
                type="password"
                minLength={8}
                autoComplete="new-password"
              />
              <FieldError />
            </Field>
          </CardPanel>
          <CardFooter>
            <Button type="submit" loading={pending}>
              Changer le mot de passe
            </Button>
          </CardFooter>
        </>
      )}
    </ActionForm>
  )
}

function Snippet({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-2">
      <code className="min-w-0 flex-1 rounded-lg bg-muted px-3 py-2 font-mono text-xs break-all">
        {text}
      </code>
      <CopyButton text={text}>Copier</CopyButton>
    </div>
  )
}

/** Jeton des agents IA : affiché une seule fois, à sa création */
export function ApiTokenPanel({
  createdAt,
  mcpUrl,
}: {
  createdAt: Date | null
  mcpUrl: string
}) {
  const [token, setToken] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const shown = token ?? "<votre jeton>"

  return (
    <>
      <CardPanel className="grid gap-4 text-sm">
        {token ? (
          <Alert variant="warning">
            <AlertTitle>Copiez ce jeton maintenant</AlertTitle>
            <AlertDescription className="grid gap-2">
              Il ne sera plus affiché. Traitez-le comme un mot de passe : il
              donne accès aux prospects en votre nom.
              <Snippet text={token} />
            </AlertDescription>
          </Alert>
        ) : (
          <p className="text-muted-foreground">
            {createdAt
              ? `Jeton actif, créé le ${formatDateTime(createdAt)}.`
              : "Aucun jeton : aucun agent ne peut agir en votre nom."}
          </p>
        )}
        <div className="grid gap-2">
          <p className="font-medium">Adresse du serveur MCP</p>
          <Snippet text={mcpUrl} />
        </div>
        <div className="grid gap-2">
          <p className="font-medium">Claude Code</p>
          <Snippet
            text={`claude mcp add --transport http kennelo ${mcpUrl} --header "Authorization: Bearer ${shown}"`}
          />
        </div>
        <div className="grid gap-1">
          <p className="font-medium">claude.ai et autres clients MCP</p>
          <p className="text-muted-foreground">
            Ajoutez un connecteur personnalisé avec l&apos;adresse ci-dessus, et
            l&apos;en-tête <code className="font-mono">Authorization</code> de
            valeur <code className="font-mono">Bearer {shown}</code>.
          </p>
        </div>
      </CardPanel>
      <CardFooter className="gap-2">
        <Button
          loading={pending}
          onClick={() =>
            startTransition(async () => setToken(await generateApiToken()))
          }
        >
          {createdAt || token ? "Remplacer le jeton" : "Créer un jeton"}
        </Button>
        {(createdAt || token) && (
          <Button
            variant="ghost"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                await revokeApiToken()
                setToken(null)
              })
            }
          >
            Révoquer
          </Button>
        )}
      </CardFooter>
    </>
  )
}
