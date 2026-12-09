/**
 * Résultat explicite d'une évaluation d'éligibilité.
 * Les données insuffisantes ne doivent jamais produire AUTHORIZE.
 */
export type ApprovalOutcome = 'AUTHORIZE' | 'REFUSE' | 'CANNOT_CONCLUDE';

/** Identifiant stable d'une étape telle que fournie en entrée (aucune déduction de circuit). */
export interface CircuitStepInput {
  stepId: string;
  /** Rôle métier libre, fourni par l'appelant (ex. « DSI_VALIDATION »). */
  stepRole?: string | null;
  designatedPersonId?: string | null;
}

export interface PurchaseRequestContext {
  authorPersonId: string;
  /**
   * `true` / `false` si connu ; `null` si non établi.
   * Pour tout achat informatique, une validation DSI doit figurer dans le circuit fourni.
   */
  isInformationTechnologyPurchase: boolean | null;
}

export interface TargetApprovalStep {
  stepId: string;
  designatedPersonId?: string | null;
}

/**
 * Contexte de suppléance : chaque condition doit être explicitement `true` pour accepter la suppléance.
 * Les valeurs `null` / `undefined` = non établi → pas d'autorisation.
 */
export interface SubstituteContext {
  isSubstitute: boolean;
  nominalApproverPersonId?: string | null;
  absenceEstablished?: boolean | null;
  priorDesignationEstablished?: boolean | null;
  habilitationEquivalenceEstablished?: boolean | null;
}

export interface ApprovalEligibilityInput {
  evaluatorPersonId: string;
  targetStep: TargetApprovalStep;
  purchaseRequest: PurchaseRequestContext;
  /** Étapes du circuit telles que reçues ; aucune construction ni ordre imposé par ce module. */
  circuitSteps: CircuitStepInput[];
  substitute?: SubstituteContext;
}

export interface ApprovalEligibilityResult {
  outcome: ApprovalOutcome;
  reasons: string[];
  /** Points non arbitrés ou réserves documentées (contradiction DSI < 1 000 €, etc.). */
  openPoints: string[];
}