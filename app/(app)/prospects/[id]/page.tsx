import {
  Add01Icon,
  ArrowRight02Icon,
  Call02Icon,
  CheckListIcon,
  File01Icon,
  Files01Icon,
  Globe02Icon,
  Idea01Icon,
  Linkedin01Icon,
  Location01Icon,
  Mail01Icon,
  NoteEditIcon,
  PencilEdit02Icon,
  PlayIcon,
  UserGroupIcon,
  UserIcon,
} from "@hugeicons/core-free-icons"
import type { IconSvgElement } from "@hugeicons/react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"

import { ConfirmDeleteButton } from "@/components/confirm-delete-button"
import { StartInterviewButton } from "@/components/interview/start-interview"
import { NewDocumentButton } from "@/components/documents/new-document-button"
import { Icon } from "@/components/icon"
import { PlaceCard } from "@/components/places/place-card"
import { ProspectAvatar } from "@/components/prospects/prospect-avatar"
import { prospectIconUrl } from "@/lib/prospects/icon"
import { Skeleton } from "@/components/ui/skeleton"
import { getProspectPlace } from "@/lib/places/prospect-place"
import { OwnerName } from "@/components/owner-avatar"
import { PageHeader, PageTitle } from "@/components/page-header"
import { ActivityForm } from "@/components/prospects/activity-form"
import { TaskItem, TimelineItem } from "@/components/prospects/activity-item"
import { ContactFormDialog } from "@/components/prospects/contact-form-dialog"
import { ContactList } from "@/components/prospects/contact-list"
import { InsightForm, InsightList } from "@/components/prospects/insights-panel"
import { ProspectFormDialog } from "@/components/prospects/prospect-form-dialog"
import { StatusSelect } from "@/components/prospects/status-select"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardFrame,
  CardFrameAction,
  CardFrameDescription,
  CardFrameHeader,
  CardFrameTitle,
  CardPanel,
} from "@/components/ui/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs"
import { listProspectDocuments } from "@/lib/documents/queries"
import { displayTitle } from "@/lib/documents/tree"
import { formatSegments } from "@/lib/establishment-types"
import { formatDate, formatDateTime } from "@/lib/format"
import { listEstablishmentTypes } from "@/lib/grid/service"
import { deleteProspect } from "@/lib/prospects/actions"
import { INTERVIEW_STATUS_META, SOURCE_LABELS } from "@/lib/prospects/constants"
import { getProspect, getProspectSummary } from "@/lib/prospects/queries"
import { externalUrl } from "@/lib/url"
import { cn } from "@/lib/utils"

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const prospect = await getProspect((await params).id)
  return { title: prospect?.establishment ?? "Prospect" }
}

