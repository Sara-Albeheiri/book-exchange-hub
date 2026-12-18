const config = require('./config');
const express = require('express');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);
const bcrypt = require('bcryptjs');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const crypto = require('node:crypto');
const path = require('node:path');
const db = require('./db');
const { validateBook, validateRegistration, CATEGORIES, CONDITIONS } = require('./validation');
require('./seed');

const app = express();
const PORT = config.port;
const isProduction = config.isProduction;
if (isProduction && !process.env.SESSION_SECRET) { console.error('SESSION_SECRET must be set in production.'); process.exit(1); }
app.disable('x-powered-by');
app.use(helmet({ contentSecurityPolicy: { directives: { defaultSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'], fontSrc: ["'self'", 'https://fonts.gstatic.com'], imgSrc: ["'self'", 'data:'], scriptSrc: ["'self'"], connectSrc: ["'self'"] } } }));
app.use(express.json({ limit: '30kb' }));
app.use(express.urlencoded({ extended: false, limit: '30kb' }));
app.use(session({
  store: new SQLiteStore({ db: 'sessions.db', dir: config.dataDir }),
  name: 'bookhub.sid', secret: config.sessionSecret,
  resave: false, saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'strict', secure: isProduction, maxAge: 1000 * 60 * 60 * 8 }
}));
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false }));
app.use(express.static(path.join(__dirname, '..', 'public')));

const asyncRoute = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const requireAuth = (req, res, next) => req.session.user ? next() : res.status(401).json({ error: 'Please sign in to continue.' });
const requireAdmin = (req, res, next) => req.session.user?.role === 'admin' ? next() : res.status(403).json({ error: 'Administrator access required.' });
const csrf = (req, res, next) => {
  if (['GET','HEAD','OPTIONS'].includes(req.method)) return next();
  const origin = req.get('origin');
  if (origin) {
    try { if (new URL(origin).host !== req.get('host')) return res.status(403).json({ error: 'Request origin was not accepted.' }); }
    catch { return res.status(403).json({ error: 'Invalid request origin.' }); }
  }
  if (!req.session.csrfToken || req.get('x-csrf-token') !== req.session.csrfToken) return res.status(403).json({ error: 'Security token missing or expired. Refresh the page and try again.' });
  next();
};
app.use('/api', csrf);
const publicUser = u => ({ id: u.id, name: u.name, email: u.email, role: u.role });
const bookSelect = `SELECT b.*, u.name AS owner_name FROM books b JOIN users u ON u.id=b.owner_id`;

app.get('/api/bootstrap', (req, res) => {
  if (!req.session.csrfToken) req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  res.json({ user: req.session.user || null, csrfToken: req.session.csrfToken, categories: CATEGORIES, conditions: CONDITIONS });
});
app.post('/api/auth/register', (req, res) => {
  const result = validateRegistration(req.body);
  if (!result.valid) return res.status(400).json({ error: 'Please correct the highlighted fields.', fields: result.errors });
  try {
    const info = db.prepare('INSERT INTO users (name,email,password_hash) VALUES (?,?,?)').run(result.values.name, result.values.email, bcrypt.hashSync(result.values.password, 12));
    const user = db.prepare('SELECT id,name,email,role FROM users WHERE id=?').get(info.lastInsertRowid);
    req.session.regenerate(err => {
      if (err) return res.status(500).json({ error: 'Could not start your session.' });
      req.session.user = publicUser(user);
      req.session.csrfToken = crypto.randomBytes(32).toString('hex');
      res.status(201).json({ user: req.session.user, csrfToken: req.session.csrfToken });
    });
  } catch (e) {
    if (String(e.code).includes('CONSTRAINT')) return res.status(409).json({ error: 'An account with this email already exists.' });
    throw e;
  }
});
app.post('/api/auth/login', (req, res) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  const user = db.prepare('SELECT * FROM users WHERE email=?').get(email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) return res.status(401).json({ error: 'Email or password is incorrect.' });
  req.session.regenerate(err => {
    if (err) return res.status(500).json({ error: 'Could not start your session.' });
    req.session.user = publicUser(user); req.session.csrfToken = crypto.randomBytes(32).toString('hex');
    res.json({ user: req.session.user, csrfToken: req.session.csrfToken });
  });
});
app.post('/api/auth/logout', requireAuth, (req, res) => req.session.destroy(() => { res.clearCookie('bookhub.sid'); res.json({ message: 'Signed out.' }); }));

