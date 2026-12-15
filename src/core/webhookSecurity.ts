import crypto from 'node:crypto';

export function verifyGithubWebhookSignature(rawBody: Buffer | undefined, signature: string, secret: string): boolean {
  if (!rawBody || !rawBody.length || secret.length < 32 || !/^sha256=[a-f0-9]{64}$/.test(signature)) return false;
  const actual = Buffer.from(signature.slice(7), 'hex');
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest();
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

// HMAC fingerprints are derived from the signed body, not the unsigned delivery header.
// Bounded and fail closed on saturation; duplicate attempts are never re-executed.
export class WebhookReplayGuard {
  private entries = new Map<string, number>();
  constructor(private readonly capacity = 4096, private readonly ttlMs = 24 * 60 * 60 * 1000) {}
  accept(fingerprint: string, now = Date.now()): boolean {
    for (const [key, expires] of this.entries) if (expires <= now) this.entries.delete(key);
    if (this.entries.has(fingerprint) || this.entries.size >= this.capacity) return false;
    this.entries.set(fingerprint, now + this.ttlMs);
    return true;
  }
}
