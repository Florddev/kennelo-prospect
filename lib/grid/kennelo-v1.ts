import type { Grid, Option, Tile } from "./types"

const YES_NO: Option[] = [
  { value: "yes", label: "Oui" },
  { value: "no", label: "Non" },
]

const KENNELO_FEATURES: Tile[] = [
  { label: "Planning", icon: "CalendarDays" },
  { label: "Places", icon: "LayoutGrid" },
  { label: "Tarifs", icon: "Tag" },
  { label: "Réservations", icon: "Calendar" },
  { label: "Clients", icon: "Users" },
  { label: "Registre", icon: "ClipboardList" },
  { label: "Factures", icon: "Receipt" },
]

export const kenneloGridV1: Grid = {
  version: "kennelo-v1",
  title: "Grille d'entretien découverte",
  subtitle: "Pension et professionnels de la garde d'animaux",
  durationMin: 40,
  rules: [
    "Parler du passé, jamais du futur.",
    "Demander à voir, et photographier si autorisé.",
    "Chercher des chiffres, pas des adjectifs.",
    "Creuser toute plainte spontanée.",
    "Ne jamais demander si l'idée est bonne, ni combien ils paieraient.",
  ],
  highlights: [
    "2.3.hours",
    "2.5.responseTime",
    "2.1.tools",
    "4.2.online",
    "4.3.prediction",
    "5.6.tools",
    "7.1.reaction",
    "7.2.reaction",
    "7.3.reaction",
    "7.4.reaction",
  ],
  sections: [
    {
      id: "activity",
      number: 1,
      title: "Leur activité",
      clientTitle: "Votre activité",
      icon: "PawPrint",
      durationMin: 5,
      questions: [
        {
          id: "1.1",
          prompt: "Depuis quand exercez-vous ? Comment avez-vous démarré ?",
          client: {
            kind: "question",
            text: "Depuis quand exercez-vous ?",
            subtitle: "Et comment avez-vous démarré ?",
          },
          fields: [
            {
              id: "since",
              kind: "number",
              label: "Année de démarrage",
              min: 1950,
              max: 2100,
            },
            { id: "story", kind: "longtext", label: "Comment il a démarré" },
          ],
        },
        {
          id: "1.2",
          prompt: "Combien de places avez-vous, et pour quelles espèces ?",
          client: {
            kind: "question",
            text: "Combien de places avez-vous, et pour quels animaux ?",
            tiles: [
              { label: "Chiens", icon: "Dog" },
              { label: "Chats", icon: "Cat" },
              { label: "Autres", icon: "Rabbit" },
            ],
          },
          fields: [
            { id: "dogs", kind: "number", label: "Places chiens", min: 0 },
            { id: "cats", kind: "number", label: "Places chats", min: 0 },
            { id: "others", kind: "text", label: "Autres espèces et places" },
            {
              id: "unit",
              kind: "single",
              label: "Places comptées",
              options: [
                { value: "animal", label: "Par animal" },
                { value: "species", label: "Par espèce" },
                { value: "box", label: "Par box" },
              ],
            },
          ],
        },
        {
          id: "1.3",
          essential: true,
          prompt:
            "Combien de personnes travaillent avec vous ? Qui prend les réservations ? Qui tient le planning ?",
          client: {
            kind: "question",
            text: "Combien êtes-vous à travailler ici ?",
            subtitle: "Qui prend les réservations ? Qui tient le planning ?",
            icon: "Users",
          },
          fields: [
            {
              id: "headcount",
              kind: "number",
              label: "Nombre de personnes",
              min: 1,
            },
            { id: "decider", kind: "text", label: "Qui décide" },
            {
              id: "dailyInput",
              kind: "text",
              label: "Qui saisit au quotidien",
            },
          ],
        },
        {
          id: "1.4",
          essential: true,
          prompt:
            "Qu'est-ce que vous faites ou vendez d'autre autour de l'animal ?",
          guidance: [
            "Si oui : « Montrez-moi comment vous gérez les deux. Un seul cahier ou deux ? Mêmes clients ? »",
            "Si non : « Avez-vous déjà commencé ou arrêté une autre activité ? »",
          ],
          client: {
            kind: "choices",
            text: "Que faites-vous ou vendez-vous d'autre autour de l'animal ?",
            field: "activities",
          },
          fields: [
            {
              id: "activities",
              kind: "multi",
              label: "Activités",
              options: [
                { value: "pension", label: "Pension", icon: "PawPrint" },
                { value: "breeding", label: "Élevage", icon: "Heart" },
                { value: "grooming", label: "Toilettage", icon: "Scissors" },
                {
                  value: "training",
                  label: "Éducation",
                  icon: "GraduationCap",
                },
                {
                  value: "walking",
                  label: "Promenade / garde",
                  icon: "Footprints",
                },
                { value: "transport", label: "Transport", icon: "Truck" },
                {
                  value: "retail",
                  label: "Vente aliments / accessoires",
                  icon: "ShoppingBag",
                },
                {
                  value: "other",
                  label: "Autre",
                  icon: "Ellipsis",
                  detail: "Laquelle ?",
                },
              ],
            },
            { id: "main", kind: "text", label: "Activité principale" },
            {
              id: "books",
              kind: "single",
              label: "Cahiers",
              options: [
                { value: "one", label: "Un seul pour tout" },
                { value: "several", label: "Un par activité" },
              ],
            },
            {
              id: "sameClients",
              kind: "single",
              label: "Mêmes clients ?",
              options: [
                { value: "yes", label: "Oui" },
                { value: "partly", label: "En partie" },
                { value: "no", label: "Non" },
              ],
            },
          ],
        },
        {
          id: "1.5",
          prompt:
            "Quelles sont vos périodes pleines et creuses sur l'année ? Et le remplissage cet été ?",
          client: {
            kind: "question",
            text: "Quelles sont vos périodes pleines et vos périodes creuses ?",
            subtitle: "Et cet été, vous étiez remplis à combien ?",
            icon: "CalendarDays",
          },
          fields: [
            { id: "peaks", kind: "text", label: "Périodes pleines" },
            { id: "lows", kind: "text", label: "Périodes creuses" },
            {
              id: "summerFill",
              kind: "number",
              label: "Remplissage cet été",
              unit: "%",
              min: 0,
              max: 100,
            },
          ],
        },
      ],
    },
    {
      id: "operations",
      number: 2,
      title: "Leur gestion au quotidien",
      clientTitle: "Votre gestion au quotidien",
      icon: "CalendarDays",
      durationMin: 15,
      briefing:
        "Le cœur de l'entretien. Prenez le temps. Demandez à voir le cahier, l'agenda, l'écran.",
      questions: [
        {
          id: "2.1",
          essential: true,
          prompt: "Montrez-moi comment vous gérez vos réservations.",
          guidance: [
            "Demander à voir, photographier si autorisé.",
            "Ne pas citer d'outils : laisser montrer.",
          ],
          client: {
            kind: "question",
            text: "Pouvez-vous me montrer comment vous gérez vos réservations ?",
            subtitle: "Tel que vous le faites aujourd'hui.",
            icon: "BookOpen",
          },
          fields: [
            {
              id: "tools",
              kind: "multi",
              label: "Supports utilisés",
              options: [
                { value: "paper", label: "Cahier papier", icon: "Notebook" },
                { value: "wall", label: "Agenda mural", icon: "CalendarDays" },
                { value: "spreadsheet", label: "Tableur", icon: "Sheet" },
                { value: "gcal", label: "Google Agenda", icon: "Calendar" },
                {
                  value: "software",
                  label: "Logiciel",
                  icon: "Laptop",
                  detail: "Lequel ?",
                },
                { value: "none", label: "Rien de formalisé", icon: "Ban" },
              ],
            },
            { id: "usage", kind: "longtext", label: "Comment il s'en sert" },
          ],
        },
        {
          id: "2.2",
          prompt: "Comment les clients vous contactent-ils pour réserver ?",
          client: {
            kind: "choices",
            text: "Comment vos clients vous contactent-ils pour réserver ?",
            field: "channels",
          },
          fields: [
            {
              id: "channels",
              kind: "multi",
              label: "Canaux",
              options: [
                { value: "phone", label: "Téléphone", icon: "Phone" },
                {
                  value: "sms",
                  label: "SMS / WhatsApp",
                  icon: "MessageCircle",
                },
                { value: "email", label: "E-mail", icon: "Mail" },
                { value: "form", label: "Formulaire", icon: "FileText" },
                { value: "website", label: "Site web", icon: "Globe" },
                { value: "walkin", label: "Sur place", icon: "Store" },
              ],
            },
          ],
        },
        {
          id: "2.3",
          essential: true,
          prompt:
            "La semaine dernière, combien de temps avez-vous passé sur l'administratif ?",
          guidance: [
            "Réservations, relances, factures, planning, registre.",
            "Si c'est vague : « Et hier soir ? Et dimanche ? »",
          ],
          client: {
            kind: "question",
            text: "La semaine dernière, combien de temps avez-vous passé sur l'administratif ?",
            subtitle:
              "Réservations · relances · factures · planning · registre",
            icon: "Clock",
          },
          fields: [
            {
              id: "hours",
              kind: "number",
              label: "Temps administratif",
              unit: "h / semaine",
              min: 0,
              step: 0.5,
            },
            {
              id: "when",
              kind: "text",
              label: "À quel moment",
              placeholder: "Le soir, le dimanche…",
            },
          ],
        },
        {
          id: "2.4",
          essential: true,
          prompt:
            "Racontez-moi la dernière fois qu'une réservation s'est mal passée.",
          guidance: [
            "Relancer si besoin : surbooking, oubli, erreur de dates ?",
            "Creuser : qu'est-ce que ça a coûté (argent, temps, client perdu) ?",
          ],
          client: {
            kind: "question",
            text: "Racontez-moi la dernière fois qu'une réservation s'est mal passée.",
          },
          fields: [
            { id: "story", kind: "longtext", label: "Ce qui s'est passé" },
            {
              id: "frequency",
              kind: "single",
              label: "Fréquence de ce type d'erreur",
              options: [
                { value: "never", label: "Jamais" },
                { value: "happened", label: "C'est arrivé" },
                { value: "regular", label: "Régulièrement" },
              ],
            },
          ],
        },
        {
          id: "2.5",
          essential: true,
          prompt:
            "Combien de places vous reste-t-il pour les vacances de Noël ?",
          guidance: ["Chronométrer discrètement. Ne pas aider."],
          client: {
            kind: "question",
            text: "Combien de places vous reste-t-il pour les vacances de Noël ?",
          },
          fields: [
            {
              id: "responseTime",
              kind: "stopwatch",
              label: "Temps de réponse",
            },
            { id: "lookedAt", kind: "text", label: "Où il est allé regarder" },
            {
              id: "certainty",
              kind: "single",
              label: "Fiabilité de la réponse",
              options: [
                { value: "sure", label: "Réponse sûre" },
                { value: "approx", label: "Réponse approximative" },
                { value: "unknown", label: "Ne sait pas" },
              ],
            },
          ],
        },
        {
          id: "2.6",
          prompt:
            "Qu'est-ce qui vous prend le plus de temps et vous apporte le moins ?",
          client: {
            kind: "question",
            text: "Qu'est-ce qui vous prend le plus de temps, et vous apporte le moins ?",
          },
          fields: [{ id: "answer", kind: "longtext", label: "Réponse" }],
        },
        {
          id: "2.7",
          essential: true,
          prompt:
            "S'il y avait une seule chose à vous enlever des mains, ce serait quoi ?",
          client: {
            kind: "question",
            text: "S'il y avait une seule chose à vous enlever des mains, ce serait quoi ?",
          },
          fields: [
            {
              id: "answer",
              kind: "verbatim",
              label: "Sa réponse, mot pour mot",
            },
          ],
        },
      ],
    },
    {
      id: "regulation",
      number: 3,
      title: "Réglementation et accueil",
      clientTitle: "Registre et accueil des animaux",
      icon: "ShieldCheck",
      durationMin: 5,
      questions: [
        {
          id: "3.1",
          essential: true,
          prompt:
            "Comment tenez-vous votre registre d'entrées et de sorties ? Montrez-le-moi.",
          guidance: ["Demander à le voir, photographier si autorisé."],
          client: {
            kind: "question",
            text: "Comment tenez-vous votre registre d'entrées et de sorties ?",
            subtitle: "Pouvez-vous me le montrer ?",
            icon: "ClipboardList",
          },
          fields: [
            {
              id: "support",
              kind: "multi",
              label: "Support",
              options: [
                { value: "dedicated", label: "Cahier dédié" },
                {
                  value: "sameBook",
                  label: "Même cahier que les réservations",
                },
                { value: "spreadsheet", label: "Tableur" },
                { value: "software", label: "Logiciel" },
                { value: "notKept", label: "Pas vraiment tenu" },
              ],
            },
            { id: "timeSpent", kind: "text", label: "Temps passé dessus" },
            {
              id: "duplicate",
              kind: "single",
              label: "Doublon avec le planning ?",
              options: [
                { value: "yes", label: "Oui" },
                { value: "partly", label: "En partie" },
                { value: "no", label: "Non" },
              ],
            },
          ],
        },
        {
          id: "3.2",
          essential: true,
          prompt:
            "Quand un animal arrive, qu'est-ce que vous vérifiez ? Comment ?",
          guidance: [
            "« Vous est-il déjà arrivé de refuser un animal à l'arrivée ? Racontez. »",
          ],
          client: {
            kind: "question",
            text: "Quand un animal arrive, qu'est-ce que vous vérifiez ?",
            subtitle: "Et comment ?",
            icon: "ShieldCheck",
          },
          fields: [
            {
              id: "checks",
              kind: "multi",
              label: "Vérifications",
              options: [
                {
                  value: "vaccines",
                  label: "Carnet de vaccination",
                  icon: "Syringe",
                },
                {
                  value: "antiparasitic",
                  label: "Antiparasitaires",
                  icon: "Bug",
                },
                { value: "contract", label: "Contrat signé", icon: "FilePen" },
              ],
            },
            {
              id: "identification",
              kind: "single",
              label: "Identification",
              options: [
                {
                  value: "chipRead",
                  label: "Puce lue au lecteur",
                  icon: "ScanLine",
                },
                {
                  value: "bookOnly",
                  label: "Vue sur le carnet seulement",
                  icon: "Eye",
                },
                { value: "notChecked", label: "Pas vérifiée", icon: "Ban" },
              ],
            },
            {
              id: "refusal",
              kind: "longtext",
              label: "Refus d'un animal à l'arrivée",
            },
          ],
        },
        {
          id: "3.3",
          prompt:
            "Avez-vous déjà eu un contrôle des services vétérinaires ? Qu'est-ce qui a posé problème ?",
          client: {
            kind: "question",
            text: "Avez-vous déjà eu un contrôle des services vétérinaires ?",
            subtitle: "Qu'est-ce qui a posé problème ?",
          },
          fields: [
            {
              id: "controlled",
              kind: "single",
              label: "Déjà contrôlé",
              options: YES_NO,
            },
            { id: "issues", kind: "longtext", label: "Ce qui a posé problème" },
          ],
        },
      ],
    },
    {
      id: "customers",
      number: 4,
      title: "Leurs clients",
      clientTitle: "Vos clients",
      icon: "Users",
      durationMin: 8,
      briefing:
        "Risque n°1 : les clients refusent l'outil et le professionnel se retrouve avec deux systèmes.",
      questions: [
        {
          id: "4.1",
          prompt:
            "Combien de clients différents dans l'année ? Combien reviennent ?",
          client: {
            kind: "question",
            text: "Combien de clients différents avez-vous dans l'année ?",
            subtitle: "Et combien reviennent ?",
            icon: "Users",
          },
          fields: [
            { id: "perYear", kind: "number", label: "Clients / an", min: 0 },
            {
              id: "regularShare",
              kind: "number",
              label: "Part de réguliers",
              unit: "%",
              min: 0,
              max: 100,
            },
          ],
        },
        {
          id: "4.2",
          essential: true,
          prompt: "Vos clients réservent-ils déjà en ligne quelque part ?",
          guidance: [
            "Chez vous, ou ailleurs : vétérinaire, coiffeur, restaurant ?",
          ],
          client: {
            kind: "question",
            text: "Vos clients réservent-ils déjà en ligne, quelque part ?",
            subtitle:
              "Chez vous, ou ailleurs : vétérinaire, coiffeur, restaurant…",
            icon: "Smartphone",
          },
          fields: [
            {
              id: "online",
              kind: "single",
              label: "Réservation en ligne",
              options: [
                { value: "common", label: "Oui, couramment" },
                { value: "some", label: "Certains" },
                { value: "no", label: "Non, ils appellent" },
              ],
            },
          ],
        },
        {
          id: "4.3",
          essential: true,
          prompt:
            "La dernière fois que vous avez changé quelque chose pour vos clients, comment ont-ils réagi ?",
          guidance: [
            "Exemples : nouveau tarif, acompte, moyen de paiement, formulaire.",
            "Puis seulement : « Et si vous leur disiez : désormais, réservez sur cette application ? » Puis silence.",
          ],
          client: {
            kind: "question",
            text: "La dernière fois que vous avez changé quelque chose pour vos clients, comment ont-ils réagi ?",
            subtitle: "Un nouveau tarif, un acompte, un moyen de paiement…",
          },
          fields: [
            { id: "reaction", kind: "longtext", label: "Leur réaction" },
            {
              id: "prediction",
              kind: "single",
              label: "Sa prédiction (après la relance)",
              options: [
                { value: "most", label: "La plupart suivraient" },
                { value: "some", label: "Une partie seulement" },
                { value: "refuse", label: "Ils refuseraient" },
                { value: "wouldNotAsk", label: "Je ne leur demanderais pas" },
              ],
            },
          ],
        },
        {
          id: "4.4",
          essential: true,
          prompt:
            "Quand un client appelle pour réserver, que faites-vous de l'information, étape par étape ?",
          guidance: ["Ne pas suggérer la réponse."],
          client: {
            kind: "question",
            text: "Quand un client appelle pour réserver, que faites-vous de l'information ?",
            subtitle: "Étape par étape.",
            icon: "Phone",
          },
          fields: [{ id: "steps", kind: "longtext", label: "Étapes décrites" }],
        },
        {
          id: "4.5",
          essential: true,
          prompt:
            "Tenez-vous une fiche par client ou par animal ? Montrez-m'en une.",
          client: {
            kind: "question",
            text: "Tenez-vous une fiche par client ou par animal ?",
            subtitle: "Pouvez-vous m'en montrer une ?",
          },
          fields: [
            {
              id: "support",
              kind: "multi",
              label: "Support",
              options: [
                { value: "book", label: "Dans le cahier" },
                { value: "phone", label: "Contacts du téléphone" },
                { value: "spreadsheet", label: "Tableur" },
                { value: "petFile", label: "Dossier par animal" },
                { value: "none", label: "Rien" },
              ],
            },
            {
              id: "content",
              kind: "multi",
              label: "Contenu",
              options: [
                { value: "contact", label: "Coordonnées" },
                { value: "history", label: "Historique" },
                { value: "health", label: "Infos santé" },
                { value: "habits", label: "Habitudes" },
                { value: "incidents", label: "Impayés / incidents" },
              ],
            },
          ],
        },
      ],
    },
    {
      id: "pricing",
      number: 5,
      title: "Tarifs, argent, outils",
      clientTitle: "Tarifs et paiements",
      icon: "Wallet",
      durationMin: 8,
      questions: [
        {
          id: "5.1",
          prompt:
            "Comment fonctionnent vos tarifs ? Pouvez-vous me montrer votre grille ?",
          guidance: ["Demander à voir la grille, photographier si autorisé."],
          client: {
            kind: "question",
            text: "Comment fonctionnent vos tarifs ?",
            subtitle: "Pouvez-vous me montrer votre grille ?",
            icon: "Tag",
          },
          fields: [
            {
              id: "structure",
              kind: "multi",
              label: "Structure",
              options: [
                { value: "single", label: "Tarif unique" },
                { value: "seasons", label: "Haute / basse saison" },
                { value: "periods", label: "Plusieurs périodes" },
                { value: "weekend", label: "Semaine / week-end" },
                {
                  value: "minStay",
                  label: "Durée minimale",
                  detail: "Combien ?",
                },
              ],
            },
            {
              id: "extras",
              kind: "multi",
              label: "Suppléments facturés",
              options: [
                { value: "care", label: "Soins / médicaments" },
                { value: "food", label: "Nourriture spéciale" },
                { value: "grooming", label: "Toilettage" },
                { value: "transport", label: "Transport" },
                { value: "walk", label: "Promenade" },
                { value: "other", label: "Autre", detail: "Lequel ?" },
              ],
            },
          ],
        },
        {
          id: "5.2",
          essential: true,
          prompt: "Demandez-vous un acompte ? Comment encaissez-vous ?",
          client: {
            kind: "choices",
            text: "Comment vos clients vous paient-ils ?",
            subtitle: "Et demandez-vous un acompte ?",
            field: "methods",
          },
          fields: [
            {
              id: "methods",
              kind: "multi",
              label: "Moyens d'encaissement",
              options: [
                { value: "cash", label: "Espèces", icon: "Banknote" },
                { value: "check", label: "Chèque", icon: "FilePen" },
                { value: "transfer", label: "Virement", icon: "Landmark" },
                { value: "card", label: "CB sur place", icon: "CreditCard" },
                { value: "online", label: "Paiement en ligne", icon: "Globe" },
              ],
            },
            { id: "deposit", kind: "text", label: "Acompte (montant ou %)" },
            {
              id: "unpaid",
              kind: "longtext",
              label: "Impayés / annulations tardives",
            },
          ],
        },
        {
          id: "5.3",
          prompt: "Avez-vous une politique d'annulation ?",
          client: {
            kind: "question",
            text: "Avez-vous une politique d'annulation ?",
          },
          fields: [
            {
              id: "policy",
              kind: "single",
              label: "Politique",
              options: [
                { value: "none", label: "Aucune, au cas par cas" },
                { value: "verbal", label: "Verbale" },
                { value: "written", label: "Écrite (demander à la voir)" },
              ],
            },
          ],
        },
        {
          id: "5.4",
          essential: true,
          prompt:
            "Montrez-moi une facture. Qui la fait, comment, en combien de temps ?",
          client: {
            kind: "question",
            text: "Pouvez-vous me montrer une facture ?",
            subtitle: "Qui la fait, comment, et en combien de temps ?",
            icon: "Receipt",
          },
          fields: [
            {
              id: "method",
              kind: "multi",
              label: "Méthode",
              options: [
                { value: "hand", label: "À la main" },
                { value: "office", label: "Tableur / Word" },
                { value: "software", label: "Logiciel" },
                { value: "accountant", label: "Comptable" },
                { value: "onRequest", label: "Pas de facture sauf demande" },
              ],
            },
            {
              id: "minutes",
              kind: "number",
              label: "Temps par facture",
              unit: "min",
              min: 0,
            },
            {
              id: "proShare",
              kind: "number",
              label: "Part de clients professionnels",
              unit: "%",
              min: 0,
              max: 100,
            },
          ],
        },
        {
          id: "5.5",
          essential: true,
          prompt:
            "Avez-vous entendu parler de la facturation électronique obligatoire ?",
          guidance: [
            "Relancer : « Qu'en a dit votre comptable ? Qu'avez-vous fait ? »",
          ],
          client: {
            kind: "question",
            text: "Avez-vous entendu parler de la facturation électronique obligatoire ?",
            icon: "FileText",
          },
          fields: [
            {
              id: "awareness",
              kind: "single",
              label: "Niveau de connaissance",
              options: [
                { value: "never", label: "Jamais entendu parler" },
                { value: "heard", label: "Entendu parler, rien fait" },
                { value: "accountant", label: "Le comptable s'en occupe" },
                { value: "preparing", label: "S'y prépare" },
              ],
            },
            {
              id: "notes",
              kind: "longtext",
              label: "Ce qu'en dit son comptable",
            },
          ],
        },
        {
          id: "5.6",
          essential: true,
          prompt: "Quels logiciels payez-vous aujourd'hui, tous confondus ?",
          client: {
            kind: "question",
            text: "Quels logiciels payez-vous aujourd'hui, tous confondus ?",
            icon: "Laptop",
          },
          fields: [
            {
              id: "tools",
              kind: "table",
              label: "Abonnements",
              columns: [
                { id: "name", label: "Outil", kind: "text" },
                { id: "purpose", label: "Pour quoi", kind: "text" },
                {
                  id: "monthly",
                  label: "Prix",
                  kind: "number",
                  unit: "€ / mois",
                },
              ],
              total: "monthly",
            },
          ],
        },
        {
          id: "5.7",
          essential: true,
          prompt:
            "Avez-vous déjà essayé un logiciel de gestion et arrêté ? Pourquoi ?",
          guidance: [
            "Noter mot pour mot : c'est la liste des pièges à éviter.",
          ],
          client: {
            kind: "question",
            text: "Avez-vous déjà essayé un logiciel de gestion, puis arrêté ?",
            subtitle: "Pourquoi ?",
          },
          fields: [
            { id: "which", kind: "text", label: "Logiciel(s) essayé(s)" },
            {
              id: "why",
              kind: "verbatim",
              label: "Pourquoi il a arrêté, mot pour mot",
            },
          ],
        },
      ],
    },
    {
      id: "pitch",
      number: 6,
      title: "Présentation de Kennelo",
      clientTitle: "Kennelo",
      icon: "Sparkles",
      durationMin: 5,
      revealsProduct: true,
      briefing: "Maintenant seulement. Court, factuel, sans superlatif.",
      questions: [
        {
          id: "6.0",
          prompt:
            "« Un outil pour gérer votre activité : votre planning, vos places, vos tarifs, vos réservations, vos clients, votre registre, vos factures. Vos clients peuvent réserver et payer en ligne, ou vous saisissez vous-même quand ils appellent. »",
          guidance: ["Présentation à lire telle quelle, sans enjoliver."],
          client: {
            kind: "question",
            text: "Un outil pour gérer toute votre activité",
            subtitle:
              "Vos clients réservent et paient en ligne, ou vous saisissez vous-même quand ils appellent.",
            tiles: KENNELO_FEATURES,
          },
          fields: [],
        },
        {
          id: "6.1",
          essential: true,
          prompt: "Spontanément, qu'est-ce que vous en pensez ?",
          client: {
            kind: "question",
            text: "Spontanément, qu'est-ce que vous en pensez ?",
          },
          fields: [
            {
              id: "reaction",
              kind: "verbatim",
              label: "Sa réaction, mot pour mot",
            },
          ],
        },
        {
          id: "6.2",
          essential: true,
          prompt: "Qu'est-ce qui vous ferait dire non, tout de suite ?",
          client: {
            kind: "question",
            text: "Qu'est-ce qui vous ferait dire non, tout de suite ?",
          },
          fields: [
            {
              id: "dealBreaker",
              kind: "verbatim",
              label: "Sa réponse, mot pour mot",
            },
          ],
        },
        {
          id: "6.3",
          essential: true,
          prompt:
            "Par rapport à ce que vous m'avez montré, qu'est-ce que ça ne remplacerait pas ?",
          guidance: [
            "Ramener à son cahier réel.",
            "Et : « Y a-t-il quelque chose que vous ne mettriez jamais en ligne ? »",
          ],
          client: {
            kind: "question",
            text: "Par rapport à ce que vous m'avez montré, qu'est-ce que ça ne remplacerait pas ?",
            tiles: KENNELO_FEATURES,
          },
          fields: [
            {
              id: "notReplaced",
              kind: "longtext",
              label: "Ce que ça ne remplacerait pas",
            },
            {
              id: "neverOnline",
              kind: "longtext",
              label: "Ce qu'il ne mettrait jamais en ligne",
            },
          ],
        },
      ],
    },
    {
      id: "business",
      number: 7,
      title: "Modèle économique",
      clientTitle: "Le modèle",
      icon: "Euro",
      durationMin: 5,
      always: true,
      briefing:
        "On annonce un chiffre, on se tait, on observe. Ne pas négocier, ne pas justifier.",
      questions: [
        {
          id: "7.1",
          essential: true,
          prompt: "« L'outil coûterait 29 € par mois. »",
          guidance: ["Puis se taire."],
          client: { kind: "figure", figure: "29 €", caption: "par mois" },
          fields: [
            {
              id: "reaction",
              kind: "single",
              label: "Sa réaction",
              options: [
                { value: "agrees", label: "Acquiesce" },
                { value: "compares", label: "Compare à ce qu'il paie" },
                { value: "hesitates", label: "Hésite" },
                { value: "refuses", label: "Refuse net" },
              ],
            },
            { id: "quote", kind: "verbatim", label: "Sa phrase exacte" },
          ],
        },
        {
          id: "7.2",
          essential: true,
          prompt:
            "« Une commission d'environ 5 % serait prélevée sur les réservations. »",
          guidance: ["Laisser venir l'objection « ce sont mes clients »."],
          client: {
            kind: "figure",
            figure: "5 %",
            caption: "de commission sur les réservations",
          },
          fields: [
            {
              id: "reaction",
              kind: "single",
              label: "Sa réaction",
              options: [
                { value: "accepts", label: "Accepte" },
                {
                  value: "ifBrought",
                  label: "Accepte si Kennelo a amené le client",
                },
                { value: "refuses", label: "Refuse" },
              ],
            },
            { id: "quote", kind: "verbatim", label: "Sa phrase exacte" },
          ],
        },
        {
          id: "7.3",
          essential: true,
          prompt:
            "« Vos clients qui réservent en ligne paieraient des frais de service, autour de 10 %. »",
          guidance: [
            "Risque testé : « appelez-moi directement, ça vous coûtera moins cher ».",
          ],
          client: {
            kind: "figure",
            figure: "10 %",
            caption:
              "de frais de service pour vos clients qui réservent en ligne",
          },
          fields: [
            {
              id: "reaction",
              kind: "single",
              label: "Sa réaction",
              options: [
                { value: "fine", label: "Sans problème" },
                { value: "bothered", label: "Ça me gênerait" },
                {
                  value: "bypass",
                  label: "Mes clients m'appelleraient pour éviter",
                },
              ],
            },
            { id: "quote", kind: "verbatim", label: "Sa phrase exacte" },
          ],
        },
        {
          id: "7.4",
          prompt:
            "Accepteriez-vous que le paiement passe par la plateforme, puis vous soit viré ?",
          client: {
            kind: "question",
            text: "Accepteriez-vous que le paiement passe par la plateforme, puis vous soit viré ?",
            icon: "Wallet",
          },
          fields: [
            {
              id: "reaction",
              kind: "single",
              label: "Paiement via la plateforme",
              options: [
                { value: "fine", label: "Sans problème" },
                { value: "bothered", label: "Ça me gêne" },
                { value: "no", label: "Non" },
              ],
            },
          ],
        },
      ],
    },
    {
      id: "commitment",
      number: 8,
      title: "Engagement",
      clientTitle: "La suite",
      icon: "Handshake",
      durationMin: 3,
      always: true,
      briefing:
        "Le seul signal fiable de l'entretien. Un intérêt déclaré ne vaut rien. Poser dans l'ordre, cocher chaque oui.",
      questions: [
        {
          id: "8.1",
          prompt:
            "Accepteriez-vous qu'on revienne vous montrer une première version ?",
          client: {
            kind: "question",
            text: "Accepteriez-vous qu'on revienne vous montrer une première version ?",
          },
          fields: [{ id: "answer", kind: "single", options: YES_NO }],
        },
        {
          id: "8.2",
          prompt:
            "Connaissez-vous deux ou trois confrères que je pourrais rencontrer ?",
          client: {
            kind: "question",
            text: "Connaissez-vous deux ou trois confrères que je pourrais rencontrer ?",
          },
          fields: [
            { id: "answer", kind: "single", options: YES_NO },
            {
              id: "referrals",
              kind: "table",
              label: "Confrères recommandés",
              columns: [
                { id: "name", label: "Nom / établissement", kind: "text" },
                { id: "city", label: "Ville", kind: "text" },
                { id: "contact", label: "Contact", kind: "text" },
              ],
            },
          ],
        },
        {
          id: "8.3",
          prompt:
            "Accepteriez-vous de nous confier vos vrais tarifs et votre calendrier ?",
          client: {
            kind: "question",
            text: "Accepteriez-vous de nous confier vos vrais tarifs et votre calendrier ?",
          },
          fields: [{ id: "answer", kind: "single", options: YES_NO }],
        },
        {
          id: "8.4",
          prompt:
            "Seriez-vous prêt à saisir vos réservations réelles pendant un mois ?",
          client: {
            kind: "question",
            text: "Seriez-vous prêt à saisir vos réservations réelles pendant un mois ?",
          },
          fields: [{ id: "answer", kind: "single", options: YES_NO }],
        },
        {
          id: "8.5",
          prompt:
            "Accepteriez-vous de demander à vos clients de réserver dessus ?",
          guidance: ["Meilleur indicateur de tout l'entretien."],
          client: {
            kind: "question",
            text: "Accepteriez-vous de demander à vos clients de réserver dessus ?",
          },
          fields: [{ id: "answer", kind: "single", options: YES_NO }],
        },
      ],
    },
  ],
  debrief: {
    title: "Débrief",
    description:
      "Dans les 10 minutes, avant de repartir. Sert directement à la synthèse et aux labels Linear.",
    items: [
      {
        id: "D1",
        prompt: "La plainte la plus vive",
        fields: [{ id: "answer", kind: "longtext" }],
      },
      {
        id: "D2",
        prompt: "Sa phrase la plus marquante, mot pour mot",
        fields: [{ id: "answer", kind: "verbatim" }],
      },
      {
        id: "D3",
        prompt: "Ce qui contredit ce que je supposais",
        fields: [{ id: "answer", kind: "longtext" }],
      },
      {
        id: "D4",
        prompt: "Besoins produit entendus",
        hint: "À rattacher aux issues Development.",
        fields: [{ id: "answer", kind: "longtext" }],
      },
      {
        id: "D5",
        prompt: "Prochaine action",
        fields: [
          { id: "what", kind: "text", label: "Quoi" },
          { id: "date", kind: "date", label: "Date" },
        ],
      },
    ],
    signals: [
      {
        id: "segment",
        label: "Segment",
        kind: "single",
        prefill: { kind: "prospect", field: "segment" },
        options: [
          { value: "pension", label: "Pension pure" },
          { value: "breeder_pension", label: "Éleveur + pension" },
          { value: "groomer_pension", label: "Toiletteur + pension" },
          { value: "pet_sitter", label: "Pet-sitter" },
        ],
      },
      {
        id: "currentTool",
        label: "Outil actuel",
        kind: "single",
        prefill: {
          kind: "answer",
          from: "2.1.tools",
          map: {
            software: "software",
            spreadsheet: "spreadsheet",
            gcal: "calendar",
            wall: "calendar",
            paper: "paper",
            none: "none",
          },
        },
        options: [
          { value: "paper", label: "Papier" },
          { value: "spreadsheet", label: "Tableur" },
          { value: "calendar", label: "Agenda" },
          { value: "software", label: "Logiciel" },
          { value: "none", label: "Rien" },
        ],
      },
      {
        id: "pain",
        label: "Douleur gestion",
        kind: "single",
        options: [
          { value: "high", label: "Forte" },
          { value: "medium", label: "Moyenne" },
          { value: "low", label: "Faible" },
        ],
      },
      {
        id: "clientsFollow",
        label: "Clients suivraient",
        kind: "single",
        prefill: { kind: "answer", from: "4.3.prediction" },
        options: [
          { value: "most", label: "La plupart" },
          { value: "some", label: "Une partie" },
          { value: "refuse", label: "Refuseraient" },
        ],
      },
      {
        id: "price",
        label: "Prix 29 €",
        kind: "single",
        prefill: {
          kind: "answer",
          from: "7.1.reaction",
          map: {
            agrees: "agrees",
            compares: "hesitates",
            hesitates: "hesitates",
            refuses: "refuses",
          },
        },
        options: [
          { value: "agrees", label: "Acquiesce" },
          { value: "hesitates", label: "Hésite" },
          { value: "refuses", label: "Refuse" },
        ],
      },
      {
        id: "commission",
        label: "Commission 5 %",
        kind: "single",
        prefill: { kind: "answer", from: "7.2.reaction" },
        options: [
          { value: "accepts", label: "Acceptée" },
          { value: "ifBrought", label: "Si client amené" },
          { value: "refuses", label: "Refusée" },
        ],
      },
      {
        id: "clientFees",
        label: "Frais client 10 %",
        kind: "single",
        prefill: { kind: "answer", from: "7.3.reaction" },
        options: [
          { value: "fine", label: "OK" },
          { value: "bothered", label: "Gêne" },
          { value: "bypass", label: "Contournement" },
        ],
      },
      {
        id: "commitment",
        label: "Engagement max",
        kind: "single",
        prefill: { kind: "engagement" },
        options: [
          { value: "0", label: "0" },
          { value: "1", label: "1 · Démo" },
          { value: "2", label: "2 · Confrères" },
          { value: "3", label: "3 · Données" },
          { value: "4", label: "4 · Test" },
          { value: "5", label: "5 · Clients" },
        ],
      },
      {
        id: "levers",
        label: "Leviers",
        kind: "multi",
        options: [
          { value: "registry", label: "Registre pénible" },
          { value: "invoicing", label: "Facturation pénible" },
          { value: "einvoicing", label: "Fact. électronique ignorée" },
          { value: "multiActivity", label: "Multi-activité" },
          { value: "unpaid", label: "Impayés / acomptes" },
        ],
      },
    ],
    checklist: [
      {
        value: "photos",
        label: "Photos prises (grille, cahier, registre, tarifs)",
      },
      { value: "linear", label: "Issue Linear mise à jour" },
    ],
  },
}
