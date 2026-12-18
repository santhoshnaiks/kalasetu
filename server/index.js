const express = require('express');
const cors = require('cors');
const path = require('node:path');
const fs = require('node:fs');
const { db, initDb, hashPassword } = require('./db');

// Load optional .env file without external dependencies
const envFilePath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envFilePath)) {
  const lines = fs.readFileSync(envFilePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx > 0) {
      const k = trimmed.slice(0, eqIdx).trim();
      const v = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
      if (k && !process.env[k]) process.env[k] = v;
    }
  }
}

initDb();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Serve public/images for both dev and prod convenience
app.use('/images', express.static(path.join(__dirname, '..', 'public', 'images')));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', platform: 'Kalasetu — Bridge of Arts' });
});

function ensureArtisanProfileForUser(user) {
  let profile = db.prepare('SELECT * FROM artisans WHERE user_id = ?').get(user.id);
  if (!profile) {
    const stmt = db.prepare(`
      INSERT INTO artisans (
        user_id, name, craft_specialty, state, district, village, bio,
        heritage_years, languages, avatar_url, studio_photo_url, approved,
        featured_week, payout_upi, total_earnings, pending_payout
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, 0, 0)
    `);
    const result = stmt.run(
      user.id,
      user.name,
      'Handmade Craft Studio',
      'India',
      'Your District',
      'Your Village',
      `Independent artisan studio led by ${user.name} on Kalasetu.`,
      1,
      user.language || 'en',
      '/images/artisan-lakshmi.svg',
      '/images/craft-madhubani.jpg',
      ''
    );
    profile = db.prepare('SELECT * FROM artisans WHERE id = ?').get(result.lastInsertRowid);
  }
  return profile;
}

// ==================== AUTH ====================
app.post('/api/auth/login', (req, res) => {
  const { email, password, role } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.trim().toLowerCase());
  if (!user || user.password_hash !== hashPassword(password)) {
    return res.status(401).json({ error: 'Invalid credentials. Try the demo accounts provided.' });
  }
  const normalizedRole = role === 'seller' ? 'artisan' : role;
  if (normalizedRole && user.role !== 'admin' && normalizedRole !== user.role) {
    return res.status(403).json({
      error: `This email is registered as a ${user.role}. Please choose the matching account type.`,
    });
  }

  let artisanProfile = null;
  if (user.role === 'artisan') {
    artisanProfile = ensureArtisanProfileForUser(user);
  }

  res.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone || null,
      role: user.role,
      language: user.language,
      avatar_url: user.avatar_url,
    },
    artisanProfile,
  });
});

app.post('/api/auth/register', (req, res) => {
  const { name, phone = '', email, password, role = 'buyer', language = 'en' } = req.body || {};
  const normalizedRole = role === 'seller' ? 'artisan' : role;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }
  if (!['buyer', 'artisan'].includes(normalizedRole)) {
    return res.status(400).json({ error: 'Invalid role selected.' });
  }

  try {
    const stmt = db.prepare(
      'INSERT INTO users (name, email, phone, password_hash, role, language, avatar_url) VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    const result = stmt.run(
      name.trim(),
      email.trim().toLowerCase(),
      phone ? String(phone).trim() : null,
      hashPassword(password),
      normalizedRole,
      language,
      '/images/artisan-meenakshi.svg'
    );
    const user = db.prepare('SELECT id, name, email, phone, role, language, avatar_url FROM users WHERE id = ?').get(result.lastInsertRowid);
    const artisanProfile = normalizedRole === 'artisan' ? ensureArtisanProfileForUser(user) : null;
    res.status(201).json({ user, artisanProfile });
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }
    res.status(500).json({ error: 'Could not register user.' });
  }
});

// ==================== ARTISANS ====================
app.get('/api/artisans/me', (req, res) => {
  const userId = Number(req.query.user_id);
  if (!userId) return res.status(400).json({ error: 'user_id is required.' });
  const user = db.prepare('SELECT id, name, email, phone, role, language FROM users WHERE id = ?').get(userId);
  if (!user || user.role !== 'artisan') {
    return res.status(404).json({ error: 'Artisan account not found.' });
  }
  const profile = ensureArtisanProfileForUser(user);
  res.json(profile);
});

