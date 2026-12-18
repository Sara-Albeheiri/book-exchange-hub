const test = require('node:test');
const assert = require('node:assert/strict');
const { validateBook, validateRegistration } = require('../src/validation');

test('valid book data is accepted and trimmed', () => {
  const result = validateBook({ title:'  The Alchemist  ', author:' Paulo Coelho ', category:'Fiction', book_condition:'Very Good', description:' A thoughtful story about dreams. ' });
  assert.equal(result.valid, true);
  assert.equal(result.book.title, 'The Alchemist');
  assert.equal(result.book.author, 'Paulo Coelho');
});

test('invalid book data is rejected by server validation', () => {
  const result = validateBook({ title:'', author:'A', category:'Unknown', book_condition:'Broken', description:'short' });
  assert.equal(result.valid, false);
  assert.ok(result.errors.title);
  assert.ok(result.errors.category);
  assert.ok(result.errors.book_condition);
  assert.ok(result.errors.description);
});

test('valid registration data is accepted and email normalized', () => {
  const result = validateRegistration({ name:'Sara Ahmed', email:'SARA@EXAMPLE.COM', password:'password123' });
  assert.equal(result.valid, true);
  assert.equal(result.values.email, 'sara@example.com');
});

test('weak registration data is rejected', () => {
  const result = validateRegistration({ name:'S', email:'not-an-email', password:'123' });
  assert.equal(result.valid, false);
  assert.ok(result.errors.name);
  assert.ok(result.errors.email);
  assert.ok(result.errors.password);
});
