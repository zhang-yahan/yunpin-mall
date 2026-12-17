/**
 * 购物车 & Toast 公共脚本（localStorage 持久化）
 * 购物车结构：[{id, name, price, image, spec, qty}]
 * 订单结构：[{order_no, name, phone, address, items, total, created_at, status}]
 */
var Cart = (function () {
  var KEY = 'yunpin_cart';
  var OKEY = 'yunpin_orders';

  function get() {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; }
    catch (e) { return []; }
  }
  function save(list) {
    localStorage.setItem(KEY, JSON.stringify(list));
    updateBadge();
  }
  function add(item) {
    var list = get();
    var found = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === item.id && list[i].spec === item.spec) { found = list[i]; break; }
    }
    if (found) { found.qty = Math.min(99, found.qty + item.qty); }
    else { list.push(item); }
    save(list);
  }
  function removeAt(idx) {
    var list = get();
    list.splice(idx, 1);
    save(list);
  }
  function setQty(idx, qty) {
    var list = get();
    if (!list[idx]) return;
    list[idx].qty = Math.max(1, Math.min(99, qty));
    save(list);
  }
  function clear() { save([]); }
  function count() { return get().reduce(function (s, x) { return s + x.qty; }, 0); }

  function getOrders() {
    try { return JSON.parse(localStorage.getItem(OKEY)) || []; }
    catch (e) { return []; }
  }
  function saveOrders(list) { localStorage.setItem(OKEY, JSON.stringify(list)); }
  function addOrder(o) {
    var list = getOrders();
    list.unshift(o);
    saveOrders(list);
  }

  function updateBadge() {
    var badge = document.getElementById('cart-badge');
    if (badge) {
      var n = count();
      badge.textContent = n;
      badge.hidden = n > 0 ? false : true;
    }
  }

  return { get: get, save: save, add: add, removeAt: removeAt, setQty: setQty,
           clear: clear, count: count, getOrders: getOrders, addOrder: addOrder,
           updateBadge: updateBadge };
})();

/* 全局 Toast */
function toast(msg, type) {
  var t = document.createElement('div');
  t.className = 'toast ' + (type || 'success');
  t.textContent = msg;
  document.body.appendChild(t);
  requestAnimationFrame(function () { t.classList.add('show'); });
  setTimeout(function () {
    t.classList.remove('show');
    setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 300);
  }, 2200);
}

document.addEventListener('DOMContentLoaded', Cart.updateBadge);
