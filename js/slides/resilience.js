import { euro, escapeHtml } from "../editable.js";
import { renderChapRail, renderRailEtapes } from "./_chapitre.js";

// Gabarit "Résilience face à une crise" (chapitre assurance vie, juste
// après "Composer avec plusieurs classes d'actifs" — même titre ("La
// diversification, moteur de performance"), même position de rail
// d'étapes : cette slide prolonge la même idée plutôt que d'ouvrir un
// nouveau sujet). Pédagogique fixe, identique pour tous les clients
// (voir CLAUDE.md, liste des slides pédagogiques).
//
// Argument : l'addition naïve des pourcentages trompe ("-40 puis +80,
// ça fait +40, c'est mieux que -10 puis +40 qui ne fait que +30") parce
// que deux performances successives se COMPOSENT sur un capital qui a
// changé entre-temps, elles ne s'additionnent pas. Exemple réel, la
// crise des subprimes : deux allocations qui encaissent différemment la
// même crise (slide.contrats[0] = l'assurance vie résiliente, amortit
// la baisse ; slide.contrats[1] = indice de référence, l'encaisse
// pleinement) — l'ordre du tableau fixe aussi la couleur (or / bleu,
// cohérente entre le tableau du haut et le graphique).
//
// 6 états, cumulatifs :
//   1. le tableau (noms des deux contrats) et le fond du graphique
//      (repères d'échelle horizontaux + axe des abscisses) sont déjà en
//      place — rien à ajouter en layout aux états suivants, juste du
//      contenu qui apparaît dedans (cellules de pourcentage réservées
//      mais invisibles, voir rowHtml ; aucune courbe tracée). Le
//      présentateur demande à l'oral "laquelle préférez-vous ?"
//      (volontairement absent de la slide, pour que la question reste
//      ouverte et non biaisée par l'écrit).
//   2. la phase 1 se chiffre en % dans le tableau (-10 %, -40 %) — reste
//      en %, lui : ce sont ces pourcentages bruts qui déclenchent
//      l'addition naïve ("-40 puis +80, ça fait +40") que le graphique
//      vient ensuite contredire en euros. Toujours pas de courbe : le
//      tableau se lit en entier avant que le graphique ne bouge.
//   3. la phase 2 se chiffre en % (+40 %, +80 %) — le tableau est
//      maintenant complet. Toujours pas de courbe.
//   4. les deux courbes se tracent jusqu'au creux (phase 1), animées de
//      gauche à droite (stroke-dashoffset, même technique que
//      transmission__tree-branch) comme si elles se dessinaient devant
//      le client — l'écart entre les deux devient visible et chiffré en
//      euros à chaque point (pas en % : les pourcentages ne parlent pas
//      autant aux clients qu'un montant).
//   5. l'écart au creux se chiffre (resilience__bracket, ex. "300 €") —
//      isolé dans son propre état pour laisser un temps de pause pile
//      sur "voilà ce qu'il va falloir rattraper", avant de montrer
//      comment chaque courbe s'y prend (état 6). N'existe QU'à cet état
//      précis (stateIndex === 4, pas s(5)) : il disparaît dès l'état 6.
//   6. tout le reste, d'un coup : les deux courbes se prolongent jusqu'au
//      point final (phase 2, même animation de tracé qu'à l'état 4), le
//      montant final (ex. 1 260 €/1 080 €) apparaît à côté de chaque point
//      final, centré verticalement dessus (pas au-dessus, pour ne pas
//      être confondu avec dipLabel), et le bracket du creux disparaît
//      (voir état 5) — la conclusion visuelle de la slide, en un seul
//      geste plutôt qu'étalée sur plusieurs clics.
//
// Repères d'échelle (resilience__gridline) : quelques lignes
// horizontales pointillées avec leur valeur à gauche, en place dès
// l'état 1 (avec l'axe des abscisses) — pour situer les courbes sur un
// fond qui porte une échelle plutôt que neutre, avant même qu'elles
// n'apparaissent.
export const STATE_COUNT = 6;

// Repères du graphique (viewBox normalisé en %, pas à l'échelle du
// temps réel — seuls l'ordre et le sens des courbes comptent, pas la
// durée relative des deux phases) : 3 points, départ/creux/fin.
// VB_H choisie pour matcher exactement le ratio largeur/hauteur du
// conteneur rendu (.resilience__svg, 4:1 en CSS) — sinon
// preserveAspectRatio="none" étire x et y différemment et déforme les
// traits (épaisseur, pente) sans qu'un vector-effect ne s'impose.
const VB_W = 100;
const VB_H = 25;
const Y_PAD = 3;
const X = [12, 50, 88];

