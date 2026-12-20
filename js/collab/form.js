// Formulaire « confrères » : lit les saisies, les valide (build-deck.js), construit le deck et ouvre le présentateur.
// Les saisies ne quittent jamais le navigateur ; elles ne sont gardées que le temps de l'onglet (sessionStorage).
import { SUPPORTS, SUPPORT_AUTRE, SEUIL_LIGNES_SUPPORTS, ORDRE_PRECOS, NOMS_PRECOS, OBJECTIFS_MAX, OBJECTIF_MAX_CARACTERES } from "./rules.js";
import { saisiesVides, valider, construire, SCHEMA_SAISIES } from "./build-deck.js";
import { COLLAB_DECK_KEY, stockageSession } from "../source.js";
import { construireExemplaire, telecharger, nomFichier, extraireSaisies } from "./snapshot.js";

const CLE_SAISIES = "prezr2-collab-saisies";
const stockage = stockageSession();
const $ = (id) => document.getElementById(id);
const aujourdhui = () => new Date().toLocaleDateString("sv-SE");        // AAAA-MM-JJ, fuseau local

// "14 700", "14700 €" → 14700 ; vide → null ; autre chose (virgule, lettres) → NaN (refusé à la validation, jamais arrondi en silence).
export function parseMontant(texte) {
  const t = String(texte ?? "").replace(/[\s\u00a0\u202f€]/g, "");
  if (t === "") return null;
  return /^\d+$/.test(t) ? Number(t) : NaN;
}
const aff = (n) => (n === null || n === undefined || Number.isNaN(n) ? "" : String(n));

// ---------- Lignes dynamiques ----------
function optionsSupports(valeur) {
  const o = ['<option value="">Choisir un support…</option>']
    .concat(SUPPORTS.map((s) => `<option value="${s.id}"${s.id === valeur ? " selected" : ""}>${s.nom}</option>`));
  o.push(`<option value="${SUPPORT_AUTRE}"${valeur === SUPPORT_AUTRE ? " selected" : ""}>Autre…</option>`);
  return o.join("");
}

function ajouterLigneSupport(l = { type: "", precision: "", nom: "", horizon: "", montant: null }) {
  const div = document.createElement("div");
  div.className = "collab__ligne";
  div.innerHTML = `
    <select class="s-type" aria-label="Support">${optionsSupports(l.type)}</select>
    <input type="text" class="s-precision" placeholder="Établissement (facultatif)" aria-label="Établissement" value="${esc(l.precision)}">
    <input type="text" inputmode="numeric" class="s-montant" placeholder="Montant (€)" aria-label="Montant" value="${aff(l.montant)}">
    <button type="button" class="collab__x" aria-label="Supprimer la ligne">×</button>
    <div class="collab__ligne-extra" hidden>
      <input type="text" class="s-nom" maxlength="40" placeholder="Nom du support" aria-label="Nom du support" value="${esc(l.nom)}">
      <input type="text" class="s-horizon" maxlength="30" placeholder="Disponibilité réelle : « disponible », « 5 ans », « retraite »…" aria-label="Disponibilité réelle" value="${esc(l.horizon)}">
    </div>`;
  const maj = () => { div.querySelector(".collab__ligne-extra").hidden = div.querySelector(".s-type").value !== SUPPORT_AUTRE; };
  div.querySelector(".s-type").addEventListener("change", maj);
  div.querySelector(".collab__x").addEventListener("click", () => { div.remove(); majTout(); });
  $("lignesSupports").appendChild(div);
  maj();
}

function ajouterObjectif(texte = "") {
  const div = document.createElement("div");
  div.className = "collab__objectif";
  div.innerHTML = `<div><textarea class="o-texte" rows="2" aria-label="Objectif">${esc(texte)}</textarea><p class="collab__compteur"></p></div>
    <button type="button" class="collab__x" aria-label="Supprimer l'objectif">×</button>`;
  const ta = div.querySelector("textarea");
  const cpt = div.querySelector(".collab__compteur");
  const maj = () => {
    const n = ta.value.trim().length;
    cpt.textContent = `${n} / ${OBJECTIF_MAX_CARACTERES}`;
    cpt.classList.toggle("is-over", n > OBJECTIF_MAX_CARACTERES);
  };
  ta.addEventListener("input", maj);
  div.querySelector(".collab__x").addEventListener("click", () => { if (document.querySelectorAll(".collab__objectif").length > 1) { div.remove(); majTout(); } });
  $("lignesObjectifs").appendChild(div);
  maj();
}

const esc = (t) => String(t ?? "").replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

// ---------- Lecture / écriture du formulaire ----------
function coche(id) { return $(id).checked; }

