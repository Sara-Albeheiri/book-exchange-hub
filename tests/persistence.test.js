// Persistence: data saved before a server restart must still be there afterwards.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, client, ACCOUNTS, validBook } = require('./helpers');

test('a new listing survives a normal server restart', async () => {
  const first = await startServer();
  const sara = client(first.base);
  await sara.login(...ACCOUNTS.sara);
  const created = await sara.post('/api/books', validBook({ title: 'Survives Restart' }));
  assert.equal(created.status, 201);
  await first.stop();

  const second = await startServer(first.dataDir); // same database folder, new process
  try {
    const r = await client(second.base).get('/api/books?q=Survives');
    assert.equal(r.status, 200);
    assert.deepEqual(r.data.books.map(b => b.title), ['Survives Restart']);
  } finally {
    await second.stop();
  }
});
