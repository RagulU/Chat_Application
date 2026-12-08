import { spawn } from 'node:child_process';
import process from 'node:process';

const ports = [5173, 5174, 5175];
const children = [];

for (const port of ports) {
  const child = spawn('npx', ['vite', '--port', String(port), '--host'], {
    stdio: 'inherit',
    shell: true,
  });
  children.push(child);
}

const shutdown = () => {
  for (const child of children) {
    if (!child.killed) {
      child.kill();
    }
  }
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
