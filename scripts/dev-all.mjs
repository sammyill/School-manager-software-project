import { spawn } from 'node:child_process';
import path from 'node:path';

const repoRoot = path.resolve(import.meta.dirname, '..');

const identityPort = process.env.IDENTITY_PORT ?? '4300';
const webPort = process.env.WEB_PORT ?? '4301';
const adminPort = process.env.ADMIN_PORT ?? '4302';

const apiBaseUrl = `http://localhost:${identityPort}/api/v1`;
const webOrigin = `http://localhost:${webPort}`;
const adminOrigin = `http://localhost:${adminPort}`;

console.log('===============================================================');
console.log(' School Manager — Unified Local Development Stack');
console.log('---------------------------------------------------------------');
console.log(` Identity API : ${apiBaseUrl}`);
console.log(` User Portal  : ${webOrigin}   (apps/web)`);
console.log(` Admin Portal : ${adminOrigin}   (apps/admin)`);
console.log('---------------------------------------------------------------');
console.log(' Press Ctrl+C to stop all services cleanly.');
console.log('===============================================================\n');

const services = [
  {
    name: 'identity',
    args: ['--filter', '@school-manager/identity', 'dev'],
    env: {
      PORT: identityPort,
      CORS_ALLOWED_ORIGINS: `${webOrigin},${adminOrigin}`,
    },
  },
  {
    name: 'web',
    args: [
      '--filter',
      '@school-manager/web',
      'exec',
      'vite',
      '--port',
      webPort,
      '--strictPort',
    ],
    env: {
      VITE_API_BASE_URL: apiBaseUrl,
    },
  },
  {
    name: 'admin',
    args: [
      '--filter',
      '@school-manager/admin',
      'exec',
      'vite',
      '--port',
      adminPort,
      '--strictPort',
    ],
    env: {
      VITE_API_BASE_URL: apiBaseUrl,
    },
  },
];

function pipePrefixed(stream, prefix, target) {
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      target.write(`[${prefix}] ${line}\n`);
    }
  });
  stream.on('end', () => {
    if (buffer.length > 0) {
      target.write(`[${prefix}] ${buffer}\n`);
    }
  });
}

const children = [];
let shuttingDown = false;

function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log('\nStopping all School Manager dev services...');

  for (const child of children) {
    if (!child.pid || child.killed) continue;
    if (process.platform === 'win32') {
      spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], {
        stdio: 'ignore',
      });
    } else {
      child.kill('SIGTERM');
    }
  }

  setTimeout(() => process.exit(exitCode), 400);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

const isWindows = process.platform === 'win32';
const command = isWindows ? process.env.ComSpec ?? 'cmd.exe' : 'pnpm';

for (const svc of services) {
  const spawnArgs = isWindows ? ['/d', '/s', '/c', 'pnpm', ...svc.args] : svc.args;
  const child = spawn(command, spawnArgs, {
    cwd: repoRoot,
    env: { ...process.env, ...svc.env },
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: false,
  });

  pipePrefixed(child.stdout, svc.name, process.stdout);
  pipePrefixed(child.stderr, svc.name, process.stderr);

  child.on('exit', (code) => {
    if (!shuttingDown) {
      console.error(
        `[${svc.name}] exited unexpectedly with code ${String(code)}. Stopping stack.`,
      );
      shutdown(code ?? 1);
    }
  });

  children.push(child);
}
