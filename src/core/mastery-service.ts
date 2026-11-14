import { hash } from './canonical';
import type { CatalogIndex } from './catalog';
import type { AssessmentAttempt } from './assessment-attempt';
import type { AssessmentStore } from '../storage/assessments';
import type { EvidenceLedger } from '../storage/ledger';
import { projectMastery } from './mastery';

/** No provider, recovery, writes, full-history scan or persistent mastery cache.
 * Re-read the bounded ledger window after attempt IO to reject concurrent changes. */
export class MasteryService {
  constructor(private readonly ledger: EvidenceLedger, private readonly attempts: AssessmentStore, private readonly catalog: CatalogIndex) {}
  async query(competencyId: string, policy: unknown, limit = 32) {
    const window = await this.ledger.assessmentWindow(competencyId, this.catalog, limit);
    const attempts = new Map<string, AssessmentAttempt | null>();
    for (const observation of window.projection.observations.filter(o => o.competencyId === competencyId)) {
      try { const saved = await this.attempts.load(observation.eventId); if (saved) attempts.set(observation.eventId, saved.state); }
      catch { attempts.set(observation.eventId, null); }
    }
    const confirmed = await this.ledger.assessmentWindow(competencyId, this.catalog, limit);
    if (hash(window) !== hash(confirmed)) throw new Error('mastery_evidence_changed_during_read');
    return projectMastery({ catalog: this.catalog, window, policy, attempts });
  }
}
