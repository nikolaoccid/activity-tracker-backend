/** The one error body every failing request gets. */
export class ErrorResponse {
  /** Stable identifier clients can branch on, e.g. `validation_failed`, `activity_not_found`. */
  code: string;
  message: string;
  /** Field-level problems for validation failures. */
  details?: string[];
  /** Echoes the X-Request-Id header; quote it when reporting a problem. */
  requestId: string;
}
