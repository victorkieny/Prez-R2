# Prez-R2 — guide du projet

Moteur de présentation client (HTML/CSS/JS vanilla, piloté par JSON) pour les RDV Constat / Ingénieries / Préconisations. Remplace les decks PowerPoint.

## Architecture : moteur unique, contenu par client

Le code (`js/`, `css/`, `index.html`, `presenter.html`, `audience.html`) est le **moteur**, commun à tous les clients, versionné normalement.

Le contenu est séparé par client dans `data/clients/<nom>.json` — un fichier par client, jamais modifié après coup pour un autre RDV (voir Archivage). `data/clients/_demo.json` est le **gabarit de référence** : seul fichier client versionné (donnée fictive « Prénom Nom »), il sert de modèle à copier pour chaque nouveau client et de contenu affiché sur le site public (GitHub Pages n'a jamais accès aux fichiers clients réels — voir `.gitignore`).

Au lancement, `"Template slides.command"` copie `data/clients/<nom>.json` → `data/deck.json` (jamais versionné). `js/deck.js` (`loadDeck()`) ne lit que `data/deck.json` ; si absent (site public), il retombe sur `data/clients/_demo.json`. `client`/`date`/`chapitres` sont définis une seule fois dans `deck.meta` et injectés sur chaque slide au chargement (sauf `cover`, qui ne les affiche pas — voir plus bas).

**Slides retirées du gabarit (20/12/2026)** : `financement-fiscalite`, `financement-duree`, `financement-synthese`, `per-exemples-2026` et `per-exemples` ne figurent plus dans `_demo.json`, donc plus dans les nouveaux decks. Leurs modules de rendu (`js/slides/`) restent dans le moteur : les fichiers clients existants qui les contiennent continuent de s'afficher. `per-mecanisme-tmi45` est masquée par défaut (`masqueeParDefaut`, réaffichable en RDV avec « Masquer »).

## Workflow par client

1. **Déposer les fichiers du support dans `data/entrees/`** (dossier ignoré par git, voir "Garde-fous de confidentialité") : le fichier compagnon `strategie-<nom-client>.txt` et, facultatif, le PDF `Strategie patrimoniale - <Nom complet> - <AAAA-MM-JJ>.pdf`, tous deux produits par le projet Claude « CGP - Supports stratégies clients » à chaque génération du support (brouillon comme final). `<nom-client>` est le slug du fichier compagnon (champ `CLIENT`, ex. `dupont-jean`). Le fichier compagnon est la source du contenu du diaporama : voir "Procédure de création depuis le fichier compagnon".
2. **Double-cliquer sur l'alias Bureau "Prépa R2-3"** (script `Prépa R2-3.command`, ou l'exécuter directement depuis le projet) — demande le nom du client, puis R2 (nouveau client / refonte complète) ou R3 (finalisation post-RDV, voir plus bas). Copie le prompt correspondant dans le presse-papiers et ouvre Claude Code : Cmd+V puis Entrée pour le coller (reproduit ci-dessous pour référence).
3. **Répondre aux seules questions résiduelles** : Claude Code lit le fichier compagnon, crée et personnalise lui-même `data/clients/<nom-client>.json` (voir "Procédure de création depuis le fichier compagnon") et ne te pose que ce qui manque, est ambigu ou absent des tables de référence. Sans fichier compagnon (client antérieur au fichier compagnon, ou fichier introuvable), il retombe sur la "Procédure d'entretien client" (voie de secours), dans l'ordre, une seule fois par client.
4. **Vérifier** : lancer `./"Template slides.command" <nom-client>` (ou double-cliquer "Slides R2-3 clients.command" et taper le nom), relire chaque slide, comparer aux règles ci-dessous.
5. **RDV** : présentation en local (voir "Lancement local").
6. **Archiver ** : ne rien commiter (structurellement impossible, voir `.gitignore`). Garder le fichier sur disque (iCloud/Time Machine suffisent), ainsi que le fichier compagnon et le PDF de `data/entrees/` (la trace de ce dont le diaporama est issu). Pour un second RDV avec le même client, **créer un nouveau fichier daté** (`dupont-jean-2.json` ou `dupont-jean-2026-09.json`) plutôt que d'écraser le premier.

**Modification ponctuelle après coup** (ex. changer un seul champ, corriger une coquille, passer du tutoiement au vouvoiement sur une slide) : pas besoin de repasser par R2 ni par l'entretien complet. Ouvrir Claude Code normalement (`claude`, sans script) dans le dossier du projet et demander directement la modification précise, en nommant le fichier client et le champ concerné — ex. « Dans data/clients/dupont-jean.json, passe cloture-reflexion et cloture-detail du tutoiement au vouvoiement ». R2/R3 servent à la création et à la finalisation post-RDV, pas aux retouches ponctuelles.

### Le prompt déclencheur

Il n'est écrit qu'à un endroit : `Prépa R2-3.command` (branche R2, voie normale depuis le fichier compagnon, et voie de secours sans fichier). Ne pas le recopier ici : pour le modifier, modifier le script.

### Procédure de création depuis le fichier compagnon (voie normale)

