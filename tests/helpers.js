// Test helpers: start the real server on a temporary database and talk to it over HTTP.
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Database = require('better-sqlite3');

const ROOT = path.join(__dirname, '..');
let nextPort = 4100 + Math.floor(Math.random() * 800);

// Starts src/server.js as a separate process. Reuse dataDir to test persistence across restarts.
async function startServer(dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bookhub-test-'))) {
  const port = nextPort++;
  const child = spawn(process.execPath, ['src/server.js'], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), DATA_DIR: dataDir, SESSION_SECRET: 'test-only-secret' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Server did not start in time')), 10000);
    child.stdout.on('data', chunk => { if (String(chunk).includes('running at')) { clearTimeout(timer); resolve(); } });
    child.on('exit', code => { clearTimeout(timer); reject(new Error(`Server exited early with code ${code}`)); });
  });
  const stop = () => new Promise(resolve => { child.removeAllListeners('exit'); child.once('exit', resolve); child.kill(); });
  return { base: `http://localhost:${port}`, dataDir, stop };
}

// A browser-like client: keeps its own session cookie and CSRF token.
function client(base) {
  let cookie = '';
  let csrf = '';
  async function call(method, url, body, { withCsrf = true } = {}) {
    const headers = {};
    if (cookie) headers.cookie = cookie;
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (withCsrf && method !== 'GET') headers['x-csrf-token'] = csrf;
    const res = await fetch(base + url, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    const data = await res.json().catch(() => ({}));
    if (data.csrfToken) csrf = data.csrfToken;
    return { status: res.status, data };
  }
  return {
    call,
    get: url => call('GET', url),
    post: (url, body, opts) => call('POST', url, body, opts),
    put: (url, body, opts) => call('PUT', url, body, opts),
    patch: (url, body, opts) => call('PATCH', url, body, opts),
    del: (url, opts) => call('DELETE', url, undefined, opts),
    async login(email, password) { await this.get('/api/bootstrap'); return this.post('/api/auth/login', { email, password }); }
  };
}

// Reads the stored data directly, so tests check the real outcome, not only the HTTP status.
function query(dataDir, sql, ...params) {
  const db = new Database(path.join(dataDir, 'book-exchange.db'), { readonly: true });
  try { return db.prepare(sql).all(...params); } finally { db.close(); }
}

const ACCOUNTS = {
  admin: ['admin@bookhub.test', 'Admin123!'],
  sara: ['sara@bookhub.test', 'Sara123!'],
  omar: ['omar@bookhub.test', 'Omar123!']
};
const validBook = (overrides = {}) => ({ title: 'Test Driven Development', author: 'Kent Beck', category: 'Technology', book_condition: 'Good', description: 'A short book about writing tests first.', ...overrides });

module.exports = { startServer, client, query, ACCOUNTS, validBook };