app.patch('/api/artisans/me', (req, res) => {
  const {
    user_id,
    name,
    craft_specialty,
    state,
    district,
    village,
    bio,
    heritage_years,
    languages,
    payout_upi,
  } = req.body || {};

  const uid = Number(user_id);
  if (!uid) return res.status(400).json({ error: 'user_id is required.' });

  const existing = db.prepare('SELECT * FROM artisans WHERE user_id = ?').get(uid);
  if (!existing) return res.status(404).json({ error: 'Artisan profile not found.' });

  db.prepare(`
    UPDATE artisans SET
      name = COALESCE(?, name),
      craft_specialty = COALESCE(?, craft_specialty),
      state = COALESCE(?, state),
      district = COALESCE(?, district),
      village = COALESCE(?, village),
      bio = COALESCE(?, bio),
      heritage_years = COALESCE(?, heritage_years),
      languages = COALESCE(?, languages),
      payout_upi = COALESCE(?, payout_upi)
    WHERE user_id = ?
  `).run(
    name !== undefined ? String(name).trim() : null,
    craft_specialty !== undefined ? String(craft_specialty).trim() : null,
    state !== undefined ? String(state).trim() : null,
    district !== undefined ? String(district).trim() : null,
    village !== undefined ? String(village).trim() : null,
    bio !== undefined ? String(bio).trim() : null,
    heritage_years !== undefined ? Number(heritage_years) : null,
    languages !== undefined ? String(languages).trim() : null,
    payout_upi !== undefined ? String(payout_upi).trim() : null,
    uid
  );

  res.json(db.prepare('SELECT * FROM artisans WHERE user_id = ?').get(uid));
});
app.get('/api/artisans', (req, res) => {
  const includePending = req.query.includePending === '1';
  const rows = includePending
    ? db.prepare('SELECT * FROM artisans ORDER BY featured_week DESC, approved ASC, id ASC').all()
    : db.prepare('SELECT * FROM artisans WHERE approved = 1 ORDER BY featured_week DESC, id ASC').all();
  res.json(rows);
});

