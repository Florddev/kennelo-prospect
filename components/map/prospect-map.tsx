"use client"

import {
  Call02Icon,
  Cancel01Icon,
  LinkSquare02Icon,
  Navigation03Icon,
  TaskDaily01Icon,
  SidebarLeftIcon,
  SidebarRightIcon,
} from "@hugeicons/core-free-icons"
import dynamic from "next/dynamic"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import {
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react"

import { Icon } from "@/components/icon"
import { PlacePreview } from "@/components/places/place-card"
import { directionsUrl } from "@/lib/places/input"
import {
  filterProspects,
  MapFilterBar,
  NO_MAP_FILTERS,
  type MapFilters,
} from "@/components/map/map-filters"
import { StatusPin } from "@/components/map/status-pin"
import { OwnerAvatar, OwnerName } from "@/components/owner-avatar"
import { ProspectDrawer } from "@/components/pipeline/prospect-drawer"
import { useStatusMoves } from "@/components/pipeline/use-status-moves"
import { useEstablishmentTypes } from "@/components/prospects/establishment-types-provider"
import { ProspectAvatar } from "@/components/prospects/prospect-avatar"
import { StatusBadge, StatusDot } from "@/components/prospects/status-badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import { formatDue, isOverdue } from "@/lib/format"
import { gridIcons } from "@/lib/grid/icons"
import { locatePending } from "@/lib/prospects/actions"
import {
  PROSPECT_STATUSES,
  STATUS_META,
  type ProspectStatus,
} from "@/lib/prospects/constants"
import { pendingActions } from "@/lib/prospects/follow-up"
import type { BoardProspect } from "@/lib/prospects/queries"
import { cn } from "@/lib/utils"

const MapView = dynamic(
  () => import("@/components/map/map-view").then((m) => m.MapView),
  { ssr: false, loading: () => <Skeleton className="absolute inset-0" /> }
)

const hasPosition = (p: BoardProspect) =>
  p.latitude != null && p.longitude != null

const byName = (a: BoardProspect, b: BoardProspect) =>
  a.establishment.localeCompare(b.establishment, "fr")

const addressOf = (p: BoardProspect) =>
  [p.address, [p.postalCode, p.city].filter(Boolean).join(" ")]
    .filter(Boolean)
    .join(", ")

/** Pourquoi un prospect n'est pas sur la carte */
function missingReason(p: BoardProspect, unreachable: boolean) {
  if (p.geoSource === null)
    return unreachable
      ? "Service d'adresses injoignable"
      : "Localisation en attente"
  return addressOf(p) ? "Adresse introuvable" : "Adresse manquante"
}

/** Toggle d'une valeur dans une liste de filtres */
const toggle = <T,>(list: T[], value: T) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value]

/**
 * Localise les prospects sans position (créés avant la carte, ou quand le
 * service d'adresses ne répondait pas), par lots, puis rafraîchit la carte
 */
function useLocatePending(pending: number) {
  const router = useRouter()
  const [locating, startLocating] = useTransition()
  const [failed, setFailed] = useState(false)
  const started = useRef(false)

  function locate() {
    startLocating(async () => {
      for (;;) {
        const result = await locatePending().catch(() => null)
        // Aucun localisé alors qu'il en reste : service injoignable
        if (!result || (result.located === 0 && result.remaining > 0)) {
          setFailed(true)
          break
        }
        router.refresh()
        if (result.remaining === 0) break
      }
    })
  }

  const start = useEffectEvent(locate)
  useEffect(() => {
    if (pending === 0 || started.current) return
    started.current = true
    start()
  }, [pending])

  return {
    locating,
    failed: failed && !locating && pending > 0,
    retry: () => {
      setFailed(false)
      locate()
    },
  }
}

