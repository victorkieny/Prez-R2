"""Parité entre le formulaire des confrères (js/collab/build-deck.js) et le générateur de Victor (deck.py du dépôt support-strategie).

Pour chaque modèle fictif du générateur (spec/client_*exemple.json) qui entre dans le périmètre du formulaire, on construit le deck des deux côtés
à partir des mêmes données et on compare slide par slide : constat, clôture (réflexion et chiffrée), slides pédagogiques au tutoiement.
Écarts VOLONTAIRES, vérifiés à part : jeu av-impact-40 unique (100 €/mois), montantInitial de résilience fixe (1 000 €), SCPI variante A.
Hors périmètre du formulaire (modèles ignorés, listés) : contrats d'assurance-vie multiples, assurance-vie existante, « déjà en place », loyers réinvestis.

Usage : SUPPORT_STRATEGIE=/chemin/vers/support-strategie python3 tests/parite_generateur.py
Dépend du dépôt privé du générateur : à lancer par Victor ou par Claude, jamais en intégration publique."""
import copy, glob, json, os, subprocess, sys, tempfile

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GEN = os.environ.get("SUPPORT_STRATEGIE", "/home/claude/support-strategie")
GABARIT = os.path.join(RACINE, "data", "clients", "_demo.json")
os.environ["PREZ_R2_GABARIT"] = GABARIT
sys.path.insert(0, GEN)
import deck, model, compagnon          # noqa: E402

SUPPORTS = {  # id du formulaire par libellé exact (js/collab/rules.js)
    "Compte courant": "compte-courant", "Livret A": "livret-a", "LDDS": "ldds", "LEP": "lep", "Livret Jeune": "livret-jeune", "Livret Bleu": "livret-bleu",
    "PEL": "pel", "Assurance-vie": "assurance-vie", "Compte-titres (CTO)": "cto", "Compte à terme": "compte-a-terme", "PEE": "pee", "PEA": "pea",
    "SCPI": "scpi", "PER": "per", "PERCO / PER collectif": "perco", "Résidence principale": "residence-principale",
}
ko, ignores, compares = [], [], 0


def saisies_depuis(c, d):
    """Saisies du formulaire équivalentes au JSON du générateur ; None (avec motif) si le modèle sort du périmètre."""
    if c["av"].get("contrats"): return None, "contrats d'assurance-vie multiples"
    if c["situation"].get("av_existante"): return None, "assurance-vie existante"
    if compagnon.cles_deja_en_place(c): return None, "« déjà en place »"
    if c["scpi"].get("reinvestir_loyers") not in (None, False): return None, "loyers réinvestis (variante B)"
    if c.get("a_terme"): return None, "bloc « À terme »"
    lev = c.get("leviers") or {}
    prec = c["situation"]["precaution"]
    prec = prec["montant"] if isinstance(prec, dict) else prec
    per, av, scpi = c["per"], c["av"], c["scpi"]
    s = {
        "schema": 1, "client": c["client"]["nom"], "registre": "tu",
        "kpis": {"precaution": prec, "investir": c["situation"]["investir"], "mensuelle": c["declare"]["mensuel"], "impot": None, "financement": None},
        "supports": [], "objectifs": list(c["objectifs"]),
        "precos": {"per": per["initial"] + per["mensuel"] > 0, "av": av["initial"] + av["mensuel"] > 0, "scpi": scpi["initial"] + scpi["mensuel"] > 0, "fin": bool(c["financement"]["retenu"])},
        "per": {"tmi": round(lev["tmi"] * 100) if "tmi" in lev else None, "annee": int(c["rdv"]["date"][:4]) + 1},
        "budget": {"initial": c["declare"]["initial"], "fiscalite": c.get("budget_fiscalite") or ""}, "montants": None,
    }
    if s["precos"]["per"] and "impot_annee" in lev:
        s["kpis"]["impot"] = {"montant": lev["impot_annee"], "annee": int(lev["annee_impot"]) - 1}
    if s["precos"]["fin"]:
        s["kpis"]["financement"] = lev["capacite_mensualite"]
    for p in c["situation"].get("composition", []):
        if p["libelle"] not in SUPPORTS: return None, f"support « {p['libelle']} » hors liste du formulaire"
        s["supports"].append({"type": SUPPORTS[p["libelle"]], "precision": "", "nom": "", "horizon": "", "montant": p["montant"]})
    m = {}
    if s["precos"]["per"]: m["per"] = {"initial": per["initial"], "mensuel": per["mensuel"]}
    if s["precos"]["av"]: m["av"] = {"initial": av["initial"], "mensuel": av["mensuel"]}
    if s["precos"]["scpi"]: m["scpi"] = {"initial": scpi["initial"], "mensuel": scpi["mensuel"]}
    if s["precos"]["fin"]: m["fin"] = {"mensuel": round(d["fin"]["effort"])}
    s["montants"] = m
    return s, None


