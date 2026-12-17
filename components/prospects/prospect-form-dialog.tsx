"use client"

import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"

import { SegmentSelect } from "@/components/prospects/segment-select"
import { StatusLabel } from "@/components/prospects/status-badge"
import { useTeam } from "@/components/team-provider"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field"
import { Fieldset, FieldsetLegend } from "@/components/ui/fieldset"
import { Form } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { toastManager } from "@/components/ui/toast"
import type { Prospect } from "@/lib/db/schema"
import { manualCoordinates } from "@/lib/geo/coordinates"
import { createProspect, updateProspect } from "@/lib/prospects/actions"
import {
  PROSPECT_STATUSES,
  SOURCE_LABELS,
  type ProspectStatus,
} from "@/lib/prospects/constants"

type Props = {
  /** Prospect à modifier ; absent = création */
  prospect?: Prospect
  /** Statut proposé à la création */
  defaultStatus?: ProspectStatus
  /** Après création, reste sur la page au lieu d'ouvrir la fiche */
  stayOnPage?: boolean
  /** Élément déclencheur, ex. <Button /> ; absent : ouverture pilotée par `open` */
  render?: React.ReactElement
  children?: React.ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function ProspectFormDialog({
  prospect,
  defaultStatus = "to_contact",
  stayOnPage = false,
  render,
  children,
  open: controlledOpen,
  onOpenChange,
}: Props) {
  const router = useRouter()
  const { me, members } = useTeam()
  // Un responsable désactivé reste visible sur ses anciens prospects
  const owners = [
    { value: null, label: "Personne" },
    ...members
      .filter((m) => m.status === "active" || m.id === prospect?.ownerId)
      .map((m) => ({ value: m.id, label: m.name })),
  ]
  const [localOpen, setLocalOpen] = useState(false)
  const open = controlledOpen ?? localOpen
  const setOpen = onOpenChange ?? setLocalOpen
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [pending, startTransition] = useTransition()

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)

    startTransition(async () => {
      const result = prospect
        ? await updateProspect(prospect.id, formData)
        : await createProspect(formData)

      if (!result.ok) {
        setErrors(result.errors ?? {})
        if (result.message)
          toastManager.add({ type: "error", title: result.message })
        return
      }

      setErrors({})
      setOpen(false)
      toastManager.add({
        type: "success",
        title: prospect ? "Prospect mis à jour" : "Prospect créé",
      })
      if (!prospect && !stayOnPage) router.push(`/prospects/${result.id}`)
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {render && <DialogTrigger render={render}>{children}</DialogTrigger>}
      <DialogPopup className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {prospect ? "Modifier le prospect" : "Nouveau prospect"}
          </DialogTitle>
          <DialogDescription>
            Seul le nom de l&apos;établissement est obligatoire. Le reste peut
            être complété plus tard.
          </DialogDescription>
        </DialogHeader>
        <Form className="contents" errors={errors} onSubmit={onSubmit}>
          <DialogPanel className="grid gap-6">
            <Fieldset className="grid gap-4 sm:grid-cols-2">
              <FieldsetLegend className="sm:col-span-2">
                Établissement
              </FieldsetLegend>
              <Field name="establishment" className="sm:col-span-2">
                <FieldLabel>Nom de l&apos;établissement</FieldLabel>
                <Input
                  required
                  autoFocus
                  defaultValue={prospect?.establishment}
                  placeholder="Pension des Trois Chênes"
                />
                <FieldError />
              </Field>
              <Field name="segments">
                <FieldLabel>Segments</FieldLabel>
                <SegmentSelect
                  name="segments"
                  defaultValue={prospect?.segments}
                  placeholder="Un ou plusieurs…"
                />
              </Field>
              <Field name="status">
                <FieldLabel>Statut</FieldLabel>
                <Select
                  name="status"
                  defaultValue={prospect?.status ?? defaultStatus}
                >
                  <SelectTrigger>
                    <SelectValue>
                      {(value: ProspectStatus) => (
                        <StatusLabel status={value} />
                      )}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectPopup>
                    {PROSPECT_STATUSES.map((s) => (
                      <SelectItem key={s} value={s}>
                        <StatusLabel status={s} />
                      </SelectItem>
                    ))}
                  </SelectPopup>
                </Select>
              </Field>
              <Field name="source">
                <FieldLabel>Source du contact</FieldLabel>
                <Select
                  name="source"
                  items={SOURCE_LABELS}
                  defaultValue={prospect?.source ?? null}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Comment l'avez-vous trouvé ?" />
                  </SelectTrigger>
                  <SelectPopup>
                    {Object.entries(SOURCE_LABELS).map(([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectPopup>
                </Select>
              </Field>
              <Field name="ownerId">
                <FieldLabel>Responsable</FieldLabel>
                <Select
                  name="ownerId"
                  items={owners}
                  defaultValue={prospect ? prospect.ownerId : me.id}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectPopup>
                    {owners.map(({ value, label }) => (
                      <SelectItem key={value ?? ""} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectPopup>
                </Select>
                <FieldError />
              </Field>
            </Fieldset>

            <Fieldset className="grid gap-4 sm:grid-cols-2">
              <FieldsetLegend className="sm:col-span-2">
                Interlocuteur
              </FieldsetLegend>
              <Field name="contactName">
                <FieldLabel>Nom</FieldLabel>
                <Input
                  defaultValue={prospect?.contactName ?? ""}
                  placeholder="Marie Dupont"
                />
                <FieldError />
              </Field>
              <Field name="contactRole">
                <FieldLabel>Rôle</FieldLabel>
                <Input
                  defaultValue={prospect?.contactRole ?? ""}
                  placeholder="Gérante"
                />
                <FieldError />
              </Field>
              <Field name="phone">
                <FieldLabel>Téléphone</FieldLabel>
                <Input
                  type="tel"
                  defaultValue={prospect?.phone ?? ""}
                  placeholder="06 12 34 56 78"
                />
                <FieldError />
              </Field>
              <Field name="email">
                <FieldLabel>E-mail</FieldLabel>
                <Input
                  type="email"
                  defaultValue={prospect?.email ?? ""}
                  placeholder="contact@pension.fr"
                />
                <FieldError />
              </Field>
              <Field name="website" className="sm:col-span-2">
                <FieldLabel>Site web ou page</FieldLabel>
                <Input
                  defaultValue={prospect?.website ?? ""}
                  placeholder="https://…"
                />
                <FieldError />
              </Field>
              <Field name="linkedinUrl" className="sm:col-span-2">
                <FieldLabel>Page LinkedIn</FieldLabel>
                <Input
                  defaultValue={prospect?.linkedinUrl ?? ""}
                  placeholder="https://www.linkedin.com/company/…"
                />
                <FieldError />
              </Field>
              <Field name="googleMapsUrl" className="sm:col-span-2">
                <FieldLabel>Fiche Google Maps</FieldLabel>
                <Input
                  defaultValue={prospect?.googleMapsUrl ?? ""}
                  placeholder="https://maps.app.goo.gl/…"
                />
                <FieldDescription>
                  Lien copié depuis « Partager » sur la fiche, ou son
                  identifiant de lieu. Affiche photos, note et horaires.
                </FieldDescription>
                <FieldError />
              </Field>
            </Fieldset>

            <Fieldset className="grid gap-4 sm:grid-cols-[8rem_1fr]">
              <FieldsetLegend className="sm:col-span-2">Adresse</FieldsetLegend>
              <Field name="address" className="sm:col-span-2">
                <FieldLabel>Rue</FieldLabel>
                <Input defaultValue={prospect?.address ?? ""} />
                <FieldError />
              </Field>
              <Field name="postalCode">
                <FieldLabel>Code postal</FieldLabel>
                <Input
                  inputMode="numeric"
                  defaultValue={prospect?.postalCode ?? ""}
                />
                <FieldError />
              </Field>
              <Field name="city">
                <FieldLabel>Ville</FieldLabel>
                <Input defaultValue={prospect?.city ?? ""} />
                <FieldError />
              </Field>
              <Field name="coordinates" className="sm:col-span-2">
                <FieldLabel>Coordonnées GPS</FieldLabel>
                <Input
                  defaultValue={prospect ? manualCoordinates(prospect) : ""}
                  placeholder="45.764043, 4.835659"
                />
                <FieldDescription>
                  Facultatif : laissez vide pour placer le prospect sur la carte
                  d&apos;après son adresse.
                </FieldDescription>
                <FieldError />
              </Field>
            </Fieldset>

            <Field name="notes">
              <FieldLabel>Notes</FieldLabel>
              <Textarea
                defaultValue={prospect?.notes ?? ""}
                placeholder="Contexte, impressions, points à creuser…"
              />
              <FieldError />
            </Field>
          </DialogPanel>
          <DialogFooter>
            <DialogClose render={<Button variant="ghost" />}>
              Annuler
            </DialogClose>
            <Button type="submit" loading={pending}>
              {prospect ? "Enregistrer" : "Créer le prospect"}
            </Button>
          </DialogFooter>
        </Form>
      </DialogPopup>
    </Dialog>
  )
}
