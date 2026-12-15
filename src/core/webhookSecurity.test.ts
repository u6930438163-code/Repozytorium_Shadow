import assert from 'node:assert/strict';
import test from 'node:test';
import crypto from 'node:crypto';
import { verifyGithubWebhookSignature, WebhookReplayGuard } from './webhookSecurity';
test('validates exact signed bytes and denies missing, modified, malformed or weak secrets', () => {
  const secret = 'fixture-'.repeat(6);
  const buffer = Buffer.from('{"ref":"refs/heads/main"}');
  const signature = 'sha256=' + crypto.createHmac('sha256', secret).update(buffer).digest('hex');
  assert.equal(verifyGithubWebhookSignature(buffer, signature, secret), true);
  assert.equal(verifyGithubWebhookSignature(undefined, signature, secret), false);
  assert.equal(verifyGithubWebhookSignature(Buffer.from(buffer.toString() + ' '), signature, secret), false);
  assert.equal(verifyGithubWebhookSignature(buffer, signature, 'weak'), false);
  assert.equal(verifyGithubWebhookSignature(buffer, 'sha256=ZZ', secret), false);
});
test('replays are rejected and saturation fails closed, with bounded expiry', () => {
  const replay = new WebhookReplayGuard(2, 1000);
  assert.equal(replay.accept('signed-a', 0), true);
  assert.equal(replay.accept('signed-a', 5), false);
  assert.equal(replay.accept('signed-b', 10), true);
  assert.equal(replay.accept('signed-c', 11), false);
  assert.equal(replay.accept('signed-c', 1002), true);
  assert.equal(replay.accept('signed-b', 1003), false);
});
