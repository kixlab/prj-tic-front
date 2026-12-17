import type { TicCase } from '../types/cdss';

export function caseProgress(record: TicCase) {
  const finalized = record.status === 'completed' && !!record.finalDecision;
  const waiting = !finalized && !record.initialAssessment && record.status === 'pending';
  const phase = finalized ? 3
    : !record.initialAssessment ? (waiting && record.guardianSubmission ? 0 : 1)
    : record.currentPhase === 3 ? 3 : 2;
  return { phase, finalized, waiting };
}
