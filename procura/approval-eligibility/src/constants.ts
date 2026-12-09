/**
 * Rôle d'étape attendu en entrée pour identifier une validation DSI dans le circuit.
 * Ce module ne déduit pas le circuit : l'appelant qualifie l'étape via stepRole.
 */
export const DSI_VALIDATION_STEP_ROLE = 'DSI_VALIDATION';

/**
 * Contradiction historique encore ouverte (documentée, non résolue par ce module).
 * La règle retenue pour cette tranche : validation DSI présente pour tout achat informatique,
 * sans figer de seuil financier (ex. 1 000 €).
 */
export const OPEN_POINT_DSI_THRESHOLD_CONTRADICTION =
  'Contradiction historique ouverte : intervention DSI sous 1 000 € non arbitrée ; ' +
  'ce module applique uniquement la règle retenue « validation DSI dans le circuit pour tout achat informatique » ' +
  'sans seuil financier.';