export type Coordinates = { latitude: number; longitude: number }

/**
 * « 45.764043, 4.835659 » tel que copié depuis Google Maps, ou avec des
 * virgules décimales (« 45,764 ; 4,835 ») ; null si le texte n'en est pas
 */
export function parseCoordinates(text: string): Coordinates | null {
  const numbers = text.match(/-?\d+(?:[.,]\d+)?/g)
  if (numbers?.length !== 2) return null
  // Rien d'autre que les deux nombres et des séparateurs
  if (
    numbers
      .reduce((rest, n) => rest.replace(n, ""), text)
      .trim()
      .match(/[^\s,;]/)
  )
    return null
  const [latitude, longitude] = numbers.map((n) => Number(n.replace(",", ".")))
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null
  return { latitude, longitude }
}

export const formatCoordinates = ({ latitude, longitude }: Coordinates) =>
  `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`

/** Coordonnées saisies à la main, telles qu'affichées dans le formulaire */
export function manualCoordinates(p: {
  latitude: number | null
  longitude: number | null
  geoSource: string | null
}) {
  const { latitude, longitude } = p
  if (p.geoSource !== "manual" || latitude == null || longitude == null)
    return ""
  return formatCoordinates({ latitude, longitude })
}
