"use client"

import {
  Clock01Icon,
  GoogleMapsIcon,
  LinkSquare02Icon,
  Navigation03Icon,
  StarIcon,
} from "@hugeicons/core-free-icons"
import { useEffect, useState } from "react"

import { Icon } from "@/components/icon"
import { Skeleton } from "@/components/ui/skeleton"
import type { PlaceDetails, PlacePhoto } from "@/lib/places/google"
import type { ProspectPlace } from "@/lib/places/prospect-place"
import { cn } from "@/lib/utils"

const photoSrc = (photo: PlacePhoto, width: number) =>
  `/api/places/photo?name=${encodeURIComponent(photo.name)}&w=${width}`

const STATUS: Record<string, string> = {
  CLOSED_TEMPORARILY: "Fermé temporairement",
  CLOSED_PERMANENTLY: "Fermé définitivement",
}

/** Note, nombre d'avis, ouvert ou fermé */
function Summary({ details }: { details: PlaceDetails }) {
  const closed = details.status ? STATUS[details.status] : undefined
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      {details.rating != null && (
        <span className="flex items-center gap-1">
          <Icon
            icon={StarIcon}
            className="size-3.5 fill-amber-400 text-amber-500"
          />
          <span className="font-medium tabular-nums">
            {details.rating.toLocaleString("fr-FR", {
              minimumFractionDigits: 1,
            })}
          </span>
          <span className="text-muted-foreground">
            ({details.ratingCount.toLocaleString("fr-FR")} avis)
          </span>
        </span>
      )}
      {closed ? (
        <span className="font-medium text-destructive">{closed}</span>
      ) : (
        details.openNow != null && (
          <span
            className={cn(
              "flex items-center gap-1",
              details.openNow
                ? "text-emerald-700 dark:text-emerald-400"
                : "text-muted-foreground"
            )}
          >
            <Icon icon={Clock01Icon} className="size-3.5" />
            {details.openNow ? "Ouvert" : "Fermé"} en ce moment
          </span>
        )
      )}
    </div>
  )
}

function Photo({
  photo,
  width,
  className,
}: {
  photo: PlacePhoto
  width: number
  className?: string
}) {
  return (
    <a
      href={photoSrc(photo, 1600)}
      target="_blank"
      rel="noreferrer"
      title={photo.author ? `Photo : ${photo.author}` : undefined}
      className={cn(
        "block shrink-0 overflow-hidden rounded-lg bg-muted",
        className
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- image servie par Google, taille choisie */}
      <img
        src={photoSrc(photo, width)}
        alt={
          photo.author ? `Photo de ${photo.author}` : "Photo de l'établissement"
        }
        loading="lazy"
        className="size-full object-cover transition-transform hover:scale-105"
      />
    </a>
  )
}

function Attribution({ photos }: { photos: PlacePhoto[] }) {
  const authors = [...new Set(photos.map((p) => p.author).filter(Boolean))]
  return (
    <p className="text-[0.6875rem] text-muted-foreground">
      Données et photos : Google Maps
      {authors.length > 0 && ` · ${authors.slice(0, 3).join(", ")}`}
      {authors.length > 3 && "…"}
    </p>
  )
}

function OpenLink({ href }: { href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground hover:underline"
    >
      <Icon icon={GoogleMapsIcon} className="size-4" />
      Ouvrir dans Google Maps
      <Icon icon={LinkSquare02Icon} className="size-3.5" />
    </a>
  )
}

/** Fiche complète, sur la page du prospect */
export function PlaceCard({ place }: { place: ProspectPlace }) {
  const { details } = place
  if (!details)
    return (
      <div className="flex flex-col gap-2">
        <p className="text-sm text-muted-foreground">
          {place.enabled
            ? "Fiche introuvable sur Google : vérifiez le lien enregistré."
            : "Photos, note et horaires s’afficheront une fois la clé Google Maps configurée sur le serveur."}
        </p>
        <OpenLink href={place.link} />
      </div>
    )

  const [first, ...others] = details.photos
  return (
    <div className="flex flex-col gap-3">
      {first && (
        <div className="grid grid-cols-3 gap-1.5">
          <Photo
            photo={first}
            width={640}
            className="col-span-3 aspect-video"
          />
          {others.slice(0, 3).map((photo) => (
            <Photo
              key={photo.name}
              photo={photo}
              width={240}
              className="aspect-square"
            />
          ))}
        </div>
      )}
      <div className="flex flex-col gap-1">
        <p className="font-medium">{details.name}</p>
        <Summary details={details} />
        {details.address && (
          <p className="text-sm text-muted-foreground">{details.address}</p>
        )}
      </div>
      {details.hours.length > 0 && (
        <details className="group text-sm">
          <summary className="cursor-pointer text-muted-foreground select-none hover:text-foreground">
            Horaires
          </summary>
          <ul className="mt-2 flex flex-col gap-0.5">
            {details.hours.map((line) => {
              const [day, ...rest] = line.split(": ")
              return (
                <li key={line} className="flex justify-between gap-3">
                  <span className="text-muted-foreground capitalize">
                    {day}
                  </span>
                  <span className="text-end tabular-nums">
                    {rest.join(": ")}
                  </span>
                </li>
              )
            })}
          </ul>
        </details>
      )}
      {(details.phone || details.website) && (
        <p className="flex flex-col gap-0.5 text-sm text-muted-foreground">
          {details.phone && <span>{details.phone}</span>}
          {details.website && (
            <a
              href={details.website}
              target="_blank"
              rel="noreferrer"
              className="truncate hover:text-foreground hover:underline"
            >
              {details.website
                .replace(/^https?:\/\/(www\.)?/, "")
                .replace(/\/$/, "")}
            </a>
          )}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <OpenLink href={place.link} />
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(details.name)}&destination_place_id=${encodeURIComponent(details.id)}`}
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground hover:underline"
        >
          <Icon icon={Navigation03Icon} className="size-4" />
          Itinéraire
        </a>
      </div>
      <Attribution photos={details.photos} />
    </div>
  )
}

/** Aperçu chargé à la demande, dans la carte de sélection de la carte */
export function PlacePreview({ prospectId }: { prospectId: string }) {
  const [state, setState] = useState<{
    id: string
    place: ProspectPlace | null
  } | null>(null)

  useEffect(() => {
    let cancelled = false
    fetch(`/api/prospects/${prospectId}/place`)
      .then((r) => (r.ok ? r.json() : null))
      .then((place: ProspectPlace | null) => {
        if (!cancelled) setState({ id: prospectId, place })
      })
      .catch(() => !cancelled && setState({ id: prospectId, place: null }))
    return () => {
      cancelled = true
    }
  }, [prospectId])

  if (state?.id !== prospectId)
    return <Skeleton className="h-28 w-full rounded-lg" />
  const place = state.place
  if (!place) return null
  const details = place.details
  return (
    <div className="flex flex-col gap-2">
      {details?.photos[0] && (
        <div className="flex gap-1.5">
          <Photo
            photo={details.photos[0]}
            width={480}
            className="h-28 flex-1"
          />
          {details.photos[1] && (
            <Photo
              photo={details.photos[1]}
              width={240}
              className="h-28 w-20"
            />
          )}
        </div>
      )}
      {details && <Summary details={details} />}
      <OpenLink href={place.link} />
    </div>
  )
}
