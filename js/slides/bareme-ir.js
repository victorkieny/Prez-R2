import { escapeHtml } from "../editable.js";
import { renderChapRail, renderRailEtapes } from "./_chapitre.js";

// Gabarit "Barème progressif" — tableau à deux colonnes (tranche du
// revenu imposable / taux applicable sur cette tranche), identique pour
// tout client (donnée légale, pas un contenu de RDV — comme les autres
// slides pédagogiques fixes, charte CLAUDE.md). Générique : nombre de
// lignes dérivé de slide.tranches, rien saisi en dur ici.
//
// Révélation progressive en (1 + N) états, N = slide.tranches.length :
// état 1 (index 0) = titre seul, le tableau n'existe pas encore à
// l'écran (même principe que fiscalite-rachats.js, état 1 vide) ; état 2
// = le tableau entier (en-tête + première tranche) entre d'un coup ;
// états suivants = une tranche de plus à chaque clic (même principe que
// epargne-dormante.js). Le tableau reste dans le DOM dès l'état 0 (juste
// invisible, voir --invisible) pour ne jamais redéplacer le titre une
// fois révélé.

function ligneHtml(t, { visible, entering }) {
  const cls = "bareme__row" + (visible ? "" : " bareme__row--invisible") + (entering ? " is-entering" : "");
  return `
    <div class="${cls}"${entering ? " data-reveal" : ""}>
      <span class="bareme__cell bareme__cell--tranche">${escapeHtml(t.tranche)}</span>
      <span class="bareme__cell bareme__cell--taux">${escapeHtml(t.taux)}</span>
    </div>
  `;
}

export function render(slide, opts = {}) {
  const tranches = slide.tranches || [];
  const animate = !!opts.animate;
  const stateIndex = Math.min(Math.max(opts.stateIndex ?? 0, 0), tranches.length);

  const tableVisible = stateIndex >= 1;
  const tableEntering = animate && stateIndex === 1;
  const visibleCount = stateIndex;

  const rows = tranches
    .map((t, i) =>
      ligneHtml(t, {
        visible: i < visibleCount,
        // La toute première tranche entre avec le tableau lui-même
        // (tableEntering ci-dessus) : pas de double fondu sur sa propre
        // ligne, seules les tranches suivantes ont leur propre entrée.
        entering: animate && stateIndex > 1 && i === visibleCount - 1,
      })
    )
    .join("");

  const tableCls = "bareme__table" + (tableVisible ? "" : " bareme__table--invisible") + (tableEntering ? " is-entering" : "");

  return `
    <div class="bareme">
      ${renderChapRail(slide)}
      ${slide.railEtapes ? renderRailEtapes(slide.railEtapes, slide.railActive) : ""}

      <div class="bareme__intro">
        ${slide.kicker ? `<p class="bareme__kicker">${escapeHtml(slide.kicker)}</p><span class="bareme__rule"></span>` : ""}
        <h1 class="chap-title bareme__title">${escapeHtml(slide.titre)}</h1>
      </div>

      <div class="${tableCls}"${tableEntering ? " data-reveal" : ""}>
        <div class="bareme__head">
          <span class="bareme__cell bareme__cell--tranche">${escapeHtml(slide.colonneGauche)}</span>
          <span class="bareme__cell bareme__cell--taux">${escapeHtml(slide.colonneDroite)}</span>
        </div>
        <div class="bareme__body">${rows}</div>
      </div>
    </div>
  `;
}