def construit_js(s, tmp):
    f_in, f_out = os.path.join(tmp, "s.json"), os.path.join(tmp, "o.json")
    json.dump(s, open(f_in, "w", encoding="utf-8"), ensure_ascii=False)
    subprocess.run(["node", os.path.join(RACINE, "tests", "_construire_cli.mjs"), f_in, GABARIT, f_out], check=True)
    return json.load(open(f_out, encoding="utf-8"))


def verifie(nom, cond, detail=""):
    global compares
    compares += 1
    if not cond: ko.append(f"{nom} : {detail}"[:600])


gabarit = json.load(open(GABARIT, encoding="utf-8"))
with tempfile.TemporaryDirectory() as tmp:
    for f in sorted(glob.glob(os.path.join(GEN, "spec", "client_*exemple.json"))):
        c = json.load(open(f, encoding="utf-8"))
        nom = os.path.basename(f)
        # Le formulaire classe les supports par liquidité décroissante (échelle du skill : compte courant d'abord) ; le générateur garde l'ordre du JSON.
        # Les modèles fictifs peuvent être dans un autre ordre : on aligne la référence sur l'échelle avant de comparer.
        c = copy.deepcopy(c)
        rang = {nom: i for i, nom in enumerate(SUPPORTS)}
        c["situation"]["composition"] = sorted(c["situation"].get("composition", []), key=lambda p: rang.get(p["libelle"], 50))
        d = model.prepare(c, version="20/12/2026")
        s, motif = saisies_depuis(c, d)
        if s is None:
            ignores.append(f"{nom} : {motif}"); continue
        ref = deck.construire(c, d, "2026-12-20")
        js = construit_js(s, tmp)
        if "erreurs" in js:
            ko.append(f"{nom} : saisies refusées par le formulaire : {js['erreurs']}"); continue
        R = {x["id"]: x for x in ref["slides"]}
        J = {x["id"]: x for x in js["slides"]}
        verifie(f"{nom} : mêmes slides", list(R) == list(J), f"{list(R)} / {list(J)}")
        verifie(f"{nom} : client", ref["meta"]["client"] == js["meta"]["client"])
        for i in R:
            if i == "constat-demo":
                verifie(f"{nom} : constat", R[i] == J[i], f"\n gén {json.dumps(R[i], ensure_ascii=False)[:500]}\n js  {json.dumps(J[i], ensure_ascii=False)[:500]}")
            elif i in ("cloture-reflexion", "cloture-detail"):
                a, b = copy.deepcopy(R[i]), copy.deepcopy(J[i])
                verifie(f"{nom} : {i}", a == b, f"\n gén {json.dumps(a, ensure_ascii=False)[:700]}\n js  {json.dumps(b, ensure_ascii=False)[:700]}")
            elif i in ("av-resilience", "av-resilience-covid"):
                verifie(f"{nom} : {i} montantInitial fixe", J[i]["montantInitial"] == 1000)
                a = {k: v for k, v in R[i].items() if k != "montantInitial"}; b = {k: v for k, v in J[i].items() if k != "montantInitial"}
                verifie(f"{nom} : {i} reste du gabarit", a == b)
            elif i == "av-impact-40":
                verifie(f"{nom} : impact jeu unique 100 €/mois", J[i]["verse"] == 48000 and J[i]["ecart"] == 45000)
                a = {k: v for k, v in R[i].items() if k not in ("hypothese", "verse", "assuranceVie", "bancaire", "ecart")}
                b = {k: v for k, v in J[i].items() if k not in ("hypothese", "verse", "assuranceVie", "bancaire", "ecart")}
                verifie(f"{nom} : impact reste du gabarit", a == b)
            else:
                verifie(f"{nom} : {i}", R[i] == J[i], "slide pédagogique différente")

print(f"modèles comparés : {len(glob.glob(os.path.join(GEN, 'spec', 'client_*exemple.json'))) - len(ignores)} ; hors périmètre : {len(ignores)} ; contrôles : {compares}")
for x in ignores: print("  ignoré —", x)
if ko:
    print(f"KO {len(ko)}")
    for x in ko[:12]: print(" -", x)
    sys.exit(1)
print(f"OK {compares}/{compares}")
