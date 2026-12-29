const test = require('node:test');
const assert = require('node:assert');
const { decide } = require('../arbitro.js');

const s = (n) => n * 1000;
const falla = (command) => ({ hook_event_name: 'PostToolUseFailure', tool_input: { command } });

test('gol solo si la jugada ha sido larga', () => {
  const p = {};
  decide({ hook_event_name: 'UserPromptSubmit' }, p, s(100));
  assert.equal(decide({ hook_event_name: 'Stop' }, p, s(105)), null);
  assert.equal(decide({ hook_event_name: 'Stop' }, p, s(125)), 'gol');
});

test('sin gol mientras quede trabajo en marcha', () => {
  const p = { saque: s(10) };
  assert.equal(decide({ hook_event_name: 'Stop', background_tasks: [{ id: 'a' }] }, p, s(90)), null);
  assert.equal(decide({ hook_event_name: 'Stop', background_tasks: [] }, p, s(90)), 'gol');
});

test('una pregunta que avisa dos veces pita una', () => {
  const p = {};
  assert.equal(decide({ hook_event_name: 'PreToolUse' }, p, s(100)), 'silbato');
  assert.equal(decide({ hook_event_name: 'Notification' }, p, s(106)), null);
  assert.equal(decide({ hook_event_name: 'Notification' }, p, s(140)), 'silbato');
});

test('VAR cuando fallan las pruebas, una vez por jugada', () => {
  const p = {};
  assert.equal(decide(falla('grep hola archivo.txt'), p, s(1)), null);
  assert.equal(decide(falla('npm test'), p, s(2)), 'var');
  assert.equal(decide(falla('npm run build'), p, s(3)), null);
  decide({ hook_event_name: 'UserPromptSubmit' }, p, s(9));
  assert.equal(decide(falla('npm run build'), p, s(10)), 'var');
  assert.equal(decide({ ...falla('npm test'), is_interrupt: true }, {}, s(1)), null);
});

test('VAR aunque el comando acabe bien, si el resultado dice que algo falla', () => {
  const acaba = (command, stdout, stderr = '') =>
    decide({ hook_event_name: 'PostToolUse', tool_input: { command }, tool_response: { stdout, stderr } }, {}, s(1));
  assert.equal(acaba('node --test; echo "exit=$?"', 'ℹ pass 0\nℹ fail 1\nexit=1'), 'var');
  assert.equal(acaba('npx vitest run | tail', ' Tests  10 failed | 3 passed (13)'), 'var');
  assert.equal(acaba('npx tsc; true', "a.ts(1,7): error TS2322: Type 'string'"), 'var');
  assert.equal(acaba('npm run build | tail', '', 'npm error code ELIFECYCLE'), 'var');
  assert.equal(acaba('node --test', 'ℹ pass 10\nℹ fail 0'), null);
  assert.equal(acaba('pytest', '12 passed, 0 failed'), null);
  assert.equal(acaba('cat notas.txt', '3 failed'), null);
});

test('VAR si la jugada se corta, y silencio con lo que no conoce', () => {
  assert.equal(decide({ hook_event_name: 'StopFailure', error: 'rate_limit' }, {}, s(1)), 'var');
  assert.equal(decide({ hook_event_name: 'SessionEnd' }, {}, s(1)), null);
});
