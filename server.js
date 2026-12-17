/**
 * 云品优选 — Node.js + SQLite e-commerce (v2)
 * Full storefront + member center + admin, hosted without a VPS.
 */
const express = require('express');
const session = require('express-session');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const db = require('./db');
const v = require('./views');

const app = express();
app.disable('x-powered-by');
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(express.json({ limit: '2mb' }));
app.use(session({
  secret: process.env.SESSION_SECRET || 'yunpin-local-demo-secret-2026',
  resave: false,
  saveUninitialized: true,
  cookie: { maxAge: 1000 * 60 * 60 * 24 * 7, sameSite: 'lax' },
}));
app.use(express.static(path.join(__dirname, 'public'), { maxAge: 0 }));

app.use((req, res, next) => {
  if (!req.session.csrf) req.session.csrf = crypto.randomBytes(24).toString('hex');
  next();
});

/* ---------------- helpers ---------------- */
function requireLogin(req, res, next) {
  if (req.session.user) return next();
  res.redirect('/admin/login');
}
function requireMember(req, res, next) {
  if (req.session.member) return next();
  res.redirect('/member/login?next=' + encodeURIComponent(req.originalUrl));
}
function checkCsrf(req, res, next) {
  const token = req.body && req.body.csrf_token;
  if (!token || token !== req.session.csrf) {
    return res.status(403).send('请求无效（CSRF 校验失败），请刷新页面重试');
  }
  next();
}
function flash(req, msg, type = 'ok') { req.session.flash = { msg, type }; }
function now() {
  const d = new Date(Date.now() + 8 * 3600 * 1000);
  return d.toISOString().slice(0, 19).replace('T', ' ');
}
function orderNo() {
  return now().replace(/[-: ]/g, '') + String(Math.floor(Math.random() * 10000)).padStart(4, '0');
}

/* ---------------- Storefront ---------------- */
app.get('/', (req, res) => res.send(v.home(req)));
app.get('/shop', (req, res) => res.send(v.shop(req)));
app.get('/shop_item', (req, res) => {
  const id = Number(req.query.id || 0);
  const p = db.get("SELECT * FROM products WHERE id=? AND status='active'", [id]);
  if (p && req.session.member) {
    db.run('INSERT INTO footprints (user_id,product_id) VALUES (?,?)', [req.session.member.id, id]);
    const fps = db.all('SELECT id FROM footprints WHERE user_id=? ORDER BY id DESC', [req.session.member.id]);
    fps.slice(20).forEach(f => db.run('DELETE FROM footprints WHERE id=?', [f.id]));
  }
  res.send(v.shopItem(req));
});
app.get('/cart', (req, res) => res.send(v.cart(req)));
app.get('/about', (req, res) => res.send(v.about(req)));
app.get('/guide', (req, res) => res.send(v.guide(req)));
app.get('/order-query', (req, res) => res.send(v.orderQuery(req)));

/* ---------------- Member auth ---------------- */
app.get('/member/login', (req, res) => {
  if (req.session.member) return res.redirect('/member');
  res.send(v.memberLogin(req, req.query.next || ''));
});
app.post('/member/login', checkCsrf, (req, res) => {
  const next = String(req.body.next || '/member');
  const username = String(req.body.username || '').trim();
  const password = String(req.body.password || '');
  const user = db.get('SELECT * FROM users WHERE username=? AND role=?', [username, 'user']);
  if (user && user.status === 'active' && bcrypt.compareSync(password, user.password_hash)) {
    req.session.member = { id: user.id, username: user.username };
    flash(req, '欢迎回来，' + user.username + '！');
    return res.redirect(/^\/[a-z0-9_-]*(\?|$)/i.test(next) ? next : '/member');
  }
  res.send(v.memberLogin(req, next, '用户名或密码错误'));
});
app.get('/member/register', (req, res) => {
  if (req.session.member) return res.redirect('/member');
  res.send(v.memberRegister(req));
});
app.post('/member/register', checkCsrf, (req, res) => {
  const username = String(req.body.username || '').trim();
  const password = String(req.body.password || '');
  const password2 = String(req.body.password2 || '');
  const phone = String(req.body.phone || '').trim();
  const email = String(req.body.email || '').trim();
  const errors = [];
  if (!/^[\u4e00-\u9fa5\w]{3,20}$/.test(username)) errors.push('用户名需 3-20 位（中文、字母、数字、下划线）');
  if (password.length < 6) errors.push('密码至少 6 位');
  if (password !== password2) errors.push('两次密码不一致');
  if (phone && !/^1[3-9]\d{9}$/.test(phone)) errors.push('手机号格式不正确');
  if (db.get('SELECT id FROM users WHERE username=?', [username])) errors.push('用户名已被占用');
  if (errors.length) return res.send(v.memberRegister(req, { errors, form: req.body }));
  db.run('INSERT INTO users (username,password_hash,email,phone,role,status) VALUES (?,?,?,?,?,?)',
    [username, bcrypt.hashSync(password, 10), email, phone, 'user', 'active']);
  const uid = db.raw.exec('SELECT last_insert_rowid() AS id')[0].values[0][0];
  req.session.member = { id: uid, username };
  flash(req, '注册成功，欢迎加入云品优选！');
  res.redirect('/member');
});
app.get('/member/logout', (req, res) => { req.session.member = null; res.redirect('/'); });

