require('dotenv').config();
const express = require('express'), mysql = require('mysql2/promise'), path = require('path');
const bcrypt = require('bcryptjs'), jwt = require('jsonwebtoken');
const SECRET = process.env.JWT_SECRET;
if (!SECRET || SECRET.length < 16) { console.error('Set JWT_SECRET (16+ characters) in .env'); process.exit(1); }
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost', user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '', database: process.env.DB_NAME || 'frutable',
  waitForConnections: true, connectionLimit: 10, decimalNumbers: true
});
const app = express();
app.use(express.json({ limit: '20kb' }));
app.use(express.static(path.join(__dirname, 'public')));

const bad = (m, code = 400) => Object.assign(new Error(m), { expected: true, code });
const wrap = fn => (q, s) => fn(q, s).catch(e => {
  if (e.expected) return s.status(e.code).json({ error: e.message });
  console.error(e); s.status(500).json({ error: 'Server error' });
});
const cookie = (q, n) => ((q.headers.cookie || '').split(';').map(c => c.trim().split('=')).find(c => c[0] === n) || [])[1];
const issue = (s, u) => {
  const t = jwt.sign({ id: u.id }, SECRET, { expiresIn: '30d' });
  s.setHeader('Set-Cookie', `token=${t}; HttpOnly; Path=/; SameSite=Lax; Max-Age=2592000${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`);
};
const needUser = (q, s, next) => {
  try { q.uid = jwt.verify(cookie(q, 'token') || '', SECRET).id; next(); }
  catch { s.status(401).json({ error: 'Please sign in' }); }
};

app.get('/api/products', wrap(async (q, s) => {
  const [rows] = await pool.query(
    `SELECT p.id, p.name n, p.image_url img, p.unit u, p.price_zar p, p.sale_percent s, c.name c
     FROM products p JOIN categories c ON c.id = p.category_id WHERE p.is_active = 1 ORDER BY c.id, p.id`);
  s.json(rows.map(r => ({ ...r, s: r.s || undefined })));
}));
app.get('/api/faqs', wrap(async (q, s) => {
  const [rows] = await pool.query('SELECT question, answer FROM faqs WHERE is_published = 1 ORDER BY sort_order, id');
  s.json(rows.map(r => [r.question, r.answer]));
}));

app.post('/api/register', wrap(async (q, s) => {
  const { firstName, lastName, email, password } = q.body || {};
  if (!firstName?.trim() || !lastName?.trim() || !/^\S+@\S+\.\S+$/.test(email || '') || (password || '').length < 8)
    throw bad('Enter your first name, last name, a valid email and a password of 8 or more characters');
  const u = { firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim().toLowerCase() };
  try {
    const [r] = await pool.query('INSERT INTO users (first_name,last_name,email,password_hash) VALUES (?,?,?,?)',
      [u.firstName, u.lastName, u.email, await bcrypt.hash(password, 10)]);
    u.id = r.insertId;
  } catch (e) { if (e.code === 'ER_DUP_ENTRY') throw bad('That email is already registered', 409); throw e; }
  issue(s, u); s.status(201).json(u);
}));
app.post('/api/login', wrap(async (q, s) => {
  const { email, password } = q.body || {};
  const [[u]] = await pool.query('SELECT id, first_name firstName, last_name lastName, email, password_hash FROM users WHERE email=?', [String(email || '').trim().toLowerCase()]);
  if (!u || !(await bcrypt.compare(String(password || ''), u.password_hash))) throw bad('Wrong email or password', 401);
  issue(s, u); s.json({ id: u.id, firstName: u.firstName, lastName: u.lastName, email: u.email });
}));
app.post('/api/logout', (q, s) => { s.setHeader('Set-Cookie', 'token=; HttpOnly; Path=/; Max-Age=0'); s.json({ ok: true }); });
app.get('/api/me', needUser, wrap(async (q, s) => {
  const [[u]] = await pool.query('SELECT id, first_name firstName, last_name lastName, email FROM users WHERE id=?', [q.uid]);
  if (!u) throw bad('Please sign in', 401);
  s.json(u);
}));

app.get('/api/cart', needUser, wrap(async (q, s) => {
  const [rows] = await pool.query('SELECT product_id id, quantity qty FROM cart_items WHERE user_id=?', [q.uid]);
  s.json(rows);
}));
app.put('/api/cart', needUser, wrap(async (q, s) => {
  const items = Array.isArray(q.body?.items) ? q.body.items : null;
  if (!items) throw bad('Invalid cart');
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query('DELETE FROM cart_items WHERE user_id=?', [q.uid]);
    for (const i of items) {
      const id = Number(i.id), n = Number(i.qty);
      if (!Number.isInteger(id) || !Number.isInteger(n) || n < 1 || n > 99) throw bad('Invalid item');
      await conn.query('INSERT INTO cart_items (user_id,product_id,quantity) SELECT ?,id,? FROM products WHERE id=? AND is_active=1', [q.uid, n, id]);
    }
    await conn.commit(); s.json({ ok: true });
  } catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }
}));

app.get('/api/orders', needUser, wrap(async (q, s) => {
  const [orders] = await pool.query(
    `SELECT id, suburb, subtotal_zar subtotal, delivery_zar delivery, total_zar total, status,
            created_at createdAt, delivered_at deliveredAt
     FROM orders WHERE user_id = ? ORDER BY id DESC LIMIT 50`, [q.uid]);
  if (!orders.length) return s.json([]);
  const [items] = await pool.query(
    `SELECT oi.order_id orderId, p.name, p.image_url img, oi.quantity qty, oi.unit_price_zar price
     FROM order_items oi JOIN products p ON p.id = oi.product_id WHERE oi.order_id IN (?)`, [orders.map(o => o.id)]);
  s.json(orders.map(o => ({ ...o, items: items.filter(i => i.orderId === o.id) })));
}));

app.post('/api/orders', needUser, wrap(async (q, s) => {
  const suburb = String(q.body?.suburb || '').trim();
  if (!suburb) throw bad('Enter your delivery suburb');
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query(
      `SELECT p.id, p.price_zar, p.sale_percent, p.stock, c.quantity
       FROM cart_items c JOIN products p ON p.id = c.product_id
       WHERE c.user_id = ? AND p.is_active = 1 FOR UPDATE`, [q.uid]);
    if (!rows.length) throw bad('Your cart is empty');
    let sub = 0;
    const lines = rows.map(r => {
      if (r.stock < r.quantity) throw bad('Not enough stock for one of your items');
      const u = Math.round(r.price_zar * (100 - r.sale_percent)) / 100;
      sub += u * r.quantity; return [r.id, r.quantity, u];
    });
    sub = Math.round(sub * 100) / 100;
    const ship = sub < 350 ? 35 : 0;
    const [o] = await conn.query(
      'INSERT INTO orders (user_id,suburb,subtotal_zar,delivery_zar,total_zar) VALUES (?,?,?,?,?)',
      [q.uid, suburb, sub, ship, sub + ship]);
    for (const [pid, n, u] of lines) {
      await conn.query('INSERT INTO order_items VALUES (?,?,?,?)', [o.insertId, pid, n, u]);
      await conn.query('UPDATE products SET stock = stock - ? WHERE id = ?', [n, pid]);
    }
    await conn.query('DELETE FROM cart_items WHERE user_id=?', [q.uid]);
    await conn.commit();
    s.status(201).json({ id: o.insertId, total: sub + ship });
  } catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }
}));

app.listen(process.env.PORT || 3000, () => console.log('Frutable running on port ' + (process.env.PORT || 3000)));