// Les 3 valeurs d'une courbe (base 1 000 € au départ), dérivées des deux
// pourcentages de phase — jamais une simulation financière (Règle 4,
// CLAUDE.md) : simple composition arithmétique de deux pourcentages déjà
// données, pas une projection de rendement.
function pointsFor(contrat) {
  const v0 = 1000;
  const v1 = v0 * (1 + contrat.phase1 / 100);
  const v2 = v1 * (1 + contrat.phase2 / 100);
  return [v0, v1, v2];
}

// Échelle verticale commune aux deux courbes (même point de départ,
// mêmes axes) — l'amplitude réelle dérivée des données, jamais codée en
// dur, pour rester juste si les pourcentages changent un jour.
function scaleY(contrats) {
  const all = contrats.flatMap(pointsFor);
  const min = Math.min(...all);
  const max = Math.max(...all);
  const span = max - min || 1;
  return (v) => VB_H - Y_PAD - ((v - min) / span) * (VB_H - 2 * Y_PAD);
}

function formatPct(v) {
  return `${v > 0 ? "+" : ""}${v} %`;
}

// Montants du graphique (base 1 000 €) — euro.format arrondit déjà à
// l'euro (maximumFractionDigits: 0, voir js/editable.js).
function eurLabel(v) {
  return euro.format(v);
}

// Repères d'échelle horizontaux (quelques valeurs rondes, jamais codées
// en dur : dérivées de l'amplitude réelle des données, comme scaleY —
// reste juste si les pourcentages changent un jour). targetCount=4 : un
// repère toutes les deux lignes de la grille environ, assez pour situer
// les courbes sans charger le fond.
function niceTicks(min, max, targetCount = 4) {
  const range = max - min || 1;
  const rawStep = range / targetCount;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const residual = rawStep / magnitude;
  const step = residual > 5 ? 10 * magnitude : residual > 2 ? 5 * magnitude : residual > 1 ? 2 * magnitude : magnitude;
  const start = Math.ceil(min / step) * step;
  const ticks = [];
  for (let v = start; v <= max + 0.001; v += step) ticks.push(Math.round(v));
  return ticks;
}

function gridlinesHtml(contrats, toY) {
  const all = contrats.flatMap(pointsFor);
  const ticks = niceTicks(Math.min(...all), Math.max(...all));
  return ticks
    .map((t) => {
      const y = toY(t);
      return `
        <line class="resilience__gridline" x1="${X[0]}" y1="${y}" x2="${X[2]}" y2="${y}"/>
        <text class="resilience__gridline-label" x="${X[0] - 2}" y="${y}">${eurLabel(t)}</text>
      `;
    })
    .join("");
}

// Bracket d'écart au creux (accolade verticale + chiffre) entre les deux
// courbes, décalé à bx — en encre plutôt qu'or/bleu, comme les repères
// d'échelle : l'écart n'appartient à aucun des deux contrats en particulier.
function gapBracketHtml(contrats, toY, bx) {
  const points = contrats.map(pointsFor);
  const v = points.map((p) => p[1]);
  const y = points.map((p) => toY(p[1]));
  const topY = Math.min(...y);
  const botY = Math.max(...y);
  const gap = Math.round(Math.abs(v[0] - v[1]));
  const tick = 1;
  return `
    <path d="M ${bx - tick} ${topY} H ${bx} V ${botY} H ${bx - tick}"/>
    <text x="${bx + 1.3}" y="${(topY + botY) / 2}">${eurLabel(gap)}</text>
  `;
}

