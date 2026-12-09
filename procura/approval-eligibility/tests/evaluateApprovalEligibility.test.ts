import { describe, expect, it } from 'vitest';
import {
  evaluateApprovalEligibility,
  OPEN_POINT_DSI_THRESHOLD_CONTRADICTION,
  type ApprovalEligibilityInput,
} from '../src/index.js';

function baseInput(
  overrides: Partial<ApprovalEligibilityInput> = {},
): ApprovalEligibilityInput {
  return {
    evaluatorPersonId: 'approver-1',
    targetStep: { stepId: 'step-manager', designatedPersonId: 'approver-1' },
    purchaseRequest: {
      authorPersonId: 'author-1',
      isInformationTechnologyPurchase: false,
    },
    circuitSteps: [
      { stepId: 'step-manager', stepRole: 'MANAGER', designatedPersonId: 'approver-1' },
    ],
    ...overrides,
  };
}

describe('evaluateApprovalEligibility', () => {
  describe('auto-approbation', () => {
    it('refuse lorsque l\'évaluateur est l\'auteur de la demande', () => {
      const result = evaluateApprovalEligibility(
        baseInput({
          evaluatorPersonId: 'author-1',
          targetStep: { stepId: 'step-manager', designatedPersonId: 'author-1' },
        }),
      );
      expect(result.outcome).toBe('REFUSE');
      expect(result.reasons.some((r) => r.includes('auteur'))).toBe(true);
    });

    it('refuse l\'auteur même en mode suppléance déclarée', () => {
      const result = evaluateApprovalEligibility(
        baseInput({
          evaluatorPersonId: 'author-1',
          substitute: {
            isSubstitute: true,
            nominalApproverPersonId: 'other',
            absenceEstablished: true,
            priorDesignationEstablished: true,
            habilitationEquivalenceEstablished: true,
          },
        }),
      );
      expect(result.outcome).toBe('REFUSE');
    });
  });

  describe('validation DSI — achat informatique', () => {
    it('autorise à une étape non-DSI si le circuit contient une étape DSI_VALIDATION', () => {
      const result = evaluateApprovalEligibility(
        baseInput({
          purchaseRequest: {
            authorPersonId: 'author-1',
            isInformationTechnologyPurchase: true,
          },
          targetStep: { stepId: 'step-manager', designatedPersonId: 'approver-1' },
          circuitSteps: [
            { stepId: 'step-manager', stepRole: 'MANAGER', designatedPersonId: 'approver-1' },
            { stepId: 'step-dsi', stepRole: 'DSI_VALIDATION', designatedPersonId: 'dsi-1' },
          ],
        }),
      );
      expect(result.outcome).toBe('AUTHORIZE');
      expect(result.openPoints).toContain(OPEN_POINT_DSI_THRESHOLD_CONTRADICTION);
    });

    it('refuse si achat informatique sans étape DSI dans le circuit fourni', () => {
      const result = evaluateApprovalEligibility(
        baseInput({
          purchaseRequest: {
            authorPersonId: 'author-1',
            isInformationTechnologyPurchase: true,
          },
          circuitSteps: [
            { stepId: 'step-manager', stepRole: 'MANAGER', designatedPersonId: 'approver-1' },
          ],
        }),
      );
      expect(result.outcome).toBe('REFUSE');
      expect(result.reasons.some((r) => r.includes('DSI'))).toBe(true);
    });

    it('ne conclut pas si le caractère informatique est inconnu', () => {
      const result = evaluateApprovalEligibility(
        baseInput({
          purchaseRequest: {
            authorPersonId: 'author-1',
            isInformationTechnologyPurchase: null,
          },
        }),
      );
      expect(result.outcome).toBe('CANNOT_CONCLUDE');
      expect(result.outcome).not.toBe('AUTHORIZE');
    });
  });

  describe('suppléance', () => {
    const substituteOk = {
      isSubstitute: true,
      nominalApproverPersonId: 'approver-1',
      absenceEstablished: true as const,
      priorDesignationEstablished: true as const,
      habilitationEquivalenceEstablished: true as const,
    };

    it('autorise lorsque les trois conditions sont explicitement vraies', () => {
      const result = evaluateApprovalEligibility(
        baseInput({
          evaluatorPersonId: 'substitute-1',
          substitute: substituteOk,
        }),
      );
      expect(result.outcome).toBe('AUTHORIZE');
    });

    it('refuse si l\'absence n\'est pas établie', () => {
      const result = evaluateApprovalEligibility(
        baseInput({
          evaluatorPersonId: 'substitute-1',
          substitute: {
            ...substituteOk,
            absenceEstablished: false,
          },
        }),
      );
      expect(result.outcome).toBe('REFUSE');
    });

    it('refuse si la désignation préalable n\'est pas établie', () => {
      const result = evaluateApprovalEligibility(
        baseInput({
          evaluatorPersonId: 'substitute-1',
          substitute: {
            ...substituteOk,
            priorDesignationEstablished: false,
          },
        }),
      );
      expect(result.outcome).toBe('REFUSE');
    });

    it('refuse si l\'équivalence des habilitations n\'est pas établie', () => {
      const result = evaluateApprovalEligibility(
        baseInput({
          evaluatorPersonId: 'substitute-1',
          substitute: {
            ...substituteOk,
            habilitationEquivalenceEstablished: false,
          },
        }),
      );
      expect(result.outcome).toBe('REFUSE');
    });

    it('ne conclut pas si une condition est null (non explicitée)', () => {
      const result = evaluateApprovalEligibility(
        baseInput({
          evaluatorPersonId: 'substitute-1',
          substitute: {
            isSubstitute: true,
            nominalApproverPersonId: 'approver-1',
            absenceEstablished: true,
            priorDesignationEstablished: null,
            habilitationEquivalenceEstablished: true,
          },
        }),
      );
      expect(result.outcome).toBe('CANNOT_CONCLUDE');
    });
  });

  describe('données insuffisantes ou incohérentes', () => {
    it('ne conclut pas si l\'étape cible est absente du circuit', () => {
      const result = evaluateApprovalEligibility(
        baseInput({
          targetStep: { stepId: 'unknown-step', designatedPersonId: 'approver-1' },
        }),
      );
      expect(result.outcome).toBe('CANNOT_CONCLUDE');
    });

    it('ne conclut pas si l\'approbateur désigné manque (hors suppléance)', () => {
      const result = evaluateApprovalEligibility(
        baseInput({
          targetStep: { stepId: 'step-manager', designatedPersonId: null },
          circuitSteps: [
            { stepId: 'step-manager', stepRole: 'MANAGER', designatedPersonId: null },
          ],
        }),
      );
      expect(result.outcome).toBe('CANNOT_CONCLUDE');
    });

    it('refuse si la personne n\'est pas l\'approbateur désigné', () => {
      const result = evaluateApprovalEligibility(
        baseInput({
          evaluatorPersonId: 'intruder',
          targetStep: { stepId: 'step-manager', designatedPersonId: 'approver-1' },
        }),
      );
      expect(result.outcome).toBe('REFUSE');
    });

    it('ne jamais autoriser sur données manquantes critiques', () => {
      const result = evaluateApprovalEligibility(
        baseInput({
          evaluatorPersonId: '',
        }),
      );
      expect(result.outcome).toBe('CANNOT_CONCLUDE');
      expect(result.outcome).not.toBe('AUTHORIZE');
    });
  });

  describe('résultats motivés', () => {
    it('fournit au moins une raison pour tout résultat', () => {
      const cases = [
        baseInput(),
        baseInput({ evaluatorPersonId: 'author-1', targetStep: { stepId: 'step-manager', designatedPersonId: 'author-1' } }),
        baseInput({ purchaseRequest: { authorPersonId: 'author-1', isInformationTechnologyPurchase: null } }),
      ];
      for (const input of cases) {
        const result = evaluateApprovalEligibility(input);
        expect(result.reasons.length).toBeGreaterThan(0);
      }
    });
  });
});