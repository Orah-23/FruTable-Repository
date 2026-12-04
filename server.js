/*
   Author: F.O. Kgatlhanye
   Date: 2026/11/30
   Description: Server of the FruTable website
*/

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
// Checks the database on every request, so role changes and disabled accounts take effect immediately.
const needUser = async (q, s, next) => {
  let u = null;
  try {
    const id = jwt.verify(cookie(q, 'token') || '', SECRET).id;
    [[u]] = await pool.query('SELECT id, role, is_active FROM users WHERE id=?', [id]);
  } catch { u = null; }
  if (!u || !u.is_active) return s.status(401).json({ error: 'Please sign in' });
  q.uid = u.id; q.role = u.role; next();
};
const needAdmin = [needUser, (q, s, next) => q.role === 'admin' ? next() : s.status(403).json({ error: 'Admins only' })];
const getSettings = async (db = pool) => {
  const [rows] = await db.query('SELECT name, value FROM shop_settings');
  const m = Object.fromEntries(rows.map(r => [r.name, Number(r.value)]));
  return { deliveryFee: m.delivery_fee ?? 35, freeDeliveryMin: m.free_delivery_min ?? 350 };
};
const int = (v, min, max, label) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw bad(`${label} must be a whole number from ${min} to ${max}`);
  return n;
};
const readProduct = (b = {}) => {
  const name = String(b.name || '').trim(), unit = String(b.unit || '').trim(), img = String(b.imageUrl || '').trim();
  if (!name || name.length > 80) throw bad('Enter a product name (up to 80 characters)');
  if (!unit || unit.length > 40) throw bad('Enter a unit such as 1 kg or each');
  const price = Number(b.price);
  if (!Number.isFinite(price) || price < 0 || price > 100000) throw bad('Enter a valid price');
  if (img.length > 500) throw bad('The image link is too long');
  return [int(b.categoryId, 1, 255, 'Category'), name, img || null, unit, Math.round(price * 100) / 100,
    int(b.salePercent ?? 0, 0, 90, 'Sale percent'), int(b.stock ?? 0, 0, 1000000, 'Stock'),
    b.isActive === false || b.isActive === 0 ? 0 : 1];
};
const saveProduct = async (sql, params) => {
  try { return await pool.query(sql, params); }
  catch (e) { if (e.code === 'ER_NO_REFERENCED_ROW_2') throw bad('Unknown category'); throw e; }
};

/* ---------- Public ---------- */
app.get('/api/config', wrap(async (q, s) => {
  const [categories] = await pool.query('SELECT id, name FROM categories ORDER BY id');
  s.json({ ...(await getSettings()), categories });
}));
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

/* ---------- Accounts ---------- */
app.post('/api/register', wrap(async (q, s) => {
  const { firstName, lastName, email, password } = q.body || {};
  if (!firstName?.trim() || !lastName?.trim() || !/^\S+@\S+\.\S+$/.test(email || '') || (password || '').length < 8)
    throw bad('Enter your first name, last name, a valid email and a password of 8 or more characters');
  const u = { firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim().toLowerCase(), role: 'customer' };
  try {
    const [r] = await pool.query('INSERT INTO users (first_name,last_name,email,password_hash) VALUES (?,?,?,?)',
      [u.firstName, u.lastName, u.email, await bcrypt.hash(password, 10)]);
    u.id = r.insertId;
  } catch (e) { if (e.code === 'ER_DUP_ENTRY') throw bad('That email is already registered', 409); throw e; }
  issue(s, u); s.status(201).json(u);
}));
app.post('/api/login', wrap(async (q, s) => {
  const { email, password } = q.body || {};
  const [[u]] = await pool.query('SELECT id, first_name firstName, last_name lastName, email, role, is_active, password_hash FROM users WHERE email=?', [String(email || '').trim().toLowerCase()]);
  if (!u || !(await bcrypt.compare(String(password || ''), u.password_hash))) throw bad('Wrong email or password', 401);
  if (!u.is_active) throw bad('This account has been disabled. Please contact the shop.', 403);
  issue(s, u); s.json({ id: u.id, firstName: u.firstName, lastName: u.lastName, email: u.email, role: u.role });
}));
app.post('/api/logout', (q, s) => { s.setHeader('Set-Cookie', 'token=; HttpOnly; Path=/; Max-Age=0'); s.json({ ok: true }); });
app.get('/api/me', needUser, wrap(async (q, s) => {
  const [[u]] = await pool.query('SELECT id, first_name firstName, last_name lastName, email, role FROM users WHERE id=?', [q.uid]);
  s.json(u);
}));

