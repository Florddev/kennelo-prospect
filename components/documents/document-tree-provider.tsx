"use client"

import { usePathname, useRouter } from "next/navigation"
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react"

import { toastManager } from "@/components/ui/toast"
import {
  createDocument,
  deleteDocument,
  moveDocument,
} from "@/lib/documents/actions"
import {
  ancestorsOf,
  buildTree,
  canMoveUnder,
  planMove,
  type DocumentNode,
  type DocumentTreeItem,
} from "@/lib/documents/tree"

type TreeContext = {
  nodes: DocumentNode[]
  tree: DocumentTreeItem[]
  /** Document affiché, d'après l'adresse */
  currentId: string | null
  expanded: ReadonlySet<string>
  setExpanded: (id: string, open: boolean) => void
  /** Titre tapé dans l'éditeur, affiché avant même l'enregistrement */
  renameLocal: (id: string, title: string) => void
  create: (options?: {
    parentId?: string | null
    prospectId?: string | null
  }) => Promise<void>
  move: (id: string, parentId: string | null, index: number) => void
  remove: (id: string) => Promise<boolean>
  creating: boolean
}

const Context = createContext<TreeContext | null>(null)

export function useDocumentTree() {
  const value = useContext(Context)
  if (!value) throw new Error("useDocumentTree hors de DocumentTreeProvider")
  return value
}

const EXPANDED_KEY = "kennelo.documents.expanded"

function readExpanded() {
  try {
    const raw = window.localStorage.getItem(EXPANDED_KEY)
    return new Set<string>(raw ? (JSON.parse(raw) as string[]) : [])
  } catch {
    return new Set<string>()
  }
}

export function DocumentTreeProvider({
  nodes: serverNodes,
  children,
}: {
  nodes: DocumentNode[]
  children: React.ReactNode
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [creating, startCreate] = useTransition()

  // Copie locale : déplacements et suppressions s'affichent sans attendre
  // le serveur, puis la version du serveur reprend la main.
  const [nodes, setNodes] = useState(serverNodes)
  const [titles, setTitles] = useState<Record<string, string>>({})
  const [previous, setPrevious] = useState(serverNodes)
  if (serverNodes !== previous) {
    setPrevious(serverNodes)
    setNodes(serverNodes)
    // Un titre déjà enregistré n'a plus besoin de sa copie locale
    setTitles((prev) =>
      Object.fromEntries(
        Object.entries(prev).filter(
          ([id, title]) =>
            serverNodes.find((n) => n.id === id)?.title !== title.trim()
        )
      )
    )
  }

  const currentId = pathname.match(/^\/documents\/([^/]+)/)?.[1] ?? null

  // Le document ouvert reste visible : ses parents sont dépliés à
  // l'arrivée sur la page, puis chacun replie ce qu'il veut.
  const withAncestors = (base: ReadonlySet<string>, id: string | null) => {
    const ids = id ? ancestorsOf(nodes, id).map((a) => a.id) : []
    if (ids.every((a) => base.has(a))) return base
    return new Set([...base, ...ids])
  }
  const [expanded, setExpandedState] = useState<ReadonlySet<string>>(() =>
    withAncestors(new Set(), currentId)
  )
  const [lastCurrent, setLastCurrent] = useState(currentId)
  if (currentId !== lastCurrent) {
    setLastCurrent(currentId)
    setExpandedState(withAncestors(expanded, currentId))
  }

  // localStorage n'existe qu'au navigateur : lu après le premier rendu,
  // puis tenu à jour à chaque pliage
  const restored = useRef(false)
  useEffect(() => {
    if (!restored.current) {
      restored.current = true
      const saved = readExpanded()
      if (saved.size > 0) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setExpandedState((prev) => new Set([...prev, ...saved]))
      }
      return
    }
    window.localStorage.setItem(EXPANDED_KEY, JSON.stringify([...expanded]))
  }, [expanded])

  const merged = useMemo(
    () =>
      nodes.map((n) =>
        titles[n.id] !== undefined ? { ...n, title: titles[n.id] } : n
      ),
    [nodes, titles]
  )

  const setExpanded = useCallback((id: string, open: boolean) => {
    setExpandedState((prev) => {
      if (prev.has(id) === open) return prev
      const next = new Set(prev)
      if (open) next.add(id)
      else next.delete(id)
      return next
    })
  }, [])

  const renameLocal = useCallback((id: string, title: string) => {
    setTitles((prev) => ({ ...prev, [id]: title }))
  }, [])

  const create = useCallback<TreeContext["create"]>(
    (options = {}) =>
      new Promise<void>((resolve) => {
        startCreate(async () => {
          const result = await createDocument(options)
          if (!result.ok) {
            toastManager.add({ type: "error", title: result.message })
          } else {
            if (options.parentId) setExpanded(options.parentId, true)
            router.push(`/documents/${result.id}`)
          }
          resolve()
        })
      }),
    [router, setExpanded]
  )

  const move = useCallback<TreeContext["move"]>(
    (id, parentId, index) => {
      if (!canMoveUnder(nodes, id, parentId)) return
      const updates = new Map(
        planMove(nodes, id, parentId, index).map((u) => [u.id, u])
      )
      setNodes((prev) =>
        prev.map((n) => {
          const u = updates.get(n.id)
          return u ? { ...n, parentId: u.parentId, position: u.position } : n
        })
      )
      if (parentId) setExpanded(parentId, true)
      void moveDocument(id, parentId, index).then((result) => {
        if (!result.ok) {
          toastManager.add({ type: "error", title: result.message })
          setNodes(serverNodes)
        }
      })
    },
    [nodes, serverNodes, setExpanded]
  )

  const remove = useCallback<TreeContext["remove"]>(
    async (id) => {
      const result = await deleteDocument(id)
      if (!result.ok) {
        toastManager.add({ type: "error", title: result.message })
        return false
      }
      const gone = new Set(result.deleted)
      setNodes((prev) => prev.filter((n) => !gone.has(n.id)))
      if (currentId && gone.has(currentId)) {
        router.push(
          result.parentId ? `/documents/${result.parentId}` : "/documents"
        )
      }
      toastManager.add({ type: "success", title: "Document supprimé" })
      return true
    },
    [currentId, router]
  )

  const value = useMemo<TreeContext>(
    () => ({
      nodes: merged,
      tree: buildTree(merged),
      currentId,
      expanded,
      setExpanded,
      renameLocal,
      create,
      move,
      remove,
      creating,
    }),
    [
      merged,
      currentId,
      expanded,
      setExpanded,
      renameLocal,
      create,
      move,
      remove,
      creating,
    ]
  )

  return <Context.Provider value={value}>{children}</Context.Provider>
}
