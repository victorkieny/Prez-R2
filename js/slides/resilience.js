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
// même crise — slide.contrats[0] = indice de référence (MSCI World,
// l'encaisse pleinement), slide.contrats[1] = l'assurance vie résiliente
// (amortit la baisse). La couleur (or/bleu) est portée par chaque contrat
// (contrat.couleur), pas par sa position : l'ordre du tableau peut
// changer (ex. mettre le MSCI en premier) sans swapper les couleurs.
//
// 12 états, cumulatifs — d'abord le tableau se remplit ENTIÈREMENT
// (les deux noms, puis les quatre pourcentages), pour que l'addition
// naïve ("-40 puis +80, ça fait +40, c'est mieux que -10 puis +40 qui ne
// fait que +30") se lise en entier avant que le graphique ne la
// contredise ; les courbes n'apparaissent qu'ensuite, une fois tous les
// chiffres déjà dans le tableau :
//   1. le fond du graphique (repères d'échelle horizontaux + axe des
//      abscisses) et les deux lignes du tableau sont déjà en place, mais
//      entièrement vides (aucun nom, aucun pourcentage — juste la
//      structure, bordures comprises) ; aucune courbe tracée.
//   2. le nom du premier contrat (MSCI World) apparaît seul.
//   3. le nom du second contrat (assurance vie résiliente) apparaît
//      seul — les deux noms sont maintenant en place, aucun pourcentage
//      encore. Le présentateur demande à l'oral "laquelle préférez-vous
//      ?" (volontairement absent de la slide, pour que la question
//      reste ouverte et non biaisée par l'écrit).
//   4. le pourcentage de phase 1 du premier contrat (-40 %) seul (pas de
//      courbe).
//   5. le pourcentage de phase 1 du second contrat (-10 %) seul.
//   6. le pourcentage de phase 2 du premier contrat (+80 %) seul.
//   7. le pourcentage de phase 2 du second contrat (+40 %) seul — le
//      tableau est maintenant complet, toujours aucune courbe.
//   8. le premier segment de la courbe du premier contrat (départ →
//      creux, tracé de gauche à droite) apparaît, avec le montant au
//      creux (ex. "600 €").
//   9. le premier segment de la courbe du second contrat apparaît, avec
//      son montant au creux (ex. "900 €").
//   10. l'écart au creux se chiffre (resilience__bracket, ex. "300 €") —
//      isolé dans son propre état pour laisser un temps de pause pile
//      sur "voilà ce qu'il va falloir rattraper", avant de montrer
//      comment chaque courbe s'y prend. N'existe QU'à cet état précis
//      (stateIndex === 9, pas s(10)) : il disparaît dès l'état 11.
//   11. le second segment de la courbe du premier contrat (creux → fin)
//      apparaît, avec son montant final — le bracket du creux disparaît
//      (voir état 10).
//   12. le second segment de la courbe du second contrat apparaît, avec
//      son montant final — la conclusion visuelle de la slide.
//
// Repères d'échelle (resilience__gridline) : quelques lignes
// horizontales pointillées avec leur valeur à gauche, en place dès
// l'état 1 (avec l'axe des abscisses) — pour situer les courbes sur un
// fond qui porte une échelle plutôt que neutre, avant même qu'elles
// n'apparaissent.
export const STATE_COUNT = 12;

// États (1-based) de chaque contrat, indexés par position dans
// slide.contrats (toujours 2 : voir CLAUDE.md) : les deux noms d'abord,
// puis les quatre pourcentages (phase 1 des deux contrats, puis phase 2
// des deux contrats) — tableau complet avant toute courbe — puis les
// courbes, un contrat après l'autre (jamais les deux au même état),
// phase 1 des deux avant la phase 2 des deux (le bracket se glisse entre
// les deux, voir le commentaire d'en-tête).
const NAME_STATE = [2, 3];
const PHASE1_NUM_STATE = [4, 5];
const PHASE2_NUM_STATE = [6, 7];
const CURVE1_STATE = [8, 9];
const BRACKET_STATE = 10;
const CURVE2_STATE = [11, 12];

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
// Marge basse plus large : le montant d'un creux se place SOUS son point
// (voir labelsLayout) et doit rester dans le cadre, au-dessus de l'axe.
const Y_PAD_BOTTOM = 5;
const X = [12, 50, 88];

