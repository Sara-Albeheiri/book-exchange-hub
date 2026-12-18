const bcrypt = require('bcryptjs');
const db = require('./db');

const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
if (userCount === 0) {
  const insertUser = db.prepare('INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,?)');
  const admin = insertUser.run('Hub Administrator', 'admin@bookhub.test', bcrypt.hashSync('Admin123!', 10), 'admin');
  const sara = insertUser.run('Sara Ahmed', 'sara@bookhub.test', bcrypt.hashSync('Sara123!', 10), 'user');
  const omar = insertUser.run('Omar Hassan', 'omar@bookhub.test', bcrypt.hashSync('Omar123!', 10), 'user');
  const insertBook = db.prepare(`INSERT INTO books (owner_id,title,author,category,book_condition,description) VALUES (?,?,?,?,?,?)`);
  insertBook.run(sara.lastInsertRowid, 'The Alchemist', 'Paulo Coelho', 'Fiction', 'Very Good', 'A thoughtful story about following your dreams.');
  insertBook.run(sara.lastInsertRowid, 'Atomic Habits', 'James Clear', 'Self Development', 'Like New', 'A practical guide to building better habits.');
  insertBook.run(omar.lastInsertRowid, 'Clean Code', 'Robert C. Martin', 'Technology', 'Good', 'A useful book for software developers.');
  insertBook.run(omar.lastInsertRowid, 'The Great Gatsby', 'F. Scott Fitzgerald', 'Classics', 'Acceptable', 'A classic novel in readable condition.');
  console.log('Seeded demo users and books.');
}