app.post('/api/artisans/onboard', (req, res) => {
  const {
    user_id = null,
    name,
    craft_specialty,
    state,
    district,
    village,
    bio,
    heritage_years = 10,
    languages = 'Hindi',
    payout_upi = '',
  } = req.body || {};

  if (!name || !craft_specialty || !state || !district || !village || !bio) {
    return res.status(400).json({ error: 'Please complete all artisan profile fields.' });
  }

  const stmt = db.prepare(`
    INSERT INTO artisans (
      user_id, name, craft_specialty, state, district, village, bio,
      heritage_years, languages, avatar_url, studio_photo_url, approved,
      featured_week, payout_upi, total_earnings, pending_payout
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, 0, 0)
  `);

  const result = stmt.run(
    user_id,
    name.trim(),
    craft_specialty.trim(),
    state.trim(),
    district.trim(),
    village.trim(),
    bio.trim(),
    Number(heritage_years) || 10,
    languages.trim(),
    '/images/artisan-lakshmi.svg',
    '/images/craft-madhubani.jpg',
    payout_upi.trim() || 'artisan@upi'
  );

  const created = db.prepare('SELECT * FROM artisans WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(created);
});

app.patch('/api/artisans/:id/approve', (req, res) => {
  const { approved = 1 } = req.body || {};
  const id = Number(req.params.id);
  db.prepare('UPDATE artisans SET approved = ? WHERE id = ?').run(approved ? 1 : 0, id);
  const updated = db.prepare('SELECT * FROM artisans WHERE id = ?').get(id);
  if (!updated) return res.status(404).json({ error: 'Artisan not found.' });
  res.json(updated);
});

app.patch('/api/artisans/:id/feature', (req, res) => {
  const id = Number(req.params.id);
  const target = db.prepare('SELECT * FROM artisans WHERE id = ?').get(id);
  if (!target) return res.status(404).json({ error: 'Artisan not found.' });

  db.prepare('UPDATE artisans SET featured_week = 0').run();
  db.prepare('UPDATE artisans SET featured_week = 1, approved = 1 WHERE id = ?').run(id);
  res.json(db.prepare('SELECT * FROM artisans WHERE id = ?').get(id));
});

// ==================== PRODUCTS ====================
app.get('/api/products', (req, res) => {
  const { state, craft_form, minPrice, maxPrice, gi_only, search, artisan_id, include_all } = req.query;

  let query = `
    SELECT p.*, a.name as artisan_name, a.village as artisan_village,
           a.district as artisan_district, a.avatar_url as artisan_avatar,
           a.bio as artisan_bio, a.heritage_years, a.languages as artisan_languages,
           a.approved as artisan_approved
    FROM products p
    JOIN artisans a ON p.artisan_id = a.id
    WHERE 1=1
  `;
  const params = [];

  if (include_all !== '1') {
    query += ' AND a.approved = 1';
  }
  if (state && state !== 'All') {
    query += ' AND LOWER(p.state) = LOWER(?)';
    params.push(state);
  }
  if (craft_form && craft_form !== 'All') {
    query += ' AND LOWER(p.craft_form) = LOWER(?)';
    params.push(craft_form);
  }
  if (minPrice) {
    query += ' AND p.price_inr >= ?';
    params.push(Number(minPrice));
  }
  if (maxPrice) {
    query += ' AND p.price_inr <= ?';
    params.push(Number(maxPrice));
  }
  if (gi_only === 'true' || gi_only === '1') {
    query += ' AND p.gi_tagged = 1';
  }
  if (artisan_id) {
    query += ' AND p.artisan_id = ?';
    params.push(Number(artisan_id));
  }
  if (search) {
    query +=
      ' AND (LOWER(p.title) LIKE LOWER(?) OR LOWER(p.craft_form) LIKE LOWER(?) OR LOWER(p.state) LIKE LOWER(?) OR LOWER(p.district) LIKE LOWER(?) OR LOWER(COALESCE(p.artisan_location, \'\')) LIKE LOWER(?) OR LOWER(p.materials) LIKE LOWER(?) OR LOWER(p.description) LIKE LOWER(?) OR LOWER(a.name) LIKE LOWER(?))';
    const term = `%${search}%`;
    params.push(term, term, term, term, term, term, term, term);
  }

  query += ' ORDER BY p.featured DESC, p.id DESC';
  const products = db.prepare(query).all(...params);
  res.json(products);
});

app.get('/api/products/:id', (req, res) => {
  const id = Number(req.params.id);
  const product = db.prepare(`
    SELECT p.*, a.name as artisan_name, a.village as artisan_village,
           a.district as artisan_district, a.state as artisan_state,
           a.avatar_url as artisan_avatar, a.bio as artisan_bio,
           a.heritage_years, a.languages as artisan_languages,
           a.craft_specialty as artisan_specialty
    FROM products p
    JOIN artisans a ON p.artisan_id = a.id
    WHERE p.id = ?
  `).get(id);

  if (!product) {
    return res.status(404).json({ error: 'Craft listing not found.' });
  }
  res.json(product);
});

app.post('/api/products', (req, res) => {
  const {
    artisan_id = 1,
    title,
    craft_form,
    state,
    district,
    artisan_location,
    price_inr,
    stock,
    dispatch_days = 3,
    gi_tagged = false,
    gi_cert_number = null,
    materials,
    hours_to_craft = 16,
    description,
    size_weight = '',
    discount_percent = 0,
    shipping_details = '',
    behind_craft_note = 'Handcrafted in small batches at our village workshop using natural materials.',
    image_url,
    images = [],
    behind_craft_image_url = '/images/artisan-lakshmi.svg',
  } = req.body || {};

  const imageList = Array.isArray(images) && images.length > 0
    ? images.filter(Boolean)
    : image_url
    ? [image_url]
    : [];

  const resolvedLocation = (artisan_location || [district, state].filter(Boolean).join(', ')).trim();
  const locParts = resolvedLocation.split(',').map((s) => s.trim()).filter(Boolean);
  const resolvedState = (state || locParts[locParts.length - 1] || 'India').trim();
  const resolvedDistrict = (district || locParts[0] || resolvedLocation).trim();

  if (
    !title?.trim() ||
    !craft_form?.trim() ||
    !description?.trim() ||
    imageList.length === 0 ||
    !price_inr ||
    Number(price_inr) <= 0 ||
    stock === undefined ||
    stock === null ||
    stock === '' ||
    Number(stock) < 0 ||
    !materials?.trim() ||
    !resolvedLocation
  ) {
    return res.status(400).json({
      error:
        'Please fill all required fields: Name, Category, Description, Product Images, Price, Available Quantity, Materials Used, and Artisan Location.',
    });
  }

  const safeDiscount = Math.min(90, Math.max(0, Number(discount_percent) || 0));

  const stmt = db.prepare(`
    INSERT INTO products (
      artisan_id, title, craft_form, state, district, price_inr, stock, dispatch_days,
      gi_tagged, gi_verified, gi_cert_number, materials, hours_to_craft, description,
      behind_craft_note, image_url, behind_craft_image_url, rating, reviews_count, featured,
      artisan_location, size_weight, discount_percent, shipping_details, images_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, 5.0, 1, 0, ?, ?, ?, ?, ?)
  `);

  const result = stmt.run(
    Number(artisan_id),
    title.trim(),
    craft_form.trim(),
    resolvedState,
    resolvedDistrict,
    Number(price_inr),
    Number(stock),
    Number(dispatch_days) || 3,
    gi_tagged ? 1 : 0,
    gi_cert_number || (gi_tagged ? `GI-PENDING-${Date.now().toString().slice(-4)}` : null),
    materials.trim(),
    Number(hours_to_craft) || 16,
    description.trim(),
    behind_craft_note.trim(),
    imageList[0],
    behind_craft_image_url || '/images/artisan-lakshmi.svg',
    resolvedLocation,
    size_weight ? String(size_weight).trim() : null,
    safeDiscount,
    shipping_details ? String(shipping_details).trim() : null,
    JSON.stringify(imageList)
  );

  const created = db.prepare(`
    SELECT p.*, a.name as artisan_name, a.village as artisan_village
    FROM products p JOIN artisans a ON p.artisan_id = a.id
    WHERE p.id = ?
  `).get(result.lastInsertRowid);

  res.status(201).json(created);
});

app.patch('/api/products/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Product not found.' });

  const { stock, price_inr, gi_verified, gi_tagged, featured } = req.body || {};

  db.prepare(`
    UPDATE products SET
      stock = COALESCE(?, stock),
      price_inr = COALESCE(?, price_inr),
      gi_verified = COALESCE(?, gi_verified),
      gi_tagged = COALESCE(?, gi_tagged),
      featured = COALESCE(?, featured)
    WHERE id = ?
  `).run(
    stock !== undefined ? Number(stock) : null,
    price_inr !== undefined ? Number(price_inr) : null,
    gi_verified !== undefined ? (gi_verified ? 1 : 0) : null,
    gi_tagged !== undefined ? (gi_tagged ? 1 : 0) : null,
    featured !== undefined ? (featured ? 1 : 0) : null,
    id
  );

  res.json(db.prepare('SELECT * FROM products WHERE id = ?').get(id));
});

