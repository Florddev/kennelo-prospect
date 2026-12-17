/** Adresse publique de l'app, derrière le reverse proxy compris */
export function publicOrigin(headers: Headers) {
  const host =
    headers.get("x-forwarded-host") ?? headers.get("host") ?? "localhost:3000"
  const proto =
    headers.get("x-forwarded-proto")?.split(",")[0] ??
    (/^(localhost|127\.0\.0\.1)(:|$)/.test(host) ? "http" : "https")
  return `${proto}://${host}`
}

/** Lien cliquable depuis une adresse saisie avec ou sans « https:// » */
export function externalUrl(value: string) {
  return /^https?:\/\//i.test(value) ? value : `https://${value}`
}