/* ---------------- Member center ---------------- */
app.get('/member', requireMember, (req, res) => res.send(v.memberHome(req)));
app.get('/member/orders', requireMember, (req, res) => res.send(v.memberOrders(req)));
app.get('/member/addresses', requireMember, (req, res) => res.send(v.memberAddresses(req)));
app.post('/member/addresses', requireMember, checkCsrf, (req, res) => {
  const uid = req.session.member.id;
  const receiver = String(req.body.receiver || '').trim();
  const phone = String(req.body.phone || '').trim();
  const region = String(req.body.region || '').trim();
  const detail = String(req.body.detail || '').trim();
  const setDefault = req.body.is_default === '1';
  if (!receiver || !/^1[3-9]\d{9}$/.test(phone) || !region || !detail) {
    flash(req, '请完整填写收货人、手机号、地区和详细地址', 'error');
    return res.redirect('/member/addresses');
  }
  const count = db.get('SELECT COUNT(*) n FROM addresses WHERE user_id=?', [uid]).n;
  if (count >= 10) { flash(req, '最多保存 10 个收货地址', 'error'); return res.redirect('/member/addresses'); }
  try {
    db.begin();
    if (setDefault) db.run('UPDATE addresses SET is_default=0 WHERE user_id=?', [uid]);
    db.run('INSERT INTO addresses (user_id,receiver,phone,region,detail,is_default) VALUES (?,?,?,?,?,?)',
      [uid, receiver, phone, region, detail, setDefault ? 1 : 0]);
    db.commit();
    flash(req, '收货地址已添加');
  } catch (e) { db.rollback(); flash(req, '保存失败：' + e.message, 'error'); }
  res.redirect('/member/addresses');
});
app.post('/member/addresses/default', requireMember, checkCsrf, (req, res) => {
  const uid = req.session.member.id;
  db.run('UPDATE addresses SET is_default=0 WHERE user_id=?', [uid]);
  db.run('UPDATE addresses SET is_default=1 WHERE id=? AND user_id=?', [Number(req.body.id || 0), uid]);
  flash(req, '默认地址已更新');
  res.redirect('/member/addresses');
});
app.post('/member/addresses/delete', requireMember, checkCsrf, (req, res) => {
  db.run('DELETE FROM addresses WHERE id=? AND user_id=?', [Number(req.body.id || 0), req.session.member.id]);
  flash(req, '地址已删除');
  res.redirect('/member/addresses');
});
app.get('/member/favorites', requireMember, (req, res) => res.send(v.memberFavorites(req)));
app.get('/member/footprints', requireMember, (req, res) => res.send(v.memberFootprints(req)));
app.post('/member/footprints/clear', requireMember, checkCsrf, (req, res) => {
  db.run('DELETE FROM footprints WHERE user_id=?', [req.session.member.id]);
  flash(req, '浏览足迹已清空');
  res.redirect('/member/footprints');
});
app.get('/member/coupons', requireMember, (req, res) => res.send(v.memberCoupons(req)));
app.post('/member/coupons/claim', requireMember, checkCsrf, (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  const coupon = db.get("SELECT * FROM coupons WHERE code=? AND status='active'", [code]);
  if (!coupon) return res.json({ ok: false, msg: '优惠码不存在或已失效' });
  const uid = req.session.member.id;
  if (db.get('SELECT id FROM user_coupons WHERE user_id=? AND coupon_id=?', [uid, coupon.id])) {
    return res.json({ ok: false, msg: '您已领取过这张优惠券' });
  }
  db.run('INSERT INTO user_coupons (user_id,coupon_id) VALUES (?,?)', [uid, coupon.id]);
  res.json({ ok: true, msg: '领取成功：' + coupon.title });
});
app.post('/member/profile', requireMember, checkCsrf, (req, res) => {
  const uid = req.session.member.id;
  const email = String(req.body.email || '').trim();
  const phone = String(req.body.phone || '').trim();
  if (phone && !/^1[3-9]\d{9}$/.test(phone)) { flash(req, '手机号格式不正确', 'error'); return res.redirect('/member'); }
  db.run('UPDATE users SET email=?,phone=? WHERE id=?', [email, phone, uid]);
  flash(req, '个人资料已保存');
  res.redirect('/member');
});
app.post('/member/password', requireMember, checkCsrf, (req, res) => {
  const uid = req.session.member.id;
  const user = db.get('SELECT * FROM users WHERE id=?', [uid]);
  const oldPw = String(req.body.old_password || '');
  const newPw = String(req.body.new_password || '');
  if (!user || !bcrypt.compareSync(oldPw, user.password_hash)) { flash(req, '原密码不正确', 'error'); return res.redirect('/member'); }
  if (newPw.length < 6) { flash(req, '新密码至少 6 位', 'error'); return res.redirect('/member'); }
  db.run('UPDATE users SET password_hash=? WHERE id=?', [bcrypt.hashSync(newPw, 10), uid]);
  flash(req, '密码已更新');
  res.redirect('/member');
});

