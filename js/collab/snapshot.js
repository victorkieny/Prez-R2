// Exemplaire HTML autonome : le modèle monofichier (modele-exemplaire.html, construit à la publication par
// scripts/build_exemplaire.mjs) reçoit le deck ET les saisies du formulaire, puis est téléchargé tel quel.
// Le fichier s'ouvre d'un double-clic, sans connexion ni site, et fige ce que le client a vu ;
// il peut aussi être rechargé dans le formulaire (« Reprendre un fichier ») pour repartir des mêmes saisies.
const MODELE = "modele-exemplaire.html";
const MARQUE_DECK = "/*__PREZ_DECK__*/null";
const MARQUE_SAISIES = "/*__PREZ_SAISIES__*/null";

// Le JSON est placé dans une balise <script> : on neutralise les séquences qui la fermeraient.
const sur = (obj) => JSON.stringify(obj).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

export function nomFichier(client, date) {
  const propre = client.normalize("NFC").replace(/[^\p{L}\p{N} ._-]/gu, "").replace(/\s+/g, " ").trim() || "client";
  return `Presentation - ${propre} - ${date}.html`;
}

export async function construireExemplaire(deck, saisies) {
  const rep = await fetch(MODELE, { cache: "no-cache" });
  if (!rep.ok) throw new Error("Le modèle d'exemplaire n'est pas disponible sur cette version du site.");
  let html = await rep.text();
  if (!html.includes(MARQUE_DECK) || !html.includes(MARQUE_SAISIES)) throw new Error("Modèle d'exemplaire invalide.");
  html = html.replace(MARQUE_DECK, () => sur(deck)).replace(MARQUE_SAISIES, () => sur(saisies));
  return html;
}

export function telecharger(html, nom) {
  const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nom;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

// Saisies embarquées dans un exemplaire HTML (ou JSON brut) → objet de saisies, ou null.
export function extraireSaisies(texte, nom = "") {
  try {
    if (/\.json$/i.test(nom)) return JSON.parse(texte);
    const doc = new DOMParser().parseFromString(texte, "text/html");
    const el = doc.getElementById("prezr2-saisies");
    return el ? JSON.parse(el.textContent) : null;
  } catch {
    return null;
  }
}