/* ---------- Cart and orders (customer) ---------- */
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
const withItems = async (orders) => {
  if (!orders.length) return [];
  const [items] = await pool.query(
    `SELECT oi.order_id orderId, p.name, p.image_url img, oi.quantity qty, oi.unit_price_zar price
     FROM order_items oi JOIN products p ON p.id = oi.product_id WHERE oi.order_id IN (?)`, [orders.map(o => o.id)]);
  return orders.map(o => ({ ...o, items: items.filter(i => i.orderId === o.id) }));
};
app.get('/api/orders', needUser, wrap(async (q, s) => {
  const [orders] = await pool.query(
    `SELECT id, suburb, subtotal_zar subtotal, delivery_zar delivery, total_zar total, status,
            created_at createdAt, delivered_at deliveredAt
     FROM orders WHERE user_id = ? ORDER BY id DESC LIMIT 50`, [q.uid]);
  s.json(await withItems(orders));
}));
app.post('/api/orders', needUser, wrap(async (q, s) => {
  const suburb = String(q.body?.suburb || '').trim();
  if (!suburb) throw bad('Enter your delivery suburb');
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { deliveryFee, freeDeliveryMin } = await getSettings(conn);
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
    const ship = sub < freeDeliveryMin ? deliveryFee : 0;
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

/* ---------- Admin ---------- */
app.get('/api/admin/stats', needAdmin, wrap(async (q, s) => {
  const one = async (sql) => (await pool.query(sql))[0][0];
  const week = await one(`SELECT COALESCE(SUM(total_zar),0) revenue FROM orders WHERE status<>'cancelled' AND created_at >= CURDATE() - INTERVAL 6 DAY`);
  const today = await one(`SELECT COUNT(*) n FROM orders WHERE DATE(created_at)=CURDATE()`);
  const cust = await one(`SELECT COUNT(*) total, COALESCE(SUM(created_at >= NOW() - INTERVAL 7 DAY),0) fresh FROM users WHERE role='customer'`);
  const open = await one(`SELECT COUNT(*) n FROM orders WHERE status IN ('pending','packing','out_for_delivery')`);
  const carts = await one(`SELECT COUNT(DISTINCT user_id) n FROM cart_items`);
  const [byDay] = await pool.query(`SELECT DATE_FORMAT(created_at,'%Y-%m-%d') d, SUM(total_zar) revenue, COUNT(*) orders
    FROM orders WHERE status<>'cancelled' AND created_at >= CURDATE() - INTERVAL 6 DAY GROUP BY d`);
  const daily = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const f = byDay.find(x => x.d === k);
    daily.push({ date: k, revenue: f ? Number(f.revenue) : 0, orders: f ? Number(f.orders) : 0 });
  }
  const [recent] = await pool.query(
    `SELECT o.id, CONCAT(u.first_name,' ',u.last_name) customer, o.suburb, o.total_zar total, o.status, o.created_at createdAt
     FROM orders o JOIN users u ON u.id = o.user_id ORDER BY o.id DESC LIMIT 8`);
  const [top] = await pool.query(
    `SELECT p.name, SUM(oi.quantity) units FROM order_items oi
     JOIN orders o ON o.id = oi.order_id JOIN products p ON p.id = oi.product_id
     WHERE o.status<>'cancelled' GROUP BY p.id, p.name ORDER BY units DESC LIMIT 5`);
  const [low] = await pool.query(`SELECT id, name, stock FROM products WHERE is_active=1 AND stock<=10 ORDER BY stock, name LIMIT 8`);
  s.json({ revenue: Number(week.revenue), ordersToday: Number(today.n), customers: Number(cust.total), newCustomers: Number(cust.fresh),
    openOrders: Number(open.n), openCarts: Number(carts.n), daily, recent, top, low });
}));

app.get('/api/admin/products', needAdmin, wrap(async (q, s) => {
  const [rows] = await pool.query(
    `SELECT p.id, p.name, p.category_id categoryId, c.name category, p.image_url imageUrl, p.unit,
            p.price_zar price, p.sale_percent salePercent, p.stock, p.is_active isActive
     FROM products p JOIN categories c ON c.id = p.category_id ORDER BY p.id`);
  s.json(rows.map(r => ({ ...r, isActive: !!r.isActive })));
}));
const PCOLS = 'category_id,name,image_url,unit,price_zar,sale_percent,stock,is_active';
app.post('/api/admin/products', needAdmin, wrap(async (q, s) => {
  const [r] = await saveProduct(`INSERT INTO products (${PCOLS}) VALUES (?,?,?,?,?,?,?,?)`, readProduct(q.body));
  s.status(201).json({ id: r.insertId });
}));
app.put('/api/admin/products/:id', needAdmin, wrap(async (q, s) => {
  const id = int(q.params.id, 1, 4294967295, 'Product');
  const [[p]] = await pool.query('SELECT id FROM products WHERE id=?', [id]);
  if (!p) throw bad('Product not found', 404);
  await saveProduct(`UPDATE products SET ${PCOLS.split(',').map(c => c + '=?').join(',')} WHERE id=?`, [...readProduct(q.body), id]);
  s.json({ ok: true });
}));

const STATUSES = ['pending', 'packing', 'out_for_delivery', 'delivered', 'cancelled'];
app.get('/api/admin/orders', needAdmin, wrap(async (q, s) => {
  const st = String(q.query.status || '');
  if (st && !STATUSES.includes(st)) throw bad('Unknown status');
  const [orders] = await pool.query(
    `SELECT o.id, CONCAT(u.first_name,' ',u.last_name) customer, u.email, o.suburb, o.subtotal_zar subtotal,
            o.delivery_zar delivery, o.total_zar total, o.status, o.created_at createdAt, o.delivered_at deliveredAt
     FROM orders o JOIN users u ON u.id = o.user_id ${st ? 'WHERE o.status = ?' : ''} ORDER BY o.id DESC LIMIT 200`, st ? [st] : []);
  s.json(await withItems(orders));
}));
app.put('/api/admin/orders/:id/status', needAdmin, wrap(async (q, s) => {
  const id = int(q.params.id, 1, 4294967295, 'Order'), status = String(q.body?.status || '');
  if (!STATUSES.includes(status)) throw bad('Unknown status');
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [[o]] = await conn.query('SELECT status FROM orders WHERE id=? FOR UPDATE', [id]);
    if (!o) throw bad('Order not found', 404);
    if (o.status === 'cancelled' && status !== 'cancelled') throw bad('A cancelled order cannot be reopened');
    if (status === 'cancelled' && o.status !== 'cancelled')
      await conn.query('UPDATE products p JOIN order_items oi ON oi.product_id = p.id SET p.stock = p.stock + oi.quantity WHERE oi.order_id = ?', [id]);
    await conn.query(`UPDATE orders SET status = ?, delivered_at = CASE WHEN ? = 'delivered' THEN COALESCE(delivered_at, NOW()) ELSE NULL END WHERE id = ?`, [status, status, id]);
    await conn.commit(); s.json({ ok: true });
  } catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }
}));

