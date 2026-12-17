/* 云品优选 · view templates (ported from the original PHP templates) */
const db = require('./db');

const SITE = () => db.setting('site_name', '云品优选');
const SLOGAN = () => db.setting('site_slogan', '云南特产 · 产地直发');

function e(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function money(n) { return Number(n || 0).toFixed(2); }
function excerpt(s, n) {
  s = String(s || '');
  return s.length > n ? s.slice(0, n) + '…' : s;
}
function csrf(req) {
  return `<input type="hidden" name="csrf_token" value="${e(req.session.csrf)}">`;
}
function flashHtml(req) {
  const f = req.session.flash;
  if (!f) return '';
  delete req.session.flash;
  return `<div class="flash flash-${f.type === 'error' ? 'error' : 'ok'}">${e(f.msg)}</div>`;
}

function memberName(req) { return req.session.member ? req.session.member.username : ''; }

function layout(req, opts) {
  const title = opts.title || SITE();
  const description = opts.description || SLOGAN();
  const active = opts.active || '';
  const cats = [
    ['茶叶', '🍵'], ['零食', '🥜'], ['冲调', '☕'], ['肉制品', '🥩'], ['干货', '🍄'], ['农产', '🌽'],
  ];
  const member = memberName(req);
  const topNav = member
    ? `<a href="/member">👤 ${e(member)}</a><a href="/member/orders">我的订单</a><a href="/member/logout">退出</a>`
    : `<a href="/member/login">你好，请登录</a><a href="/member/register" class="reg-link">免费注册</a>`;

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="theme-color" content="#e1251b">
<meta name="description" content="${e(description)}">
<title>${e(title)} - ${e(SITE())}</title>
<link rel="icon" href="/img/logo-icon.png">
<link rel="stylesheet" href="/css/style.css">
<link rel="stylesheet" href="/css/ecommerce.css">
<script async src="https://cdn.jsdelivr.net/npm/@tencent-ai/workbuddy-analytics@latest/lib/analytics.global.js"></script>
</head>
<body>
<div id="reading-progress" class="reading-progress" aria-hidden="true"></div>
<div class="top-strip"><div class="container top-strip-inner">
  <span>📍 云南 · 产地直发</span>
  <nav class="top-links">${topNav}<a href="/member/favorites">我的收藏</a><a href="/order-query">订单查询</a><a href="${req.session.user ? '/admin' : '/admin/login'}">${req.session.user ? '后台管理' : '管理入口'}</a></nav>
</div></div>
<header class="site-header">
  <div class="container header-main">
    <a class="logo" href="/"><img class="logo-icon" src="/img/logo-icon.png" alt="">${e(SITE())}</a>
    <form class="header-search" method="get" action="/shop" id="header-search-form">
      <input type="text" name="q" id="header-search-input" placeholder="搜索云南好物，如：咖啡 / 鲜花饼" autocomplete="off" value="${e(String(req.query.q || ''))}">
      <button type="submit" aria-label="搜索">🔍</button>
      <div class="search-suggest" id="search-suggest" hidden></div>
    </form>
    <a class="header-cart" href="/cart">🛒 购物车 <span id="cart-badge" class="cart-badge" hidden>0</span></a>
  </div>
  <div class="container category-nav">
    <a class="cat-all" href="/shop">全部商品分类</a>
    <nav class="main-nav" id="main-nav">
      ${cats.map(([c, icon]) => `<a href="/shop?cat=${encodeURIComponent(c)}">${icon} ${c}</a>`).join('')}
      <a href="/guide">🎁 选购导购</a><a href="/about">关于我们</a>
    </nav>
    <button class="nav-toggle" id="nav-toggle" aria-label="展开导航菜单" aria-expanded="false"><span></span><span></span><span></span></button>
  </div>
</header>
<main class="container page-main">
${opts.body}
</main>
<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div class="footer-col"><h4>${e(SITE())}</h4><p>${e(SLOGAN())}。只做云南本地的真味道，产地直发，新鲜到家。</p></div>
      <div class="footer-col"><h4>购物指南</h4><ul><li><a href="/shop">全部商品</a></li><li><a href="/cart">购物车</a></li><li><a href="/order-query">订单查询</a></li><li><a href="/member/coupons">优惠券领取</a></li></ul></div>
      <div class="footer-col"><h4>会员中心</h4><ul><li><a href="/member">个人中心</a></li><li><a href="/member/orders">我的订单</a></li><li><a href="/member/addresses">收货地址</a></li><li><a href="/member/favorites">我的收藏</a></li></ul></div>
      <div class="footer-col"><h4>联系我们</h4><ul><li>📍 云南 · 普洱</li><li>📞 135-7797-8891</li><li>✉️ zhayaha@qq.com</li><li><a href="/contact">💬 在线客服</a></li></ul></div>
    </div>
    <div class="footer-bottom"><p>${e(SITE())} © ${new Date().getFullYear()} · 本网站为电子商务专业实践作业，商品与订单均为模拟演示数据</p></div>
  </div>
</footer>
<button id="back-to-top" class="back-to-top" aria-label="回到顶部" title="回到顶部">↑</button>
${customerService(req)}
<script src="/js/cart.js"></script>
<script src="/js/main.js"></script>
<script src="/js/shop.js"></script>
</body>
</html>`;
}

function customerService(req) {
  return `<button type="button" id="cs-fab" class="cs-fab" aria-label="在线客服" title="找小云聊聊～">
  <img class="cs-avatar" src="/img/cs-avatar.png?v=1" alt="AI 客服小云">
  <span class="cs-fab-label">小云为您服务</span>
  <span class="cs-idle-bubble" id="cs-idle-bubble">亲，需要帮忙吗？😊</span>
</button>
<div class="cs-panel" id="cs-panel" hidden>
  <div class="cs-head"><div><strong>${e(SITE())} · AI 客服</strong><span class="cs-online">● 智能在线 · 7×24 小时</span></div><button type="button" id="cs-close" class="cs-close" aria-label="关闭">×</button></div>
  <div class="cs-body">
    <div class="cs-msgs" id="cs-msgs"><div class="cs-msg cs-msg-bot"><div class="cs-bubble">哈喽呀～我是小云 👋<br>云南特产有啥想了解的，尽管问我！商品、订单、发货、售后都行，点下面的快捷问题更快哦～</div></div></div>
    <div class="cs-quick" id="cs-quick">
      <button type="button" data-q="想买茶叶，有什么推荐？">🍵 茶叶推荐</button>
      <button type="button" data-q="怎么查我的订单？">📦 查订单</button>
      <button type="button" data-q="下单后多久发货？">🚚 发货时间</button>
      <button type="button" data-q="收到货坏了怎么办？">🛠️ 售后</button>
      <button type="button" data-q="找人工客服">👩‍💼 转人工</button>
    </div>
    <div class="cs-handoff" id="cs-handoff" hidden>
      <p class="cs-tip">人工客服稍后回复，请留下联系方式：<a href="javascript:;" id="cs-handoff-back" style="float:right;font-weight:normal;text-decoration:underline;">返回聊天</a></p>
      <form id="cs-handoff-form" action="/contact-submit">${csrf(req)}
        <input type="hidden" name="msg_type" value="客服转接">
        <input type="text" name="contact" maxlength="50" required placeholder="手机号 / 微信 / QQ">
        <textarea name="content" rows="2" required maxlength="500" placeholder="简单描述您的问题（可选）"></textarea>
        <button class="btn btn-primary btn-block" type="submit">提交，等待人工回复</button>
      </form>
      <div id="cs-handoff-result" class="cs-result" hidden></div>
    </div>
    <form id="cs-chat-form" class="cs-chat-form" action="/chat">${csrf(req)}
      <input type="text" name="message" maxlength="200" placeholder="输入您的问题…" autocomplete="off">
      <button type="submit" aria-label="发送">➤</button>
    </form>
    <p class="cs-link"><a href="/contact">→ 查看常见问题 / 完整客服中心</a></p>
  </div>
</div>
<script src="/js/customer-service.js"></script>`;
}

function productCard(p) {
  return `<article class="card post-card shop-card">
    <a class="post-cover shop-cover" href="/shop_item?id=${p.id}">
      ${p.image ? `<img src="/${e(p.image)}" alt="${e(p.name)}" loading="lazy">` : `<span class="shop-cover-ph">${e(excerpt(p.name, 1))}</span>`}
    </a>
    <button class="fav-btn" data-pid="${p.id}" title="收藏" aria-label="收藏">♡</button>
    <div class="post-card-body">
      <span class="cat-tag">${e(p.category || '特产')}</span>
      <h3 class="post-title"><a href="/shop_item?id=${p.id}">${e(p.name)}</a></h3>
      <p class="article-excerpt">${e(excerpt(p.description, 42))}</p>
      <div class="shop-card-foot"><span class="shop-price">¥${money(p.price)}</span><a class="btn btn-primary btn-sm" href="/shop_item?id=${p.id}">查看详情</a></div>
    </div>
  </article>`;
}
function featuredCard(p) {
  return `<article class="card post-card shop-card">
    <a class="post-cover shop-cover" href="/shop_item?id=${p.id}"><img src="/${e(p.image)}" alt="${e(p.name)}" loading="lazy"></a>
    <div class="post-card-body"><span class="cat-tag">${e(p.category || '特产')}</span>
      <h3 class="post-title"><a href="/shop_item?id=${p.id}">${e(p.name)}</a></h3>
      <div class="shop-card-foot"><span class="shop-price">¥${money(p.price)}</span><a class="btn btn-primary btn-sm" href="/shop_item?id=${p.id}">去下单</a></div>
    </div>
  </article>`;
}

function home(req) {
  const featured = db.all("SELECT * FROM products WHERE status='active' ORDER BY sort_order, id LIMIT 6");
  const arrivals = db.all("SELECT * FROM products WHERE status='active' ORDER BY id DESC LIMIT 6");
  const seckill = db.all("SELECT * FROM products WHERE status='active' AND stock>0 ORDER BY price ASC LIMIT 4");
  const cats = [
    ['茶叶', '🍵', '普洱 滇红 花草茶'], ['零食', '🥜', '鲜花饼 坚果 话梅'],
    ['冲调', '☕', '咖啡 黑糖 暖饮'], ['肉制品', '🥩', '火腿 牛肉干'], ['干货', '🍄', '菌汤包'], ['农产', '🌽', '小糯玉米'],
  ];
  const catHtml = cats.map(([name, icon, desc]) => `<a class="cat-entry-item" href="/shop?cat=${encodeURIComponent(name)}"><span class="cat-entry-icon">${icon}</span><span class="cat-entry-name">${e(name)}</span><span class="cat-entry-desc">${e(desc)}</span></a>`).join('');
  const body = `
<section class="hero-layout">
  <aside class="hero-sidebar">
    <h3 class="hero-sidebar-title">全部商品分类</h3>
    ${cats.map(([name, icon]) => `<a href="/shop?cat=${encodeURIComponent(name)}" class="hero-sidebar-cat"><span>${icon}</span> ${e(name)} <b>›</b></a>`).join('')}
  </aside>
  <div class="hero-banner hero-banner-lg">
    <div class="hero-deco" aria-hidden="true"><svg viewBox="0 0 640 400" preserveAspectRatio="xMidYMax slice">
      <circle cx="500" cy="105" r="62" fill="rgba(255,242,214,.35)"/>
      <path d="M0,250 L110,175 L215,235 L335,155 L455,225 L560,175 L640,215 L640,400 L0,400 Z" fill="rgba(255,255,255,.13)"/>
      <path d="M0,315 L95,255 L230,305 L370,245 L510,300 L640,265 L640,400 L0,400 Z" fill="rgba(255,255,255,.2)"/>
    </svg></div>
    <div class="hero-inner"><p class="hero-kicker">云南高原 · 产地直发 · 品质保证</p>
      <h1 class="hero-banner-title">把云南的山野味道<br>寄到你手上</h1>
      <p class="hero-banner-sub">茶叶 / 鲜花饼 / 小粒咖啡 / 火腿 · 每一件都是农户手作、新鲜现发</p>
      <div class="hero-actions"><a class="btn btn-primary btn-lg" href="/shop">立即选购 →</a><a class="btn btn-ghost btn-lg" href="/about">了解我们</a></div>
    </div>
  </div>
</section>
<section class="promise-bar"><div class="promise-item">🌿 产地直发</div><div class="promise-item">📦 48h 发货</div><div class="promise-item">✅ 品质保证</div><div class="promise-item">↩️ 7天退换</div><div class="promise-item">🎁 满减优惠</div></section>
<section class="seckill-section card">
  <div class="seckill-head"><h2>⚡ 限时秒杀</h2><span class="seckill-sub">低价抢购 · 手慢无</span><a class="section-more" href="/shop">更多 ›</a></div>
  <div class="seckill-grid">${seckill.map(p => `<a class="seckill-item" href="/shop_item?id=${p.id}"><img src="/${e(p.image)}" alt="${e(p.name)}" loading="lazy"><div class="seckill-name">${e(excerpt(p.name, 14))}</div><div class="seckill-price">¥${money(p.price)}</div></a>`).join('')}</div>
</section>
<section class="cat-entry"><h2 class="section-title">🗂️ 逛分类</h2><div class="cat-entry-grid">${catHtml}</div></section>
<section class="shop-section"><div class="section-head"><h2 class="section-title">🔥 热卖推荐</h2><a class="section-more" href="/shop">查看全部 →</a></div><div class="post-grid shop-grid">${featured.map(featuredCard).join('')}</div></section>
<section class="shop-section"><div class="section-head"><h2 class="section-title">✨ 新品上架</h2><a class="section-more" href="/shop">查看全部 →</a></div><div class="post-grid shop-grid">${arrivals.map(featuredCard).join('')}</div></section>`;
  return layout(req, { title: '首页', active: 'home', body });
}

function shop(req) {
  const cat = String(req.query.cat || '').trim();
  const q = String(req.query.q || '').trim();
  const sort = String(req.query.sort || 'default');
  const minP = Number(req.query.min || 0) || 0;
  const maxP = Number(req.query.max || 0) || 0;
  const orders = { default: 'sort_order ASC, id ASC', new: 'id DESC', price_asc: 'price ASC, id ASC', price_desc: 'price DESC, id DESC', sales: 'id DESC' };
  const orderBy = orders[sort] || orders.default;
  let sql = "SELECT * FROM products WHERE status='active'";
  const params = [];
  if (cat) { sql += ' AND category=?'; params.push(cat); }
  if (q) { sql += ' AND name LIKE ?'; params.push('%' + q + '%'); }
  if (minP > 0) { sql += ' AND price>=?'; params.push(minP); }
  if (maxP > 0) { sql += ' AND price<=?'; params.push(maxP); }
  sql += ' ORDER BY ' + orderBy;
  const products = db.all(sql, params);
  const catCounts = db.all("SELECT category, COUNT(*) c FROM products WHERE status='active' AND category<>'' GROUP BY category ORDER BY c DESC");
  const total = db.get("SELECT COUNT(*) n FROM products WHERE status='active'").n;
  const priceRanges = [['', '全部价格'], ['0-30', '¥0-30'], ['30-50', '¥30-50'], ['50-80', '¥50-80'], ['80-', '¥80以上']];
  const currentRange = minP || maxP ? (minP + '-' + (maxP || '')) : '';
  const sorts = [['default', '综合'], ['sales', '销量'], ['new', '新品'], ['price_asc', '价格↑'], ['price_desc', '价格↓']];
  const qs = (extra) => { const p = new URLSearchParams(); if (cat) p.set('cat', cat); if (q) p.set('q', q); for (const k in extra) p.set(k, extra[k]); const s = p.toString(); return s ? '/shop?' + s : '/shop'; };
  const sortHtml = sorts.map(([k, label]) => `<a class="sort-link ${sort === k ? 'active' : ''}" href="${qs({ sort: k })}">${label}</a>`).join('');
  const rangeHtml = priceRanges.map(([val, label]) => { let mn = 0, mx = 0; if (val) { const parts = val.split('-'); mn = Number(parts[0]) || 0; mx = Number(parts[1]) || 0; } return `<a class="filter-item ${currentRange === val ? 'active' : ''}" href="${qs({ min: mn || '', max: mx || '' })}">${label}</a>`; }).join('');
  const body = `
<nav class="breadcrumb" aria-label="面包屑"><a href="/">首页</a><span class="sep">/</span><span class="current">${e(cat || '全部商品')}</span></nav>
<div class="shop-topbar"><h1 class="page-title">云南好物商城 <span class="muted">产地直发 · 新鲜到家</span></h1>
  <form class="shop-search" method="get" action="/shop">${cat ? `<input type="hidden" name="cat" value="${e(cat)}">` : ''}<input type="text" name="q" placeholder="搜索商品，如：咖啡 / 鲜花饼" value="${e(q)}"><button class="btn btn-primary" type="submit">搜索</button></form>
</div>
<div class="shop-layout">
  <aside class="shop-sidebar card">
    <h3 class="filter-title">商品分类</h3>
    <div class="filter-bar shop-filter"><a class="filter-item ${cat ? '' : 'active'}" href="/shop">全部商品（${total}）</a>${catCounts.map(c => `<a class="filter-item ${cat === c.category ? 'active' : ''}" href="/shop?cat=${encodeURIComponent(c.category)}">${e(c.category)}（${c.c}）</a>`).join('')}</div>
    <h3 class="filter-title">价格区间</h3>
    <div class="filter-bar shop-filter">${rangeHtml}</div>
    <div class="sidebar-promo"><div class="promo-icon">🎁</div><b>新客专享</b><p>注册会员即可领取 10 元优惠券，满 50 可用</p><a href="/member/coupons">立即领取 ›</a></div>
  </aside>
  <section class="shop-main">
    <div class="shop-sort"><span class="muted">排序：</span>${sortHtml}<span class="result-count">共 <strong>${products.length}</strong> 件商品${q ? '（搜索：' + e(q) + '）' : ''}</span></div>
    <div class="post-grid shop-grid">${products.map(productCard).join('')}
      ${products.length ? '' : '<div class="card empty-state" style="grid-column:1/-1;"><div class="empty-icon">🔍</div><h3>没有找到相关商品</h3><p>换个关键词试试，或<a href="/shop">查看全部商品</a></p></div>'}
    </div>
  </section>
</div>`;
  return layout(req, { title: '商城', description: '云南农产品商城：普洱茶、鲜花饼、小粒咖啡、核桃仁等云南特色好物。', active: 'shop', body });
}

function shopItem(req) {
  const id = Number(req.query.id || 0);
  const p = db.get("SELECT * FROM products WHERE id=? AND status='active'", [id]);
  if (!p) {
    return layout(req, { title: '商品不存在', active: 'shop', body: '<div class="card page-404"><div class="err-code">404</div><h2>商品不存在或已下架</h2><p><a class="btn btn-primary" href="/shop">返回商城</a></p></div>' });
  }
  const reviews = db.all("SELECT * FROM reviews WHERE product_id=? AND status='approved' ORDER BY id DESC LIMIT 8", [id]);
  const related = db.all("SELECT * FROM products WHERE status='active' AND category=? AND id<>? ORDER BY RANDOM() LIMIT 4", [p.category, p.id]);
  const avgRating = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : '5.0';
  const reviewHtml = reviews.length ? reviews.map(r => `<div class="review-item card"><div class="review-head"><strong>${e(r.username)}</strong><span class="review-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span><span class="review-time">${e(r.created_at)}</span></div><p>${e(r.content)}</p></div>`).join('') : '<div class="card empty">暂无评价，来做第一个评价的人吧～</div>';
  const specOptions = String(p.specs || '').split(/[,，、]/).map(s => s.trim()).filter(Boolean);
  const specs = specOptions.length ? specOptions : ['默认规格'];
  const loginNext = encodeURIComponent('/shop_item?id=' + p.id);
  const body = `
<nav class="breadcrumb" aria-label="面包屑"><a href="/">首页</a><span class="sep">/</span><a href="/shop">商城</a><span class="sep">/</span>${p.category ? `<a href="/shop?cat=${encodeURIComponent(p.category)}">${e(p.category)}</a><span class="sep">/</span>` : ''}<span class="current">${e(excerpt(p.name, 20))}</span></nav>
<div class="card detail-wrap">
  <div class="detail-gallery">
    <div class="detail-main-img"><img src="/${e(p.image)}" alt="${e(p.name)}" id="main-img"></div>
    <div class="detail-thumbs"><img src="/${e(p.image)}" alt="缩略图" class="thumb active"></div>
  </div>
  <div class="detail-info">
    <span class="cat-tag">${e(p.category || '特产')}</span>
    <h1 class="detail-title">${e(p.name)}</h1>
    <p class="detail-subtitle">${e(excerpt(p.description, 50))}</p>
    <div class="detail-price-band">
      <div class="detail-price-row"><span class="price-label">价格</span><span class="shop-price big" id="price-display">¥${money(p.price)}</span><span class="detail-stock">现货库存 ${p.stock} 件</span></div>
      <div class="detail-price-row"><span class="price-label">促销</span><span class="promo-tag">🎁 满 50 减 10 · 领券更划算</span></div>
      <div class="detail-price-row"><span class="price-label">评价</span><span class="detail-rating">${avgRating} 分 · ${reviews.length} 条评价</span></div>
    </div>
    <div class="detail-option"><span class="option-label">规格</span><div class="spec-list">${specs.map((sp, i) => `<button class="spec-btn ${i === 0 ? 'active' : ''}" data-spec="${e(sp)}">${e(sp)}</button>`).join('')}</div></div>
    <div class="detail-option"><span class="option-label">数量</span><div class="qty-stepper"><button type="button" class="qty-btn" id="qty-minus" aria-label="减少">−</button><input type="number" id="qty-input" value="1" min="1" max="${p.stock}"><button type="button" class="qty-btn" id="qty-plus" aria-label="增加">＋</button><span class="qty-hint">件（库存 ${p.stock} 件）</span></div></div>
    <div class="detail-actions"><button class="btn btn-buy btn-lg" id="btn-buy-now">🚀 立即购买</button><button class="btn btn-addcart btn-lg" id="btn-add-cart">🛒 加入购物车</button><button class="btn btn-fav btn-lg" id="btn-fav">♡ 收藏</button></div>
    <div class="service-points"><span>🌿 云南产地直发</span><span>📦 48 小时内发货</span><span>↩️ 7 天无理由退换</span><span>✅ 品质保证</span></div>
  </div>
</div>
<div class="detail-lower">
  <aside class="detail-shop card"><h3>🏪 云品优选旗舰店</h3><div class="shop-avatar">🍃</div><p>专注云南特产 · 产地直发</p><div class="shop-stats"><div><b>12</b><span>在售商品</span></div><div><b>4.9</b><span>店铺评分</span></div></div><a class="btn btn-outline btn-block" href="/shop">进入店铺</a></aside>
  <div class="detail-content">
    <section class="card detail-section"><h2 class="section-title">📋 商品详情</h2><div class="detail-desc-img"><img src="/${e(p.image)}" alt="${e(p.name)}"></div><p class="product-desc">${e(p.description).replace(/\n/g, '<br>')}</p><table class="info-table"><tr><th>商品名称</th><td>${e(p.name)}</td></tr><tr><th>产地</th><td>云南（${e(p.category || '特产')}产区）</td></tr><tr><th>分类</th><td>${e(p.category || '特产')}</td></tr><tr><th>库存</th><td>${p.stock} 件（现货）</td></tr><tr><th>保质期</th><td>见包装标注，建议阴凉干燥处保存</td></tr><tr><th>发货时间</th><td>付款后 48 小时内发出</td></tr></table></section>
    <section class="card detail-section"><h2 class="section-title">💬 买家评价（${reviews.length}）</h2>
      <form id="review-form" class="review-form">${csrf(req)}<div class="review-form-row"><label>评分</label><select name="rating"><option value="5">★★★★★ 5分</option><option value="4">★★★★ 4分</option><option value="3">★★★ 3分</option><option value="2">★★ 2分</option><option value="1">★ 1分</option></select></div><div class="review-form-row"><label>评价</label><textarea name="content" rows="2" maxlength="300" placeholder="说说你的使用感受…" ${req.session.member ? '' : 'disabled'}></textarea></div><div class="review-form-row"><button class="btn btn-primary btn-sm" type="submit" ${req.session.member ? '' : 'disabled'}>${req.session.member ? '发布评价' : '登录后评价'}</button>${req.session.member ? '' : '<a href="/member/login?next=' + loginNext + '">立即登录</a>'}</div></form>
      <div class="review-list">${reviewHtml}</div>
    </section>
  </div>
</div>
${related.length ? `<section class="shop-section"><div class="section-head"><h2 class="section-title">💡 猜你喜欢</h2></div><div class="post-grid shop-grid">${related.map(featuredCard).join('')}</div></section>` : ''}
<script>
window.__PRODUCT__={id:${p.id},name:${JSON.stringify(p.name)},price:${p.price},image:${JSON.stringify(p.image)},stock:${p.stock}};
var selectedSpec=${JSON.stringify(specs[0])};
document.addEventListener('DOMContentLoaded',function(){
  var qtyInput=document.getElementById('qty-input');
  function clamp(){var v=parseInt(qtyInput.value,10)||1;if(v<1)v=1;if(v>${p.stock}){v=${p.stock};toast('已达库存上限','warn');}qtyInput.value=v;return v;}
  document.getElementById('qty-minus').addEventListener('click',function(){qtyInput.value=(parseInt(qtyInput.value,10)||1)-1;clamp();});
  document.getElementById('qty-plus').addEventListener('click',function(){qtyInput.value=(parseInt(qtyInput.value,10)||1)+1;clamp();});
  qtyInput.addEventListener('change',clamp);
  document.querySelectorAll('.spec-btn').forEach(function(btn){btn.addEventListener('click',function(){document.querySelectorAll('.spec-btn').forEach(function(b){b.classList.remove('active');});btn.classList.add('active');selectedSpec=btn.dataset.spec;});});
  document.getElementById('btn-add-cart').addEventListener('click',function(){var q=clamp();Cart.add({id:window.__PRODUCT__.id,name:window.__PRODUCT__.name,price:window.__PRODUCT__.price,image:window.__PRODUCT__.image,spec:selectedSpec,qty:q});toast('已加入购物车 🛒');});
  document.getElementById('btn-buy-now').addEventListener('click',function(){var q=clamp();location.href='/checkout?id='+window.__PRODUCT__.id+'&qty='+q+'&price='+window.__PRODUCT__.price+'&spec='+encodeURIComponent(selectedSpec);});
  var favBtn=document.getElementById('btn-fav');
  function refreshFav(){fetch('/favorite/check?product_id='+window.__PRODUCT__.id).then(function(r){return r.json();}).then(function(d){favBtn.textContent=d.favorited?'♥ 已收藏':'♡ 收藏';favBtn.classList.toggle('favorited',d.favorited);});}
  refreshFav();
  favBtn.addEventListener('click',function(){Shop.toggleFavorite(window.__PRODUCT__.id,function(d){if(d.needLogin){toast('请先登录再收藏','warn');setTimeout(function(){location.href='/member/login?next='+encodeURIComponent(location.pathname+location.search);},600);return;}favBtn.textContent=d.favorited?'♥ 已收藏':'♡ 收藏';favBtn.classList.toggle('favorited',d.favorited);toast(d.favorited?'收藏成功':'已取消收藏');});});
  var reviewForm=document.getElementById('review-form');
  if(reviewForm)reviewForm.addEventListener('submit',function(ev){ev.preventDefault();var fd=new FormData(reviewForm);fd.set('product_id',window.__PRODUCT__.id);fetch('/review/add',{method:'POST',body:fd}).then(function(r){return r.json();}).then(function(d){toast(d.msg,d.ok?'success':'warn');if(d.ok)setTimeout(function(){location.reload();},800);});});
});
</script>`;
  return layout(req, { title: p.name, description: excerpt(p.description, 80), active: 'shop', body });
}

function cart(req) {
  const body = `
<nav class="breadcrumb" aria-label="面包屑"><a href="/shop">商城</a><span class="sep">/</span><span class="current">购物车</span></nav>
<div id="cart-empty" class="cart-empty" style="display:none"><div class="empty-icon">🛒</div><h2>购物车还是空的</h2><p>去挑几样云南好味道吧～</p><a class="btn btn-primary btn-lg" href="/shop">去逛逛</a></div>
<div id="cart-wrap" style="display:none"><div class="cart-list card" id="cart-list"></div>
  <div class="cart-footer card"><div class="cart-total">合计：<strong id="cart-total">¥0.00</strong></div><div class="cart-actions"><a class="btn btn-ghost" href="/shop">继续购物</a><button class="btn btn-primary btn-lg" id="btn-checkout">去结算</button></div></div>
</div>
<script>
document.addEventListener('DOMContentLoaded',function(){
  var listEl=document.getElementById('cart-list'),emptyEl=document.getElementById('cart-empty'),wrapEl=document.getElementById('cart-wrap'),totalEl=document.getElementById('cart-total');
  function render(){
    var cart=Cart.get();
    if(!cart.length){emptyEl.style.display='';wrapEl.style.display='none';return;}
    emptyEl.style.display='none';wrapEl.style.display='';listEl.innerHTML='';var total=0;
    cart.forEach(function(item,idx){var sub=item.price*item.qty;total+=sub;var row=document.createElement('div');row.className='cart-row';
      row.innerHTML='<img class="cart-thumb" src="'+item.image+'" alt="">'+
        '<div class="cart-info"><div class="cart-name">'+item.name+'</div><div class="cart-spec">'+(item.spec||'')+'</div><div class="cart-price">¥'+item.price.toFixed(2)+'</div></div>'+
        '<div class="cart-qty"><button class="qty-btn" data-idx="'+idx+'" data-act="minus"'+(item.qty<=1?' disabled':'')+'>−</button><span class="qty-num">'+item.qty+'</span><button class="qty-btn" data-idx="'+idx+'" data-act="plus">＋</button></div>'+
        '<div class="cart-sub">¥'+sub.toFixed(2)+'</div><button class="cart-del" data-idx="'+idx+'" title="删除">🗑</button>';
      listEl.appendChild(row);});
    totalEl.textContent='¥'+total.toFixed(2);
  }
  listEl.addEventListener('click',function(ev){var btn=ev.target.closest('[data-idx]');if(!btn)return;var idx=parseInt(btn.dataset.idx,10),act=btn.dataset.act;
    if(act==='minus'){var c=Cart.get();if(c[idx].qty<=1){toast('数量最少为 1 件','warn');return;}Cart.setQty(idx,c[idx].qty-1);}
    else if(act==='plus'){var c2=Cart.get();Cart.setQty(idx,c2[idx].qty+1);}
    else{if(!confirm('确定删除这件商品吗？'))return;Cart.removeAt(idx);toast('已删除');}
    render();});
  document.getElementById('btn-checkout').addEventListener('click',function(){if(!Cart.get().length){toast('购物车是空的','warn');return;}location.href='/checkout?from=cart';});
  render();
});
</script>`;
  return layout(req, { title: '购物车', active: 'cart', body });
}

function checkout(req, data) {
  const order = data.order;
  if (order) {
    const body = `
<nav class="breadcrumb" aria-label="面包屑"><a href="/shop">商城</a><span class="sep">/</span><span class="current">下单成功</span></nav>
<div class="card order-success"><div class="success-icon">✅</div><h1>下单成功！</h1>
  <p class="success-no">订单号：<strong>${e(order.order_no)}</strong></p><p>应付金额：<strong class="success-total">¥${money(order.total)}</strong></p>
  <p class="muted">收货人：${e(order.name)} · ${e(order.phone)}</p><p class="muted">我们会在 48 小时内发货，可凭订单号在「订单查询」页跟踪进度。</p>
  <div class="success-actions"><a class="btn btn-primary btn-lg" href="/order-query">查询订单</a><a class="btn btn-ghost btn-lg" href="/">返回首页</a></div>
</div>
<script>document.addEventListener('DOMContentLoaded',function(){
  Cart.addOrder(${JSON.stringify(order)});Cart.clear();toast('订单已保存，可在订单查询页查看');});</script>`;
    return layout(req, { title: '下单成功', active: 'shop', body });
  }

  const single = data.single;
  const body = `
<nav class="breadcrumb" aria-label="面包屑"><a href="/shop">商城</a><span class="sep">/</span><span class="current">确认订单</span></nav>
<div class="layout"><section class="main-col"><div class="card form-card"><h2>确认收货信息</h2>
  ${data.errors && data.errors.length ? `<div class="flash flash-error">${e(data.errors.join('；'))}</div>` : ''}
  <form method="post" action="/checkout" id="checkout-form" novalidate>${csrf(req)}
    <input type="hidden" name="product_id" value="${single ? single.product.id : 0}">
    <input type="hidden" name="quantity" value="${single ? single.qty : 1}">
    <input type="hidden" name="price" value="${single ? single.price : 0}">
    <input type="hidden" name="spec" value="${single ? e(single.spec) : ''}">
    <input type="hidden" name="cart_items" id="cart-items-input" value="">
    <div class="order-summary" id="order-summary">${single
      ? `<div class="order-summary-name">${e(single.product.name)}${single.spec ? '（' + e(single.spec) + '）' : ''}</div><div class="order-summary-meta">¥${money(single.price)} × ${single.qty} <strong>= 应付 ¥${money(single.price * single.qty)}</strong></div>`
      : '<div id="cart-summary-box" class="muted">正在读取购物车…</div>'}</div>
    <div class="form-group"><label>收货人姓名 <span class="req">*</span></label><input type="text" name="customer_name" id="f-name" maxlength="50" value="${e(data.form ? data.form.customer_name : '')}"><p class="field-error" data-for="f-name"></p></div>
    <div class="form-group"><label>手机号 <span class="req">*</span></label><input type="text" name="phone" id="f-phone" maxlength="11" placeholder="11 位手机号" value="${e(data.form ? data.form.phone : '')}"><p class="field-error" data-for="f-phone"></p></div>
    <div class="form-group"><label>收货地址 <span class="req">*</span></label><textarea name="address" id="f-address" rows="2" maxlength="255" placeholder="省/市/区 详细地址">${e(data.form ? data.form.address : '')}</textarea><p class="field-error" data-for="f-address"></p></div>
    <div class="form-group"><label>优惠券码（选填）</label><div class="coupon-input-row"><input type="text" name="coupon_code" id="coupon-code" maxlength="30" value="${e(data.form ? data.form.coupon_code : '')}" placeholder="输入优惠码，如 YUNPIN10"><button type="button" class="btn btn-outline" id="btn-check-coupon">验证</button></div><p class="field-error" id="coupon-msg"></p><p class="form-help">可用优惠码：YUNPIN10（满50减10）、YUNPIN20（满150减20）、YUNPIN5（无门槛5元）</p></div>
    <div class="form-group"><label>订单备注（选填）</label><input type="text" name="remark" maxlength="255" value="${e(data.form ? data.form.remark : '')}"></div>
    <button class="btn btn-primary btn-lg btn-block" type="submit">提交订单</button>
  </form>
</div></section></div>
<script>document.addEventListener('DOMContentLoaded',function(){
  ${data.cartMode ? `var cart=Cart.get(),box=document.getElementById('cart-summary-box');
  if(!cart.length){box.className='';box.innerHTML='购物车是空的，<a href="/shop">去逛逛</a>';}
  else{var total=0,html='';cart.forEach(function(it){total+=it.price*it.qty;html+='<div>'+it.name+(it.spec?'（'+it.spec+'）':'')+' × '+it.qty+' = ¥'+(it.price*it.qty).toFixed(2)+'</div>';});html+='<strong>= 应付 ¥'+total.toFixed(2)+'</strong>';box.innerHTML=html;document.getElementById('cart-items-input').value=JSON.stringify(cart);}}` : ''}
  var couponBtn=document.getElementById('btn-check-coupon');
  if(couponBtn)Coupon.check();
  if(couponBtn)couponBtn.addEventListener('click',function(){Coupon.check();});
  var form=document.getElementById('checkout-form');
  form.addEventListener('submit',function(ev){var ok=true;
    function setErr(id,msg){var el=document.querySelector('.field-error[data-for="'+id+'"]');if(el)el.textContent=msg||'';if(msg)ok=false;}
    setErr('f-name',document.getElementById('f-name').value.trim()?'':'请填写收货人姓名');
    setErr('f-phone',/^1[3-9]\\d{9}$/.test(document.getElementById('f-phone').value.trim())?'':'请填写正确的 11 位手机号');
    setErr('f-address',document.getElementById('f-address').value.trim()?'':'请填写收货地址');
    if(!ok){ev.preventDefault();toast('请检查填写信息','warn');}});
});</script>`;
  return layout(req, { title: '确认订单', active: 'shop', body });
}

