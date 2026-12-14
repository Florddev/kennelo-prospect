import { eq } from "drizzle-orm"
import type { Metadata } from "next"
import { headers } from "next/headers"

import {
  ApiTokenPanel,
  AvatarForm,
  EmailForm,
  PasswordForm,
  ProfileForm,
} from "@/components/account/account-forms"
import { PageHeader, PageTitle } from "@/components/page-header"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { requireUser } from "@/lib/auth/session"
import { db } from "@/lib/db"
import { users } from "@/lib/db/schema"
import { publicOrigin } from "@/lib/url"

export const metadata: Metadata = { title: "Mon compte" }

export default async function AccountPage() {
  const user = await requireUser()
  const account = await db.query.users.findFirst({
    where: eq(users.id, user.id),
    columns: { apiTokenCreatedAt: true },
  })

  return (
    <>
      <PageHeader items={[{ label: "Paramètres" }, { label: "Mon compte" }]} />
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 md:p-6">
        <PageTitle
          title="Mon compte"
          description={user.role === "admin" ? "Administrateur" : "Membre"}
        />
        <Card>
          <CardHeader>
            <CardTitle>Profil</CardTitle>
          </CardHeader>
          <AvatarForm
            user={{ id: user.id, name: user.name, version: user.avatarVersion }}
          />
          <ProfileForm name={user.name} />
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>E-mail de connexion</CardTitle>
            <CardDescription>
              Actuellement <span className="font-medium">{user.email}</span>.
              Votre mot de passe confirme le changement.
            </CardDescription>
          </CardHeader>
          <EmailForm email={user.email} />
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Mot de passe</CardTitle>
            <CardDescription>
              Vos autres sessions ouvertes seront déconnectées.
            </CardDescription>
          </CardHeader>
          <PasswordForm />
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Agents IA (MCP)</CardTitle>
            <CardDescription>
              Un agent comme Claude peut chercher, créer et suivre des prospects
              en votre nom. Ce qu&apos;il fait apparaît comme fait par vous.
            </CardDescription>
          </CardHeader>
          <ApiTokenPanel
            createdAt={account?.apiTokenCreatedAt ?? null}
            mcpUrl={`${publicOrigin(await headers())}/api/mcp`}
          />
        </Card>
      </main>
    </>
  )
}
