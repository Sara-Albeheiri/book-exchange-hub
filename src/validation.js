const CONDITIONS = ['Like New', 'Very Good', 'Good', 'Acceptable'];
const CATEGORIES = ['Fiction','Non-fiction','Classics','Technology','Self Development','Science','History','Children','Other'];
function cleanText(value, max) { return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, max) : ''; }
function validateBook(input) {
  const book = {
    title: cleanText(input.title, 100), author: cleanText(input.author, 80),
    category: cleanText(input.category, 40), book_condition: cleanText(input.book_condition, 20),
    description: cleanText(input.description, 1000)
  };
  const errors = {};
  if (book.title.length < 2) errors.title = 'Title must contain at least 2 characters.';
  if (book.author.length < 2) errors.author = 'Author must contain at least 2 characters.';
  if (!CATEGORIES.includes(book.category)) errors.category = 'Choose a valid category.';
  if (!CONDITIONS.includes(book.book_condition)) errors.book_condition = 'Choose a valid book condition.';
  if (book.description.length < 10) errors.description = 'Description must contain at least 10 characters.';
  return { valid: Object.keys(errors).length === 0, errors, book };
}
function validateRegistration(input) {
  const name = cleanText(input.name, 60);
  const email = cleanText(input.email, 120).toLowerCase();
  const password = typeof input.password === 'string' ? input.password : '';
  const errors = {};
  if (name.length < 2) errors.name = 'Enter your name (at least 2 characters).';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Enter a valid email address.';
  if (password.length < 8) errors.password = 'Password must be at least 8 characters.';
  return { valid: Object.keys(errors).length === 0, errors, values: { name, email, password } };
}
module.exports = { validateBook, validateRegistration, CATEGORIES, CONDITIONS };
