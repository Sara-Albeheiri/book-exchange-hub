const fs = require('node:fs');
const path = require('node:path');
const { dataDir } = require('./config');
const file = path.join(dataDir, 'book-exchange.db');
for (const suffix of ['', '-wal', '-shm']) { try { fs.unlinkSync(file + suffix); } catch {} }
require('./db');
require('./seed');
console.log('Database reset complete.');