app.delete('/api/products/:id', (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM products WHERE id = ?').run(id);
  res.json({ deleted: true, id });
});

// ==================== WORKSHOPS ====================
app.get('/api/workshops', (req, res) => {
  const rows = db.prepare(`
    SELECT w.*, a.name as artisan_name, a.village as artisan_village,
           a.state as artisan_state, a.avatar_url as artisan_avatar
    FROM workshops w
    JOIN artisans a ON w.artisan_id = a.id
    ORDER BY w.id ASC
  `).all();
  res.json(rows);
});

app.post('/api/workshops/:id/book', (req, res) => {
  const workshopId = Number(req.params.id);
  const { user_id = null, attendee_name, attendee_email, attendee_phone, seats = 1 } = req.body || {};

  if (!attendee_name || !attendee_email || !attendee_phone) {
    return res.status(400).json({ error: 'Name, email, and phone number are required to book.' });
  }

  const workshop = db.prepare('SELECT * FROM workshops WHERE id = ?').get(workshopId);
  if (!workshop) return res.status(404).json({ error: 'Workshop not found.' });

  const seatsRequested = Math.max(1, Number(seats));
  const remaining = workshop.seats_total - workshop.seats_booked;
  if (seatsRequested > remaining) {
    return res.status(400).json({ error: `Only ${remaining} seat(s) left for this session.` });
  }

  const totalInr = workshop.price_inr * seatsRequested;
  db.prepare('UPDATE workshops SET seats_booked = seats_booked + ? WHERE id = ?').run(seatsRequested, workshopId);

  const result = db.prepare(`
    INSERT INTO workshop_bookings (workshop_id, user_id, attendee_name, attendee_email, attendee_phone, seats, total_inr)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(workshopId, user_id, attendee_name.trim(), attendee_email.trim(), attendee_phone.trim(), seatsRequested, totalInr);

  // Credit artisan earnings directly (zero middlemen!)
  db.prepare('UPDATE artisans SET total_earnings = total_earnings + ?, pending_payout = pending_payout + ? WHERE id = ?')
    .run(totalInr, totalInr, workshop.artisan_id);

  const booking = db.prepare('SELECT * FROM workshop_bookings WHERE id = ?').get(result.lastInsertRowid);
  const updatedWorkshop = db.prepare('SELECT * FROM workshops WHERE id = ?').get(workshopId);

  res.status(201).json({ booking, workshop: updatedWorkshop });
});

app.get('/api/workshop-bookings', (req, res) => {
  const userId = Number(req.query.user_id);
  if (!userId) return res.json([]);
  const rows = db.prepare(`
    SELECT wb.*, w.title as workshop_title, w.mode as workshop_mode,
           w.schedule_date, w.location, a.name as artisan_name
    FROM workshop_bookings wb
    JOIN workshops w ON wb.workshop_id = w.id
    JOIN artisans a ON w.artisan_id = a.id
    WHERE wb.user_id = ?
    ORDER BY wb.id DESC
  `).all(userId);
  res.json(rows);
});

// ==================== ORDERS & CHECKOUT ====================
app.get('/api/orders', (req, res) => {
  const { artisan_id, user_id } = req.query;
  const rows = user_id
    ? db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC').all(Number(user_id))
    : db.prepare('SELECT * FROM orders ORDER BY id DESC').all();

  const parsed = rows.map((row) => ({
    ...row,
    items: JSON.parse(row.items_json || '[]'),
  }));

  if (artisan_id) {
    const aid = Number(artisan_id);
    return res.json(
      parsed
        .filter((order) => order.items.some((item) => Number(item.artisan_id) === aid))
        .map((order) => {
          const artisanItems = order.items.filter((item) => Number(item.artisan_id) === aid);
          const artisanSubtotal = artisanItems.reduce(
            (sum, item) => sum + Number(item.price_inr) * Number(item.quantity),
            0
          );
          return {
            ...order,
            items: artisanItems,
            subtotal_inr: artisanSubtotal,
          };
        })
    );
  }
  res.json(parsed);
});

app.post('/api/orders', (req, res) => {
  const {
    user_id = null,
    buyer_name,
    buyer_phone,
    address_line,
    city,
    state,
    pin_code,
    payment_method,
    items,
  } = req.body || {};

  if (!buyer_name || !buyer_phone || !address_line || !city || !state || !pin_code || !payment_method) {
    return res.status(400).json({ error: 'All shipping and payment details are required.' });
  }
  if (!/^[1-9][0-9]{5}$/.test(String(pin_code).trim())) {
    return res.status(400).json({ error: 'Please enter a valid 6-digit Indian PIN code (e.g., 560001).' });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Your cart is empty.' });
  }

  let subtotal = 0;
  const enrichedItems = [];

  for (const cartItem of items) {
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(cartItem.product_id));
    if (!product) {
      return res.status(400).json({ error: `Product #${cartItem.product_id} no longer exists.` });
    }
    const qty = Math.max(1, Number(cartItem.quantity || 1));
    if (product.stock < qty) {
      return res.status(400).json({ error: `Insufficient stock for ${product.title}.` });
    }

    const discount = Math.min(90, Math.max(0, Number(product.discount_percent) || 0));
    const unitPrice = discount > 0 ? Math.round(product.price_inr * (1 - discount / 100)) : product.price_inr;

    subtotal += unitPrice * qty;
    enrichedItems.push({
      product_id: product.id,
      artisan_id: product.artisan_id,
      title: product.title,
      price_inr: unitPrice,
      quantity: qty,
      image_url: product.image_url,
    });
  }

  // Indian Handicraft GST: 12% standard GST breakdown (6% CGST + 6% SGST)
  const gstInr = Math.round(subtotal * 0.12);
  const shippingInr = subtotal >= 3000 ? 0 : 149;
  const totalInr = subtotal + gstInr + shippingInr;
  const orderCode = `KS-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

  // Deduct stock and credit artisan earnings directly
  for (const item of enrichedItems) {
    db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?').run(item.quantity, item.product_id);
    const artisanShare = item.price_inr * item.quantity;
    db.prepare('UPDATE artisans SET total_earnings = total_earnings + ?, pending_payout = pending_payout + ? WHERE id = ?')
      .run(artisanShare, artisanShare, item.artisan_id);
  }

  const result = db.prepare(`
    INSERT INTO orders (
      order_code, user_id, buyer_name, buyer_phone, address_line, city, state,
      pin_code, payment_method, subtotal_inr, gst_inr, shipping_inr, total_inr, status, items_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Confirmed', ?)
  `).run(
    orderCode,
    user_id,
    buyer_name.trim(),
    buyer_phone.trim(),
    address_line.trim(),
    city.trim(),
    state.trim(),
    String(pin_code).trim(),
    payment_method,
    subtotal,
    gstInr,
    shippingInr,
    totalInr,
    JSON.stringify(enrichedItems)
  );

  const created = db.prepare('SELECT * FROM orders WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ ...created, items: enrichedItems });
});

app.patch('/api/orders/:id/status', (req, res) => {
  const id = Number(req.params.id);
  const { status } = req.body || {};
  const allowed = ['Confirmed', 'Crafting', 'Dispatched', 'Delivered'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid order status.' });
  }
  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, id);
  const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  if (!updated) return res.status(404).json({ error: 'Order not found.' });
  res.json({ ...updated, items: JSON.parse(updated.items_json || '[]') });
});

// ==================== STORIES ====================
app.get('/api/stories', (req, res) => {
  const rows = db.prepare(`
    SELECT s.*, a.name as artisan_name, a.village as artisan_village
    FROM stories s
    LEFT JOIN artisans a ON s.artisan_id = a.id
    ORDER BY s.featured DESC, s.id DESC
  `).all();
  res.json(rows);
});

app.patch('/api/stories/:id/feature', (req, res) => {
  const id = Number(req.params.id);
  const { featured } = req.body || {};
  db.prepare('UPDATE stories SET featured = ? WHERE id = ?').run(featured ? 1 : 0, id);
  res.json(db.prepare('SELECT * FROM stories WHERE id = ?').get(id));
});

app.post('/api/stories', (req, res) => {
  const { title, subtitle, state, excerpt, content, artisan_id = 1, cover_url = '/images/craft-madhubani.jpg' } = req.body || {};
  if (!title || !subtitle || !state || !excerpt || !content) {
    return res.status(400).json({ error: 'All story fields are required.' });
  }
  const result = db.prepare(`
    INSERT INTO stories (title, subtitle, artisan_id, state, excerpt, content, cover_url, featured)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1)
  `).run(title.trim(), subtitle.trim(), Number(artisan_id), state.trim(), excerpt.trim(), content.trim(), cover_url);
  res.status(201).json(db.prepare('SELECT * FROM stories WHERE id = ?').get(result.lastInsertRowid));
});

// ==================== AI VOICE TRANSCRIPTION (4 LANGUAGES) ====================
const VOICE_LANG_NAMES = {
  en: 'English',
  kn: 'Kannada',
  hi: 'Hindi',
  ta: 'Tamil',
};

function getConfiguredAiVoiceProvider() {
  if (process.env.GEMINI_API_KEY) return 'gemini-audio';
  if (process.env.GROQ_API_KEY) return 'groq-whisper';
  if (process.env.OPENAI_API_KEY) return 'openai-whisper';
  return 'browser-speech';
}

app.get('/api/ai/status', (req, res) => {
  const provider = getConfiguredAiVoiceProvider();
  res.json({
    provider,
    cloudAiEnabled: provider !== 'browser-speech',
    supportedLanguages: ['en', 'kn', 'hi', 'ta'],
  });
});

app.post('/api/ai/transcribe', async (req, res) => {
  const { audioBase64, mimeType = 'audio/webm', language = 'en' } = req.body || {};
  const langCode = ['en', 'kn', 'hi', 'ta'].includes(language) ? language : 'en';
  const langName = VOICE_LANG_NAMES[langCode];

  if (!audioBase64) {
    return res.status(400).json({ error: 'Audio data is required for AI transcription.' });
  }

  const provider = getConfiguredAiVoiceProvider();
  if (provider === 'browser-speech') {
    return res.status(200).json({
      fallback: true,
      provider: 'browser-speech',
      text: '',
      message: 'No cloud AI key set in .env; using browser Speech AI.',
    });
  }

  try {
    const cleanBase64 = String(audioBase64).replace(/^data:[^,]+,/, '').trim();
    const buffer = Buffer.from(cleanBase64, 'base64');

    if (provider === 'groq-whisper' || provider === 'openai-whisper') {
      const apiUrl =
        provider === 'groq-whisper'
          ? 'https://api.groq.com/openai/v1/audio/transcriptions'
          : 'https://api.openai.com/v1/audio/transcriptions';
      const apiKey =
        provider === 'groq-whisper' ? process.env.GROQ_API_KEY : process.env.OPENAI_API_KEY;
      const model = provider === 'groq-whisper' ? 'whisper-large-v3-turbo' : 'whisper-1';

      const form = new FormData();
      const ext = mimeType.includes('mp4') ? 'm4a' : mimeType.includes('wav') ? 'wav' : 'webm';
      form.append('file', new Blob([buffer], { type: mimeType }), `voice.${ext}`);
      form.append('model', model);
      form.append('language', langCode);

      const aiRes = await fetch(apiUrl, {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}` },
        body: form,
      });
      const aiData = await aiRes.json();
      if (!aiRes.ok) {
        return res.status(502).json({ error: aiData?.error?.message || 'Whisper AI transcription failed.' });
      }
      return res.json({ text: (aiData.text || '').trim(), provider, language: langCode });
    }

    // Gemini Multimodal Audio Transcription
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(
      process.env.GEMINI_API_KEY
    )}`;
    const gemRes = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `Transcribe this spoken audio accurately in ${langName} (${langCode}). Return ONLY the transcribed words in ${langName} script without any extra commentary.`,
              },
              {
                inlineData: {
                  mimeType: mimeType.split(';')[0] || 'audio/webm',
                  data: cleanBase64,
                },
              },
            ],
          },
        ],
      }),
    });
    const gemData = await gemRes.json();
    if (!gemRes.ok) {
      return res.status(502).json({ error: gemData?.error?.message || 'Gemini AI transcription failed.' });
    }
    const text = gemData?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
    return res.json({ text, provider: 'gemini-audio', language: langCode });
  } catch (err) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'AI voice error.' });
  }
});

// Serve built React app in production if dist/ exists
const distPath = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) {
      res.sendFile(path.join(distPath, 'index.html'));
    }
  });
}

app.listen(PORT, () => {
  console.log(`Kalasetu API server running on http://localhost:${PORT}`);
});
