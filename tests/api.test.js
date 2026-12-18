// End-to-end API tests: each test sends real HTTP requests to the running server
// and then checks the stored data in SQLite, not only the status code.
const { test, before, after, describe } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, client, query, ACCOUNTS, validBook } = require('./helpers');

let server;
before(async () => { server = await startServer(); });
after(async () => { await server.stop(); });

const as = async who => { const c = client(server.base); const r = await c.login(...ACCOUNTS[who]); assert.equal(r.status, 200); return c; };
const countBooks = () => query(server.dataDir, 'SELECT COUNT(*) AS n FROM books')[0].n;

describe('J1 – browse or discover', () => {
  test('catalog lists available books (positive)', async () => {
    const r = await client(server.base).get('/api/books');
    assert.equal(r.status, 200);
    assert.ok(r.data.books.length >= 4);
    assert.ok(r.data.books.every(b => b.status === 'available'));
  });
  test('search by title or author returns only matches', async () => {
    const r = await client(server.base).get('/api/books?q=coelho');
    assert.deepEqual(r.data.books.map(b => b.title), ['The Alchemist']);
  });
  test('category filter returns only that category', async () => {
    const r = await client(server.base).get('/api/books?category=Technology');
    assert.ok(r.data.books.length > 0);
    assert.ok(r.data.books.every(b => b.category === 'Technology'));
  });
  test('unknown book id returns 404 (negative)', async () => {
    const r = await client(server.base).get('/api/books/99999');
    assert.equal(r.status, 404);
  });
});

describe('J2 – create or submit', () => {
  test('valid listing returns 201 and is stored in the database (positive)', async () => {
    const sara = await as('sara');
    const r = await sara.post('/api/books', validBook({ title: '  Refactoring  ' }));
    assert.equal(r.status, 201);
    const [row] = query(server.dataDir, 'SELECT * FROM books WHERE id=?', r.data.book.id);
    assert.equal(row.title, 'Refactoring'); // trimmed by server validation
    assert.equal(row.status, 'available');
  });
  test('invalid listing returns 400 and inserts no row (negative)', async () => {
    const sara = await as('sara');
    const beforeCount = countBooks();
    const r = await sara.post('/api/books', { title: '', author: 'A', category: 'Cooking', book_condition: 'Broken', description: 'short' });
    assert.equal(r.status, 400);
    assert.ok(r.data.fields.title && r.data.fields.category && r.data.fields.book_condition && r.data.fields.description);
    assert.equal(countBooks(), beforeCount);
  });
  test('creating a listing without signing in returns 401', async () => {
    const guest = client(server.base);
    await guest.get('/api/bootstrap');
    const r = await guest.post('/api/books', validBook());
    assert.equal(r.status, 401);
  });
  test('duplicate registration email returns 409 and creates no second user', async () => {
    const guest = client(server.base);
    await guest.get('/api/bootstrap');
    const r = await guest.post('/api/auth/register', { name: 'Copy', email: 'SARA@bookhub.test', password: 'password123' });
    assert.equal(r.status, 409);
    assert.equal(query(server.dataDir, "SELECT COUNT(*) AS n FROM users WHERE email='sara@bookhub.test'")[0].n, 1);
  });
  test('owner can update and delete their own listing (CRUD)', async () => {
    const sara = await as('sara');
    const { data } = await sara.post('/api/books', validBook({ title: 'Temporary Listing' }));
    const upd = await sara.put(`/api/books/${data.book.id}`, validBook({ title: 'Edited Listing' }));
    assert.equal(upd.status, 200);
    assert.equal(query(server.dataDir, 'SELECT title FROM books WHERE id=?', data.book.id)[0].title, 'Edited Listing');
    const del = await sara.del(`/api/books/${data.book.id}`);
    assert.equal(del.status, 200);
    assert.equal(query(server.dataDir, 'SELECT COUNT(*) AS n FROM books WHERE id=?', data.book.id)[0].n, 0);
  });
});

