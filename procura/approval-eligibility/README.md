# Procura — éligibilité à une étape de validation d'achat

Module autonome (tranche 1) : évalue si une **personne** peut agir à une **étape explicite** de validation d'une demande d'achat, à partir d'entrées contrôlées. Aucune intégration avec Chantiers360, pas d'API réseau, pas de persistance.

## Interface

Point d'entrée unitaire : `evaluateApprovalEligibility(input)` → `{ outcome, reasons, openPoints }`.

Point d'entrée multi-candidats : `evaluateMultipleApprovalEligibility(input)` → `{ evaluations }`, où chaque élément associe un `evaluatorPersonId` au `result` de l'évaluateur unitaire pour **la même** `targetStep`, `purchaseRequest` et `circuitSteps`. Les candidats sont évalués **indépendamment** ; l'ordre de `evaluations` suit uniquement l'ordre de `candidates` (pas un classement). **Aucune** sélection, recommandation ou départage automatique n'est produit — le choix de l'approbateur reste humain.

- **outcome** : `AUTHORIZE` | `REFUSE` | `CANNOT_CONCLUDE`
- **reasons** : motifs explicites
- **openPoints** : réserves non arbitrées (ex. contradiction DSI / 1 000 €)

### Entrées principales

| Champ | Rôle |
|-------|------|
| `evaluatorPersonId` | Personne dont on teste l'éligibilité |
| `targetStep` | Étape visée (`stepId`, `designatedPersonId` optionnel) |
| `purchaseRequest.authorPersonId` | Auteur de la demande |
| `purchaseRequest.isInformationTechnologyPurchase` | `true` / `false` / `null` si inconnu |
| `circuitSteps` | Liste des étapes **fournies** (pas de déduction de circuit) |
| `substitute` | Contexte de suppléance (conditions booléennes explicites) |

### Entrées multi-candidats

| Champ | Rôle |
|-------|------|
| `targetStep`, `purchaseRequest`, `circuitSteps` | Contexte partagé (identique à l'évaluateur unitaire) |
| `candidates` | Liste de `{ evaluatorPersonId, substitute? }` — un appel à l'évaluateur unitaire par entrée |

Les étapes DSI sont reconnues par `stepRole: "DSI_VALIDATION"` (convention d'entrée documentée, non figée comme ordre de circuit).

## Règles métier appliquées

1. **Auto-approbation interdite** — l'auteur ne peut pas approuver, y compris en suppléance.
2. **Achat informatique** — une étape `DSI_VALIDATION` doit être présente dans `circuitSteps` ; la DSI n'a pas à être l'approbateur de chaque étape.
3. **Suppléance** — admise seulement si `absenceEstablished`, `priorDesignationEstablished` et `habilitationEquivalenceEstablished` sont **explicitement** `true`.
4. **Circuit en entrée** — pas de construction automatique, pas de seuils 1 000 € / 5 000 €, pas d'ordre imposé.
5. **Prudence** — données manquantes, incohérentes ou insuffisantes → jamais `AUTHORIZE`.

## Contradiction historique ouverte

Une contradiction subsiste sur l'intervention DSI **sous 1 000 €**. Ce module **ne la résout pas** ; pour tout achat informatique il vérifie uniquement la **présence** d'une validation DSI dans le circuit fourni, **sans seuil financier**.

Le texte exact est exposé via la constante `OPEN_POINT_DSI_THRESHOLD_CONTRADICTION` et recopié dans `openPoints` lors des achats informatiques.

## Hypothèses et limites

- Identifiants personne opaque (chaînes) ; pas de annuaire RH.
- Une seule étape cible par appel (unitaire ou multi-candidats) ; pas de workflow complet.
- Le mode multi-candidats ne choisit pas l'approbateur ; il restitue des évaluations parallèles motivées.
- `stepRole` libre sauf convention documentée pour DSI.
- Pas de vérification de signature, d'horodatage ni de completude du circuit métier global.

## Commandes

```bash
cd procura/approval-eligibility
npm install
npm test
npm run build
```

## Fichiers

- `src/evaluateApprovalEligibility.ts` — logique métier (évaluation unitaire)
- `src/evaluateMultipleApprovalEligibility.ts` — agrégation multi-candidats (réutilise l'unitaire)
- `src/types.ts` — contrats TypeScript
- `tests/evaluateApprovalEligibility.test.ts` — tests Vitest (unitaire)
- `tests/evaluateMultipleApprovalEligibility.test.ts` — tests Vitest (multi-candidats)