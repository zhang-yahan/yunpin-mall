/**
 * SQLite database layer (sql.js = SQLite compiled to WebAssembly, no native build).
 * Loads a persisted database if present, otherwise seeds from the recovered
 * MySQL data exported from the original XAMPP installation.
 *
 * v2 (2026-12-16): added member system, addresses, favorites, footprints,
 * reviews, coupons. Migration is idempotent — existing products/orders are kept.
 */
const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');
const bcrypt = require('bcryptjs');

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'site.db');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  price REAL NOT NULL DEFAULT 0,
  image TEXT NOT NULL DEFAULT '',
  stock INTEGER NOT NULL DEFAULT 100,
  status TEXT NOT NULL DEFAULT 'active',
  sort_order INTEGER NOT NULL DEFAULT 0,
  specs TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_no TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT NOT NULL,
  remark TEXT NOT NULL DEFAULT '',
  total_amount REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  pay_method TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  paid_at TEXT
);
CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL DEFAULT 0,
  product_name TEXT NOT NULL,
  price REAL NOT NULL DEFAULT 0,
  quantity INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL DEFAULT '',
  contact TEXT NOT NULL DEFAULT '',
  msg_type TEXT NOT NULL DEFAULT '咨询',
  content TEXT NOT NULL DEFAULT '',
  reply TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  replied_at TEXT
);
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS addresses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  receiver TEXT NOT NULL,
  phone TEXT NOT NULL,
  region TEXT NOT NULL DEFAULT '',
  detail TEXT NOT NULL DEFAULT '',
  is_default INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS favorites (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  UNIQUE(user_id, product_id)
);
CREATE TABLE IF NOT EXISTS footprints (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  product_id INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL DEFAULT 0,
  username TEXT NOT NULL DEFAULT '匿名买家',
  rating INTEGER NOT NULL DEFAULT 5,
  content TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'approved',
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS coupons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  amount REAL NOT NULL DEFAULT 0,
  min_amount REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE TABLE IF NOT EXISTS user_coupons (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  coupon_id INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'unused',
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  UNIQUE(user_id, coupon_id)
);
`;

/* Data recovered from the original XAMPP MySQL database (2026-10-22 state). */
const SEED = {
  products: [
    [1, '云南普洱生茶饼 357g', '茶叶', '选用云南大叶种晒青毛茶，条索肥壮，汤色金黄明亮，回甘持久。越陈越香，自饮送礼皆宜。', 68.00, 'uploads/products/tea.jpg', 46, 'active', 1, '', '2026-10-15 14:36:30'],
    [2, '现烤玫瑰鲜花饼 10枚装', '零食', '采用食用重瓣玫瑰花瓣，现烤现发，酥皮层次分明，咬开有真实玫瑰花香，云南经典伴手礼。', 39.90, 'uploads/products/pastry.jpg', 120, 'active', 2, '', '2026-10-15 14:36:30'],
    [3, '云南小粒咖啡 新鲜烘焙 250g', '冲调', '高海拔阿拉比卡豆，中深度烘焙，坚果巧克力风味，酸质明亮，适合手冲与美式。', 49.00, 'uploads/products/coffee.jpg', 80, 'active', 3, '', '2026-10-15 14:36:30'],
    [4, '云南野生核桃仁 500g', '零食', '大理漾濞薄壳核桃，手工剥仁，饱满香脆，无漂白无添加，孕妇儿童零食。', 45.00, 'uploads/products/walnut.jpg', 60, 'active', 4, '', '2026-10-15 14:36:30'],
    [5, '宣威火腿切片 200g', '肉制品', '三年发酵老火腿，肥瘦相间，咸香醇厚，煲汤炒菜提鲜必备。', 58.00, 'uploads/products/ham.jpg', 40, 'active', 5, '', '2026-10-15 14:36:30'],
    [6, '文山三七花 100g', '茶叶', '文山原产四年花，花朵饱满，泡水饮用回甘，独立包装。', 79.00, 'uploads/products/herb.jpg', 30, 'active', 6, '', '2026-10-15 14:36:30'],
  ],
  orders: [
    [1, '202610151440339949', '张雅涵', '13577978891', '云南农业大学', '测试', 136.00, 'pending', '', '2026-10-15 14:40:33', null],
    [2, '202610151440446944', '张雅涵', '13577978891', '云南农业大学', '测试', 136.00, 'paid', '微信支付', '2026-10-15 14:40:44', '2026-10-15 14:40:53'],
  ],
  order_items: [
    [1, 1, 1, '云南普洱生茶饼 357g', 68.00, 2],
    [2, 2, 1, '云南普洱生茶饼 357g', 68.00, 2],
  ],
  settings: [
    ['site_name', '云品优选'],
    ['site_slogan', '云南特产 · 产地直发'],
    ['items_per_page', '8'],
    ['comment_enabled', '1'],
    ['comment_moderate', '1'],
  ],
};

let db = null;
let inTransaction = false;
let warned = false;

function persist() {
  if (!db || inTransaction) return;
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    const bytes = db.export();
    fs.writeFileSync(DB_FILE, Buffer.from(bytes));
  } catch (e) {
    /* Keep serving from memory; retry on the next write (read-only sandbox friendly). */
    if (!warned) { console.warn('[db] persist failed:', e.message); warned = true; }
  }
}

function begin() { db.run('BEGIN TRANSACTION'); inTransaction = true; }
function commit() { db.run('COMMIT'); inTransaction = false; persist(); }
function rollback() { try { db.run('ROLLBACK'); } finally { inTransaction = false; } }

function hasColumn(table, column) {
  try {
    const info = db.exec(`PRAGMA table_info(${table})`);
    if (!info.length) return false;
    return info[0].values.some(row => row[1] === column);
  } catch (e) { return false; }
}

function migrate() {
  /* Add columns introduced in v2 without touching existing values. */
  if (!hasColumn('users', 'role')) db.run("ALTER TABLE users ADD COLUMN role TEXT NOT NULL DEFAULT 'user'");
  if (!hasColumn('users', 'phone')) db.run("ALTER TABLE users ADD COLUMN phone TEXT NOT NULL DEFAULT ''");
  if (!hasColumn('users', 'status')) db.run("ALTER TABLE users ADD COLUMN status TEXT NOT NULL DEFAULT 'active'");
  if (!hasColumn('orders', 'user_id')) db.run("ALTER TABLE orders ADD COLUMN user_id INTEGER NOT NULL DEFAULT 0");
  if (!hasColumn('orders', 'coupon_code')) db.run("ALTER TABLE orders ADD COLUMN coupon_code TEXT NOT NULL DEFAULT ''");
  if (!hasColumn('orders', 'discount')) db.run("ALTER TABLE orders ADD COLUMN discount REAL NOT NULL DEFAULT 0");
  /* Promote the original admin account. */
  db.run("UPDATE users SET role='admin' WHERE username='admin'");
}

function seedDemo() {
  /* Demo member for coursework walkthroughs. */
  if (!db.exec("SELECT id FROM users WHERE username='demo'").length) {
    const hash = bcrypt.hashSync('123456', 10);
    db.run("INSERT INTO users (username,password_hash,email,role,phone,status) VALUES (?,?,?,?,?,?)",
      ['demo', hash, 'demo@example.com', 'user', '13800138000', 'active']);
  }
  if (!db.exec('SELECT id FROM addresses LIMIT 1').length) {
    db.run('INSERT INTO addresses (user_id,receiver,phone,region,detail,is_default) VALUES (?,?,?,?,?,?)',
      [1, '张同学', '13800138000', '云南省 昆明市 五华区', '云南农业大学 3 栋 501', 1]);
  }
  if (!db.exec('SELECT id FROM reviews LIMIT 1').length) {
    const seedReviews = [
      [1, 0, '茶香爱好者', 5, '饼面紧实，汤色透亮，回甘明显，这个价位很值。'],
      [1, 0, '小李同学', 4, '包装仔细没有压坏，就是冲泡需要一点技巧。'],
      [2, 0, '甜品控', 5, '现烤的就是香，花瓣味很足，已经回购第三次了。'],
      [3, 0, '晨间咖啡', 5, '坚果香明显，手冲很好喝，会继续支持。'],
      [4, 0, '核桃控', 4, '颗粒饱满，干净没有碎壳。'],
      [5, 0, '厨房达人', 5, '切片厚薄合适，炒饭提香一绝。'],
      [6, 0, '养生党', 5, '泡水清香，喝着很舒服。'],
      [7, 0, '甜食爱好者', 4, '甜度刚好，冲泡很方便。'],
      [8, 0, '吃货小张', 5, '有嚼劲，味道正宗，追剧零食首选。'],
    ];
    const stmt = db.prepare('INSERT INTO reviews (product_id,user_id,username,rating,content) VALUES (?,?,?,?,?)');
    seedReviews.forEach(r => { stmt.run(r); stmt.reset(); });
    stmt.free();
  }
  if (!db.exec('SELECT id FROM coupons LIMIT 1').length) {
    db.run("INSERT INTO coupons (code,title,amount,min_amount,status) VALUES (?,?,?,?,?)", ['YUNPIN10', '新客立减 10 元', 10, 50, 'active']);
    db.run("INSERT INTO coupons (code,title,amount,min_amount,status) VALUES (?,?,?,?,?)", ['YUNPIN20', '满 150 减 20', 20, 150, 'active']);
    db.run("INSERT INTO coupons (code,title,amount,min_amount,status) VALUES (?,?,?,?,?)", ['YUNPIN5', '无门槛 5 元券', 5, 0, 'active']);
  }
}

async function init() {
  const SQL = await initSqlJs();
  if (fs.existsSync(DB_FILE)) {
    try {
      db = new SQL.Database(fs.readFileSync(DB_FILE));
    } catch (e) {
      console.warn('[db] could not open existing database, reseeding:', e.message);
      db = new SQL.Database();
    }
  } else {
    db = new SQL.Database();
  }
  db.run(SCHEMA);

  const count = db.exec('SELECT COUNT(*) AS n FROM products')[0].values[0][0];
  if (!count) {
    const insertProduct = db.prepare('INSERT INTO products (id,name,category,description,price,image,stock,status,sort_order,specs,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)');
    SEED.products.forEach(r => { insertProduct.run(r); insertProduct.reset(); });
    insertProduct.free();

    const insertOrder = db.prepare('INSERT INTO orders (id,order_no,customer_name,phone,address,remark,total_amount,status,pay_method,created_at,paid_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)');
    SEED.orders.forEach(r => { insertOrder.run(r); insertOrder.reset(); });
    insertOrder.free();

    const insertItem = db.prepare('INSERT INTO order_items (id,order_id,product_id,product_name,price,quantity) VALUES (?,?,?,?,?,?)');
    SEED.order_items.forEach(r => { insertItem.run(r); insertItem.reset(); });
    insertItem.free();

    const insertSetting = db.prepare('INSERT OR REPLACE INTO settings (key,value) VALUES (?,?)');
    SEED.settings.forEach(r => { insertSetting.run(r); insertSetting.reset(); });
    insertSetting.free();

    if (!db.exec("SELECT id FROM users WHERE username='admin'").length) {
      const hash = bcrypt.hashSync('admin123', 10);
      db.run('INSERT INTO users (username,password_hash,email) VALUES (?,?,?)', ['admin', hash, 'admin@example.com']);
    }
  }
  migrate();
  seedDemo();
  /* Add the 6 products from the image-replacement round if not present. */
  const extraProducts = [
    ['云南古法黑糖块 500g','零食','古法熬制，保留甘蔗原香，甜而不腻，冲泡热饮暖胃。',29.9,'uploads/products/black_sugar.jpg',100,7],
    ['高原牦牛肉干 200g','肉制品','选用高原牦牛肉，风干入味，嚼劲十足，富含蛋白。',78,'uploads/products/beef.jpg',60,8],
    ['大理雕梅话梅 200g','零食','传统雕梅工艺，酸甜开胃，生津解腻。',25,'uploads/products/plum.jpg',100,9],
    ['云南野生菌汤包 100g','干货','多种野生菌配比，煲汤鲜美，冬日滋补佳品。',42,'uploads/products/mushroom.jpg',80,10],
    ['凤庆滇红茶 250g','茶叶','滇红金芽，蜜香浓郁，汤色红亮，口感醇厚。',56,'uploads/products/dianhong.jpg',90,11],
    ['云南小糯玉米 10根装','农产','新鲜采摘，颗粒饱满，软糯香甜，真空锁鲜。',22,'uploads/products/corn.jpg',120,12],
  ];
  for (const row of extraProducts) {
    if (!db.exec('SELECT id FROM products WHERE image=?', [row[4]]).length) {
      db.run('INSERT INTO products (name,category,description,price,image,stock,status,sort_order,specs) VALUES (?,?,?,?,?,?,?,?,?)',
        [row[0], row[1], row[2], row[3], row[4], row[5], 'active', row[6], '']);
    }
  }
  persist();
  return db;
}

function all(sql, params = []) {
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) rows.push(stmt.getAsObject());
    return rows;
  } finally { stmt.free(); }
}

function get(sql, params = []) {
  const rows = all(sql, params);
  return rows[0] || null;
}

function run(sql, params = []) {
  db.run(sql, params);
  persist();
  return { changes: db.getRowsModified() };
}

function setting(key, fallback = '') {
  const row = get('SELECT value FROM settings WHERE key=?', [key]);
  return row ? row.value : fallback;
}

function setSetting(key, value) {
  run('INSERT OR REPLACE INTO settings (key,value) VALUES (?,?)', [key, String(value)]);
}

module.exports = { init, all, get, run, setting, setSetting, persist, begin, commit, rollback, migrate, hasColumn, get raw() { return db; } };
