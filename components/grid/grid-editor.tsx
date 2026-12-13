"use client"

import {
  Add01Icon,
  ArrowDown01Icon,
  ArrowUp01Icon,
  Clock01Icon,
  Copy01Icon,
  Delete02Icon,
  Edit02Icon,
  Link01Icon,
  MoreHorizontalIcon,
  RepeatIcon,
  StarIcon,
} from "@hugeicons/core-free-icons"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"

import { Icon } from "@/components/icon"
import { SegmentSelect } from "@/components/prospects/segment-select"
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardPanel } from "@/components/ui/card"
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "@/components/ui/menu"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { toastManager } from "@/components/ui/toast"
import type { Question } from "@/lib/grid"
import {
  deleteGrid,
  deleteQuestion,
  detachSection,
  linkSection,
  moveQuestion,
  moveSection,
  unlinkSection,
  updateGrid,
  type ActionResult,
} from "@/lib/grid/actions"
import { gridIcons } from "@/lib/grid/icons"
import type { GridDetail, listReusableSections } from "@/lib/grid/service"

import { FieldsPreview } from "./fields-preview"
import { QuestionDialog } from "./question-dialog"
import { SectionDialog, type EditableSection } from "./section-dialog"

type Reusable = Awaited<ReturnType<typeof listReusableSections>>
type SectionRow = GridDetail["sections"][number]

function useAct() {
  const [pending, startTransition] = useTransition()
  const act = (fn: () => Promise<ActionResult<unknown>>, onOk?: () => void) =>
    startTransition(async () => {
      const result = await fn()
      if (!result.ok) toastManager.add({ type: "error", title: result.message })
      else onOk?.()
    })
  return { pending, act }
}