/* ---------------- AJAX: favorites / reviews / search ---------------- */
app.post('/favorite/toggle', checkCsrf, (req, res) => {
  if (!req.session.member) return res.json({ ok: false, needLogin: true, msg: '请先登录' });
  const pid = Number(req.body.product_id || 0);
  const uid = req.session.member.id;
  const found = db.get('SELECT id FROM favorites WHERE user_id=? AND product_id=?', [uid, pid]);
  if (found) { db.run('DELETE FROM favorites WHERE id=?', [found.id]); return res.json({ ok: true, favorited: false }); }
  db.run('INSERT INTO favorites (user_id,product_id) VALUES (?,?)', [uid, pid]);
  res.json({ ok: true, favorited: true });
});
app.get('/favorite/check', (req, res) => {
  if (!req.session.member) return res.json({ favorited: false });
  const pid = Number(req.query.product_id || 0);
  const found = db.get('SELECT id FROM favorites WHERE user_id=? AND product_id=?', [req.session.member.id, pid]);
  res.json({ favorited: !!found });
});
app.post('/review/add', requireMember, checkCsrf, (req, res) => {
  const pid = Number(req.body.product_id || 0);
  const rating = Math.min(5, Math.max(1, Number(req.body.rating || 5)));
  const content = String(req.body.content || '').trim();
  if (!db.get('SELECT id FROM products WHERE id=?', [pid])) return res.json({ ok: false, msg: '商品不存在' });
  if (content.length < 4) return res.json({ ok: false, msg: '评价至少 4 个字' });
  db.run('INSERT INTO reviews (product_id,user_id,username,rating,content) VALUES (?,?,?,?,?)',
    [pid, req.session.member.id, req.session.member.username, rating, content]);
  res.json({ ok: true, msg: '评价发布成功' });
});
app.get('/api/search-suggest', (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) return res.json({ items: [] });
  const items = db.all("SELECT id,name,price FROM products WHERE status='active' AND name LIKE ? LIMIT 6", ['%' + q + '%']);
  res.json({ items });
});
app.post('/api/coupon/validate', checkCsrf, (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  const amount = Number(req.body.amount || 0);
  const coupon = db.get("SELECT * FROM coupons WHERE code=? AND status='active'", [code]);
  if (!coupon) return res.json({ ok: false, msg: '优惠码无效' });
  if (amount < coupon.min_amount) return res.json({ ok: false, msg: '订单满 ¥' + coupon.min_amount.toFixed(2) + ' 才能使用' });
  if (req.session.member && db.get('SELECT id FROM user_coupons WHERE user_id=? AND coupon_id=?', [req.session.member.id, coupon.id])) {
    // claimed coupon is fine; unclaimed ones can be used too for guest convenience
  }
  res.json({ ok: true, amount: coupon.amount, title: coupon.title, code: coupon.code });
});

