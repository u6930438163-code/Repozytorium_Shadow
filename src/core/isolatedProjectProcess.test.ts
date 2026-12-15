import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { createProcessSnapshot, restrictedChildEnvironment } from './isolatedProjectProcess';

test('isolated process receives only a disposable source copy and restricted environment', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'shadow-snapshot-test-'));
  let snap: ReturnType<typeof createProcessSnapshot> | undefined;
  try {
    execFileSync('git', ['init', '-q'], { cwd: root });
    fs.mkdirSync(path.join(root, 'src'));
    fs.mkdirSync(path.join(root, 'data'));
    fs.writeFileSync(path.join(root, 'src', 'main.ts'), 'export const original = 1;');
    fs.writeFileSync(path.join(root, 'data', 'vm-transmission-state.json'), 'PRIVATE');
    fs.writeFileSync(path.join(root, '.env'), 'PRIVATE');
    fs.writeFileSync(path.join(root, 'src', 'secret.ts'), 'const token = "ghp_' + 'X'.repeat(36) + '";');
    fs.symlinkSync(path.join(root, '.env'), path.join(root, 'src', 'link.ts'));
    snap = createProcessSnapshot(root, path.join(root, 'src'));
    assert.equal(snap.cwd, path.join(root, 'src'));
    assert.equal(fs.existsSync(path.join(snap.snapshot, '.env')), false);
    assert.equal(fs.existsSync(path.join(snap.snapshot, '.git')), false);
    assert.equal(fs.existsSync(path.join(snap.snapshot, 'data')), false);
    assert.equal(fs.existsSync(path.join(snap.snapshot, 'src', 'secret.ts')), false);
    assert.equal(fs.existsSync(path.join(snap.snapshot, 'src', 'link.ts')), false);
    const copied = path.join(snap.snapshot, 'src', 'main.ts');
    fs.writeFileSync(copied, 'changed');
    assert.equal(fs.readFileSync(path.join(root, 'src', 'main.ts'), 'utf8'), 'export const original = 1;');
    assert.equal(restrictedChildEnvironment().GITHUB_TOKEN, undefined);
    assert.equal(restrictedChildEnvironment().NODE_OPTIONS, undefined);
  } finally { snap?.cleanup(); fs.rmSync(root, { recursive: true, force: true }); }
});