app.get('/api/books', (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
  const category = typeof req.query.category === 'string' ? req.query.category : '';
  const params = []; let where = `WHERE b.status='available'`;
  if (q) { where += ` AND (b.title LIKE ? OR b.author LIKE ?)`; params.push(`%${q}%`, `%${q}%`); }
  if (CATEGORIES.includes(category)) { where += ` AND b.category=?`; params.push(category); }
  const books = db.prepare(`${bookSelect} ${where} ORDER BY b.created_at DESC`).all(...params);
  res.json({ books });
});
app.get('/api/books/:id', (req, res) => {
  const book = db.prepare(`${bookSelect} WHERE b.id=?`).get(Number(req.params.id));
  if (!book || (book.status !== 'available' && req.session.user?.id !== book.owner_id && req.session.user?.role !== 'admin')) return res.status(404).json({ error: 'Book not found.' });
  res.json({ book });
});
app.post('/api/books', requireAuth, (req, res) => {
  const result = validateBook(req.body);
  if (!result.valid) return res.status(400).json({ error: 'Please correct the highlighted fields.', fields: result.errors });
  const b = result.book;
  const info = db.prepare(`INSERT INTO books (owner_id,title,author,category,book_condition,description) VALUES (?,?,?,?,?,?)`).run(req.session.user.id,b.title,b.author,b.category,b.book_condition,b.description);
  res.status(201).json({ book: db.prepare(`${bookSelect} WHERE b.id=?`).get(info.lastInsertRowid) });
});
app.put('/api/books/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id); const existing = db.prepare('SELECT * FROM books WHERE id=?').get(id);
  if (!existing) return res.status(404).json({ error: 'Book not found.' });
  if (existing.owner_id !== req.session.user.id && req.session.user.role !== 'admin') return res.status(403).json({ error: 'You can only edit your own listings.' });
  if (existing.status === 'exchanged') return res.status(409).json({ error: 'An exchanged listing cannot be edited.' });
  const result = validateBook(req.body);
  if (!result.valid) return res.status(400).json({ error: 'Please correct the highlighted fields.', fields: result.errors });
  const b = result.book;
  db.prepare(`UPDATE books SET title=?,author=?,category=?,book_condition=?,description=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(b.title,b.author,b.category,b.book_condition,b.description,id);
  res.json({ book: db.prepare(`${bookSelect} WHERE b.id=?`).get(id) });
});
app.delete('/api/books/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id); const book = db.prepare('SELECT * FROM books WHERE id=?').get(id);
  if (!book) return res.status(404).json({ error: 'Book not found.' });
  if (book.owner_id !== req.session.user.id && req.session.user.role !== 'admin') return res.status(403).json({ error: 'You can only delete your own listings.' });
  const active = db.prepare(`SELECT COUNT(*) AS n FROM exchange_requests WHERE book_id=? AND status IN ('pending','accepted')`).get(id).n;
  if (active && req.session.user.role !== 'admin') return res.status(409).json({ error: 'This listing has an active exchange request. Resolve it before deleting.' });
  db.prepare('DELETE FROM books WHERE id=?').run(id); res.json({ message: 'Listing deleted.' });
});

app.post('/api/requests', requireAuth, (req, res) => {
  const bookId = Number(req.body.bookId); const offeredBookId = req.body.offeredBookId ? Number(req.body.offeredBookId) : null;
  const message = typeof req.body.message === 'string' ? req.body.message.trim().slice(0, 500) : '';
  const book = db.prepare('SELECT * FROM books WHERE id=?').get(bookId);
  if (!book || book.status !== 'available') return res.status(404).json({ error: 'This book is not available.' });
  if (book.owner_id === req.session.user.id) return res.status(400).json({ error: 'You cannot request your own book.' });
  if (offeredBookId) {
    const offered = db.prepare('SELECT * FROM books WHERE id=?').get(offeredBookId);
    if (!offered || offered.owner_id !== req.session.user.id || offered.status !== 'available') return res.status(400).json({ error: 'Choose one of your own available books to offer.' });
  }
  try {
    const info = db.prepare('INSERT INTO exchange_requests (book_id,requester_id,offered_book_id,message) VALUES (?,?,?,?)').run(bookId,req.session.user.id,offeredBookId,message);
    res.status(201).json({ request: db.prepare('SELECT * FROM exchange_requests WHERE id=?').get(info.lastInsertRowid) });
  } catch (e) { if (String(e.code).includes('CONSTRAINT')) return res.status(409).json({ error: 'You already have a request for this book.' }); throw e; }
});
app.get('/api/requests/mine', requireAuth, (req, res) => {
  const requests = db.prepare(`SELECT r.*, b.title AS book_title, b.owner_id, u.name AS owner_name, ob.title AS offered_book_title FROM exchange_requests r JOIN books b ON b.id=r.book_id JOIN users u ON u.id=b.owner_id LEFT JOIN books ob ON ob.id=r.offered_book_id WHERE r.requester_id=? ORDER BY r.created_at DESC`).all(req.session.user.id);
  res.json({ requests });
});
app.get('/api/requests/incoming', requireAuth, (req, res) => {
  const sql = `SELECT r.*, b.title AS book_title, u.name AS requester_name, ob.title AS offered_book_title FROM exchange_requests r JOIN books b ON b.id=r.book_id JOIN users u ON u.id=r.requester_id LEFT JOIN books ob ON ob.id=r.offered_book_id WHERE ${req.session.user.role === 'admin' ? '1=1' : 'b.owner_id=?'} ORDER BY r.created_at DESC`;
  res.json({ requests: db.prepare(sql).all(...(req.session.user.role === 'admin' ? [] : [req.session.user.id])) });
});
// Allowed request transitions: who may perform them and which state they start from.
const REQUEST_TRANSITIONS = {
  cancelled: { from: 'pending', allowed: ({ isRequester }) => isRequester },
  accepted: { from: 'pending', allowed: ({ isOwner, isAdmin }) => isOwner || isAdmin },
  declined: { from: 'pending', allowed: ({ isOwner, isAdmin }) => isOwner || isAdmin },
  completed: { from: 'accepted', allowed: ({ isOwner, isAdmin }) => isOwner || isAdmin }
};
app.patch('/api/requests/:id', requireAuth, (req, res) => {
  const next = req.body.status;
  const rule = REQUEST_TRANSITIONS[next];
  if (!rule) return res.status(400).json({ error: 'Status must be one of: cancelled, accepted, declined, completed.' });
  const id = Number(req.params.id);
  const request = db.prepare(`SELECT r.*,b.owner_id,b.status AS book_status FROM exchange_requests r JOIN books b ON b.id=r.book_id WHERE r.id=?`).get(id);
  if (!request) return res.status(404).json({ error: 'Exchange request not found.' });
  const roles = { isOwner: request.owner_id === req.session.user.id, isRequester: request.requester_id === req.session.user.id, isAdmin: req.session.user.role === 'admin' };
  if (!rule.allowed(roles)) return res.status(403).json({ error: 'Your account is not allowed to perform this action on this request.' });
  if (request.status !== rule.from) return res.status(409).json({ error: `Only a ${rule.from} request can be ${next}. This request is ${request.status}.` });
  if (next === 'accepted' && request.book_status !== 'available') return res.status(409).json({ error: 'This book is no longer available, so the request cannot be accepted.' });

  db.transaction(() => {
    db.prepare('UPDATE exchange_requests SET status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(next, id);
    if (next === 'accepted') {
      db.prepare(`UPDATE books SET status='reserved',updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(request.book_id);
      db.prepare(`UPDATE exchange_requests SET status='declined',updated_at=CURRENT_TIMESTAMP WHERE book_id=? AND id<>? AND status='pending'`).run(request.book_id, id);
    }
    if (next === 'completed') {
      db.prepare(`UPDATE books SET status='exchanged',updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(request.book_id);
      if (request.offered_book_id) db.prepare(`UPDATE books SET status='exchanged',updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(request.offered_book_id);
    }
  })();
  res.json({ request: db.prepare('SELECT * FROM exchange_requests WHERE id=?').get(id) });
});