/* ---------------- Checkout & pay ---------------- */
app.get('/checkout', (req, res) => {
  const cartMode = req.query.from === 'cart';
  let single = null;
  if (!cartMode) {
    const p = db.get("SELECT * FROM products WHERE id=? AND status='active'", [Number(req.query.id || 0)]);
    if (!p) return res.status(404).send(v.layout(req, { title: '商品不存在', body: '<div class="card page-404"><h2>商品不存在</h2><p><a class="btn btn-primary" href="/shop">返回商城</a></p></div>' }));
    single = { product: p, qty: Math.max(1, Number(req.query.qty || 1)), price: Number(req.query.price || p.price) || p.price, spec: String(req.query.spec || '') };
  }
  res.send(v.checkout(req, { single, cartMode }));
});
app.post('/checkout', checkCsrf, (req, res) => {
  const name = String(req.body.customer_name || '').trim();
  const phone = String(req.body.phone || '').trim();
  const address = String(req.body.address || '').trim();
  const remark = String(req.body.remark || '').trim();
  const couponCode = String(req.body.coupon_code || '').trim().toUpperCase();
  let items = [];
  const raw = String(req.body.cart_items || '');
  if (raw) {
    try {
      const decoded = JSON.parse(raw);
      if (Array.isArray(decoded)) {
        items = decoded.map(it => ({
          id: Number(it.id || 0), name: String(it.name || ''), price: Number(it.price || 0),
          spec: String(it.spec || ''), qty: Math.max(1, Number(it.qty || 1)),
        }));
      }
    } catch (e) { /* invalid payload */ }
  } else {
    const p = db.get("SELECT * FROM products WHERE id=? AND status='active'", [Number(req.body.product_id || 0)]);
    if (p) items = [{
      id: p.id,
      name: p.name + ((req.body.spec || '') ? '（' + req.body.spec + '）' : ''),
      price: Number(req.body.price || p.price) || p.price,
      spec: String(req.body.spec || ''), qty: Math.max(1, Number(req.body.quantity || 1)),
    }];
  }
  const errors = [];
  if (!items.length) errors.push('没有商品，请先选购');
  if (!name || name.length > 50) errors.push('请填写收货人姓名');
  if (!/^1[3-9]\d{9}$/.test(phone)) errors.push('请填写正确的 11 位手机号');
  if (!address || address.length > 255) errors.push('请填写收货地址');
  if (errors.length) return res.send(v.checkout(req, { single: null, cartMode: !!raw, errors, form: req.body }));

  const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0);
  let discount = 0;
  if (couponCode) {
    const coupon = db.get("SELECT * FROM coupons WHERE code=? AND status='active'", [couponCode]);
    if (coupon && subtotal >= coupon.min_amount) discount = coupon.amount;
  }
  const total = Math.max(0, subtotal - discount);
  const no = orderNo();
  try {
    db.begin();
    db.run('INSERT INTO orders (order_no,customer_name,phone,address,remark,total_amount,status,user_id,coupon_code,discount) VALUES (?,?,?,?,?,?,?,?,?,?)',
      [no, name, phone, address, remark, total, 'paid', req.session.member ? req.session.member.id : 0, couponCode, discount]);
    const oid = db.raw.exec('SELECT last_insert_rowid() AS id')[0].values[0][0];
    const stmt = db.raw.prepare('INSERT INTO order_items (order_id,product_id,product_name,price,quantity) VALUES (?,?,?,?,?)');
    items.forEach(it => { stmt.run([oid, it.id, it.name, it.price, it.qty]); stmt.reset(); });
    stmt.free();
    if (discount > 0 && couponCode) {
      const c = db.get('SELECT id FROM coupons WHERE code=?', [couponCode]);
      if (c && req.session.member) db.run("UPDATE user_coupons SET status='used', used_at=? WHERE user_id=? AND coupon_id=? AND status='unused'", [now(), req.session.member.id, c.id]);
    }
    db.commit();
    const order = { order_no: no, name, phone, address, items, total, discount, created_at: now(), status: '已付款（模拟）' };
    res.send(v.checkout(req, { order }));
  } catch (err) {
    db.rollback();
    console.error('[checkout]', err);
    res.status(500).send(v.checkout(req, { single: null, cartMode: !!raw, errors: ['下单失败，请重试'], form: req.body }));
  }
});

app.get('/pay', (req, res) => {
  const order = db.get('SELECT * FROM orders WHERE order_no=?', [String(req.query.order_no || '')]);
  if (!order) return res.status(404).send(v.layout(req, { title: '订单不存在', body: '<div class="card page-404"><h2>订单不存在</h2><p><a class="btn btn-primary" href="/shop">去逛逛</a></p></div>' }));
  res.send(v.pay(req, order));
});
app.post('/pay', checkCsrf, (req, res) => {
  const order = db.get('SELECT * FROM orders WHERE order_no=?', [String(req.query.order_no || '')]);
  if (!order) return res.status(404).send('订单不存在');
  if (order.status === 'pending') {
    const method = req.body.pay_method === 'wechat' ? '微信支付' : '支付宝';
    db.run("UPDATE orders SET status='paid', pay_method=?, paid_at=? WHERE id=?", [method, now(), order.id]);
  }
  res.send(v.pay(req, db.get('SELECT * FROM orders WHERE id=?', [order.id])));
});

