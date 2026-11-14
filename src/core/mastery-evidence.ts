import type { EvidenceProjection } from './replay';
import type { LearningEvent, Snapshot } from './schemas';

/** Completeness refers only to the current local index, never unsynced/lifetime history. */
export interface MasteryCoverage {
  scope: 'currently_indexed_target'; limit: number; indexedAssessments: number;
  selectedEventIds: string[]; includedEventIds: string[]; omittedAssessments: number;
  withheldEventIds: string[]; diagnosticCodes: string[]; complete: boolean;
  earliestAssessedAt: string | null; latestAssessedAt: string | null;
}
export interface MasteryEvidenceWindow {
  competencyId: string; projection: EvidenceProjection; coverage: MasteryCoverage;
  events: LearningEvent[]; snapshots: Snapshot[];
}