export function GridEditor({
  grid,
  reusable,
}: {
  grid: GridDetail
  reusable: Reusable
}) {
  const { pending, act } = useAct()
  const router = useRouter()
  const [sectionDialog, setSectionDialog] = useState<
    { mode: "new" } | { mode: "edit"; section: SectionRow } | null
  >(null)
  const [question, setQuestion] = useState<{
    sectionId: string
    question: Question | null
  } | null>(null)
  const [confirm, setConfirm] = useState<
    | { kind: "grid" }
    | { kind: "section"; section: SectionRow }
    | { kind: "question"; sectionId: string; question: Question }
    | null
  >(null)

  const save = (patch: Record<string, unknown>) =>
    act(() => updateGrid(grid.id, patch))
  const questionCount = grid.sections.reduce(
    (n, s) => n + s.questions.length,
    0
  )
  const duration = grid.sections.reduce((n, s) => n + s.durationMin, 0)

  return (
    <>
      <Card>
        <CardPanel className="grid gap-4 md:grid-cols-2">
          <Field className="md:col-span-2">
            <FieldLabel>Titre</FieldLabel>
            <Input
              key={grid.title}
              defaultValue={grid.title}
              maxLength={200}
              className="font-heading text-lg font-semibold"
              onBlur={(event) => {
                const title = event.target.value.trim()
                if (title && title !== grid.title) save({ title })
              }}
            />
          </Field>
          <Field>
            <FieldLabel>Sous-titre</FieldLabel>
            <Input
              key={grid.subtitle}
              defaultValue={grid.subtitle}
              maxLength={300}
              onBlur={(event) => {
                if (event.target.value.trim() !== grid.subtitle)
                  save({ subtitle: event.target.value })
              }}
            />
          </Field>
          <Field>
            <FieldLabel>Types d&apos;établissement</FieldLabel>
            <SegmentSelect
              value={grid.typeKeys}
              onValueChange={(typeKeys) => save({ typeKeys })}
              placeholder="Aucun : grille au choix"
              aria-label="Types d'établissement associés"
            />
            <FieldDescription>
              Un entretien avec un prospect de ce type utilise cette grille.
            </FieldDescription>
          </Field>
          <Field className="md:col-span-2">
            <FieldLabel>Règles d&apos;or (une par ligne)</FieldLabel>
            <Textarea
              key={grid.rules.join("\n")}
              defaultValue={grid.rules.join("\n")}
              rows={Math.max(3, grid.rules.length)}
              onBlur={(event) => {
                const rules = event.target.value
                  .split("\n")
                  .map((r) => r.trim())
                  .filter(Boolean)
                if (rules.join("\n") !== grid.rules.join("\n")) save({ rules })
              }}
            />
          </Field>
          <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-2">
            <label className="flex items-center gap-2 text-sm">
              <Switch
                checked={grid.isDefault}
                disabled={grid.isDefault || pending}
                onCheckedChange={(checked) =>
                  checked && save({ isDefault: true })
                }
              />
              Grille par défaut
              <span className="text-muted-foreground">
                (quand aucune n&apos;est associée au type du prospect)
              </span>
            </label>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Icon icon={Clock01Icon} className="size-4" />
              {duration} min · {grid.sections.length} parties · {questionCount}{" "}
              questions
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive-foreground"
                onClick={() => setConfirm({ kind: "grid" })}
              >
                <Icon icon={Delete02Icon} />
                Supprimer la grille
              </Button>
            </div>
          </div>
        </CardPanel>
      </Card>

      <section aria-label="Parties" className="flex flex-col gap-4">
        {grid.sections.map((section, index) => (
          <SectionCard
            key={section.id}
            section={section}
            number={index + 1}
            first={index === 0}
            last={index === grid.sections.length - 1}
            pending={pending}
            onEdit={() => setSectionDialog({ mode: "edit", section })}
            onMove={(delta) =>
              act(() => moveSection(grid.id, section.id, index + delta))
            }
            onDetach={() => act(() => detachSection(grid.id, section.id))}
            onRemove={() => setConfirm({ kind: "section", section })}
            onAddQuestion={() =>
              setQuestion({ sectionId: section.id, question: null })
            }
            onEditQuestion={(q) =>
              setQuestion({ sectionId: section.id, question: q })
            }
            onMoveQuestion={(q, to) =>
              act(() => moveQuestion(section.id, q.id, to))
            }
            onDeleteQuestion={(q) =>
              setConfirm({
                kind: "question",
                sectionId: section.id,
                question: q,
              })
            }
          />
        ))}

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => setSectionDialog({ mode: "new" })}
          >
            <Icon icon={Add01Icon} />
            Nouvelle partie
          </Button>
          <Menu>
            <MenuTrigger
              render={
                <Button variant="outline" disabled={reusable.length === 0} />
              }
            >
              <Icon icon={Link01Icon} />
              Ajouter un bloc commun
            </MenuTrigger>
            <MenuPopup align="start" className="max-h-80 min-w-72">
              {reusable.map((s) => (
                <MenuItem
                  key={s.id}
                  onClick={() => act(() => linkSection(grid.id, s.id))}
                >
                  <Icon icon={gridIcons[s.icon]} />
                  <span className="flex flex-1 flex-col">
                    {s.title}
                    <span className="text-xs text-muted-foreground">
                      {s.questionCount} question{s.questionCount > 1 ? "s" : ""}
                      {s.grids.length > 0 &&
                        ` · ${s.grids.map((g) => g.title).join(", ")}`}
                    </span>
                  </span>
                </MenuItem>
              ))}
            </MenuPopup>
          </Menu>
        </div>
      </section>

      {sectionDialog && (
        <SectionDialog
          gridId={grid.id}
          section={
            sectionDialog.mode === "edit"
              ? (sectionDialog.section as EditableSection)
              : null
          }
          sharedWith={
            sectionDialog.mode === "edit"
              ? sectionDialog.section.sharedWith
              : []
          }
          onClose={() => setSectionDialog(null)}
        />
      )}
      {question && (
        <QuestionDialog
          sectionId={question.sectionId}
          question={question.question}
          sharedWith={
            grid.sections.find((s) => s.id === question.sectionId)
              ?.sharedWith ?? []
          }
          onClose={() => setQuestion(null)}
        />
      )}

      <AlertDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
      >
        <AlertDialogPopup>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {confirm?.kind === "grid"
                ? `Supprimer « ${grid.title} » ?`
                : confirm?.kind === "section"
                  ? `Retirer « ${confirm.section.title} » ?`
                  : "Supprimer cette question ?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {confirm?.kind === "grid"
                ? "Les blocs communs restent dans les autres grilles. Les entretiens déjà menés gardent leur grille."
                : confirm?.kind === "section"
                  ? confirm.section.sharedWith.length > 0
                    ? "La partie reste dans les autres grilles qui la partagent."
                    : "La partie et ses questions seront supprimées."
                  : confirm?.kind === "question" &&
                      grid.sections.find((s) => s.id === confirm.sectionId)
                        ?.sharedWith.length
                    ? "Elle disparaît aussi des autres grilles qui partagent cette partie. Les entretiens déjà menés ne changent pas."
                    : "Les entretiens déjà menés ne changent pas."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="ghost" />}>
              Annuler
            </AlertDialogClose>
            <Button
              variant="destructive"
              loading={pending}
              onClick={() => {
                if (!confirm) return
                if (confirm.kind === "grid")
                  act(
                    () => deleteGrid(grid.id),
                    () => router.push("/parametres/grilles")
                  )
                else if (confirm.kind === "section")
                  act(
                    () => unlinkSection(grid.id, confirm.section.id),
                    () => setConfirm(null)
                  )
                else
                  act(
                    () =>
                      deleteQuestion(confirm.sectionId, confirm.question.id),
                    () => setConfirm(null)
                  )
              }}
            >
              {confirm?.kind === "section" ? "Retirer" : "Supprimer"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogPopup>
      </AlertDialog>
    </>
  )
}

