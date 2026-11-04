"use client"

import { Maximize01Icon, PawPrintIcon } from "@hugeicons/core-free-icons"
import { useEffect, useRef, useState } from "react"

import { Icon } from "@/components/icon"
import { Button } from "@/components/ui/button"
import { gridIcons } from "@/lib/grid/icons"
import type {
  PresentationState,
  ScreenSection,
  ScreenView,
  ServerMessage,
} from "@/lib/presentation/protocol"
import { usePresentationSocket } from "@/lib/presentation/use-presentation-socket"
import { cn } from "@/lib/utils"

const INTRO_MS = 2600
const IDLE_MS = 3000

export function PresentationScreen({ interviewId }: { interviewId: string }) {
  const [state, setState] = useState<PresentationState | null>(null)
  const [intro, setIntro] = useState<ScreenSection | null>(null)
  const lastSection = useRef<number | null | undefined>(undefined)
  const introTimer = useRef<ReturnType<typeof setTimeout>>(undefined)

  function onMessage(message: ServerMessage) {
    if (message.type !== "state" || !message.state) return
    const view = message.state.view
    const section = "section" in view ? view.section : null

    // Carton de titre quand on avance dans une nouvelle partie
    const previous = lastSection.current
    if (section && previous !== undefined && section.number > (previous ?? 0)) {
      setIntro(section)
      clearTimeout(introTimer.current)
      introTimer.current = setTimeout(() => setIntro(null), INTRO_MS)
    } else if (section?.number !== previous) {
      setIntro(null)
    }
    lastSection.current = section?.number ?? null
    setState(message.state)
  }

  const { connected } = usePresentationSocket(interviewId, "screen", onMessage)
  const idle = useIdle(IDLE_MS)
  const fullscreen = useFullscreen()

  useEffect(() => () => clearTimeout(introTimer.current), [])

  const view = state?.view

  return (
    <div
      className={cn(
        "relative flex h-svh flex-col overflow-hidden bg-background font-heading text-foreground select-none",
        idle && "cursor-none"
      )}
    >
      {state?.blackout ? null : intro ? (
        <SectionIntro key={`intro-${intro.number}`} section={intro} />
      ) : view ? (
        <div
          key={view.key}
          className="animate-in fade-in slide-in-from-bottom-6 flex flex-1 flex-col items-center justify-center px-8 py-16 duration-500 md:px-16"
        >
          <ViewContent view={view} />
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center text-2xl text-muted-foreground">
          {connected ? "L'entretien va commencer" : "Connexion…"}
        </div>
      )}

      {!state?.blackout && view && (
        <footer className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between px-8 py-6 text-lg text-muted-foreground">
          <span>
            {"section" in view &&
              `${view.section.number} · ${view.section.title}`}
          </span>
          {view.brand && (
            <span className="flex items-center gap-2 font-semibold text-foreground">
              <Icon icon={PawPrintIcon} className="size-5" />
              Kennelo
            </span>
          )}
        </footer>
      )}

      {!connected && state && (
        <span className="absolute top-4 right-4 flex items-center gap-2 text-sm text-muted-foreground">
          <span className="size-2 animate-pulse rounded-full bg-amber-500" />
          Reconnexion…
        </span>
      )}

      {!fullscreen && !idle && (
        <Button
          size="lg"
          variant="outline"
          className="absolute top-4 left-1/2 -translate-x-1/2"
          onClick={() =>
            void document.documentElement.requestFullscreen().catch(() => {})
          }
        >
          <Icon icon={Maximize01Icon} />
          Plein écran
        </Button>
      )}
    </div>
  )
}