// Pourcentages du tableau : phase 1 à l'état 2, phase 2 à l'état 3 — le
// tableau se lit entièrement avant que la première courbe ne se trace
// (état 4, voir le commentaire d'en-tête). Le badge est TOUJOURS rendu,
// même avant son état (texte réel, juste invisible via
// resilience__badge--invisible) : sinon la cellule n'a pas de texte à
// mesurer, sa ligne du tableau se cale sur la hauteur de la cellule
// "nom" (plus petite, voir resilience__cell--nom) et grandit d'un coup
// quand le badge apparaît — bug remonté, même principe que
// resilience__caption--invisible plus bas.
//
// Chaque badge est positionné en absolu à left:X[n]% (resilience__cell--
// valeur, css/chapitre.css) — les mêmes abscisses que les points du
// graphique (X[1] = creux, X[2] = fin) : -10 %/-40 % tombe exactement
// à la verticale de 900 €/600 € (dipLabel), +40 %/+80 % à la verticale de
// 1 260 €/1 080 € (finalLabel), demandé par Victor pour lire le tableau et
// le graphique comme un seul mouvement de haut en bas.
function rowHtml(contrat, i, s, entering) {
  const couleur = i === 0 ? "or" : "bleu";
  const phase1Visible = s(2);
  const phase1Entering = entering(2);
  const phase2Visible = s(3);
  const phase2Entering = entering(3);
  const phase1Class =
    "resilience__badge" + (phase1Visible ? "" : " resilience__badge--invisible") + (phase1Entering ? " is-entering" : "");
  const phase2Class =
    "resilience__badge" + (phase2Visible ? "" : " resilience__badge--invisible") + (phase2Entering ? " is-entering" : "");
  return `
    <div class="resilience__row resilience__row--${couleur}">
      <span class="resilience__cell--nom">${escapeHtml(contrat.nom)}</span>
      <span class="resilience__cell--valeur" style="left:${X[1]}%"><span class="${phase1Class}"${phase1Entering ? " data-reveal" : ""}>${formatPct(contrat.phase1)}</span></span>
      <span class="resilience__cell--valeur" style="left:${X[2]}%"><span class="${phase2Class}"${phase2Entering ? " data-reveal" : ""}>${formatPct(contrat.phase2)}</span></span>
    </div>
  `;
}

