// Construction du deck à partir des saisies du formulaire « confrères » — fonctions pures, sans DOM.
// Équivalent JavaScript de deck.py (générateur de Victor) pour le sous-ensemble de cas des confrères :
// mêmes slides remplacées (constat, résilience, impact fiscal, clôture), mêmes états, aucune simulation recalculée.
// Parité vérifiée par tests/parite_generateur.py.
import {
  SUPPORTS, SUPPORT_AUTRE, SEUIL_LIGNES_SUPPORTS, IMPACT_DEFAUT, MONTANT_INITIAL_RESILIENCE, ORDRE_PRECOS, NOMS_PRECOS,
  QUESTIONS, QUESTIONS_FIN, TMI_VALEURS, BULLETS, TUTOIEMENT_PEDAGOGIQUE, SLIDES_PEDAGOGIQUES_TU, VOUVOIEMENT, ACCENTS,
  BUDGET_FISCALITE_MIN, BUDGET_FISCALITE_MAX, OBJECTIFS_MAX, OBJECTIF_MAX_CARACTERES,
} from "./rules.js";

export const SCHEMA_SAISIES = 1;
export const FORMAT_DECK = 1;

const estEntier = (n) => Number.isInteger(n) && n >= 0;

export function eur(n) {
  return `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} €`;
}

const supportParId = (id) => SUPPORTS.find((s) => s.id === id);

// Saisies vides, point de départ du formulaire.
export function saisiesVides() {
  return {
    schema: SCHEMA_SAISIES,
    client: "",
    registre: "vous",
    kpis: { precaution: null, investir: null, mensuelle: null, impot: null, financement: null },
    supports: [{ type: "", precision: "", nom: "", horizon: "", montant: null }],
    objectifs: [""],
    precos: { per: false, av: false, scpi: false, fin: false },
    per: { tmi: null, annee: null },
    budget: { initial: null, fiscalite: "" },
    montants: null,
  };
}

// Liste d'erreurs lisibles (vide = saisies valides). Le formulaire les affiche telles quelles, avant tout lancement.
export function valider(s) {
  const E = [];
  if (!s || s.schema !== SCHEMA_SAISIES) return ["Fichier de saisies d'une version non reconnue."];
  const nom = (s.client || "").trim();
  if (nom.length < 2 || nom.length > 80) E.push("Client : un nom de 2 à 80 caractères.");
  if (s.registre !== "tu" && s.registre !== "vous") E.push("Tutoiement ou vouvoiement : à choisir.");

  const k = s.kpis || {};
  if (!estEntier(k.investir)) E.push("Épargne à investir : un montant entier en euros.");
  if (!estEntier(k.mensuelle)) E.push("Capacité d'épargne mensuelle : un montant entier en euros.");
  const complements = Boolean(k.impot) || k.financement !== null && k.financement !== undefined;
  if (!complements && !estEntier(k.precaution)) E.push("Épargne de précaution : un montant entier en euros (ou coche l'impôt ou la capacité de financement).");
  if (k.impot) {
    if (!estEntier(k.impot.montant)) E.push("Impôt sur le revenu : un montant entier en euros.");
    if (!Number.isInteger(k.impot.annee) || k.impot.annee < 2000 || k.impot.annee > 2100) E.push("Impôt sur le revenu : l'année des revenus (4 chiffres).");
  }
  if (k.financement !== null && k.financement !== undefined && !estEntier(k.financement)) E.push("Capacité de financement : un montant entier en euros.");

  const lignes = s.supports || [];
  if (lignes.length === 0) E.push("Patrimoine actuel : au moins une ligne.");
  let total = 0;
  lignes.forEach((l, i) => {
    const n = i + 1;
    if (l.type === SUPPORT_AUTRE) {
      if (!(l.nom || "").trim() || l.nom.trim().length > 40) E.push(`Patrimoine, ligne ${n} : nom du support (40 caractères max).`);
      if (!(l.horizon || "").trim() || l.horizon.trim().length > 30) E.push(`Patrimoine, ligne ${n} : disponibilité réelle du support (ex. « disponible », « 5 ans », « retraite »).`);
    } else if (!supportParId(l.type)) {
      E.push(`Patrimoine, ligne ${n} : choisis un support.`);
    }
    if (!estEntier(l.montant)) E.push(`Patrimoine, ligne ${n} : un montant entier en euros.`);
    else total += l.montant;
  });
  if (lignes.length > 0 && total <= 0) E.push("Patrimoine actuel : le total doit être supérieur à 0.");

  const objectifs = (s.objectifs || []).map((o) => (o || "").trim()).filter(Boolean);
  if (objectifs.length < 1 || objectifs.length > OBJECTIFS_MAX) E.push(`Objectifs : de 1 à ${OBJECTIFS_MAX}.`);
  objectifs.forEach((o, i) => { if (o.length > OBJECTIF_MAX_CARACTERES) E.push(`Objectif ${i + 1} : ${o.length} caractères, ${OBJECTIF_MAX_CARACTERES} maximum (au-delà, il déborde de la slide).`); });

  const p = s.precos || {};
  const cochees = ORDRE_PRECOS.filter((c) => p[c]);
  if (cochees.length === 0) E.push("Préconisations : coche au moins une enveloppe.");
  if (p.per) {
    if (!TMI_VALEURS.includes(s.per?.tmi)) E.push("PER : choisis la TMI.");
    if (!Number.isInteger(s.per?.annee) || s.per.annee < 2000 || s.per.annee > 2100) E.push("PER : choisis l'année des versements complémentaires.");
  }

  if (!estEntier(s.budget?.initial)) E.push("Capacité d'investissement initial : un montant entier en euros.");
  const fisc = (s.budget?.fiscalite || "").trim();
  if (fisc && (fisc.length < BUDGET_FISCALITE_MIN || fisc.length > BUDGET_FISCALITE_MAX)) E.push(`Ligne fiscalité : de ${BUDGET_FISCALITE_MIN} à ${BUDGET_FISCALITE_MAX} caractères, ou vide.`);

  if (s.montants) {
    cochees.forEach((c) => {
      const m = s.montants[c] || {};
      if (c === "fin") {
        if (!(Number.isInteger(m.mensuel) && m.mensuel > 0)) E.push("Montants : participation mensuelle de la SCPI en financement.");
      } else {
        const ini = m.initial || 0;
        const men = m.mensuel || 0;
        if (!estEntier(ini) || !estEntier(men) || ini + men <= 0) E.push(`Montants : ${NOMS_PRECOS[c]}, au moins un versement (initial ou mensuel).`);
      }
    });
  }
  return E;
}

