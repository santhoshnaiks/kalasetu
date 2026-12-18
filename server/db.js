const { DatabaseSync } = require('node:sqlite');
const crypto = require('node:crypto');
const path = require('node:path');
const fs = require('node:fs');

const dbPath = process.env.DB_PATH || path.join(__dirname, 'kalasetu.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });
const db = new DatabaseSync(dbPath);

function hashPassword(password) {
  const salt = 'kalasetu_heritage_salt_v1';
  return crypto.scryptSync(password, salt, 32).toString('hex');
}

function initDb() {
  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      phone TEXT,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('buyer', 'artisan', 'admin')),
      language TEXT DEFAULT 'en',
      avatar_url TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS artisans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      name TEXT NOT NULL,
      craft_specialty TEXT NOT NULL,
      state TEXT NOT NULL,
      district TEXT NOT NULL,
      village TEXT NOT NULL,
      bio TEXT NOT NULL,
      heritage_years INTEGER DEFAULT 15,
      languages TEXT DEFAULT 'Hindi, English',
      avatar_url TEXT NOT NULL,
      studio_photo_url TEXT NOT NULL,
      approved INTEGER DEFAULT 1,
      featured_week INTEGER DEFAULT 0,
      payout_upi TEXT DEFAULT 'artisan@upi',
      total_earnings INTEGER DEFAULT 0,
      pending_payout INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      artisan_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      craft_form TEXT NOT NULL,
      state TEXT NOT NULL,
      district TEXT NOT NULL,
      price_inr INTEGER NOT NULL,
      stock INTEGER DEFAULT 5,
      dispatch_days INTEGER DEFAULT 3,
      gi_tagged INTEGER DEFAULT 0,
      gi_verified INTEGER DEFAULT 0,
      gi_cert_number TEXT,
      materials TEXT NOT NULL,
      hours_to_craft INTEGER NOT NULL,
      description TEXT NOT NULL,
      behind_craft_note TEXT NOT NULL,
      image_url TEXT NOT NULL,
      behind_craft_image_url TEXT NOT NULL,
      rating REAL DEFAULT 4.8,
      reviews_count INTEGER DEFAULT 12,
      featured INTEGER DEFAULT 0,
      artisan_location TEXT,
      size_weight TEXT,
      discount_percent INTEGER DEFAULT 0,
      shipping_details TEXT,
      images_json TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (artisan_id) REFERENCES artisans(id)
    );

    CREATE TABLE IF NOT EXISTS workshops (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      artisan_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      craft_form TEXT NOT NULL,
      mode TEXT NOT NULL CHECK(mode IN ('Online Live', 'In-Person Studio')),
      location TEXT NOT NULL,
      schedule_date TEXT NOT NULL,
      duration_hours REAL NOT NULL,
      price_inr INTEGER NOT NULL,
      seats_total INTEGER NOT NULL,
      seats_booked INTEGER DEFAULT 0,
      description TEXT NOT NULL,
      materials_included TEXT NOT NULL,
      image_url TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (artisan_id) REFERENCES artisans(id)
    );

    CREATE TABLE IF NOT EXISTS workshop_bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      workshop_id INTEGER NOT NULL,
      user_id INTEGER,
      attendee_name TEXT NOT NULL,
      attendee_email TEXT NOT NULL,
      attendee_phone TEXT NOT NULL,
      seats INTEGER DEFAULT 1,
      total_inr INTEGER NOT NULL,
      status TEXT DEFAULT 'Confirmed',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (workshop_id) REFERENCES workshops(id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT UNIQUE NOT NULL,
      user_id INTEGER,
      buyer_name TEXT NOT NULL,
      buyer_phone TEXT NOT NULL,
      address_line TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      pin_code TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      subtotal_inr INTEGER NOT NULL,
      gst_inr INTEGER NOT NULL,
      shipping_inr INTEGER NOT NULL,
      total_inr INTEGER NOT NULL,
      status TEXT DEFAULT 'Confirmed',
      items_json TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS stories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      artisan_id INTEGER,
      state TEXT NOT NULL,
      excerpt TEXT NOT NULL,
      content TEXT NOT NULL,
      cover_url TEXT NOT NULL,
      featured INTEGER DEFAULT 1,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  try {
    db.exec('ALTER TABLE users ADD COLUMN phone TEXT');
  } catch {
    // column already exists
  }
  const productMigrations = [
    'ALTER TABLE products ADD COLUMN artisan_location TEXT',
    'ALTER TABLE products ADD COLUMN size_weight TEXT',
    'ALTER TABLE products ADD COLUMN discount_percent INTEGER DEFAULT 0',
    'ALTER TABLE products ADD COLUMN shipping_details TEXT',
    'ALTER TABLE products ADD COLUMN images_json TEXT',
  ];
  for (const sql of productMigrations) {
    try {
      db.exec(sql);
    } catch {
      // column already exists
    }
  }

  const countUsers = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  if (countUsers === 0) {
    seedDatabase();
  } else {
    // Ensure demo artisan user_id=2 only owns Lakshmi Devi Jha (id=2), not Raghavendra Gowda (id=1)
    db.prepare('UPDATE artisans SET user_id = NULL WHERE id = 1 AND user_id = 2').run();
  }
}

