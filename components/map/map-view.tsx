"use client"

import "maplibre-gl/dist/maplibre-gl.css"

import { CenterFocusIcon } from "@hugeicons/core-free-icons"
import type { Map as MapLibre, MapMouseEvent } from "maplibre-gl"
import { useTheme } from "next-themes"
import {
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { createPortal } from "react-dom"

import { Icon } from "@/components/icon"
import { Button } from "@/components/ui/button"

// Fonds de carte OpenFreeMap : libres, sans clé ni quota
const STYLES = {
  light: "https://tiles.openfreemap.org/styles/positron",
  dark: "https://tiles.openfreemap.org/styles/dark",
}
// France métropolitaine, tant qu'aucun prospect n'est placé
const FRANCE = { center: [2.4, 46.6] as [number, number], zoom: 4.6 }

export type MapPoint = { id: string; latitude: number; longitude: number }

type Loaded = { map: MapLibre; lib: typeof import("maplibre-gl") }

/**
 * Carte MapLibre ; chaque point est dessiné par `renderMarker`, rendu dans
 * React (portail) pour garder le thème et les composants de l'app.
 * Chargée côté client uniquement (`next/dynamic` avec `ssr: false`).
 */
export function MapView({
  points,
  selectedId,
  onSelect,
  renderMarker,
}: {
  points: MapPoint[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  renderMarker: (id: string) => ReactNode
}) {
  const container = useRef<HTMLDivElement>(null)
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  // Carte impossible à créer (WebGL2 absent ou désactivé, script non chargé)
  const [failure, setFailure] = useState<"webgl" | "other" | null>(null)
  const { resolvedTheme } = useTheme()
  const style = STYLES[resolvedTheme === "dark" ? "dark" : "light"]
  const appliedStyle = useRef(style)

  // Un élément par point, que MapLibre positionne et où React dessine
  const ids = points.map((p) => p.id).join(",")
  const elements = useMemo(
    () =>
      new Map(
        ids
          ? ids.split(",").map((id) => [id, document.createElement("div")])
          : []
      ),
    [ids]
  )

  useEffect(() => {
    let cancelled = false
    let map: MapLibre | undefined
    import("maplibre-gl")
      .then((lib) => {
        if (cancelled || !container.current) return
        lib.setWorkerUrl("/vendor/maplibre-worker")
        try {
          map = new lib.Map({
            container: container.current,
            style: appliedStyle.current,
            ...FRANCE,
            attributionControl: { compact: true },
          })
        } catch (error) {
          console.warn("Carte indisponible :", error)
          setFailure(/webgl/i.test(String(error)) ? "webgl" : "other")
          return
        }
        map.addControl(new lib.NavigationControl({ showCompass: false }))
        setLoaded({ map, lib })
      })
      .catch((error) => {
        console.warn("Carte indisponible :", error)
        if (!cancelled) setFailure("other")
      })
    return () => {
      cancelled = true
      map?.remove()
    }
  }, [])

  // Thème clair ou sombre ; les marqueurs ne dépendent pas du style
  useEffect(() => {
    if (!loaded || appliedStyle.current === style) return
    appliedStyle.current = style
    loaded.map.setStyle(style)
  }, [loaded, style])

  useEffect(() => {
    if (!loaded) return
    const markers = points.flatMap((p) => {
      const element = elements.get(p.id)
      if (!element) return []
      return new loaded.lib.Marker({ element })
        .setLngLat([p.longitude, p.latitude])
        .addTo(loaded.map)
    })
    return () => markers.forEach((marker) => marker.remove())
  }, [loaded, elements, points])

  // Le point choisi passe au-dessus des autres
  useEffect(() => {
    const element = selectedId ? elements.get(selectedId) : undefined
    if (!element) return
    element.style.zIndex = "1"
    return () => {
      element.style.zIndex = ""
    }
  }, [elements, selectedId])

  function fitToPoints(animate: boolean) {
    if (!loaded || points.length === 0) return
    const bounds = new loaded.lib.LngLatBounds()
    for (const p of points) bounds.extend([p.longitude, p.latitude])
    loaded.map.fitBounds(bounds, {
      padding: 72,
      maxZoom: 12,
      duration: animate ? 600 : 0,
    })
  }
  const fitted = useRef(false)
  const fitOnChange = useEffectEvent(() => {
    fitToPoints(fitted.current)
    fitted.current = true
  })

  // Chaque filtre recadre sur les résultats
  useEffect(() => {
    if (loaded) fitOnChange()
  }, [loaded, ids])

  const showSelected = useEffectEvent(() => {
    const point = points.find((p) => p.id === selectedId)
    if (!loaded || !point) return
    const { map } = loaded
    const at: [number, number] = [point.longitude, point.latitude]
    if (!map.getBounds().contains(at) || map.getZoom() < 9)
      map.flyTo({ center: at, zoom: Math.max(map.getZoom(), 12) })
  })
  useEffect(() => {
    showSelected()
  }, [loaded, selectedId])

  const deselect = useEffectEvent(() => onSelect(null))
  useEffect(() => {
    if (!loaded) return
    const onClick = (event: MapMouseEvent) => {
      const target = event.originalEvent.target as Element | null
      if (!target?.closest(".maplibregl-marker")) deselect()
    }
    loaded.map.on("click", onClick)
    return () => {
      loaded.map.off("click", onClick)
    }
  }, [loaded])

  if (failure)
    return (
      <div className="absolute inset-0 flex items-center justify-center p-6">
        <div className="flex max-w-sm flex-col items-center gap-2 text-center text-sm">
          <p className="font-medium">La carte ne peut pas s’afficher</p>
          <p className="text-muted-foreground">
            {failure === "webgl"
              ? "Ce navigateur n’a pas accès à WebGL2, nécessaire pour dessiner la carte. Activez l’accélération matérielle dans ses réglages, puis rechargez la page, ou ouvrez-la dans un autre navigateur."
              : "Le module de carte n’a pas pu se charger. Rechargez la page ; si le problème persiste, essayez un autre navigateur."}
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-1"
            onClick={() => window.location.reload()}
          >
            Recharger
          </Button>
        </div>
      </div>
    )

  return (
    <div className="absolute inset-0">
      <div ref={container} className="size-full" />
      {points.length > 0 && (
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="Voir tous les résultats"
          title="Voir tous les résultats"
          className="absolute top-20 right-2.5 shadow-sm"
          onClick={() => fitToPoints(true)}
        >
          <Icon icon={CenterFocusIcon} />
        </Button>
      )}
      {loaded &&
        points.map((p) => {
          const element = elements.get(p.id)
          return element
            ? createPortal(renderMarker(p.id), element, p.id)
            : null
        })}
    </div>
  )
}
