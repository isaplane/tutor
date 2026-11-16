import { z } from 'zod';
import { planningStreamDiagnosticSchema } from '../providers/subscription-stream-diagnostic';
import { SUBSCRIPTION_REMOTE_CODES } from '../providers/subscription-response-stream';

/** Fixed diagnostic vocabulary only. Arbitrary error messages, payloads, paths,
 * credentials and account/request identities never belong in this record. */
export const planningFailureCodeSchema = z.enum([
  'unknown', 'planning_cancelled', 'planning_context_stale', 'planning_context_count',
  'planning_completion_refused', 'planning_output_refused', 'planning_output_bounds',
  'planning_unit_identity_changed', 'planning_history_refused', 'planning_subscription_selection_refused',
  'study_catalog_incomplete', 'study_definition_unavailable', 'study_definition_conflict',
  'study_definition_exists', 'study_definition_stale', 'study_graph_bounds', 'study_graph_refused',
  'study_prerequisite_scope', 'study_dependency_bounds', 'study_source_stale', 'study_input_stale',
  'study_area_inactive', 'subscription_inference_blocked', 'subscription_request_refused',
  'subscription_request_in_progress', 'subscription_tls_required', 'subscription_credential_refused',
  'subscription_cancelled', 'subscription_cleanup_failed', 'subscription_http_timeout',
  'subscription_http_redirect_refused', 'subscription_http_response_bounds', 'subscription_http_empty',
  'subscription_http_rejected', 'subscription_http_failed', 'subscription_draft_write_failed',
  'subscription_stream_interrupted', 'subscription_stream_protocol', 'subscription_stream_encoding',
  'subscription_event_bounds', 'subscription_output_bounds', 'subscription_invalid_output',
  'subscription_unexpected_capability', 'subscription_metadata_refused', 'subscription_metadata_identity',
  'subscription_model_mismatch', 'subscription_verification_required', 'subscription_guardian_review_required',
  'subscription_storage_refused', 'subscription_remote_error', 'subscription_response_incomplete',
  'subscription_refused', 'oauth_access_expired', 'oauth_model_catalog_expired', 'oauth_selected_model_required',
  'oauth_cleanup_failed', 'oauth_response_failed', 'oauth_cancelled', 'oauth_operation_failed',
  'oauth_planning_binding_refused', 'oauth_session_binding_refused', 'oauth_session_missing', 'oauth_session_refused',
  'oauth_registration_mismatch', 'oauth_reauthorization_required', 'oauth_operation_in_progress',
  'credential_commit_cleanup_failed', 'credential_commit_uncertain', 'credential_lock_changed',
  'credential_lock_cleanup_failed', 'credential_pending_cleanup_failed', 'credential_file_changed',
  'credential_file_refused', 'credential_host_changed', 'credential_context_mismatch', 'credential_id_refused',
  'credential_plaintext_refused', 'credential_record_limit', 'credential_record_missing', 'credential_record_refused',
  'credential_revision_changed', 'credential_revision_refused', 'credential_root_overlap', 'credential_root_refused',
  'credential_store_busy', 'credential_store_failed', 'credential_transaction_inactive', 'credential_value_bounds',
  'credential_acl_path_refused', 'credential_acl_failed', 'local_protection_cleanup_failed', 'local_protection_failed',
  'local_protection_input_bounds', 'local_protection_invalid_output', 'local_protection_start_failed',
]);
export const planningDiagnosticSchema = z.strictObject({
  version: z.literal('study.planning-diagnostic.v1'),
  stage: z.enum(['checkpoint', 'provider', 'completion', 'normalization', 'context', 'graph', 'validation_storage']),
  code: planningFailureCodeSchema,
  transport: z.strictObject({
    httpStatus: z.number().int().min(100).max(599).nullable(),
    contentType: z.enum(['event_stream', 'json', 'html', 'other', 'missing']).nullable(),
    receivedBytes: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
    bodyShape: z.enum(['stream', 'error', 'detail', 'other', 'non_json']).nullable(),
    remoteCode: z.string().refine(value => SUBSCRIPTION_REMOTE_CODES.has(value)).nullable(),
    stream: planningStreamDiagnosticSchema.optional(),
  }).optional(),
});
export type PlanningDiagnostic = z.infer<typeof planningDiagnosticSchema>;