function seedDatabase() {
  const demoPass = hashPassword('kalasetu123');

  const insertUser = db.prepare(
    'INSERT INTO users (name, email, password_hash, role, language, avatar_url) VALUES (?, ?, ?, ?, ?, ?)'
  );
  insertUser.run('Ananya Sharma', 'buyer@kalasetu.in', demoPass, 'buyer', 'en', '/images/artisan-meenakshi.png');
  insertUser.run('Lakshmi Devi', 'artisan@kalasetu.in', demoPass, 'artisan', 'hi', '/images/artisan-lakshmi.png');
  insertUser.run('Vikramaditya Rao', 'admin@kalasetu.in', demoPass, 'admin', 'en', '/images/artisan-raman.png');

  const insertArtisan = db.prepare(`
    INSERT INTO artisans (
      user_id, name, craft_specialty, state, district, village, bio, heritage_years,
      languages, avatar_url, studio_photo_url, approved, featured_week, payout_upi,
      total_earnings, pending_payout
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // 1. Karnataka - Channapatna
  insertArtisan.run(
    null,
    'Raghavendra Gowda',
    'Channapatna Lacquerware',
    'Karnataka',
    'Ramanagara',
    'Channapatna',
    'Third-generation woodturner crafting heirloom ivory-wood (Aale mara) toys colored exclusively with organic turmeric, indigo, and lac.',
    28,
    'Kannada, Hindi, English',
    '/images/artisan-raman.jpg',
    '/images/craft-channapatna.jpg',
    1,
    1,
    'raghavendra.craft@okaxis',
    148500,
    12400
  );

  // 2. Bihar - Madhubani
  insertArtisan.run(
    2,
    'Lakshmi Devi Jha',
    'Mithila Madhubani Art',
    'Bihar',
    'Madhubani',
    'Jitwarpur',
    'National Merit awardee preserving Kachni and Bharni lineages on handmade paper using bamboo nibs, lamp soot, and bougainvillea pigments.',
    34,
    'Maithili, Hindi',
    '/images/artisan-lakshmi.svg',
    '/images/craft-madhubani.jpg',
    1,
    0,
    'lakshmi.mithila@sbi',
    192000,
    18500
  );

  // 3. Telangana - Pochampally Ikat
  insertArtisan.run(
    null,
    'Padma & Narayana Weaver Collective',
    'Pochampally Double Ikat',
    'Telangana',
    'Yadadri Bhuvanagiri',
    'Bhoodan Pochampally',
    'Master pit-loom weavers tying and resist-dyeing thousands of silk threads before a single weft is thrown across the shuttle.',
    42,
    'Telugu, Hindi',
    '/images/artisan-padma.svg',
    '/images/craft-pochampally.jpg',
    1,
    0,
    'pochampally.loom@upi',
    264000,
    24000
  );

  // 4. Rajasthan - Blue Pottery
  insertArtisan.run(
    null,
    'Gopal Kumhar',
    'Jaipur Blue Pottery',
    'Rajasthan',
    'Jaipur',
    'Sanganer',
    'Shaping quartz stone powder, fuller’s earth, and cobalt oxide glazes into luminous Turko-Persian inspired vessels without a single speck of clay.',
    22,
    'Rajasthani, Hindi, English',
    '/images/artisan-gopal.svg',
    '/images/craft-bluepottery.svg',
    1,
    0,
    'gopal.bluepottery@icici',
    118900,
    8900
  );

  // 5. Maharashtra - Warli
  insertArtisan.run(
    null,
    'Jivya Savara Studio',
    'Warli Tribal Painting',
    'Maharashtra',
    'Palghar',
    'Ganjad, Dahanu',
    'Celebrating the harmony of Sahyadri forests, Tarpa harvest dances, and sacred Chowk geometry with hand-ground rice paste on geru earth.',
    19,
    'Marathi, Warli, Hindi',
    '/images/artisan-meenakshi.svg',
    '/images/craft-warli.svg',
    1,
    0,
    'savara.warli@ybl',
    86400,
    6200
  );

  // 6. West Bengal - Bankura Terracotta & Uttar Pradesh - Banarasi
  insertArtisan.run(
    null,
    'Subhash Kumbhakar',
    'Bankura Terracotta',
    'West Bengal',
    'Bankura',
    'Panchmura',
    'Hand-throwing hollow clay cylinders on a wooden wheel and firing them in wood-ash kilns to birth the iconic elongated Bankura horse.',
    31,
    'Bengali, Hindi',
    '/images/artisan-raman.jpg',
    '/images/craft-terracotta.svg',
    1,
    0,
    'panchmura.clay@sbi',
    94200,
    7800
  );

  // 7. Pending Artisan for Admin Approval Demo
  insertArtisan.run(
    null,
    'Meera Kanjilal',
    'Kantha Hand Embroidery',
    'West Bengal',
    'Birbhum',
    'Bolpur',
    'Upcycling vintage mulberry silks with fine running-stitch narratives depicting rural folklore and lotus motifs.',
    11,
    'Bengali, English',
    '/images/artisan-lakshmi.svg',
    '/images/craft-banarasi.jpg',
    0,
    0,
    'meera.kantha@upi',
    0,
    0
  );

  const insertProduct = db.prepare(`
    INSERT INTO products (
      artisan_id, title, craft_form, state, district, price_inr, stock, dispatch_days,
      gi_tagged, gi_verified, gi_cert_number, materials, hours_to_craft, description,
      behind_craft_note, image_url, behind_craft_image_url, rating, reviews_count, featured
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // 1
  insertProduct.run(
    1,
    'Heirloom Channapatna Royal Procession Set (9 Pieces)',
    'Lacquerware Woodcraft',
    'Karnataka',
    'Ramanagara',
    2450,
    14,
    2,
    1,
    1,
    'GI-KAR-0023-2005',
    'Seasoned Wrightia tinctoria (Ivory Wood), Natural Lac, Turmeric & Indigo Dyes',
    18,
    'Hand-turned wooden figurines polished on a spinning lathe with screw-pine leaves for a child-safe, glass-like organic sheen.',
    'Each elephant and drummer is carved from a single cured log dried for 6 months in shade, then colored solely by friction heat.',
    '/images/craft-channapatna.jpg',
    '/images/artisan-raman.jpg',
    4.9,
    46,
    1
  );

  // 2
  insertProduct.run(
    2,
    'Tree of Life (Kalpavriksha) Madhubani Painting',
    'Madhubani Painting',
    'Bihar',
    'Madhubani',
    5800,
    3,
    4,
    1,
    1,
    'GI-BIH-0037-2007',
    'Cow-dung treated Handmade Paper, Bamboo Pen, Mineral & Flower Pigments',
    64,
    'Intricate Bharni and Kachni line work symbolizing cosmic abundance, birds in harmony, and sacred lotus borders.',
    'Painted over three weeks using crushed marigold petals, palash blossoms, and rice-water binders without synthetic brushes.',
    '/images/craft-madhubani.jpg',
    '/images/artisan-lakshmi.svg',
    5.0,
    31,
    1
  );

  // 3
  insertProduct.run(
    3,
    'Pochampally Double Ikat Mulberry Silk Saree',
    'Ikat Handloom',
    'Telangana',
    'Yadadri Bhuvanagiri',
    14500,
    2,
    3,
    1,
    1,
    'GI-TEL-0004-2005',
    '100% Pure Mulberry Silk, Natural Indigo & Madder Root Dyes',
    120,
    'Featuring signature geometric Navratna diamonds where both warp and weft yarns are resist-dyed prior to weaving.',
    'Over 4,800 precision knots are hand-tied on the wooden tie-dye frame before Padma & Narayana weave 5 yards on the pit loom.',
    '/images/craft-pochampally.jpg',
    '/images/artisan-padma.svg',
    4.9,
    24,
    1
  );

  // 4
  insertProduct.run(
    4,
    'Sanganer Cobalt & Turquoise Blue Pottery Amphora',
    'Blue Pottery',
    'Rajasthan',
    'Jaipur',
    3200,
    9,
    3,
    1,
    1,
    'GI-RAJ-0061-2008',
    'Crushed Quartz Stone, Multani Mitti, Gum Katira, Cobalt Oxide Glaze',
    26,
    'Translucent, crack-free decorative vessel hand-painted with Mughal-era floral arabesques and fired at 850°C.',
    'Unlike standard earthenware, Jaipur Blue Pottery uses zero clay—making the body luminous and resistant to moisture.',
    '/images/craft-bluepottery.svg',
    '/images/artisan-gopal.svg',
    4.8,
    38,
    1
  );

  // 5
  insertProduct.run(
    5,
    'Tarpa Harvest Circle — Original Warli Canvas',
    'Warli Tribal Art',
    'Maharashtra',
    'Palghar',
    4100,
    4,
    3,
    1,
    1,
    'GI-MAH-0432-2014',
    'Handspun Cotton Canvas, Red Geru Earth Wash, Hand-ground Rice Flour Paste',
    36,
    'A living chronicle of community harvest celebration where triangles symbolize mountains, trees, and dancers linked hand-in-hand.',
    'Painted with a chewed bamboo twig dipped in sun-dried Kolam rice paste mixed with natural acacia gum.',
    '/images/craft-warli.svg',
    '/images/artisan-meenakshi.svg',
    4.9,
    19,
    0
  );

  // 6
  insertProduct.run(
    6,
    'Panchmura Bankura Terracotta Horse Pair (18 Inch)',
    'Terracotta Sculpture',
    'West Bengal',
    'Bankura',
    2950,
    7,
    5,
    1,
    1,
    'GI-WB-0516-2018',
    'Alluvial Dwarakeswar River Clay, Wood-Ash Kiln Firing',
    32,
    'Iconic long-necked Bankura horse symbolizing devotion and sculptural grace, crafted in hollow joined segments.',
    'Assembled from wheel-thrown cylinders and slow-fired over sal-wood embers for the signature burnt-sienna finish.',
    '/images/craft-terracotta.svg',
    '/images/artisan-raman.jpg',
    4.8,
    27,
    0
  );

  // 7
  insertProduct.run(
    3,
    'Telia Rumal Geometric Cushion Cover Set (Set of 2)',
    'Ikat Handloom',
    'Telangana',
    'Yadadri Bhuvanagiri',
    1850,
    16,
    2,
    1,
    0,
    'GI-TEL-0199-2019',
    'Unbleached Organic Cotton, Castor Oil & Alizarin Dye',
    22,
    'Deep crimson and charcoal lattice weave inspired by historic coastal Telia Rumal textiles.',
    'Cotton yarns are steeped in sweet-oil and cow-dung emulsion for 14 days so the crimson madder bonds permanently.',
    '/images/craft-pochampally.jpg',
    '/images/artisan-padma.svg',
    4.7,
    15,
    0
  );

  // 8
  insertProduct.run(
    4,
    'Bagru Dabu Mud-Resist Indigo Table Runner',
    'Block Printing',
    'Rajasthan',
    'Jaipur',
    1650,
    18,
    2,
    0,
    0,
    null,
    'Handloom Cambric Cotton, Natural Vat Indigo, Teakwood Carving Blocks',
    14,
    'Crisp botanical bootis printed using carved teakwood blocks and black river-mud dabu resist before indigo dipping.',
    'Printed by hand at dawn when Jaipur’s dry air cures the mud-resist paste evenly along the fabric edge.',
    '/images/craft-bluepottery.svg',
    '/images/artisan-gopal.svg',
    4.8,
    22,
    0
  );

  // 9
  insertProduct.run(
    1,
    'Kinnal & Channapatna Natural Wood Spice Box',
    'Lacquerware Woodcraft',
    'Karnataka',
    'Ramanagara',
    1950,
    11,
    2,
    1,
    1,
    'GI-KAR-0023-2005',
    'Haldu Timber, Food-Grade Beeswax & Lac Finish',
    12,
    'Seven-chamber heirloom spice box turned from single-piece sustainably felled timber with precision-fitted lid.',
    'Finished with pure beeswax and natural resin so spices stay aromatic without any synthetic varnish.',
    '/images/craft-channapatna.jpg',
    '/images/artisan-raman.jpg',
    4.9,
    41,
    0
  );

  // 10
  insertProduct.run(
    2,
    'Banarasi & Mithila Handpainted Silk Stole',
    'Handwoven & Painted Textile',
    'Uttar Pradesh',
    'Varanasi',
    6400,
    5,
    4,
    1,
    0,
    'GI-UP-0099-2009',
    'Katan Mulberry Silk, Zari Borders, Natural Floral Dyes',
    48,
    'A rare bridge between Varanasi silk weavers and Mithila women painters — handloom Katan silk adorned with fine peacocks.',
    'Two craft clusters collaborated directly via Kalasetu to preserve heirloom motifs across river valleys.',
    '/images/craft-banarasi.jpg',
    '/images/artisan-lakshmi.svg',
    5.0,
    14,
    1
  );

  const insertWorkshop = db.prepare(`
    INSERT INTO workshops (
      artisan_id, title, craft_form, mode, location, schedule_date, duration_hours,
      price_inr, seats_total, seats_booked, description, materials_included, image_url
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertWorkshop.run(
    5,
    'Sacred Geometry: Warli Painting with Rice Paste',
    'Warli Tribal Art',
    'Online Live',
    'Zoom + Bilingual Hindi/English Kit Shipped',
    'Saturday, 26 Dec • 4:00 PM IST',
    2.5,
    1250,
    25,
    17,
    'Learn traditional Tarpa circle compositions, triangle proportions, and natural geru earth preparation directly with Jivya Savara Studio.',
    'Pre-shipped terracotta-toned cotton canvas, bamboo nibs & organic rice binder guide',
    '/images/craft-warli.svg'
  );

  insertWorkshop.run(
    4,
    'Jaipur Blue Pottery Glazing & Brushwork Intensive',
    'Blue Pottery',
    'In-Person Studio',
    'Sanganer Heritage Kiln, Jaipur',
    'Sunday, 27 Dec • 10:30 AM IST',
    4.0,
    2800,
    12,
    8,
    'Hands-on studio immersion crafting a 6-inch quartz ceramic tile with cobalt oxide brushwork and traditional firing walkthrough.',
    'All quartz moulds, cobalt/turquoise mineral pigments, brushes & studio firing',
    '/images/craft-bluepottery.svg'
  );

  insertWorkshop.run(
    2,
    'Mithila Kachni Linework & Natural Pigment Brewing',
    'Madhubani Painting',
    'Online Live',
    'Live Interactive Studio from Jitwarpur',
    'Wednesday, 30 Dec • 6:00 PM IST',
    2.0,
    999,
    30,
    21,
    'Master double-line border framing, peacock motifs, and how to extract vibrant yellow and indigo dyes from kitchen botanicals.',
    'Digital motif workbook + live critique + lifetime recording',
    '/images/craft-madhubani.jpg'
  );

  insertWorkshop.run(
    1,
    'Lathe Turning & Organic Lac Coloring Demonstration',
    'Lacquerware Woodcraft',
    'In-Person Studio',
    'Channapatna Craft Village, Karnataka',
    'Saturday, 2 Jan • 11:00 AM IST',
    3.5,
    1850,
    10,
    4,
    'Step inside Raghavendra’s woodturning workshop to shape your own wooden spinning top and polish it with natural turmeric lac.',
    'Cured Aale Mara wood blank, natural lac sticks & screw-pine polishing leaf',
    '/images/craft-channapatna.jpg'
  );

  const insertStory = db.prepare(`
    INSERT INTO stories (title, subtitle, artisan_id, state, excerpt, content, cover_url, featured)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertStory.run(
    'Why 4,800 Knots Must Be Tied Before Weaving Begins',
    'Inside Bhoodan Pochampally’s Double Ikat Pit Looms',
    3,
    'Telangana',
    'Unlike printed textiles, Double Ikat lives inside the thread itself — demanding mathematical precision before a shuttle ever moves.',
    'In Bhoodan Pochampally, weaving begins weeks before the loom clacks. Master weavers stretch silk warps onto semi-circular frames and tie rubber strips around bundles of threads to resist indigo and madder baths. When woven, every diamond aligns to the millimeter.',
    '/images/craft-pochampally.jpg',
    1
  );

  insertStory.run(
    'Clayless Pottery: The Quartz Alchemy of Sanganer',
    'Preserving Jaipur’s 14th-Century Turko-Persian Lineage',
    4,
    'Rajasthan',
    'No clay touches the potter’s wheel in Jaipur Blue Pottery — only crushed quartz stone, glass powder, and multani mitti.',
    'The secret of Blue Pottery’s unmistakable glaze lies in its mineral paste. By eliminating clay, vessels resist cracking and glow with jewel-toned cobalt and copper oxides after a single wood-fired bake.',
    '/images/craft-bluepottery.svg',
    1
  );

  insertStory.run(
    'From Shade-Dried Timber to Child-Safe Turmeric Lac',
    'How Channapatna Toymakers Replaced Plastic Forever',
    1,
    'Karnataka',
    'Two centuries ago, Tipu Sultan invited Persian lacquer artisans to Channapatna. Today, fourth-generation families keep every pigment edible.',
    'Using Wrightia tinctoria wood cured for half a year, artisans press solid lac sticks mixed with turmeric, kumkum, and indigo against the spinning wood. Friction melts the resin, sealing the color under a mirror sheen polished with dry kewda leaves.',
    '/images/craft-channapatna.jpg',
    1
  );
}

module.exports = { db, initDb, hashPassword };