function SectionCard({
  section,
  number,
  first,
  last,
  pending,
  onEdit,
  onMove,
  onDetach,
  onRemove,
  onAddQuestion,
  onEditQuestion,
  onMoveQuestion,
  onDeleteQuestion,
}: {
  section: SectionRow
  number: number
  first: boolean
  last: boolean
  pending: boolean
  onEdit: () => void
  onMove: (delta: number) => void
  onDetach: () => void
  onRemove: () => void
  onAddQuestion: () => void
  onEditQuestion: (q: Question) => void
  onMoveQuestion: (q: Question, index: number) => void
  onDeleteQuestion: (q: Question) => void
}) {
  const shared = section.sharedWith.length > 0
  return (
    <Card>
      <CardPanel className="flex flex-col gap-4">
        <header className="flex flex-wrap items-center gap-3">
          <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Icon icon={gridIcons[section.icon]} className="size-4" />
          </span>
          <h2 className="font-heading font-semibold">
            {number}. {section.title}
          </h2>
          <Badge variant="outline" size="sm">
            <Icon icon={Clock01Icon} />
            {section.durationMin} min
          </Badge>
          {section.always && (
            <Badge variant="info" size="sm">
              <Icon icon={RepeatIcon} />
              Toujours posée
            </Badge>
          )}
          {shared && (
            <Badge
              variant="secondary"
              size="sm"
              title={section.sharedWith.map((g) => g.title).join(", ")}
            >
              <Icon icon={Link01Icon} />
              Bloc commun · aussi dans{" "}
              {section.sharedWith.map((g) => g.title).join(", ")}
            </Badge>
          )}
          <span className="ms-auto flex items-center gap-0.5">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Monter la partie"
              disabled={pending || first}
              onClick={() => onMove(-1)}
            >
              <Icon icon={ArrowUp01Icon} />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Descendre la partie"
              disabled={pending || last}
              onClick={() => onMove(1)}
            >
              <Icon icon={ArrowDown01Icon} />
            </Button>
            <Menu>
              <MenuTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Actions de la partie ${section.title}`}
                  />
                }
              >
                <Icon icon={MoreHorizontalIcon} />
              </MenuTrigger>
              <MenuPopup align="end">
                <MenuItem onClick={onEdit}>
                  <Icon icon={Edit02Icon} />
                  Modifier la partie
                </MenuItem>
                {shared && (
                  <MenuItem onClick={onDetach}>
                    <Icon icon={Copy01Icon} />
                    Détacher (copie propre à cette grille)
                  </MenuItem>
                )}
                <MenuItem variant="destructive" onClick={onRemove}>
                  <Icon icon={Delete02Icon} />
                  Retirer de la grille
                </MenuItem>
              </MenuPopup>
            </Menu>
          </span>
        </header>

        {section.briefing && (
          <p className="text-sm text-muted-foreground">{section.briefing}</p>
        )}

        <ol className="flex flex-col gap-2">
          {section.questions.map((q, i) => (
            <li
              key={q.id}
              className="group flex gap-3 rounded-xl border bg-background p-3"
            >
              <span className="w-8 shrink-0 pt-0.5 font-mono text-xs text-muted-foreground">
                {number}.{i + 1}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <p className="flex items-start gap-1.5 font-medium">
                  {q.essential && (
                    <Icon
                      icon={StarIcon}
                      aria-label="Question essentielle"
                      className="mt-1 size-3.5 shrink-0 fill-amber-400 text-amber-500"
                    />
                  )}
                  {q.prompt}
                </p>
                {q.fields.length > 0 && <FieldsPreview fields={q.fields} />}
              </div>
              <span className="flex shrink-0 items-start gap-0.5">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Monter la question ${number}.${i + 1}`}
                  disabled={pending || i === 0}
                  onClick={() => onMoveQuestion(q, i - 1)}
                >
                  <Icon icon={ArrowUp01Icon} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Descendre la question ${number}.${i + 1}`}
                  disabled={pending || i === section.questions.length - 1}
                  onClick={() => onMoveQuestion(q, i + 1)}
                >
                  <Icon icon={ArrowDown01Icon} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Modifier la question ${number}.${i + 1}`}
                  onClick={() => onEditQuestion(q)}
                >
                  <Icon icon={Edit02Icon} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Supprimer la question ${number}.${i + 1}`}
                  onClick={() => onDeleteQuestion(q)}
                >
                  <Icon icon={Delete02Icon} />
                </Button>
              </span>
            </li>
          ))}
        </ol>
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          onClick={onAddQuestion}
        >
          <Icon icon={Add01Icon} />
          Ajouter une question
        </Button>
      </CardPanel>
    </Card>
  )
}
