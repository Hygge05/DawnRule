const {spawn} = require('node:child_process');
const {once} = require('node:events');
const readline = require('node:readline');
const path = require('node:path');
const assert = require('node:assert/strict');

async function withBridge(test) {
  const env = {...process.env, PYTHONIOENCODING:'utf-8'};
  for (const key of ['OPENAI_API_KEY','ANTHROPIC_API_KEY','GEMINI_API_KEY','HIBIYA_CUSTOM_KEY','HIBIYA_CUSTOM_BASE']) {
    delete env[key];
  }
  const child = spawn(env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3'),
    ['-u','model-lab/server.py','--port','0','--no-browser'], {
      cwd:path.resolve(__dirname,'..'), env, stdio:['pipe','pipe','pipe'], windowsHide:true
    });
  child.stdin.end();
  const closed = once(child,'close').catch(() => {});
  const lines = readline.createInterface({input:child.stdout});
  let log = '';
  child.stderr.on('data', data => { log += data.toString(); });
  const died = new Promise((_, reject) => {
    child.once('error', reject);
    child.once('exit', (code, signal) => reject(new Error('Bridge exited (' + (code ?? signal) + ')\n' + log)));
  });
  let timer;
  try {
    const origin = await Promise.race([died, new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error('Bridge startup timed out\n' + log)), 15000);
      lines.on('line', line => {
        log += line + '\n';
        const match = /^Open (http:\/\/127\.0\.0\.1:\d+)\/$/.exec(line);
        if (match) resolve(match[1]);
      });
    })]);
    clearTimeout(timer);
    const response = await fetch(origin + '/api/status', {signal:AbortSignal.timeout(5000)});
    assert.equal(response.status, 200);
    assert.equal((await response.json()).pid, child.pid, 'Unexpected bridge process');
    return await Promise.race([test(origin), died]);
  } finally {
    clearTimeout(timer);
    lines.close();
    if (child.exitCode === null && child.signalCode === null && child.pid) child.kill();
    await closed;
  }
}
module.exports = {withBridge};
