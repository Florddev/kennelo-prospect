import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  // Anciennes adresses, avant le regroupement des vues et des paramètres
  async redirects() {
    return [
      ["/pipeline", "/prospects/pipeline"],
      ["/carte", "/prospects/carte"],
      ["/agenda", "/actions/agenda"],
      ["/moi/pipeline", "/prospects/pipeline?responsable=moi"],
      ["/moi/actions", "/actions?responsable=moi"],
      ["/moi/agenda", "/actions/agenda?responsable=moi"],
      ["/grille", "/parametres/grilles"],
      ["/grille/:id", "/parametres/grilles/:id"],
      ["/types-etablissement", "/parametres/types"],
      ["/equipe", "/parametres/equipe"],
      ["/compte", "/parametres/compte"],
    ].map(([source, destination]) => ({
      source,
      destination,
      permanent: false,
    }))
  },
}

export default nextConfig
