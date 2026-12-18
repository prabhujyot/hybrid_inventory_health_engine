import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const children = [];
let stopping = false;

function stop(code) {
 if (stopping) return;
 stopping = true;
 process.exitCode = code;
 for (const child of children) {
  if (child.exitCode === null && child.signalCode === null) child.kill('SIGTERM');
 }
}

function launch(name, args) {
 const child = spawn(process.execPath, args, { stdio: 'inherit' });
 children.push(child);
 child.once('error', error => {
  console.error(`[dev] Could not start ${name}: ${error.message}`);
  stop(1);
 });
 child.once('exit', (code, signal) => {
  if (stopping) return;
  console.error(`[dev] ${name} exited (${signal ?? code}). Stopping development services.`);
  stop(code || 1);
 });
}

process.once('SIGINT', () => stop(0));
process.once('SIGTERM', () => stop(0));

launch('dashboard', [require.resolve('next/dist/bin/next'), 'dev', ...process.argv.slice(2)]);
launch('notification worker', ['scripts/worker.js']);