function montantDetail(initial, mensuel) {
  if (initial && mensuel) return { initial: eur(initial), programme: eur(mensuel) };
  if (initial) return { initial: eur(initial) };
  return `${eur(mensuel)}/mois`;
}

function kpis(s) {
  const k = s.kpis;
  const mens = `${eur(k.mensuelle)}/mois`;
  const complements = [];
  if (k.impot) complements.push([`Impôt sur le revenu ${k.impot.annee}`, eur(k.impot.montant)]);
  if (k.financement !== null && k.financement !== undefined) complements.push(["Capacité de financement", `${eur(k.financement)}/mois`]);
  const liste = complements.length
    ? [["Épargne disponible\n(hors épargne de précaution)", eur(k.investir)], ["Capacité d'épargne mensuelle", mens], ...complements]
    : [["Épargne de précaution", eur(k.precaution)], ["Épargne disponible", eur(k.precaution + k.investir)], ["Capacité d'épargne mensuelle", mens]];
  return liste.map(([label, valeur], i) => ({ label, valeur, accent: ACCENTS[i] }));
}

function supports(s) {
  const court = s.supports.length > SEUIL_LIGNES_SUPPORTS;      // Règle 4bis : au-delà de 6 lignes, le type seul, sans l'établissement
  const lignes = s.supports.map((l, i) => {
    if (l.type === SUPPORT_AUTRE) return { nom: l.nom.trim(), montant: l.montant, horizon: l.horizon.trim(), rang: 50, i };
    const ref = supportParId(l.type);
    const precision = (l.precision || "").trim();
    return { nom: precision && !court ? `${ref.nom} - ${precision}` : ref.nom, montant: l.montant, horizon: ref.horizon, rang: ref.rang, i };
  });
  lignes.sort((a, b) => a.rang - b.rang || a.i - b.i);          // liquidité décroissante, ordre de saisie à rang égal
  return lignes.map(({ nom, montant, horizon }) => ({ nom, montant, horizon }));
}

function preconisations(s) {
  const b = BULLETS[s.registre];
  const reflexion = [];
  const detail = [];
  const m = s.montants;
  const ajouter = (cle, bullets, questions) => {
    const nom = NOMS_PRECOS[cle];
    reflexion.push({ nom, questions: [...questions], bullets });
    const montant = !m ? "À définir" : cle === "fin" ? `${eur(m.fin.mensuel)}/mois` : montantDetail(m[cle].initial || 0, m[cle].mensuel || 0);
    detail.push({ nom, montant, bullets });
  };
  if (s.precos.per) ajouter("per", b.per.map((t) => t.replaceAll("<TMI>", String(s.per.tmi)).replaceAll("<annee>", String(s.per.annee))), QUESTIONS);
  if (s.precos.av) ajouter("av", [...b.av], QUESTIONS);
  if (s.precos.scpi) ajouter("scpi", [...b.scpi], QUESTIONS);
  if (s.precos.fin) ajouter("fin", [...b.fin], QUESTIONS_FIN);
  return [reflexion, detail];
}