describe('J3 – review or update (business rules)', () => {
  test('a user cannot request their own book (400, no row)', async () => {
    const sara = await as('sara');
    const r = await sara.post('/api/requests', { bookId: 1 });
    assert.equal(r.status, 400);
    assert.equal(query(server.dataDir, 'SELECT COUNT(*) AS n FROM exchange_requests WHERE book_id=1 AND requester_id=2')[0].n, 0);
  });
  test('requesting the same book twice returns 409', async () => {
    const omar = await as('omar');
    assert.equal((await omar.post('/api/requests', { bookId: 2 })).status, 201);
    assert.equal((await omar.post('/api/requests', { bookId: 2 })).status, 409);
  });
  test('accepting one request reserves the book and declines competing requests', async () => {
    const sara = await as('sara');
    const { data: created } = await sara.post('/api/books', validBook({ title: 'Popular Book' }));
    const bookId = created.book.id;
    const omar = await as('omar');
    const admin = await as('admin');
    const first = await omar.post('/api/requests', { bookId });
    const second = await admin.post('/api/requests', { bookId });
    const r = await sara.patch(`/api/requests/${first.data.request.id}`, { status: 'accepted' });
    assert.equal(r.status, 200);
    assert.equal(query(server.dataDir, 'SELECT status FROM books WHERE id=?', bookId)[0].status, 'reserved');
    assert.equal(query(server.dataDir, 'SELECT status FROM exchange_requests WHERE id=?', second.data.request.id)[0].status, 'declined');
    // Completing the accepted exchange marks the book exchanged.
    const done = await sara.patch(`/api/requests/${first.data.request.id}`, { status: 'completed' });
    assert.equal(done.status, 200);
    assert.equal(query(server.dataDir, 'SELECT status FROM books WHERE id=?', bookId)[0].status, 'exchanged');
    // An exchanged book disappears from the catalog and cannot be requested again.
    const catalog = await client(server.base).get('/api/books');
    assert.ok(!catalog.data.books.some(b => b.id === bookId));
    // Admin moderation cannot turn an exchanged book back into an available one.
    const restore = await admin.patch(`/api/admin/books/${bookId}/status`, { status: 'available' });
    assert.equal(restore.status, 409);
    assert.equal(query(server.dataDir, 'SELECT status FROM books WHERE id=?', bookId)[0].status, 'exchanged');
  });
  test('a completed request cannot be accepted again (409)', async () => {
    const [done] = query(server.dataDir, "SELECT id FROM exchange_requests WHERE status='completed' LIMIT 1");
    const sara = await as('sara');
    const r = await sara.patch(`/api/requests/${done.id}`, { status: 'accepted' });
    assert.equal(r.status, 409);
  });
  test('an unknown status value returns 400', async () => {
    const sara = await as('sara');
    const r = await sara.patch('/api/requests/1', { status: 'banana' });
    assert.equal(r.status, 400);
  });
  test('the requester cannot accept their own request (403)', async () => {
    const omar = await as('omar');
    const [own] = query(server.dataDir, "SELECT id FROM exchange_requests WHERE requester_id=3 AND status='pending' LIMIT 1");
    const r = await omar.patch(`/api/requests/${own.id}`, { status: 'accepted' });
    assert.equal(r.status, 403);
    assert.equal(query(server.dataDir, 'SELECT status FROM exchange_requests WHERE id=?', own.id)[0].status, 'pending');
  });
});

describe('Security controls', () => {
  test('a write request without the CSRF token is rejected (403) and changes nothing', async () => {
    const sara = await as('sara');
    const beforeCount = countBooks();
    const r = await sara.post('/api/books', validBook(), { withCsrf: false });
    assert.equal(r.status, 403);
    assert.equal(countBooks(), beforeCount);
  });
  test("a user cannot edit another user's listing (403, row unchanged)", async () => {
    const omar = await as('omar');
    const r = await omar.put('/api/books/1', validBook({ title: 'Hacked' }));
    assert.equal(r.status, 403);
    assert.equal(query(server.dataDir, 'SELECT title FROM books WHERE id=1')[0].title, 'The Alchemist');
  });
  test("a user cannot delete another user's listing (403, row remains)", async () => {
    const omar = await as('omar');
    const r = await omar.del('/api/books/1');
    assert.equal(r.status, 403);
    assert.equal(query(server.dataDir, 'SELECT COUNT(*) AS n FROM books WHERE id=1')[0].n, 1);
  });
  test('a regular user cannot open admin endpoints (403)', async () => {
    const omar = await as('omar');
    assert.equal((await omar.get('/api/admin/overview')).status, 403);
  });
  test('wrong password returns 401 and passwords are stored only as hashes', async () => {
    const guest = client(server.base);
    const r = await guest.login('sara@bookhub.test', 'wrong-password');
    assert.equal(r.status, 401);
    const [row] = query(server.dataDir, "SELECT password_hash FROM users WHERE email='sara@bookhub.test'");
    assert.notEqual(row.password_hash, 'Sara123!');
    assert.match(row.password_hash, /^\$2[aby]\$/);
  });
  test('SQL injection text in search is treated as plain text', async () => {
    const r = await client(server.base).get(`/api/books?q=${encodeURIComponent("' OR 1=1 --")}`);
    assert.equal(r.status, 200);
    assert.equal(r.data.books.length, 0);
  });
  test('security headers are sent (Helmet)', async () => {
    const res = await fetch(server.base + '/');
    assert.ok(res.headers.get('content-security-policy'));
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-powered-by'), null);
  });
});
