import { escapeHtml } from "../editable.js";
import { renderChapRail, renderRailEtapes, iconSvg } from "./_chapitre.js";

// Gabarit "Classes d'actifs" (chapitre assurance vie, avant la slide
// "Performances calendaires") — grille de 7 cases, PARAMÉTRIQUE (nombre
// de classes dérivé de slide.classes, rien saisi en dur). Toutes visibles
// d'emblée, icône + nom + rôle (2-4 mots) TOUJOURS affichés pour chacune
// — contrairement à un gabarit "stepper" classique (voir atouts.js), le
// rôle ne part jamais quand on passe à la case suivante, pour laisser une
// trace écrite de ce qui vient d'être commenté à l'oral.
//
// Un "spot" se déplace d'une case à l'autre au clic : seul le CONTOUR de
// la case active passe doré et son nom passe en gras (voir
// .classes-actifs__card--active) — pas de remplissage, pas de disparition
// de texte, juste un contour + une graisse qui changent, identique au
// reste du deck (changement de style instantané au clic, comme le
// stepper de "Les atouts", pas d'animation d'entrée ici puisque rien
// n'apparaît/ne disparaît).
//
// Un état neutre (aucune case active, pour l'arrivée sur la slide) PLUS
// un état par classe : slide.states porte donc (nb de classes + 1)
// entrées.

function carteHtml(c, active) {
  const cls = "classes-actifs__card" + (active ? " classes-actifs__card--active" : "");
  return `
    <div class="${cls}">
      <span class="classes-actifs__icon">${iconSvg(c.icon, "currentColor", 46)}</span>
      <span class="classes-actifs__nom">${escapeHtml(c.nom)}</span>
      <span class="classes-actifs__role">${escapeHtml(c.role)}</span>
    </div>
  `;
}

export function render(slide, opts = {}) {
  const classes = slide.classes || [];
  const stateIndex = Math.min(Math.max(opts.stateIndex ?? 0, 0), classes.length);
  const activeIndex = stateIndex - 1; // -1 = état neutre (état 0), aucune case active

  const cards = classes.map((c, i) => carteHtml(c, i === activeIndex)).join("");

  return `
    <div class="classes-actifs">
      ${renderChapRail(slide)}
      ${slide.railEtapes ? renderRailEtapes(slide.railEtapes, slide.railActive) : ""}

      <div class="classes-actifs__intro">
        <h1 class="chap-title classes-actifs__title">${escapeHtml(slide.titre)}</h1>
      </div>

      <div class="classes-actifs__grid">${cards}</div>
    </div>
  `;
}