export function ProspectMap({
  prospects,
  focusId,
}: {
  prospects: BoardProspect[]
  focusId?: string
}) {
  const { items, byId, move, lostDialog } = useStatusMoves(prospects)
  const { types } = useEstablishmentTypes()
  const [filters, setFilters] = useState<MapFilters>(NO_MAP_FILTERS)
  const [selectedId, setSelectedId] = useState<string | null>(focusId ?? null)
  // Le contenu reste affiché pendant l'animation de fermeture
  const [opened, setOpened] = useState({ id: "", open: false })
  const pending = items.filter((p) => p.geoSource === null).length
  const { locating, failed, retry } = useLocatePending(pending)

  const visible = useMemo(
    () => filterProspects(items, filters).sort(byName),
    [items, filters]
  )
  const placed = visible.filter(hasPosition)
  const unplaced = visible.filter((p) => !hasPosition(p))
  const points = useMemo(
    () =>
      visible.flatMap((p) =>
        p.latitude != null && p.longitude != null
          ? [{ id: p.id, latitude: p.latitude, longitude: p.longitude }]
          : []
      ),
    [visible]
  )
  const selected = placed.find((p) => p.id === selectedId)
  // Aperçu au survol d'un point : un seul à la fois, chargé à la demande
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  // Légende : comptes sans le filtre qu'elle commande
  const byStatus = filterProspects(items, { ...filters, statuses: [] })
  const bySegment = filterProspects(items, { ...filters, segments: [] })

  // La liste suit le point choisi sur la carte
  useEffect(() => {
    if (selectedId)
      document
        .getElementById(`map-item-${selectedId}`)
        ?.scrollIntoView({ block: "nearest", behavior: "smooth" })
  }, [selectedId])

  const open = (id: string) => setOpened({ id, open: true })

  // Liste masquée (?liste=masquee) : retenue avec la vue par défaut de la page
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const hiddenInUrl = params.get("liste") === "masquee"
  // Affiché tout de suite, avant que l'adresse ne soit mise à jour
  const [listHidden, setListHidden] = useState(hiddenInUrl)
  const [seen, setSeen] = useState(hiddenInUrl)
  if (seen !== hiddenInUrl) {
    setSeen(hiddenInUrl)
    setListHidden(hiddenInUrl)
  }
  const toggleList = () => {
    const next = new URLSearchParams(params)
    if (listHidden) next.delete("liste")
    else next.set("liste", "masquee")
    setListHidden(!listHidden)
    const query = next.toString()
    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    })
  }

  return (
    <div className="flex h-[calc(100svh-3rem)] min-w-0 flex-col md:h-[calc(100svh-4rem)]">
      <MapFilterBar
        filters={filters}
        onChange={setFilters}
        total={items.length}
        resultCount={visible.length}
      >
        <Button
          variant="outline"
          size="sm"
          aria-pressed={!listHidden}
          aria-controls="map-prospect-list"
          onClick={toggleList}
        >
          <Icon icon={listHidden ? SidebarRightIcon : SidebarLeftIcon} />
          {listHidden ? "Afficher la liste" : "Masquer la liste"}
        </Button>
      </MapFilterBar>

      <div className="flex min-h-0 flex-1 flex-col gap-3 px-4 pb-4 md:px-6 lg:flex-row">
        <div className="relative min-h-72 flex-1 overflow-hidden rounded-xl border bg-muted lg:order-last">
          <MapView
            points={points}
            selectedId={selectedId}
            onSelect={setSelectedId}
            renderMarker={(id) => {
              const p = byId(id)
              if (!p) return null
              const isSelected = id === selectedId
              const hovered = id === hoveredId && !isSelected
              // Le point survolé passe au-dessus des autres (et de son aperçu)
              const raise = (element: HTMLElement, up: boolean) => {
                const marker = element.parentElement
                if (marker)
                  marker.style.zIndex = up ? "2" : isSelected ? "1" : ""
              }
              const enter = (e: { currentTarget: HTMLElement }) => {
                raise(e.currentTarget, true)
                setHoveredId(id)
              }
              const leave = (e: { currentTarget: HTMLElement }) => {
                raise(e.currentTarget, false)
                setHoveredId((current) => (current === id ? null : current))
              }
              return (
                <button
                  type="button"
                  aria-label={`${p.establishment}, ${STATUS_META[p.status].label}`}
                  aria-pressed={isSelected}
                  onClick={() => setSelectedId(id)}
                  onMouseEnter={enter}
                  onMouseLeave={leave}
                  onFocus={enter}
                  onBlur={leave}
                  className="group relative flex cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <StatusPin
                    status={p.status}
                    segments={p.segments}
                    size="lg"
                    className={cn(
                      "transition-transform group-hover:scale-110",
                      isSelected &&
                        "scale-125 ring-2 ring-primary group-hover:scale-125"
                    )}
                  />
                  {isSelected && (
                    <span className="pointer-events-none absolute top-1/2 left-full ml-2 -translate-y-1/2 rounded-md bg-popover px-1.5 py-0.5 text-xs font-medium whitespace-nowrap text-popover-foreground shadow-md">
                      {p.establishment}
                    </span>
                  )}
                  {hovered && <MarkerPreview prospect={p} />}
                </button>
              )
            }}
          />

          {locating && (
            <div
              role="status"
              className="absolute top-3 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full border bg-popover px-3 py-1.5 text-sm shadow-md"
            >
              <Spinner className="size-4" />
              Localisation de {pending} adresse{pending > 1 ? "s" : ""}…
            </div>
          )}
          {failed && (
            <div
              role="alert"
              className="absolute top-3 left-1/2 z-10 flex w-max max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center gap-3 rounded-xl border bg-popover py-1.5 pr-1.5 pl-3 text-sm shadow-md"
            >
              <span>
                Service d&apos;adresses injoignable : {pending} prospect
                {pending > 1 ? "s" : ""} sans position.
              </span>
              <Button size="sm" variant="outline" onClick={retry}>
                Réessayer
              </Button>
            </div>
          )}

          {selected && (
            <SelectedCard
              prospect={selected}
              onClose={() => setSelectedId(null)}
              onOpen={() => open(selected.id)}
            />
          )}

          <Legend
            statusCounts={PROSPECT_STATUSES.map((status) => ({
              status,
              count: byStatus.filter((p) => p.status === status).length,
            }))}
            segmentCounts={types.map((type) => ({
              segment: type.key,
              count: bySegment.filter((p) => p.segments.includes(type.key))
                .length,
            }))}
            filters={filters}
            onChange={setFilters}
          />
        </div>

        <aside
          id="map-prospect-list"
          aria-label="Prospects affichés"
          className={cn(
            "flex max-h-[40%] min-h-0 shrink-0 flex-col overflow-hidden rounded-xl border bg-card lg:max-h-none lg:w-96",
            listHidden && "hidden"
          )}
        >
          <p className="border-b px-4 py-2.5 text-sm font-medium">
            {placed.length} sur la carte
          </p>
          <ul className="min-h-0 flex-1 overflow-y-auto p-1.5">
            {placed.map((p) => (
              <li key={p.id} id={`map-item-${p.id}`}>
                <ListItem
                  prospect={p}
                  selected={p.id === selectedId}
                  onSelect={() => setSelectedId(p.id)}
                />
              </li>
            ))}
            {placed.length === 0 && (
              <li className="px-2.5 py-6 text-center text-sm text-muted-foreground">
                Aucun prospect à afficher.
              </li>
            )}
          </ul>

          {unplaced.length > 0 && (
            <details className="border-t">
              <summary className="cursor-pointer px-4 py-2.5 text-sm font-medium">
                {unplaced.length} sans position
              </summary>
              <ul className="max-h-48 overflow-y-auto p-1.5 pt-0">
                {unplaced.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => open(p.id)}
                      className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-accent"
                    >
                      <ProspectAvatar
                        name={p.establishment}
                        iconUrl={p.iconUrl}
                        className="size-8 rounded-lg"
                        fallbackClassName="rounded-lg text-xs"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">
                          {p.establishment}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {missingReason(p, failed)}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </aside>
      </div>

      <ProspectDrawer
        prospect={byId(opened.id)}
        open={opened.open}
        onOpenChange={(open) => setOpened((current) => ({ ...current, open }))}
        onMove={move}
      />
      {lostDialog}
    </div>
  )
}

/**
 * Vignette d'un prospect : la première photo de sa fiche Google Maps,
 * sinon l'icône de son site, sinon ses initiales
 */
function ProspectThumb({
  prospect: p,
  width,
  className,
}: {
  prospect: BoardProspect
  width: number
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  if (p.photoUrl && !failed)
    return (
      // eslint-disable-next-line @next/next/no-img-element -- photo chez Google
      <img
        src={`${p.photoUrl}?w=${width}`}
        alt=""
        loading="lazy"
        onError={() => setFailed(true)}
        className={cn("bg-muted object-cover", className)}
      />
    )
  return (
    <ProspectAvatar
      name={p.establishment}
      iconUrl={p.iconUrl}
      className={cn("rounded-lg", className)}
      fallbackClassName="rounded-lg"
    />
  )
}

/** Prochaine action : contenu et échéance, en rouge si elle est dépassée */
function NextAction({ prospect: p }: { prospect: BoardProspect }) {
  const next = pendingActions(p.activities)[0]
  if (!next) return null
  const late = next.dueAt != null && isOverdue(next.dueAt)
  return (
    <span
      className={cn(
        "flex min-w-0 items-center gap-1",
        late ? "text-destructive-foreground" : "text-muted-foreground"
      )}
    >
      <Icon icon={TaskDaily01Icon} className="size-3.5 shrink-0" />
      <span className="truncate">
        {next.dueAt ? `${formatDue(next.dueAt)} · ` : ""}
        {next.content}
      </span>
    </span>
  )
}

/** Élément de la liste : de quoi reconnaître le prospect d'un coup d'œil */
function ListItem({
  prospect: p,
  selected,
  onSelect,
}: {
  prospect: BoardProspect
  selected: boolean
  onSelect: () => void
}) {
  const { format: formatSegments } = useEstablishmentTypes()
  const details = [formatSegments(p.segments), p.city].filter(Boolean)
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "flex w-full items-start gap-3 rounded-lg p-2 text-left text-sm hover:bg-accent",
        selected && "bg-accent"
      )}
    >
      <span className="relative shrink-0">
        <ProspectThumb
          prospect={p}
          width={160}
          className="size-14 rounded-lg"
        />
        {p.photoUrl && p.iconUrl && (
          <ProspectAvatar
            name={p.establishment}
            iconUrl={p.iconUrl}
            className="absolute -right-1 -bottom-1 size-6 ring-2 ring-card"
            fallbackClassName="text-[0.5rem]"
          />
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-center gap-2">
          <span className="min-w-0 flex-1 truncate font-medium">
            {p.establishment}
          </span>
          <OwnerAvatar ownerId={p.ownerId} className="size-5" />
        </span>
        {details.length > 0 && (
          <span className="truncate text-xs text-muted-foreground">
            {details.join(" · ")}
          </span>
        )}
        <span className="flex min-w-0 items-center gap-3 text-xs">
          <span className="flex shrink-0 items-center gap-1.5">
            <StatusDot status={p.status} />
            {STATUS_META[p.status].label}
          </span>
          <NextAction prospect={p} />
        </span>
      </span>
    </button>
  )
}

/** Aperçu au survol d'un point de la carte */
function MarkerPreview({ prospect: p }: { prospect: BoardProspect }) {
  const { format: formatSegments } = useEstablishmentTypes()
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute bottom-full left-1/2 mb-2 flex w-64 -translate-x-1/2 flex-col overflow-hidden rounded-xl border bg-popover text-left text-sm text-popover-foreground shadow-lg"
    >
      {p.photoUrl && (
        <ProspectThumb
          prospect={p}
          width={512}
          className="h-28 w-full rounded-none"
        />
      )}
      <span className="flex flex-col gap-1.5 p-3">
        <span className="flex items-center gap-2.5">
          <ProspectAvatar
            name={p.establishment}
            iconUrl={p.iconUrl}
            className="size-8"
            fallbackClassName="text-xs"
          />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">
              {p.establishment}
            </span>
            {p.segments.length > 0 && (
              <span className="block truncate text-xs text-muted-foreground">
                {formatSegments(p.segments)}
              </span>
            )}
          </span>
        </span>
        {addressOf(p) && (
          <span className="line-clamp-2 text-xs text-muted-foreground">
            {addressOf(p)}
          </span>
        )}
        <span className="flex items-center gap-2 text-xs">
          <StatusDot status={p.status} />
          <span className="flex-1">{STATUS_META[p.status].label}</span>
          <OwnerAvatar ownerId={p.ownerId} className="size-5" />
        </span>
        {p.phone && (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Icon icon={Call02Icon} className="size-3.5" />
            {p.phone}
          </span>
        )}
        <span className="text-xs">
          <NextAction prospect={p} />
        </span>
      </span>
    </span>
  )
}

