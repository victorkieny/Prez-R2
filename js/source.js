// Origine du deck affiché par le présentateur : fichier du dossier data/ (usage de Victor, inchangé), deck construit par le
// formulaire des confrères (collab.html, passé via sessionStorage), ou exemplaire HTML autonome téléchargé (window.__PREZ_SNAPSHOT__).
// Pour les deux dernières, rien n'est jamais écrit dans localStorage : notes et position vivent le temps de l'onglet seulement,
// pour qu'un client n'hérite jamais des notes d'un autre.
export const COLLAB_DECK_KEY = "prezr2-collab-deck";

export function origineDeck() {
  if (typeof window !== "undefined" && window.__PREZ_SNAPSHOT__) return "snapshot";
  return new URLSearchParams(location.search).get("source") === "collab" ? "collab" : "fichier";
}

const memoire = new Map();
const stockageMemoire = {
  getItem: (k) => (memoire.has(k) ? memoire.get(k) : null),
  setItem: (k, v) => { memoire.set(k, String(v)); },
  removeItem: (k) => { memoire.delete(k); },
};

// sessionStorage peut être indisponible sur un fichier ouvert en local selon le navigateur : repli en mémoire plutôt qu'une erreur.
export function stockageSession() {
  try {
    sessionStorage.setItem("prezr2-test", "1");
    sessionStorage.removeItem("prezr2-test");
    return sessionStorage;
  } catch {
    return stockageMemoire;
  }
}

// Stockage des notes et de la position du présentateur.
export function stockagePresentateur() {
  return origineDeck() === "fichier" ? localStorage : stockageSession();
}