// Longueur d'un segment (Pythagore, dans le repère du viewBox) — sert de
// stroke-dasharray/dashoffset pour l'animer en "tracé" de gauche à
// droite (voir seg1/seg2 ci-dessous, même technique que
// transmission__tree-branch, css/chapitre.css).
function segLen(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

// Un segment de courbe qui se trace de gauche à droite à son apparition
// (stroke-dasharray = sa longueur réelle, stroke-dashoffset part de
// cette longueur — trait invisible — et revient à 0 au tick suivant,
// voir js/reveal.js:playReveal). Hors de son état d'entrée, pas de
// dashoffset posé : le trait est plein d'emblée (stroke-dashoffset
// initial par défaut = 0).
function drawnSegmentHtml(x1, y1, x2, y2, couleur, entering) {
  const len = segLen(x1, y1, x2, y2).toFixed(2);
  const revealAttrs = entering
    ? ` data-reveal data-reveal-dashoffset="0" style="stroke-dashoffset:${len}"`
    : "";
  return `<path class="resilience__line" d="M ${x1} ${y1} L ${x2} ${y2}" stroke="${couleur}" stroke-dasharray="${len}"${revealAttrs}/>`;
}

function curveHtml(contrat, i, toY, s, entering) {
  const couleur = i === 0 ? "var(--or)" : "var(--bleu)";
  const [v0, v1, v2] = pointsFor(contrat);
  const y0 = toY(v0);
  const y1 = toY(v1);
  const y2 = toY(v2);

  const seg1 = s(4) ? drawnSegmentHtml(X[0], y0, X[1], y1, couleur, entering(4)) : "";
  const seg2 = s(6) ? drawnSegmentHtml(X[1], y1, X[2], y2, couleur, entering(6)) : "";
  const dot0 = s(4) ? `<circle class="resilience__dot" cx="${X[0]}" cy="${y0}" r="0.7" fill="${couleur}"/>` : "";
  const dot1 = s(4) ? `<circle class="resilience__dot" cx="${X[1]}" cy="${y1}" r="0.7" fill="${couleur}"/>` : "";
  const dot2 = s(6) ? `<circle class="resilience__dot" cx="${X[2]}" cy="${y2}" r="0.7" fill="${couleur}"/>` : "";
  // Montant au creux : affiché dès l'apparition de la courbe (état 4) —
  // au-dessus du point, jamais sur la ligne.
  const dipLabel = s(4)
    ? `<text class="resilience__point-label${entering(4) ? " is-entering" : ""}"${entering(4) ? " data-reveal" : ""} x="${X[1]}" y="${y1 - 2}" fill="${couleur}">${eurLabel(v1)}</text>`
    : "";
  // Montant final : à côté du point (pas au-dessus, pour ne pas être
  // confondu avec dipLabel) — même taille de police que dipLabel
  // (resilience__point-label), seul le poids distingue le résultat final
  // (resilience__final-label n'est plus qu'un modificateur de graisse +
  // d'ancrage horizontal).
  const finalLabel = s(6)
    ? `<text class="resilience__point-label resilience__final-label${entering(6) ? " is-entering" : ""}"${entering(6) ? " data-reveal" : ""} x="${X[2] + 2.2}" y="${y2}" fill="${couleur}">${eurLabel(v2)}</text>`
    : "";

  return seg1 + dot0 + dot1 + seg2 + dot2 + dipLabel + finalLabel;
}

export function render(slide, opts = {}) {
  const stateIndex = Math.min(Math.max(opts.stateIndex ?? 0, 0), STATE_COUNT - 1);
  const animate = !!opts.animate;
  const s = (n) => stateIndex >= n - 1; // "visible à partir de l'état n (1-based)"
  const entering = (n) => animate && stateIndex === n - 1;

  const contrats = slide.contrats || [];
  const toY = scaleY(contrats);

  const rowsHtml = contrats.map((c, i) => rowHtml(c, i, s, entering)).join("");

  // Axe des abscisses + repères d'échelle : fond du graphique, en place
  // dès l'état 1 (voir commentaire d'en-tête) — ni l'un ni l'autre ne
  // dépend de l'état, pas de gate ici.
  const axisHtml = `
    <div class="resilience__axis">
      <span class="resilience__axis-label" style="left:${X[0]}%">${escapeHtml(slide.periode1Debut)}</span>
      <span class="resilience__axis-label" style="left:${X[1]}%">${escapeHtml(slide.pointCreux)}</span>
      <span class="resilience__axis-label" style="left:${X[2]}%">${escapeHtml(slide.periode2Fin)}</span>
    </div>
  `;
  const gridlinesHtmlStr = gridlinesHtml(contrats, toY);

  // Bracket d'écart au creux (état 5 uniquement, pas s(5) : disparaît dès
  // l'état 6, en même temps que tout le reste de la conclusion arrive —
  // voir le commentaire d'en-tête) — décalé à droite du creux (rien
  // d'autre n'y est encore tracé, la phase 2 ne se trace qu'à partir de
  // l'état 6).
  const creuxBracketHtml =
    stateIndex === 4
      ? `<g class="resilience__bracket${entering(5) ? " is-entering" : ""}"${entering(5) ? " data-reveal" : ""}">${gapBracketHtml(contrats, toY, X[1] + 6)}</g>`
      : "";

  // Toujours rendu (dès l'état 1, le fond du graphique y est déjà) : pas
  // de gate ni de classe d'entrée sur le conteneur lui-même, seul son
  // contenu (courbes, bracket) change d'un état à l'autre.
  const chartHtml = `
    <div class="resilience__chart">
      <svg class="resilience__svg" viewBox="0 0 ${VB_W} ${VB_H}" preserveAspectRatio="none">
        ${gridlinesHtmlStr}
        ${contrats.map((c, i) => curveHtml(c, i, toY, s, entering)).join("")}
        ${creuxBracketHtml}
      </svg>
      ${axisHtml}
    </div>
  `;

  return `
    <div class="resilience">
      ${renderChapRail(slide)}
      ${slide.railEtapes ? renderRailEtapes(slide.railEtapes, slide.railActive) : ""}

      <div class="resilience__intro">
        <h1 class="chap-title resilience__title">${escapeHtml(slide.titre)}</h1>
      </div>

      <div class="resilience__table">
        <div class="resilience__row resilience__row--header">
          <span class="resilience__cell--nom"></span>
          <span class="resilience__cell--periode" style="left:${X[1]}%">
            <span class="resilience__cell--periode-titre">${escapeHtml(slide.periode1Titre)}</span>
            <span class="resilience__cell--periode-dates">${escapeHtml(slide.periode1Debut)} → ${escapeHtml(slide.pointCreux)}</span>
          </span>
          <span class="resilience__cell--periode" style="left:${X[2]}%">
            <span class="resilience__cell--periode-titre">${escapeHtml(slide.periode2Titre)}</span>
            <span class="resilience__cell--periode-dates">${escapeHtml(slide.pointCreux)} → ${escapeHtml(slide.periode2Fin)}</span>
          </span>
        </div>
        ${rowsHtml}
      </div>

      <div class="resilience__chart-wrap">${chartHtml}</div>
    </div>
  `;
}
