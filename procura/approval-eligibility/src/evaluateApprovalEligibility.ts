import {
  OPEN_POINT_DSI_THRESHOLD_CONTRADICTION,
  DSI_VALIDATION_STEP_ROLE,
} from './constants.js';
import type {
  ApprovalEligibilityInput,
  ApprovalEligibilityResult,
  ApprovalOutcome,
  CircuitStepInput,
} from './types.js';

function hasDsiValidationStep(circuitSteps: CircuitStepInput[]): boolean {
  return circuitSteps.some(
    (s) =>
      (s.stepRole ?? '').toUpperCase() === DSI_VALIDATION_STEP_ROLE.toUpperCase(),
  );
}

function mergeOutcome(
  current: ApprovalOutcome,
  next: ApprovalOutcome,
): ApprovalOutcome {
  if (current === 'REFUSE' || next === 'REFUSE') return 'REFUSE';
  if (current === 'CANNOT_CONCLUDE' || next === 'CANNOT_CONCLUDE') {
    return 'CANNOT_CONCLUDE';
  }
  return 'AUTHORIZE';
}

/**
 * Évalue si une personne peut agir à une étape explicite de validation,
 * selon les règles Procura de la première tranche.
 */
export function evaluateApprovalEligibility(
  input: ApprovalEligibilityInput,
): ApprovalEligibilityResult {
  const reasons: string[] = [];
  const openPoints: string[] = [];
  let outcome: ApprovalOutcome = 'AUTHORIZE';

  const push = (o: ApprovalOutcome, reason: string) => {
    outcome = mergeOutcome(outcome, o);
    reasons.push(reason);
  };

  const { evaluatorPersonId, targetStep, purchaseRequest, circuitSteps, substitute } =
    input;

  if (!evaluatorPersonId?.trim()) {
    return {
      outcome: 'CANNOT_CONCLUDE',
      reasons: ['Identifiant de la personne évaluée manquant ou vide.'],
      openPoints,
    };
  }

  if (!targetStep?.stepId?.trim()) {
    return {
      outcome: 'CANNOT_CONCLUDE',
      reasons: ["Étape cible non identifiée."],
      openPoints,
    };
  }

  if (!purchaseRequest?.authorPersonId?.trim()) {
    return {
      outcome: 'CANNOT_CONCLUDE',
      reasons: ["Identifiant de l'auteur de la demande manquant."],
      openPoints,
    };
  }

  if (!Array.isArray(circuitSteps)) {
    return {
      outcome: 'CANNOT_CONCLUDE',
      reasons: ['Liste des étapes du circuit absente ou invalide.'],
      openPoints,
    };
  }

  const stepInCircuit = circuitSteps.find((s) => s.stepId === targetStep.stepId);
  if (!stepInCircuit) {
    return {
      outcome: 'CANNOT_CONCLUDE',
      reasons: [
        `L'étape cible « ${targetStep.stepId} » n'apparaît pas dans le circuit fourni.`,
      ],
      openPoints,
    };
  }

  // Auto-approbation interdite (y compris en tant que suppléant).
  if (evaluatorPersonId === purchaseRequest.authorPersonId) {
    push(
      'REFUSE',
      "L'auteur d'une demande ne peut pas approuver sa propre demande, y compris en suppléance.",
    );
  }

  const isIt = purchaseRequest.isInformationTechnologyPurchase;
  if (isIt === true) {
    openPoints.push(OPEN_POINT_DSI_THRESHOLD_CONTRADICTION);
    if (!hasDsiValidationStep(circuitSteps)) {
      push(
        'REFUSE',
        'Achat informatique : aucune étape de validation DSI (stepRole DSI_VALIDATION) dans le circuit fourni.',
      );
    }
  } else if (isIt === null) {
    push(
      'CANNOT_CONCLUDE',
      'Nature informatique ou non de l\'achat non établie : impossible de vérifier la présence DSI requise.',
    );
  }

  const designated =
    targetStep.designatedPersonId ?? stepInCircuit.designatedPersonId ?? null;

  const sub = substitute ?? { isSubstitute: false };

  if (sub.isSubstitute) {
    if (sub.nominalApproverPersonId === purchaseRequest.authorPersonId) {
      push(
        'REFUSE',
        'Suppléance refusée : le titulaire nominal est l\'auteur de la demande (auto-approbation).',
      );
    }

    const absence = sub.absenceEstablished === true;
    const designation = sub.priorDesignationEstablished === true;
    const equivalence = sub.habilitationEquivalenceEstablished === true;

    if (
      sub.absenceEstablished == null ||
      sub.priorDesignationEstablished == null ||
      sub.habilitationEquivalenceEstablished == null
    ) {
      push(
        'CANNOT_CONCLUDE',
        'Suppléance : une ou plusieurs conditions (absence, désignation préalable, équivalence des habilitations) ne sont pas explicitement établies.',
      );
    } else if (!absence || !designation || !equivalence) {
      const missing: string[] = [];
      if (!absence) missing.push('absence du titulaire non établie');
      if (!designation) missing.push('désignation préalable non établie');
      if (!equivalence) missing.push('équivalence des habilitations non établie');
      push(
        'REFUSE',
        `Suppléance non admissible : ${missing.join(' ; ')}.`,
      );
    } else if (sub.nominalApproverPersonId?.trim()) {
      if (evaluatorPersonId !== sub.nominalApproverPersonId) {
        // Suppléant autorisé métier : doit être une personne distincte du titulaire ; le titulaire est nominal, pas l'acteur.
        // Pas de refus ici — l'évaluateur est le suppléant.
      }
    } else {
      push(
        'CANNOT_CONCLUDE',
        'Suppléance : identifiant du titulaire nominal manquant.',
      );
    }
  } else {
    if (designated == null || designated === '') {
      push(
        'CANNOT_CONCLUDE',
        'Approbateur désigné pour l\'étape non fourni : éligibilité non vérifiable.',
      );
    } else if (evaluatorPersonId !== designated) {
      push(
        'REFUSE',
        "La personne évaluée n'est pas l'approbateur désigné pour cette étape.",
      );
    }
  }

  if (outcome === 'AUTHORIZE') {
    reasons.push(
      "Éligibilité confirmée pour l'étape fournie, sous réserve des données d'entrée.",
    );
  }

  return { outcome, reasons, openPoints };
}