function pay(req, order) {
  const items = db.all('SELECT * FROM order_items WHERE order_id=?', [order.id]);
  const paid = order.status !== 'pending';
  const body = `
<div class="pay-wrap"><div class="card pay-card">${paid ? `
  <div class="pay-success"><div class="pay-check">✓</div><h2>支付成功</h2>
    <p class="muted">订单号 ${e(order.order_no)} · ${e(order.pay_method || '已付款')}</p>
    <p>实付 <strong class="shop-price big">¥${money(order.total_amount)}</strong></p>
    <p class="muted">我们将尽快为您发货，收货人：${e(order.customer_name)}（${e(order.phone)}）</p>
    <div class="form-actions" style="justify-content:center;margin-top:18px;"><a class="btn btn-primary" href="/shop">继续购物</a><a class="btn" href="/">回首页</a></div>
  </div>` : `
  <div class="pay-logo">扫码支付（模拟）</div><div class="pay-amount">¥${money(order.total_amount)}</div>
  <ul class="pay-items">${items.map(it => `<li>${e(it.product_name)} × ${it.quantity} <span>¥${money(it.price * it.quantity)}</span></li>`).join('')}</ul>
  <form method="post" action="/pay?order_no=${encodeURIComponent(order.order_no)}">${csrf(req)}<input type="hidden" name="form" value="pay">
    <div class="pay-methods"><label class="pay-method"><input type="radio" name="pay_method" value="wechat" checked><span class="pay-method-name wechat">微信支付</span></label><label class="pay-method"><input type="radio" name="pay_method" value="alipay"><span class="pay-method-name alipay">支付宝</span></label></div>
    <button class="btn btn-primary btn-block" type="submit" style="margin-top:16px;">确认支付 ¥${money(order.total_amount)}</button>
  </form>`}
</div></div>`;
  return layout(req, { title: '收银台', active: 'shop', body });
}

