import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const runtime = fs.readFileSync(new URL('../www/coding-agent.js', import.meta.url), 'utf8');
const modelAdapter = fs.readFileSync(new URL('../www/app.js', import.meta.url), 'utf8');

test('coding agent exposes guarded plan/tool/review loop and bounded tools', () => {
  for (const name of ['list_files','read_file','search_files','propose_write','propose_delete','create_folder','run_project_command']) {
    assert.ok(runtime.includes(`'${name}'`), `missing tool ${name}`);
  }
  assert.match(runtime, /round<12/);
  assert.match(runtime, /writeCount > 10/);
  assert.match(runtime, /confirm\(/);
  assert.match(runtime, /decision:'accept'/);
  assert.match(runtime, /decision:'reject'/);
  assert.match(runtime, /agentAbort\.abort\(\)/);
});

test('coding agent model adapter has timeout, tool calls and usage accounting', () => {
  assert.match(modelAdapter, /window\.ModelKopruCodingModel/);
  assert.match(modelAdapter, /tool_choice: 'auto'/);
  assert.match(modelAdapter, /90000/);
  assert.match(modelAdapter, /p\.usage\.totalRequests/);
});
