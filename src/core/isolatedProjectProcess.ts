import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';

export function restrictedChildEnvironment(): NodeJS.ProcessEnv {
  return {
    PATH: '/usr/local/bin:/usr/bin:/bin',
    LANG: 'C.UTF-8',
    LC_ALL: 'C.UTF-8',
    HOME: '/nonexistent',
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_OPTIONAL_LOCKS: '0',
  };
}

function allowedSourceFile(relative: string): boolean {
  if (relative.startsWith('/') || relative.includes('\\') || relative.split('/').some(s => !s || s === '.' || s === '..' || s.startsWith('.'))) return false;
  if (['package.json', 'bun.lock', 'tsconfig.json', 'vite.config.ts', 'index.html', 'server.ts', 'README.md', 'metadata.json'].includes(relative)) return true;
  if (/^linux_shadow_si_vm\/.*\.(?:json|conf)$/i.test(relative)) return false;
  return /^(src|public|scripts|docs|linux_shadow_si_vm)\//.test(relative)
    && !/(?:^|\/)(?:data|encrypted_vault|credentials(?:\.json)?|secrets(?:\.json)?|[^/]*\.pem|[^/]*\.key|id_rsa|id_ed25519)(?:\/|$)/i.test(relative);
}

/** Snapshot a bounded set of project source files. Never mount the live private runtime, home or Git metadata. */
export function createProcessSnapshot(workspaceRoot: string, requestedCwd = workspaceRoot) {
  const root = fs.realpathSync(workspaceRoot);
  const snapshot = fs.mkdtempSync(path.join(os.tmpdir(), 'shadow-process-'));
  const cleanup = () => fs.rmSync(snapshot, { recursive: true, force: true });
  try {
    const source = execFileSync('/usr/bin/git', ['-c', 'core.fsmonitor=false', 'ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
      cwd: root, env: restrictedChildEnvironment(), timeout: 5000, maxBuffer: 8 * 1024 * 1024, encoding: 'utf8',
    }).split('\0').filter(Boolean);
    let bytes = 0;
    for (const relative of new Set(source)) {
      if (!allowedSourceFile(relative)) continue;
      const full = path.join(root, relative);
      let stat: fs.Stats;
      try { stat = fs.lstatSync(full); } catch { continue; }
      if (!stat.isFile() || stat.nlink !== 1 || stat.size > 5 * 1024 * 1024 || fs.realpathSync(full) !== full) continue;
      const data = fs.readFileSync(full);
      if (!data.includes(0) && /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----|\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}\b|\bgithub_pat_[A-Za-z0-9_]{40,}\b|\bAIza[0-9A-Za-z_-]{35}\b|\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}\b/.test(data.toString('utf8'))) continue;
      bytes += data.length;
      if (bytes > 150 * 1024 * 1024) throw new Error('Project snapshot exceeds size limit.');
      const dest = path.join(snapshot, relative);
      fs.mkdirSync(path.dirname(dest), { recursive: true, mode: 0o700 });
      fs.writeFileSync(dest, data, { mode: (stat.mode & 0o100) | 0o600 });
    }
    const dependencies = path.join(root, 'node_modules');
    const hasDependencies = fs.existsSync(dependencies) && fs.lstatSync(dependencies).isDirectory() && fs.realpathSync(dependencies) === dependencies;
    if (hasDependencies) fs.mkdirSync(path.join(snapshot, 'node_modules'), { mode: 0o700 });
    const relativeCwd = path.relative(root, path.resolve(requestedCwd));
    const candidate = path.join(snapshot, relativeCwd);
    const validCwd = !relativeCwd.startsWith('..') && !path.isAbsolute(relativeCwd) && fs.existsSync(candidate) && fs.statSync(candidate).isDirectory();
    return { snapshot, workspaceRoot: root, cwd: validCwd ? path.join(root, relativeCwd) : root, hasDependencies, cleanup };
  } catch (e) { cleanup(); throw e; }
}

export function prepareIsolatedProjectProcess(workspaceRoot: string, requestedCwd: string, command: string, commandArgs: string[]) {
  if (process.platform !== 'linux' || !fs.existsSync('/usr/bin/bwrap')) throw new Error('Brak bubblewrap — odmowa uruchomienia niezabezpieczonego procesu.');
  const project = createProcessSnapshot(workspaceRoot, requestedCwd);
  const args = ['--unshare-all', '--die-with-parent', '--new-session', '--cap-drop', 'ALL',
    '--clearenv', '--setenv', 'PATH', '/usr/local/bin:/usr/bin:/bin', '--setenv', 'HOME', '/home/shadow',
    '--setenv', 'LANG', 'C.UTF-8', '--setenv', 'USER', 'shadow', '--setenv', 'NPM_CONFIG_OFFLINE', 'true',
    '--ro-bind', '/usr', '/usr', '--ro-bind-try', '/bin', '/bin', '--ro-bind-try', '/lib', '/lib',
    '--ro-bind-try', '/lib64', '/lib64', '--ro-bind-try', '/sbin', '/sbin',
    '--dev', '/dev', '--proc', '/proc', '--tmpfs', '/tmp', '--dir', '/home/shadow',
    '--bind', project.snapshot, project.workspaceRoot];
  if (project.hasDependencies) args.push('--ro-bind', path.join(project.workspaceRoot, 'node_modules'), path.join(project.workspaceRoot, 'node_modules'));
  args.push('--chdir', project.cwd, '--', command, ...commandArgs);
  return { executable: '/usr/bin/bwrap', args, cleanup: project.cleanup };
}
