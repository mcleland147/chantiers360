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

/** Candidat approbateur potentiel pour une évaluation multi-candidats (même étape et contexte). */
export interface ApprovalCandidateInput {
  evaluatorPersonId: string;
  substitute?: SubstituteContext;
}

/**
 * Entrée partagée pour évaluer plusieurs candidats sur une même étape explicite.
 * Aucun classement ni sélection n'est produit en sortie.
 */
export interface MultipleApprovalEligibilityInput {
  targetStep: TargetApprovalStep;
  purchaseRequest: PurchaseRequestContext;
  circuitSteps: CircuitStepInput[];
  candidates: ApprovalCandidateInput[];
}

/** Évaluation d'un candidat, clairement associée à son identifiant. */
export interface CandidateApprovalEvaluation {
  evaluatorPersonId: string;
  result: ApprovalEligibilityResult;
}

/**
 * Résultat multi-candidats : une évaluation motivée par candidat, dans l'ordre d'entrée uniquement
 * (pas un ordre de préférence ni une recommandation).
 */
export interface MultipleApprovalEligibilityResult {
  evaluations: CandidateApprovalEvaluation[];
}