function orderQuery(req) {
  const body = `
<nav class="breadcrumb" aria-label="面包屑"><a href="/">首页</a><span class="sep">/</span><span class="current">订单查询</span></nav>
<div class="layout"><section class="main-col"><div class="card form-card"><h2>查询我的订单</h2><p class="muted">输入下单后收到的订单号，即可查看订单详情。</p>
  <form id="query-form" class="query-form"><input type="text" id="order-no" placeholder="请输入订单号，如 20261026120001" maxlength="32"><button class="btn btn-primary" type="submit">查询</button></form>
  <p class="field-error" id="query-error"></p><p class="query-tip">测试用示例订单号：<code id="demo-no">20261026DEMO01</code>（点击直接填入）</p>
</div><div id="query-result"></div></section></div>
<script>document.addEventListener('DOMContentLoaded',function(){
var DEMO={order_no:'20261026DEMO01',name:'张同学',phone:'138****8888',address:'云南农业大学（示例地址）',items:[{name:'云南小粒咖啡 250g',spec:'250g 袋装',price:49,qty:1},{name:'现烤玫瑰鲜花饼 10枚装',spec:'10枚装',price:39.9,qty:1}],total:88.90,created_at:'2026-10-26 12:00:01',status:'已付款（模拟）'};
document.getElementById('demo-no').addEventListener('click',function(){document.getElementById('order-no').value=DEMO.order_no;});
document.getElementById('query-form').addEventListener('submit',function(ev){ev.preventDefault();
  var no=document.getElementById('order-no').value.trim(),errEl=document.getElementById('query-error'),box=document.getElementById('query-result');errEl.textContent='';box.innerHTML='';
  if(!no){errEl.textContent='请输入订单号';return;}
  if(!/^[A-Za-z0-9]{8,32}$/.test(no)){errEl.textContent='订单号格式不正确（8-32 位数字/字母）';return;}
  var found=null;
  if(no===DEMO.order_no)found=DEMO;
  else{var orders=Cart.getOrders();for(var i=0;i<orders.length;i++){if(orders[i].order_no===no){found=orders[i];break;}}}
  if(!found){box.innerHTML='<div class="card empty-state">未找到该订单，请检查订单号是否正确。<br>下单后可在此页查询，或试试示例订单号。</div>';return;}
  var rows='';found.items.forEach(function(it){rows+='<tr><td>'+it.name+(it.spec?'（'+it.spec+'）':'')+'</td><td>¥'+Number(it.price).toFixed(2)+'</td><td>'+it.qty+'</td><td>¥'+(Number(it.price)*it.qty).toFixed(2)+'</td></tr>';});
  box.innerHTML='<div class="card order-detail"><h3>订单详情</h3><p>订单号：<strong>'+found.order_no+'</strong>　状态：<span class="order-status">'+found.status+'</span></p><p>收货人：'+found.name+'　'+found.phone+'<br>地址：'+found.address+'</p><table class="order-table"><thead><tr><th>商品</th><th>单价</th><th>数量</th><th>小计</th></tr></thead><tbody>'+rows+'</tbody></table><p class="order-total">合计：<strong>¥'+Number(found.total).toFixed(2)+'</strong></p><p class="muted">下单时间：'+found.created_at+'</p></div>';
});
});</script>`;
  return layout(req, { title: '订单查询', active: 'order-query', body });
}