/* ---------------- Contact / chat ---------------- */
app.get('/contact', (req, res) => res.send(v.contact(req)));
app.post('/contact', checkCsrf, (req, res) => {
  const name = String(req.body.name || '').trim();
  const contact = String(req.body.contact || '').trim();
  const content = String(req.body.content || '').trim();
  const types = ['咨询', '售后', '订单', '建议', '其他'];
  let type = String(req.body.msg_type || '咨询');
  if (!types.includes(type)) type = '咨询';
  if (!name || !contact || !content) return res.send(v.contact(req, { error: '请填写称呼、联系方式和留言内容', form: req.body }));
  if (content.length < 4) return res.send(v.contact(req, { error: '留言内容太短啦，多说一点吧（至少 4 个字）', form: req.body }));
  db.run('INSERT INTO messages (name,contact,msg_type,content) VALUES (?,?,?,?)', [name, contact, type, content]);
  res.send(v.contact(req, { ok: true }));
});

app.post('/contact-submit', checkCsrf, (req, res) => {
  const name = String(req.body.name || '').trim() || String(req.body.contact || '').trim() || '访客';
  const contact = String(req.body.contact || '').trim();
  const content = String(req.body.content || '').trim();
  const types = ['咨询', '售后', '订单', '建议', '其他', '客服转接'];
  let type = String(req.body.msg_type || '咨询');
  if (!types.includes(type)) type = '咨询';
  if (!contact || !content) return res.json({ ok: false, msg: '请填写联系方式和留言内容' });
  if (content.length < 4) return res.json({ ok: false, msg: '留言内容太短啦，多说一点吧（至少 4 个字）' });
  db.run('INSERT INTO messages (name,contact,msg_type,content) VALUES (?,?,?,?)', [name, contact, type, content]);
  res.json({ ok: true, msg: '留言成功！我们会尽快回复您' });
});

