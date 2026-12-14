/** Régions administratives (2016) et leurs départements */
const REGIONS: Record<string, string[]> = {
  "Auvergne-Rhône-Alpes": [
    "01",
    "03",
    "07",
    "15",
    "26",
    "38",
    "42",
    "43",
    "63",
    "69",
    "73",
    "74",
  ],
  "Bourgogne-Franche-Comté": ["21", "25", "39", "58", "70", "71", "89", "90"],
  Bretagne: ["22", "29", "35", "56"],
  "Centre-Val de Loire": ["18", "28", "36", "37", "41", "45"],
  Corse: ["2A", "2B"],
  "Grand Est": ["08", "10", "51", "52", "54", "55", "57", "67", "68", "88"],
  "Hauts-de-France": ["02", "59", "60", "62", "80"],
  "Île-de-France": ["75", "77", "78", "91", "92", "93", "94", "95"],
  Normandie: ["14", "27", "50", "61", "76"],
  "Nouvelle-Aquitaine": [
    "16",
    "17",
    "19",
    "23",
    "24",
    "33",
    "40",
    "47",
    "64",
    "79",
    "86",
    "87",
  ],
  Occitanie: [
    "09",
    "11",
    "12",
    "30",
    "31",
    "32",
    "34",
    "46",
    "48",
    "65",
    "66",
    "81",
    "82",
  ],
  "Pays de la Loire": ["44", "49", "53", "72", "85"],
  "Provence-Alpes-Côte d'Azur": ["04", "05", "06", "13", "83", "84"],
  "Outre-mer": ["971", "972", "973", "974", "976"],
}

const BY_DEPARTMENT = new Map(
  Object.entries(REGIONS).flatMap(([region, deps]) =>
    deps.map((d) => [d, region] as const)
  )
)

/** Département d'un code postal français (« 20000 » → 2A, « 97400 » → 974) */
export function departmentOf(postalCode: string | null | undefined) {
  const code = postalCode?.replace(/\s/g, "")
  if (!code || !/^\d{5}$/.test(code)) return null
  if (code.startsWith("97")) return code.slice(0, 3)
  if (code.startsWith("20")) return Number(code) < 20200 ? "2A" : "2B"
  return code.slice(0, 2)
}

export const UNKNOWN_REGION = "Non renseignée"

export function regionOf(postalCode: string | null | undefined) {
  const dep = departmentOf(postalCode)
  return (dep && BY_DEPARTMENT.get(dep)) ?? UNKNOWN_REGION
}
