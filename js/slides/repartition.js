import { escapeHtml } from "../editable.js";
import { renderChapRail } from "./_chapitre.js";

// Gabarit générique "Répartition" — un ou plusieurs camemberts (ex.
// allocation actuelle par classe d'actifs, par zone géographique),
// chacun avec sa légende colorée. Statique (pas de `states`, comme
// "cover"/"image-pleine") : rien à révéler au clic, tout est visible
// d'emblée.

const PALETTE = ["var(--or)", "var(--bleu)", "var(--vert)", "var(--rouge)", "var(--bleu-clair)", "var(--or-clair)"];

function formatPct(v) {
  return `${Math.round(v)} %`;
}

// Camembert plein : chaque segment est un secteur (triangle d'arc, pas un
// anneau) qui part du centre — M centre L point de départ A r r point
// d'arrivée Z. Angles cumulés depuis midi (-90°), sens horaire, pour un
// rendu "camembert" classique plutôt qu'un disque creux.
function pieHtml(segments, size = 220) {
  const r = size / 2;
  const cx = r;
  const cy = r;
  let angle = -90;
  const total = segments.reduce((sum, seg) => sum + Math.max(seg.valeur, 0), 0) || 1;
  const point = (deg) => {
    const rad = (deg * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  };
  const slices = segments
    .map((seg, i) => {
      const sweep = (Math.max(seg.valeur, 0) / total) * 360;
      const start = point(angle);
      const end = point(angle + sweep);
      const largeArc = sweep > 180 ? 1 : 0;
      angle += sweep;
      const color = PALETTE[i % PALETTE.length];
      // Camembert à 100 % sur un seul segment : un disque plein (pas de
      // secteur dégénéré, A..Z donnerait un arc nul avec un seul point).
      if (sweep >= 359.999) {
        return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}"/>`;
      }
      return `<path d="M ${cx} ${cy} L ${start.x.toFixed(3)} ${start.y.toFixed(3)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(3)} ${end.y.toFixed(3)} Z" fill="${color}"/>`;
    })
    .join("");
  return `<svg class="repartition__donut" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${slices}</svg>`;
}

function legendHtml(segments) {
  const items = segments
    .map((seg, i) => {
      const color = PALETTE[i % PALETTE.length];
      return `
        <li class="repartition__legend-item">
          <span class="repartition__legend-dot" style="background:${color}"></span>
          <span class="repartition__legend-text">${escapeHtml(seg.label)}</span>
          <span class="repartition__legend-pct">${formatPct(seg.valeur)}</span>
        </li>
      `;
    })
    .join("");
  return `<ul class="repartition__legend">${items}</ul>`;
}

// Révélation un camembert à la fois : état 0 = titre seul, état N = les
// N premiers camemberts (voir render ci-dessous, même principe --
// invisible que les autres gabarits "chapitrage" — chaque carte garde sa
// place dans le flux dès l'état 0, pour ne jamais redéplacer les autres
// au clic).
function chartHtml(graphique, visible, entering) {
  const segments = graphique.segments || [];
  return `
    <div class="repartition__chart${visible ? "" : " repartition__chart--invisible"}${entering ? " is-entering" : ""}"${entering ? " data-reveal" : ""}>
      <h2 class="repartition__chart-titre">${escapeHtml(graphique.titre)}</h2>
      <div class="repartition__chart-body">
        ${pieHtml(segments)}
        ${legendHtml(segments)}
      </div>
    </div>
  `;
}

export function render(slide, opts = {}) {
  const graphiques = slide.graphiques || [];
  const animate = !!opts.animate;
  const lastState = graphiques.length;
  const stateIndex = Math.min(Math.max(opts.stateIndex ?? 0, 0), lastState);
  const charts = graphiques
    .map((g, i) => {
      const state = i + 1;
      return chartHtml(g, stateIndex >= state, animate && stateIndex === state);
    })
    .join("");
  return `
    <div class="repartition">
      ${renderChapRail(slide)}
      <h1 class="chap-title repartition__titre">${escapeHtml(slide.titre)}</h1>
      <div class="repartition__charts">
        ${charts}
      </div>
    </div>
  `;
}
