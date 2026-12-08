---
name: "Nouvelle Capacité EEM"
about: "Créer une nouvelle capacité PACADAI selon la méthode EEM"
title: "[EEM] "
labels: ["eem", "service:à-classifier"]
assignees: ["a-bahou"]
---

# 🎯 Titre de la capacité
<!-- Ex: Empêcher une vente non rentable -->

## 🏷️ Classification
- **Service propriétaire :** [Commercial | Finance | Supply Chain | Prospection | Direction]
- **Agent PACADAI concerné :** [ex: Agent Commercial "Le Closer"]
- **Composants transverses mobilisés :** [ex: Rule Engine, Notification Center]

---

## 👁️ ÉTAPE 1 : OBSERVER

### Problème métier
<!-- Décrire le problème en termes métier, sans parler technique -->

### Capacités attendues
<!-- Lister les capacités (pas les solutions) -->

### Périmètre
| ✅ IN | ❌ OUT |
|-------|--------|
| | |

### 🚦 Gate de validation
- [ ] Le problème est clair et quantifiable
- [ ] Le périmètre IN / OUT est défini
- [ ] **FILTRE AI-First :** ✅ OUI / ❌ NON
- [ ] Service propriétaire identifié
- [ ] **Preuve :** <source>
- [ ] **Statut : ✅ VALIDÉ pour passer à DÉCIDER**

---

## 🧠 ÉTAPE 2 : DÉCIDER

### ADR à rédiger
<!-- Lister les décisions techniques à prendre -->

### Vérification "Réalité Odoo"
- [ ] Modules OCA existants vérifiés
- [ ] Bonnes pratiques communautaires consultées
- [ ] Limitations techniques Odoo identifiées

### Hypothèses & niveau de confiance
| Affirmation | Statut (✅/⚠️/🧪) | Source |
|---|---|---|
| | | |

### 🚦 Gate de validation
- [ ] Chaque décision a un ADR
- [ ] Chaque ADR a sa section « Hypothèses & niveau de confiance »
- [ ] **Aucun 🧪 ne subsiste** (chacun est devenu un scénario de test étape 4)
- [ ] L'ADR intègre les contraintes réelles d'Odoo
- [ ] ADR UX validé (paramétrage dans Settings Odoo)
- [ ] **Preuve :** <liens ADR + sources>
- [ ] **Statut : ✅ VALIDÉ pour passer à MODÉLISER**

---

## 📐 ÉTAPE 3 : MODÉLISER

### Diagramme de séquence
<!-- Insérer le diagramme Mermaid -->

### Acteurs et rôles
<!-- Lister les acteurs et leurs responsabilités -->

### Contrat de données (JSON)
<!-- Définir le payload échangé -->

### Règles anti-contournement
<!-- Définir les règles de transition d'état et de révocation -->

### 🚦 Gate de validation
- [ ] Le flux est dessiné
- [ ] Les acteurs et données sont définis
- [ ] Les règles anti-contournement sont intégrées
- [ ] **Preuve :** <liens>
- [ ] **Statut : ✅ VALIDÉ pour passer à VALIDER**

---

## ✅ ÉTAPE 4 : VALIDER

### Scénarios de test
<!-- Happy Path + Error Path + Contournement -->

### 🧠 Test de non-trivialité (obligatoire)
- Entrée A : <...> → <effet attendu>
- Entrée B : <...> → <effet attendu>
- Entrée C : <...> → <effet attendu>
- **Critère :** le test ÉCHOUE si la règle est remplacée par une constante.

### 🚦 Gate de validation
- [ ] Scénarios Happy Path couverts
- [ ] Au moins 1 scénario de contournement
- [ ] **Test de non-trivialité présent et exécuté**
- [ ] Cas d'erreur avec règles de résilience
- [ ] **Preuve :** <sortie d'exécution des tests>
- [ ] **Statut : ✅ VALIDÉ pour passer à CONSTRUIRE**

---

## 💻 ÉTAPE 5 : CONSTRUIRE

### Lot de construction
| # | Tâche | Fichiers | Commande de vérification |
|---|-------|----------|---------------------------|
| 1 | | | |
| 2 | | | |

**Contrat du lot :** une tâche à la fois · diff minimal affiché · aucun fichier hors
colonne « Fichiers » touché · une tâche cochée après exécution de sa commande ·
un commit par tâche vérifiée · retour arrière en cas de casse, jamais de patch par-dessus.

### Mocks déclarés
| Emplacement | TODO | Service réel à brancher | Tâche # |
|---|---|---|---|
| | | | |

### 🚦 Gate de validation
- [ ] Lot de construction respecté tâche par tâche
- [ ] Chaque tâche vérifiée et committée séparément
- [ ] Aucun fichier hors périmètre touché
- [ ] Aucun mock déguisé
- [ ] CI/CD PACADEV verte
- [ ] Code conforme aux ADR
- [ ] Documentation technique à jour
- [ ] **Preuve :** <liens des commits + run CI>
- [ ] **Statut : ✅ VALIDÉ pour passer à CAPITALISER**

---

## 🚀 ÉTAPE 6 : CAPITALISER

### 🚦 Contrôle de réalité (AVANT le REX)
- [ ] Build rejoué depuis un environnement propre
- [ ] Parcours principaux testés manuellement dans l'app réelle
- [ ] État réel comparé aux documents de la capacité
- [ ] **Document corrigé si divergence** + divergence notée dans le REX

### Retour d'expérience (REX)
<!-- Ce qui a bien/mal fonctionné -->

### Leçons apprises
<!-- Ce qui sera capitalisé dans la Base de Connaissances -->

### 🚦 Gate de validation
- [ ] Contrôle de réalité effectué et tracé
- [ ] REX documenté
- [ ] Leçons capitalisées
- [ ] **Preuve :** <sortie build + notes du test manuel>
- [ ] **Statut : ✅ CAPACITÉ LIVRÉE**