export default async function ProspectPage({ params }: Props) {
  const prospect = await getProspect((await params).id)
  if (!prospect) notFound()
  const [referrer, documents, types] = await Promise.all([
    prospect.referredById ? getProspectSummary(prospect.referredById) : null,
    listProspectDocuments(prospect.id),
    listEstablishmentTypes(),
  ])

  const tasks = prospect.activities
    .filter((a) => !a.doneAt)
    .sort(
      (a, b) =>
        (a.dueAt?.getTime() ?? Infinity) - (b.dueAt?.getTime() ?? Infinity)
    )
  const history = prospect.activities.filter((a) => a.doneAt)
  const address = [
    prospect.address,
    [prospect.postalCode, prospect.city].filter(Boolean).join(" "),
  ]
    .filter(Boolean)
    .join(", ")
  const website = prospect.website ? externalUrl(prospect.website) : null
  const linkedin = prospect.linkedinUrl
    ? externalUrl(prospect.linkedinUrl)
    : null
  const contactOptions = prospect.contacts.map(({ id, name }) => ({ id, name }))
  const contactName = (id: string | null) =>
    prospect.contacts.find((c) => c.id === id)?.name ?? null

  return (
    <>
      <PageHeader
        items={[
          { label: "Prospects", href: "/prospects" },
          { label: prospect.establishment },
        ]}
      />

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 md:p-6">
        <PageTitle
          media={
            <ProspectAvatar
              name={prospect.establishment}
              iconUrl={prospectIconUrl(prospect)}
              className="size-14 rounded-2xl"
              fallbackClassName="font-heading text-lg"
            />
          }
          title={prospect.establishment}
          description={
            [formatSegments(types, prospect.segments), prospect.city]
              .filter(Boolean)
              .join(" · ") || "Segments et ville à compléter"
          }
        >
          <StatusSelect prospectId={prospect.id} status={prospect.status} />
          <ProspectFormDialog
            prospect={prospect}
            render={<Button variant="outline" />}
          >
            <Icon icon={PencilEdit02Icon} />
            Modifier
          </ProspectFormDialog>
          <StartInterviewButton prospectId={prospect.id} />
          <ConfirmDeleteButton
            title={`Supprimer ${prospect.establishment} ?`}
            description="Le prospect, son historique de suivi et ses entretiens seront définitivement supprimés."
            action={deleteProspect.bind(null, prospect.id)}
          />
        </PageTitle>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <Tabs defaultValue="follow-up" className="min-w-0 gap-4">
            <TabsList variant="underline">
              <TabsTab value="follow-up">
                Suivi
                {tasks.length > 0 && (
                  <Badge
                    className="not-in-data-active:text-muted-foreground"
                    variant="outline"
                  >
                    {tasks.length}
                  </Badge>
                )}
              </TabsTab>
              <TabsTab value="contacts">
                Contacts
                <Badge
                  className="not-in-data-active:text-muted-foreground"
                  variant="outline"
                >
                  {prospect.contacts.length}
                </Badge>
              </TabsTab>
              <TabsTab value="insights">
                Enseignements
                <Badge
                  className="not-in-data-active:text-muted-foreground"
                  variant="outline"
                >
                  {prospect.insights.length}
                </Badge>
              </TabsTab>
              <TabsTab value="interviews">
                Entretiens
                <Badge
                  className="not-in-data-active:text-muted-foreground"
                  variant="outline"
                >
                  {prospect.interviews.length}
                </Badge>
              </TabsTab>
              <TabsTab value="documents">
                Documents
                <Badge
                  className="not-in-data-active:text-muted-foreground"
                  variant="outline"
                >
                  {documents.length}
                </Badge>
              </TabsTab>
            </TabsList>

            <TabsPanel value="follow-up" className="flex flex-col gap-6">
              <CardFrame>
                <CardFrameHeader>
                  <CardFrameTitle>Nouvelle entrée</CardFrameTitle>
                  <CardFrameDescription>
                    Notez un échange ou une remarque, planifiez un rendez-vous
                    ou une action.
                  </CardFrameDescription>
                </CardFrameHeader>
                <Card>
                  <CardPanel>
                    <ActivityForm
                      prospectId={prospect.id}
                      contacts={contactOptions}
                    />
                  </CardPanel>
                </Card>
              </CardFrame>

              {tasks.length > 0 && (
                <CardFrame>
                  <CardFrameHeader>
                    <CardFrameTitle>À faire</CardFrameTitle>
                  </CardFrameHeader>
                  <Card>
                    <CardPanel className="py-1">
                      <ul className="divide-y">
                        {tasks.map((a) => (
                          <TaskItem
                            key={a.id}
                            activity={a}
                            contact={contactName(a.contactId)}
                          />
                        ))}
                      </ul>
                    </CardPanel>
                  </Card>
                </CardFrame>
              )}

              <CardFrame>
                <CardFrameHeader>
                  <CardFrameTitle>Historique</CardFrameTitle>
                </CardFrameHeader>
                <Card>
                  <CardPanel>
                    {history.length > 0 ? (
                      <ol>
                        {history.map((a) => (
                          <TimelineItem
                            key={a.id}
                            activity={a}
                            contact={contactName(a.contactId)}
                          />
                        ))}
                      </ol>
                    ) : (
                      <p className="py-4 text-center text-sm text-muted-foreground">
                        Aucun échange pour l&apos;instant.
                      </p>
                    )}
                  </CardPanel>
                </Card>
              </CardFrame>
            </TabsPanel>

            <TabsPanel value="contacts">
              {prospect.contacts.length > 0 ? (
                <CardFrame>
                  <CardFrameHeader>
                    <CardFrameTitle>Contacts</CardFrameTitle>
                    <CardFrameDescription>
                      Les personnes de l&apos;organisation, chacune avec son
                      état d&apos;approche.
                    </CardFrameDescription>
                    <CardFrameAction>
                      <ContactFormDialog
                        prospectId={prospect.id}
                        render={<Button variant="outline" size="sm" />}
                      >
                        <Icon icon={Add01Icon} />
                        Nouveau contact
                      </ContactFormDialog>
                    </CardFrameAction>
                  </CardFrameHeader>
                  <Card>
                    <CardPanel className="py-1">
                      <ContactList contacts={prospect.contacts} />
                    </CardPanel>
                  </Card>
                </CardFrame>
              ) : (
                <Empty className="rounded-2xl border border-dashed py-16">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <Icon icon={UserGroupIcon} />
                    </EmptyMedia>
                    <EmptyTitle>Aucun contact</EmptyTitle>
                    <EmptyDescription>
                      Ajoutez les personnes à approcher dans cette organisation
                      : poste, niveau, priorité, profil LinkedIn et état
                      d&apos;approche.
                    </EmptyDescription>
                  </EmptyHeader>
                  <EmptyContent>
                    <ContactFormDialog
                      prospectId={prospect.id}
                      render={<Button />}
                    >
                      <Icon icon={Add01Icon} />
                      Nouveau contact
                    </ContactFormDialog>
                  </EmptyContent>
                </Empty>
              )}
            </TabsPanel>

            <TabsPanel value="insights" className="flex flex-col gap-6">
              <CardFrame>
                <CardFrameHeader>
                  <CardFrameTitle>Nouvel enseignement</CardFrameTitle>
                  <CardFrameDescription>
                    Problématique, outil cité, verbatim, hypothèse validée ou
                    non, opportunité.
                  </CardFrameDescription>
                </CardFrameHeader>
                <Card>
                  <CardPanel>
                    <InsightForm
                      prospectId={prospect.id}
                      contacts={contactOptions}
                    />
                  </CardPanel>
                </Card>
              </CardFrame>

              {prospect.insights.length > 0 ? (
                <CardFrame>
                  <CardFrameHeader>
                    <CardFrameTitle>Enseignements</CardFrameTitle>
                  </CardFrameHeader>
                  <Card>
                    <CardPanel className="py-1">
                      <InsightList
                        insights={prospect.insights}
                        contacts={contactOptions}
                      />
                    </CardPanel>
                  </Card>
                </CardFrame>
              ) : (
                <Empty className="rounded-2xl border border-dashed py-12">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <Icon icon={Idea01Icon} />
                    </EmptyMedia>
                    <EmptyTitle>Rien de noté pour l&apos;instant</EmptyTitle>
                    <EmptyDescription>
                      Ce qu&apos;on apprend de ce prospect au fil des échanges
                      apparaîtra ici.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              )}
            </TabsPanel>

            <TabsPanel value="interviews">
              {prospect.interviews.length > 0 ? (
                <CardFrame>
                  <CardFrameHeader>
                    <CardFrameTitle>Entretiens découverte</CardFrameTitle>
                    <CardFrameDescription>
                      Grille de 40 minutes, remplie en direct.
                    </CardFrameDescription>
                  </CardFrameHeader>
                  <Card>
                    <CardPanel className="py-1">
                      <ul className="divide-y">
                        {prospect.interviews.map((interview) => {
                          const meta = INTERVIEW_STATUS_META[interview.status]
                          const open =
                            interview.status === "draft" ||
                            interview.status === "in_progress"
                          return (
                            <li
                              key={interview.id}
                              className="flex flex-wrap items-center gap-3 py-3"
                            >
                              <div className="flex min-w-0 flex-1 flex-col">
                                <Link
                                  href={`/interviews/${interview.id}`}
                                  className="text-sm font-medium hover:underline"
                                >
                                  Entretien du{" "}
                                  {formatDateTime(
                                    interview.startedAt ?? interview.createdAt
                                  )}
                                </Link>
                                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                  <span
                                    aria-hidden="true"
                                    className={cn(
                                      "size-1.5 rounded-full",
                                      meta.dot
                                    )}
                                  />
                                  {meta.label}
                                </span>
                              </div>
                              {open ? (
                                <Button
                                  size="sm"
                                  render={
                                    <Link href={`/run/${interview.id}`} />
                                  }
                                >
                                  <Icon icon={PlayIcon} />
                                  {interview.status === "draft"
                                    ? "Démarrer"
                                    : "Reprendre"}
                                </Button>
                              ) : interview.status === "completed" ? (
                                <Button
                                  size="sm"
                                  render={
                                    <Link
                                      href={`/interviews/${interview.id}/debrief`}
                                    />
                                  }
                                >
                                  <Icon icon={NoteEditIcon} />
                                  Débriefer
                                </Button>
                              ) : null}
                              <Button
                                size="sm"
                                variant="outline"
                                render={
                                  <Link href={`/interviews/${interview.id}`} />
                                }
                              >
                                Récapitulatif
                                <Icon icon={ArrowRight02Icon} />
                              </Button>
                            </li>
                          )
                        })}
                      </ul>
                    </CardPanel>
                  </Card>
                </CardFrame>
              ) : (
                <Empty className="rounded-2xl border border-dashed py-16">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <Icon icon={CheckListIcon} />
                    </EmptyMedia>
                    <EmptyTitle>Pas encore d&apos;entretien</EmptyTitle>
                    <EmptyDescription>
                      Lancez l&apos;entretien découverte pour remplir la grille
                      en direct, avec l&apos;écran prospect.
                    </EmptyDescription>
                  </EmptyHeader>
                  <EmptyContent>
                    <StartInterviewButton prospectId={prospect.id} />
                  </EmptyContent>
                </Empty>
              )}
            </TabsPanel>

            <TabsPanel value="documents">
              {documents.length > 0 ? (
                <CardFrame>
                  <CardFrameHeader>
                    <CardFrameTitle>Documents</CardFrameTitle>
                    <CardFrameDescription>
                      Comptes rendus et notes rattachés à ce prospect.
                    </CardFrameDescription>
                    <CardFrameAction>
                      <NewDocumentButton
                        prospectId={prospect.id}
                        variant="outline"
                        size="sm"
                      />
                    </CardFrameAction>
                  </CardFrameHeader>
                  <Card>
                    <CardPanel className="py-1">
                      <ul className="divide-y">
                        {documents.map((doc) => (
                          <li
                            key={doc.id}
                            className="relative flex items-center gap-3 py-3"
                          >
                            <Icon
                              icon={File01Icon}
                              className="size-4.5 shrink-0 text-muted-foreground"
                            />
                            <div className="flex min-w-0 flex-1 flex-col">
                              <Link
                                href={`/documents/${doc.id}`}
                                className="truncate text-sm font-medium after:absolute after:inset-0 hover:underline"
                              >
                                {displayTitle(doc.title)}
                              </Link>
                              <span className="text-xs text-muted-foreground">
                                Modifié le {formatDateTime(doc.updatedAt)}
                                {doc.updatedBy && ` par ${doc.updatedBy.name}`}
                              </span>
                            </div>
                            <Icon
                              icon={ArrowRight02Icon}
                              className="size-4 text-muted-foreground"
                            />
                          </li>
                        ))}
                      </ul>
                    </CardPanel>
                  </Card>
                </CardFrame>
              ) : (
                <Empty className="rounded-2xl border border-dashed py-16">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <Icon icon={Files01Icon} />
                    </EmptyMedia>
                    <EmptyTitle>Aucun document</EmptyTitle>
                    <EmptyDescription>
                      Rédigez un compte rendu ou des notes sur ce prospect : ils
                      apparaîtront ici et dans la barre latérale.
                    </EmptyDescription>
                  </EmptyHeader>
                  <EmptyContent>
                    <NewDocumentButton prospectId={prospect.id} />
                  </EmptyContent>
                </Empty>
              )}
            </TabsPanel>
          </Tabs>

          <aside className="flex flex-col gap-6">
            <CardFrame>
              <CardFrameHeader>
                <CardFrameTitle>Coordonnées</CardFrameTitle>
                <CardFrameAction>
                  <ProspectFormDialog
                    prospect={prospect}
                    render={
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Modifier"
                      />
                    }
                  >
                    <Icon icon={PencilEdit02Icon} />
                  </ProspectFormDialog>
                </CardFrameAction>
              </CardFrameHeader>
              <Card>
                <CardPanel>
                  <dl className="flex flex-col gap-3.5 text-sm">
                    <InfoRow icon={UserIcon} label="Interlocuteur">
                      {prospect.contactName && (
                        <>
                          {prospect.contactName}
                          {prospect.contactRole && (
                            <span className="text-muted-foreground">
                              {" "}
                              · {prospect.contactRole}
                            </span>
                          )}
                        </>
                      )}
                    </InfoRow>
                    <InfoRow icon={Call02Icon} label="Téléphone">
                      {prospect.phone && (
                        <a
                          href={`tel:${prospect.phone.replace(/\s/g, "")}`}
                          className="hover:underline"
                        >
                          {prospect.phone}
                        </a>
                      )}
                    </InfoRow>
                    <InfoRow icon={Mail01Icon} label="E-mail">
                      {prospect.email && (
                        <a
                          href={`mailto:${prospect.email}`}
                          className="break-all hover:underline"
                        >
                          {prospect.email}
                        </a>
                      )}
                    </InfoRow>
                    <InfoRow icon={Globe02Icon} label="Site web">
                      {website && (
                        <a
                          href={website}
                          target="_blank"
                          rel="noreferrer"
                          className="break-all hover:underline"
                        >
                          {website.replace(/^https?:\/\//, "")}
                        </a>
                      )}
                    </InfoRow>
                    {linkedin && (
                      <InfoRow icon={Linkedin01Icon} label="LinkedIn">
                        <a
                          href={linkedin}
                          target="_blank"
                          rel="noreferrer"
                          className="break-all hover:underline"
                        >
                          {linkedin
                            .replace(/^https?:\/\/(www\.)?/, "")
                            .replace(/\/$/, "")}
                        </a>
                      </InfoRow>
                    )}
                    <InfoRow icon={Location01Icon} label="Adresse">
                      {address || prospect.latitude != null ? (
                        <>
                          {address}
                          {prospect.latitude != null && (
                            <Link
                              href={`/prospects/carte?p=${prospect.id}`}
                              className="block text-sm text-muted-foreground hover:text-foreground hover:underline"
                            >
                              Voir sur la carte
                            </Link>
                          )}
                        </>
                      ) : null}
                    </InfoRow>
                  </dl>
                </CardPanel>
              </Card>
            </CardFrame>

            {prospect.googleMapsUrl && (
              <CardFrame>
                <CardFrameHeader>
                  <CardFrameTitle>Google Maps</CardFrameTitle>
                </CardFrameHeader>
                <Card>
                  <CardPanel>
                    <Suspense
                      fallback={
                        <Skeleton className="aspect-video w-full rounded-lg" />
                      }
                    >
                      <ProspectPlaceCard id={prospect.id} />
                    </Suspense>
                  </CardPanel>
                </Card>
              </CardFrame>
            )}

            <CardFrame>
              <CardFrameHeader>
                <CardFrameTitle>Fiche</CardFrameTitle>
              </CardFrameHeader>
              <Card>
                <CardPanel>
                  <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 text-sm">
                    <dt className="text-muted-foreground">Responsable</dt>
                    <dd>
                      <OwnerName ownerId={prospect.ownerId} />
                    </dd>
                    <dt className="text-muted-foreground">Segments</dt>
                    <dd>{formatSegments(types, prospect.segments) || "—"}</dd>
                    <dt className="text-muted-foreground">Source</dt>
                    <dd>
                      {prospect.source ? SOURCE_LABELS[prospect.source] : "—"}
                    </dd>
                    {referrer && (
                      <>
                        <dt className="text-muted-foreground">
                          Recommandé par
                        </dt>
                        <dd>
                          <Link
                            href={`/prospects/${referrer.id}`}
                            className="hover:underline"
                          >
                            {referrer.establishment}
                          </Link>
                        </dd>
                      </>
                    )}
                    <dt className="text-muted-foreground">Créé le</dt>
                    <dd>{formatDate(prospect.createdAt)}</dd>
                    <dt className="text-muted-foreground">Mis à jour</dt>
                    <dd>{formatDate(prospect.updatedAt)}</dd>
                  </dl>
                </CardPanel>
              </Card>
            </CardFrame>

            {prospect.notes && (
              <CardFrame>
                <CardFrameHeader>
                  <CardFrameTitle>Notes</CardFrameTitle>
                </CardFrameHeader>
                <Card>
                  <CardPanel>
                    <p className="text-sm whitespace-pre-wrap">
                      {prospect.notes}
                    </p>
                  </CardPanel>
                </Card>
              </CardFrame>
            )}
          </aside>
        </div>
      </main>
    </>
  )
}

function InfoRow({
  icon,
  label,
  children,
}: {
  icon: IconSvgElement
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex gap-3">
      <Icon
        icon={icon}
        className="mt-0.5 size-4 shrink-0 text-muted-foreground"
      />
      <div className="flex min-w-0 flex-col">
        <dt className="sr-only">{label}</dt>
        <dd className={children ? undefined : "text-muted-foreground/72"}>
          {children || `${label} à compléter`}
        </dd>
      </div>
    </div>
  )
}

async function ProspectPlaceCard({ id }: { id: string }) {
  const place = await getProspectPlace(id)
  return place ? <PlaceCard place={place} /> : null
}
