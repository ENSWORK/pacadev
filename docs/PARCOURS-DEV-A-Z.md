# 🧭 Parcours unique de développement A → Z

**Méthode :** EEM v1.3 — source de référence `/mnt/enswork/pilotage/30-PROCEDURES/30-METIER/EEM/EEM/EEM_v1.3.md`.
**Règle d'or :** chaque information est écrite une seule fois, à un seul endroit. Les skills aident à faire une étape ; ils n'écrivent jamais leur propre document.

> `pacadev work review` **ne vérifie rien lui-même** (cf. `core/cli/cli/commands/work.py`) : il affiche 4 cases (diff, print/debug, version du manifest, secrets) puis enregistre le `--passed` ou `--failed` que l'agent déclare.
> Donc `odoo-code-review` ne doublonne pas `work review` : il devient **le contenu** de la self-review, et `work review` reste **l'enregistrement** dans la FSM. La CI fait les contrôles automatiques. Trois rôles distincts, plus de doublon.

---

## 🛤️ Le parcours

| # | Étape EEM v1.3 | Ce qu'on produit (une seule fois, où) | Commande / outil officiel | Skill à utiliser (aide) |
|---|---|---|---|---|
| 0 | 📥 **Entrée** | 1 issue GitHub (template « Nouvelle Capacité EEM », ou « Bug » pour un bug reçu) + 1 carte au GitHub Project, colonne Backlog | GitHub | — |
| 1 | 👁️ **Observer** | `docs/functions/<service>/F<NNN>-…/01_OBSERVATION.md` + gate cochée avec Preuve | — | `odoo-idea-gates`, **gates 2, 6, 7 seulement** (solution existante, forme Odoo, coût). Son verdict est collé dans `01_OBSERVATION.md`. « kill » = on s'arrête |
| 2 | 🧠 **Décider** | ADR dans `docs/adr/` (format EEM, section Hypothèses) + `02_DECISIONS.md` | — | `odoo-grill-me` pour éprouver le plan **avant** d'écrire l'ADR ; il n'écrit rien |
| 3 | 📐 **Modéliser** | `03_MODELE.md` (flux, acteurs, contrat de données, anti-contournement) | — | `odoo-code-tracer` (impact sur le code existant), `zoom-out` (vue d'ensemble), `odoo-17.0` / `odoo-19.0` (référence) |
| 4 | ✅ **Valider** | `04_VALIDATION.md` : scénarios Happy Path, contournement, erreur, non-trivialité | — | — (les scénarios deviennent des tests à l'étape 5) |
| 5a | 💻 **Construire — démarrage** | Lot de construction dans `05_CONSTRUCTION.md` ; branche `dev/<client>/<issue>-<slug>` | `pacadev work start --client <c> --issue <N>` | — |
| 5b | 💻 **Construire — chaque tâche du lot** | 1 test qui échoue → le code → 1 commit par tâche (`Refs: #N`) | `pacadev work commit …` | `test-driven-development` + `odoo-test-writer` (test d'abord), `odoo` + référence de version (code), selon le cas `odoo-report-design`, `odoo-owl`, `odoo-web-security`, `odoo-migration` |
| 5c | 🔍 **Construire — self-review** | Rapport de revue collé dans la PR | `pacadev work review` → revue → `--passed` / `--failed` | `odoo-code-review` = le contenu de la revue |
| 5d | 🔁 **Construire — PR + CI** | PR vers `main`, 4 checks verts (lint, test, security, ai-risk), merge | GitHub (PR obligatoire, pas de merge direct) | `receiving-code-review` (traiter les retours), `systematic-debugging` (CI rouge ou bug) |
| 5e | 🚀 **Déploiement** | Sauvegarde + jeton d'approbation | `pacadev backup create` → `pacadev deploy …` | — |
| 6 | 📚 **Capitaliser** | Contrôle de réalité + `06_REX.md` + `07_IDEES.md` ; leçon dans Hindsight ; issue fermée ; carte en Done | `pacadev work done --client <c> --issue <N>` | — |

🐞 **Bug reçu** (Principe 11) : même chemin, en version courte : issue « Bug » → `systematic-debugging` (cause racine) → 5a à 5e → REX court.

---

## 🚫 Skills retirés du parcours (pour ne plus doublonner)

| Skill | Pourquoi |
|---|---|
| `grill-with-docs` | Écrit son propre `CONTEXT.md` et ses ADR dans un autre format → concurrence `docs/GLOSSAIRE.md` et les ADR EEM |
| `grill-me` | Doublon générique d'`odoo-grill-me` |
| `improve-codebase-architecture` | S'appuie sur `CONTEXT.md` et pousse à refactorer hors lot (contraire au Principe 15) ; à n'utiliser que dans une capacité EEM dédiée au refactoring |
| `odoo-idea-gates`, gates 1, 3, 4, 5, 8 | Gates « marché / acheteurs » : utiles pour un produit PACADAI à vendre, pas pour un dev client |

📏 **Priorité des règles Odoo** : `core/memory/rules/odoo_v17_v19_strict.md` (règles maison) prime ; les skills `odoo-17.0` / `odoo-19.0` servent de référence.
