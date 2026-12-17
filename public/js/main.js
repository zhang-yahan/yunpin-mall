/**
 * 星辰资讯 · 全站脚本
 */

/* 删除等危险操作二次确认 */
document.querySelectorAll('form.js-confirm').forEach(function (form) {
  form.addEventListener('submit', function (e) {
    var msg = form.getAttribute('data-confirm') || '确定要执行该操作吗？此操作不可恢复。';
    if (!window.confirm(msg)) {
      e.preventDefault();
    }
  });
});

/* 提示条自动消失 */
var flash = document.querySelector('.flash');
if (flash) {
  setTimeout(function () {
    flash.classList.add('flash-hide');
  }, 4000);
  setTimeout(function () {
    if (flash.parentNode) {
      flash.parentNode.removeChild(flash);
    }
  }, 4600);
}

/* 回到顶部按钮（全站通用） */
var backToTop = document.getElementById('back-to-top');
if (backToTop) {
  window.addEventListener('scroll', function () {
    if (window.pageYOffset > 300) {
      backToTop.classList.add('visible');
    } else {
      backToTop.classList.remove('visible');
    }
  }, { passive: true });
  backToTop.addEventListener('click', function () {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

/* 移动端汉堡菜单 */
var navToggle = document.getElementById('nav-toggle');
var mainNav = document.getElementById('main-nav');
if (navToggle && mainNav) {
  navToggle.addEventListener('click', function () {
    var open = mainNav.classList.toggle('open');
    navToggle.classList.toggle('open', open);
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
}

/* 顶部阅读进度条 */
var progressBar = document.getElementById('reading-progress');
if (progressBar) {
  window.addEventListener('scroll', function () {
    var doc = document.documentElement;
    var scrollTop = doc.scrollTop || document.body.scrollTop;
    var height = doc.scrollHeight - doc.clientHeight;
    var pct = height > 0 ? (scrollTop / height) * 100 : 0;
    progressBar.style.width = pct + '%';
  }, { passive: true });
}

/* 「复制链接」分享按钮 */
document.querySelectorAll('[data-copy-link]').forEach(function (btn) {
  btn.addEventListener('click', function () {
    var url = btn.getAttribute('data-copy-link') || location.href;
    var done = function () {
      var old = btn.textContent;
      btn.textContent = '链接已复制 ✓';
      setTimeout(function () { btn.textContent = old; }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done);
    } else {
      var input = document.createElement('input');
      input.value = url; document.body.appendChild(input);
      input.select(); document.execCommand('copy');
      document.body.removeChild(input); done();
    }
  });
});