function lire() {
  const s = saisiesVides();
  s.client = $("client").value;
  s.registre = document.querySelector('input[name="registre"]:checked')?.value || "";
  s.kpis.precaution = parseMontant($("precaution").value);
  s.kpis.investir = parseMontant($("investir").value);
  s.kpis.mensuelle = parseMontant($("mensuelle").value);
  s.kpis.impot = coche("impotOn") ? { montant: parseMontant($("impotMontant").value), annee: parseMontant($("impotAnnee").value) } : null;
  s.kpis.financement = coche("financementOn") ? parseMontant($("financementMontant").value) : null;
  s.supports = [...document.querySelectorAll(".collab__ligne")].map((d) => ({
    type: d.querySelector(".s-type").value, precision: d.querySelector(".s-precision").value,
    nom: d.querySelector(".s-nom").value, horizon: d.querySelector(".s-horizon").value, montant: parseMontant(d.querySelector(".s-montant").value),
  }));
  s.objectifs = [...document.querySelectorAll(".o-texte")].map((t) => t.value);
  s.precos = { per: coche("precoPer"), av: coche("precoAv"), scpi: coche("precoScpi"), fin: coche("precoFin") };
  s.per = { tmi: $("perTmi").value ? Number($("perTmi").value) : null, annee: $("perAnnee").value ? Number($("perAnnee").value) : null };
  s.budget = { initial: parseMontant($("budgetInitial").value), fiscalite: $("budgetFiscalite").value };
  const champs = [...document.querySelectorAll("#montantsBloc input")];
  if (champs.some((i) => i.value.trim() !== "")) {
    s.montants = {};
    for (const c of ORDRE_PRECOS) if (s.precos[c]) {
      const get = (k) => parseMontant(document.querySelector(`#montantsBloc [data-preco="${c}"][data-champ="${k}"]`)?.value);
      s.montants[c] = c === "fin" ? { mensuel: get("mensuel") } : { initial: get("initial") ?? 0, mensuel: get("mensuel") ?? 0 };
    }
  }
  return s;
}

function ecrire(s) {
  $("client").value = s.client || "";
  const r = document.querySelector(`input[name="registre"][value="${s.registre}"]`);
  if (r) r.checked = true;
  $("precaution").value = aff(s.kpis?.precaution);
  $("investir").value = aff(s.kpis?.investir);
  $("mensuelle").value = aff(s.kpis?.mensuelle);
  $("impotOn").checked = Boolean(s.kpis?.impot);
  $("impotMontant").value = aff(s.kpis?.impot?.montant);
  $("impotAnnee").value = aff(s.kpis?.impot?.annee);
  const fin = s.kpis?.financement;
  $("financementOn").checked = fin !== null && fin !== undefined;
  $("financementMontant").value = aff(fin);
  $("lignesSupports").innerHTML = "";
  (s.supports?.length ? s.supports : [undefined]).forEach((l) => ajouterLigneSupport(l));
  $("lignesObjectifs").innerHTML = "";
  (s.objectifs?.length ? s.objectifs : [""]).forEach((o) => ajouterObjectif(o));
  $("precoPer").checked = Boolean(s.precos?.per);
  $("precoAv").checked = Boolean(s.precos?.av);
  $("precoScpi").checked = Boolean(s.precos?.scpi);
  $("precoFin").checked = Boolean(s.precos?.fin);
  $("perTmi").value = s.per?.tmi ? String(s.per.tmi) : "";
  $("perAnnee").value = s.per?.annee ? String(s.per.annee) : "";
  $("budgetInitial").value = aff(s.budget?.initial);
  $("budgetFiscalite").value = s.budget?.fiscalite || "";
  majMontants(s.montants);
  majTout();
}

// ---------- Mises à jour d'affichage ----------
function majMontants(valeurs) {
  const cache = valeurs || Object.fromEntries([...document.querySelectorAll("#montantsBloc input")].map((i) => [`${i.dataset.preco}.${i.dataset.champ}`, i.value]));
  const lire = (c, k) => (valeurs ? aff(valeurs[c]?.[k]) : cache[`${c}.${k}`] || "");
  $("montantsBloc").innerHTML = ORDRE_PRECOS.filter((c) => coche({ per: "precoPer", av: "precoAv", scpi: "precoScpi", fin: "precoFin" }[c])).map((c) => `
    <div class="collab__montants-ligne">
      <strong>${NOMS_PRECOS[c]}</strong>
      ${c === "fin" ? "<span></span>" : `<label class="collab__field">Versement initial (€)<input type="text" inputmode="numeric" data-preco="${c}" data-champ="initial" value="${esc(lire(c, "initial"))}"></label>`}
      <label class="collab__field">${c === "fin" ? "Participation mensuelle (€ par mois)" : "Versement programmé (€ par mois)"}<input type="text" inputmode="numeric" data-preco="${c}" data-champ="mensuel" value="${esc(lire(c, "mensuel"))}"></label>
    </div>`).join("") || '<p class="collab__note">Coche d\'abord les préconisations (section 5).</p>';
}

