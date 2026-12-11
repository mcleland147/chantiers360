import { describe, expect, it } from 'vitest';
import {
  evaluateApprovalEligibility,
  evaluateMultipleApprovalEligibility,
  type MultipleApprovalEligibilityInput,
} from '../src/index.js';

function baseMultiInput(
  overrides: Partial<MultipleApprovalEligibilityInput> = {},
): MultipleApprovalEligibilityInput {
  return {
    targetStep: { stepId: 'step-manager', designatedPersonId: 'approver-1' },
    purchaseRequest: {
      authorPersonId: 'author-1',
      isInformationTechnologyPurchase: false,
    },
    circuitSteps: [
      { stepId: 'step-manager', stepRole: 'MANAGER', designatedPersonId: 'approver-1' },
    ],
    candidates: [
      { evaluatorPersonId: 'approver-1' },
      { evaluatorPersonId: 'intruder' },
    ],
    ...overrides,
  };
}

describe('evaluateMultipleApprovalEligibility', () => {
  describe('association candidat / résultat', () => {
    it('retourne une évaluation par candidat avec identifiant et motifs', () => {
      const result = evaluateMultipleApprovalEligibility(baseMultiInput());
      expect(result.evaluations).toHaveLength(2);
      expect(result.evaluations[0].evaluatorPersonId).toBe('approver-1');
      expect(result.evaluations[0].result.outcome).toBe('AUTHORIZE');
      expect(result.evaluations[0].result.reasons.length).toBeGreaterThan(0);
      expect(result.evaluations[1].evaluatorPersonId).toBe('intruder');
      expect(result.evaluations[1].result.outcome).toBe('REFUSE');
    });

    it('préserve l’ordre d’entrée des candidats (sans valeur de classement)', () => {
      const input = baseMultiInput({
        candidates: [
          { evaluatorPersonId: 'z-last' },
          { evaluatorPersonId: 'a-first' },
          { evaluatorPersonId: 'm-middle' },
        ],
      });
      const ids = evaluateMultipleApprovalEligibility(input).evaluations.map(
        (e) => e.evaluatorPersonId,
      );
      expect(ids).toEqual(['z-last', 'a-first', 'm-middle']);
    });
  });

  describe('indépendance des évaluations', () => {
    it('n’altère pas le résultat d’un candidat éligible à cause d’un autre refusé', () => {
      const input = baseMultiInput({
        candidates: [
          { evaluatorPersonId: 'author-1' },
          { evaluatorPersonId: 'approver-1' },
        ],
      });
      const batch = evaluateMultipleApprovalEligibility(input);
      const alone = evaluateApprovalEligibility({
        evaluatorPersonId: 'approver-1',
        targetStep: input.targetStep,
        purchaseRequest: input.purchaseRequest,
        circuitSteps: input.circuitSteps,
      });
      expect(batch.evaluations.find((e) => e.evaluatorPersonId === 'author-1')?.result.outcome).toBe(
        'REFUSE',
      );
      const paired = batch.evaluations.find((e) => e.evaluatorPersonId === 'approver-1');
      expect(paired?.result.outcome).toBe(alone.outcome);
      expect(paired?.result.reasons).toEqual(alone.reasons);
    });

    it('reproduit les évaluations unitaires pour chaque candidat', () => {
      const input = baseMultiInput({
        candidates: [{ evaluatorPersonId: 'approver-1' }, { evaluatorPersonId: 'intruder' }],
      });
      const batch = evaluateMultipleApprovalEligibility(input);
      for (const entry of batch.evaluations) {
        const single = evaluateApprovalEligibility({
          evaluatorPersonId: entry.evaluatorPersonId,
          targetStep: input.targetStep,
          purchaseRequest: input.purchaseRequest,
          circuitSteps: input.circuitSteps,
        });
        expect(entry.result).toEqual(single);
      }
    });
  });

  describe('absence de sélection automatique', () => {
    it('ne expose aucun champ de recommandation, classement ou candidat retenu', () => {
      const result = evaluateMultipleApprovalEligibility(baseMultiInput());
      const keys = Object.keys(result).sort();
      expect(keys).toEqual(['evaluations']);
      for (const entry of result.evaluations) {
        expect(Object.keys(entry).sort()).toEqual(['evaluatorPersonId', 'result']);
      }
    });
  });

  describe('protections héritées', () => {
    it('refuse l’auteur parmi plusieurs candidats sans autoriser les autres par contamination', () => {
      const input = baseMultiInput({
        candidates: [
          { evaluatorPersonId: 'author-1' },
          { evaluatorPersonId: 'intruder' },
        ],
      });
      const batch = evaluateMultipleApprovalEligibility(input);
      for (const entry of batch.evaluations) {
        expect(entry.result.outcome).not.toBe('AUTHORIZE');
      }
    });

    it('applique les règles DSI sur chaque candidat indépendamment', () => {
      const input = baseMultiInput({
        purchaseRequest: {
          authorPersonId: 'author-1',
          isInformationTechnologyPurchase: true,
        },
        circuitSteps: [
          { stepId: 'step-manager', stepRole: 'MANAGER', designatedPersonId: 'approver-1' },
        ],
        candidates: [{ evaluatorPersonId: 'approver-1' }, { evaluatorPersonId: 'approver-1' }],
      });
      const batch = evaluateMultipleApprovalEligibility(input);
      expect(batch.evaluations).toHaveLength(2);
      for (const entry of batch.evaluations) {
        expect(entry.result.outcome).toBe('REFUSE');
        expect(entry.result.reasons.some((r) => r.includes('DSI'))).toBe(true);
      }
    });

    it('ne conclut pas sur données critiques manquantes pour un candidat vide', () => {
      const result = evaluateMultipleApprovalEligibility(
        baseMultiInput({
          candidates: [{ evaluatorPersonId: '' }, { evaluatorPersonId: 'approver-1' }],
        }),
      );
      expect(result.evaluations[0].result.outcome).toBe('CANNOT_CONCLUDE');
      expect(result.evaluations[1].result.outcome).toBe('AUTHORIZE');
    });
  });

  describe('liste de candidats', () => {
    it('retourne une liste vide lorsque aucun candidat n’est fourni', () => {
      const result = evaluateMultipleApprovalEligibility(
        baseMultiInput({ candidates: [] }),
      );
      expect(result.evaluations).toEqual([]);
    });

    it('retourne une liste vide si candidates n’est pas un tableau', () => {
      const result = evaluateMultipleApprovalEligibility({
        ...baseMultiInput(),
        candidates: null as unknown as MultipleApprovalEligibilityInput['candidates'],
      });
      expect(result.evaluations).toEqual([]);
    });
  });
});