function about(req) {
  const body = `
<nav class="breadcrumb" aria-label="面包屑"><a href="/">首页</a><span class="sep">/</span><span class="current">关于本站</span></nav>
<div class="about-project">
  <div class="card about-hero"><div class="about-hero-main"><h1 class="about-hero-name">云品优选 · 云南特产电商平台</h1><p class="about-hero-tagline">把云南的山野味道，寄到你手上</p>
    <p class="about-hero-sub">课程作业项目 · 电子商务专业 · 云南农业大学 <span class="about-hero-loc">📍 云南 · 普洱</span></p>
    <div class="about-hero-actions"><a class="btn btn-primary" href="/shop">逛逛商城</a><a class="btn" href="/order-query">查询订单</a></div></div></div>
  <div class="card about-card"><h2>📌 项目简介</h2><p>「云品优选」是一个面向云南特色农产品的模拟电商平台，聚焦普洱茶、鲜花饼、小粒咖啡、宣威火腿、野生菌等云南地标特产，完整实现了从商品浏览、搜索筛选、购物车、下单结算到订单查询的电商核心购物流程，并配有在线客服与后台商品管理。</p><p class="muted">⚠️ 本项目为<strong>电子商务专业课程作业</strong>，页面中的商品、价格、订单均为<strong>模拟演示数据</strong>，不用于真实交易。</p></div>
  <div class="card about-card"><h2>👩‍🎓 开发者背景</h2><table class="edu-table"><tr><td class="edu-period">2024 级 至今</td><td><div class="edu-name">云南农业大学</div><div class="edu-major">电子商务专业（本科）</div></td></tr></table></div>
  <div class="card about-card"><h2>🧩 网站功能</h2><ul class="cert-list"><li>🛍️ <strong>商品浏览</strong>：首页推荐、分类筛选、价格排序、商品搜索</li><li>📦 <strong>商品详情</strong>：数量加减、结构化商品信息、买家评价</li><li>🛒 <strong>购物车</strong>：localStorage 本地持久化，数量修改、删除、合计金额自动计算</li><li>💳 <strong>下单结算</strong>：收货人 / 手机号 / 地址表单校验，生成订单号</li><li>🔍 <strong>订单查询</strong>：凭订单号查询订单状态与明细</li><li>💬 <strong>在线客服</strong>：智能问答，未命中时可留言转人工</li><li>⚙️ <strong>后台管理</strong>：商品上下架、图片上传、留言回复</li></ul></div>
  <div class="card about-card"><h2>🛠 技术栈</h2><ul class="cert-list"><li>后端：Node.js + Express，SQLite 持久化</li><li>前端：原生 HTML / CSS / JavaScript，无框架依赖</li><li>本地存储：localStorage（购物车、订单持久化，刷新不丢失）</li><li>客服：内置规则问答引擎，未命中时回退转人工</li><li>部署：免服务器托管，无需续费云服务器</li></ul></div>
  <div class="card about-card"><h2>📮 联系我们</h2><ul class="contact-list"><li><span class="contact-label">地址</span>云南 · 普洱</li><li><span class="contact-label">电话</span>135-7797-8891</li><li><span class="contact-label">邮箱</span>zhayaha@qq.com</li></ul></div>
</div>`;
  return layout(req, { title: '关于本站', active: 'about', body });
}

