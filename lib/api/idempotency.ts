/**
 * Idempotency keys (TASK-F1000): a write the backend marks idempotent, such as taking in an
 * objection, needs an `Idempotency-Key` header. Make one key per operation and keep it for that
 * operation's retries, so a repeat returns the first answer instead of doing it twice.
 */
export function newIdempotencyKey(): string {
  return crypto.randomUUID()
}

export function idempotencyHeader(key: string): { "Idempotency-Key": string } {
  return { "Idempotency-Key": key }
}
