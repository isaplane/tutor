/** Phase 0 design reference, including later-phase fields. Runtime contract: src/core/schemas.ts. */
export type EntityKind =
  | "domain" | "concept" | "competency" | "goal" | "session"
  | "turn" | "exercise" | "snapshot" | "event" | "review" | "edge";
export type Id<K extends EntityKind> = string & { readonly __entityKind: K };
export type Timestamp = string & { readonly __iso8601Utc: true };
export type ContentHash = string & { readonly __sha256: true };
export type SchemaVersion = 1;
export type DimensionId = string;
export type Confidence = "low" | "moderate" | "high";
export type Assistance = "independent" | "hinted" | "guided" | "solution_shown";

export interface VersionedEntity<K extends EntityKind> {
  readonly schemaVersion: SchemaVersion;
  readonly id: Id<K>;
  readonly createdAt: Timestamp;
  readonly updatedAt: Timestamp;
}

export interface Domain extends VersionedEntity<"domain"> {
  readonly name: string;
  readonly description: string;
  readonly pack: { readonly id: string; readonly version: string };
  readonly dimensions: readonly { readonly id: DimensionId; readonly label: string }[];
  readonly assessmentTypes: readonly string[];
  readonly goalIds: readonly Id<"goal">[];
  readonly configuration: Readonly<Record<string, unknown>>;
}

export interface SourceReference {
  readonly entityId?: Id<"concept">;
  readonly notePath?: string; // Locator only; never the identity of learning evidence.
  readonly uri?: string;
  readonly section?: string;
  readonly excerptHash?: ContentHash;
}

export interface Concept extends VersionedEntity<"concept"> {
  readonly domainId: Id<"domain">;
  readonly name: string;
  readonly aliases: readonly string[];
  readonly description: string;
  readonly relatedConceptIds: readonly Id<"concept">[];
  readonly competencyIds: readonly Id<"competency">[];
  readonly sources: readonly SourceReference[];
  // Explanations, examples, formulas and other authored content remain in Markdown.
}

export interface RubricCriterion {
  readonly id: string;
  readonly dimensionId: DimensionId;
  readonly description: string;
  readonly performanceLevels: readonly string[];
}

export interface Rubric {
  readonly id: string;
  readonly version: string;
  readonly criteria: readonly RubricCriterion[];
}

export interface EvidenceRequirements {
  readonly policyVersion: string;
  readonly minimumIndependentSuccesses: number;
  readonly minimumDistinctContexts: number;
  readonly minimumConfidence: Confidence;
  readonly reassessmentAfterDays?: number;
}

export interface Competency extends VersionedEntity<"competency"> {
  readonly domainId: Id<"domain">;
  readonly name: string;
  readonly description: string;
  readonly definitionVersion: string;
  readonly conceptIds: readonly Id<"concept">[];
  readonly prerequisiteIds: readonly Id<"competency">[];
  readonly rubric: Rubric;
  readonly evidenceRequirements: EvidenceRequirements;
  // Mastery properties are projections, not authored evidence.
}

export interface LearningGoal extends VersionedEntity<"goal"> {
  readonly domainId: Id<"domain">;
  readonly name: string;
  readonly description: string;
  readonly targetCompetencyIds: readonly Id<"competency">[];
  readonly performanceStandard: string;
  readonly priority: number;
  readonly deadline?: Timestamp;
  readonly status: "active" | "paused" | "completed" | "archived";
}

export type SessionMode = "guided" | "socratic" | "problem_solving"
  | "conversation" | "active_recall" | "assessment" | "source_study";
/** codex is the proposed transport for the required primary GPT subscription path. */
export type ProviderId = "codex" | "claude_code" | "ollama" | "mock" | "paid_api";

export interface ProviderRun {
  readonly providerId: ProviderId;
  readonly modelId: string;
  readonly adapterVersion: string;
  readonly promptVersion: string;
}

