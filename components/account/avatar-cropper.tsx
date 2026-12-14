"use client"

import {
  Image01Icon,
  ZoomInAreaIcon,
  ZoomOutAreaIcon,
} from "@hugeicons/core-free-icons"
import { useEffect, useRef, useState } from "react"

import { Icon } from "@/components/icon"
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
} from "@/components/ui/dialog"
import { Slider } from "@/components/ui/slider"
import { toastManager } from "@/components/ui/toast"

/** Côté du cadre de recadrage, à l'écran */
const VIEW = 280
/** Côté de l'image envoyée */
const OUTPUT = 256
const MAX_ZOOM = 4

type Frame = { zoom: number; x: number; y: number }

/**
 * Recadrage de la photo : on déplace l'image au doigt ou à la souris, on
 * zoome avec le curseur ou la molette. Le cercle montre ce qui sera gardé.
 */
export function AvatarCropper({
  file,
  pending,
  onCancel,
  onConfirm,
}: {
  file: File | null
  pending: boolean
  onCancel: () => void
  onConfirm: (blob: Blob) => void
}) {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [frame, setFrame] = useState<Frame>({ zoom: 1, x: 0, y: 0 })
  const drag = useRef<{ x: number; y: number; frame: Frame } | null>(null)

  // Charge l'image choisie et la centre, sans marge vide
  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const scale = VIEW / Math.min(img.naturalWidth, img.naturalHeight)
      setImage(img)
      setFrame({
        zoom: 1,
        x: (VIEW - img.naturalWidth * scale) / 2,
        y: (VIEW - img.naturalHeight * scale) / 2,
      })
    }
    img.onerror = () => {
      toastManager.add({ type: "error", title: "Image illisible" })
      onCancel()
    }
    img.src = url
    return () => {
      URL.revokeObjectURL(url)
      setImage(null)
    }
    // onCancel change à chaque rendu du parent : seul le fichier compte
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [file])

  const baseScale = image
    ? VIEW / Math.min(image.naturalWidth, image.naturalHeight)
    : 1
  const scale = baseScale * frame.zoom

  /** L'image couvre toujours le cadre : pas de bord vide */
  function clamp(next: Frame): Frame {
    if (!image) return next
    const s = baseScale * next.zoom
    const w = image.naturalWidth * s
    const h = image.naturalHeight * s
    return {
      zoom: next.zoom,
      x: Math.min(0, Math.max(VIEW - w, next.x)),
      y: Math.min(0, Math.max(VIEW - h, next.y)),
    }
  }

  /** Zoome en gardant fixe le point visé (le centre par défaut) */
  function zoomTo(zoom: number, at = { x: VIEW / 2, y: VIEW / 2 }) {
    setFrame((current) => {
      const z = Math.min(MAX_ZOOM, Math.max(1, zoom))
      const ratio = z / current.zoom
      return clamp({
        zoom: z,
        x: at.x - (at.x - current.x) * ratio,
        y: at.y - (at.y - current.y) * ratio,
      })
    })
  }

  function exportCrop() {
    if (!image) return
    const canvas = document.createElement("canvas")
    canvas.width = canvas.height = OUTPUT
    const side = VIEW / scale
    canvas
      .getContext("2d")!
      .drawImage(
        image,
        -frame.x / scale,
        -frame.y / scale,
        side,
        side,
        0,
        0,
        OUTPUT,
        OUTPUT
      )
    canvas.toBlob((blob) => blob && onConfirm(blob), "image/webp", 0.85)
  }

  return (
    <Dialog open={file !== null} onOpenChange={(open) => !open && onCancel()}>
      <DialogPopup className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Recadrer la photo</DialogTitle>
          <DialogDescription>
            Faites glisser l&apos;image et zoomez pour choisir ce qui apparaît.
          </DialogDescription>
        </DialogHeader>
        <DialogPanel className="flex flex-col items-center gap-4">
          <div
            className="relative cursor-grab touch-none overflow-hidden rounded-xl bg-muted select-none active:cursor-grabbing"
            style={{ width: VIEW, height: VIEW }}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId)
              drag.current = { x: event.clientX, y: event.clientY, frame }
            }}
            onPointerMove={(event) => {
              const start = drag.current
              if (!start) return
              setFrame(
                clamp({
                  zoom: start.frame.zoom,
                  x: start.frame.x + event.clientX - start.x,
                  y: start.frame.y + event.clientY - start.y,
                })
              )
            }}
            onPointerUp={() => (drag.current = null)}
            onPointerCancel={() => (drag.current = null)}
            onWheel={(event) => {
              const box = event.currentTarget.getBoundingClientRect()
              zoomTo(frame.zoom * (event.deltaY < 0 ? 1.1 : 1 / 1.1), {
                x: event.clientX - box.left,
                y: event.clientY - box.top,
              })
            }}
          >
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element -- image locale, en cours de recadrage
              <img
                src={image.src}
                alt=""
                draggable={false}
                className="pointer-events-none absolute top-0 left-0 max-w-none origin-top-left"
                style={{
                  width: image.naturalWidth * scale,
                  height: image.naturalHeight * scale,
                  transform: `translate(${frame.x}px, ${frame.y}px)`,
                }}
              />
            ) : (
              <div className="flex size-full items-center justify-center text-muted-foreground">
                <Icon icon={Image01Icon} className="size-8" />
              </div>
            )}
            {/* Ce qui reste hors du cercle est assombri */}
            <div className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_9999px_rgb(0_0_0/0.5)] ring-2 ring-white/80" />
          </div>
          <div className="flex w-full items-center gap-3">
            <Icon
              icon={ZoomOutAreaIcon}
              className="size-4 shrink-0 text-muted-foreground"
            />
            <Slider
              aria-label="Zoom"
              min={1}
              max={MAX_ZOOM}
              step={0.01}
              value={frame.zoom}
              onValueChange={(value) =>
                zoomTo(Array.isArray(value) ? value[0] : value)
              }
            />
            <Icon
              icon={ZoomInAreaIcon}
              className="size-4 shrink-0 text-muted-foreground"
            />
          </div>
        </DialogPanel>
        <DialogFooter>
          <DialogClose render={<Button variant="ghost" />}>Annuler</DialogClose>
          <Button loading={pending} disabled={!image} onClick={exportCrop}>
            Enregistrer la photo
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  )
}
