/** Entrée légère de l'arborescence : ce que la barre latérale affiche */
export type DocumentNode = {
  id: string
  title: string
  parentId: string | null
  position: number
}

export type DocumentTreeItem = DocumentNode & { children: DocumentTreeItem[] }

export const UNTITLED = "Sans titre"

export const TITLE_MAX = 200

export const displayTitle = (title: string) => title.trim() || UNTITLED

const byPosition = (a: DocumentNode, b: DocumentNode) =>
  a.position - b.position || a.id.localeCompare(b.id)

/** Documents rangés par parent, chaque liste dans l'ordre d'affichage */
export function groupByParent(nodes: readonly DocumentNode[]) {
  const groups = new Map<string | null, DocumentNode[]>()
  for (const node of nodes) {
    const list = groups.get(node.parentId) ?? []
    list.push(node)
    groups.set(node.parentId, list)
  }
  for (const list of groups.values()) list.sort(byPosition)
  return groups
}

export function buildTree(nodes: readonly DocumentNode[]): DocumentTreeItem[] {
  const groups = groupByParent(nodes)
  const build = (parentId: string | null): DocumentTreeItem[] =>
    (groups.get(parentId) ?? []).map((node) => ({
      ...node,
      children: build(node.id),
    }))
  return build(null)
}

/** Parents successifs d'un document, de la racine vers lui (exclu) */
export function ancestorsOf(nodes: readonly DocumentNode[], id: string) {
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const chain: DocumentNode[] = []
  const seen = new Set<string>([id])
  let parentId = byId.get(id)?.parentId ?? null
  while (parentId && !seen.has(parentId)) {
    const parent = byId.get(parentId)
    if (!parent) break
    seen.add(parentId)
    chain.unshift(parent)
    parentId = parent.parentId
  }
  return chain
}

/** Identifiants des sous-documents, à toutes les profondeurs */
export function descendantIds(nodes: readonly DocumentNode[], id: string) {
  const groups = groupByParent(nodes)
  const ids = new Set<string>()
  const visit = (parentId: string) => {
    for (const child of groups.get(parentId) ?? []) {
      if (ids.has(child.id)) continue
      ids.add(child.id)
      visit(child.id)
    }
  }
  visit(id)
  return ids
}

/**
 * Déplace `id` sous `parentId`, à la place `index` parmi ses nouveaux voisins.
 * Renvoie les positions à enregistrer ; les voisins sont renumérotés 1, 2, 3…
 */
export function planMove(
  nodes: readonly DocumentNode[],
  id: string,
  parentId: string | null,
  index: number
): { id: string; parentId: string | null; position: number }[] {
  const siblings = (groupByParent(nodes).get(parentId) ?? []).filter(
    (n) => n.id !== id
  )
  const at = Math.max(0, Math.min(index, siblings.length))
  const order = [
    ...siblings.slice(0, at).map((n) => n.id),
    id,
    ...siblings.slice(at).map((n) => n.id),
  ]
  return order.map((nodeId, i) => ({ id: nodeId, parentId, position: i + 1 }))
}

/** Un document ne peut pas devenir l'enfant de lui-même ou d'un de ses enfants */
export function canMoveUnder(
  nodes: readonly DocumentNode[],
  id: string,
  parentId: string | null
) {
  if (parentId === null) return true
  if (parentId === id) return false
  return !descendantIds(nodes, id).has(parentId)
}
