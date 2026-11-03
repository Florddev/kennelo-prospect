// Window Management API (Chrome / Edge) : pas encore dans les types DOM de TS
type ScreenDetailed = Screen & { availLeft: number; availTop: number }
type ScreenDetails = {
  screens: ScreenDetailed[]
  currentScreen: ScreenDetailed
}
type WindowWithScreens = Window & {
  getScreenDetails?: () => Promise<ScreenDetails>
}

/**
 * Ouvre l'écran prospect, si possible directement sur l'autre écran du
 * portable. Renvoie false si le navigateur a bloqué la fenêtre.
 */
export async function openPresentationWindow(interviewId: string) {
  const url = `/present/${interviewId}`
  const name = `kennelo-present-${interviewId}`
  let features = "popup,width=1280,height=800"

  const w = window as WindowWithScreens
  if (w.getScreenDetails) {
    try {
      const { screens, currentScreen } = await w.getScreenDetails()
      const other = screens.find((s) => s !== currentScreen)
      if (other) {
        features = [
          "popup",
          `left=${other.availLeft}`,
          `top=${other.availTop}`,
          `width=${other.availWidth}`,
          `height=${other.availHeight}`,
          "fullscreen",
        ].join(",")
      }
    } catch {
      // permission refusée : ouverture classique
    }
  }

  return window.open(url, name, features) != null
}
