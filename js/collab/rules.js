// Règles du formulaire « confrères » (collab.html) : tables fixes, sans DOM, importables
// aussi bien par le navigateur que par les tests Node (tests/collab.test.mjs).
//
// Source de chaque règle : CLAUDE.md (tables de référence de Prez-R2) et deck.py du générateur
// (même contenu, deux implémentations : tests/parite_generateur.py vérifie qu'elles restent alignées).
// Aucun calcul financier ici (Règle 4) : les valeurs de simulation sont des jeux fixes du gabarit.

// --- Supports existants (slide 2) -------------------------------------------------------------
// horizon = disponibilité RÉELLE, jamais un repère fiscal (Règle 1). rang = ordre d'affichage (liquidité décroissante).
// À VALIDER PAR VICTOR : la position relative de PEL / assurance-vie / CTO / compte à terme / PEE / PEA / SCPI n'est pas
// tranchée dans l'échelle du skill ; le rang ci-dessous est provisoire pour ces supports (les autres suivent l'échelle).
export const SUPPORTS = [
  { id: "compte-courant", nom: "Compte courant", horizon: "disponible", rang: 0 },
  { id: "livret-a", nom: "Livret A", horizon: "disponible", rang: 1 },
  { id: "ldds", nom: "LDDS", horizon: "disponible", rang: 2 },
  { id: "lep", nom: "LEP", horizon: "disponible", rang: 3 },
  { id: "livret-jeune", nom: "Livret Jeune", horizon: "disponible", rang: 4 },
  { id: "livret-bleu", nom: "Livret Bleu", horizon: "disponible", rang: 5 },
  { id: "pel", nom: "PEL", horizon: "disponible", rang: 6 },
  { id: "assurance-vie", nom: "Assurance-vie", horizon: "disponible", rang: 7 },
  { id: "cto", nom: "Compte-titres (CTO)", horizon: "disponible", rang: 8 },
  { id: "compte-a-terme", nom: "Compte à terme", horizon: "bloqué à échéance", rang: 9 },
  { id: "pee", nom: "PEE", horizon: "5 ans", rang: 10 },
  { id: "pea", nom: "PEA", horizon: "5 ans", rang: 11 },
  { id: "scpi", nom: "SCPI", horizon: "10 ans +", rang: 12 },
  { id: "per", nom: "PER", horizon: "retraite", rang: 13 },
  { id: "perco", nom: "PERCO / PER collectif", horizon: "retraite", rang: 14 },
  { id: "residence-principale", nom: "Résidence principale", horizon: "", rang: 99 },
];
export const SUPPORT_AUTRE = "autre";
// Au-delà, le nom de chaque support est ramené à son seul type (Règle 4bis) : jamais de débordement silencieux.
export const SEUIL_LIGNES_SUPPORTS = 6;

// --- Simulations fixes (jamais recalculées : Règle 4) ------------------------------------------
// Décision du 20/12/2026 : un seul jeu pour les confrères (celui du gabarit, 100 €/mois), montant de départ des
// slides de résilience fixe à 1 000 €.
export const IMPACT_DEFAUT = {
  hypothese: "Hypothèse : 100 € investis chaque mois, 5 % de rendement annuel, sur 40 ans.",
  verse: 48000,
  assuranceVie: 148200,
  bancaire: 103200,
  ecart: 45000,
};
export const MONTANT_INITIAL_RESILIENCE = 1000;

// --- Préconisations (slide de clôture) ----------------------------------------------------------
export const ORDRE_PRECOS = ["per", "av", "scpi", "fin"];
export const NOMS_PRECOS = { per: "PER", av: "Assurance-vie", scpi: "SCPI en direct", fin: "SCPI en financement" };
export const QUESTIONS = ["Quid du versement programmé ?", "Quid du versement initial ?"];
export const QUESTIONS_FIN = ["Quid de la participation mensuelle ?"];
export const TMI_VALEURS = [11, 30, 41, 45];

// Bullets par défaut (table de référence de CLAUDE.md). SCPI en direct : variante A (loyers perçus), cohérente avec la
// simulation de financement du gabarit (sans réinvestissement des loyers) — décision du 20/12/2026.
export const BULLETS = {
  vous: {
    per: ["Impacter votre fiscalité : TMI <TMI> % = <TMI> % de rentabilité fiscale instantanée",
          "Abonder ce PER en versements programmés + option versements complémentaires fin <annee>"],
    av: ["Rentabiliser votre épargne, tout en la gardant disponible",
         "Vous placer à l'abri de la fiscalité, et hors masse successorale",
         "Diversifier les moteurs de performance de votre patrimoine"],
    scpi: ["Créer un complément de revenus passifs grâce aux loyers perçus chaque mois",
           "Allocation de SCPI diversifiée géographiquement et sectoriellement pour constituer votre patrimoine immobilier",
           "Vos revenus SCPI complètent l'effort d'épargne, en tenant compte de votre fiscalité"],
    fin: ["Une partie de votre effort d'épargne dope votre patrimoine grâce au levier du financement",
          "Vos revenus SCPI compensent l'effort d'épargne du financement, et améliorent votre profil bancaire"],
  },
  tu: {
    per: ["Impacter ta fiscalité : TMI <TMI> % = <TMI> % de rentabilité fiscale instantanée",
          "Abonder ce PER en versements programmés + option versements complémentaires fin <annee>"],
    av: ["Rentabiliser ton épargne, tout en la gardant disponible",
         "Te placer à l'abri de la fiscalité, et hors masse successorale",
         "Diversifier les moteurs de performance de ton patrimoine"],
    scpi: ["Créer un complément de revenus passifs grâce aux loyers perçus chaque mois",
           "Allocation de SCPI diversifiée géographiquement et sectoriellement pour constituer ton patrimoine immobilier",
           "Tes revenus SCPI complètent l'effort d'épargne, en tenant compte de ta fiscalité"],
    fin: ["Une partie de ton effort d'épargne dope ton patrimoine grâce au levier du financement",
          "Tes revenus SCPI compensent l'effort d'épargne du financement, et améliorent ton profil bancaire"],
  },
};

// Slides pédagogiques du gabarit (au vouvoiement) passées au tutoiement : correspondance exacte, le genre compte.
export const TUTOIEMENT_PEDAGOGIQUE = {
  "Votre épargne reste disponible à tout moment, elle n'est jamais bloquée.": "Ton épargne reste disponible à tout moment, elle n'est jamais bloquée.",
  "Montant de votre versement": "Montant de ton versement",
  "Votre TMI": "Ta TMI",
  "Votre économie d'impôt": "Ton économie d'impôt",
};
export const SLIDES_PEDAGOGIQUES_TU = ["av-pourquoi", "av-synthese", "per-mecanisme", "per-mecanisme-tmi45"];
export const VOUVOIEMENT = /\b(vous|votre|vos)\b/i;

export const ACCENTS = ["or", "bleu", "or", "bleu"];
export const BUDGET_FISCALITE_MIN = 5;
export const BUDGET_FISCALITE_MAX = 120;
export const OBJECTIFS_MAX = 4;
// Un objectif plus long déborde de la carte de la page 2 (≈ 100 caractères, voir skill support-strategie).
export const OBJECTIF_MAX_CARACTERES = 110;
