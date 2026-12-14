// Vues par défaut des pages de données : chaque page retient une adresse
// (vue + filtres) que la barre latérale et la palette ouvrent ensuite.

export const VIEW_PAGES = {
  prospects: { label: "Prospects", base: "/prospects", mine: false },
  "my-prospects": { label: "Mes prospects", base: "/prospects", mine: true },
  actions: { label: "Actions", base: "/actions", mine: false },
  "my-actions": { label: "Mes actions", base: "/actions", mine: true },
} as const

export type ViewPage = keyof typeof VIEW_PAGES

const VIEW_PATHS: Record<string, string[]> = {
  "/prospects": ["/prospects", "/prospects/pipeline", "/prospects/carte"],
  "/actions": ["/actions", "/actions/agenda"],
}

// Paramètres propres à une visite, jamais retenus
const TRANSIENT = ["p", "mois"]

/** Page de données à laquelle appartient cette adresse, ou null */
export function viewPageOf(pathname: string, params: URLSearchParams) {
  const mine = params.get("responsable") === "moi"
  for (const [key, page] of Object.entries(VIEW_PAGES))
    if (page.mine === mine && VIEW_PATHS[page.base].includes(pathname))
      return key as ViewPage
  return null
}

/** Adresse de la vue affichée, sans les paramètres d'une seule visite */
export function viewUrl(pathname: string, params: URLSearchParams) {
  const kept = new URLSearchParams(params)
  for (const key of TRANSIENT) kept.delete(key)
  kept.sort()
  const query = kept.toString()
  return query ? `${pathname}?${query}` : pathname
}

/** Adresse d'origine de chaque page, avant tout réglage */
export function initialViewUrl(page: ViewPage) {
  const { base, mine } = VIEW_PAGES[page]
  return mine ? `${base}?responsable=moi` : base
}

/** Adresse à ouvrir pour une page : la vue retenue, sinon celle d'origine */
export function viewHref(page: ViewPage, defaults: Record<string, string>) {
  return defaults[page] ?? initialViewUrl(page)
}

/** Une vue retenue doit rester une vue de sa page */
export function isViewUrlOf(page: ViewPage, url: string) {
  if (url.length > 500 || !url.startsWith("/")) return false
  const parsed = new URL(url, "http://local")
  return viewPageOf(parsed.pathname, parsed.searchParams) === page
}