`data/entrees/strategie-<nom-client>.txt` est produit par le projet Claude « CGP - Supports stratégies clients » à chaque génération du support (brouillon avant le R3, y compris avant le R2 ; final après). Il contient déjà les réponses à Q1–Q10, préparées et validées avec Victor lors de la préparation du support. **Il fait foi** : ne pas rejouer l'entretien, ne jamais reposer une question dont la réponse y figure. Les montants viennent du générateur du support et des simulateurs de Victor : repris tels quels, jamais recalculés ni arrondis autrement (Règle 4). Le PDF du dossier ne sert qu'à lever un doute ; ne pas l'utiliser pour extraire ce que le fichier compagnon contient. Un brouillon pré-R2 porte des montants provisoires.

Syntaxe et règles de dérivation du fichier : décrites **une seule fois**, dans le README du dépôt du générateur (`victorkieny/support-strategie`, section « Fichier compagnon »). Le fichier est écrit par le générateur, jamais à la main ; ce document ne dit que ce que Prez-R2 fait de chaque bloc.

Avant tout le reste, lire l'en-tête :
- `FORMAT: 2` attendu. Autre valeur ou absent : s'arrêter et le dire à Victor (fichier produit par une autre version du générateur), sans deviner.
- `PASSE: brouillon` : les montants sont provisoires ; le dire à Victor avant d'écrire le JSON. `PASSE: final` : montants de la version finale. `VERSION` : date du support, à citer pour distinguer deux fichiers du même client.

Application, bloc par bloc :