function majTout() {
  $("impotBloc").hidden = !coche("impotOn");
  $("financementBloc").hidden = !coche("financementOn");
  $("perBloc").hidden = !coche("precoPer");
  const complements = coche("impotOn") || coche("financementOn");
  $("fieldPrecaution").style.opacity = complements ? "0.45" : "1";
  const noms = complements
    ? ["Épargne disponible (hors épargne de précaution)", "Capacité d'épargne mensuelle", coche("impotOn") && "Impôt sur le revenu", coche("financementOn") && "Capacité de financement"]
    : ["Épargne de précaution", "Épargne disponible", "Capacité d'épargne mensuelle"];
  $("kpiResume").textContent = `Blocs affichés en haut de la slide 2 : ${noms.filter(Boolean).join(" · ")}.`;
  const n = document.querySelectorAll(".collab__ligne").length;
  $("noteSupports").hidden = n <= SEUIL_LIGNES_SUPPORTS;
  $("noteSupports").textContent = `Plus de ${SEUIL_LIGNES_SUPPORTS} lignes : les établissements sont retirés des noms pour que le tableau tienne dans la slide.`;
  $("ajouterObjectif").disabled = document.querySelectorAll(".collab__objectif").length >= OBJECTIFS_MAX;
  sauvegarder();
}

let minuteur;
function sauvegarder() {
  clearTimeout(minuteur);
  minuteur = setTimeout(() => { try { stockage.setItem(CLE_SAISIES, JSON.stringify(lire())); } catch { /* stockage indisponible : sans conséquence */ } }, 300);
}

// ---------- Actions ----------
function afficherErreurs(E) {
  const box = $("erreurs");
  if (!E.length) { box.hidden = true; return; }
  box.innerHTML = `<strong>À corriger avant de continuer :</strong><ul>${E.map((e) => `<li>${esc(e)}</li>`).join("")}</ul>`;
  box.hidden = false;
  box.scrollIntoView({ behavior: "smooth", block: "center" });
}

async function gabaritEtVersion() {
  const g = await fetch("data/clients/_demo.json", { cache: "no-cache" });
  if (!g.ok) throw new Error("Gabarit introuvable.");
  let version = null;
  try { const v = await fetch("data/version.json", { cache: "no-cache" }); if (v.ok) version = (await v.json()).commit || null; } catch { /* sans version publiée : champ vide */ }
  return { gabarit: await g.json(), version };
}

async function preparer() {
  const s = lire();
  const E = valider(s);
  afficherErreurs(E);
  if (E.length) return null;
  const { gabarit, version } = await gabaritEtVersion();
  const deck = construire(s, gabarit, { aujourdhui: aujourdhui(), version });
  return { s, deck };
}

async function presenter(e) {
  e.preventDefault();
  try {
    const r = await preparer();
    if (!r) return;
    stockage.setItem(CLE_SAISIES, JSON.stringify(r.s));
    stockage.setItem(COLLAB_DECK_KEY, JSON.stringify(r.deck));
    stockage.removeItem("prez-r2-notes");           // un nouveau deck repart de la première slide, sans notes d'un autre client
    stockage.removeItem("prez-r2-position");
    location.href = "presenter.html?source=collab";
  } catch (err) {
    afficherErreurs([err.message]);
  }
}

async function exemplaire() {
  try {
    const r = await preparer();
    if (!r) return;
    $("statut").textContent = "Préparation du fichier…";
    const html = await construireExemplaire(r.deck, r.s);
    telecharger(html, nomFichier(r.s.client.trim(), aujourdhui()));
    $("statut").textContent = "Exemplaire téléchargé : range-le dans le dossier du client. Il s'ouvre d'un double-clic, sans connexion.";
  } catch (err) {
    $("statut").textContent = "";
    afficherErreurs([err.message]);
  }
}

async function reprendre(e) {
  const f = e.target.files[0];
  if (!f) return;
  const saisies = extraireSaisies(await f.text(), f.name);
  e.target.value = "";
  if (!saisies || saisies.schema !== SCHEMA_SAISIES) { afficherErreurs(["Ce fichier ne contient pas de saisies reconnues (exemplaire HTML ou fichier .json de ce formulaire)."]); return; }
  afficherErreurs([]);
  ecrire(saisies);
  $("statut").textContent = "Saisies rechargées : vérifie-les, puis clique sur « Présenter » pour obtenir la version la plus récente des slides.";
}

// ---------- Démarrage ----------
function init() {
  const an = new Date().getFullYear();
  $("perAnnee").innerHTML = `<option value="">Choisir…</option><option>${an}</option><option>${an + 1}</option>`;
  $("ajouterSupport").addEventListener("click", () => { ajouterLigneSupport(); majTout(); });
  $("ajouterObjectif").addEventListener("click", () => { ajouterObjectif(); majTout(); });
  for (const id of ["impotOn", "financementOn", "precoPer", "precoAv", "precoScpi", "precoFin"]) $(id).addEventListener("change", () => { majMontants(); majTout(); });
  $("collabForm").addEventListener("input", () => majTout());
  $("collabForm").addEventListener("submit", presenter);
  $("btnExemplaire").addEventListener("click", exemplaire);
  $("fichier").addEventListener("change", reprendre);
  let init;
  try { init = JSON.parse(stockage.getItem(CLE_SAISIES) || "null"); } catch { init = null; }
  ecrire(init && init.schema === SCHEMA_SAISIES ? init : saisiesVides());
}
init();