app.get('/api/dashboard', requireAuth, (req, res) => {
  const mine = db.prepare('SELECT * FROM books WHERE owner_id=? ORDER BY created_at DESC').all(req.session.user.id);
  const incomingCount = db.prepare(`SELECT COUNT(*) AS n FROM exchange_requests r JOIN books b ON b.id=r.book_id WHERE b.owner_id=? AND r.status='pending'`).get(req.session.user.id).n;
  const outgoingCount = db.prepare(`SELECT COUNT(*) AS n FROM exchange_requests WHERE requester_id=? AND status='pending'`).get(req.session.user.id).n;
  res.json({ books: mine, incomingCount, outgoingCount });
});
app.get('/api/admin/overview', requireAuth, requireAdmin, (req, res) => {
  res.json({ users: db.prepare('SELECT id,name,email,role,created_at FROM users ORDER BY created_at DESC').all(), books: db.prepare(`${bookSelect} ORDER BY b.created_at DESC`).all(), requests: db.prepare(`SELECT r.*,b.title AS book_title,u.name AS requester_name FROM exchange_requests r JOIN books b ON b.id=r.book_id JOIN users u ON u.id=r.requester_id ORDER BY r.created_at DESC`).all(), stats: { users: db.prepare('SELECT COUNT(*) n FROM users').get().n, books: db.prepare('SELECT COUNT(*) n FROM books').get().n, pending: db.prepare(`SELECT COUNT(*) n FROM exchange_requests WHERE status='pending'`).get().n } });
});
app.patch('/api/admin/books/:id/status', requireAuth, requireAdmin, (req, res) => {
  const next = req.body.status;
  if (!['available','hidden'].includes(next)) return res.status(400).json({ error: 'Invalid moderation status.' });
  const book = db.prepare('SELECT * FROM books WHERE id=?').get(Number(req.params.id));
  if (!book) return res.status(404).json({ error: 'Book not found.' });
  // Business rule: moderation only toggles available <-> hidden. Reserved or exchanged books keep their exchange status.
  const expected = next === 'hidden' ? 'available' : 'hidden';
  if (book.status !== expected) return res.status(409).json({ error: `Only ${expected} listings can be ${next === 'hidden' ? 'hidden' : 'restored'}. This listing is ${book.status}.` });
  db.prepare('UPDATE books SET status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(next, book.id);
  res.json({ message: 'Listing status updated.' });
});

app.use('/api', (req, res) => res.status(404).json({ error: 'API endpoint not found.' }));
app.get('*', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'index.html')));
app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: 'An unexpected server error occurred.' }); });

if (require.main === module) app.listen(PORT, () => console.log(`Book Exchange Hub running at http://localhost:${PORT}`));
module.exports = app;