function SelectedCard({
  prospect: p,
  onClose,
  onOpen,
}: {
  prospect: BoardProspect
  onClose: () => void
  onOpen: () => void
}) {
  const { format: formatSegments } = useEstablishmentTypes()
  const next = pendingActions(p.activities)[0]
  const directions = directionsUrl(p)

  return (
    <Card className="absolute top-3 left-3 z-10 w-80 max-w-[calc(100%-4.5rem)] gap-3 p-4 text-sm shadow-lg">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-base font-semibold">
            {p.establishment}
          </h2>
          {p.segments.length > 0 && (
            <p className="truncate text-muted-foreground">
              {formatSegments(p.segments)}
            </p>
          )}
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Fermer"
          className="-mt-1 -mr-2"
          onClick={onClose}
        >
          <Icon icon={Cancel01Icon} />
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={p.status} />
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <OwnerAvatar ownerId={p.ownerId} className="size-5" />
          <OwnerName ownerId={p.ownerId} />
        </span>
      </div>

      {p.googleMapsUrl && <PlacePreview prospectId={p.id} />}

      <div className="space-y-1 text-muted-foreground">
        {addressOf(p) && <p>{addressOf(p)}</p>}
        {p.geoSource === "city" && (
          <p className="text-xs">
            Position approximative : centre de la commune.
          </p>
        )}
        {p.phone && (
          <a
            href={`tel:${p.phone.replace(/[^\d+]/g, "")}`}
            className="flex items-center gap-1.5 hover:text-foreground"
          >
            <Icon icon={Call02Icon} className="size-3.5" />
            {p.phone}
          </a>
        )}
        {next && (
          <p className="flex items-center gap-1.5">
            <Icon icon={TaskDaily01Icon} className="size-3.5 shrink-0" />
            <span className="truncate">
              {next.content}
              {next.dueAt && ` · ${formatDue(next.dueAt)}`}
            </span>
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={onOpen}>
          Ouvrir le suivi
        </Button>
        <Button
          size="sm"
          variant="outline"
          render={
            <a
              href={directions ?? undefined}
              target="_blank"
              rel="noreferrer"
            />
          }
        >
          <Icon icon={Navigation03Icon} />
          Itinéraire
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label="Ouvrir la fiche"
          title="Ouvrir la fiche"
          render={<Link href={`/prospects/${p.id}`} />}
        >
          <Icon icon={LinkSquare02Icon} />
        </Button>
      </div>
    </Card>
  )
}

/** Légende de la carte ; chaque entrée filtre aussi les résultats */
function Legend({
  statusCounts,
  segmentCounts,
  filters,
  onChange,
}: {
  statusCounts: { status: ProspectStatus; count: number }[]
  segmentCounts: {
    segment: string
    count: number
  }[]
  filters: MapFilters
  onChange: (filters: MapFilters) => void
}) {
  const { types } = useEstablishmentTypes()
  const entry = (active: boolean, dimmed: boolean) =>
    cn(
      "flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left hover:bg-accent",
      active && "bg-accent font-medium",
      dimmed && "opacity-48"
    )

  return (
    <Card className="absolute bottom-8 left-3 z-10 hidden max-h-[calc(100%-5rem)] w-52 gap-3 overflow-y-auto p-2.5 text-xs shadow-lg sm:flex">
      <div>
        <p className="px-1.5 pb-1 font-medium text-muted-foreground">Statut</p>
        {statusCounts
          .filter(
            ({ status, count }) =>
              count > 0 || filters.statuses.includes(status)
          )
          .map(({ status, count }) => {
            const active = filters.statuses.includes(status)
            return (
              <button
                key={status}
                type="button"
                aria-pressed={active}
                className={entry(
                  active,
                  filters.statuses.length > 0 && !active
                )}
                onClick={() =>
                  onChange({
                    ...filters,
                    statuses: toggle(filters.statuses, status),
                  })
                }
              >
                <StatusPin status={status} size="sm" />
                <span className="flex-1 truncate">
                  {STATUS_META[status].label}
                </span>
                <span className="text-muted-foreground tabular-nums">
                  {count}
                </span>
              </button>
            )
          })}
      </div>
      <div>
        <p className="px-1.5 pb-1 font-medium text-muted-foreground">Type</p>
        {segmentCounts
          .filter(
            ({ segment, count }) =>
              count > 0 || filters.segments.includes(segment)
          )
          .map(({ segment, count }) => {
            const active = filters.segments.includes(segment)
            return (
              <button
                key={segment}
                type="button"
                aria-pressed={active}
                className={entry(
                  active,
                  filters.segments.length > 0 && !active
                )}
                onClick={() =>
                  onChange({
                    ...filters,
                    segments: toggle(filters.segments, segment),
                  })
                }
              >
                <Icon
                  icon={
                    gridIcons[
                      types.find((t) => t.key === segment)?.icon ?? "PawPrint"
                    ]
                  }
                  className="size-3.5 shrink-0 text-muted-foreground"
                />
                <span className="flex-1 truncate">
                  {types.find((t) => t.key === segment)?.label ?? segment}
                </span>
                <span className="text-muted-foreground tabular-nums">
                  {count}
                </span>
              </button>
            )
          })}
      </div>
    </Card>
  )
}