// Les 3 valeurs d'une courbe (base montantInitial €, slide.montantInitial,
// 1000 par défaut), dérivées des deux pourcentages de phase — jamais une
// simulation financière (Règle 4, CLAUDE.md) : simple composition
// arithmétique de deux pourcentages déjà donnés sur une base fixe, pas
// une projection de rendement.
function pointsFor(contrat, v0) {
  const v1 = v0 * (1 + contrat.phase1 / 100);
  const v2 = v1 * (1 + contrat.phase2 / 100);
  return [v0, v1, v2];
}

// Échelle verticale commune aux deux courbes (même point de départ,
// mêmes axes) — l'amplitude réelle dérivée des données, jamais codée en
// dur, pour rester juste si les pourcentages changent un jour.
function scaleY(contrats, v0) {
  const all = contrats.flatMap((c) => pointsFor(c, v0));
  const min = Math.min(...all);
  const max = Math.max(...all);
  const span = max - min || 1;
  return (v) => VB_H - Y_PAD_BOTTOM - ((v - min) / span) * (VB_H - Y_PAD - Y_PAD_BOTTOM);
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

function gridlinesHtml(contrats, toY, v0) {
  const all = contrats.flatMap((c) => pointsFor(c, v0));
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
function gapBracketHtml(contrats, toY, bx, v0) {
  const points = contrats.map((c) => pointsFor(c, v0));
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

// Couleur portée par le contrat (contrat.couleur, "or" ou "bleu"), pas
// par sa position dans le tableau — repli sur l'index pour les anciens
// fichiers client qui n'ont pas encore ce champ.
function couleurFor(contrat, i) {
  return contrat.couleur || (i === 0 ? "or" : "bleu");
}

// Ligne du tableau : nom, puis les deux pourcentages — chaque élément
// révélé à son propre état (NAME_STATE/PHASE1_NUM_STATE/PHASE2_NUM_STATE,
// voir le commentaire d'en-tête), TOUJOURS rendu (texte réel, juste
// invisible via les classes --invisible) : sinon la cellule n'a pas de
// texte à mesurer, la ligne du tableau se cale sur une hauteur plus
// petite et grandit d'un coup quand le contenu apparaît — bug remonté,
// même principe que resilience__caption--invisible plus bas.
//
// Chaque badge est positionné en absolu à left:X[n]% (resilience__cell--
// valeur, css/chapitre.css) — les mêmes abscisses que les points du
// graphique (X[1] = creux, X[2] = fin) : -10 %/-40 % tombe exactement
// à la verticale de 900 €/600 € (dipLabel), +40 %/+80 % à la verticale de
// 1 260 €/1 080 € (finalLabel), demandé par Victor pour lire le tableau et
// le graphique comme un seul mouvement de haut en bas — même si la
// courbe elle-même n'apparaît que plus tard (voir curveHtml).
function rowHtml(contrat, i, s, entering) {
  const couleur = couleurFor(contrat, i);
  const nameState = NAME_STATE[i];
  const phase1State = PHASE1_NUM_STATE[i];
  const phase2State = PHASE2_NUM_STATE[i];

  const nameVisible = s(nameState);
  const nameEntering = entering(nameState);
  const phase1Visible = s(phase1State);
  const phase1Entering = entering(phase1State);
  const phase2Visible = s(phase2State);
  const phase2Entering = entering(phase2State);

  const nameClass =
    "resilience__cell--nom" + (nameVisible ? "" : " resilience__cell--nom-invisible") + (nameEntering ? " is-entering" : "");
  const phase1Class =
    "resilience__badge" + (phase1Visible ? "" : " resilience__badge--invisible") + (phase1Entering ? " is-entering" : "");
  const phase2Class =
    "resilience__badge" + (phase2Visible ? "" : " resilience__badge--invisible") + (phase2Entering ? " is-entering" : "");
  return `
    <div class="resilience__row resilience__row--${couleur}">
      <span class="${nameClass}"${nameEntering ? " data-reveal" : ""}>${escapeHtml(contrat.nom)}</span>
      <span class="resilience__cell--valeur" style="left:${X[1]}%"><span class="${phase1Class}"${phase1Entering ? " data-reveal" : ""}>${formatPct(contrat.phase1)}</span></span>
      <span class="resilience__cell--valeur" style="left:${X[2]}%"><span class="${phase2Class}"${phase2Entering ? " data-reveal" : ""}>${formatPct(contrat.phase2)}</span></span>
    </div>
  `;
}


// Placement des montants du graphique, sans jamais toucher une courbe ni un
// autre montant (demandé par Victor le 20/12/2026 : « 6 800 € » chevauchait
// la courbe bleue ; « 10 005 € » et « 9 588 € » étaient collés). Calculé sur
// la géométrie réelle des DEUX courbes (jamais selon l'état affiché), pour
// qu'un montant ne change pas de place d'un clic à l'autre.
//   - Creux : sous son point quand c'est un minimum (le côté libre du V),
//     sinon au-dessus ; si ce côté touche l'autre courbe, l'autre côté ; si
//     les deux touchent, celui qui touche le moins.
//   - Fin : à droite de son point ; deux montants trop proches en hauteur
//     sont écartés symétriquement (les points, eux, ne bougent pas).
// Unités du viewBox (1 unité = 0,6875 cqw, ratio 4:1 préservé).
const LABEL_FONT = 2.6; // = font-size de .resilience__point-label
const LABEL_CAP = 1.9; // hauteur de capitales ≈ 0,72 × corps
const LABEL_MARGIN = 0.7; // air minimum entre un montant et une courbe
const FINAL_MIN_SEP = 4.0; // écart mini entre les centres de deux montants de fin

function labelHalfWidth(text) {
  return (text.length * LABEL_FONT * 0.6) / 2 + 0.4; // gras, chiffres larges
}

function segmentsOf(contrats, toY, v0) {
  const segs = [];
  for (const c of contrats) {
    const [a, b, d] = pointsFor(c, v0);
    segs.push([X[0], toY(a), X[1], toY(b)], [X[1], toY(b), X[2], toY(d)]);
  }
  return segs;
}

// Nombre d'échantillons de courbe qui tombent dans le cadre du montant.
function hitsInBox(segs, box) {
  let hits = 0;
  for (const [x1, y1, x2, y2] of segs) {
    const n = Math.max(2, Math.ceil(Math.abs(x2 - x1) / 0.2));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const x = x1 + (x2 - x1) * t;
      const y = y1 + (y2 - y1) * t;
      if (x >= box.x0 && x <= box.x1 && y >= box.y0 && y <= box.y1) hits++;
    }
  }
  return hits;
}

function labelsLayout(contrats, toY, v0) {
  const segs = segmentsOf(contrats, toY, v0);
  const dips = contrats.map((c) => {
    const [a, b, d] = pointsFor(c, v0);
    const y = toY(b);
    const hw = labelHalfWidth(eurLabel(b));
    const below = { y: y + 3.6, box: { x0: X[1] - hw, x1: X[1] + hw, y0: y + 3.6 - LABEL_CAP, y1: y + 3.6 } };
    const above = { y: y - 2, box: { x0: X[1] - hw, x1: X[1] + hw, y0: y - 2 - LABEL_CAP, y1: y - 2 } };
    const grow = (bx) => ({ x0: bx.x0 - LABEL_MARGIN, x1: bx.x1 + LABEL_MARGIN, y0: bx.y0 - LABEL_MARGIN, y1: bx.y1 + LABEL_MARGIN });
    const isMin = b < a && b < d;
    const [first, second] = isMin ? [below, above] : [above, below];
    const hFirst = hitsInBox(segs, grow(first.box));
    if (hFirst === 0) return first.y;
    const hSecond = hitsInBox(segs, grow(second.box));
    return hSecond < hFirst ? second.y : first.y;
  });

  // Montants de fin : y du point, puis écartement si trop proches.
  const finals = contrats.map((c) => toY(pointsFor(c, v0)[2]));
  const order = finals.map((y, i) => i).sort((i, j) => finals[i] - finals[j]);
  const ys = finals.slice();
  for (let k = 1; k < order.length; k++) {
    const hi = order[k - 1];
    const lo = order[k];
    const gap = ys[lo] - ys[hi];
    if (gap < FINAL_MIN_SEP) {
      const push = (FINAL_MIN_SEP - gap) / 2;
      ys[hi] -= push;
      ys[lo] += push;
    }
  }
  return { dips, finals: ys };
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

// Chaque contrat trace son propre segment à son propre état
// (CURVE1_STATE/CURVE2_STATE, voir le commentaire d'en-tête) — toujours
// après que son pourcentage est déjà affiché dans le tableau (table
// complète avant toute courbe) ; un contrat après l'autre, jamais les
// deux au même état.
function curveHtml(contrat, i, toY, s, entering, v0, labelPos) {
  const couleur = couleurFor(contrat, i) === "bleu" ? "var(--bleu)" : "var(--or)";
  const [, v1, v2] = pointsFor(contrat, v0);
  const y0 = toY(v0);
  const y1 = toY(v1);
  const y2 = toY(v2);
  const curve1State = CURVE1_STATE[i];
  const curve2State = CURVE2_STATE[i];

  const seg1 = s(curve1State) ? drawnSegmentHtml(X[0], y0, X[1], y1, couleur, entering(curve1State)) : "";
  const seg2 = s(curve2State) ? drawnSegmentHtml(X[1], y1, X[2], y2, couleur, entering(curve2State)) : "";
  const dot0 = s(curve1State) ? `<circle class="resilience__dot" cx="${X[0]}" cy="${y0}" r="0.7" fill="${couleur}"/>` : "";
  const dot1 = s(curve1State) ? `<circle class="resilience__dot" cx="${X[1]}" cy="${y1}" r="0.7" fill="${couleur}"/>` : "";
  const dot2 = s(curve2State) ? `<circle class="resilience__dot" cx="${X[2]}" cy="${y2}" r="0.7" fill="${couleur}"/>` : "";
  // Montant au creux : affiché dès l'apparition de la courbe (son
  // curve1State) — au-dessus du point, jamais sur la ligne.
  const dipLabel = s(curve1State)
    ? `<text class="resilience__point-label${entering(curve1State) ? " is-entering" : ""}"${entering(curve1State) ? " data-reveal" : ""} x="${X[1]}" y="${labelPos.dips[i]}" fill="${couleur}">${eurLabel(v1)}</text>`
    : "";
  // Montant final : à côté du point (pas au-dessus, pour ne pas être
  // confondu avec dipLabel) — même taille de police que dipLabel
  // (resilience__point-label), seul le poids distingue le résultat final
  // (resilience__final-label n'est plus qu'un modificateur de graisse +
  // d'ancrage horizontal).
  const finalLabel = s(curve2State)
    ? `<text class="resilience__point-label resilience__final-label${entering(curve2State) ? " is-entering" : ""}"${entering(curve2State) ? " data-reveal" : ""} x="${X[2] + 2.2}" y="${labelPos.finals[i]}" fill="${couleur}">${eurLabel(v2)}</text>`
    : "";

  return seg1 + dot0 + dot1 + seg2 + dot2 + dipLabel + finalLabel;
}

export function render(slide, opts = {}) {
  const stateIndex = Math.min(Math.max(opts.stateIndex ?? 0, 0), STATE_COUNT - 1);
  const animate = !!opts.animate;
  const s = (n) => stateIndex >= n - 1; // "visible à partir de l'état n (1-based)"
  const entering = (n) => animate && stateIndex === n - 1;

  const contrats = slide.contrats || [];
  const v0 = slide.montantInitial ?? 1000;
  const toY = scaleY(contrats, v0);
  const labelPos = labelsLayout(contrats, toY, v0);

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
  const gridlinesHtmlStr = gridlinesHtml(contrats, toY, v0);

  // Bracket d'écart au creux (BRACKET_STATE uniquement, pas s(...) :
  // disparaît dès l'état suivant, en même temps que la conclusion de
  // chaque contrat arrive — voir le commentaire d'en-tête) — décalé à
  // droite du creux.
  const creuxBracketHtml =
    stateIndex === BRACKET_STATE - 1
      ? `<g class="resilience__bracket${entering(BRACKET_STATE) ? " is-entering" : ""}"${entering(BRACKET_STATE) ? " data-reveal" : ""}">${gapBracketHtml(contrats, toY, X[1] + 6, v0)}</g>`
      : "";

  // Toujours rendu (dès l'état 1, le fond du graphique y est déjà) : pas
  // de gate ni de classe d'entrée sur le conteneur lui-même, seul son
  // contenu (courbes, bracket) change d'un état à l'autre.
  const chartHtml = `
    <div class="resilience__chart">
      <svg class="resilience__svg" viewBox="0 0 ${VB_W} ${VB_H}" preserveAspectRatio="none">
        ${gridlinesHtmlStr}
        ${contrats.map((c, i) => curveHtml(c, i, toY, s, entering, v0, labelPos)).join("")}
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