const PRODUCT_KEYWORDS = {
  '普洱': '普洱生茶饼', '生茶': '普洱生茶饼', '茶饼': '普洱生茶饼',
  '鲜花饼': '玫瑰鲜花饼', '玫瑰饼': '玫瑰鲜花饼', '咖啡': '云南小粒咖啡',
  '核桃': '云南野生核桃仁', '坚果': '云南野生核桃仁', '火腿': '宣威火腿',
  '三七': '文山三七花', '滇红': '滇红茶', '红茶': '滇红茶',
  '黑糖': '黑糖块', '牛肉干': '牦牛肉干', '话梅': '雕梅话梅', '菌汤': '菌汤包', '玉米': '小糯玉米',
};
function chatReply(msg) {
  const m = String(msg || '').trim();
  if (!m) return '您好，请问有什么可以帮您？可以直接问我商品、订单、发货等问题～';
  if (/^(你好|您好|哈喽|嗨|hi|hello|在吗|早上好|下午好|晚上好)/i.test(m)) {
    return '您好！我是「' + v.e(db.setting('site_name', '云品优选')) + '」的 AI 客服小云 😊<br>您可以问我：<br>· 商品：<b>有什么茶？</b> <b>咖啡多少钱？</b><br>· 订单：<b>怎么查订单？</b> <b>多久发货？</b><br>· 售后：<b>收到坏了怎么办？</b><br>也可以点下方快捷问题～';
  }
  for (const [kw, name] of Object.entries(PRODUCT_KEYWORDS)) {
    if (m.includes(kw)) {
      const p = db.get("SELECT * FROM products WHERE name LIKE ? AND status='active' LIMIT 1", ['%' + name + '%']);
      if (p) return '为您找到：<b>' + v.e(p.name) + '</b><br>💰 价格：¥' + v.money(p.price) + '　📦 库存 ' + p.stock + ' 件<br>' + v.e(v.excerpt(p.description, 90)) + '<br><a class="cs-msg-btn" href="/shop_item?id=' + p.id + '" target="_blank">👉 立即查看下单</a>';
    }
  }
  const categories = { '茶': '茶叶', '零食': '零食', '点心': '零食', '小吃': '零食', '咖啡': '冲调', '冲调': '冲调', '肉': '肉制品', '火腿': '肉制品', '干货': '干货' };
  for (const [kw, cat] of Object.entries(categories)) {
    if (m.includes(kw)) {
      const items = db.all("SELECT id,name,price FROM products WHERE category=? AND status='active' ORDER BY sort_order,id", [cat]);
      if (items.length) return '为您找到「' + cat + '」类商品：<br>' + items.map(i => '· <a href="/shop_item?id=' + i.id + '">' + v.e(i.name) + '</a> —— ¥' + v.money(i.price)).join('<br>') + '<br>点击商品名即可查看详情下单～';
    }
  }
  if (/(订单|发货|物流|快递|几天|多久到|什么时候到|到货|怎么查|查单|单号|寄到)/.test(m)) {
    return '📦 关于订单：<br>1. 每天 <b>16:00</b> 前下单当天发货，之后次日发出；<br>2. 默认中通快递，全国大部分地区 <b>2~4 天</b> 送达；<br>3. 登录后进入 <b>会员中心—我的订单</b>，或点击顶部 <b>“订单查询”</b>，输入订单号即可查看状态；<br>4. 支付后订单显示“已付款（待发货）”，发出后变为“已发货”。';
  }
  if (/(支付|付款|怎么付|微信|支付宝|扫码|付钱|多少钱|价格|优惠|优惠券)/.test(m)) {
    return '💰 关于支付：<br>1. 下单后进入结算页，支持 <b>微信支付 / 支付宝</b>（演示环境为模拟支付）；<br>2. 结算页可输入优惠码（如 YUNPIN10）抵扣；<br>3. 提交订单后点击“模拟支付”即可完成；<br>4. 想了解某件商品的价格，直接告诉我商品名就行。';
  }
  if (/(售后|退|换|坏|碎|破损|变质|漏|退款|赔偿|不满意|有问题)/.test(m)) {
    return '🛠️ 售后处理流程：<br>1. 签收后 <b>7 天内</b> 发现问题均可售后；<br>2. 请拍下问题照片，点击下方 <b>“转人工”</b> 留言（选“售后”类型），我们会在 1 个工作日内处理；<br>3. 食品类支持 <b>坏果包赔、破损补发</b>。';
  }
  if (/(云南|产地|正宗|新鲜|哪里产的|品质|质量|靠谱)/.test(m)) {
    return '🌿 关于产地：<br>「' + v.e(db.setting('site_name', '云品优选')) + '」所有商品都来自 <b>云南本地农户与合作社</b>，产地直发、新鲜到家：<br>· 普洱茶叶 —— 临沧/普洱古树茶园<br>· 鲜花饼 —— 昆明现烤<br>· 小粒咖啡 —— 保山/普洱高海拔产区<br>· 宣威火腿 —— 宣威传统腌制';
  }
  if (/(发票|开票|报销|税票)/.test(m)) return '🧾 支持开具电子普通发票。下单时留言“需要发票”并留下抬头信息，发票会随订单一起寄出或发送到邮箱。';
  if (/(注册|登录|会员|账号)/.test(m)) return '👤 点击顶部 <b>“登录 / 注册”</b> 即可加入会员，登录后能保存收货地址、收藏商品、查看自己的全部订单。演示账号：<b>demo / 123456</b>。';
  if (/(人工|真人|客服|电话|联系方式|转接)/.test(m)) return '👩‍💼 好的，正在为您转接人工客服～<br>请点击下方 <b>“转人工留言”</b>，留下您的联系方式，我们会在 <b>1 个工作日内</b> 回复您！';
  return '抱歉，这个问题我暂时没理解到 😅<br>您可以换个问法，比如“普洱茶多少钱”“怎么查订单”，<br>或者点击下方 <b>“转人工留言”</b>，我马上请人工客服帮您处理！';
}
app.post('/chat', checkCsrf, (req, res) => res.json({ ok: true, reply: chatReply(req.body.message) }));

