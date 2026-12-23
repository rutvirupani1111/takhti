/* Takhti phone app. Plain ES2017, no framework, no build step. All user text goes in with textContent. */
(function () {
  'use strict';
  var I = window.TK.i18n;
  var t = I.t;
  var TV_ADDRESS = location.host + '/tv';
  var MODES_BY_KIND = { home: ['board', 'photos'], shop: ['slides', 'token'] };
  var ALL_MODES = ['board', 'photos', 'slides', 'token'];
  var NOTE_COLORS = ['yellow', 'green', 'blue', 'pink', 'white'];
  var SLIDE_COLORS = ['slate', 'turmeric', 'red', 'green', 'blue', 'white'];
  var INKS = [['#F4F1E8', 'ink_white', 'i-1'], ['#F5C542', 'ink_yellow', 'i-2'], ['#FF8A80', 'ink_red', 'i-3'], ['#7FC8F8', 'ink_blue', 'i-4'], ['#9BE08F', 'ink_green', 'i-5'], ['#FFB74D', 'ink_orange', 'i-6']];
  var WIDTHS = [[4, 'size_thin'], [8, 'size_medium'], [16, 'size_thick']];
  var MSG_TIMES = [[1, 'min1'], [5, 'min5'], [15, 'min15'], [60, 'hour1'], [240, 'hour4'], [0, 'until_removed']];
  var TZS = ['Asia/Kolkata', 'Asia/Kathmandu', 'Asia/Dhaka', 'Asia/Dubai', 'Asia/Singapore', 'Asia/Tokyo', 'Europe/London', 'Europe/Berlin', 'America/New_York', 'America/Chicago', 'America/Los_Angeles', 'America/Toronto', 'Australia/Sydney', 'Pacific/Auckland', 'Africa/Nairobi', 'UTC'];

  var main = document.getElementById('main');
  var app = { me: null, boards: [], loaded: false, flash: null, recovery: null };
  var B = null; // the open board: { id, info, role, me, demo, st, ws, tab, ... }

  // ---------- small helpers ----------

  function h(tag, props) {
    var el = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach(function (k) {
        var v = props[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k.indexOf('on') === 0 && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else if (k === 'value') el.value = v;
        else if (k === 'checked') el.checked = !!v;
        else if (v === true) el.setAttribute(k, '');
        else el.setAttribute(k, String(v));
      });
    }
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, kid) {
    if (kid === null || kid === undefined || kid === false) return;
    if (Array.isArray(kid)) { kid.forEach(function (k) { add(el, k); }); return; }
    el.appendChild(typeof kid === 'string' || typeof kid === 'number' ? document.createTextNode(String(kid)) : kid);
  }
  function icon(name) {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    var use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', '#' + name);
    svg.appendChild(use);
    return svg;
  }
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
  function go(hash) { if (location.hash === hash) route(); else location.hash = hash; }

  var toastTimer = null;
  function toast(msg, isErr) {
    var el = document.getElementById('toast');
    el.textContent = msg;
    el.className = 'toast show' + (isErr ? ' err' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = 'toast'; }, isErr ? 6000 : 3000);
  }

  function errText(data) {
    data = data || {};
    var code = data.error;
    if (code === 'network') return t('err_network');
    if (code === 'invalid') {
      var map = { required: 'v_required', short: 'v_short', long: 'v_long', email: 'v_email', upi: 'v_upi', time: 'v_time', date: 'v_date', number: 'v_number' };
      if (data.field === 'code') return t('v_code');
      return t(map[data.reason] || 'v_other', { min: data.min, max: data.max });
    }
    if (code === 'slow_down') return t('e_slow_down', { n: Math.max(1, Math.ceil((data.wait || 60) / 60)) });
    var key = 'e_' + code;
    var s = t(key);
    if (s !== key) return s;
    return data.message || t('err_generic');
  }

  function api(method, path, body, extra) {
    extra = extra || {};
    var headers = { 'x-takhti': '1', 'x-lang': I.lang };
    var payload;
    if (extra.raw) { payload = extra.raw; headers['content-type'] = extra.type; if (extra.caption !== undefined) headers['x-caption'] = encodeURIComponent(extra.caption); }
    else if (body !== undefined) { payload = JSON.stringify(body); headers['content-type'] = 'application/json'; }
    if (method === 'POST') headers['x-request-id'] = extra.rid || uid();
    return fetch(path, { method: method, headers: headers, body: payload, credentials: 'same-origin' }).then(function (res) {
      return res.text().then(function (txt) {
        var data = {};
        try { data = txt ? JSON.parse(txt) : {}; } catch (e) { data = { error: 'server' }; }
        if (res.status === 401 && data.error === 'signin' && !extra.noAuthRedirect) { app.me = null; setAccount(); }
        return { ok: res.ok, status: res.status, data: data };
      });
    }, function () {
      return { ok: false, status: 0, data: { error: 'network' } };
    });
  }

  function setBusy(btn, on, label) {
    if (!btn) return;
    if (on) { btn.dataset.label = btn.textContent; btn.setAttribute('aria-busy', 'true'); btn.disabled = true; if (label) btn.textContent = label; }
    else { btn.removeAttribute('aria-busy'); btn.disabled = false; if (btn.dataset.label !== undefined) { btn.textContent = btn.dataset.label; delete btn.dataset.label; } }
  }

  // Field with a label, optional hint and a slot for its error.
  function field(label, input, hint) {
    var id = input.id || ('f' + uid());
    input.id = id;
    var err = h('p', { class: 'err', id: id + '-err', hidden: true });
    var hintEl = hint ? h('p', { class: 'hint', id: id + '-hint', text: hint }) : null;
    if (hintEl) input.setAttribute('aria-describedby', id + '-hint');
    var wrap = h('div', { class: 'field' }, h('label', { for: id, text: label }), input, hintEl, err);
    wrap.err = err;
    wrap.input = input;
    return wrap;
  }
  function showFieldErr(wrap, msg) {
    if (!wrap) return;
    wrap.err.textContent = msg || '';
    wrap.err.hidden = !msg;
    if (msg) { wrap.input.setAttribute('aria-invalid', 'true'); wrap.input.setAttribute('aria-describedby', wrap.err.id); }
    else wrap.input.removeAttribute('aria-invalid');
  }
  function formError(box, msg) { box.textContent = msg || ''; box.hidden = !msg; }
  function counter(input, max) {
    var c = h('p', { class: 'count', 'aria-live': 'polite' });
    function upd() { var n = Array.from(input.value).length; c.textContent = n + ' / ' + max; }
    input.addEventListener('input', upd);
    upd();
    return c;
  }
  function select(options, value, attrs) {
    var s = h('select', attrs || {});
    options.forEach(function (o) { s.appendChild(h('option', { value: o[0], text: o[1] })); });
    if (value !== undefined) s.value = value;
    return s;
  }
  function seg(name, options, value) {
    var box = h('div', { class: 'seg', role: 'radiogroup' });
    options.forEach(function (o) {
      box.appendChild(h('label', null, h('input', { type: 'radio', name: name, value: o[0], checked: o[0] === value }), h('span', { text: o[1] })));
    });
    box.getValue = function () { var c = box.querySelector('input:checked'); return c ? c.value : value; };
    return box;
  }
  function swatches(name, list, value, cls, labelKey) {
    var box = h('div', { class: 'swatches', role: 'radiogroup' });
    list.forEach(function (c) {
      var key = labelKey(c);
      box.appendChild(h('label', { title: t(key) }, h('input', { type: 'radio', name: name, value: c, checked: c === value, 'aria-label': t(key) }), h('span', { class: cls(c) })));
    });
    box.getValue = function () { var c = box.querySelector('input:checked'); return c ? c.value : value; };
    return box;
  }
  function switchRow(label, checked, onChange) {
    var input = h('input', { type: 'checkbox', checked: checked });
    if (onChange) input.addEventListener('change', function () { onChange(input.checked, input); });
    var l = h('label', { class: 'switch' }, h('span', { class: 'grow', text: label }), input, h('span', { class: 'track', 'aria-hidden': 'true' }));
    l.input = input;
    return l;
  }

  function mount(title, nodes, narrow) {
    clear(main);
    main.className = narrow ? 'narrow' : '';
    add(main, nodes);
    document.title = title ? title + ' · Takhti' : 'Takhti';
    var h1 = main.querySelector('h1');
    if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
    window.scrollTo(0, 0);
  }

  function modal(opts) {
    return new Promise(function (resolve) {
      var root = document.getElementById('modal-root');
      var prev = document.activeElement;
      var input = null;
      var titleId = 'm' + uid();
      var box = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId });
      box.appendChild(h('h2', { id: titleId, text: opts.title }));
      if (opts.body) box.appendChild(h('p', { class: 'muted', text: opts.body }));
      if (opts.input) {
        input = h('input', { type: opts.input.type || 'text', value: opts.input.value || '', autocomplete: opts.input.autocomplete || 'off', maxlength: opts.input.max || 200 });
        box.appendChild(h('div', { class: 'stack' }, field(opts.input.label, input)));
      }
      if (opts.extra) box.appendChild(opts.extra);
      var ok = h('button', { class: 'btn ' + (opts.danger ? 'btn-danger' : ''), type: 'button', text: opts.ok || t('save') });
      var cancel = h('button', { class: 'btn btn-2', type: 'button', text: opts.cancel || t('cancel') });
      box.appendChild(h('div', { class: 'btn-row' }, cancel, ok));
      var back = h('div', { class: 'modal-back' }, box);
      function done(v) {
        document.removeEventListener('keydown', onKey, true);
        if (back.parentNode) root.removeChild(back);
        if (prev && prev.focus) prev.focus();
        resolve(v);
      }
      function onKey(e) {
        if (e.key === 'Escape') { e.preventDefault(); done(false); }
        if (e.key === 'Tab') {
          var f = box.querySelectorAll('button, input, select, textarea, a[href]');
          if (!f.length) return;
          if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
          else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
        }
      }
      ok.addEventListener('click', function () { done(input ? input.value : true); });
      cancel.addEventListener('click', function () { done(false); });
      back.addEventListener('click', function (e) { if (e.target === back) done(false); });
      if (input) input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); done(input.value); } });
      document.addEventListener('keydown', onKey, true);
      root.appendChild(back);
      (input || ok).focus();
    });
  }
  function confirmBox(title, body, okText, danger) { return modal({ title: title, body: body, ok: okText, danger: danger }); }

  function ago(ms) {
    var s = Math.max(0, (Date.now() - ms) / 1000);
    if (s < 60) return t('just_now');
    if (s < 3600) return t('min_ago', { n: Math.floor(s / 60) });
    if (s < 86400) return t('hr_ago', { n: Math.floor(s / 3600) });
    return t('days_ago', { n: Math.floor(s / 86400) });
  }
  // A Date whose UTC fields are the board's local time.
  function boardDate(ms) {
    var tzMin = B && B.st && B.st.board ? B.st.board.tzMin : 330;
    return new Date(ms + tzMin * 60000);
  }
  function timeOf(ms) { var d = boardDate(ms); return I.fmtTime(d.getUTCHours(), d.getUTCMinutes()); }
  function hhmmLabel(s) { var p = s.split(':'); return I.fmtTime(Number(p[0]), Number(p[1])); }
  function dateLabel(ymd) { var p = ymd.split('-'); return I.fmtDate(new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])), null, true); }
  function todayYmd() { return boardDate(Date.now()).toISOString().slice(0, 10); }

  // ---------- account bar, language, network ----------

  var langSel = document.getElementById('lang');
  langSel.value = I.lang;
  langSel.addEventListener('change', function () {
    I.setLang(langSel.value);
    setChrome();
    if (app.me) api('POST', '/api/me', { lang: langSel.value });
    // An open board keeps its live connection; only its words are drawn again.
    if (B && B.info && B.st) { B.rendered = false; renderBoardShell(); return; }
    route();
  });
  function setChrome() {
    document.getElementById('skip').textContent = t('skip');
    document.getElementById('lang-label').textContent = t('lang_label');
    document.getElementById('account-label').textContent = t('account');
    updateNet();
  }
  function setAccount() { document.getElementById('account-link').hidden = !app.me; }
  function updateNet() {
    var n = document.getElementById('net');
    n.textContent = t('offline');
    n.hidden = navigator.onLine !== false;
  }
  window.addEventListener('online', updateNet);
  window.addEventListener('offline', updateNet);

  function loadMe() {
    return api('GET', '/api/me').then(function (r) {
      if (r.ok) { app.me = r.data.user; app.boards = r.data.boards || []; if (app.me && app.me.lang && !localStorage.getItem('tk_lang')) { I.setLang(app.me.lang); langSel.value = app.me.lang; setChrome(); } }
      app.loaded = true;
      setAccount();
      return r;
    });
  }

  // ---------- router ----------

  function route() {
    var hash = location.hash.replace(/^#\/?/, '');
    var parts = hash.split('/');
    if (B && !(parts[0] === 'b' && parts[1] === B.id)) closeBoard();
    if (!app.loaded) { loadMe().then(route); return; }
    var p0 = parts[0] || '';
    if (p0 === 'demo') return viewDemo();
    if (p0 === 'pair') return viewPair(parts[1] || '');
    if (p0 === 'join') return viewJoin(parts[1] || '');
    if (p0 === 'signin') return viewSignIn();
    if (p0 === 'signup') return viewSignUp();
    if (p0 === 'reset') return viewReset();
    if (p0 === 'recovery') return viewRecovery();
    if (p0 === 'b' && parts[1]) return viewBoard(parts[1], parts[2] || '');
    if (!app.me) return viewWelcome();
    if (p0 === 'account') return viewAccount();
    if (p0 === 'new') return viewNewBoard();
    return viewBoards();
  }
  window.addEventListener('hashchange', route);

  function afterAuth() {
    var back = sessionStorage.getItem('tk_return');
    sessionStorage.removeItem('tk_return');
    if (back) { location.hash = back; return; }
    if (app.boards.length === 1) { location.hash = '#/b/' + app.boards[0].id; return; }
    location.hash = '#/';
  }

  // ---------- welcome and sign-in ----------

  function brandMark() {
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'mark');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('viewBox', '0 0 48 48');
    var use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    use.setAttribute('href', '#logo');
    svg.appendChild(use);
    return svg;
  }

  // A code typed here leads to the connect screen, which asks the person to sign in first.
  function codeCard() {
    var codeIn = h('input', { type: 'text', inputmode: 'numeric', autocomplete: 'one-time-code', pattern: '[0-9]*', maxlength: 7, class: 'code-input', placeholder: '000000' });
    codeIn.addEventListener('input', function () { var v = codeIn.value.replace(/\D/g, '').slice(0, 6); if (v !== codeIn.value) codeIn.value = v; });
    var f = field(t('tv_code'), codeIn);
    var btn = h('button', { class: 'btn btn-2 btn-block', type: 'submit', text: t('btn_continue') });
    var form = h('form', { class: 'card stack', novalidate: true, 'aria-labelledby': 'code-h' },
      h('h2', { id: 'code-h', text: t('code_title') }), h('p', { class: 'muted', text: t('code_help') }), f, btn);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var c = codeIn.value.replace(/\D/g, '');
      if (c.length !== 6) { showFieldErr(f, t('v_code')); codeIn.focus(); return; }
      showFieldErr(f, '');
      go('#/pair/' + c);
    });
    return form;
  }

  function viewWelcome() {
    mount(t('welcome_title'), h('div', { class: 'stack-lg welcome' },
      brandMark(),
      h('div', { class: 'stack' }, h('h1', { text: t('welcome_title') }), h('p', { class: 'muted', text: t('welcome_sub') })),
      h('div', { class: 'stack' },
        h('a', { class: 'btn btn-block', href: '#/signin', text: t('sign_in') }),
        h('a', { class: 'btn btn-2 btn-block', href: '#/signup', text: t('sign_up') }),
        h('a', { class: 'btn btn-turmeric btn-block', href: '#/demo', text: t('try_demo') })),
      codeCard()
    ), true);
  }

  function pwInput(autocomplete) {
    var input = h('input', { type: 'password', autocomplete: autocomplete, required: true, maxlength: 200 });
    var toggle = h('button', { type: 'button', class: 'btn btn-ghost', text: t('show'), 'aria-pressed': 'false' });
    toggle.addEventListener('click', function () {
      var showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      toggle.textContent = showing ? t('show') : t('hide');
      toggle.setAttribute('aria-pressed', showing ? 'false' : 'true');
    });
    var wrap = h('div', { class: 'pw-wrap' }, input, toggle);
    wrap.input = input;
    return wrap;
  }
  function pwField(label, autocomplete, hint) {
    var pw = pwInput(autocomplete);
    var id = 'f' + uid();
    pw.input.id = id;
    var err = h('p', { class: 'err', id: id + '-err', hidden: true });
    var hintEl = hint ? h('p', { class: 'hint', id: id + '-hint', text: hint }) : null;
    if (hintEl) pw.input.setAttribute('aria-describedby', id + '-hint');
    var wrap = h('div', { class: 'field' }, h('label', { for: id, text: label }), pw, hintEl, err);
    wrap.err = err;
    wrap.input = pw.input;
    return wrap;
  }

  function applyFieldError(data, fields, box) {
    var f = data && data.field && fields[data.field];
    if (f) { showFieldErr(f, errText(data)); f.input.focus(); formError(box, ''); }
    else formError(box, errText(data));
  }

  function viewSignIn() {
    if (app.me) { afterAuth(); return; }
    var email = field(t('email'), h('input', { type: 'email', autocomplete: 'email', required: true, inputmode: 'email', maxlength: 254 }));
    var pw = pwField(t('password'), 'current-password');
    var box = h('p', { class: 'form-err', role: 'alert', hidden: true });
    var btn = h('button', { class: 'btn btn-block', type: 'submit', text: t('sign_in') });
    var form = h('form', { class: 'stack', novalidate: true }, box, email, pw, btn);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      showFieldErr(email, ''); showFieldErr(pw, ''); formError(box, '');
      if (!email.input.value.trim()) { showFieldErr(email, t('v_required')); email.input.focus(); return; }
      if (!pw.input.value) { showFieldErr(pw, t('v_required')); pw.input.focus(); return; }
      setBusy(btn, true, t('loading'));
      api('POST', '/api/signin', { email: email.input.value, password: pw.input.value }).then(function (r) {
        setBusy(btn, false);
        if (!r.ok) { applyFieldError(r.data, { email: email, password: pw }, box); return; }
        app.loaded = false;
        loadMe().then(afterAuth);
      });
    });
    mount(t('signin_title'), h('div', { class: 'stack-lg' },
      h('h1', { text: t('signin_title') }), form,
      h('p', null, h('a', { href: '#/reset', text: t('forgot') })),
      h('p', { class: 'muted' }, t('no_account') + ' ', h('a', { href: '#/signup', text: t('sign_up') }))
    ), true);
  }

  function viewSignUp() {
    if (app.me) { afterAuth(); return; }
    var joining = (sessionStorage.getItem('tk_return') || '').indexOf('#/join/') === 0;
    var name = field(t('name'), h('input', { type: 'text', autocomplete: 'name', required: true, maxlength: 60 }));
    var email = field(t('email'), h('input', { type: 'email', autocomplete: 'email', required: true, inputmode: 'email', maxlength: 254 }));
    var pw = pwField(t('password'), 'new-password', t('password_hint'));
    var bname = field(t('board_name'), h('input', { type: 'text', required: true, maxlength: 60 }), t('board_name_hint'));
    var kind = seg('kind', [['home', t('kind_home')], ['shop', t('kind_shop')]], 'home');
    var box = h('p', { class: 'form-err', role: 'alert', hidden: true });
    var btn = h('button', { class: 'btn btn-block', type: 'submit', text: t('sign_up') });
    var boardPart = joining ? null : h('fieldset', { class: 'card stack' },
      h('legend', { class: 'vh', text: t('signup_board_title') }), h('h2', { text: t('signup_board_title') }), bname,
      h('div', { class: 'field' }, h('p', { class: 'label', text: t('board_for') }), kind));
    var form = h('form', { class: 'stack', novalidate: true }, box, name, email, pw, boardPart, btn);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      [name, email, pw, bname].forEach(function (f) { showFieldErr(f, ''); });
      formError(box, '');
      var checks = [[name, name.input.value.trim()], [email, email.input.value.trim()], [pw, pw.input.value]];
      if (!joining) checks.push([bname, bname.input.value.trim()]);
      for (var i = 0; i < checks.length; i++) if (!checks[i][1]) { showFieldErr(checks[i][0], t('v_required')); checks[i][0].input.focus(); return; }
      if (Array.from(pw.input.value).length < 8) { showFieldErr(pw, t('v_short', { min: 8 })); pw.input.focus(); return; }
      var body = { name: name.input.value, email: email.input.value, password: pw.input.value, lang: I.lang };
      if (!joining) body.board = { name: bname.input.value, kind: kind.getValue() };
      setBusy(btn, true, t('loading'));
      api('POST', '/api/signup', body).then(function (r) {
        setBusy(btn, false);
        if (!r.ok) { applyFieldError(r.data, { name: name, email: email, password: pw, boardName: bname }, box); return; }
        app.recovery = { code: r.data.recoveryCode, next: r.data.board ? '#/b/' + r.data.board.id + '/tvs' : null };
        app.loaded = false;
        loadMe().then(function () { location.hash = '#/recovery'; });
      });
    });
    mount(t('signup_title'), h('div', { class: 'stack-lg' },
      h('h1', { text: t('signup_title') }), form,
      h('p', { class: 'muted' }, t('have_account') + ' ', h('a', { href: '#/signin', text: t('sign_in') }))
    ), true);
  }

  function viewRecovery() {
    var rec = app.recovery;
    if (!rec) { go(app.me ? '#/' : '#/signin'); return; }
    var copyBtn = h('button', { class: 'btn btn-2 btn-block', type: 'button' }, icon('i-copy'), t('copy'));
    copyBtn.addEventListener('click', function () { copyText(rec.code); });
    var done = h('button', { class: 'btn btn-block', type: 'button', text: t('recovery_saved') });
    done.addEventListener('click', function () {
      app.recovery = null;
      if (sessionStorage.getItem('tk_return')) { afterAuth(); return; }
      location.hash = rec.next || '#/';
    });
    mount(t('recovery_title'), h('div', { class: 'stack-lg' },
      h('h1', { text: t('recovery_title') }), h('p', { text: t('recovery_help') }),
      h('p', { class: 'code-box', text: rec.code, 'aria-label': t('recovery_code') + ': ' + rec.code.split('').join(' ') }),
      copyBtn, done), true);
  }

  function copyText(text) {
    function fallback() {
      var ta = h('textarea', { 'aria-hidden': 'true' });
      ta.value = text;
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); toast(t('copied')); } catch (e) { toast(t('err_generic'), true); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { toast(t('copied')); }, fallback);
    else fallback();
  }

  function viewReset() {
    var email = field(t('email'), h('input', { type: 'email', autocomplete: 'email', inputmode: 'email', maxlength: 254 }));
    var code = field(t('recovery_code'), h('input', { type: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', maxlength: 40, placeholder: 'ABCD-EFGH-JKLM-NPQR' }));
    var pw = pwField(t('new_password'), 'new-password', t('password_hint'));
    var box = h('p', { class: 'form-err', role: 'alert', hidden: true });
    var btn = h('button', { class: 'btn btn-block', type: 'submit', text: t('reset_btn') });
    var form = h('form', { class: 'stack', novalidate: true }, box, email, code, pw, btn);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      [email, code, pw].forEach(function (f) { showFieldErr(f, ''); });
      formError(box, '');
      var checks = [[email, email.input.value.trim()], [code, code.input.value.trim()], [pw, pw.input.value]];
      for (var i = 0; i < checks.length; i++) if (!checks[i][1]) { showFieldErr(checks[i][0], t('v_required')); checks[i][0].input.focus(); return; }
      if (Array.from(pw.input.value).length < 8) { showFieldErr(pw, t('v_short', { min: 8 })); pw.input.focus(); return; }
      setBusy(btn, true, t('saving'));
      api('POST', '/api/reset', { email: email.input.value, code: code.input.value, password: pw.input.value }).then(function (r) {
        setBusy(btn, false);
        if (!r.ok) { applyFieldError(r.data, { email: email, code: code, password: pw }, box); return; }
        app.recovery = { code: r.data.recoveryCode, next: '#/' };
        app.loaded = false;
        loadMe().then(function () { location.hash = '#/recovery'; });
      });
    });
    mount(t('reset_title'), h('div', { class: 'stack-lg' }, h('h1', { text: t('reset_title') }), h('p', { class: 'muted', text: t('reset_help') }), form,
      h('p', null, h('a', { href: '#/signin', text: t('sign_in') }))), true);
  }

  // ---------- boards list ----------

  function viewBoards() {
    var list = h('ul', { class: 'list' });
    var moreBtn = h('button', { class: 'btn btn-2 btn-block', type: 'button', text: t('show_more'), hidden: true });
    var cursor = null;
    function row(b) {
      return h('li', null, h('a', { class: 'item', href: '#/b/' + b.id, style: null },
        h('span', { class: 'item-body' },
          h('span', { class: 'item-title', text: b.name }),
          h('span', { class: 'item-meta', text: (b.kind === 'shop' ? t('shop_board') : t('home_board')) + ' · ' + (b.role === 'owner' ? t('role_owner') : t('role_member')) })),
        h('span', { class: 'btn btn-small btn-2', text: t('open') })));
    }
    function load() {
      setBusy(moreBtn, true, t('loading'));
      api('GET', '/api/boards?limit=20' + (cursor ? '&cursor=' + encodeURIComponent(cursor) : '')).then(function (r) {
        setBusy(moreBtn, false);
        if (!r.ok) { toast(errText(r.data), true); return; }
        r.data.boards.forEach(function (b) { list.appendChild(row(b)); });
        cursor = r.data.next;
        moreBtn.hidden = !cursor;
        if (!list.children.length) list.appendChild(h('li', { class: 'empty', text: t('no_boards') }));
      });
    }
    moreBtn.addEventListener('click', load);
    mount(t('your_boards'), h('div', { class: 'stack-lg' },
      h('h1', { text: t('your_boards') }),
      h('div', { class: 'btn-row' }, h('a', { class: 'btn', href: '#/new' }, icon('i-plus'), t('new_board')), h('a', { class: 'btn btn-2', href: '#/pair/' }, icon('i-tv'), t('connect_tv'))),
      h('div', { class: 'card' }, list, moreBtn)), true);
    load();
  }

  function viewNewBoard() {
    var bname = field(t('board_name'), h('input', { type: 'text', required: true, maxlength: 60 }), t('board_name_hint'));
    var kind = seg('kind', [['home', t('kind_home')], ['shop', t('kind_shop')]], 'home');
    var box = h('p', { class: 'form-err', role: 'alert', hidden: true });
    var btn = h('button', { class: 'btn btn-block', type: 'submit', text: t('create') });
    var form = h('form', { class: 'stack', novalidate: true }, box, bname, h('div', { class: 'field' }, h('p', { class: 'label', text: t('board_for') }), kind), btn);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      showFieldErr(bname, ''); formError(box, '');
      if (!bname.input.value.trim()) { showFieldErr(bname, t('v_required')); bname.input.focus(); return; }
      setBusy(btn, true, t('saving'));
      api('POST', '/api/boards', { name: bname.input.value, kind: kind.getValue(), lang: I.lang }).then(function (r) {
        setBusy(btn, false);
        if (!r.ok) { applyFieldError(r.data, { boardName: bname }, box); return; }
        app.boards.push({ id: r.data.board.id, name: r.data.board.name, kind: r.data.board.kind, role: 'owner' });
        // Someone who typed a TV code before they had a board goes back to connecting that TV.
        var back = sessionStorage.getItem('tk_return') || '';
        if (back.indexOf('#/pair/') === 0) { sessionStorage.removeItem('tk_return'); location.hash = back; return; }
        location.hash = '#/b/' + r.data.board.id + '/tvs';
      });
    });
    mount(t('new_board'), h('div', { class: 'stack-lg' },
      h('a', { class: 'btn btn-ghost', href: '#/' }, icon('i-back'), t('your_boards')),
      h('h1', { text: t('new_board') }), form), true);
  }

  // ---------- demo, pair, join ----------

  function viewDemo() {
    mount(t('demo_starting'), h('div', { class: 'stack center' }, h('h1', { class: 'vh', text: t('try_demo') }), h('div', { class: 'spin' }), h('p', { class: 'muted', text: t('demo_starting') })), true);
    api('POST', '/api/demo', { lang: I.lang }).then(function (r) {
      if (!r.ok) {
        mount(t('try_demo'), h('div', { class: 'stack' }, h('h1', { text: t('try_demo') }), h('p', { class: 'form-err', role: 'alert', text: errText(r.data) }),
          h('button', { class: 'btn', type: 'button', text: t('retry'), onclick: viewDemo })), true);
        return;
      }
      location.replace('#/b/' + r.data.board.id);
    });
  }

  function viewPair(code) {
    code = String(code || '').replace(/\D/g, '').slice(0, 6);
    if (!app.me) {
      sessionStorage.setItem('tk_return', '#/pair/' + code);
      mount(t('pair_title'), h('div', { class: 'stack-lg' },
        h('h1', { text: t('pair_title') }), h('p', { class: 'muted', text: t('pair_signin') }),
        code ? h('p', { class: 'code-box', text: code.slice(0, 3) + ' ' + code.slice(3), 'aria-label': t('tv_code') + ': ' + code.split('').join(' ') }) : null,
        h('a', { class: 'btn btn-block', href: '#/signin', text: t('sign_in') }),
        h('a', { class: 'btn btn-2 btn-block', href: '#/signup', text: t('sign_up') })), true);
      return;
    }
    if (!app.boards.length) { sessionStorage.setItem('tk_return', '#/pair/' + code); go('#/new'); return; }
    var boardSel = select(app.boards.map(function (b) { return [b.id, b.name]; }), app.boards[0].id);
    var box = h('div', { class: 'stack' });
    function renderForm() {
      var b = app.boards.filter(function (x) { return x.id === boardSel.value; })[0];
      clear(box).appendChild(connectForm(b.id, b.kind, code, function () { location.hash = '#/b/' + b.id + '/tvs'; }));
    }
    boardSel.addEventListener('change', renderForm);
    mount(t('pair_title'), h('div', { class: 'stack-lg' },
      h('h1', { text: t('pair_title') }),
      app.boards.length > 1 ? field(t('pair_pick'), boardSel) : h('p', { class: 'muted', dir: 'auto', text: t('pair_board', { board: app.boards[0].name }) }), box), true);
    renderForm();
  }

  function viewJoin(code) {
    mount(t('join_title'), h('div', { class: 'stack' }, h('h1', { text: t('join_title') }), h('div', { class: 'spin' })), true);
    api('GET', '/api/invites/' + encodeURIComponent(code)).then(function (r) {
      if (!r.ok) {
        mount(t('join_title'), h('div', { class: 'stack-lg' }, h('h1', { text: t('join_title') }), h('p', { class: 'form-err', role: 'alert', text: errText(r.data) }),
          h('a', { class: 'btn btn-2', href: '#/', text: t('your_boards') })), true);
        return;
      }
      var text = h('p', { class: 'item-title', text: t('join_text', { from: r.data.from, board: r.data.board.name }) });
      if (!app.me) {
        sessionStorage.setItem('tk_return', '#/join/' + code);
        mount(t('join_title'), h('div', { class: 'stack-lg' }, h('h1', { text: t('join_title') }), text, h('p', { class: 'muted', text: t('join_signin') }),
          h('a', { class: 'btn btn-block', href: '#/signup', text: t('sign_up') }), h('a', { class: 'btn btn-2 btn-block', href: '#/signin', text: t('sign_in') })), true);
        return;
      }
      var btn = h('button', { class: 'btn btn-block', type: 'button', text: t('join_btn') });
      btn.addEventListener('click', function () {
        setBusy(btn, true, t('loading'));
        api('POST', '/api/invites/' + encodeURIComponent(code) + '/accept', {}).then(function (a) {
          setBusy(btn, false);
          if (!a.ok) { toast(errText(a.data), true); return; }
          toast(t('joined', { board: a.data.board.name }));
          app.loaded = false;
          loadMe().then(function () { location.hash = '#/b/' + a.data.board.id; });
        });
      });
      mount(t('join_title'), h('div', { class: 'stack-lg' }, h('h1', { text: t('join_title') }), text, btn), true);
    });
  }

  // ---------- account ----------

  function viewAccount() {
    var me = app.me;
    var name = field(t('name'), h('input', { type: 'text', value: me.name, maxlength: 60, autocomplete: 'name' }));
    var lang = field(t('app_language'), select([['en', 'English'], ['hi', 'हिंदी'], ['gu', 'ગુજરાતી']], me.lang));
    var saveBtn = h('button', { class: 'btn', type: 'submit', text: t('save') });
    var f1 = h('form', { class: 'card stack', novalidate: true }, h('h2', { text: t('account') }), h('p', { class: 'muted', text: me.email }), name, lang, saveBtn);
    f1.addEventListener('submit', function (e) {
      e.preventDefault();
      showFieldErr(name, '');
      setBusy(saveBtn, true, t('saving'));
      api('POST', '/api/me', { name: name.input.value, lang: lang.input.value }).then(function (r) {
        setBusy(saveBtn, false);
        if (!r.ok) { applyFieldError(r.data, { name: name }, { textContent: '', hidden: true }); if (!r.data.field) toast(errText(r.data), true); return; }
        app.me = r.data.user;
        if (I.lang !== app.me.lang) { I.setLang(app.me.lang); langSel.value = app.me.lang; setChrome(); viewAccount(); }
        toast(t('saved'));
      });
    });

    var cur = pwField(t('current_password'), 'current-password');
    var npw = pwField(t('new_password'), 'new-password', t('password_hint'));
    var pwBtn = h('button', { class: 'btn btn-2', type: 'submit', text: t('change_password') });
    var f2 = h('form', { class: 'card stack', novalidate: true }, h('h2', { text: t('change_password') }), cur, npw, pwBtn);
    f2.addEventListener('submit', function (e) {
      e.preventDefault();
      showFieldErr(cur, ''); showFieldErr(npw, '');
      if (Array.from(npw.input.value).length < 8) { showFieldErr(npw, t('v_short', { min: 8 })); npw.input.focus(); return; }
      setBusy(pwBtn, true, t('saving'));
      api('POST', '/api/me/password', { current: cur.input.value, password: npw.input.value }).then(function (r) {
        setBusy(pwBtn, false);
        if (!r.ok) { if (r.data.field === 'current') showFieldErr(cur, errText(r.data)); else if (r.data.field === 'password') showFieldErr(npw, errText(r.data)); else toast(errText(r.data), true); return; }
        cur.input.value = ''; npw.input.value = '';
        toast(t('password_changed'));
      });
    });

    var recBtn = h('button', { class: 'btn btn-2', type: 'button', text: t('new_recovery') });
    recBtn.addEventListener('click', function () {
      modal({ title: t('new_recovery'), body: t('new_recovery_help'), input: { label: t('confirm_password'), type: 'password', autocomplete: 'current-password' }, ok: t('new_recovery') }).then(function (pw) {
        if (pw === false) return;
        api('POST', '/api/me/recovery', { password: pw }).then(function (r) {
          if (!r.ok) { toast(errText(r.data), true); return; }
          app.recovery = { code: r.data.recoveryCode, next: '#/account' };
          location.hash = '#/recovery';
        });
      });
    });

    var outBtn = h('button', { class: 'btn btn-2', type: 'button', text: t('sign_out') });
    outBtn.addEventListener('click', function () {
      setBusy(outBtn, true);
      api('POST', '/api/signout', {}).then(function () { app.me = null; app.boards = []; setAccount(); location.hash = '#/'; });
    });

    var delBtn = h('button', { class: 'btn btn-danger-2', type: 'button', text: t('delete_account') });
    delBtn.addEventListener('click', function () {
      modal({ title: t('delete_account'), body: t('delete_account_help'), input: { label: t('confirm_password'), type: 'password', autocomplete: 'current-password' }, ok: t('delete_account'), danger: true }).then(function (pw) {
        if (pw === false) return;
        api('POST', '/api/me/delete', { password: pw }).then(function (r) {
          if (!r.ok) { toast(errText(r.data), true); return; }
          app.me = null; app.boards = []; setAccount();
          toast(t('account_deleted'));
          location.hash = '#/';
        });
      });
    });

    mount(t('account'), h('div', { class: 'stack-lg' },
      h('a', { class: 'btn btn-ghost', href: '#/' }, icon('i-back'), t('your_boards')),
      h('h1', { class: 'vh', text: t('account') }), f1, f2,
      h('div', { class: 'card stack' }, h('h2', { text: t('recovery_code') }), h('p', { class: 'muted', text: t('new_recovery_help') }), recBtn),
      h('div', { class: 'card stack' }, outBtn, h('p', { class: 'muted small', text: t('delete_account_help') }), delBtn)), true);
  }

  // ---------- the board ----------

  function tabsFor(kind) { return kind === 'shop' ? ['token', 'slides', 'tvs', 'settings'] : ['board', 'draw', 'tvs', 'settings']; }
  var TAB_ICON = { board: 'i-board', draw: 'i-draw', token: 'i-token', slides: 'i-slides', tvs: 'i-tv', settings: 'i-settings' };

  function closeBoard() {
    if (!B) return;
    B.closed = true;
    clearTimeout(B.retry);
    clearInterval(B.pinger);
    if (B.ws) { try { B.ws.onclose = null; B.ws.close(1000); } catch (e) { /* ignore */ } }
    window.removeEventListener('resize', B.onResize);
    document.removeEventListener('visibilitychange', B.onVis);
    B = null;
  }

  function viewBoard(id, tab) {
    if (B && B.id === id && B.info) { switchTab(tab); return; }
    closeBoard();
    B = { id: id, tab: tab, st: null, ws: null, live: false, backoff: 1000, demo: id.charAt(0) === 'd', sections: {} };
    mount(t('loading'), h('div', { class: 'stack' }, h('h1', { class: 'vh', text: t('loading') }), h('div', { class: 'skeleton' }), h('div', { class: 'skeleton' }), h('div', { class: 'spin' })));
    var mine = B;
    api('GET', '/api/boards/' + encodeURIComponent(id)).then(function (r) {
      if (mine !== B) return;
      if (!r.ok) {
        var msg = errText(r.data);
        if (r.data.error === 'signin') { sessionStorage.setItem('tk_return', location.hash); go('#/signin'); return; }
        mount(t('err_generic'), h('div', { class: 'stack-lg' }, h('h1', { text: msg }),
          B.demo ? h('a', { class: 'btn', href: '#/demo', text: t('try_demo') }) : h('a', { class: 'btn', href: '#/', text: t('your_boards') })), true);
        return;
      }
      B.info = r.data.board;
      B.role = r.data.role;
      B.me = r.data.me;
      B.onResize = function () { if (B && B.draw) B.draw.resize(); };
      B.onVis = function () { if (B && document.visibilityState === 'visible' && (!B.ws || B.ws.readyState > 1)) connect(); };
      window.addEventListener('resize', B.onResize);
      document.addEventListener('visibilitychange', B.onVis);
      renderBoardShell();
      connect();
    });
  }

  function connect() {
    if (!B || B.closed) return;
    clearTimeout(B.retry);
    var mine = B;
    var ws;
    try { ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/boards/' + encodeURIComponent(B.id) + '/live'); }
    catch (e) { scheduleReconnect(); return; }
    B.ws = ws;
    var lastPong = Date.now();
    // A silent connection (Wi-Fi gone without a close) is dropped here instead of waiting for the browser.
    function drop() {
      if (mine !== B || B.ws !== ws) return;
      clearInterval(B.pinger);
      try { ws.onclose = null; ws.onmessage = null; ws.close(); } catch (e) { /* ignore */ }
      B.ws = null;
      setLive(false);
      scheduleReconnect();
    }
    ws.onopen = function () {
      if (mine !== B) return;
      B.backoff = 1000;
      clearInterval(B.pinger);
      B.pinger = setInterval(function () {
        if (Date.now() - lastPong > 50000) { drop(); return; }
        if (ws.readyState !== 1) return;
        try { ws.send('ping'); } catch (e) { drop(); }
      }, 20000);
    };
    ws.onmessage = function (e) {
      if (mine !== B) return;
      lastPong = Date.now();
      if (e.data === 'pong') return;
      var m;
      try { m = JSON.parse(e.data); } catch (err) { return; }
      onLive(m);
    };
    ws.onclose = function (e) {
      if (mine !== B) return;
      setLive(false);
      clearInterval(B.pinger);
      if (e.code === 4003 || e.code === 4004) {
        toast(e.code === 4004 ? t('e_no_board') : t('e_no_board'), true);
        app.loaded = false;
        go(B.demo ? '#/demo' : '#/');
        return;
      }
      scheduleReconnect();
    };
  }
  function scheduleReconnect() {
    if (!B || B.closed) return;
    clearTimeout(B.retry);
    var wait = Math.min(B.backoff, 30000);
    B.backoff = Math.min(B.backoff * 2, 30000);
    B.retry = setTimeout(connect, wait + Math.random() * 400);
  }
  window.addEventListener('online', function () { if (B && (!B.ws || B.ws.readyState > 1)) { B.backoff = 1000; connect(); } });

  function setLive(on) {
    if (!B) return;
    B.live = on;
    var el = document.getElementById('live');
    if (el) { clear(el); el.appendChild(h('span', { class: 'dot' + (on ? ' on' : '') })); el.appendChild(document.createTextNode(on ? t('live') : B.st ? t('reconnecting') : t('connecting'))); }
  }

  function onLive(m) {
    var st = B.st;
    if (m.t === 'state') {
      B.st = m;
      B.skew = m.now - Date.now();
      setLive(true);
      if (m.board) syncInfo(m.board);
      renderAll();
      return;
    }
    if (!st) return;
    if (m.t === 'patch') {
      if (m.v && st.v && m.v > st.v + 1) { try { B.ws.send(JSON.stringify({ t: 'sync' })); } catch (e) { /* ignore */ } }
      applyPatch(m);
      return;
    }
    if (m.t === 'screens') { st.screens = m.screens; renderSection('screens'); return; }
    if (m.t === 'stroke') { if (m.v) st.v = m.v; addStroke(m.s); return; }
    if (m.t === 'unstroke') { if (m.v) st.v = m.v; st.strokes = st.strokes.filter(function (s) { return s.id !== m.id; }); if (B.draw) B.draw.redraw(); return; }
    if (m.t === 'ink') { if (B.draw) B.draw.ink(m); return; }
    if (m.t === 'error') { if (m.code === 'drawing_full') toast(t('draw_full'), true); return; }
  }

  function applyPatch(m) {
    var st = B.st;
    if (m.v) st.v = m.v;
    var touched = [];
    ['notes', 'reminders', 'photos', 'slides', 'slideSec', 'token', 'msg', 'strokes', 'board', 'screens'].forEach(function (k) {
      if (m[k] !== undefined) { st[k] = m[k]; touched.push(k); }
    });
    if (m.board) syncInfo(m.board);
    touched.forEach(function (k) {
      if (k === 'strokes') { if (B.draw) B.draw.redraw(); }
      else if (k === 'board') renderSection('header');
      else renderSection(k);
    });
  }

  function syncInfo(b) {
    var kindChanged = B.info && B.info.kind !== b.kind;
    B.info.name = b.name; B.info.kind = b.kind; B.info.lang = b.lang; B.info.tz = b.tz;
    if (!B.demo || !b.upi || !b.upi.sample) { B.info.upiId = b.upi && !b.upi.sample ? b.upi.id : ''; B.info.upiName = b.upi && !b.upi.sample ? b.upi.name : ''; }
    if (kindChanged) { renderBoardShell(); renderAll(); }
  }

  // Run a change and show the result as soon as the server answers, even if the socket is down.
  function act(path, body, btn, okMsg) {
    if (btn) setBusy(btn, true);
    return api('POST', '/api/boards/' + encodeURIComponent(B.id) + path, body).then(function (r) {
      if (btn) setBusy(btn, false);
      if (!r.ok) { toast(errText(r.data), true); return null; }
      if (B && B.st && r.data && r.data.t === 'patch') {
        if (!B.st.v || !r.data.v || r.data.v > B.st.v) applyPatch(r.data);
      }
      if (B && B.st && r.data && Array.isArray(r.data.screens)) { B.st.screens = r.data.screens; renderSection('screens'); }
      if (okMsg) toast(okMsg);
      return r.data;
    });
  }

  function renderBoardShell() {
    var tabs = tabsFor(B.info.kind);
    if (tabs.indexOf(B.tab) < 0) B.tab = tabs[0];
    var nav = h('nav', { class: 'tabs', 'aria-label': B.info.name });
    tabs.forEach(function (k) {
      nav.appendChild(h('a', { href: '#/b/' + B.id + '/' + k, 'aria-current': k === B.tab ? 'page' : null, 'data-tab': k }, icon(TAB_ICON[k]), h('span', { text: t('tab_' + k) })));
    });
    var head = h('div', { class: 'board-head', id: 'board-head' });
    var demoBanner = B.demo ? demoBar() : null;
    var preview = previewPanel();
    var content = h('div', { id: 'tab', class: 'stack-lg' });
    var layout = h('div', { class: 'layout' }, h('div', { class: 'side' }, preview), h('div', { class: 'stack-lg' }, nav, content));
    mount(B.info.name, h('div', { class: 'stack-lg' }, demoBanner, head, layout));
    B.sections = {};
    renderSection('header');
    renderTab();
  }

  function demoBar() {
    var again = h('button', { class: 'btn btn-small btn-2', type: 'button', text: t('demo_again') });
    again.addEventListener('click', function () {
      setBusy(again, true);
      api('POST', '/api/demo/reset', {}).then(function (r) {
        setBusy(again, false);
        if (!r.ok) { toast(errText(r.data), true); return; }
        toast(t('demo_reset_done'));
      });
    });
    var own = h('a', { class: 'btn btn-small', href: app.me ? '#/new' : '#/signup', text: t('demo_own') });
    var kindSel = seg('demokind', [['home', t('kind_home')], ['shop', t('kind_shop')]], B.info.kind);
    kindSel.setAttribute('aria-labelledby', 'demo-for');
    kindSel.addEventListener('change', function () {
      var k = kindSel.getValue();
      api('POST', '/api/boards/' + B.id, { kind: k }).then(function (r) {
        if (!r.ok) { toast(errText(r.data), true); kindSel.querySelector('input[value="' + B.info.kind + '"]').checked = true; }
      });
    });
    return h('div', { class: 'banner demo-bar', role: 'note' }, h('p', { class: 'demo-text', text: t('demo_banner') }),
      h('div', { class: 'field demo-kind' }, h('p', { class: 'label', id: 'demo-for', text: t('demo_for') }), kindSel),
      h('div', { class: 'btn-row demo-btns' }, again, own));
  }

  function previewPanel() {
    var modes = MODES_BY_KIND[B.info.kind] || ALL_MODES;
    var key = 'tk_prev_' + B.id;
    var wide = window.matchMedia && window.matchMedia('(min-width: 980px)').matches;
    var open = sessionStorage.getItem(key) ? sessionStorage.getItem(key) === '1' : (B.demo || wide);
    var frameBox = h('div', { class: 'preview-frame' });
    var modeSel = select(modes.map(function (m) { return [m, t('mode_' + m)]; }), B.previewMode && modes.indexOf(B.previewMode) >= 0 ? B.previewMode : modes[0], { id: 'pv-mode' });
    var toggle = h('button', { class: 'btn btn-2 btn-small', type: 'button', 'aria-expanded': open ? 'true' : 'false' });
    var body = h('div', { class: 'preview' }, frameBox, h('div', { class: 'preview-tools' }, h('label', { for: 'pv-mode', text: t('preview_as') }), modeSel));
    function load() {
      clear(frameBox);
      B.previewMode = modeSel.value;
      frameBox.appendChild(h('iframe', { title: t('preview_label'), src: '/tv?preview=' + encodeURIComponent(B.id) + '&mode=' + modeSel.value + '&lang=' + I.lang, loading: 'lazy' }));
    }
    function setOpen(v) {
      open = v;
      sessionStorage.setItem(key, v ? '1' : '0');
      toggle.textContent = v ? t('preview_hide') : t('preview_show');
      toggle.setAttribute('aria-expanded', v ? 'true' : 'false');
      body.hidden = !v;
      if (v && !frameBox.firstChild) load();
      if (!v) clear(frameBox);
    }
    toggle.addEventListener('click', function () { setOpen(!open); });
    modeSel.addEventListener('change', load);
    var wrap = h('div', { class: 'stack' }, toggle, body);
    setOpen(open);
    B.preview = { setMode: function (m) { if (modes.indexOf(m) >= 0 && modeSel.value !== m) { modeSel.value = m; if (open) load(); } } };
    return wrap;
  }

  function switchTab(tab) {
    var tabs = tabsFor(B.info.kind);
    B.tab = tabs.indexOf(tab) >= 0 ? tab : tabs[0];
    var links = document.querySelectorAll('.tabs a');
    for (var i = 0; i < links.length; i++) {
      if (links[i].getAttribute('data-tab') === B.tab) links[i].setAttribute('aria-current', 'page'); else links[i].removeAttribute('aria-current');
    }
    B.sections = {};
    renderTab();
    renderSection('header');
    var c = document.getElementById('tab');
    if (c) { var h2 = c.querySelector('h2'); if (h2) { h2.setAttribute('tabindex', '-1'); h2.focus({ preventScroll: true }); } }
  }

  function renderAll() {
    renderSection('header');
    if (!document.getElementById('tab')) return;
    if (!B.rendered) { B.rendered = true; renderTab(); return; }
    Object.keys(B.sections).forEach(function (k) { renderSection(k); });
  }

  // Each section draws into its own box, so a change from another phone never clears a half-typed form.
  function section(key, box, fn, keep) { B.sections[key] = { box: box, fn: fn, keep: keep }; fn(box); return box; }
  function renderSection(key) {
    if (key === 'header') { renderHeader(); renderSection('upi'); return; }
    var s = B.sections[key];
    if (s && s.box && document.body.contains(s.box)) { if (!s.keep) clear(s.box); s.fn(s.box); }
    if (key === 'photos' && B.sections.slides) renderSection('slides');
  }

  function renderHeader() {
    var head = document.getElementById('board-head');
    if (!head) return;
    clear(head);
    document.title = B.info.name + ' · Takhti';
    var live = h('p', { class: 'live', id: 'live', role: 'status' });
    var role = B.demo ? t('demo_tag') : (B.role === 'owner' ? t('role_owner') : B.role ? t('role_member') : '');
    head.appendChild(h('div', { class: 'grow' }, h('h1', { dir: 'auto', text: B.info.name }), h('p', { class: 'muted small', text: (B.info.kind === 'shop' ? t('shop_board') : t('home_board')) + (role ? ' · ' + role : '') })));
    head.appendChild(live);
    setLive(B.live);
  }

  function renderTab() {
    var box = document.getElementById('tab');
    if (!box) return;
    clear(box);
    B.draw = null;
    if (!B.st) { box.appendChild(h('div', { class: 'spin', role: 'status', 'aria-label': t('loading') })); B.rendered = false; return; }
    B.rendered = true;
    var layout = document.querySelector('.layout');
    if (layout) layout.className = 'layout' + (B.tab === 'draw' ? ' drawing' : '');
    if (B.tab === 'board') tabBoard(box);
    else if (B.tab === 'draw') tabDraw(box);
    else if (B.tab === 'token') tabToken(box);
    else if (B.tab === 'slides') tabSlides(box);
    else if (B.tab === 'tvs') tabTvs(box);
    else tabSettings(box);
    if (B.preview) {
      if (B.tab === 'token') B.preview.setMode('token');
      if (B.tab === 'slides') B.preview.setMode('slides');
      if (B.tab === 'draw' || B.tab === 'board') B.preview.setMode('board');
    }
  }

  // ----- message card (home and shop) -----
  function messageCard() {
    var text = h('textarea', { maxlength: 140, rows: 2, placeholder: t('msg_ph') });
    var mins = select(MSG_TIMES.map(function (m) { return [String(m[0]), t(m[1])]; }), '15');
    var btn = h('button', { class: 'btn btn-block', type: 'submit' }, icon('i-tv'), t('msg_show'));
    var f = field(t('msg_label'), text);
    var form = h('form', { class: 'stack', novalidate: true }, f, counter(text, 140), field(t('msg_for'), mins), btn);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      showFieldErr(f, '');
      if (!text.value.trim()) { showFieldErr(f, t('v_required')); text.focus(); return; }
      act('/message', { text: text.value, minutes: Number(mins.value) }, btn, t('msg_shown')).then(function (d) { if (d) { text.value = ''; text.dispatchEvent(new Event('input')); } });
    });
    var now = section('msg', h('div'), function (b) {
      var m = B.st.msg;
      if (!m) return;
      var rm = h('button', { class: 'btn btn-danger-2 btn-small', type: 'button', text: t('msg_remove') });
      rm.addEventListener('click', function () { act('/message/clear', {}, rm, t('msg_gone')); });
      var what = m.kind === 'ai' ? (m.title || m.q) : m.text;
      b.appendChild(h('div', { class: 'answer stack' }, h('p', { class: 'badge', text: t('msg_now') }), h('p', { class: 'item-title', dir: 'auto', text: what }),
        h('p', { class: 'item-meta', text: (m.until ? t('msg_until', { time: timeOf(m.until) }) : t('until_removed')) }), rm));
    });
    return h('section', { class: 'card stack', 'aria-labelledby': 'msg-h' }, h('h2', { id: 'msg-h', text: t('msg_title') }), now, form);
  }

  function askCard() {
    var q = h('input', { type: 'text', maxlength: 300, placeholder: t('ask_ph'), enterkeyhint: 'send' });
    var show = switchRow(t('ask_show'), true);
    var btn = h('button', { class: 'btn btn-block', type: 'submit', text: t('ask_btn') });
    var out = h('div', { 'aria-live': 'polite' });
    var left = h('p', { class: 'muted small' });
    var f = field(t('ask_label'), q);
    var form = h('form', { class: 'stack', novalidate: true }, f, show, btn, out, left, h('p', { class: 'kbd-note', text: t('ask_note') }));
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      showFieldErr(f, '');
      if (Array.from(q.value.trim()).length < 3) { showFieldErr(f, t('v_short', { min: 3 })); q.focus(); return; }
      setBusy(btn, true, t('asking'));
      clear(out);
      api('POST', '/api/boards/' + B.id + '/ask', { q: q.value, show: show.input.checked }).then(function (r) {
        setBusy(btn, false);
        if (!r.ok) { out.appendChild(h('p', { class: 'form-err', role: 'alert', text: errText(r.data) })); if (r.data.left === 0) left.textContent = t('ask_left', { n: 0 }); return; }
        left.textContent = t('ask_left', { n: r.data.left });
        var a = r.data.answer;
        if (!a.ok) { out.appendChild(h('p', { class: 'answer', text: t('ask_unsure') })); return; }
        var list = h('ol');
        a.lines.forEach(function (l) { list.appendChild(h('li', { dir: 'auto', text: l })); });
        out.appendChild(h('div', { class: 'answer' }, h('p', { class: 'item-title', dir: 'auto', text: a.title }), list, a.shown ? h('p', { class: 'item-meta', text: t('ask_on_tv') }) : null));
      });
    });
    return h('section', { class: 'card stack', 'aria-labelledby': 'ask-h' }, h('h2', { id: 'ask-h', text: t('ask_title') }), form);
  }

  // ----- home: board tab -----
  function tabBoard(box) {
    box.appendChild(messageCard());
    box.appendChild(remindersCard());
    box.appendChild(notesCard());
    box.appendChild(photosCard());
    box.appendChild(askCard());
  }

  function remindersCard() {
    var list = section('reminders', h('ul', { class: 'list' }), function (ul) {
      var rs = B.st.reminders;
      if (!rs.length) { ul.appendChild(h('li', { class: 'empty', text: t('rem_empty') })); return; }
      var today = todayYmd();
      rs.forEach(function (r) {
        var done = r.done === today;
        // Marking a reminder done is a quiet action; once done, the badge says so and the button undoes it.
        var doneBtn = done
          ? h('button', { class: 'btn btn-ghost btn-small', type: 'button', 'aria-label': t('rem_undone') + ': ' + r.text }, icon('i-undo'), t('rem_undone'))
          : h('button', { class: 'btn btn-2 btn-small', type: 'button', 'aria-label': t('rem_done') + ': ' + r.text }, icon('i-check'), t('rem_done'));
        doneBtn.addEventListener('click', function () { act('/reminders/' + r.id, { done: done ? null : today }, doneBtn); });
        var edit = h('button', { class: 'icon-btn', type: 'button', 'aria-label': t('edit') + ': ' + r.text }, icon('i-edit'));
        edit.addEventListener('click', function () { reminderForm(r); });
        var del = h('button', { class: 'icon-btn', type: 'button', 'aria-label': t('delete') + ': ' + r.text }, icon('i-trash'));
        del.addEventListener('click', function () {
          confirmBox(t('delete') + '?', r.text, t('delete'), true).then(function (ok) { if (ok) act('/reminders/' + r.id + '/delete', {}, null, t('removed')); });
        });
        ul.appendChild(h('li', { class: 'item rem-row' + (done ? ' is-done' : '') },
          h('span', { class: 'chip-time', text: hhmmLabel(r.time) }),
          h('div', { class: 'item-body' }, h('p', { class: 'item-title', dir: 'auto', text: r.text }),
            h('p', { class: 'item-meta' }, r.date ? t('rem_on', { date: dateLabel(r.date) }) : t('rem_daily'), done ? ' · ' : '', done ? h('span', { class: 'badge ok', text: t('rem_done_badge') }) : null)),
          h('div', { class: 'row-actions' }, doneBtn, h('span', { class: 'grow' }), edit, del)));
      });
    });
    var addBtn = h('button', { class: 'btn btn-2 btn-small', type: 'button' }, icon('i-plus'), t('rem_add'));
    addBtn.addEventListener('click', function () { reminderForm(null); });
    return h('section', { class: 'card stack', 'aria-labelledby': 'rem-h' }, h('div', { class: 'card-head' }, h('h2', { id: 'rem-h', text: t('rem_title') }), addBtn), list);
  }

  function reminderForm(r) {
    var text = h('input', { type: 'text', maxlength: 80, value: r ? r.text : '', placeholder: t('rem_ph') });
    var time = h('input', { type: 'time', value: r ? r.time : '21:00', required: true });
    var rep = seg('rep' + uid(), [['daily', t('rem_daily')], ['once', t('rem_once')]], r && r.date ? 'once' : 'daily');
    var date = h('input', { type: 'date', value: r && r.date ? r.date : todayYmd() });
    var dateField = field(t('rem_date'), date);
    var tf = field(t('rem_text'), text);
    var timeF = field(t('rem_time'), time);
    function upd() { dateField.hidden = rep.getValue() !== 'once'; }
    rep.addEventListener('change', upd);
    var extra = h('div', { class: 'stack' }, tf, timeF, h('div', { class: 'field' }, h('p', { class: 'label', text: t('rem_repeat') }), rep), dateField);
    upd();
    formModal(r ? t('edit') : t('rem_add'), extra, function () {
      showFieldErr(tf, ''); showFieldErr(timeF, '');
      if (!text.value.trim()) { showFieldErr(tf, t('v_required')); text.focus(); return null; }
      if (!/^\d{2}:\d{2}$/.test(time.value)) { showFieldErr(timeF, t('v_time')); time.focus(); return null; }
      var body = { text: text.value, time: time.value, date: rep.getValue() === 'once' ? date.value : null };
      return act(r ? '/reminders/' + r.id : '/reminders', body, null, r ? t('saved') : t('added'));
    });
  }

  // A modal with a custom form; save() returns a promise or null to keep it open.
  function formModal(title, content, save) {
    var root = document.getElementById('modal-root');
    var prev = document.activeElement;
    var titleId = 'm' + uid();
    var ok = h('button', { class: 'btn', type: 'submit', text: t('save') });
    var cancel = h('button', { class: 'btn btn-2', type: 'button', text: t('cancel') });
    var form = h('form', { class: 'modal stack', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': titleId, novalidate: true },
      h('h2', { id: titleId, text: title }), content, h('div', { class: 'btn-row' }, cancel, ok));
    var back = h('div', { class: 'modal-back' }, form);
    function close() { document.removeEventListener('keydown', onKey, true); if (back.parentNode) root.removeChild(back); if (prev && prev.focus) prev.focus(); }
    function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); close(); } }
    cancel.addEventListener('click', close);
    back.addEventListener('click', function (e) { if (e.target === back) close(); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var p = save();
      if (!p) return;
      setBusy(ok, true, t('saving'));
      p.then(function (d) { setBusy(ok, false); if (d) close(); });
    });
    document.addEventListener('keydown', onKey, true);
    root.appendChild(back);
    var first = form.querySelector('input, textarea, select');
    if (first) first.focus();
    return { close: close };
  }

  function notesCard() {
    var list = section('notes', h('ul', { class: 'list' }), function (ul) {
      var ns = B.st.notes;
      if (!ns.length) { ul.appendChild(h('li', { class: 'empty', text: t('notes_empty') })); return; }
      ns.forEach(function (n) {
        var short = Array.from(n.text).slice(0, 40).join('');
        var edit = h('button', { class: 'icon-btn', type: 'button', 'aria-label': t('edit') + ': ' + short }, icon('i-edit'));
        edit.addEventListener('click', function () { noteForm(n); });
        var del = h('button', { class: 'icon-btn', type: 'button', 'aria-label': t('delete') + ': ' + short }, icon('i-trash'));
        del.addEventListener('click', function () {
          confirmBox(t('delete') + '?', n.text, t('delete'), true).then(function (ok) { if (ok) act('/notes/' + n.id + '/delete', {}, null, t('removed')); });
        });
        ul.appendChild(h('li', { class: 'item' }, h('span', { class: 'note-dot c-' + n.color, 'aria-hidden': 'true' }),
          h('div', { class: 'item-body' }, h('p', { class: 'item-title', dir: 'auto', text: n.text }),
            h('div', { class: 'row-actions' }, h('p', { class: 'item-meta grow', dir: 'auto', text: n.by ? t('by', { name: n.by }) : '' }), edit, del))));
      });
    });
    var addBtn = h('button', { class: 'btn btn-2 btn-small', type: 'button' }, icon('i-plus'), t('note_add'));
    addBtn.addEventListener('click', function () { noteForm(null); });
    return h('section', { class: 'card stack', 'aria-labelledby': 'notes-h' }, h('div', { class: 'card-head' }, h('h2', { id: 'notes-h', text: t('notes_title') }), addBtn), list);
  }

  function noteForm(n) {
    var text = h('textarea', { maxlength: 200, rows: 3, placeholder: t('note_ph') });
    text.value = n ? n.text : '';
    var color = swatches('nc' + uid(), NOTE_COLORS, n ? n.color : 'yellow', function (c) { return 'c-' + c; }, function (c) { return 'color_' + c; });
    var f = field(t('note_text'), text);
    var content = h('div', { class: 'stack' }, f, counter(text, 200), h('div', { class: 'field' }, h('p', { class: 'label', text: t('note_color') }), color));
    formModal(n ? t('edit') : t('note_add'), content, function () {
      showFieldErr(f, '');
      if (!text.value.trim()) { showFieldErr(f, t('v_required')); text.focus(); return null; }
      return act(n ? '/notes/' + n.id : '/notes', { text: text.value, color: color.getValue() }, null, n ? t('saved') : t('added'));
    });
  }

  // ----- photos -----
  function photosCard() {
    var grid = h('div', { class: 'photo-grid' });
    var more = h('button', { class: 'btn btn-2 btn-block', type: 'button', text: t('show_more'), hidden: true });
    var count = h('p', { class: 'muted small' });
    var shown = 12;
    section('photos', grid, function () {
      clear(grid);
      var ps = B.st.photos;
      count.textContent = t('photo_count', { n: ps.length, max: 60 });
      if (!ps.length) { grid.appendChild(h('p', { class: 'empty', text: t('photos_empty') })); more.hidden = true; return; }
      ps.slice(0, shown).forEach(function (p) {
        var b = h('button', { type: 'button', 'aria-label': (p.cap || t('photos_title')) + ', ' + t('edit') },
          h('img', { src: p.url, alt: '', loading: 'lazy', decoding: 'async' }), p.cap ? h('span', { class: 'cap', dir: 'auto', text: p.cap }) : null);
        b.addEventListener('click', function () { photoMenu(p); });
        grid.appendChild(b);
      });
      more.hidden = ps.length <= shown;
    }, true);
    more.addEventListener('click', function () { shown += 12; renderSection('photos'); });
    var file = h('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/*', class: 'vh', id: 'photo-file' });
    var addBtn = h('label', { class: 'btn btn-2 btn-small', for: 'photo-file' }, icon('i-photo'), t('photo_add'));
    file.addEventListener('change', function () {
      var f = file.files && file.files[0];
      file.value = '';
      if (f) uploadFlow(f);
    });
    return h('section', { class: 'card stack', 'aria-labelledby': 'ph-h' }, h('div', { class: 'card-head' }, h('h2', { id: 'ph-h', text: t('photos_title') }), addBtn, file), count, grid, more);
  }

  function shrink(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var max = 1600;
        var w = img.naturalWidth, hh = img.naturalHeight;
        var s = Math.min(1, max / Math.max(w, hh));
        var cw = Math.max(1, Math.round(w * s)), ch = Math.max(1, Math.round(hh * s));
        var c = document.createElement('canvas');
        c.width = cw; c.height = ch;
        var ctx = c.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, cw, ch);
        ctx.drawImage(img, 0, 0, cw, ch);
        URL.revokeObjectURL(url);
        var q = 0.82;
        (function tryQ() {
          c.toBlob(function (blob) {
            if (!blob) { reject(new Error('encode')); return; }
            if (blob.size > 1400000 && q > 0.45) { q -= 0.12; tryQ(); return; }
            resolve(blob);
          }, 'image/jpeg', q);
        })();
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('decode')); };
      img.src = url;
    });
  }

  function uploadFlow(file) {
    var cap = h('input', { type: 'text', maxlength: 80 });
    var prevUrl = URL.createObjectURL(file);
    var pic = h('img', { src: prevUrl, alt: '' });
    pic.style.maxHeight = '220px'; pic.style.margin = '0 auto'; pic.style.borderRadius = '10px';
    var content = h('div', { class: 'stack' }, pic, field(t('photo_caption') + ' (' + t('optional') + ')', cap));
    formModal(t('photo_add'), content, function () {
      return shrink(file).then(function (blob) {
        return api('POST', '/api/boards/' + B.id + '/photos', undefined, { raw: blob, type: 'image/jpeg', caption: cap.value }).then(function (r) {
          URL.revokeObjectURL(prevUrl);
          if (!r.ok) { toast(errText(r.data), true); return null; }
          if (r.data && r.data.t === 'patch') applyPatch(r.data);
          toast(t('added'));
          return true;
        });
      }, function () { toast(t('photo_read_fail'), true); return null; });
    });
  }

  function photoMenu(p) {
    var sample = p.url.indexOf('/img/') === 0;
    var cap = h('input', { type: 'text', maxlength: 80, value: p.cap || '' });
    var pic = h('img', { src: p.url, alt: '' });
    pic.style.maxHeight = '240px'; pic.style.margin = '0 auto'; pic.style.borderRadius = '10px';
    var del = h('button', { class: 'btn btn-danger-2 btn-block', type: 'button' }, icon('i-trash'), t('delete'));
    var content = h('div', { class: 'stack' }, pic, sample ? h('p', { class: 'muted small', text: t('photo_sample') }) : null, field(t('photo_caption'), cap), del);
    var fm = formModal(t('edit'), content, function () { return act('/photos/' + p.id, { cap: cap.value }, null, t('saved')); });
    del.addEventListener('click', function () {
      confirmBox(t('delete') + '?', t('photo_delete_q'), t('delete'), true).then(function (ok) {
        if (!ok) return;
        act('/photos/' + p.id + '/delete', {}, null, t('removed')).then(function (d) { if (d) fm.close(); });
      });
    });
  }

  // ----- draw -----
  function tabDraw(box) {
    var canvas = h('canvas', { 'aria-label': t('draw_canvas'), role: 'img' });
    var wrap = h('div', { class: 'draw-wrap' }, canvas);
    var color = INKS[1][0], width = 8;
    var colors = h('div', { class: 'swatches', role: 'radiogroup', 'aria-label': t('draw_color') });
    INKS.forEach(function (ink, i) {
      var input = h('input', { type: 'radio', name: 'ink', value: ink[0], checked: i === 1, 'aria-label': t(ink[1]) });
      input.addEventListener('change', function () { color = ink[0]; });
      colors.appendChild(h('label', { title: t(ink[1]) }, input, h('span', { class: ink[2] })));
    });
    var sizes = seg('inkw', WIDTHS.map(function (w) { return [String(w[0]), t(w[1])]; }), '8');
    sizes.className = 'seg seg-tight';
    sizes.addEventListener('change', function () { width = Number(sizes.getValue()); });
    var undo = h('button', { class: 'btn btn-2', type: 'button' }, icon('i-undo'), t('undo'));
    undo.addEventListener('click', function () { act('/drawing/undo', {}, undo); });
    var clr = h('button', { class: 'btn btn-danger-2', type: 'button' }, icon('i-trash'), t('clear_all'));
    clr.addEventListener('click', function () { confirmBox(t('clear_all'), t('clear_q'), t('clear_all'), true).then(function (ok) { if (ok) act('/drawing/clear', {}, clr); }); });
    box.appendChild(h('section', { class: 'card stack', 'aria-labelledby': 'draw-h' },
      h('h2', { id: 'draw-h', text: t('draw_title') }), h('p', { class: 'muted', text: t('draw_help') }), wrap,
      h('div', { class: 'field' }, h('p', { class: 'label', text: t('draw_color') }), colors),
      h('div', { class: 'field' }, h('p', { class: 'label', text: t('draw_size') }), sizes),
      h('div', { class: 'btn-row' }, undo, clr), h('p', { class: 'kbd-note', text: t('draw_tv_note') })));

    var ctx = canvas.getContext('2d');
    var scale = 1;
    var others = {}; // live strokes from other phones
    var cur = null, sentUpTo = 0, lastSend = 0, timer = null;
    function resize() {
      var r = canvas.getBoundingClientRect();
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(r.width * dpr));
      canvas.height = Math.max(1, Math.round(r.height * dpr));
      scale = canvas.width / 1600;
      redraw();
    }
    function line(s, from) {
      var p = s.p;
      ctx.strokeStyle = s.c; ctx.fillStyle = s.c;
      ctx.lineWidth = s.w * scale; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      if (p.length === 2) { ctx.beginPath(); ctx.arc(p[0] * scale, p[1] * scale, s.w * scale / 2, 0, Math.PI * 2); ctx.fill(); return; }
      ctx.beginPath();
      var i = Math.max(0, (from || 0) - 2);
      ctx.moveTo(p[i] * scale, p[i + 1] * scale);
      for (i += 2; i < p.length; i += 2) ctx.lineTo(p[i] * scale, p[i + 1] * scale);
      ctx.stroke();
    }
    function redraw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      (B.st.strokes || []).forEach(function (s) { line(s); });
      Object.keys(others).forEach(function (k) { line(others[k]); });
      if (cur) line(cur);
    }
    function pt(e) {
      var r = canvas.getBoundingClientRect();
      var x = Math.round((e.clientX - r.left) / r.width * 1600), y = Math.round((e.clientY - r.top) / r.height * 900);
      return [Math.max(0, Math.min(1600, x)), Math.max(0, Math.min(900, y))];
    }
    function sendInk(force) {
      if (!cur || !B.ws || B.ws.readyState !== 1) return;
      var now = Date.now();
      if (!force && now - lastSend < 60) { if (!timer) timer = setTimeout(function () { timer = null; sendInk(true); }, 60); return; }
      if (cur.p.length <= sentUpTo) return;
      var from = Math.max(0, sentUpTo - 2);
      try { B.ws.send(JSON.stringify({ t: 'ink', id: cur.id, c: cur.c, w: cur.w, p: cur.p.slice(from) })); } catch (e) { /* ignore */ }
      sentUpTo = cur.p.length;
      lastSend = now;
    }
    function finish() {
      if (!cur) return;
      var s = cur;
      cur = null;
      clearTimeout(timer); timer = null;
      B.st.strokes.push(s);
      if (B.ws && B.ws.readyState === 1) { try { B.ws.send(JSON.stringify({ t: 'stroke', id: s.id, c: s.c, w: s.w, p: s.p })); } catch (e) { /* ignore */ } }
      else toast(t('err_network'), true);
    }
    canvas.addEventListener('pointerdown', function (e) {
      if (e.button !== undefined && e.button > 0) return;
      e.preventDefault();
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      var p = pt(e);
      cur = { id: 'k' + uid().slice(0, 14), c: color, w: width, p: [p[0], p[1]] };
      sentUpTo = 0;
      line(cur);
      sendInk(true);
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!cur) return;
      e.preventDefault();
      var p = pt(e), q = cur.p;
      var dx = p[0] - q[q.length - 2], dy = p[1] - q[q.length - 1];
      if (dx * dx + dy * dy < 9) return;
      q.push(p[0], p[1]);
      line(cur, q.length - 2);
      sendInk(false);
      if (q.length >= 2800) { // keep each stroke under the server's point limit
        var last = [q[q.length - 2], q[q.length - 1]];
        sendInk(true); finish();
        cur = { id: 'k' + uid().slice(0, 14), c: color, w: width, p: last };
        sentUpTo = 0;
      }
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) { canvas.addEventListener(ev, function () { if (cur) { sendInk(true); finish(); } }); });
    B.draw = {
      resize: resize, redraw: redraw,
      ink: function (m) {
        var s = others[m.id];
        if (!s) s = others[m.id] = { id: m.id, c: m.c, w: m.w, p: [] };
        var start = s.p.length;
        s.p = s.p.concat(m.p);
        line(s, start);
        setTimeout(function () { if (others[m.id] === s) { delete others[m.id]; } }, 15000);
      },
      add: function (s) { delete others[s.id]; line(s); }
    };
    setTimeout(resize, 0);
  }

  function addStroke(s) {
    var st = B.st;
    if (st.strokes.some(function (x) { return x.id === s.id; })) return;
    st.strokes.push(s);
    if (B.draw) B.draw.add(s);
  }

  // ----- shop: token -----
  function tabToken(box) {
    var now = section('token', h('div', { class: 'token-now', 'aria-live': 'polite' }), function (b) {
      var tk = B.st.token;
      b.appendChild(h('p', { class: 'lbl', text: (tk.label ? tk.label + ' · ' : '') + t('now_serving') }));
      b.appendChild(h('p', { class: 'n', text: tk.n > 0 ? String(tk.n) : '0' }));
      b.appendChild(h('p', { class: 'muted small', text: tk.n > 0 && tk.at ? t('called_at', { time: timeOf(tk.at) }) + (tk.by ? ' · ' + tk.by : '') : t('not_started') }));
    });
    var next = h('button', { class: 'btn btn-big btn-block', type: 'button', text: t('next') });
    var lastPress = 0;
    next.addEventListener('click', function () {
      if (Date.now() - lastPress < 700) return; // a double tap is one call
      lastPress = Date.now();
      act('/token', { action: 'next' }, next);
    });
    var again = h('button', { class: 'btn btn-2', type: 'button' }, icon('i-bell'), t('call_again'));
    again.addEventListener('click', function () { act('/token', { action: 'again' }, again); });
    var back = h('button', { class: 'btn btn-2', type: 'button', text: t('back_one') });
    back.addEventListener('click', function () { act('/token', { action: 'back' }, back); });
    var num = h('input', { type: 'number', inputmode: 'numeric', min: 0, max: 9999, step: 1 });
    var setBtn = h('button', { class: 'btn btn-2', type: 'submit', text: t('set') });
    var nf = field(t('set_number'), num);
    var setForm = h('form', { class: 'row', novalidate: true }, h('div', { class: 'grow' }, nf), setBtn);
    setBtn.style.alignSelf = 'flex-end';
    setForm.addEventListener('submit', function (e) {
      e.preventDefault();
      showFieldErr(nf, '');
      var n = Number(num.value);
      if (num.value === '' || !Number.isInteger(n) || n < 0 || n > 9999) { showFieldErr(nf, t('v_number', { min: 0, max: 9999 })); num.focus(); return; }
      act('/token', { action: 'set', n: n }, setBtn).then(function (d) { if (d) num.value = ''; });
    });
    var reset = h('button', { class: 'btn btn-danger-2', type: 'button', text: t('start_over') });
    reset.addEventListener('click', function () { confirmBox(t('start_over'), t('start_over_q'), t('start_over'), true).then(function (ok) { if (ok) act('/token', { action: 'reset' }, reset); }); });
    var label = h('input', { type: 'text', maxlength: 30, placeholder: t('token_label_ph'), value: B.st.token.label || '' });
    var lblBtn = h('button', { class: 'btn btn-2', type: 'submit', text: t('save') });
    var lf = field(t('token_label'), label);
    var lblForm = h('form', { class: 'row', novalidate: true }, h('div', { class: 'grow' }, lf), lblBtn);
    lblBtn.style.alignSelf = 'flex-end';
    lblForm.addEventListener('submit', function (e) { e.preventDefault(); act('/token/label', { label: label.value }, lblBtn, t('saved')); });
    box.appendChild(h('section', { class: 'card stack', 'aria-labelledby': 'tk-h' }, h('h2', { id: 'tk-h', text: t('token_title') }), now, next,
      h('div', { class: 'btn-row' }, again, back), h('p', { class: 'kbd-note', text: t('token_help') })));
    box.appendChild(h('section', { class: 'card stack' }, setForm, lblForm, reset));
    box.appendChild(messageCard());
  }

  // ----- shop: slides -----
  function tabSlides(box) {
    var list = section('slides', h('ul', { class: 'list' }), function (ul) {
      var ss = B.st.slides;
      if (!ss.length) { ul.appendChild(h('li', { class: 'empty', text: t('slides_empty') })); return; }
      ss.forEach(function (s, i) {
        var up = h('button', { class: 'icon-btn', type: 'button', 'aria-label': t('move_up') + ': ' + s.title, disabled: i === 0 }, icon('i-up'));
        up.addEventListener('click', function () { act('/slides/' + s.id + '/move', { dir: -1 }, up); });
        var down = h('button', { class: 'icon-btn', type: 'button', 'aria-label': t('move_down') + ': ' + s.title, disabled: i === ss.length - 1 }, icon('i-down'));
        down.addEventListener('click', function () { act('/slides/' + s.id + '/move', { dir: 1 }, down); });
        var edit = h('button', { class: 'icon-btn', type: 'button', 'aria-label': t('edit') + ': ' + s.title }, icon('i-edit'));
        edit.addEventListener('click', function () { slideForm(s); });
        var del = h('button', { class: 'icon-btn', type: 'button', 'aria-label': t('delete') + ': ' + s.title }, icon('i-trash'));
        del.addEventListener('click', function () { confirmBox(t('delete') + '?', s.title, t('delete'), true).then(function (ok) { if (ok) act('/slides/' + s.id + '/delete', {}, null, t('removed')); }); });
        var onSw = switchRow(t('slide_show'), s.on !== false, function (v, input) {
          act('/slides/' + s.id, { on: v }).then(function (d) { if (!d) input.checked = !v; });
        });
        onSw.className = 'switch switch-inline';
        onSw.input.setAttribute('aria-label', t('slide_on') + ': ' + s.title);
        ul.appendChild(h('li', { class: 'item slide-row' + (s.on === false ? ' is-off' : '') }, h('span', { class: 'slide-chip s-' + s.color, 'aria-hidden': 'true' }),
          h('div', { class: 'item-body' },
            h('p', { class: 'item-title', dir: 'auto' }, s.title, s.price ? h('span', { class: 'price', dir: 'auto', text: s.price }) : null),
            s.body ? h('p', { class: 'item-meta', dir: 'auto', text: s.body }) : null,
            h('div', { class: 'row-actions' }, onSw, s.on === false ? h('span', { class: 'badge', text: t('slide_hidden') }) : null, h('span', { class: 'icon-group' }, up, down, edit, del)))));
      });
    });
    var addBtn = h('button', { class: 'btn btn-2 btn-small', type: 'button' }, icon('i-plus'), t('slide_add'));
    addBtn.addEventListener('click', function () { slideForm(null); });
    var secSel = select([4, 5, 8, 12, 20, 30, 60].map(function (n) { return [String(n), t('seconds', { n: n })]; }), String(B.st.slideSec || 8));
    secSel.addEventListener('change', function () { act('/slide-time', { sec: Number(secSel.value) }, null, t('saved')); });
    section('slideSec', secSel, function () { secSel.value = String(B.st.slideSec || 8); }, true);
    box.appendChild(h('section', { class: 'card stack', 'aria-labelledby': 'sl-h' }, h('div', { class: 'card-head' }, h('h2', { id: 'sl-h', text: t('slides_title') }), addBtn), list, field(t('slide_time'), secSel)));
    box.appendChild(messageCard());
    box.appendChild(upiSummary());
    box.appendChild(photosCard());
  }

  function slideForm(s) {
    var title = h('input', { type: 'text', maxlength: 60, value: s ? s.title : '', placeholder: t('slide_title_ph') });
    var price = h('input', { type: 'text', maxlength: 20, value: s ? s.price : '', placeholder: t('slide_price_ph') });
    var body = h('textarea', { maxlength: 200, rows: 3, placeholder: t('slide_body_ph') });
    body.value = s ? s.body : '';
    var color = swatches('sc' + uid(), SLIDE_COLORS, s ? s.color : 'slate', function (c) { return 's-' + c; }, function (c) { return c === 'slate' || c === 'turmeric' ? 'color_' + c : 'color_' + c; });
    var photos = [['', t('no_photo')]].concat(B.st.photos.filter(function (p) { return p.url.indexOf('/img/') !== 0; }).map(function (p) { return [p.id, p.cap || (t('photos_title') + ' ' + p.id.slice(-4))]; }));
    var photo = select(photos, s && s.photo ? s.photo : '');
    var on = switchRow(t('slide_on'), s ? s.on !== false : true);
    var tf = field(t('slide_title_f'), title);
    var content = h('div', { class: 'stack' }, tf, field(t('slide_price') + ' (' + t('optional') + ')', price),
      field(t('slide_body') + ' (' + t('optional') + ')', body), counter(body, 200),
      h('div', { class: 'field' }, h('p', { class: 'label', text: t('slide_color') }), color),
      field(t('slide_photo'), photo), on);
    formModal(s ? t('slide_edit') : t('slide_add'), content, function () {
      showFieldErr(tf, '');
      if (!title.value.trim()) { showFieldErr(tf, t('v_required')); title.focus(); return null; }
      var data = { title: title.value, price: price.value, body: body.value, color: color.getValue(), photo: photo.value || null, on: on.input.checked };
      return act(s ? '/slides/' + s.id : '/slides', data, null, s ? t('saved') : t('added'));
    });
  }

  function upiSummary() {
    return section('upi', h('section', { class: 'card stack' }), function (b) {
      b.appendChild(h('h2', { text: t('upi_title') }));
      var upi = B.st.board.upi;
      var owner = B.role === 'owner';
      var has = upi && !upi.sample;
      if (has) b.appendChild(h('p', { text: t('upi_on', { id: upi.id }) }));
      else b.appendChild(h('p', { class: 'muted', text: B.demo ? t('upi_demo') : owner ? t('upi_none_owner') : t('upi_none') }));
      if (owner) b.appendChild(h('a', { class: 'btn btn-2 btn-small', href: '#/b/' + B.id + '/settings', text: has ? t('upi_change') : t('upi_add') }));
    });
  }

  // ----- TVs -----
  function connectForm(boardId, kind, code, onDone) {
    var modes = (MODES_BY_KIND[kind] || []).concat(ALL_MODES.filter(function (m) { return (MODES_BY_KIND[kind] || []).indexOf(m) < 0; }));
    var codeIn = h('input', { type: 'text', inputmode: 'numeric', autocomplete: 'one-time-code', pattern: '[0-9]*', maxlength: 7, class: 'code-input', value: code || '', placeholder: '000000' });
    var namePh = kind === 'shop' ? t('tv_name_ph_shop') : t('tv_name_ph');
    var name = h('input', { type: 'text', maxlength: 40, placeholder: namePh });
    var mode = select(modes.map(function (m) { return [m, t('mode_' + m)]; }), modes[0]);
    var lang = select([['en', 'English'], ['hi', 'हिंदी'], ['gu', 'ગુજરાતી']], I.lang);
    var cf = field(t('tv_code'), codeIn);
    var nf = field(t('tv_name'), name);
    var box = h('p', { class: 'form-err', role: 'alert', hidden: true });
    var btn = h('button', { class: 'btn btn-block', type: 'submit' }, icon('i-tv'), t('connect_btn'));
    var copy = h('button', { class: 'btn btn-2 btn-small', type: 'button' }, icon('i-copy'), t('copy_address'));
    copy.addEventListener('click', function () { copyText('https://' + TV_ADDRESS); });
    codeIn.addEventListener('input', function () { var v = codeIn.value.replace(/\D/g, '').slice(0, 6); if (v !== codeIn.value) codeIn.value = v; });
    // With the code already known (from the TV's QR or typed earlier), the TV is open; skip the how-to.
    var known = /^\d{6}$/.test(code || '');
    var form = h('form', { class: 'stack', novalidate: true },
      known ? cf : h('ol', { class: 'steps' },
        h('li', { class: 'stack' }, h('p', { text: t('connect_step1') }), h('p', { class: 'addr', text: TV_ADDRESS }), copy),
        h('li', { class: 'stack' }, h('p', { text: t('connect_step2') }), cf)),
      box, nf, field(t('tv_shows'), mode), field(t('tv_lang'), lang), btn,
      known ? null : h('p', null, h('a', { href: '/help#browser', text: t('no_browser') })));
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      showFieldErr(cf, ''); showFieldErr(nf, ''); formError(box, '');
      var c = codeIn.value.replace(/\D/g, '');
      if (c.length !== 6) { showFieldErr(cf, t('v_code')); codeIn.focus(); return; }
      var nm = name.value.trim() || namePh;
      setBusy(btn, true, t('connecting'));
      api('POST', '/api/boards/' + encodeURIComponent(boardId) + '/screens', { code: c, name: nm, mode: mode.value, lang: lang.value, opts: { token: true, upi: true, sound: true } }).then(function (r) {
        setBusy(btn, false);
        if (!r.ok) { applyFieldError(r.data, { code: cf, name: nf }, box); return; }
        codeIn.value = ''; name.value = '';
        toast(t('connected'));
        if (B && B.st && r.data.screens) { B.st.screens = r.data.screens; renderSection('screens'); }
        if (onDone) onDone(r.data);
      });
    });
    return form;
  }

  // With no TV yet, connecting one is the only job here. Once there are TVs, they come first and the form folds away.
  function tabTvs(box) {
    var hasTvs = (B.st.screens || []).length > 0;
    var form = connectForm(B.id, B.info.kind, '', function () { if (more) more.open = false; });
    var more = null;
    var connectCard;
    if (hasTvs) {
      more = h('details', { class: 'card more' }, h('summary', null, icon('i-plus'), ' ' + t('connect_tv')), h('div', { class: 'stack' }, form));
      connectCard = more;
    } else {
      connectCard = h('section', { class: 'card stack', 'aria-labelledby': 'con-h' }, h('h2', { id: 'con-h', text: t('connect_tv') }), form);
    }
    if (!hasTvs) box.appendChild(connectCard);
    var list = section('screens', h('ul', { class: 'list' }), function (ul) {
      var ss = B.st.screens || [];
      if (!ss.length) { ul.appendChild(h('li', { class: 'empty', text: t('tvs_empty') })); return; }
      ss.forEach(function (s) { ul.appendChild(screenRow(s)); });
      ul.appendChild(h('li', { class: 'muted small', text: t('tv_count', { n: ss.length, max: 10 }) }));
    });
    box.appendChild(h('section', { class: 'card stack', 'aria-labelledby': 'tvl-h' }, h('h2', { id: 'tvl-h', text: t('connected_tvs') }), list,
      h('p', null, h('a', { href: '/tv', target: '_blank', rel: 'noopener', text: t('use_this_screen') }))));
    if (hasTvs) box.appendChild(connectCard);
  }

  function screenRow(s) {
    var modes = ALL_MODES;
    var status = s.online ? t('tv_online') : (s.seen ? t('tv_seen', { ago: ago(s.seen) }) : t('tv_never'));
    var mode = select(modes.map(function (m) { return [m, t('mode_' + m)]; }), s.mode, { 'aria-label': t('tv_shows') + ': ' + s.name });
    mode.addEventListener('change', function () { act('/screens/' + s.id, { mode: mode.value }, null, t('saved')); });
    var lang = select([['en', 'English'], ['hi', 'हिंदी'], ['gu', 'ગુજરાતી']], s.lang, { 'aria-label': t('tv_lang') + ': ' + s.name });
    lang.addEventListener('change', function () { act('/screens/' + s.id, { lang: lang.value }, null, t('saved')); });
    function opt(key, label) {
      return switchRow(label, s.opts[key] !== false, function (v, input) {
        var o = {}; o[key] = v;
        act('/screens/' + s.id, { opts: o }).then(function (d) { if (!d) input.checked = !v; });
      });
    }
    var rename = h('button', { class: 'btn btn-2 btn-small', type: 'button', text: t('rename') });
    rename.addEventListener('click', function () {
      modal({ title: t('rename'), input: { label: t('tv_name'), value: s.name, max: 40 } }).then(function (v) {
        if (v === false || !String(v).trim()) return;
        act('/screens/' + s.id, { name: v }, null, t('saved'));
      });
    });
    var refresh = h('button', { class: 'btn btn-2 btn-small', type: 'button' }, icon('i-refresh'), t('refresh_tv'));
    refresh.addEventListener('click', function () {
      act('/screens/' + s.id + '/refresh', {}, refresh).then(function (d) { if (d) toast(d.online ? t('tv_refreshed') : t('tv_offline_refresh'), !d.online); });
    });
    var rm = h('button', { class: 'btn btn-danger-2 btn-small', type: 'button', text: t('remove_tv') });
    rm.addEventListener('click', function () {
      confirmBox(t('remove_tv'), t('remove_tv_q', { name: s.name }), t('remove'), true).then(function (ok) { if (ok) act('/screens/' + s.id + '/remove', {}, null, t('removed')).then(function (d) { if (d && d.screens) { B.st.screens = d.screens; renderSection('screens'); } }); });
    });
    var showsToken = s.mode === 'slides';
    var showsUpi = s.mode === 'slides' || s.mode === 'token';
    return h('li', { class: 'stack' },
      h('div', { class: 'item' }, h('div', { class: 'item-body' },
        h('p', { class: 'item-title', dir: 'auto', text: s.name }),
        h('p', { class: 'item-meta' }, h('span', { class: 'dot' + (s.online ? ' on' : '') }), status + (s.device ? ' · ' + s.device : '')))),
      field(t('tv_shows'), mode), field(t('tv_lang'), lang),
      showsToken ? opt('token', t('show_token_band')) : null,
      showsUpi ? opt('upi', t('show_upi')) : null,
      opt('sound', t('sound')),
      h('div', { class: 'btn-row' }, rename, refresh, rm));
  }

  // ----- settings -----
  function tabSettings(box) {
    var owner = B.role === 'owner';
    var info = B.info;
    var name = h('input', { type: 'text', maxlength: 60, value: info.name, disabled: !owner });
    var kind = seg('bk' + uid(), [['home', t('kind_home')], ['shop', t('kind_shop')]], info.kind);
    if (!owner) kind.querySelectorAll('input').forEach(function (i) { i.disabled = true; });
    var lang = select([['en', 'English'], ['hi', 'हिंदी'], ['gu', 'ગુજરાતી']], info.lang, { disabled: !owner });
    var tz = select(TZS.map(function (z) { return [z, z.replace(/_/g, ' ')]; }), info.tz, { disabled: !owner });
    var nf = field(t('board_name'), name);
    var box1 = h('p', { class: 'form-err', role: 'alert', hidden: true });
    var save = h('button', { class: 'btn', type: 'submit', text: t('save'), hidden: !owner });
    var f1 = h('form', { class: 'card stack', novalidate: true }, h('h2', { text: t('settings_board') }), owner ? null : h('p', { class: 'muted', text: t('owner_only') }), box1, nf,
      h('div', { class: 'field' }, h('p', { class: 'label', text: t('board_type') }), kind), field(t('tv_language'), lang), field(t('timezone'), tz), save);
    f1.addEventListener('submit', function (e) {
      e.preventDefault();
      showFieldErr(nf, ''); formError(box1, '');
      if (!name.value.trim()) { showFieldErr(nf, t('v_required')); name.focus(); return; }
      setBusy(save, true, t('saving'));
      api('POST', '/api/boards/' + B.id, { name: name.value, kind: kind.getValue(), lang: lang.value, tz: tz.value }).then(function (r) {
        setBusy(save, false);
        if (!r.ok) { applyFieldError(r.data, { boardName: nf }, box1); return; }
        app.boards.forEach(function (b) { if (b.id === B.id) { b.name = r.data.board.name; b.kind = r.data.board.kind; } });
        var kindChanged = r.data.board.kind !== B.info.kind;
        Object.assign(B.info, r.data.board);
        toast(t('saved'));
        if (kindChanged) { B.tab = 'settings'; renderBoardShell(); }
        else renderSection('header');
      });
    });
    box.appendChild(f1);

    // UPI
    var upi = h('input', { type: 'text', maxlength: 100, value: info.upiId || '', placeholder: t('upi_id_ph'), autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', disabled: !owner });
    var upiName = h('input', { type: 'text', maxlength: 50, value: info.upiName || '', disabled: !owner });
    var uf = field(t('upi_id'), upi);
    var unf = field(t('upi_name') + ' (' + t('optional') + ')', upiName);
    var usave = h('button', { class: 'btn', type: 'submit', text: t('save'), hidden: !owner });
    var f2 = h('form', { class: 'card stack', novalidate: true }, h('h2', { text: t('upi_title') }), h('p', { class: 'muted', text: B.demo ? t('upi_demo') : t('upi_help') }), uf, unf, usave);
    f2.addEventListener('submit', function (e) {
      e.preventDefault();
      showFieldErr(uf, ''); showFieldErr(unf, '');
      setBusy(usave, true, t('saving'));
      api('POST', '/api/boards/' + B.id, { upiId: upi.value, upiName: upiName.value }).then(function (r) {
        setBusy(usave, false);
        if (!r.ok) { if (r.data.field === 'upiId') showFieldErr(uf, errText(r.data)); else if (r.data.field === 'upiName') showFieldErr(unf, errText(r.data)); else toast(errText(r.data), true); return; }
        Object.assign(B.info, r.data.board);
        toast(t('saved'));
      });
    });
    box.appendChild(f2);

    // People
    var people = h('section', { class: 'card stack', 'aria-labelledby': 'pp-h' }, h('h2', { id: 'pp-h', text: t('people') }));
    box.appendChild(people);
    if (B.demo) { people.appendChild(h('p', { class: 'muted', text: t('demo_people') })); return; }
    var plist = h('ul', { class: 'list' });
    var pmore = h('button', { class: 'btn btn-2 btn-block', type: 'button', text: t('show_more'), hidden: true });
    var pcursor = null;
    function loadPeople(reset) {
      if (reset) { clear(plist); pcursor = null; }
      api('GET', '/api/boards/' + B.id + '/members?limit=20' + (pcursor ? '&cursor=' + encodeURIComponent(pcursor) : '')).then(function (r) {
        if (!r.ok) { toast(errText(r.data), true); return; }
        r.data.members.forEach(function (m) {
          var acts = h('div', { class: 'item-actions' });
          if (owner && !m.me) {
            var mk = h('button', { class: 'btn btn-2 btn-small', type: 'button', text: t('make_owner') });
            mk.addEventListener('click', function () {
              confirmBox(t('make_owner'), t('make_owner_q', { name: m.name }), t('make_owner')).then(function (ok) {
                if (!ok) return;
                api('POST', '/api/boards/' + B.id + '/members/' + m.id + '/owner', {}).then(function (x) {
                  if (!x.ok) { toast(errText(x.data), true); return; }
                  B.role = 'member';
                  toast(t('saved'));
                  renderTab(); renderSection('header');
                });
              });
            });
            var rmv = h('button', { class: 'btn btn-danger-2 btn-small', type: 'button', text: t('remove') });
            rmv.addEventListener('click', function () {
              confirmBox(t('remove') + '?', t('remove_person_q', { name: m.name }), t('remove'), true).then(function (ok) {
                if (!ok) return;
                api('POST', '/api/boards/' + B.id + '/members/' + m.id + '/remove', {}).then(function (x) {
                  if (!x.ok) { toast(errText(x.data), true); return; }
                  toast(t('removed'));
                  loadPeople(true);
                });
              });
            });
            acts.appendChild(mk); acts.appendChild(rmv);
          }
          plist.appendChild(h('li', { class: 'item' }, h('div', { class: 'item-body' },
            h('p', { class: 'item-title', dir: 'auto', text: m.name + (m.me ? ' (' + t('you') + ')' : '') }),
            h('p', { class: 'item-meta', text: (m.role === 'owner' ? t('role_owner') : t('role_member')) + (m.email ? ' · ' + m.email : '') })), acts));
        });
        pcursor = r.data.next;
        pmore.hidden = !pcursor;
      });
    }
    pmore.addEventListener('click', function () { loadPeople(false); });
    people.appendChild(plist);
    people.appendChild(pmore);
    loadPeople(true);

    if (owner) {
      var inviteOut = h('div', { class: 'stack', 'aria-live': 'polite' });
      var inv = h('button', { class: 'btn', type: 'button' }, icon('i-plus'), t('invite'));
      var links = h('ul', { class: 'list' });
      var loadLinks = function () {
        api('GET', '/api/boards/' + B.id + '/invites').then(function (r) {
          clear(links);
          if (!r.ok || !r.data.invites.length) return;
          links.appendChild(h('li', { class: 'section-title', text: t('active_links') }));
          r.data.invites.forEach(function (iv) {
            var cancel = h('button', { class: 'btn btn-danger-2 btn-small', type: 'button', text: t('cancel_link') });
            cancel.addEventListener('click', function () { api('POST', '/api/boards/' + B.id + '/invites/' + iv.id + '/cancel', {}).then(function (x) { if (!x.ok) toast(errText(x.data), true); else { toast(t('removed')); loadLinks(); } }); });
            links.appendChild(h('li', { class: 'item' }, h('div', { class: 'item-body' }, h('p', { class: 'item-meta', text: t('link_used', { n: iv.uses, max: iv.max }) + ' · ' + t('expires', { date: I.fmtDate(boardDate(iv.expires)) }) })), cancel));
          });
        });
      };
      inv.addEventListener('click', function () {
        setBusy(inv, true);
        api('POST', '/api/boards/' + B.id + '/invites', {}).then(function (r) {
          setBusy(inv, false);
          if (!r.ok) { toast(errText(r.data), true); return; }
          var url = r.data.invite.url;
          var msg = t('share_text', { board: B.info.name, url: url });
          var copy = h('button', { class: 'btn btn-2', type: 'button' }, icon('i-copy'), t('copy'));
          copy.addEventListener('click', function () { copyText(url); });
          var wa = h('a', { class: 'btn', href: 'https://wa.me/?text=' + encodeURIComponent(msg), target: '_blank', rel: 'noopener' }, icon('i-share'), t('share_whatsapp'));
          clear(inviteOut).appendChild(h('div', { class: 'answer stack' }, h('p', { class: 'item-title', text: t('invite_made') }), h('p', { class: 'addr', text: url }), h('div', { class: 'btn-row' }, wa, copy)));
          loadLinks();
        });
      });
      people.appendChild(h('div', { class: 'stack' }, h('p', { class: 'muted small', text: t('invite_help') }), inv, inviteOut, links));
      loadLinks();
    }

    // Leave or delete
    var danger = h('section', { class: 'card stack' });
    if (owner) {
      var del = h('button', { class: 'btn btn-danger-2', type: 'button', text: t('delete_board') });
      del.addEventListener('click', function () {
        modal({ title: t('delete_board'), body: t('delete_board_help'), input: { label: t('type_name'), max: 60 }, ok: t('delete_board'), danger: true }).then(function (v) {
          if (v === false) return;
          api('POST', '/api/boards/' + B.id + '/delete', { confirm: v }).then(function (r) {
            if (!r.ok) { toast(errText(r.data), true); return; }
            toast(t('deleted'));
            app.loaded = false;
            go('#/');
          });
        });
      });
      danger.appendChild(h('p', { class: 'muted small', text: t('delete_board_help') }));
      danger.appendChild(del);
    } else {
      var leave = h('button', { class: 'btn btn-danger-2', type: 'button', text: t('leave') });
      leave.addEventListener('click', function () {
        confirmBox(t('leave'), t('leave_q', { board: B.info.name }), t('leave'), true).then(function (ok) {
          if (!ok) return;
          api('POST', '/api/boards/' + B.id + '/leave', {}).then(function (r) {
            if (!r.ok) { toast(errText(r.data), true); return; }
            toast(t('left_board'));
            app.loaded = false;
            go('#/');
          });
        });
      });
      danger.appendChild(leave);
    }
    box.appendChild(danger);
  }

  // ---------- start ----------
  setChrome();
  route();
})();