function ViewContent({ view }: { view: ScreenView }) {
  switch (view.kind) {
    case "welcome":
      return (
        <Centered>
          <h1 className="text-5xl font-semibold tracking-tight text-balance md:text-7xl">
            Merci de nous recevoir
          </h1>
          <p className="max-w-3xl text-2xl text-balance text-muted-foreground md:text-3xl">
            Nous allons parler de votre activité et de votre quotidien, pendant
            environ 40 minutes.
          </p>
        </Centered>
      )
    case "thanks":
      return (
        <Centered>
          <h1 className="text-5xl font-semibold tracking-tight md:text-7xl">
            Merci !
          </h1>
          <p className="max-w-3xl text-2xl text-balance text-muted-foreground md:text-3xl">
            Votre expérience nous aide à construire un outil vraiment utile.
          </p>
        </Centered>
      )
    case "figure":
      return (
        <Centered>
          <p className="text-[clamp(6rem,22vw,18rem)] leading-none font-semibold tracking-tighter tabular-nums">
            {view.figure}
          </p>
          {view.caption && (
            <p className="max-w-4xl text-3xl text-balance text-muted-foreground md:text-4xl">
              {view.caption}
            </p>
          )}
        </Centered>
      )
    case "question": {
      const icon = view.icon ? gridIcons[view.icon] : null
      return (
        <Centered>
          {icon && (
            <span className="flex size-20 items-center justify-center rounded-3xl bg-muted text-muted-foreground">
              <Icon icon={icon} className="size-10" />
            </span>
          )}
          <h1 className="max-w-5xl text-4xl leading-[1.1] font-semibold tracking-tight text-balance md:text-6xl">
            {view.text}
          </h1>
          {view.subtitle && (
            <p className="max-w-4xl text-2xl text-balance text-muted-foreground md:text-3xl">
              {view.subtitle}
            </p>
          )}
          {view.tiles && view.tiles.length > 0 && (
            <div
              className={cn(
                "mt-4 grid w-full max-w-5xl gap-4",
                view.tiles.length <= 3
                  ? "grid-cols-3"
                  : "grid-cols-2 md:grid-cols-4"
              )}
            >
              {view.tiles.map((tile) => {
                const tileIcon = tile.icon ? gridIcons[tile.icon] : null
                return (
                  <div
                    key={tile.label}
                    className="flex flex-col items-center justify-center gap-3 rounded-2xl border bg-card px-4 py-6 text-center"
                  >
                    {tileIcon && (
                      <Icon
                        icon={tileIcon}
                        className="size-10 text-muted-foreground"
                      />
                    )}
                    <span className="text-xl leading-tight font-medium md:text-2xl">
                      {tile.label}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </Centered>
      )
    }
  }
}

function SectionIntro({ section }: { section: ScreenSection }) {
  const icon = gridIcons[section.icon]
  return (
    <div className="animate-in fade-in zoom-in-95 flex flex-1 flex-col items-center justify-center gap-6 duration-700">
      <span className="flex size-24 items-center justify-center rounded-3xl bg-primary text-primary-foreground">
        <Icon icon={icon} className="size-12" />
      </span>
      <p className="text-2xl text-muted-foreground tabular-nums">
        Partie {section.number}
      </p>
      <h1 className="text-5xl font-semibold tracking-tight md:text-7xl">
        {section.title}
      </h1>
    </div>
  )
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-8 text-center">
      {children}
    </div>
  )
}

/** Vrai après quelques secondes sans souris ni toucher : masque curseur et boutons */
function useIdle(delay: number) {
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    let timer = setTimeout(() => setIdle(true), delay)
    function wake() {
      setIdle(false)
      clearTimeout(timer)
      timer = setTimeout(() => setIdle(true), delay)
    }
    window.addEventListener("pointermove", wake)
    window.addEventListener("pointerdown", wake)
    return () => {
      clearTimeout(timer)
      window.removeEventListener("pointermove", wake)
      window.removeEventListener("pointerdown", wake)
    }
  }, [delay])
  return idle
}

function useFullscreen() {
  const [fullscreen, setFullscreen] = useState(false)
  useEffect(() => {
    const update = () => setFullscreen(document.fullscreenElement != null)
    update()
    document.addEventListener("fullscreenchange", update)
    return () => document.removeEventListener("fullscreenchange", update)
  }, [])
  return fullscreen
}