function guide(req) {
  const scenes = [
    ['🎁 送长辈 · 送礼体面', '普洱茶、三七花、宣威火腿，都是长辈认得出的云南硬货，礼盒感十足', [1, 6, 5]],
    ['😋 办公室解馋 · 小零食', '现烤鲜花饼、纸皮核桃仁，嘴馋的时候来一口', [2, 4]],
    ['☕ 日常冲调 · 早八人必备', '新鲜烘焙小粒咖啡，一杯暖到下午', [3]],
    ['🥘 家常做饭 · 云南味道', '火腿切片提香、野生菌汤包炖一锅，餐桌直接升级', [5, 1, 4]],
  ];
  const byId = {};
  db.all("SELECT * FROM products WHERE status='active'").forEach(p => { byId[p.id] = p; });
  const body = `
<div class="guide-hero"><h1 class="page-title">选购导购</h1><p class="muted">不知道挑什么？按使用场景来，每款都是我们自己常吃的云南味道 😊</p></div>
${scenes.map(([title, desc, ids]) => `<section class="guide-scene"><h2 class="guide-scene-title">${e(title)}</h2><p class="guide-scene-desc">${e(desc)}</p><div class="post-grid shop-grid">${ids.filter(id => byId[id]).map(id => featuredCard(byId[id])).join('')}</div></section>`).join('')}
<section class="card guide-budget"><h2>💰 拿不准预算怎么搭？</h2><p>直接点右下角 <strong>AI 客服</strong>，说一句"我想花 100 元搭一套送人"，它会按实时库存和价格帮你配好清单。</p><a class="btn btn-primary" href="/shop">逛全部商品 →</a></section>`;
  return layout(req, { title: '选购导购', active: 'guide', body });
}

const FAQS = [
  ['问：下单后多久发货？', '答：每天 16:00 前的订单当天发货，之后订单次日发出，默认中通快递，全国大部分地区 2~4 天送达。'],
  ['问：怎么查询我的订单？', '答：点击顶部导航“订单查询”，输入订单号即可查看订单状态。'],
  ['问：收到货有问题怎么办？', '答：请联系我们（留言选“售后”），描述问题并附上照片，我们会第一时间为您处理退换或补发。'],
  ['问：可以开发票吗？', '答：可以。留言时注明“需要发票”并留下抬头信息，我们会随订单一起寄出。'],
  ['问：商品是云南原产的吗？', '答：是的，所有商品都来自云南本地农户与合作社，产地直发，新鲜到家。'],
];
function contact(req, data) {
  data = data || {};
  const body = `
<h1 class="page-title">在线客服</h1><p class="muted">售前咨询 · 订单查询 · 售后处理，工作日 9:00-21:00 在线，留言后我们会尽快回复您。</p>
<div class="contact-grid">
  <div class="card contact-faq"><h2 class="section-title">📖 常见问题</h2>${FAQS.map(([q, a]) => `<div class="faq-item"><h3>${e(q)}</h3><p>${e(a)}</p></div>`).join('')}</div>
  <div class="card form-card"><h2 class="section-title">✉️ 给我们留言</h2>
    ${data.ok ? '<div class="flash flash-success">留言提交成功！我们会尽快回复您，请留意您的联系方式。</div>' : ''}
    ${data.error ? `<div class="flash flash-error">${e(data.error)}</div>` : ''}
    <form method="post" action="/contact">${csrf(req)}
      <div class="form-group"><label>怎么称呼您 *</label><input type="text" name="name" maxlength="50" required value="${e(data.form ? data.form.name : '')}" placeholder="您的称呼"></div>
      <div class="form-group"><label>联系方式（手机号/微信/QQ）*</label><input type="text" name="contact" maxlength="50" required value="${e(data.form ? data.form.contact : '')}" placeholder="方便我们回复您"></div>
      <div class="form-group"><label>问题类型</label><select name="msg_type">${['咨询', '售后', '订单', '建议', '其他'].map(t => `<option value="${t}">${t}</option>`).join('')}</select></div>
      <div class="form-group"><label>留言内容 *</label><textarea name="content" rows="4" required maxlength="500" placeholder="请描述您的问题或需求…">${e(data.form ? data.form.content : '')}</textarea></div>
      <button class="btn btn-primary" type="submit">提交留言</button>
    </form>
  </div>
</div>`;
  return layout(req, { title: '在线客服', active: '', body });
}

/* ---------------- Admin ---------------- */
function adminLayout(req, title, body) {
  const user = req.session.user;
  const links = [
    ['/admin', '仪表盘'], ['/admin/orders', '订单管理'], ['/admin/products', '商品管理'],
    ['/admin/users', '会员管理'], ['/admin/reviews', '评价管理'], ['/admin/coupons', '优惠券'],
    ['/admin/messages', '客服留言'], ['/admin/settings', '站点设置'], ['/admin/profile', '修改密码'],
  ];
  return `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${e(title)} - ${e(SITE())}后台</title><link rel="stylesheet" href="/css/style.css">
<link rel="stylesheet" href="/css/ecommerce.css"></head>
<body class="admin-body"><header class="admin-topbar"><div class="container admin-topbar-inner"><span class="logo">${e(SITE())} 后台</span>
<nav class="admin-nav">${links.map(([href, label]) => `<a href="${href}">${label}</a>`).join('')}<a href="/" target="_blank">查看网站</a><a class="logout" href="/admin/logout">退出（${e(user.username)}）</a></nav></div></header>
${flashHtml(req)}<main class="container page-main">${body}</main></body></html>`;
}

function adminLogin(req, error) {
  return `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>管理登录 - ${e(SITE())}</title><link rel="stylesheet" href="/css/style.css">
<link rel="stylesheet" href="/css/ecommerce.css"></head>
<body class="login-body"><div class="login-wrap"><div class="login-card card"><h1>${e(SITE())}</h1><p class="muted login-sub">后台管理系统登录</p>
${error ? `<div class="flash flash-error">${e(error)}</div>` : ''}
<form method="post" action="/admin/login">${csrf(req)}<div class="form-group"><label for="username">用户名</label><input type="text" id="username" name="username" required autofocus></div><div class="form-group"><label for="password">密码</label><input type="password" id="password" name="password" required></div><button class="btn btn-primary btn-block" type="submit">登 录</button></form>
<p class="muted login-sub">默认账号 admin / admin123</p><p class="login-back"><a href="/">← 返回网站首页</a></p></div></div></body></html>`;
}

const STATUS_MAP = { pending: '待付款', paid: '已付款', shipped: '已发货', completed: '已完成', cancelled: '已取消' };

function adminDashboard(req) {
  const products = db.get("SELECT COUNT(*) n FROM products").n;
  const orders = db.get("SELECT COUNT(*) n FROM orders").n;
  const sales = db.get("SELECT COALESCE(SUM(total_amount),0) s FROM orders WHERE status IN ('paid','shipped','completed')").s;
  const msgs = db.get("SELECT COUNT(*) n FROM messages WHERE status='new'").n;
  const members = db.get("SELECT COUNT(*) n FROM users WHERE role='user'").n;
  const reviews = db.get("SELECT COUNT(*) n FROM reviews").n;
  const recentOrders = db.all("SELECT order_no,customer_name,total_amount,status,created_at FROM orders ORDER BY id DESC LIMIT 5");
  const STATUS = { pending: '待付款', paid: '已付款', shipped: '已发货', completed: '已完成', cancelled: '已取消' };
  const body = `<div class="page-head"><h1 class="page-title">仪表盘</h1></div>
<div class="stat-grid">
  <div class="card stat-card"><span>商品总数</span><strong>${products}</strong></div>
  <div class="card stat-card"><span>订单总数</span><strong>${orders}</strong></div>
  <div class="card stat-card"><span>已收款</span><strong>¥${money(sales)}</strong></div>
  <div class="card stat-card"><span>会员数</span><strong>${members}</strong></div>
  <div class="card stat-card"><span>评价数</span><strong>${reviews}</strong></div>
  <div class="card stat-card"><span>待处理留言</span><strong>${msgs}</strong></div>
</div>
<section class="card table-card" style="margin-top:16px;"><h2 style="font-size:15px;margin-bottom:10px;">最近订单</h2>
<table class="data-table"><thead><tr><th>订单号</th><th>收货人</th><th>金额</th><th>状态</th><th>时间</th></tr></thead><tbody>
${recentOrders.map(o => `<tr><td>${e(o.order_no)}</td><td>${e(o.customer_name)}</td><td>¥${money(o.total_amount)}</td><td>${e(STATUS[o.status] || o.status)}</td><td>${e(o.created_at)}</td></tr>`).join('') || '<tr><td colspan="5" class="td-empty">暂无订单</td></tr>'}
</tbody></table></section>`;
  return adminLayout(req, '仪表盘', body);
}