export interface Session extends VersionedEntity<"session"> {
  readonly domainId: Id<"domain">;
  readonly goalId?: Id<"goal">;
  readonly mode: SessionMode;
  readonly targetCompetencyIds: readonly Id<"competency">[];
  readonly startedAt: Timestamp;
  readonly endedAt?: Timestamp;
  readonly status: "active" | "paused" | "completed" | "interrupted";
  readonly turns: readonly SessionTurn[];
  readonly providerRuns: readonly ProviderRun[];
  readonly sourceReferences: readonly SourceReference[];
}

export interface SessionTurn {
  readonly id: Id<"turn">;
  readonly role: "tutor" | "learner";
  readonly exerciseId?: Id<"exercise">;
  readonly blockMarker: string;
  readonly status: "draft" | "submitted" | "complete" | "interrupted";
  readonly responseSnapshotId?: Id<"snapshot">;
}

export interface ResponseSnapshot extends VersionedEntity<"snapshot"> {
  readonly sessionId: Id<"session">;
  readonly turnId: Id<"turn">;
  readonly exerciseId: Id<"exercise">;
  readonly submissionId: string; // Application-generated idempotency key.
  readonly submittedAt: Timestamp;
  readonly exerciseText: string;
  readonly responseText: string;
  readonly assistance: Assistance;
  readonly contextKey: string; // Identifies tested conditions; not merely a filename.
  readonly contentHash: ContentHash;
  readonly previousSnapshotId?: Id<"snapshot">;
}

export type EvidenceProvenance =
  | { readonly kind: "native_text"; readonly snapshotId: Id<"snapshot"> }
  | { readonly kind: "external_voice"; readonly importId: string; readonly reportHash: ContentHash }
  | { readonly kind: "manual"; readonly reason: string; readonly sourceHash: ContentHash };

export interface EventEnvelope {
  readonly schemaVersion: SchemaVersion;
  readonly id: Id<"event">;
  readonly writerId: string;
  readonly recordedAt: Timestamp;
  readonly domainId: Id<"domain">;
  readonly sessionId: Id<"session">;
  readonly transactionId: string;
}

export interface CriterionResult {
  readonly criterionId: string;
  readonly dimensionId: DimensionId;
  readonly level: string; // Validated against the referenced rubric's levels.
  readonly evidenceExcerpt: string;
  readonly rationale: string;
}

export interface AssessmentEvent extends EventEnvelope {
  readonly kind: "assessment.recorded";
  readonly assessedAt: Timestamp;
  readonly competencyId: Id<"competency">;
  readonly exerciseId: Id<"exercise">;
  readonly exerciseType: string;
  readonly contextKey: string;
  readonly provenance: EvidenceProvenance;
  readonly rubricSnapshot: Rubric;
  readonly result: readonly CriterionResult[];
  readonly assistance: Assistance;
  readonly confidence: Confidence;
  readonly evaluatorVersion: string;
  readonly providerRun?: ProviderRun;
  readonly eligibility: {
    readonly suitableForMastery: boolean; // Assigned by the application, not the model.
    readonly policyVersion: string;
    readonly reasons: readonly string[];
  };
}

export interface AssessmentSupersession extends EventEnvelope {
  readonly kind: "assessment.superseded";
  readonly originalEventId: Id<"event">;
  readonly replacementEventId: Id<"event">;
  readonly reason: string;
}

export interface ResponseInvalidation extends EventEnvelope {
  readonly kind: "response.invalidated";
  readonly snapshotId: Id<"snapshot">;
  readonly reason: "edited_after_submission" | "incorrect_source" | "manual_correction";
}

export interface ResponseSubmitted extends EventEnvelope {
  readonly kind: "response.submitted";
  readonly snapshotId: Id<"snapshot">;
}

export interface SessionStatusEvent extends EventEnvelope {
  readonly kind: "session.status_changed";
  readonly status: Session["status"];
}

export interface ReviewEvent extends EventEnvelope {
  readonly kind: "review.recorded";
  readonly reviewItemId: Id<"review">;
  readonly reviewedAt: Timestamp;
  readonly rating: "again" | "hard" | "good" | "easy";
  readonly schedulerVersion: string;
  readonly schedulerConfigVersion: string;
  readonly assessmentEventIds: readonly Id<"event">[];
}

