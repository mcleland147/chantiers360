import { evaluateApprovalEligibility } from './evaluateApprovalEligibility.js';
import type {
  ApprovalEligibilityResult,
  MultipleApprovalEligibilityInput,
  MultipleApprovalEligibilityResult,
} from './types.js';

/**
 * Évalue indépendamment chaque candidat pour la même étape et le même contexte d'achat.
 * Réutilise l'évaluateur unitaire ; aucun candidat n'est sélectionné, classé ou recommandé.
 */
export function evaluateMultipleApprovalEligibility(
  input: MultipleApprovalEligibilityInput,
): MultipleApprovalEligibilityResult {
  const { targetStep, purchaseRequest, circuitSteps, candidates } = input;

  const evaluations: MultipleApprovalEligibilityResult['evaluations'] = [];

  if (!Array.isArray(candidates)) {
    return { evaluations: [] };
  }

  for (const candidate of candidates) {
    const evaluatorPersonId = candidate?.evaluatorPersonId ?? '';
    const result: ApprovalEligibilityResult = evaluateApprovalEligibility({
      evaluatorPersonId,
      targetStep,
      purchaseRequest,
      circuitSteps,
      substitute: candidate?.substitute,
    });
    evaluations.push({
      evaluatorPersonId,
      result,
    });
  }

  return { evaluations };
}