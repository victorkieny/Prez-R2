// Outil de test : construit un deck depuis un fichier de saisies (utilisé par tests/parite_generateur.py).
// Usage : node tests/_construire_cli.mjs <saisies.json> <gabarit.json> <sortie.json>
import { readFileSync, writeFileSync } from "node:fs";
import { construire, valider } from "../js/collab/build-deck.js";
const [, , fSaisies, fGabarit, fSortie] = process.argv;
const saisies = JSON.parse(readFileSync(fSaisies, "utf8"));
const gabarit = JSON.parse(readFileSync(fGabarit, "utf8"));
const erreurs = valider(saisies);
if (erreurs.length) { writeFileSync(fSortie, JSON.stringify({ erreurs })); process.exit(0); }
writeFileSync(fSortie, JSON.stringify(construire(saisies, gabarit, { aujourdhui: "2026-12-20" })));
