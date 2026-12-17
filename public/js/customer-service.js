/* 云品优选 · AI 智能客服聊天组件 */
(function () {
  'use strict';

  var fab = document.getElementById('cs-fab');
  var panel = document.getElementById('cs-panel');
  var closeBtn = document.getElementById('cs-close');
  var msgs = document.getElementById('cs-msgs');
  var quick = document.getElementById('cs-quick');
  var chatForm = document.getElementById('cs-chat-form');
  var handoff = document.getElementById('cs-handoff');
  var handoffForm = document.getElementById('cs-handoff-form');
  var handoffResult = document.getElementById('cs-handoff-result');
  if (!fab || !panel || !msgs) return;

  var CS_ACTION = chatForm.getAttribute('action');
  var CS_TOKEN = handoffForm ? handoffForm.querySelector('[name=csrf_token]').value : '';

  /* ===== 小人挥手帧动画：三帧循环切换 ===== */
  var avatarImg = fab.querySelector('.cs-avatar');
  if (avatarImg) {
    var baseSrc = avatarImg.getAttribute('src').split('?')[0];
    var dir = baseSrc.substring(0, baseSrc.lastIndexOf('/') + 1);
    var frames = [dir + 'cs-f1.png', dir + 'cs-f2.png', dir + 'cs-f3.png'];
    var fi = 0, timer = null;
    function tick() {
      fi = (fi + 1) % frames.length;
      avatarImg.src = frames[fi] + '?v=1';
    }
    timer = setInterval(tick, 380);
    /* 鼠标悬停或打开面板时暂停挥手 */
    fab.addEventListener('mouseenter', function () { clearInterval(timer); timer = null; });
    fab.addEventListener('mouseleave', function () {
      if (!timer) timer = setInterval(tick, 380);
    });
  }

  function openPanel() { panel.hidden = false; fab.classList.add('open'); hideIdle(); setTimeout(scrollBottom, 30); }
  function closePanel() { panel.hidden = true; fab.classList.remove('open'); }
  fab.addEventListener('click', function () { panel.hidden ? openPanel() : closePanel(); });
  closeBtn.addEventListener('click', closePanel);

  /* idle 气泡：进页面 3 秒后冒一次，5 秒后消失；用户看过就不再冒 */
  var idleBubble = document.getElementById('cs-idle-bubble');
  function hideIdle() { if (idleBubble) idleBubble.classList.remove('show'); }
  if (idleBubble && !sessionStorage.getItem('cs_greeted')) {
    setTimeout(function () {
      if (panel.hidden && !fab.matches(':hover')) {
        idleBubble.classList.add('show');
        setTimeout(function () {
          idleBubble.classList.remove('show');
          sessionStorage.setItem('cs_greeted', '1');
        }, 5000);
      }
    }, 3000);
  }

  function scrollBottom() {
    var body = panel.querySelector('.cs-body');
    if (body) body.scrollTop = body.scrollHeight;
  }

  function addMsg(html, isUser) {
    var row = document.createElement('div');
    row.className = 'cs-msg ' + (isUser ? 'cs-msg-user' : 'cs-msg-bot');
    var bubble = document.createElement('div');
    bubble.className = 'cs-bubble';
    bubble.innerHTML = html;
    row.appendChild(bubble);
    msgs.appendChild(row);
    scrollBottom();
    return row;
  }

  function send(text) {
    if (!text.trim()) return;
    addMsg(escapeHtml(text), true);
    var typing = addMsg('正在思考…');
    typing.querySelector('.cs-bubble').classList.add('cs-typing');

    var fd = new FormData();
    fd.append('csrf_token', CS_TOKEN);
    fd.append('message', text);

    fetch(CS_ACTION, { method: 'POST', body: fd })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data.ok) {
          typing.querySelector('.cs-bubble').classList.remove('cs-typing');
          typing.querySelector('.cs-bubble').innerHTML = data.reply;
          /* 不再因 AI 回复里提到"转人工"就自动弹留言表单；
             只有顾客主动点"转人工"快捷按钮才显示 */
        } else {
          typing.querySelector('.cs-bubble').textContent = data.msg || '抱歉，服务暂时不可用，请稍后再试';
        }
        scrollBottom();
      })
      .catch(function () {
        typing.querySelector('.cs-bubble').textContent = '网络异常，请稍后再试';
        scrollBottom();
      });
  }

  function showHandoff() {
    if (!handoff) return;
    quick.style.display = 'none';
    handoff.hidden = false;
    handoffResult.hidden = true;
  }

  function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* 快捷问题 */
  if (quick) {
    quick.addEventListener('click', function (ev) {
      var btn = ev.target.closest('button[data-q]');
      if (!btn) return;
      var q = btn.getAttribute('data-q');
      if (q === '找人工客服') { showHandoff(); return; }
      send(q);
    });
  }

  /* 转人工表单：返回聊天 */
  var handoffBack = document.getElementById('cs-handoff-back');
  if (handoffBack && handoff) {
    handoffBack.addEventListener('click', function () {
      handoff.hidden = true;
      handoffResult.hidden = true;
      if (quick) quick.style.display = '';
      scrollBottom();
    });
  }

  /* 聊天发送 */
  chatForm.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var input = chatForm.querySelector('[name=message]');
    send(input.value);
    input.value = '';
    input.focus();
  });

  /* 转人工留言 */
  handoffForm.addEventListener('submit', function (ev) {
    ev.preventDefault();
    handoffResult.hidden = false;
    handoffResult.className = 'cs-result';
    handoffResult.textContent = '提交中…';
    var fd = new FormData(handoffForm);
    fetch(handoffForm.getAttribute('action') || CS_ACTION.replace('chat.php', 'contact_submit.php'), {
      method: 'POST',
      body: fd
    })
    .then(function (r) { return r.json(); })
    .then(function (data) {
      if (data.ok) {
        handoffResult.className = 'cs-result cs-result-ok';
        handoffResult.textContent = '✓ ' + data.msg;
        handoffForm.reset();
        setTimeout(closePanel, 2000);
      } else {
        handoffResult.className = 'cs-result cs-result-err';
        handoffResult.textContent = data.msg || '提交失败，请稍后再试';
      }
    })
    .catch(function () {
      handoffResult.className = 'cs-result cs-result-err';
      handoffResult.textContent = '网络异常，提交失败';
    });
  });
})();