| Bloc du fichier compagnon | Équivaut à | Application |
|---|---|---|
| `CLIENT: <slug>`, `NOM_AFFICHE` | Q1 | `<nom-client>` = le slug (nom-prénom, minuscules, sans accents ni espaces), nom du fichier JSON. `deck.meta.client` = `NOM_AFFICHE` tel quel, accents compris : aucune question sur la forme du nom. |
| `TUTOIEMENT: oui\|non` | Q7 | `oui` → tutoiement partout (bullets de la table, budget, "à terme") ; `non` → vouvoiement ; absent → demander. |
| `KPIS_CONSTAT` (lignes « label \| valeur » : épargne de précaution, épargne disponible, épargne à investir, capacité d'épargne mensuelle — plus impôt sur le revenu et/ou capacité de financement si le fichier les fournit) | Q2 | Même ensemble de concepts et même logique de composition (3 ou 4 KPI) que Q2 — table de référence correspondante, Bloc 2. Les lignes se reprennent directement : `épargne à investir` = « Épargne disponible hors épargne de précaution » dans les compositions à 3 (avec impôt ou financement) ou 4 KPI ; `capacité d'épargne mensuelle` = le plafond déclaré par le client à l'audit, pas le montant retenu (qui reste dans `EFFORT_EPARGNE_MENSUEL_TOTAL` et les montants par enveloppe de `PRECONISATIONS`). Composition « disponible + mensuelle seules » (ni impôt ni financement pertinents) : les lignes `épargne de précaution` et `épargne disponible` du fichier sont reprises telles quelles (`épargne disponible` = précaution + épargne à investir, déjà additionnée par le générateur depuis FORMAT 2 : ne rien additionner dans Prez-R2). Impôt sur le revenu ou capacité de financement pertinents pour le client mais absents du fichier : question résiduelle autorisée (voir plus bas). Le suffixe `/mois` est conservé sur la mensuelle. Pas de `note` (Règle 3). |
| `SUPPORTS_EXISTANTS` (« support \| montant ») | Q3 | `supports[]`. L'ordre du fichier (liquidité décroissante) est conservé ; disponibilité via la table de référence (Règle 1). Support absent de la table : demander sa disponibilité réelle et l'ajouter à la table. Ordre en contradiction avec la Règle 1 : le signaler à Victor, ne pas réordonner en silence. Règle 4bis inchangée. |
| `OBJECTIFS` | Q4 | Repris mot pour mot, dans l'ordre : validés un à un par Victor, jamais reformulés, jamais ramenés à la liste fermée de l'ancien Q4. Si le gabarit ne peut pas les afficher (longueur), le dire à Victor sans les raccourcir. |
| `EFFORT_EPARGNE_MENSUEL_TOTAL` | Q5 | Seule valeur qui détermine le jeu de valeurs de `av-impact-40` (≥ 1 000 €/mois ou < 1 000 €/mois, voir Bloc 3). Versement mensuel total, financement compris ; ce n'est pas l'effort réel de la page 4 du PDF. |
| `PRECONISATIONS` | Q8 | Voir ci-dessous. |
| `BUDGET_CLOTURE` | Q9, Q5bis | La ligne « Capacité d'épargne mensuelle : … ; Capacité d'investissement initial : … » devient la 1re entrée de `budget[]`, telle quelle (une seule ligne) — ces deux montants sont désormais le plafond déclaré par le client à l'audit, pas le montant retenu (qui reste dans `PRECONISATIONS`) : affichés comme cadre de discussion, avant le détail chiffré des préconisations qui suit. Une ligne `Fiscalité : …`, si présente, devient la 2e entrée ; absente : aucune question. `montantInitial` de `av-resilience` et `av-resilience-covid` ne se déduit plus de cette ligne : voir la règle Q5bis (Bloc 3), qui prend désormais `épargne à investir` (KPIS_CONSTAT) comme source en voie normale. |
| `A_TERME` | Q10 | **Optionnel depuis le 20/12/2026** : le bloc « À terme » n'est plus présenté par défaut. Absent du fichier compagnon (cas normal) : ni `aTerme` ni état supplémentaire sur `cloture-reflexion` / `cloture-detail` (le dernier état est la dernière puce). Présent (client ponctuel) : 1 à 3 items → `aTerme.bullets` avec `"ligne": true`, un état de plus en fin de slide. |

**`PRECONISATIONS`** : ordre fixe PER, Assurance-vie, SCPI en direct, SCPI en financement (c'est l'ordre d'affichage) ; `non` → bloc sauté.
- `bullets: défaut` → bloc par défaut de la table de référence, dans le registre de `TUTOIEMENT`, avec les questions par défaut. Plus de question « garder le défaut ou modifier » : le défaut s'applique. Le fichier ne contient jamais de texte de bullet pour ces blocs : la table de référence ci-dessous est la seule source des textes.
- **SCPI en direct** : la ligne `3e bullet (variante A|B)` désigne la variante de la table (version dans le bon registre) ; elle ne porte aucun texte. Le choix est déjà fait en amont (B si les loyers sont réinvestis, A sinon, règle du générateur) : ne pas redemander laquelle.
- **Assurance-vie à plusieurs contrats** (sous-blocs `- <nom du contrat> : <rôle>`) : une entrée de `preconisations[]` par contrat, `nom` = « Assurance-vie <nom du contrat> » (court, Règle 2), un seul bullet = la phrase de rôle du fichier, questions par défaut de l'assurance-vie. Rendu validé par Victor le 18/12/2026 (nom + un seul bullet de rôle).
- **PER** : bloc par défaut de la table de référence (bullets et questions), sans question. Le fichier donne sous la ligne PER `TMI: <n> %` et `annee_versements_complementaires: <année>` : ils remplacent `<TMI>` et `<année>` dans les bullets. Une des deux absente : la demander à Victor (valeur absente).
- **`Déjà en place avant ce RDV`** : `néant` → rien. Sinon, une ligne `  - <enveloppe> : <montants>` par préconisation déjà en place (ex. `  - SCPI en direct : 12 000 € de versement initial ; 100 €/mois`) : `statut` « Déjà en place », `detail` = le texte après « : » tel quel, préconisation placée en tête de `preconisations[]` (cas particulier de Q8, `client-D.json`). Une ligne `  - versements mensuels : <montant> ; <date>` n'est pas une préconisation : ne pas l'afficher, la signaler à Victor.

**Questions résiduelles autorisées** (une à la fois) : valeur absente, illisible ou incohérente dans le fichier ; support absent de la table ; TMI ou année du PER absentes du fichier ; contrat d'assurance-vie multiple (rendu) ; impôt sur le revenu et/ou capacité de financement pertinents pour le client mais absents du fichier (Q2, composition des KPI de constat) ; `FORMAT` inconnu (s'arrêter et le dire). Rien d'autre. Les slides pédagogiques, `av-impact-40`, `scpi-financement` et `av-transmission` restent des copies de `_demo.json` (voir plus bas), comme dans la voie de secours.

**Fichier compagnon mis à jour après la création** (ex. brouillon puis final : `PASSE` et `VERSION` le disent) : ne jamais écraser `data/clients/<nom-client>.json`. Comparer le nouveau fichier compagnon au JSON existant, présenter les seules différences à Victor, puis les appliquer comme une modification ponctuelle après validation.

### Procédure d'entretien client (voie de secours, sans fichier compagnon)

**Voie de secours uniquement** : à utiliser quand aucun fichier compagnon n'existe pour le client. Avec un fichier compagnon, ne pas interviewer : Q1–Q10 y sont déjà répondues (voir "Procédure de création depuis le fichier compagnon"). Les blocs 3 à 6 et les tables de référence ci-dessous restent la référence des règles et des valeurs dans les deux voies.

Section de référence pour l'interview — Claude Code pose ces questions dans l'ordre, une à la fois. Tous les chapitres (Assurance vie, SCPI, PER) sont **toujours** présents dans le fichier créé — le masquage éventuel d'un chapitre pour un RDV donné se fait en live, à la présentation, via les boutons "Masquer" du poste présentateur (pas au moment de la création du fichier). Les slides purement pédagogiques (pourquoi l'AV, épargne dormante, univers d'investissement, fiscalité des rachats, mécanisme SCPI, atouts SCPI, cadence SCPI, pourquoi le PER, plafond PER, ainsi que les slides "titre" de chapitre) restent identiques à `_demo.json` — copies telles quelles, aucune question à leur sujet. Les deux slides "résilience face à une crise" (`av-resilience`, juste après "Composer avec plusieurs classes d'actifs" — même titre "La diversification, moteur de performance", prolonge la même idée — et `av-resilience-covid`) sont pédagogiques dans leur contenu (dates, pourcentages, noms des contrats — copiés tels quels, aucune question) mais leur champ `montantInitial` (base du graphique, 1000 € par défaut) est dérivé automatiquement d'un montant retenu (la source exacte dépend de la voie, pas la même dans les deux) — voir la règle automatique dans le Bloc 3.

**Bloc 1 — Identité**
- Q1. Nom du client (sert à nommer le fichier — ex. `dupont-jean`, sans accents/espaces).

**Bloc 2 — Synthèse patrimoniale (slide 2, `constat`)**
- Q2. Slide de synthèse patrimoniale, KPI du haut — demander, parmi les 5 concepts fixes de la table de référence ci-dessous, lesquels sont pertinents pour ce client et leurs montants (jamais d'autre concept, jamais une formulation libre comme avant). La table dit comment composer `kpis[]` (toujours 3 ou 4 blocs) à partir de ce qui est pertinent. Tout montant mensuel (`kpis[].valeur`) porte systématiquement le suffixe `/mois` (ex. "500 €/mois", jamais juste "500 €"). Pas de `note` (Règle 3).

**Table de référence — composition des KPI de synthèse patrimoniale (pour Q2)**

5 concepts fixes, jamais d'autre formulation libre : épargne de précaution, épargne disponible, capacité d'épargne mensuelle, impôt sur le revenu `<année>`, capacité de financement. Un concept non pertinent pour le client n'apparaît simplement pas. La capacité d'épargne mensuelle concerne la quasi-totalité des clients ; l'épargne disponible, beaucoup ; l'impôt et la capacité de financement, certains seulement.

- **Disponible + mensuelle + impôt + financement** (les 4 pertinents) → 4 KPI, dans cet ordre : `"Épargne disponible\n(hors épargne de précaution)"`, `"Capacité d'épargne mensuelle"`, `"Impôt sur le revenu <année>"`, `"Capacité de financement"`. La précaution n'est jamais affichée pour elle-même ici : elle est déjà déduite du montant disponible.
- **Disponible + mensuelle + un seul de {impôt, financement}** → les 3 mêmes KPI (sans celui des deux qui ne s'applique pas à ce client), même libellé `"Épargne disponible\n(hors épargne de précaution)"`.
- **Seuls disponible + mensuelle pertinents** (ni impôt ni financement) → 3 KPI quand même, mais recomposés pour garder du contraste, dans cet ordre : 1) `"Épargne de précaution"` (montant actuellement détenu) ; 2) `"Épargne disponible"` (montant total actuellement disponible — **cette fois sans déduire la précaution**, contrairement aux deux cas ci-dessus : l'écart avec le KPI précédent s'affiche alors automatiquement en dessous, voir `constat.js::computeKpiDiffs`, pour mettre en évidence ce qui est réellement disponible pour investir) ; 3) `"Capacité d'épargne mensuelle"`.
- **Libellé à deux lignes (décision du 20/12/2026)** : « Épargne disponible » en capitales sur la 1re ligne, « (hors épargne de précaution) » dessous en minuscules. `constat.js` (`kpiLabelHtml`) rend en minuscules toute ligne de libellé qui commence par « ( » ; le « \n » du JSON sépare les deux lignes.
- **Rendu à 4 KPI** : `constat.js` pose `constat__kpis--quad` (grille 4 colonnes, libellés sur 2 lignes, montants réduits) ; à 3 KPI la grille d'origine est inchangée. Les autres nombres restent en `--compact`.
- Toute autre combinaison (ex. seule la mensuelle est pertinente, ou disponible + impôt sans mensuelle) : cas non couvert pour l'instant — le signaler à Victor plutôt que d'improviser une composition. Table vivante, à compléter au fil de l'eau dès que Victor valide une règle pour un nouveau cas.

- Q3. Lignes d'épargne existantes — répéter pour chacune : nom du support, montant. (La disponibilité réelle n'est pas à préciser à chaque fois : elle est déterminée automatiquement via la table de référence ci-dessous. Si un support ne figure pas dans la table, je te demande sa disponibilité réelle et l'ajoute à la table pour les prochains clients.)
- Q4. Objectifs retenus (parmi : diversifier le patrimoine / optimiser la rentabilité / compléter les revenus / préparer la retraite / autre à préciser).

**Table de référence — disponibilité réelle des supports (pour Q3)**

Rappel Règle 1 : toujours la disponibilité réelle, jamais un repère fiscal.

| Support | Disponibilité |
|---|---|
| Livret A, LDDS, Livret Jeune, PEL, LEP, Livret Bleu (livrets bancaires) | Disponible |
| Assurance-vie | Disponible (positionnée après les livrets bancaires dans l'ordre d'affichage, mais bien "disponible" — un rachat total ou partiel est possible à tout moment) |
| Compte à terme | Bloqué à échéance |
| PEA | 5 ans (un retrait avant 5 ans est légalement possible mais entraîne la clôture du plan — contrairement à l'assurance-vie, où un rachat ne ferme jamais le contrat) |
| SCPI en direct | Recommandé ~8-10 ans sans blocage légal (durée pour amortir les frais d'entrée ~10 % et la friction du marché secondaire) |
| PER | Horizon retraite (légalement bloqué jusqu'à la retraite, hors cas de déblocage anticipé) |
| PEE (Plan Épargne Entreprise) | Bloqué 5 ans (sauf cas de déblocage anticipé) |
| PERCO / PER collectif | Horizon retraite (même traitement que le PER individuel) |
| Compte-titres ordinaire (CTO) | Disponible |
| Compte courant | Disponible |
| Résidence principale | Aucune mention (`"horizon": ""` — `constat.js` n'affiche alors que le pourcentage, sans « · »), placée en dernier. Voir `client-A.json` |

Table vivante : tout nouveau support rencontré et clarifié avec Victor doit être ajouté ici dans la même forme.

**Bloc 3 — Assurance vie**
- Q5 — pas de question posée : la simulation "Valoriser son épargne à l'abri de la fiscalité" (`av-impact-40`) s'applique automatiquement selon l'effort d'épargne mensuel retenu en Q2 (voie normale : `EFFORT_EPARGNE_MENSUEL_TOTAL` du fichier compagnon), sans redemander confirmation à chaque client :
  - Effort d'épargne mensuel **≥ 1 000 €/mois** → 500 €/mois, 5 % de rendement annuel, 40 ans — Versé : 240 000 € · Capital AV : 724 799 € · Capital bancaire net fiscalité : 507 302 € · Écart : 217 497 €.
  - Effort d'épargne mensuel **< 1 000 €/mois** → 100 €/mois, 5 % de rendement annuel, 40 ans — Versé : 48 000 € · Capital AV : 148 200 € · Capital bancaire net fiscalité : 103 200 € · Écart : 45 000 € (valeurs du gabarit `_demo.json`).
  Ces deux jeux de valeurs sont fixes, sortis du simulateur habituel (Règle 4, jamais recalculées par Claude Code) — seul Victor peut les faire évoluer en modifiant directement cette section.
- Q5bis — pas de question posée : `montantInitial` sur `av-resilience` ET `av-resilience-covid` (même valeur sur les deux) se déduit automatiquement d'un montant retenu, jamais du plafond déclaré. Voie de secours (entretien, pas de distinction plafond/retenu) : capacité d'investissement initial donnée à Q9 (Bloc 6 — l'ordre des questions n'a pas d'importance, le fichier n'est écrit qu'une fois toutes les réponses recueillies). Voie normale (fichier compagnon) : `épargne à investir` de `KPIS_CONSTAT`, pas la capacité d'investissement initial de `BUDGET_CLOTURE` (devenue un plafond déclaré depuis la mise à jour du générateur du 2026-12-20, non représentatif de ce qui sera réellement investi). Dans les deux cas : montant minimum 1 000 € ; au-delà, arrondi au multiple de 5 000 € inférieur (ex. 6 000 € → 5 000 € ; 20 000 € → 20 000 € ; 22 000 € → 20 000 € ; 26 000 € → 25 000 €). Pas une simulation financière (Règle 4) : simple base d'affichage pour le graphique, les pourcentages de crise restant ceux du gabarit.

La slide de transmission (`av-transmission`) n'est jamais modifiée — reprise telle quelle depuis `_demo.json`, aucune question.

**Bloc 4 — SCPI**
- Pas de question posée : la simulation de financement SCPI (`scpi-financement`) est désormais un gabarit fixe, identique pour tous les clients (comme les slides pédagogiques) — copié tel quel depuis `_demo.json`, jamais ajusté par client. Hypothèse "Sans financement" sans réinvestissement des loyers (ils sont perçus directement, pas de financement à compenser) — plus de variante à trancher au cas par cas (ancienne Q6bis, supprimée).
  - Montant emprunté 100 000 € sur 25 ans (`dureeAnnees`), taux d'intérêt annuel 6 % (`tauxFinancement`), taux d'assurance emprunteur annuel 0,15 %/an (`assuranceEmprunteur`), taux de distribution annuel 5,5 % (`tauxDistribution`), revalorisation des parts 0,5 %/an (`revalorisationParts`).
  - Financement mensuel 657 €/mois (`financementMensuel`), revenu locatif mensuel 461 €/mois (`revenuMensuel`) → effort d'épargne réel 196 €/mois.
  - Montant emprunté 100 000 € (`montantEmprunte`, prix d'achat des parts) — affiché au-dessus de la colonne pendant toute la slide (états 1 et suivants) ; distinct de `capitalCible`, qui n'apparaît que dans le diagramme de levier (voir ligne suivante).
  - Colonne "Avec financement" (diagramme de levier uniquement) : capital cible 113 280 € (`capitalCible`, revalorisation des parts déjà intégrée par le simulateur).
  - Colonne "Sans financement" (deux montants empilés, jamais un seul) : effort d'épargne réel cumulé 50 232 € (`effortReelCumule`, base — peut différer d'un simple effort × durée, l'effort réel diminuant chaque année grâce à la revalorisation des parts côté financement) + loyers perçus et revalorisation des parts 35 243 € (`loyersEtRevalorisation`, par-dessus) = 85 475 € au total. Effet de levier = 113 280 − 85 475 = 27 805 € (+33 %).

**Bloc 5 — PER**
Aucune question pour l'instant — les questions propres au PER (dont `per-transmission`) seront fournies plus tard par Victor. Jusque-là, ce chapitre est repris tel quel depuis `_demo.json`.

**Bloc 6 — Clôture (avant-dernière et dernière slide)**
- Q7. Tutoiement ou vouvoiement sur la slide de préconisations ? S'applique à tout le texte des slides `cloture-reflexion` / `cloture-detail` comportant un pronom de 2e personne : bullets d'argumentaire (voir table ci-dessous), sous-titres de budget (Q9) et message "à terme" (Q10) — y compris si mes réponses à ces questions sont formulées dans l'autre registre par habitude, reformule sans me redemander. Vouvoiement par défaut (registre professionnel) si je ne précise rien.
- Q8. Préconisations retenues à ce stade — **une question par bloc**, dans cet ordre fixe : PER, Assurance vie, SCPI en direct, SCPI en financement. C'est aussi l'ordre d'affichage sur la slide (les blocs absents sont simplement sautés, pas d'ordre à redemander). Pour chaque bloc :
  1. « Est-ce qu'il y a le bloc <nom> ? » — si non, bloc suivant, rien à écrire.
  2. Si oui : « On garde le défaut ou il y a des modifications ? » — rappeler le bloc par défaut (nom, bullets, questions, voir table ci-dessous) à ce moment-là. Si modifications, les recueillir immédiatement (nom court reste, Règle 2 ; bullets remplacées/ajoutées ; questions adaptées).
  - Cas particulier SCPI en direct : le 3e bullet n'a pas un seul défaut — c'est toujours l'une des deux variantes de la table (jamais les deux, jamais une autre formulation par défaut). Avec fichier compagnon : la variante est donnée par le fichier (choix fait en amont : B si les loyers sont réinvestis, A sinon), ne pas la redemander. Voie de secours : demander laquelle des deux s'applique à ce client, systématiquement (pas de règle automatique pour choisir).
  - PER : bloc par défaut de la table de référence (TMI et année demandées à Victor en voie de secours, puisqu'il n'y a pas de fichier compagnon).
  - Pas de montants à ce stade : ils sont ajustés dans un second temps, après le RDV (branche R3).
  - Cas particulier — préconisation déjà mise en place avant ce RDV (pas une question ouverte, un fait acquis) : prend `"statut": { "label": "Déjà en place", "detail": "<montant>" }` à la place de `questions`/`montant` — rendu sur une seule ligne ("✓ Déjà en place, <montant>"), en or, comme le nom de la préconisation (lui aussi passe en or) : le doré signale d'un coup d'œil ce qui a déjà été fait. Voir `client-D.json`. **Toujours placée en premier** dans `preconisations[]` (avant les blocs à questions ouvertes), sur `cloture-reflexion` comme sur `cloture-detail` — peu importe l'ordre PER/AV/SCPI direct/SCPI financement sinon appliqué.
- Q9. Sous-titres de budget (`cloture-reflexion` / `cloture-detail`) : faut-il afficher la capacité d'épargne mensuelle et/ou la capacité d'investissement initial ? Si oui, les montants et la formulation exacte.
  - **Règle de mise en forme (systématique)** : capacité d'épargne mensuelle ET capacité d'investissement initial vont toujours sur **la même ligne** de `budget[]`, séparées par « ; » (ex. `"Capacité d'épargne mensuelle : 300 €/mois ; Capacité d'investissement initial : 15 000 €."`). Si le client a une information de fiscalité à afficher (ex. « Impôt sur les revenus de 2026 : +7500 € »), demander s'il y en a une, et la mettre **en dessous**, comme 2e entrée de `budget[]`. Identique sur `cloture-reflexion` et `cloture-detail`. Voir `client-A.json`.
- Q10. **Supprimée par défaut (20/12/2026)** : pas de bloc « À terme », pas de question. Quand Victor en demande un pour un client ponctuel : une ou plusieurs pistes courtes (1 à 3 items) en `aTerme.bullets` avec `"ligne": true` (jamais `aTerme.texte` pour une liste), et un état de plus dans `states` des deux slides de clôture. Voir `.cloture__aterme--ligne` dans `css/chapitre.css`.

**Table de référence — blocs par défaut des préconisations (pour Q8, et bullets en tutoiement pour Q7)**

Blocs repris par défaut depuis `_demo.json` (vouvoiement) ; si Q7 = tutoiement, utiliser directement la version ci-dessous plutôt que de reformuler à chaque fois (garde un phrasé validé et cohérent d'un client à l'autre) :

| Préconisation | Bullet (vouvoiement, défaut) | Bullet (tutoiement) |
|---|---|---|
| PER | Impacter votre fiscalité : TMI <TMI> % = <TMI> % de rentabilité fiscale instantanée | Impacter ta fiscalité : TMI <TMI> % = <TMI> % de rentabilité fiscale instantanée |
| PER | Abonder ce PER en versements programmés + option versements complémentaires fin <année> | Abonder ce PER en versements programmés + option versements complémentaires fin <année> |
| Assurance-vie | Rentabiliser votre épargne, tout en la gardant disponible | Rentabiliser ton épargne, tout en la gardant disponible |
| Assurance-vie | Vous placer à l'abri de la fiscalité, et hors masse successorale | Te placer à l'abri de la fiscalité, et hors masse successorale |
| Assurance-vie | Diversifier les moteurs de performance de votre patrimoine | Diversifier les moteurs de performance de ton patrimoine |
| SCPI en direct | Créer un complément de revenus passifs grâce aux loyers perçus chaque mois | Créer un complément de revenus passifs grâce aux loyers perçus chaque mois |
| SCPI en direct | Allocation de SCPI diversifiée géographiquement et sectoriellement pour constituer votre patrimoine immobilier | Allocation de SCPI diversifiée géographiquement et sectoriellement pour constituer ton patrimoine immobilier |
| SCPI en direct — variante A | Vos revenus SCPI complètent l'effort d'épargne, en tenant compte de votre fiscalité | Tes revenus SCPI complètent l'effort d'épargne, en tenant compte de ta fiscalité |
| SCPI en direct — variante B | Rentabiliser votre effort d'épargne, en tenant compte de votre fiscalité | Rentabiliser ton effort d'épargne, en tenant compte de ta fiscalité |
| SCPI en financement | Une partie de votre effort d'épargne dope votre patrimoine grâce au levier du financement | Une partie de ton effort d'épargne dope ton patrimoine grâce au levier du financement |
| SCPI en financement | Vos revenus SCPI compensent l'effort d'épargne du financement, et améliorent votre profil bancaire | Tes revenus SCPI compensent l'effort d'épargne du financement, et améliorent ton profil bancaire |

Assurance-vie : 3 bullets par défaut (les 2 premières + celle sur la diversification). SCPI en direct : 3 bullets — les 2 premières (revenus passifs, puis allocation diversifiée géographiquement et sectoriellement) sont fixes, la 3e est **soit** la variante A **soit** la variante B — jamais les deux, jamais une quatrième formulation par défaut — donnée par le fichier compagnon (voie normale) ou demandée au cas par cas (Q8, voie de secours). SCPI en financement : 2 bullets fixes, pas de variante.

Densité de la clôture : à partir de 4 préconisations ou 10 puces (sans « À terme », ≈ 43 px de trop mesurés pour 4 blocs de 2-3 puces), `cloture-reflexion` / `cloture-detail` reçoivent la classe `cloture--dense` (espacements resserrés, jamais la taille de police ; voir `isClotureDense` dans `js/slides/_chapitre.js`), pour que « À terme » reste dans le cadre.

Questions par défaut (`cloture-reflexion`, `preconisations[].questions`) : Assurance-vie, SCPI en direct et PER → "Quid du versement programmé ?" / "Quid du versement initial ?" ; SCPI en financement → "Quid de la participation mensuelle ?".

Table vivante : toute nouvelle préconisation ou variante doit être ajoutée ici au fur et à mesure.

Règles impératives appliquées automatiquement (détail plus bas) : ordre des lignes d'épargne par disponibilité réelle (Règle 1), noms de préconisation courts (Règle 2), pas de sous-texte sous les KPI (Règle 3), pas de calcul financier improvisé (Règle 4).

## Finalisation post-RDV (montants de clôture — branche R3)

Une fois le RDV terminé et les montants définitifs connus, la branche R3 de `Prépa R2-3.command` (même script que la création, choix "R3" après le nom du client) reprend `cloture-reflexion` (l'avant-dernière slide, questions ouvertes utilisées en live pour la discussion) pour finaliser `cloture-detail` (la dernière slide, la version chiffrée envoyée/archivée) : chaque question `questions[]` devient un montant réel dans `montant`.

Déroulé, une fois le prompt collé dans Claude Code (Cmd+V) : pour chaque préconisation de `cloture-reflexion`, Claude Code pose une à une les questions de `questions[]`, telles qu'écrites ; tu réponds avec le montant correspondant. Une fois toutes les questions d'une préconisation répondues, il propose la formulation du champ `montant` de `cloture-detail` et tu valides ou corriges avant écriture :
- **Une seule réponse** (une seule question dans `questions[]`, ou une seule renseignée) → chaîne simple reprise telle quelle, ex. `"montant": "500 €/mois"`.
- **Deux réponses — versement initial + versement programmé** → **jamais** de chaîne combinée ni de retour à la ligne dans une chaîne : toujours l'objet dédié `"montant": { "initial": "3 000 €", "programme": "500 €" }` (montants seuls, sans "/mois" ni "en versement initial" — le gabarit `cloture-detail.js` ajoute lui-même les libellés "Versement initial : …" et "Versement programmé : …/mois", dans le même style que les questions de `cloture-reflexion`). **Ordre d'affichage impératif : versement initial en 1re ligne (à côté du nom), versement programmé en 2e ligne (sur la 1ère puce) — jamais l'inverse**. Voir `client-F.json`.

Titre, budget et `aTerme` sont recopiés tels quels de `cloture-reflexion` vers `cloture-detail` (filet de sécurité — ils sont normalement déjà identiques, fixés une fois pour toutes à la création du client). Seul `data/clients/<nom-client>.json` est modifié ; les `questions[]` de `cloture-reflexion` restent inchangées.

**Dernière étape, systématique** : une fois tous les montants recueillis, demander « Y a-t-il des préconisations déjà réalisées avant ce RDV, à signaler comme telles ? ». Si oui, pour chaque préconisation concernée, remplacer — **sur `cloture-reflexion` ET `cloture-detail`** (les deux gardent le même `statut`, comme les autres champs recopiés) — `questions`/`montant` par `"statut": { "label": "Déjà en place", "detail": "<montant réel>" }` (le `nom` de la préconisation passe alors en doré, avec une coche "✓ Déjà en place, <montant réel>" sur une seule ligne — voir Q8 de la Procédure d'entretien client, et `client-D.json`) et **la déplacer en tête de `preconisations[]`** (sur les deux slides). Ne rien ajouter si la réponse est non.

Une fois le fichier écrit (R2 comme R3), Claude Code lance lui-même `./"Template slides.command" <nom-client>` pour ouvrir automatiquement la présentation — pas besoin de le relancer à la main pour vérifier.

("Finaliser les montants.command" / "Prépa R3.command" — ancien script séparé, désormais fusionné dans `Prépa R2-3.command` — n'est plus utilisé, laissé en place comme redirection le temps de supprimer son alias Bureau.)

La branche R3 lance Claude Code avec `--model sonnet --effort low` (tâche mécanique — poser quelques questions, recopier des champs texte — mais Haiku s'est montré trop imprécis sur ces formulations ; Sonnet en effort réduit reste largement moins coûteux que le modèle par défaut). La branche R2 garde le modèle par défaut : elle traite du contenu financier et doit appliquer les règles impératives, la qualité prime.

## Règles impératives (contenu)

**1. `supports[].horizon` (slide 2) = disponibilité réelle, jamais un repère fiscal.**
Piège classique : l'assurance-vie n'est *jamais* "bloquée 8 ans" — un rachat total ou partiel est possible à tout moment, sans autorisation ni délai légal. Les 8 ans sont un seuil **fiscal** (abattement + PFU réduit sur les plus-values de rachat), pas une contrainte de disponibilité. Classer l'assurance-vie en `"disponible"` (positionnée après les livrets bancaires dans l'ordre d'affichage, cf. usage courant, mais bien "disponible").
- Disponible : livrets, assurance-vie.
- Bloqué à échéance : compte à terme.
- Cas particulier (traité comme une durée, mais pour une raison structurelle et non fiscale) : PEA — un retrait avant 5 ans est possible mais ferme le plan.
- Recommandé sans blocage légal : SCPI en direct (~8-10 ans pour amortir les frais d'entrée ~10 % et la friction du marché secondaire).
- Légalement bloqué : PER (jusqu'à la retraite, hors cas de déblocage anticipé).

`constat.js` ne trie jamais `supports[]` — l'ordre affiché est strictement celui du JSON, donc c'est à la saisie que la règle s'applique. Voir la table de référence complète dans la Procédure d'entretien client ci-dessus.

**2. Noms de préconisation courts en clôture (`cloture-reflexion.js` / `cloture-detail.js`).**
`preconisations[].nom` reste court ("Assurance-vie", "SCPI en direct"). Le détail versement initial/programmé va dans `preconisations[].questions[]` (variante `cloture-reflexion`, questions ouvertes) ou dans les `bullets[]` (variante `cloture-detail`, chiffrée) — jamais concaténé au `nom`.

**3. Pas de sous-texte sous les KPI de la slide 2.**
Le gabarit `constat.js` ne rend plus `kpi.note` (retiré du rendu) : les 3 blocs du haut (`kpis[]`) n'affichent que `label` + `valeur`. Ne pas ajouter de champ `note` en le remplissant — il ne s'affichera pas.

**4bis. `supports[].nom` (slide 2) — quand il y a beaucoup de lignes d'épargne, ne garder que le type de support, jamais l'établissement.**
Si le nombre de lignes fait déborder le nom complet (ex. "Livret A - BPDA", "PEA - Boursobank"), retirer la partie après le type ("Livret A", "PEA"). Ne s'applique que sous contrainte de place — avec peu de lignes, le nom complet (établissement inclus) reste préférable s'il apporte de l'info utile au client.

**4. Ne jamais calculer une simulation financière (`av-impact-40`, `scpi-financement`).**
Les valeurs affichées (capital, écart, revenu, taux, durée...) proviennent toujours des simulateurs existants de Victor (`Simulateur AV:SCPI.webloc`, `Simulateur PER.webloc`, `Simulation_SCPI_AV_PER.xlsx`, dans `METIER`) — jamais recalculées, estimées ou approchées par Claude Code. C'est un garde-fou de responsabilité professionnelle, pas seulement une question de style : une simulation fiscale/financière erronée engage Victor face au client. La question à poser est toujours "quelles données afficher", jamais "quels paramètres calculer".

## Lancement local

- **"Template slides.command"** (dans `PRO/METIER/Prez-R2`) : sans argument → `_demo` ; avec un nom de client en argument → ce client. Détecte un port libre à partir de 8734, ouvre `presenter.html` dans le navigateur par défaut, se ferme automatiquement après ~1s (serveur détaché, continue de tourner en arrière-plan — sans conséquence, `localhost` uniquement).
- **"Slides R2-3 clients.command"** : version interactive — liste les clients disponibles dans `data/clients/`, demande le nom, délègue au script ci-dessus. Pratique en raccourci Bureau (créer un **alias Finder**, jamais une copie — sinon le script ne retrouve pas le projet).
- Poste présentateur : navigation slide à slide, notes, bouton "Ouvrir l'écran auditoire" (fenêtre miroir sans chrome, synchronisée via `BroadcastChannel`), et un bouton "Masquer" par slide pour ne pas présenter un chapitre sans le retirer du fichier.

## Site public (GitHub Pages)

`https://victorkieny.github.io/Prez-R2/presenter.html` — accessible depuis le téléphone sans serveur local. N'affiche jamais un client réel : `data/deck.json` n'est jamais poussé (`.gitignore`), donc `loadDeck()` retombe systématiquement sur `data/clients/_demo.json`. Un 404 dans la console à chaque chargement est normal (c'est la tentative sur `data/deck.json` qui échoue avant le fallback).

`.nojekyll` doit rester à la racine — sans lui, GitHub Pages (Jekyll) exclut silencieusement tout fichier commençant par `_`, dont `_demo.json`.

## Garde-fous de confidentialité (dépôt public)

```
data/clients/*.json       # tout fichier client réel est ignoré...
!data/clients/_demo.json  # ...sauf le gabarit de référence
data/deck.json             # jamais la source, copié au lancement
data/entrees/               # fichier compagnon (strategie-*.txt) et PDF du support d'un client réel : jamais versionnés
PDF/                        # exports (voir scripts/export_pdf.py) : contiennent des préconisations réelles
.venv/                      # environnement Python local (screenshot.py, export_pdf.py)
```

**Avant tout dépôt dans `data/entrees/`**, vérifier que la ligne figure bien dans `.gitignore` (`git check-ignore -v data/entrees/test.txt` doit répondre) ; sinon l'ajouter d'abord : le dépôt est public et ces fichiers contiennent des données client réelles.

Un `git add -A` ne peut donc pas exposer un client réel par erreur — c'est structurel, pas une discipline à maintenir manuellement. En contrepartie : **on ne peut pas "archiver via git"** un fichier client (il sera toujours ignoré). L'archivage réel se fait sur disque (copies datées, iCloud/Time Machine).
