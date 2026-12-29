// El árbitro: Claude Code avisa de lo que pasa y aquí se decide qué suena.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const SEGUNDOS_PARA_GOL = 20;        // una respuesta de dos segundos no se celebra
const SEGUNDOS_ENTRE_PITIDOS = 30;   // una pregunta puede avisar dos veces: se pita una
const PRUEBAS = /\b(test|tests|build|lint|check|typecheck|tsc|jest|vitest|pytest|playwright)\b/;
// «npm test; echo listo» o «npm test | tail» acaban bien aunque las pruebas fallen: entonces se lee el resultado
const FALLOS = /\bfail [1-9]|(?<!\d)[1-9]\d* (failed|failing)\b|\berror TS\d+|\bnpm (ERR!|error)|\bFound [1-9]\d* errors?\b|\([1-9]\d* errors?,/;

function decide(aviso, partido, ahora) {
  switch (aviso.hook_event_name) {
    case 'UserPromptSubmit':
      partido.saque = ahora;
      partido.revisado = false;
      return null;

    case 'PreToolUse':               // Claude te hace una pregunta
    case 'Notification':             // o lleva un rato esperando tu permiso
      if (ahora - (partido.pitido || 0) < SEGUNDOS_ENTRE_PITIDOS * 1000) return null;
      partido.pitido = ahora;
      return 'silbato';

    case 'PostToolUse':
      if (!FALLOS.test(`${aviso.tool_response?.stdout || ''}\n${aviso.tool_response?.stderr || ''}`)) return null;
      // falls through
    case 'PostToolUseFailure':       // solo pruebas y compilaciones, y una vez por jugada: un grep vacío no es para tanto
      if (aviso.is_interrupt || partido.revisado || !PRUEBAS.test(aviso.tool_input?.command || '')) return null;
      partido.revisado = true;
      return 'var';

    case 'StopFailure':              // se ha cortado: sin conexión, sin límite…
      return 'var';

    case 'Stop':                     // con trabajo aún en marcha, el partido no ha acabado
      if (aviso.background_tasks?.length || !partido.saque) return null;
      return ahora - partido.saque >= SEGUNDOS_PARA_GOL * 1000 ? 'gol' : null;
  }
  return null;
}

function suena(nombre) {
  const wav = path.join(process.env.ARBITRO_SONIDOS || path.join(__dirname, 'sonidos'), nombre + '.wav');
  const ps = `(New-Object Media.SoundPlayer '${wav.replace(/'/g, "''")}').PlaySync()`;
  const reproductores = {
    win32: [['powershell', ['-NoProfile', '-Command', ps]]],
    darwin: [['afplay', [wav]]],
  }[process.platform] || [['paplay', [wav]], ['aplay', ['-q', wav]]];
  // Se prueba uno tras otro. Si no hay ninguno no pasa nada: el árbitro nunca para el trabajo de Claude
  return reproductores.some(([programa, args]) => spawnSync(programa, args, { stdio: 'ignore', windowsHide: true }).status === 0);
}

function main() {
  const aviso = JSON.parse(fs.readFileSync(0, 'utf8'));
  const id = String(aviso.session_id).replace(/[^\w-]/g, '');
  const acta = path.join(process.env.CLAUDE_PLUGIN_DATA || os.tmpdir(), `arbitro-${id}.json`);
  let partido = {};
  try { partido = JSON.parse(fs.readFileSync(acta, 'utf8')); } catch { /* primera jugada: aún no hay acta */ }
  const antes = JSON.stringify(partido);

  const sonido = decide(aviso, partido, Date.now());
  const despues = JSON.stringify(partido);
  if (despues !== antes) {
    fs.mkdirSync(path.dirname(acta), { recursive: true });
    fs.writeFileSync(acta, despues);
  }
  if (sonido) suena(sonido);
}

if (require.main === module) main();
module.exports = { decide };