function adminProducts(req) {
  const editing = req.query.edit ? db.get('SELECT * FROM products WHERE id=?', [Number(req.query.edit)]) : null;
  const products = db.all('SELECT * FROM products ORDER BY sort_order, id');
  const body = `<div class="page-head"><h1 class="page-title">商品管理</h1></div>
<div class="layout" style="grid-template-columns:1fr 360px;"><section class="main-col"><div class="card table-card"><table class="data-table"><thead><tr><th>ID</th><th>名称</th><th>价格</th><th>库存</th><th>状态</th><th>操作</th></tr></thead><tbody>
${products.map(p => `<tr><td>${p.id}</td><td class="td-title">${e(p.name)}</td><td>¥${money(p.price)}</td><td>${p.stock}</td><td><span class="status ${p.status === 'active' ? 'status-pub' : 'status-draft'}">${p.status === 'active' ? '上架' : '下架'}</span></td><td class="td-actions"><a class="link-btn" href="/admin/products?edit=${p.id}">编辑</a><form class="js-confirm inline-form" method="post" action="/admin/products/delete" data-confirm="确定删除该商品？">${csrf(req)}<input type="hidden" name="id" value="${p.id}"><button class="link-btn danger" type="submit">删除</button></form></td></tr>`).join('')}
</tbody></table></div></section>
<aside class="side-col"><div class="card form-card"><h2>${editing ? '编辑商品 #' + editing.id : '新增商品'}</h2>
<form method="post" action="/admin/products" enctype="multipart/form-data">${csrf(req)}<input type="hidden" name="id" value="${editing ? editing.id : 0}">
<div class="form-group"><label>商品名称</label><input type="text" name="name" required value="${e(editing ? editing.name : '')}"></div>
<div class="form-group"><label>分类</label><input type="text" name="category" value="${e(editing ? editing.category : '')}" placeholder="如：茶叶 / 零食"></div>
<div class="form-row"><div class="form-group"><label>价格(元)</label><input type="number" step="0.01" min="0" name="price" required value="${e(editing ? editing.price : '')}"></div><div class="form-group"><label>库存</label><input type="number" name="stock" min="0" value="${editing ? editing.stock : 100}"></div></div>
<div class="form-group"><label>商品图片</label>${editing && editing.image ? `<img class="prod-thumb" src="/${e(editing.image)}" alt="当前图片">` : ''}<input type="file" name="image" accept="image/jpeg,image/png,image/webp"><p class="form-help">支持 JPG / PNG / WebP，最大 5MB；不选则保持原图</p></div>
<div class="form-group"><label>描述</label><textarea name="description" rows="4">${e(editing ? editing.description : '')}</textarea></div>
<div class="form-group"><label>状态</label><select name="status"><option value="active" ${!editing || editing.status === 'active' ? 'selected' : ''}>上架</option><option value="inactive" ${editing && editing.status === 'inactive' ? 'selected' : ''}>下架</option></select></div>
<button class="btn btn-primary btn-block" type="submit">${editing ? '保存修改' : '添加商品'}</button>${editing ? '<a class="btn btn-block" style="margin-top:8px;" href="/admin/products">取消编辑</a>' : ''}</form></div></aside></div>`;
  return adminLayout(req, '商品管理', body);
}

function adminOrders(req) {
  const status = String(req.query.status || 'all');
  const valid = Object.keys(STATUS_MAP);
  const where = valid.includes(status) ? 'WHERE status=?' : '';
  const params = valid.includes(status) ? [status] : [];
  const page = Math.max(1, Number(req.query.page || 1));
  const perPage = 15;
  const total = db.get(`SELECT COUNT(*) n FROM orders ${where}`, params).n;
  const pages = Math.max(1, Math.ceil(total / perPage));
  const orders = db.all(`SELECT * FROM orders ${where} ORDER BY created_at DESC, id DESC LIMIT ${perPage} OFFSET ${(Math.min(page, pages) - 1) * perPage}`, params);
  const body = `<div class="page-head"><h1 class="page-title">订单管理</h1></div>
<div class="filter-bar">${[['all', '全部'], ...Object.entries(STATUS_MAP)].map(([k, v]) => `<a class="filter-item ${status === k ? 'active' : ''}" href="/admin/orders?status=${k}">${v}</a>`).join('')}</div>
<div class="card table-card"><table class="data-table"><thead><tr><th>订单号</th><th>商品</th><th>收货人</th><th>金额</th><th>状态</th><th>下单时间</th><th>操作</th></tr></thead><tbody>
${orders.map(o => {
  const items = db.all('SELECT product_name, quantity FROM order_items WHERE order_id=?', [o.id]).map(i => `${i.product_name} x${i.quantity}`).join('、');
  return `<tr><td class="td-title">${e(o.order_no)}</td><td class="td-comment">${e(items)}</td><td>${e(o.customer_name)}<br><span class="muted">${e(o.phone)}</span></td><td>¥${money(o.total_amount)}</td><td><span class="status status-pub">${e(STATUS_MAP[o.status] || o.status)}</span></td><td>${e(o.created_at)}</td><td class="td-actions"><details class="inline-form"><summary class="link-btn">改状态</summary><form method="post" action="/admin/orders/status">${csrf(req)}<input type="hidden" name="id" value="${o.id}"><select name="status" class="inline-input" style="max-width:120px;margin:4px 0;">${Object.entries(STATUS_MAP).map(([k, v]) => `<option value="${k}" ${o.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select><button class="link-btn" type="submit">确定</button></form></details></td></tr>`;
}).join('')}
${orders.length ? '' : '<tr><td colspan="7" class="td-empty">暂无订单</td></tr>'}
</tbody></table></div>`;
  return adminLayout(req, '订单管理', body);
}

function adminMessages(req) {
  const filter = String(req.query.status || '');
  const where = filter === 'new' || filter === 'replied' ? `WHERE status='${filter}'` : '';
  const msgs = db.all(`SELECT * FROM messages ${where} ORDER BY id DESC`);
  const body = `<h1 class="page-title">客服留言</h1>
<div class="filter-bar" style="margin:0 0 16px;"><a class="filter-item ${filter === '' ? 'active' : ''}" href="/admin/messages">全部</a><a class="filter-item ${filter === 'new' ? 'active' : ''}" href="/admin/messages?status=new">待处理</a><a class="filter-item ${filter === 'replied' ? 'active' : ''}" href="/admin/messages?status=replied">已处理</a></div>
${msgs.length ? '' : '<div class="card empty">暂无留言。</div>'}
${msgs.map(m => `<div class="card msg-card"><div class="msg-head"><span class="msg-badge ${m.status === 'new' ? 'new' : ''}">${m.status === 'new' ? '待处理' : '已处理'}</span><strong>${e(m.name)}</strong><span class="muted">${e(m.contact)}</span><span class="msg-type">${e(m.msg_type)}</span><span class="muted" style="margin-left:auto;">${e(m.created_at)}</span></div><p class="msg-content">${e(m.content).replace(/\n/g, '<br>')}</p>
${m.reply ? `<div class="msg-reply">💬 已回复：${e(m.reply)}<span class="muted">（${e(m.replied_at || '')}）</span></div>` : ''}
<form method="post" class="msg-form">${csrf(req)}<input type="hidden" name="id" value="${m.id}"><textarea name="reply" rows="2" maxlength="500" placeholder="输入回复内容…">${e(m.reply || '')}</textarea><div class="msg-actions"><button class="btn btn-primary btn-sm" type="submit" name="action" value="reply">保存回复</button>${m.status === 'new' ? '<button class="btn btn-sm" type="submit" name="action" value="done">标记已处理</button>' : ''}<button class="btn btn-sm btn-danger-ghost" type="submit" name="action" value="del" onclick="return confirm(\'确定删除这条留言吗？\');">删除</button></div></form></div>`).join('')}`;
  return adminLayout(req, '客服留言', body);
}

function adminSettings(req) {
  const body = `<div class="page-head"><h1 class="page-title">站点设置</h1></div>
<form class="card form-card" method="post" action="/admin/settings">${csrf(req)}
<div class="form-group"><label for="site_name">站点名称</label><input type="text" id="site_name" name="site_name" maxlength="50" required value="${e(db.setting('site_name', '云品优选'))}"></div>
<div class="form-group"><label for="site_slogan">站点副标题</label><input type="text" id="site_slogan" name="site_slogan" maxlength="120" value="${e(db.setting('site_slogan'))}"></div>
<div class="form-actions"><button class="btn btn-primary" type="submit">保存设置</button></div></form>`;
  return adminLayout(req, '站点设置', body);
}

function adminProfile(req, error, ok) {
  const body = `<div class="page-head"><h1 class="page-title">修改密码</h1></div>
${error ? `<div class="flash flash-error">${e(error)}</div>` : ''}${ok ? '<div class="flash flash-ok">密码已更新</div>' : ''}
<form class="card form-card" method="post" action="/admin/profile">${csrf(req)}
<div class="form-group"><label>原密码</label><input type="password" name="old_password" required></div>
<div class="form-group"><label>新密码（至少 6 位）</label><input type="password" name="new_password" required minlength="6"></div>
<div class="form-actions"><button class="btn btn-primary" type="submit">保存</button></div></form>`;
  return adminLayout(req, '修改密码', body);
}

/* ---------------- Member auth pages ---------------- */
function memberLayout(req, title, body, active) {
  const menus = [
    ['/member', '👤 个人中心', 'home'], ['/member/orders', '📦 我的订单', 'orders'],
    ['/member/addresses', '📍 收货地址', 'addresses'], ['/member/favorites', '♥ 我的收藏', 'favorites'],
    ['/member/footprints', '👣 浏览足迹', 'footprints'], ['/member/coupons', '🎁 我的优惠券', 'coupons'],
  ];
  const menuHtml = menus.map(([href, label, key]) => `<a href="${href}" class="${active === key ? 'active' : ''}">${label}</a>`).join('');
  const user = req.session.member || {};
  return `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>${e(title)} - ${e(SITE())}</title><link rel="icon" href="/img/logo-icon.png"><link rel="stylesheet" href="/css/style.css">
