# Document technique — Évolutions de gestion des refus d'approbation Procura

## Identification

| Élément | Valeur |
|---------|--------|
| Dépôt | `https://github.com/mcleland147/chantiers360` |
| Base Git (branche Procura) | `procura/approval-eligibility-multi-candidate` @ `346346799f5f70df225c037428d5d5e42f315cff` (revalidée au démarrage de la rédaction) |
| Source d'analyse principale | `procura/approval-eligibility/REVIEW-HANDOFF.md` @ `af5c4879e98fe4cc10f6536c56a1da9e3e6094e9` |
| Base Chantiers360 (contexte hors Procura) | `main` @ `8c398c494dd918272aab5b2653777c6c21d2e76e` (constats du Handoff d'analyse) |
| Nature | Synthèse technique et design cible — **pas** d'arbitrage métier |

Ce document reprend et structure les constats de l'analyse statique préalable (Review Handoff au commit ci-dessus). Il ne remplace pas cette source pour le détail des fichiers examinés. Toute vérification complémentaire réalisée pour la rédaction est signalée en fin de document.

---

## 1. Périmètre et vocabulaire

### 1.1 Deux notions distinctes (à ne pas confondre)

| Notion | Où elle apparaît | Ce qu'elle représente |
|--------|------------------|------------------------|
| **Éligibilité** (`ApprovalOutcome`) | Module `procura/approval-eligibility/` | Résultat **éphémère** d'une fonction pure : une personne **peut-elle** agir à une étape donnée, avec un contexte fourni ? |
| **Décision d'approbation / refus de workflow** | Couche métier Procura **non observée** dans les sources versionnées du Handoff | Acte d'un approbateur (ou du système) sur une **demande d'achat** en cours : approuver, refuser définitivement, renvoyer pour correction, etc. |

Le code du module expose notamment `outcome: 'AUTHORIZE' | 'REFUSE' | 'CANNOT_CONCLUDE'` (`procura/approval-eligibility/src/types.ts` @ `346346799f5f70df225c037428d5d5e42f315cff`). **`REFUSE` signifie « non éligible selon les règles de la tranche 1 »**, pas « la demande d'achat est refusée par le workflow ».

### 1.2 Trois scénarios métier cibles (hors implémentation actuelle)

Pour la suite du produit, il faut traiter **séparément** les intentions métier suivantes. **Aucun** d'entre eux n'est modélisé aujourd'hui dans le dépôt pour Procura (constat Handoff § « Synthèse technique »).

| Scénario | Intention métier (à préciser par le métier) | État dans les sources examinées |
|----------|---------------------------------------------|----------------------------------|
| **Refus définitif** | La demande ne peut pas être approuvée dans son état ; fin du circuit ou statut terminal | **Non démontré** — pas de modèle demande d'achat, pas d'API décision, pas de persistance refus Procura sur `main` @ `8c398c49` ni sur la branche Procura au-delà du module d'éligibilité |
| **Retour pour correction** | L'approbateur (ou le contrôle) renvoie la demande à l'auteur pour modification, puis re-soumission | **Non démontré** — même limite |
| **Nouvelle soumission** | Après correction, une nouvelle version ou un nouvel envoi relance le circuit | **Non démontré** — pas de cycle de vie versionné des demandes d'achat dans les sources citées |

Le module d'éligibilité **ne distingue pas** ces scénarios : il retourne un `ApprovalEligibilityResult` sans acteur horodaté, sans identifiant de demande, sans lien vers un historique de décisions (`README.md` et `evaluateApprovalEligibility.ts` @ `346346799f5f70df225c037428d5d5e42f315cff`).

---

## 2. Fonctionnement existant établi

### 2.1 Emplacement dans le dépôt

- Sur **`main`** @ `8c398c494dd918272aab5b2653777c6c21d2e76e` : **aucun** répertoire `procura/` (Handoff : `git ls-tree` vide).
- Sur **`procura/approval-eligibility-multi-candidate`** @ `346346799f5f70df225c037428d5d5e42f315cff` : module autonome `procura/approval-eligibility/` (évaluation unitaire et multi-candidats).

### 2.2 Comportement du module d'éligibilité

**Points établis** (alignés sur le Handoff @ `af5c4879` et les fichiers @ `346346799`) :

1. **Entrées contrôlées** : personne évaluée, étape cible, contexte d'achat, circuit fourni (non déduit), suppléance optionnelle (`types.ts`).
2. **Sortie** : `{ outcome, reasons, openPoints }` — pas de persistance, pas d'API réseau (`README.md`).
3. **Règles tranche 1** : interdiction d'auto-approbation ; achat informatique → présence d'une étape `DSI_VALIDATION` dans le circuit ; suppléance conditionnée à des booléens explicites `true` ; prudence → données insuffisantes ne produisent jamais `AUTHORIZE`.
4. **`REFUSE`** : produit lorsque les règles rejettent l'éligibilité (ex. auto-approbation, suppléance non établie, étape DSI manquante pour un achat informatique). Les motifs sont dans `reasons` ; les contradictions non arbitrées peuvent apparaître dans `openPoints` (ex. constante `OPEN_POINT_DSI_THRESHOLD_CONTRADICTION`).
5. **Multi-candidats** : `evaluateMultipleApprovalEligibility` réévalue chaque candidat indépendamment ; **aucune** sélection ni recommandation (`README.md`, `evaluateMultipleApprovalEligibility.ts` @ `346346799`).

### 2.3 Chantiers360 : refus / motifs hors périmètre Procura

Sur **`main`** @ `8c398c49`, le Handoff signale une persistance d'**historique chantier** (`HistoryEvent`, services history/projects, règles `chantier-data.rules.ts`) avec motifs optionnels ou obligatoires selon les transitions (ex. REC-004 / RG-DATA-004 dans `docs/07-Cahier-Recette-Metier.md`). Ce mécanisme concerne le **workflow chantier**, pas une demande d'achat Procura. Il ne doit pas être interprété comme implémentation des refus d'approbation Procura.

---

## 3. Capacités manquantes ou non démontrées

Les items suivants sont des **lacunes de preuve** ou d'implémentation dans les révisions examinées — pas une preuve d'absence en production non versionnée.

| Capacité attendue côté produit | Statut dans les sources du Handoff |
|--------------------------------|-------------------------------------|
| Entité « demande d'achat » et statuts de workflow | Non établi sur `main` @ `8c398c49` |
| API ou service « décider » (approuver / refuser / renvoyer) | Non établi |
| Persistance des refus et décisions (acteur, date, motif, type de refus) | Non établi pour Procura |
| Distinction code ou données : refus définitif vs retour corrigeable | Non établi |
| Enchaînement correction → nouvelle soumission → réévaluation du circuit | Non établi |
| Liaison entre résultat `REFUSE` d'éligibilité et blocage d'une action UI « Approuver » | Hors module : **à concevoir** côté intégrateur ; le README indique une évaluation pure sans intégration Chantiers360 |
| Historique unifié des tentatives d'approbation sur une demande | Non établi |

**Limites du module actuel** (documentées dans `README.md` @ `346346799`) : une étape cible par appel, pas de workflow complet, pas de signature ni horodatage, pas de annuaire RH.

---

## 4. Recommandations techniques (sans arbitrage métier)

Ces recommandations décrivent une **direction d'architecture** compatible avec les constats. Les règles métier précises (quand un refus est définitif, délais de correction, etc.) restent **ouvertes** (section 5).

### 4.1 Couche d'intégration consommatrice

- Appeler `evaluateApprovalEligibility` / `evaluateMultipleApprovalEligibility` **avant** d'autoriser l'action utilisateur « valider en tant qu'approbateur », sans confondre `REFUSE` avec une décision enregistrée.
- Mapper explicitement :
  - `AUTHORIZE` → éligible à agir (sous réserve des contrôles hors module) ;
  - `REFUSE` → action d'approbation **indisponible** pour cette personne/étape/contexte, avec affichage de `reasons` ;
  - `CANNOT_CONCLUDE` → bloquer ou demander des données complémentaires selon politique UI (**arbitrage métier / UX**).

### 4.2 Future couche « décision de workflow » (à créer)

Introduire un contrat distinct de l'éligibilité, par exemple :

- **Commande** : `recordApprovalDecision` (nom indicatif) avec type d'événement **explicite** : `APPROVED` | `REJECTED_FINAL` | `RETURNED_FOR_CORRECTION` | … (liste à valider métier).
- **Persistance** : événements append-only liés à `purchaseRequestId` (ou équivalent), avec `actorPersonId`, horodatage, motif libre ou codifié, référence éventuelle à l'étape de circuit.
- **Invariants** : une décision de workflow ne doit pas être déduite automatiquement d'un `REFUSE` d'éligibilité ; l'éligibilité peut être réévaluée à chaque nouvelle soumission sans écraser l'historique des décisions.

### 4.3 Nouvelle soumission et correction

- Modéliser une **version** ou un **cycle** de demande (état brouillon, soumis, en correction, clos) **en dehors** du module d'éligibilité.
- Lors d'une nouvelle soumission après correction : réinjecter un `circuitSteps` et un contexte à jour ; réexécuter l'éligibilité si nécessaire — **sans** supposer que le module mémorise les refus passés.

### 4.4 Multi-candidats

- Conserver la règle actuelle : le module ne choisit pas l'approbateur ; la couche workflow enregistre **qui** a décidé parmi les candidats éligibles.

### 4.5 Cohérence avec Chantiers360

- Ne pas réutiliser tel quel le modèle `HistoryEvent` chantier pour les demandes d'achat sans analyse d'impact et schéma dédié (**décision ouverte** : schéma partagé vs module Procura isolé).

---

## 5. Décisions métier restant à prendre

Les points suivants **ne sont pas tranchés** dans ce document ni dans les sources versionnées analysées :

1. **Typologie des refus** : quels motifs imposent un refus définitif vs un retour pour correction ?
2. **Effet d'un `RETURNED_FOR_CORRECTION`** : qui peut modifier la demande, quelles étapes du circuit sont réinitialisées ?
3. **Nouvelle soumission** : nouvelle version majeure, simple mise à jour, ou nouveau dossier lié ?
4. **Contradiction DSI / seuil 1 000 €** : arbitrage déjà signalé en `openPoints` du module — impact sur les refus automatiques vs manuels.
5. **Suppléance** : lien entre refus d'éligibilité (données de suppléance incomplètes) et renvoi à l'auteur pour pièces justificatives.
6. **Notifications et délais** : hors périmètre des sources examinées.
7. **Alignement juridique / traçabilité** : niveau d'exigence sur signature, horodatage qualifié, conservation des motifs.

---

## 6. Synthèse par scénario (cible vs aujourd'hui)

| Scénario | Aujourd'hui (sources @ Handoff) | Évolution technique suggérée |
|----------|----------------------------------|------------------------------|
| Refus définitif | Non implémenté ; `REFUSE` ≠ refus workflow | Événement `REJECTED_FINAL` persisté + statut terminal demande |
| Retour pour correction | Non implémenté | Événement `RETURNED_FOR_CORRECTION` + statut « en correction » + règles de réouverture (**métier**) |
| Nouvelle soumission | Non implémenté | Nouvelle version / transition d'état + réévaluation éligibilité sur contexte à jour |
| Personne non éligible | `REFUSE` / `CANNOT_CONCLUDE` dans le module | Bloquer l'action ; **ne pas** enregistrer comme décision d'approbation sauf politique explicite (**métier**) |

---

## 7. Risques et limites de l'analyse

- **Analyse statique uniquement** : tests Vitest du module lus mais **non exécutés** (Handoff @ `af5c4879`).
- **Pas de workflow Procura versionné** : les sections sur refus définitif / correction / resoumission décrivent une **cible** et des **lacunes**, pas le comportement actuel du produit.
- **Confusion `REFUSE` / décision** : risque majeur en intégration (déjà signalé dans le Handoff).
- **Fichier local non versionné** : `INTEGRATION-GUIDE.md` présent dans certains espaces de travail mais **absent** des commits `346346799` / `af5c4879` — non utilisé comme preuve ici.
- **Évolution de la base** : la rédaction part de `procura/approval-eligibility-multi-candidate` @ `346346799f5f70df225c037428d5d5e42f315cff`. Le Handoff d'analyse est figé @ `af5c4879`. Si la branche Procura avance après ces SHA, les constats historiques restent attachés aux commits cités.

---

## 8. Vérifications complémentaires ciblées (exécution du présent mandat)

| Vérification | Résultat |
|--------------|----------|
| `git rev-parse procura/approval-eligibility-multi-candidate` après `git fetch` | `346346799f5f70df225c037428d5d5e42f315cff` — conforme à la base attendue |
| `git rev-parse origin/procura/approval-eligibility-multi-candidate` | `346346799f5f70df225c037428d5d5e42f315cff` |
| Existence de `procura/approval-eligibility/APPROVAL-REFUSAL-DESIGN.md` sur la base | Absent — création sans écrasement |
| Relecture locale de `types.ts`, `README.md`, début de `evaluateApprovalEligibility.ts` | Alignement avec les constats du Handoff @ `af5c4879` sur les SHA `346346799` |

Aucune investigation complète du dépôt n'a été relancée. Aucun test, build ou script d'installation exécuté.

---

## 9. Références

| Document / artefact | Commit (40 car.) | Rôle |
|---------------------|------------------|------|
| `procura/approval-eligibility/REVIEW-HANDOFF.md` | `af5c4879e98fe4cc10f6536c56a1da9e3e6094e9` | Analyse statique préalable (source principale des constats) |
| `procura/approval-eligibility/README.md` | `346346799f5f70df225c037428d5d5e42f315cff` | Interface et limites du module |
| `procura/approval-eligibility/src/types.ts` | `346346799f5f70df225c037428d5d5e42f315cff` | Contrats `ApprovalOutcome`, résultats |
| `procura/approval-eligibility/src/evaluateApprovalEligibility.ts` | `346346799f5f70df225c037428d5d5e42f315cff` | Règles d'éligibilité et production de `REFUSE` |
| `procura/approval-eligibility/src/evaluateMultipleApprovalEligibility.ts` | `346346799f5f70df225c037428d5d5e42f315cff` | Évaluations parallèles sans sélection |
| `main` (backend, docs, prisma — via Handoff) | `8c398c494dd918272aab5b2653777c6c21d2e76e` | Contexte Chantiers360, absence Procura |

---

*Rédigé dans le cadre de la tentative Studio `efx_f0794e2e-6c6b-45eb-b894-858eef5239da` — livrable projet unique `APPROVAL-REFUSAL-DESIGN.md`.*