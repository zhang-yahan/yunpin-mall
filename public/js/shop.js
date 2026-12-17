/**
 * 云品优选 v2 · 电商交互脚本
 * 收藏 / 搜索建议 / 优惠券验证 / 列表收藏按钮
 */
var Shop = (function () {
  function post(url, data, cb) {
    var token = document.querySelector('input[name="csrf_token"]');
    var fd = new FormData();
    fd.append('csrf_token', token ? token.value : '');
    for (var k in data) fd.append(k, data[k]);
    fetch(url, { method: 'POST', body: fd })
      .then(function (r) { return r.json(); })
      .then(cb)
      .catch(function () { if (cb) cb({ ok: false, msg: '网络错误' }); });
  }
  function toggleFavorite(productId, cb) {
    post('/favorite/toggle', { product_id: productId }, cb || function () {});
  }
  return { post: post, toggleFavorite: toggleFavorite };
})();

var Coupon = (function () {
  function check() {
    var input = document.getElementById('coupon-code');
    var msg = document.getElementById('coupon-msg');
    if (!input || !msg) return;
    var code = input.value.trim();
    if (!code) { msg.textContent = ''; return; }
    var amount = 0;
    var summary = document.querySelector('#order-summary');
    var m = summary && summary.textContent.match(/应付\s*¥?([\d.]+)/);
    if (m) amount = parseFloat(m[1]) || 0;
    if (!amount) {
      var cartTotal = document.getElementById('cart-total');
      if (cartTotal) amount = parseFloat(cartTotal.textContent.replace(/[^\d.]/g, '')) || 0;
    }
    if (!amount) {
      var single = document.querySelector('#order-summary .order-summary-meta');
      if (single) { var mm = single.textContent.match(/¥([\d.]+)/); if (mm) amount = parseFloat(mm[1]) || 0; }
    }
    Shop.post('/api/coupon/validate', { code: code, amount: amount }, function (d) {
      if (d.ok) {
        msg.style.color = 'var(--success)';
        msg.textContent = '✓ ' + d.title + '，可抵扣 ¥' + Number(d.amount).toFixed(2);
      } else {
        msg.style.color = 'var(--danger)';
        msg.textContent = '✗ ' + d.msg;
      }
    });
  }
  return { check: check };
})();

document.addEventListener('DOMContentLoaded', function () {
  /* 列表页收藏按钮 */
  document.querySelectorAll('.fav-btn').forEach(function (btn) {
    var pid = btn.getAttribute('data-pid');
    fetch('/favorite/check?product_id=' + pid).then(function (r) { return r.json(); }).then(function (d) {
      if (d.favorited) { btn.textContent = '♥'; btn.classList.add('favorited'); }
    });
    btn.addEventListener('click', function (ev) {
      ev.preventDefault();
      Shop.toggleFavorite(pid, function (d) {
        if (d.needLogin) {
          if (window.toast) toast('请先登录再收藏', 'warn');
          setTimeout(function () { location.href = '/member/login?next=' + encodeURIComponent(location.pathname + location.search); }, 600);
          return;
        }
        btn.classList.toggle('favorited', d.favorited);
        btn.textContent = d.favorited ? '♥' : '♡';
        if (window.toast) toast(d.favorited ? '收藏成功' : '已取消收藏');
      });
    });
  });

  /* 顶部搜索建议 */
  var input = document.getElementById('header-search-input');
  var box = document.getElementById('search-suggest');
  if (input && box) {
    var timer = null;
    input.addEventListener('input', function () {
      clearTimeout(timer);
      var q = input.value.trim();
      if (!q) { box.hidden = true; box.innerHTML = ''; return; }
      timer = setTimeout(function () {
        fetch('/api/search-suggest?q=' + encodeURIComponent(q)).then(function (r) { return r.json(); }).then(function (d) {
          if (!d.items || !d.items.length) { box.hidden = true; box.innerHTML = ''; return; }
          box.innerHTML = d.items.map(function (it) {
            return '<a href="/shop_item?id=' + it.id + '">' + it.name + ' <span style="float:right;color:#e1251b">¥' + Number(it.price).toFixed(2) + '</span></a>';
          }).join('');
          box.hidden = false;
        });
      }, 200);
    });
    document.addEventListener('click', function (e) {
      if (!box.contains(e.target) && e.target !== input) box.hidden = true;
    });
  }
});
