const assert = require('node:assert/strict');
const net = require('node:net');
const {once} = require('node:events');
const {test} = require('node:test');
const {withBridge} = require('./test-bridge.cjs');

test('the child owns its ephemeral port even when the default port is occupied', async () => {
  const listener = net.createServer(socket => socket.destroy());
  try {
    const listening = once(listener, 'listening');
    listener.listen(8765, '127.0.0.1');
    try { await listening; } catch (error) {
      if (error.code !== 'EADDRINUSE') throw error;
    }
    await withBridge(async origin => {
      assert.notEqual(new URL(origin).port, '8765');
      const response = await fetch(origin + '/');
      assert.match(await response.text(), /data-local-bridge="true"/);
    });
  } finally {
    if (listener.listening) await new Promise(resolve => listener.close(resolve));
  }
});

test('missing Python and early child exit both fail', async () => {
  const previous = process.env.PYTHON;
  try {
    process.env.PYTHON = 'unavailable-hibiya-test-interpreter';
    await assert.rejects(withBridge(() => assert.fail('unexpected ready')), /ENOENT/);
    process.env.PYTHON = process.execPath;
    await assert.rejects(withBridge(() => assert.fail('unexpected ready')), /Bridge exited/);
  } finally {
    if (previous === undefined) delete process.env.PYTHON;
    else process.env.PYTHON = previous;
  }
});