<link rel="stylesheet" href="/css/ecommerce.css"></head>
<body>
<div class="top-strip"><div class="container top-strip-inner"><span>📍 云南 · 产地直发</span><nav class="top-links"><a href="/member">👤 ${e(user.username || '')}</a><a href="/member/logout">退出</a><a href="/">返回首页</a></nav></div></div>
<header class="site-header"><div class="container header-main"><a class="logo" href="/"><img class="logo-icon" src="/img/logo-icon.png" alt="">${e(SITE())}</a>
<form class="header-search" method="get" action="/shop"><input type="text" name="q" placeholder="搜索云南好物" autocomplete="off"><button type="submit">🔍</button></form>
<a class="header-cart" href="/cart">🛒 购物车 <span id="cart-badge" class="cart-badge" hidden>0</span></a></div></header>
<main class="container page-main">
  <div class="member-layout">
    <aside class="member-sidebar card"><div class="member-avatar">👤</div><div class="member-name">${e(user.username || '')}</div><nav class="member-menu">${menuHtml}</nav></aside>
    <section class="member-main">${flashHtml(req)}${body}</section>
  </div>
</main>
<footer class="site-footer"><div class="container"><div class="footer-bottom"><p>${e(SITE())} © ${new Date().getFullYear()} · 电子商务专业课程作业</p></div></div></footer>
<script src="/js/cart.js"></script><script src="/js/main.js"></script><script src="/js/shop.js"></script>
</body></html>`;
}

function memberLogin(req, next, error) {
  next = next || '/member';
  return `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>会员登录 - ${e(SITE())}</title><link rel="icon" href="/img/logo-icon.png"><link rel="stylesheet" href="/css/style.css">
<link rel="stylesheet" href="/css/ecommerce.css"></head>
<body class="login-body"><div class="login-wrap"><div class="login-card card">
<a class="login-logo" href="/">${e(SITE())}</a><h1>会员登录</h1><p class="muted login-sub">登录后可收藏商品、管理地址和查看订单</p>
${error ? `<div class="flash flash-error">${e(error)}</div>` : ''}
<form method="post" action="/member/login">${csrf(req)}<input type="hidden" name="next" value="${e(next)}">
<div class="form-group"><label>用户名</label><input type="text" name="username" required autofocus placeholder="用户名"></div>
<div class="form-group"><label>密码</label><input type="password" name="password" required placeholder="密码"></div>
<button class="btn btn-primary btn-block btn-lg" type="submit">登 录</button></form>
<p class="login-demo">演示账号：<b>demo</b> / <b>123456</b>（点击自动填入）<button type="button" id="fill-demo" class="link-btn">填入</button></p>
<p class="login-back">还没有账号？<a href="/member/register">免费注册</a> · <a href="/">返回首页</a></p>
</div></div>
<script>document.getElementById('fill-demo').addEventListener('click',function(){var f=document.querySelector('.login-card form');f.username.value='demo';f.password.value='123456';});</script>
</body></html>`;
}

function memberRegister(req, data) {
  data = data || {};
  const form = data.form || {};
  return `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>会员注册 - ${e(SITE())}</title><link rel="icon" href="/img/logo-icon.png"><link rel="stylesheet" href="/css/style.css">
<link rel="stylesheet" href="/css/ecommerce.css"></head>
<body class="login-body"><div class="login-wrap"><div class="login-card card">
<a class="login-logo" href="/">${e(SITE())}</a><h1>免费注册</h1><p class="muted login-sub">加入会员，收藏好物、保存地址、追踪订单</p>
${data.errors && data.errors.length ? `<div class="flash flash-error">${e(data.errors.join('；'))}</div>` : ''}
<form method="post" action="/member/register">${csrf(req)}
<div class="form-group"><label>用户名 <span class="req">*</span></label><input type="text" name="username" required maxlength="20" value="${e(form.username || '')}" placeholder="3-20 位，中文/字母/数字"></div>
<div class="form-row"><div class="form-group"><label>密码 <span class="req">*</span></label><input type="password" name="password" required minlength="6" placeholder="至少 6 位"></div><div class="form-group"><label>确认密码 <span class="req">*</span></label><input type="password" name="password2" required minlength="6" placeholder="再次输入"></div></div>
<div class="form-group"><label>手机号（选填）</label><input type="text" name="phone" maxlength="11" value="${e(form.phone || '')}" placeholder="11 位手机号"></div>
<div class="form-group"><label>邮箱（选填）</label><input type="email" name="email" value="${e(form.email || '')}" placeholder="用于接收订单通知"></div>
<button class="btn btn-primary btn-block btn-lg" type="submit">注 册</button></form>
<p class="login-back">已有账号？<a href="/member/login">立即登录</a> · <a href="/">返回首页</a></p>
</div></div></body></html>`;
}

function memberHome(req) {
  const u = db.get('SELECT * FROM users WHERE id=?', [req.session.member.id]);
  const orderCount = db.get('SELECT COUNT(*) n FROM orders WHERE user_id=?', [req.session.member.id]).n;
  const favCount = db.get('SELECT COUNT(*) n FROM favorites WHERE user_id=?', [req.session.member.id]).n;
  const addrCount = db.get('SELECT COUNT(*) n FROM addresses WHERE user_id=?', [req.session.member.id]).n;
  const couponCount = db.get("SELECT COUNT(*) n FROM user_coupons WHERE user_id=? AND status='unused'", [req.session.member.id]).n;
  const recent = db.all('SELECT * FROM orders WHERE user_id=? ORDER BY id DESC LIMIT 3', [req.session.member.id]);
  const STATUS = { pending: '待付款', paid: '已付款', shipped: '已发货', completed: '已完成', cancelled: '已取消' };
  const body = `
<div class="member-head"><h1>个人中心</h1><p class="muted">欢迎回来，${e(u.username)}！今天也要好好吃饭呀～</p></div>
<div class="member-stats">
  <a href="/member/orders" class="member-stat card"><b>${orderCount}</b><span>我的订单</span></a>
  <a href="/member/favorites" class="member-stat card"><b>${favCount}</b><span>我的收藏</span></a>
  <a href="/member/addresses" class="member-stat card"><b>${addrCount}</b><span>收货地址</span></a>
  <a href="/member/coupons" class="member-stat card"><b>${couponCount}</b><span>可用优惠券</span></a>