/* ---------------- Admin ---------------- */
app.get('/admin/login', (req, res) => {
  if (req.session.user) return res.redirect('/admin');
  const lock = Number(req.session.login_lock_until || 0);
  let error = '';
  if (lock > Date.now()) error = `尝试次数过多，请 ${Math.ceil((lock - Date.now()) / 1000)} 秒后再试。`;
  res.send(v.adminLogin(req, error));
});
app.post('/admin/login', checkCsrf, (req, res) => {
  const lock = Number(req.session.login_lock_until || 0);
  if (lock > Date.now()) return res.send(v.adminLogin(req, `尝试次数过多，请 ${Math.ceil((lock - Date.now()) / 1000)} 秒后再试。`));
  const username = String(req.body.username || '').trim();
  const password = String(req.body.password || '');
  const user = db.get('SELECT * FROM users WHERE username=?', [username]);
  if (user && bcrypt.compareSync(password, user.password_hash)) {
    delete req.session.login_attempts; delete req.session.login_lock_until;
    req.session.user = { id: user.id, username: user.username };
    flash(req, '欢迎回来，' + user.username + '！');
    return res.redirect('/admin');
  }
  const attempts = Number(req.session.login_attempts || 0) + 1;
  req.session.login_attempts = attempts;
  if (attempts >= 5) {
    req.session.login_lock_until = Date.now() + 900000;
    req.session.login_attempts = 0;
    return res.send(v.adminLogin(req, '失败次数已达 5 次，账号锁定 15 分钟。'));
  }
  res.send(v.adminLogin(req, `用户名或密码错误（剩余尝试次数：${5 - attempts}）`));
});
app.get('/admin/logout', (req, res) => { req.session.user = null; res.redirect('/'); });

app.get('/admin', requireLogin, (req, res) => res.send(v.adminDashboard(req)));

const upload = multer({
  dest: path.join(__dirname, 'data', 'tmp'),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype);
    cb(ok ? null : new Error('图片格式不支持（仅 JPG/PNG/WebP）'), ok);
  },
});
function saveUpload(file, productId) {
  const targetDir = path.join(__dirname, 'public', 'uploads', 'products');
  if (!fs.existsSync(targetDir)) fs.mkdirSync(targetDir, { recursive: true });
  const ext = file.mimetype === 'image/png' ? 'png' : file.mimetype === 'image/webp' ? 'webp' : 'jpg';
  const name = `product_${productId}.${ext}`;
  fs.renameSync(file.path, path.join(targetDir, name));
  return 'uploads/products/' + name;
}

app.get('/admin/products', requireLogin, (req, res) => res.send(v.adminProducts(req)));
app.post('/admin/products', requireLogin, checkCsrf, upload.single('image'), (req, res) => {
  const id = Number(req.body.id || 0);
  const name = String(req.body.name || '').trim();
  const category = String(req.body.category || '').trim();
  const description = String(req.body.description || '').trim();
  const price = Number(req.body.price || 0);
  const stock = Math.max(0, Number(req.body.stock || 0));
  const status = req.body.status === 'active' ? 'active' : 'inactive';
  if (!name || price <= 0) { flash(req, '名称和价格必须填写，价格需大于 0', 'error'); return res.redirect('/admin/products'); }
  let pid = id;
  try {
    if (id) {
      db.run('UPDATE products SET name=?,category=?,description=?,price=?,stock=?,status=? WHERE id=?', [name, category, description, price, stock, status, id]);
      flash(req, '商品已更新');
    } else {
      db.run('INSERT INTO products (name,category,description,price,stock,status) VALUES (?,?,?,?,?,?)', [name, category, description, price, stock, status]);
      pid = db.raw.exec('SELECT last_insert_rowid() AS id')[0].values[0][0];
      flash(req, '商品已添加');
    }
    if (req.file) { db.run('UPDATE products SET image=? WHERE id=?', [saveUpload(req.file, pid), pid]); flash(req, '图片已更新'); }
  } catch (err) {
    console.error('[admin/products]', err);
    flash(req, '保存失败：' + err.message, 'error');
  }
  res.redirect('/admin/products');
});
app.post('/admin/products/delete', requireLogin, checkCsrf, (req, res) => {
  db.run('DELETE FROM products WHERE id=?', [Number(req.body.id || 0)]);
  flash(req, '商品已删除');
  res.redirect('/admin/products');
});

app.get('/admin/orders', requireLogin, (req, res) => res.send(v.adminOrders(req)));
app.post('/admin/orders/status', requireLogin, checkCsrf, (req, res) => {
  const status = String(req.body.status || '');
  if (['pending', 'paid', 'shipped', 'completed', 'cancelled'].includes(status)) {
    db.run('UPDATE orders SET status=? WHERE id=?', [status, Number(req.body.id || 0)]);
    flash(req, '订单状态已更新');
  }
  res.redirect('/admin/orders');
});

