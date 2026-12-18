const fs = require('node:fs');
const path = require('node:path');
const file = path.join(__dirname, '..', 'data', 'book-exchange.db');
for (const suffix of ['', '-wal', '-shm']) { try { fs.unlinkSync(file + suffix); } catch {} }
require('./db');
require('./seed');
console.log('Database reset complete.');
