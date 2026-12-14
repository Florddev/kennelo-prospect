"use client"

import {
  Calendar03Icon,
  CheckListIcon,
  DashboardSquare01Icon,
  File01Icon,
  Home01Icon,
  KanbanIcon,
  ListViewIcon,
  MapsLocation01Icon,
  Moon02Icon,
  NoteAddIcon,
  Store01Icon,
  TaskDaily01Icon,
  UserAdd01Icon,
  UserGroupIcon,
  UserMultiple02Icon,
  UserSettings01Icon,
} from "@hugeicons/core-free-icons"
import { useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"

import { useDocumentTree } from "@/components/documents/document-tree-provider"
import { Icon } from "@/components/icon"
import { ProspectFormDialog } from "@/components/prospects/prospect-form-dialog"
import { useTeam } from "@/components/team-provider"
import {
  Command,
  CommandCollection,
  CommandDialog,
  CommandDialogPopup,
  CommandEmpty,
  CommandFooter,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { displayTitle } from "@/lib/documents/tree"
import { listPaletteProspects } from "@/lib/search/actions"
import { viewHref } from "@/lib/views"

type ShellContext = {
  openPalette: () => void
  newProspect: () => void
  newDocument: () => void
}

const Context = createContext<ShellContext | null>(null)

export function useShell() {
  const value = useContext(Context)
  if (!value) throw new Error("useShell hors de ShellProvider")
  return value
}

type IconType = React.ComponentProps<typeof Icon>["icon"]
type PaletteItem = {
  id: string
  label: string
  hint?: string
  icon: IconType
  shortcut?: string
  run: () => void
}
type PaletteGroup = { value: string; items: PaletteItem[] }

/** Un raccourci clavier ne s'applique pas pendant la saisie */
function isTyping(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  )
}

/**
 * Commandes globales de l'application : palette (⌘K), création d'un
 * prospect (C) ou d'un document
 */
export function ShellProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const { me } = useTeam()
  const { nodes, create } = useDocumentTree()
  const { resolvedTheme, setTheme } = useTheme()
  const [palette, setPalette] = useState(false)
  const [prospectDialog, setProspectDialog] = useState(false)
  const [query, setQuery] = useState("")
  // Élément surligné : Entrée l'ouvre
  const highlighted = useRef<PaletteItem | undefined>(undefined)
  const [prospects, setProspects] = useState<
    Awaited<ReturnType<typeof listPaletteProspects>>
  >([])

  const openPalette = useCallback(() => {
    setQuery("")
    setPalette(true)
    // Rechargés à chaque ouverture : la liste reste à jour
    void listPaletteProspects().then(setProspects)
  }, [])
  const newProspect = useCallback(() => setProspectDialog(true), [])
  const newDocument = useCallback(() => void create(), [create])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat) return
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        if (palette) setPalette(false)
        else openPalette()
        return
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (isTyping(event.target)) return
      if (event.key.toLowerCase() === "c") {
        event.preventDefault()
        newProspect()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [palette, openPalette, newProspect])

  const groups = useMemo<PaletteGroup[]>(() => {
    const go = (href: string) => () => router.push(href)
    const nav: PaletteItem[] = [
      { id: "home", label: "Accueil", icon: Home01Icon, run: go("/") },
      {
        id: "my-actions",
        label: "Mes actions",
        icon: TaskDaily01Icon,
        run: go(viewHref("my-actions", me.viewDefaults)),
      },
      {
        id: "my-prospects",
        label: "Mes prospects",
        icon: UserGroupIcon,
        run: go(viewHref("my-prospects", me.viewDefaults)),
      },
      {
        id: "my-agenda",
        label: "Mon agenda",
        icon: Calendar03Icon,
        run: go("/actions/agenda?responsable=moi"),
      },
      {
        id: "prospects",
        label: "Prospects — liste",
        icon: ListViewIcon,
        run: go("/prospects"),
      },
      {
        id: "pipeline",
        label: "Prospects — pipeline",
        icon: KanbanIcon,
        run: go("/prospects/pipeline"),
      },
      {
        id: "map",
        label: "Prospects — carte",
        icon: MapsLocation01Icon,
        run: go("/prospects/carte"),
      },
      {
        id: "actions",
        label: "Actions de l'équipe",
        icon: TaskDaily01Icon,
        run: go("/actions"),
      },
      {
        id: "agenda",
        label: "Agenda de l'équipe",
        icon: Calendar03Icon,
        run: go("/actions/agenda"),
      },
      {
        id: "stats",
        label: "Statistiques",
        icon: DashboardSquare01Icon,
        run: go("/statistiques"),
      },
      {
        id: "documents",
        label: "Documents",
        icon: File01Icon,
        run: go("/documents"),
      },
    ]
    const settings: PaletteItem[] = [
      {
        id: "account",
        label: "Mon compte",
        icon: UserSettings01Icon,
        run: go("/parametres/compte"),
      },
      {
        id: "grids",
        label: "Grilles d'entretien",
        icon: CheckListIcon,
        run: go("/parametres/grilles"),
      },
      {
        id: "types",
        label: "Types d'établissement",
        icon: Store01Icon,
        run: go("/parametres/types"),
      },
      ...(me.role === "admin"
        ? [
            {
              id: "team",
              label: "Équipe",
              icon: UserMultiple02Icon,
              run: go("/parametres/equipe"),
            },
          ]
        : []),
      {
        id: "theme",
        label:
          resolvedTheme === "dark"
            ? "Passer en thème clair"
            : "Passer en thème sombre",
        icon: Moon02Icon,
        shortcut: "D",
        run: () => setTheme(resolvedTheme === "dark" ? "light" : "dark"),
      },
    ]
    const result: PaletteGroup[] = [
      {
        value: "Créer",
        items: [
          {
            id: "new-prospect",
            label: "Nouveau prospect",
            icon: UserAdd01Icon,
            shortcut: "C",
            run: newProspect,
          },
          {
            id: "new-document",
            label: "Nouveau document",
            icon: NoteAddIcon,
            run: newDocument,
          },
        ],
      },
      { value: "Aller à", items: nav },
      { value: "Paramètres", items: settings },
    ]
    // Prospects et documents seulement quand on cherche : la liste resterait
    // sinon interminable
    if (query.trim()) {
      result.push(
        {
          value: "Prospects",
          items: prospects.map((p) => ({
            id: `p-${p.id}`,
            label: p.establishment,
            hint: [p.city, p.contactName].filter(Boolean).join(" · "),
            icon: UserGroupIcon,
            run: go(`/prospects/${p.id}`),
          })),
        },
        {
          value: "Documents",
          items: nodes.map((n) => ({
            id: `d-${n.id}`,
            label: displayTitle(n.title),
            icon: File01Icon,
            run: go(`/documents/${n.id}`),
          })),
        }
      )
    }
    return result
  }, [
    router,
    me.role,
    me.viewDefaults,
    resolvedTheme,
    setTheme,
    newProspect,
    newDocument,
    query,
    prospects,
    nodes,
  ])

  function run(item: PaletteItem) {
    setPalette(false)
    item.run()
  }

  const value = useMemo(
    () => ({ openPalette, newProspect, newDocument }),
    [openPalette, newProspect, newDocument]
  )

  return (
    <Context.Provider value={value}>
      {children}
      <CommandDialog open={palette} onOpenChange={setPalette}>
        <CommandDialogPopup>
          <Command
            items={groups}
            onValueChange={setQuery}
            onItemHighlighted={(item) => {
              highlighted.current = item as PaletteItem | undefined
            }}
            itemToStringValue={(item) => {
              const entry = item as PaletteItem
              return `${entry.label} ${entry.hint ?? ""}`
            }}
            limit={60}
          >
            <CommandInput
              placeholder="Rechercher un prospect, un document, une page…"
              onKeyDown={(event) => {
                if (event.key !== "Enter" || !highlighted.current) return
                event.preventDefault()
                run(highlighted.current)
              }}
            />
            <CommandEmpty>Aucun résultat.</CommandEmpty>
            <CommandList>
              {(group: PaletteGroup) => (
                <CommandGroup key={group.value} items={group.items}>
                  <CommandGroupLabel>{group.value}</CommandGroupLabel>
                  <CommandCollection>
                    {(item: PaletteItem) => (
                      <CommandItem
                        key={item.id}
                        value={item}
                        onClick={() => run(item)}
                        className="gap-2.5"
                      >
                        <Icon icon={item.icon} className="size-4 opacity-70" />
                        <span className="truncate">{item.label}</span>
                        {item.hint && (
                          <span className="truncate text-xs text-muted-foreground">
                            {item.hint}
                          </span>
                        )}
                        {item.shortcut && (
                          <CommandShortcut>{item.shortcut}</CommandShortcut>
                        )}
                      </CommandItem>
                    )}
                  </CommandCollection>
                </CommandGroup>
              )}
            </CommandList>
            <CommandFooter>
              <span className="flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <KbdGroup>
                    <Kbd>↑</Kbd>
                    <Kbd>↓</Kbd>
                  </KbdGroup>
                  naviguer
                </span>
                <span className="flex items-center gap-1">
                  <Kbd>↵</Kbd>
                  ouvrir
                </span>
              </span>
              <span className="flex items-center gap-1">
                <Kbd>Échap</Kbd>
                fermer
              </span>
            </CommandFooter>
          </Command>
        </CommandDialogPopup>
      </CommandDialog>
      <ProspectFormDialog
        open={prospectDialog}
        onOpenChange={setProspectDialog}
      />
    </Context.Provider>
  )
}