// Nombre d'états (clics) — mêmes formules que deck.py (nb_etats_constat, nb_etats).
export const nbEtatsConstat = (supportsList, kpisList) => 2 + supportsList.length + kpisList.length;
export function nbEtatsCloture(type, precos) {
  let n = 1;
  for (const p of precos) {
    n += 1 + p.bullets.length;
    if (type === "cloture-reflexion") n += (p.questions || []).length;
  }
  return n;
}

function tutoyer(deck) {
  const conv = (o) => {
    if (typeof o === "string") return TUTOIEMENT_PEDAGOGIQUE[o] ?? o;
    if (Array.isArray(o)) return o.map(conv);
    if (o && typeof o === "object") return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, conv(v)]));
    return o;
  };
  const reste = [];
  const cherche = (o, chemin) => {
    if (typeof o === "string") { if (VOUVOIEMENT.test(o)) reste.push(`${chemin} : ${o}`); }
    else if (Array.isArray(o)) o.forEach((v, i) => cherche(v, `${chemin}[${i}]`));
    else if (o && typeof o === "object") Object.entries(o).forEach(([k, v]) => cherche(v, `${chemin}.${k}`));
  };
  deck.slides = deck.slides.map((sl) => {
    if (!SLIDES_PEDAGOGIQUES_TU.includes(sl.id)) return sl;
    const t = conv(sl);
    cherche(t, sl.id);
    return t;
  });
  if (reste.length) throw new Error(`Vouvoiement résiduel dans le gabarit (table TUTOIEMENT_PEDAGOGIQUE à compléter) : ${reste.join(" | ")}`);
}

// gabarit : contenu de data/clients/_demo.json (jamais modifié) ; aujourdhui : AAAA-MM-JJ (injecté pour les tests) ;
// version : identifiant du gabarit publié (commit), consigné pour retrouver ce que le client a vu.
export function construire(s, gabarit, { aujourdhui, version = null } = {}) {
  const E = valider(s);
  if (E.length) throw new Error(`Saisies invalides : ${E.join(" ; ")}`);
  const deck = JSON.parse(JSON.stringify(gabarit));
  if (s.registre === "tu") tutoyer(deck);
  deck.meta.client = s.client.trim();
  deck.meta.date = aujourdhui;
  deck.meta.source = { origine: "formulaire", genere: aujourdhui, gabarit: version, format_deck: FORMAT_DECK, schema_saisies: SCHEMA_SAISIES };
  const [refl, det] = preconisations(s);
  const complet = Boolean(s.montants);
  const budget = [
    `Capacité d'épargne mensuelle : ${eur(s.kpis.mensuelle)}/mois ; Capacité d'investissement initial : ${eur(s.budget.initial)}.`,
    ...((s.budget.fiscalite || "").trim() ? [s.budget.fiscalite.trim()] : []),
  ];
  for (const sl of deck.slides) {
    if (sl.type === "constat") {
      sl.kpis = kpis(s);
      sl.supports = supports(s);
      sl.objectifs = s.objectifs.map((o) => o.trim()).filter(Boolean);
      sl.states = Array.from({ length: nbEtatsConstat(sl.supports, sl.kpis) }, () => ({}));
    } else if (sl.id === "av-resilience" || sl.id === "av-resilience-covid") {
      sl.montantInitial = MONTANT_INITIAL_RESILIENCE;
    } else if (sl.id === "av-impact-40") {
      Object.assign(sl, IMPACT_DEFAUT);
    } else if (sl.id === "cloture-reflexion" || sl.id === "cloture-detail") {
      sl.budget = budget;
      sl.preconisations = sl.id === "cloture-reflexion" ? refl : det;
      sl.states = Array.from({ length: nbEtatsCloture(sl.id, sl.preconisations) }, () => ({}));
      delete sl.aTerme;
      // Montants d'après-RDV non saisis : la slide chiffrée ne s'affiche pas (« À définir » ne doit jamais être montré au client).
      if (sl.id === "cloture-detail" && !complet) sl.masqueeParDefaut = true;
      else delete sl.masqueeParDefaut;
    }
  }
  return deck;
}
