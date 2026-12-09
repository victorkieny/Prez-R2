import { escapeHtml } from "../editable.js";
import { renderChapRail } from "./_chapitre.js";

// Gabarit générique "Image pleine" — une illustration externe (ex. un
// tableau de performances calendaires) occupant tout le cadre sous le
// rail de chapitre, sans ajout de titre/texte : l'image porte déjà sa
// propre légende. Statique (pas de `states`, comme "cover") : rien à
// révéler au clic.

export function render(slide) {
  return `
    <div class="image-pleine">
      ${renderChapRail(slide)}
      <div class="image-pleine__body">
        <img class="image-pleine__img" src="${escapeHtml(slide.image)}" alt="${escapeHtml(slide.imageAlt || "")}">
      </div>
    </div>
  `;
}