app.get('/admin/messages', requireLogin, (req, res) => res.send(v.adminMessages(req)));
app.post('/admin/messages', requireLogin, checkCsrf, (req, res) => {
  const id = Number(req.body.id || 0);
  const action = String(req.body.action || '');
  const reply = String(req.body.reply || '').trim();
  if (id && action === 'reply' && reply) {
    db.run("UPDATE messages SET reply=?, status='replied', replied_at=? WHERE id=?", [reply, now(), id]);
    flash(req, '回复已保存');
  } else if (id && action === 'done') {
    db.run("UPDATE messages SET status='replied', replied_at=COALESCE(replied_at,?) WHERE id=?", [now(), id]);
    flash(req, '已标记为已处理');
  } else if (id && action === 'del') {
    db.run('DELETE FROM messages WHERE id=?', [id]);
    flash(req, '留言已删除');
  } else if (action === 'reply') flash(req, '回复内容不能为空', 'error');
  res.redirect('/admin/messages');
});

app.get('/admin/reviews', requireLogin, (req, res) => res.send(v.adminReviews(req)));
app.post('/admin/reviews/delete', requireLogin, checkCsrf, (req, res) => {
  db.run('DELETE FROM reviews WHERE id=?', [Number(req.body.id || 0)]);
  flash(req, '评价已删除');
  res.redirect('/admin/reviews');
});

app.get('/admin/users', requireLogin, (req, res) => res.send(v.adminUsers(req)));
app.post('/admin/users/status', requireLogin, checkCsrf, (req, res) => {
  const status = String(req.body.status || '') === 'disabled' ? 'disabled' : 'active';
  db.run('UPDATE users SET status=? WHERE id=? AND role=?', [status, Number(req.body.id || 0), 'user']);
  flash(req, '用户状态已更新');
  res.redirect('/admin/users');
});

app.get('/admin/coupons', requireLogin, (req, res) => res.send(v.adminCoupons(req)));
app.post('/admin/coupons', requireLogin, checkCsrf, (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  const title = String(req.body.title || '').trim();
  const amount = Number(req.body.amount || 0);
  const min = Math.max(0, Number(req.body.min_amount || 0));
  if (!code || !title || amount <= 0 || db.get('SELECT id FROM coupons WHERE code=?', [code])) {
    flash(req, '优惠码无效、金额需大于 0 或代码已存在', 'error');
    return res.redirect('/admin/coupons');
  }
  db.run('INSERT INTO coupons (code,title,amount,min_amount,status) VALUES (?,?,?,?,?)', [code, title, amount, min, 'active']);
  flash(req, '优惠券已创建');
  res.redirect('/admin/coupons');
});
app.post('/admin/coupons/delete', requireLogin, checkCsrf, (req, res) => {
  db.run('DELETE FROM coupons WHERE id=?', [Number(req.body.id || 0)]);
  flash(req, '优惠券已删除');
  res.redirect('/admin/coupons');
});

app.get('/admin/settings', requireLogin, (req, res) => res.send(v.adminSettings(req)));
app.post('/admin/settings', requireLogin, checkCsrf, (req, res) => {
  const name = String(req.body.site_name || '').trim();
  if (!name || name.length > 50) {
    flash(req, '站点名称不能为空且不能超过 50 字', 'error');
    return res.redirect('/admin/settings');
  }
  db.setSetting('site_name', name);
  db.setSetting('site_slogan', String(req.body.site_slogan || '').trim());
  flash(req, '设置已保存');
  res.redirect('/admin/settings');
});

app.get('/admin/profile', requireLogin, (req, res) => res.send(v.adminProfile(req)));
app.post('/admin/profile', requireLogin, checkCsrf, (req, res) => {
  const user = db.get('SELECT * FROM users WHERE id=?', [req.session.user.id]);
  const oldPw = String(req.body.old_password || '');
  const newPw = String(req.body.new_password || '');
  if (!user || !bcrypt.compareSync(oldPw, user.password_hash)) return res.send(v.adminProfile(req, '原密码不正确'));
  if (newPw.length < 6) return res.send(v.adminProfile(req, '新密码至少 6 位'));
  db.run('UPDATE users SET password_hash=? WHERE id=?', [bcrypt.hashSync(newPw, 10), user.id]);
  res.send(v.adminProfile(req, null, true));
});

app.use((req, res) => res.status(404).send(v.layout(req, { title: '页面不存在', body: '<div class="card page-404"><div class="err-code">404</div><h2>页面不存在</h2><p><a class="btn btn-primary" href="/">返回首页</a></p></div>' })));

(async () => {
  await db.init();
  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => console.log(`云品优选 v2 running on http://0.0.0.0:${port}`));
})();