</div>
<section class="card member-card"><h2>🧾 最近订单</h2>
${recent.length ? `<table class="data-table"><thead><tr><th>订单号</th><th>金额</th><th>状态</th><th>时间</th></tr></thead><tbody>${recent.map(o => `<tr><td>${e(o.order_no)}</td><td>¥${money(o.total_amount)}</td><td><span class="status status-pub">${e(STATUS[o.status] || o.status)}</span></td><td>${e(o.created_at)}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">还没有订单，<a href="/shop">去逛逛商城</a>吧～</p>'}
</section>
<section class="card member-card"><h2>✏️ 个人资料</h2>
<form method="post" action="/member/profile" class="member-form">${csrf(req)}
<div class="form-row"><div class="form-group"><label>用户名</label><input type="text" value="${e(u.username)}" disabled></div><div class="form-group"><label>手机号</label><input type="text" name="phone" maxlength="11" value="${e(u.phone || '')}" placeholder="11 位手机号"></div></div>
<div class="form-group"><label>邮箱</label><input type="email" name="email" value="${e(u.email || '')}" placeholder="用于接收订单通知"></div>
<button class="btn btn-primary" type="submit">保存资料</button></form>
<hr class="member-divider">
<h3>修改密码</h3>
<form method="post" action="/member/password" class="member-form">${csrf(req)}
<div class="form-row"><div class="form-group"><label>原密码</label><input type="password" name="old_password" required></div><div class="form-group"><label>新密码（至少 6 位）</label><input type="password" name="new_password" required minlength="6"></div></div>
<button class="btn btn-outline" type="submit">修改密码</button></form>
</section>`;
  return memberLayout(req, '个人中心', body, 'home');
}

function memberOrders(req) {
  const status = String(req.query.status || 'all');
  const STATUS = { pending: '待付款', paid: '已付款', shipped: '已发货', completed: '已完成', cancelled: '已取消' };
  const valid = Object.keys(STATUS);
  const where = valid.includes(status) ? "AND o.status='" + status + "'" : '';
  const orders = db.all(`SELECT o.* FROM orders o WHERE o.user_id=? ${where} ORDER BY o.id DESC`, [req.session.member.id]);
  const filters = [['all', '全部订单'], ...Object.entries(STATUS)];
  const body = `
<div class="member-head"><h1>我的订单</h1></div>
<div class="filter-bar">${filters.map(([k, label]) => `<a class="filter-item ${status === k ? 'active' : ''}" href="/member/orders?status=${k}">${label}</a>`).join('')}</div>
${orders.length ? orders.map(o => {
  const items = db.all('SELECT * FROM order_items WHERE order_id=?', [o.id]);
  return `<div class="card member-order"><div class="member-order-head"><span>订单号：${e(o.order_no)}</span><span class="muted">${e(o.created_at)}</span><span class="status ${o.status === 'completed' ? 'status-pub' : 'status-draft'}">${e(STATUS[o.status] || o.status)}</span></div>
<div class="member-order-items">${items.map(it => `<div class="member-order-item"><span>${e(it.product_name)}</span><span>×${it.quantity}</span><span>¥${money(it.price)}</span></div>`).join('')}</div>
<div class="member-order-foot"><span>实付款：<b class="shop-price">¥${money(o.total_amount)}</b></span><a class="btn btn-sm btn-primary" href="/pay?order_no=${encodeURIComponent(o.order_no)}">查看详情</a></div></div>`;
}).join('') : '<div class="card empty-state"><div class="empty-icon">📦</div><h3>还没有订单</h3><p><a href="/shop">去商城挑选好物</a></p></div>'}`;
  return memberLayout(req, '我的订单', body, 'orders');
}

function memberAddresses(req) {
  const uid = req.session.member.id;
  const list = db.all('SELECT * FROM addresses WHERE user_id=? ORDER BY is_default DESC, id DESC', [uid]);
  const body = `
<div class="member-head"><h1>收货地址</h1><p class="muted">最多可保存 10 个地址</p></div>
<div class="address-grid">${list.length ? list.map(a => `<div class="card address-card ${a.is_default ? 'is-default' : ''}">
<div class="address-line"><strong>${e(a.receiver)}</strong><span>${e(a.phone)}</span>${a.is_default ? '<span class="default-tag">默认</span>' : ''}</div>
<div class="address-detail">${e(a.region)} ${e(a.detail)}</div>
<div class="address-actions">${a.is_default ? '' : `<form method="post" action="/member/addresses/default" class="inline-form">${csrf(req)}<input type="hidden" name="id" value="${a.id}"><button class="link-btn" type="submit">设为默认</button></form>`}
<form method="post" action="/member/addresses/delete" class="inline-form js-confirm" data-confirm="确定删除该地址？">${csrf(req)}<input type="hidden" name="id" value="${a.id}"><button class="link-btn danger" type="submit">删除</button></form></div>
</div>`).join('') : '<div class="card empty">还没有收货地址，添加一个吧～</div>'}</div>
<section class="card member-card"><h2>➕ 新增收货地址</h2>
<form method="post" action="/member/addresses" class="member-form">${csrf(req)}
<div class="form-row"><div class="form-group"><label>收货人 <span class="req">*</span></label><input type="text" name="receiver" required maxlength="30" placeholder="收货人姓名"></div><div class="form-group"><label>手机号 <span class="req">*</span></label><input type="text" name="phone" required maxlength="11" placeholder="11 位手机号"></div></div>
<div class="form-group"><label>所在地区 <span class="req">*</span></label><input type="text" name="region" required maxlength="100" placeholder="如：云南省 昆明市 五华区"></div>
<div class="form-group"><label>详细地址 <span class="req">*</span></label><input type="text" name="detail" required maxlength="200" placeholder="街道、门牌号、楼层等"></div>
<div class="form-group"><label class="checkbox-label"><input type="checkbox" name="is_default" value="1"> 设为默认地址</label></div>
<button class="btn btn-primary" type="submit">保存地址</button></form></section>`;
  return memberLayout(req, '收货地址', body, 'addresses');
}

function memberFavorites(req) {
  const uid = req.session.member.id;
  const list = db.all("SELECT p.* FROM favorites f JOIN products p ON p.id=f.product_id WHERE f.user_id=? AND p.status='active' ORDER BY f.id DESC", [uid]);
  const body = `
<div class="member-head"><h1>我的收藏</h1><p class="muted">共 ${list.length} 件收藏商品</p></div>
${list.length ? `<div class="post-grid shop-grid">${list.map(p => featuredCard(p)).join('')}</div>` : '<div class="card empty-state"><div class="empty-icon">♡</div><h3>还没有收藏</h3><p>在商品详情页点“收藏”，好物就不会错过啦～ <a href="/shop">去逛逛</a></p></div>'}`;
  return memberLayout(req, '我的收藏', body, 'favorites');
}

function memberFootprints(req) {
  const uid = req.session.member.id;
  const list = db.all("SELECT p.* FROM footprints f JOIN products p ON p.id=f.product_id WHERE f.user_id=? AND p.status='active' ORDER BY f.id DESC LIMIT 20", [uid]);
  const body = `
<div class="member-head"><h1>浏览足迹</h1><p class="muted">最近浏览的 20 件商品</p>${list.length ? '<form method="post" action="/member/footprints/clear" class="inline-form">' + csrf(req) + '<button class="link-btn" type="submit">清空足迹</button></form>' : ''}</div>
${list.length ? `<div class="post-grid shop-grid">${list.map(p => featuredCard(p)).join('')}</div>` : '<div class="card empty-state"><div class="empty-icon">👣</div><h3>还没有浏览记录</h3><p><a href="/shop">去商城看看</a></p></div>'}`;
  return memberLayout(req, '浏览足迹', body, 'footprints');
}

function memberCoupons(req) {
  const uid = req.session.member.id;
  const mine = db.all('SELECT c.*, uc.status use_status FROM user_coupons uc JOIN coupons c ON c.id=uc.coupon_id WHERE uc.user_id=? ORDER BY uc.id DESC', [uid]);
  const all = db.all("SELECT * FROM coupons WHERE status='active' AND id NOT IN (SELECT coupon_id FROM user_coupons WHERE user_id=?)", [uid]);
  const body = `
<div class="member-head"><h1>优惠券</h1><p class="muted">下单时在结算页输入优惠码即可抵扣</p></div>
<section class="card member-card"><h2>🎟️ 领取优惠券</h2>
${all.length ? `<div class="coupon-grid">${all.map(c => `<div class="coupon-card"><div class="coupon-amount">¥${money(c.amount)}</div><div class="coupon-info"><b>${e(c.title)}</b><span>${c.min_amount > 0 ? '满 ¥' + money(c.min_amount) + ' 可用' : '无门槛使用'}</span><code>${e(c.code)}</code></div><form method="post" action="/member/coupons/claim" class="coupon-claim">${csrf(req)}<input type="hidden" name="code" value="${e(c.code)}"><button class="btn btn-primary btn-sm" type="submit">领取</button></form></div>`).join('')}</div>` : '<p class="muted">暂无可领取的优惠券</p>'}
</section>
<section class="card member-card"><h2>我的优惠券</h2>
${mine.length ? `<div class="coupon-grid">${mine.map(c => `<div class="coupon-card ${c.use_status === 'used' ? 'used' : ''}"><div class="coupon-amount">¥${money(c.amount)}</div><div class="coupon-info"><b>${e(c.title)}</b><span>${c.use_status === 'used' ? '已使用' : '未使用'}</span><code>${e(c.code)}</code></div></div>`).join('')}</div>` : '<p class="muted">还没有优惠券，先去上面领一张吧～</p>'}
</section>`;
  return memberLayout(req, '优惠券', body, 'coupons');
}

function adminUsers(req) {
  const users = db.all("SELECT * FROM users ORDER BY role DESC, id DESC");
  const body = `<div class="page-head"><h1 class="page-title">会员管理</h1></div>
<div class="card table-card"><table class="data-table"><thead><tr><th>ID</th><th>用户名</th><th>手机号</th><th>邮箱</th><th>角色</th><th>状态</th><th>注册时间</th><th>操作</th></tr></thead><tbody>
${users.map(u => `<tr><td>${u.id}</td><td class="td-title">${e(u.username)}</td><td>${e(u.phone || '—')}</td><td>${e(u.email || '—')}</td><td>${u.role === 'admin' ? '<span class="status status-pub">管理员</span>' : '会员'}</td><td>${u.status === 'disabled' ? '<span class="status status-draft">已禁用</span>' : '正常'}</td><td>${e(u.created_at)}</td><td class="td-actions">${u.role === 'user' ? `<form method="post" action="/admin/users/status" class="inline-form">${csrf(req)}<input type="hidden" name="id" value="${u.id}"><input type="hidden" name="status" value="${u.status === 'disabled' ? 'active' : 'disabled'}"><button class="link-btn" type="submit">${u.status === 'disabled' ? '启用' : '禁用'}</button></form>` : '—'}</td></tr>`).join('')}
</tbody></table></div>`;
  return adminLayout(req, '会员管理', body);
}

function adminReviews(req) {
  const reviews = db.all('SELECT r.*, p.name product_name FROM reviews r LEFT JOIN products p ON p.id=r.product_id ORDER BY r.id DESC');
  const body = `<div class="page-head"><h1 class="page-title">评价管理</h1></div>
<div class="card table-card"><table class="data-table"><thead><tr><th>ID</th><th>商品</th><th>用户</th><th>评分</th><th>内容</th><th>时间</th><th>操作</th></tr></thead><tbody>
${reviews.map(r => `<tr><td>${r.id}</td><td class="td-title">${e(r.product_name || '#')}</td><td>${e(r.username)}</td><td>${'★'.repeat(r.rating)}</td><td class="td-comment">${e(r.content)}</td><td>${e(r.created_at)}</td><td class="td-actions"><form method="post" action="/admin/reviews/delete" class="inline-form js-confirm" data-confirm="确定删除该评价？">${csrf(req)}<input type="hidden" name="id" value="${r.id}"><button class="link-btn danger" type="submit">删除</button></form></td></tr>`).join('') || '<tr><td colspan="7" class="td-empty">暂无评价</td></tr>'}
</tbody></table></div>`;
  return adminLayout(req, '评价管理', body);
}

function adminCoupons(req) {
  const coupons = db.all('SELECT * FROM coupons ORDER BY id DESC');
  const body = `<div class="page-head"><h1 class="page-title">优惠券管理</h1></div>
<div class="layout" style="grid-template-columns:1fr 340px;"><section class="main-col"><div class="card table-card"><table class="data-table"><thead><tr><th>ID</th><th>优惠码</th><th>名称</th><th>面额</th><th>门槛</th><th>状态</th><th>操作</th></tr></thead><tbody>
${coupons.map(c => `<tr><td>${c.id}</td><td><code>${e(c.code)}</code></td><td class="td-title">${e(c.title)}</td><td>¥${money(c.amount)}</td><td>满 ¥${money(c.min_amount)}</td><td>${c.status === 'active' ? '<span class="status status-pub">启用</span>' : '停用'}</td><td class="td-actions"><form method="post" action="/admin/coupons/delete" class="inline-form js-confirm" data-confirm="确定删除该优惠券？">${csrf(req)}<input type="hidden" name="id" value="${c.id}"><button class="link-btn danger" type="submit">删除</button></form></td></tr>`).join('')}
</tbody></table></div></section>
<aside class="side-col"><div class="card form-card"><h2>新建优惠券</h2>
<form method="post" action="/admin/coupons">${csrf(req)}
<div class="form-group"><label>优惠码</label><input type="text" name="code" required placeholder="如 YUNPIN10"></div>
<div class="form-group"><label>名称</label><input type="text" name="title" required placeholder="如 新客立减10元"></div>
<div class="form-row"><div class="form-group"><label>面额(元)</label><input type="number" step="0.01" min="0.01" name="amount" required></div><div class="form-group"><label>满多少可用</label><input type="number" step="0.01" min="0" name="min_amount" value="0"></div></div>
<button class="btn btn-primary btn-block" type="submit">创建优惠券</button></form></div></aside></div>`;
  return adminLayout(req, '优惠券管理', body);
}

module.exports = {
  layout, e, money, excerpt, home, shop, shopItem, cart, checkout, pay, orderQuery, about, guide, contact,
  memberLogin, memberRegister, memberHome, memberOrders, memberAddresses, memberFavorites, memberFootprints, memberCoupons,
  adminLogin, adminDashboard, adminProducts, adminOrders, adminMessages, adminSettings, adminProfile, adminUsers, adminReviews, adminCoupons,
};