export type LearningEvent = AssessmentEvent | AssessmentSupersession
  | ResponseInvalidation | ResponseSubmitted | SessionStatusEvent | ReviewEvent;

export interface ReviewItem extends VersionedEntity<"review"> {
  readonly domainId: Id<"domain">;
  readonly conceptIds: readonly Id<"concept">[];
  readonly competencyIds: readonly Id<"competency">[];
  readonly type: "basic" | "reversed" | "cloze" | "typed" | "exercise";
  readonly prompt: string;
  readonly answer: string;
  readonly scheduling: "fsrs" | "competency_reassessment";
}

export interface MasteryProjection {
  readonly competencyId: Id<"competency">;
  readonly definitionVersion: string;
  readonly policyVersion: string;
  readonly inputHash: ContentHash;
  readonly stage: "not_introduced" | "introduced" | "developing" | "reliable_under_tested_conditions";
  readonly dimensions: Readonly<Record<DimensionId, MasteryProjection["stage"]>>;
  readonly lastIndependentSuccessAt?: Timestamp;
  readonly reassessmentDueAt?: Timestamp;
  readonly effectiveEventIds: readonly Id<"event">[];
  readonly excludedEventIds: readonly Id<"event">[];
  readonly unresolvedReferences: readonly string[];
}

export type EntityRef = { readonly [K in EntityKind]: { readonly kind: K; readonly id: Id<K> } }[EntityKind];
export interface GraphEdge extends VersionedEntity<"edge"> {
  readonly from: EntityRef;
  readonly to: EntityRef;
  readonly type: "prerequisite_of" | "related_to" | "part_of" | "assessed_by" | "supports_goal" | "applied_in";
  // Runtime validation restricts endpoint kinds and checks prerequisite cycles.
}

export interface ContextManifest {
  readonly sessionId: Id<"session">;
  readonly competencyIds: readonly Id<"competency">[];
  readonly sources: readonly SourceReference[];
  readonly includedEventIds: readonly Id<"event">[];
  readonly inputHash: ContentHash;
  readonly characterBudget: number;
  readonly omittedSources: readonly string[];
}

export interface TutorRequest {
  readonly requestId: string;
  readonly modelId: string;
  readonly mode: SessionMode;
  readonly manifest: ContextManifest;
  readonly messages: readonly { readonly role: "system" | "user" | "assistant"; readonly content: string }[];
  readonly outputSchema?: Readonly<Record<string, unknown>>;
}

export type TutorStreamEvent =
  | { readonly type: "text_delta"; readonly text: string }
  | { readonly type: "complete"; readonly reason: "stop" | "length" }
  | { readonly type: "error"; readonly code: "rate_limit" | "quota" | "network" | "invalid_output" | "provider_unavailable"; readonly retryable: boolean };

export interface ModelProvider {
  readonly id: ProviderId;
  readonly processing: "local" | "cloud" | "mock";
  readonly supportsStructuredOutput: boolean;
  stream(request: TutorRequest, signal: AbortSignal): AsyncIterable<TutorStreamEvent>;
}

export interface EventRepository {
  importBatch(events: readonly LearningEvent[]): Promise<{
    readonly accepted: readonly Id<"event">[];
    readonly duplicates: readonly Id<"event">[];
    readonly conflicts: readonly Id<"event">[];
  }>;
  readAll(): AsyncIterable<LearningEvent>;
}

export interface SnapshotRepository {
  putIfAbsent(snapshot: ResponseSnapshot): Promise<"created" | "duplicate" | "conflict">;
  get(id: Id<"snapshot">): Promise<ResponseSnapshot | undefined>;
}

/** Untrusted model proposals deliberately exclude IDs, provenance and eligibility. */
export interface AssessmentProposal {
  readonly competencyId: string;
  readonly rubricVersion: string;
  readonly result: readonly CriterionResult[];
  readonly confidence: Confidence;
  readonly assistance: Assistance;
}