app.get('/api/admin/users', needAdmin, wrap(async (q, s) => {
  const [rows] = await pool.query(
    `SELECT u.id, u.first_name firstName, u.last_name lastName, u.email, u.role, u.is_active isActive, u.created_at createdAt,
            COUNT(o.id) orders, COALESCE(SUM(CASE WHEN o.status<>'cancelled' THEN o.total_zar END),0) spent
     FROM users u LEFT JOIN orders o ON o.user_id = u.id GROUP BY u.id ORDER BY u.id DESC`);
  s.json(rows.map(r => ({ ...r, isActive: !!r.isActive, orders: Number(r.orders), spent: Number(r.spent) })));
}));
app.put('/api/admin/users/:id', needAdmin, wrap(async (q, s) => {
  const id = int(q.params.id, 1, 4294967295, 'User');
  if (id === q.uid) throw bad('You cannot change your own account here');
  const { role, isActive } = q.body || {};
  const sets = [], vals = [];
  if (role !== undefined) { if (!['customer', 'admin'].includes(role)) throw bad('Unknown role'); sets.push('role=?'); vals.push(role); }
  if (isActive !== undefined) { sets.push('is_active=?'); vals.push(isActive ? 1 : 0); }
  if (!sets.length) throw bad('Nothing to update');
  const [[u]] = await pool.query('SELECT id FROM users WHERE id=?', [id]);
  if (!u) throw bad('User not found', 404);
  await pool.query(`UPDATE users SET ${sets.join(',')} WHERE id=?`, [...vals, id]);
  s.json({ ok: true });
}));

app.put('/api/admin/settings', needAdmin, wrap(async (q, s) => {
  const fee = Number(q.body?.deliveryFee), min = Number(q.body?.freeDeliveryMin);
  if (![fee, min].every(n => Number.isFinite(n) && n >= 0 && n <= 100000)) throw bad('Enter valid amounts');
  await pool.query('INSERT INTO shop_settings (name,value) VALUES (?,?),(?,?) ON DUPLICATE KEY UPDATE value = VALUES(value)',
    ['delivery_fee', String(fee), 'free_delivery_min', String(min)]);
  s.json(await getSettings());
}));

app.listen(process.env.PORT || 3000, () => console.log('Frutable running on port ' + (process.env.PORT || 3000)));
