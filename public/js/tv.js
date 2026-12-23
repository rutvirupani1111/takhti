/* Takhti TV screen. ES5 only (var, functions, XMLHttpRequest) so it runs on old Tizen, webOS and Android TV
   browsers. The phone does all the work; the TV only shows a code until it is paired, then the board. */
(function () {
  'use strict';
  var VERSION = '1.0.4';

  var WORDS = {
    en: {
      loading: 'Starting…', connect_title: 'Connect this TV', step1: 'On your phone, open', step2: 'Then tap Connect a TV and type this code:',
      or_scan: 'Or scan this with your phone camera', new_code_in: 'New code in {t}', connected_to: 'Connected to {name}',
      removed: 'This TV was removed from its board. Use the code below to connect it again.', no_internet: 'No internet. Trying again…',
      offline: 'Offline', reminders: 'Reminders', due_now: 'Now', no_more_today: 'No more reminders today', notes: 'Notes',
      more_notes: '+{n} more', empty_board: 'Nothing here yet. Add notes, reminders and photos from your phone.',
      empty_photos: 'No photos yet. Add photos from your phone.', empty_slides: 'No slides yet. Add slides from your phone.',
      now_serving: 'Now serving', not_started: 'Starting soon', called_at: 'Called at {time}', pay_upi: 'Pay by UPI', sample_qr: 'Sample QR',
      from: 'From {name}', until: 'until {time}', ai_note: 'Answer from AI. Check before you rely on it.',
      press_ok_sound: 'Press OK on the remote to turn on sound', menu_title: 'Options', menu_full: 'Full screen',
      menu_sound_on: 'Turn sound on', menu_sound_off: 'Turn sound off', menu_disconnect: 'Disconnect this TV', menu_close: 'Close',
      disconnect_q: 'Disconnect this TV from {name}? It will show a new code.', yes_disconnect: 'Yes, disconnect', no: 'No, go back',
      sleep_tip: 'If the TV goes to sleep, turn off the screen saver in the TV settings.', drawing: 'Drawing', by: 'by {name}',
      menu_hint: 'Press OK for options', no_reminders: 'No reminders yet'
    },
    hi: {
      loading: 'शुरू हो रहा है…', connect_title: 'यह टीवी जोड़ें', step1: 'अपने फ़ोन पर खोलें', step2: 'फिर "टीवी जोड़ें" दबाएं और यह कोड डालें:',
      or_scan: 'या फ़ोन के कैमरे से यह स्कैन करें', new_code_in: '{t} में नया कोड', connected_to: '{name} से जुड़ गया',
      removed: 'यह टीवी बोर्ड से हटा दिया गया है। इसे फिर से जोड़ने के लिए नीचे का कोड इस्तेमाल करें।', no_internet: 'इंटरनेट नहीं है। फिर से कोशिश हो रही है…',
      offline: 'ऑफ़लाइन', reminders: 'रिमाइंडर', due_now: 'अभी', no_more_today: 'आज के सारे रिमाइंडर हो गए', notes: 'नोट',
      more_notes: '+{n} और', empty_board: 'अभी यहां कुछ नहीं है। फ़ोन से नोट, रिमाइंडर और फ़ोटो जोड़ें।',
      empty_photos: 'अभी कोई फ़ोटो नहीं है। फ़ोन से फ़ोटो जोड़ें।', empty_slides: 'अभी कोई स्लाइड नहीं है। फ़ोन से स्लाइड जोड़ें।',
      now_serving: 'अभी बारी', not_started: 'जल्द शुरू होगा', called_at: '{time} पर बुलाया', pay_upi: 'UPI से पेमेंट करें', sample_qr: 'नमूने का QR',
      from: '{name} की ओर से', until: '{time} तक', ai_note: 'AI का जवाब। भरोसा करने से पहले जांच लें।',
      press_ok_sound: 'आवाज़ चालू करने के लिए रिमोट पर OK दबाएं', menu_title: 'विकल्प', menu_full: 'पूरी स्क्रीन',
      menu_sound_on: 'आवाज़ चालू करें', menu_sound_off: 'आवाज़ बंद करें', menu_disconnect: 'यह टीवी हटाएं', menu_close: 'बंद करें',
      disconnect_q: 'यह टीवी {name} से हटा दें? इस पर नया कोड दिखेगा।', yes_disconnect: 'हां, हटाएं', no: 'नहीं, वापस जाएं',
      sleep_tip: 'अगर टीवी सो जाए, तो टीवी की सेटिंग में स्क्रीन सेवर बंद करें।', drawing: 'ड्रॉइंग', by: '{name} ने लिखा',
      menu_hint: 'विकल्पों के लिए OK दबाएं', no_reminders: 'अभी कोई रिमाइंडर नहीं है'
    },
    gu: {
      loading: 'શરૂ થાય છે…', connect_title: 'આ ટીવી જોડો', step1: 'તમારા ફોન પર ખોલો', step2: 'પછી "ટીવી જોડો" દબાવો અને આ કોડ નાખો:',
      or_scan: 'અથવા ફોનના કૅમેરાથી આ સ્કૅન કરો', new_code_in: '{t} માં નવો કોડ', connected_to: '{name} સાથે જોડાયું',
      removed: 'આ ટીવી બોર્ડમાંથી કાઢી નખાયું છે. તેને ફરી જોડવા નીચેનો કોડ વાપરો.', no_internet: 'ઇન્ટરનેટ નથી. ફરી પ્રયત્ન થાય છે…',
      offline: 'ઑફલાઇન', reminders: 'રિમાઇન્ડર', due_now: 'અત્યારે', no_more_today: 'આજના બધા રિમાઇન્ડર પૂરા', notes: 'નોંધ',
      more_notes: '+{n} વધુ', empty_board: 'હજી અહીં કંઈ નથી. ફોનથી નોંધ, રિમાઇન્ડર અને ફોટા ઉમેરો.',
      empty_photos: 'હજી કોઈ ફોટો નથી. ફોનથી ફોટા ઉમેરો.', empty_slides: 'હજી કોઈ સ્લાઇડ નથી. ફોનથી સ્લાઇડ ઉમેરો.',
      now_serving: 'અત્યારે વારો', not_started: 'થોડી વારમાં શરૂ થશે', called_at: '{time} એ બોલાવ્યા', pay_upi: 'UPI થી પેમેન્ટ કરો', sample_qr: 'નમૂનાનો QR',
      from: '{name} તરફથી', until: '{time} સુધી', ai_note: 'AI નો જવાબ. ભરોસો કરતાં પહેલાં તપાસો.',
      press_ok_sound: 'અવાજ ચાલુ કરવા રિમોટ પર OK દબાવો', menu_title: 'વિકલ્પો', menu_full: 'આખી સ્ક્રીન',
      menu_sound_on: 'અવાજ ચાલુ કરો', menu_sound_off: 'અવાજ બંધ કરો', menu_disconnect: 'આ ટીવી કાઢો', menu_close: 'બંધ કરો',
      disconnect_q: 'આ ટીવી {name} માંથી કાઢી નાખીએ? તેના પર નવો કોડ દેખાશે.', yes_disconnect: 'હા, કાઢો', no: 'ના, પાછા જાઓ',
      sleep_tip: 'જો ટીવી સૂઈ જાય, તો ટીવીના સેટિંગમાં સ્ક્રીન સેવર બંધ કરો.', drawing: 'ડ્રોઇંગ', by: '{name} એ લખ્યું',
      menu_hint: 'વિકલ્પો માટે OK દબાવો', no_reminders: 'હજી કોઈ રિમાઇન્ડર નથી'
    }
  };
  var MONTHS = {
    en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
    gu: ['જાન્યુઆરી', 'ફેબ્રુઆરી', 'માર્ચ', 'એપ્રિલ', 'મે', 'જૂન', 'જુલાઈ', 'ઑગસ્ટ', 'સપ્ટેમ્બર', 'ઑક્ટોબર', 'નવેમ્બર', 'ડિસેમ્બર']
  };
  var DAYS = {
    en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    hi: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
    gu: ['રવિવાર', 'સોમવાર', 'મંગળવાર', 'બુધવાર', 'ગુરુવાર', 'શુક્રવાર', 'શનિવાર']
  };

  // ---------- basics ----------

  function query() {
    var out = {};
    var s = location.search.replace(/^\?/, '');
    if (!s) return out;
    var parts = s.split('&');
    for (var i = 0; i < parts.length; i++) {
      var kv = parts[i].split('=');
      try { out[decodeURIComponent(kv[0])] = decodeURIComponent((kv[1] || '').replace(/\+/g, ' ')); } catch (e) { /* skip */ }
    }
    return out;
  }
  var params = query();
  var PREVIEW = /^[a-z2-9]{1,40}$/.test(params.preview || '') ? params.preview : '';
  var lang = pickLang(params.lang || (navigator.language || 'en').slice(0, 2));
  var langChosen = false;
  try { var saved = localStorage.getItem('tk_tv_lang'); if (!PREVIEW && WORDS[saved]) { lang = saved; langChosen = true; } } catch (e) { /* no storage */ }

  function pickLang(l) { return WORDS[l] ? l : 'en'; }
  function t(key, vars) {
    var s = (WORDS[lang] && WORDS[lang][key]) || WORDS.en[key] || key;
    if (vars) for (var k in vars) if (vars.hasOwnProperty(k)) s = s.split('{' + k + '}').join(String(vars[k]));
    return s;
  }
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = String(text);
    return e;
  }
  function clear(e) { while (e && e.firstChild) e.removeChild(e.firstChild); return e; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function timeText(h, m) {
    var h12 = h % 12 === 0 ? 12 : h % 12;
    if (lang === 'hi') return (h >= 4 && h < 12 ? 'सुबह' : h >= 12 && h < 16 ? 'दोपहर' : h >= 16 && h < 20 ? 'शाम' : 'रात') + ' ' + h12 + ':' + pad(m);
    if (lang === 'gu') return (h >= 4 && h < 12 ? 'સવારે' : h >= 12 && h < 16 ? 'બપોરે' : h >= 16 && h < 20 ? 'સાંજે' : 'રાત્રે') + ' ' + h12 + ':' + pad(m);
    return h12 + ':' + pad(m) + ' ' + (h < 12 ? 'am' : 'pm');
  }
  function svgQr(qr) {
    var ns = 'http://www.w3.org/2000/svg';
    var s = document.createElementNS(ns, 'svg');
    s.setAttribute('viewBox', '0 0 ' + qr.n + ' ' + qr.n);
    s.setAttribute('shape-rendering', 'crispEdges');
    s.setAttribute('aria-hidden', 'true');
    var bg = document.createElementNS(ns, 'rect');
    bg.setAttribute('width', qr.n); bg.setAttribute('height', qr.n); bg.setAttribute('fill', '#ffffff');
    var p = document.createElementNS(ns, 'path');
    p.setAttribute('d', qr.d); p.setAttribute('fill', '#000000');
    s.appendChild(bg); s.appendChild(p);
    return s;
  }

  function xhr(method, url, body, cb) {
    var x = new XMLHttpRequest();
    var done = false;
    x.open(method, url, true);
    x.setRequestHeader('x-takhti', '1');
    if (body) x.setRequestHeader('content-type', 'application/json');
    x.timeout = 15000;
    function finish() {
      if (done) return;
      done = true;
      var data = {};
      try { data = JSON.parse(x.responseText || '{}'); } catch (e) { data = {}; }
      cb(x.status, data);
    }
    x.onreadystatechange = function () { if (x.readyState === 4) finish(); };
    x.ontimeout = function () { done = true; cb(0, {}); };
    try { x.send(body ? JSON.stringify(body) : null); } catch (e) { done = true; cb(0, {}); }
  }

  var root = $('root');

  // ---------- board time ----------

  var skew = 0;
  function boardNow() { return new Date().getTime() + skew; }
  function localDate(ms) { return new Date(ms + (S && S.board ? S.board.tzMin : 330) * 60000); }
  function ymd(d) { return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
  function timeOf(ms) { var d = localDate(ms); return timeText(d.getUTCHours(), d.getUTCMinutes()); }

  // ---------- state ----------

  var S = null;
  var screenInfo = null;
  var mode = '';
  var ws = null, wsTimer = null, pingTimer = null, backoff = 1000, lastMsg = 0, everOpened = false;
  var view = {}; // the live DOM parts of the current layout
  var timers = {};
  var lastInk = 0;
  var inkLive = {};
  var announced = {};
  var soundOff = false;
  try { soundOff = localStorage.getItem('tk_tv_sound') === 'off'; } catch (e) { /* no storage */ }

  function setBoot(msg) {
    clear(root);
    var b = el('div', 'boot');
    b.appendChild(makeLogo('boot-mark'));
    b.appendChild(el('p', 'boot-name', 'Takhti'));
    b.appendChild(el('p', 'boot-msg', msg));
    root.appendChild(b);
  }
  function makeLogo(cls) {
    var ns = 'http://www.w3.org/2000/svg';
    var s = document.createElementNS(ns, 'svg');
    s.setAttribute('viewBox', '0 0 48 48');
    s.setAttribute('class', cls);
    s.setAttribute('aria-hidden', 'true');
    var parts = [['rect', { x: 19, y: 2, width: 10, height: 11, rx: 4, fill: '#a8743f' }], ['circle', { cx: 24, cy: 7, r: 2, fill: '#121d18' }],
      ['rect', { x: 5, y: 10, width: 38, height: 35, rx: 6, fill: '#a8743f' }], ['rect', { x: 9.5, y: 14.5, width: 29, height: 26, rx: 3, fill: '#1f3a2e' }],
      ['path', { d: 'M15 22h18M15 28h12M15 34h15', stroke: '#f3efe4', 'stroke-width': 2.6, 'stroke-linecap': 'round', fill: 'none' }]];
    for (var i = 0; i < parts.length; i++) {
      var n = document.createElementNS(ns, parts[i][0]);
      for (var k in parts[i][1]) if (parts[i][1].hasOwnProperty(k)) n.setAttribute(k, parts[i][1][k]);
      s.appendChild(n);
    }
    return s;
  }

  function setOffline(on) {
    $('offline-text').textContent = t('offline');
    $('offline').hidden = !on;
  }

  var hintTimer = null;
  function showHint(text, ms) {
    if (PREVIEW) return;
    var h = $('hint');
    h.textContent = text;
    // Board and token layouts keep a free strip at the bottom; slides and photos use the top edge.
    h.className = 'hint' + (mode === 'slides' || mode === 'photos' ? ' hint-top' : '');
    h.hidden = false;
    clearTimeout(hintTimer);
    if (ms) hintTimer = setTimeout(function () { h.hidden = true; }, ms);
  }
  function hideHint() { $('hint').hidden = true; }

  // ---------- start ----------

  function boot() {
    setBoot(t('loading'));
    if (PREVIEW) { connect(); return; }
    checkPaired();
  }

  var retryWait = 2000;
  function retryLater(fn) {
    setTimeout(fn, retryWait);
    retryWait = Math.min(retryWait * 2, 30000);
  }

  function checkPaired() {
    xhr('GET', '/api/tv/me', null, function (status, d) {
      if (status === 200 && d.paired) {
        retryWait = 2000;
        screenInfo = d.screen;
        if (screenInfo && screenInfo.lang) lang = pickLang(screenInfo.lang);
        connect();
      } else if (status === 200) {
        retryWait = 2000;
        startPairing(d.removed ? t('removed') : '');
      } else {
        setBoot(t('no_internet'));
        retryLater(checkPaired);
      }
    });
  }

  // ---------- pairing ----------

  var pair = null;
  var pairWs = null, pollTimer = null, countTimer = null;

  function stopPairing() {
    clearInterval(pollTimer); clearInterval(countTimer);
    if (pairWs) { try { pairWs.onclose = null; pairWs.close(); } catch (e) { /* closed */ } pairWs = null; }
    pair = null;
  }

  function startPairing(msg) {
    stopLive();
    stopPairing();
    S = null;
    xhr('POST', '/api/tv/start', {}, function (status, d) {
      if (status !== 201 || !d.code) {
        renderPairing(null, msg || t('no_internet'));
        retryLater(function () { startPairing(msg); });
        return;
      }
      retryWait = 2000;
      pair = d;
      pair.skew = d.now - new Date().getTime();
      renderPairing(pair, msg);
      waitForPhone();
    });
  }

  function renderPairing(p, msg) {
    clear(root);
    view = {};
    var wrap = el('div', 'pair');
    var left = el('div', 'pair-left');
    var brand = el('div', 'pair-brand');
    brand.appendChild(makeLogo(''));
    brand.appendChild(el('span', '', 'Takhti'));
    left.appendChild(brand);
    if (msg) left.appendChild(el('p', 'pair-msg', msg));
    left.appendChild(el('h1', 'pair-title', t('connect_title')));
    left.appendChild(el('p', 'pair-step', t('step1')));
    left.appendChild(el('p', 'pair-url', location.host + '/app'));
    left.appendChild(el('p', 'pair-step', t('step2')));
    var code = el('p', 'pair-code', p ? p.code.slice(0, 3) + ' ' + p.code.slice(3) : '--- ---');
    code.setAttribute('aria-label', p ? p.code.split('').join(' ') : '');
    left.appendChild(code);
    var count = el('p', 'pair-count', '');
    left.appendChild(count);
    wrap.appendChild(left);
    if (p && p.qr) {
      var right = el('div', 'pair-right');
      right.appendChild(svgQr(p.qr));
      right.appendChild(el('p', '', t('or_scan')));
      wrap.appendChild(right);
    }
    root.appendChild(wrap);
    root.appendChild(langButtons(function () { renderPairing(p, msg); }));
    if (p) {
      var tick = function () {
        var left2 = Math.max(0, Math.round((p.expiresAt - (new Date().getTime() + p.skew)) / 1000));
        count.textContent = t('new_code_in', { t: Math.floor(left2 / 60) + ':' + pad(left2 % 60) });
        if (left2 <= 0) startPairing('');
      };
      clearInterval(countTimer);
      countTimer = setInterval(tick, 1000);
      tick();
    }
  }

  function langButtons(rerender) {
    var box = el('div', 'pair-langs');
    var names = [['en', 'English'], ['hi', 'हिंदी'], ['gu', 'ગુજરાતી']];
    for (var i = 0; i < names.length; i++) {
      (function (code, name) {
        var b = el('button', 'tvbtn' + (lang === code ? ' on' : ''), name);
        b.setAttribute('type', 'button');
        b.setAttribute('lang', code);
        b.onclick = function () {
          lang = code;
          langChosen = true;
          try { localStorage.setItem('tk_tv_lang', code); } catch (e) { /* no storage */ }
          rerender();
          var again = root.querySelector('.pair-langs button[lang="' + code + '"]');
          if (again) again.focus();
        };
        box.appendChild(b);
      })(names[i][0], names[i][1]);
    }
    return box;
  }

  function waitForPhone() {
    if (!pair) return;
    var p = pair;
    var url = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/api/tv/wait?code=' + p.code + '&s=' + encodeURIComponent(p.secret);
    try {
      pairWs = new WebSocket(url);
      pairWs.onmessage = function (e) {
        var m = null;
        try { m = JSON.parse(e.data); } catch (err) { return; }
        if (m && m.t === 'paired') claim(p);
      };
      pairWs.onclose = function () { pairWs = null; startPolling(p); };
      var pinger = setInterval(function () {
        if (!pairWs || pairWs.readyState !== 1) { clearInterval(pinger); return; }
        try { pairWs.send('ping'); } catch (e) { /* closed */ }
      }, 30000);
    } catch (e) {
      startPolling(p);
    }
  }

  function startPolling(p) {
    if (pair !== p) return;
    clearInterval(pollTimer);
    pollTimer = setInterval(function () {
      if (pair !== p) { clearInterval(pollTimer); return; }
      xhr('GET', '/api/tv/status?code=' + p.code + '&s=' + encodeURIComponent(p.secret), null, function (status, d) {
        if (status === 200 && d.status === 'paired') { clearInterval(pollTimer); claim(p); }
      });
    }, 4000);
  }

  var claiming = false;
  function claim(p) {
    if (claiming || pair !== p) return;
    claiming = true;
    xhr('POST', '/api/tv/claim', { code: p.code, secret: p.secret }, function (status, d) {
      claiming = false;
      if (status === 200 && d.paired) {
        stopPairing();
        screenInfo = d.screen;
        if (screenInfo && screenInfo.lang) lang = pickLang(screenInfo.lang);
        setBoot(t('connected_to', { name: d.board ? d.board.name : '' }));
        setTimeout(connect, 1500);
      } else {
        startPolling(p);
      }
    });
  }

  // ---------- live connection ----------

  function liveUrl() {
    var base = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host;
    if (PREVIEW) return base + '/api/boards/' + encodeURIComponent(PREVIEW) + '/live?view=tv&mode=' + encodeURIComponent(params.mode || '') + '&lang=' + encodeURIComponent(params.lang || '');
    return base + '/api/tv/live';
  }

  function stopLive() {
    clearTimeout(wsTimer);
    clearInterval(pingTimer);
    if (ws) { try { ws.onclose = null; ws.close(); } catch (e) { /* closed */ } ws = null; }
  }

  function connect() {
    stopLive();
    var opened = false;
    var sock;
    try { sock = new WebSocket(liveUrl()); } catch (e) { scheduleReconnect(); return; }
    ws = sock;
    sock.onopen = function () {
      opened = true;
      everOpened = true;
      backoff = 1000;
      lastMsg = new Date().getTime();
      clearInterval(pingTimer);
      // The board answers every ping. If nothing has come back for 50 seconds the line is dead even if the
      // browser has not noticed (Wi-Fi dropped without closing the connection), so give up on it now.
      pingTimer = setInterval(function () {
        if (new Date().getTime() - lastMsg > 50000) { dropSocket(sock); return; }
        if (sock.readyState !== 1) return;
        try { sock.send('ping'); } catch (e) { dropSocket(sock); }
      }, 20000);
      try { sock.send(JSON.stringify({ t: 'hello', w: window.innerWidth, h: window.innerHeight, v: VERSION })); } catch (e) { /* closed */ }
    };
    sock.onmessage = function (e) {
      lastMsg = new Date().getTime();
      if (e.data === 'pong') return;
      var m;
      try { m = JSON.parse(e.data); } catch (err) { return; }
      onMessage(m);
    };
    sock.onclose = function (e) {
      if (ws !== sock) return;
      clearInterval(pingTimer);
      if (e.code === 4001 || e.code === 4004) { unpaired(); return; }
      if (S) setOffline(true);
      else setBoot(t('no_internet'));
      if (!opened && !PREVIEW) {
        // The upgrade was refused: check whether this TV is still connected to a board.
        xhr('GET', '/api/tv/me', null, function (status, d) {
          if (status === 200 && !d.paired) unpaired();
          else scheduleReconnect();
        });
        return;
      }
      scheduleReconnect();
    };
  }

  function dropSocket(sock) {
    if (ws !== sock) return;
    ws = null;
    clearInterval(pingTimer);
    try { sock.onclose = null; sock.onmessage = null; sock.close(); } catch (e) { /* already closed */ }
    if (S) setOffline(true);
    else setBoot(t('no_internet'));
    scheduleReconnect();
  }

  function scheduleReconnect() {
    clearTimeout(wsTimer);
    var wait = Math.min(backoff, 30000) + Math.floor(Math.random() * 500);
    backoff = Math.min(backoff * 2, 30000);
    wsTimer = setTimeout(connect, wait);
  }

  window.addEventListener('online', function () {
    if (pair) return;
    if (!ws || ws.readyState > 1) { backoff = 1000; connect(); }
  });
  window.addEventListener('offline', function () {
    if (pair || PREVIEW) return;
    if (ws) dropSocket(ws);
  });

  function unpaired() {
    stopLive();
    setOffline(false);
    S = null;
    stopAllTimers();
    if (PREVIEW) { setBoot(t('removed')); return; }
    startPairing(t('removed'));
  }

  // ---------- messages ----------

  function onMessage(m) {
    if (m.t === 'state') {
      var first = !S;
      S = m;
      skew = m.now - new Date().getTime();
      setOffline(false);
      if (m.screen === null && !PREVIEW) { unpaired(); return; }
      if (m.screen) applyScreen(m.screen);
      if (m.app && m.app !== VERSION && !PREVIEW) maybeReload();
      render(true);
      if (first && !PREVIEW) soundCheck();
      return;
    }
    if (!S) return;
    if (m.t === 'patch') {
      if (m.v && S.v && m.v > S.v + 1) { try { ws.send(JSON.stringify({ t: 'sync' })); } catch (e) { /* closed */ } }
      if (m.v) S.v = m.v;
      if (m.now) skew = m.now - new Date().getTime();
      var changed = {};
      var keys = ['notes', 'reminders', 'photos', 'slides', 'slideSec', 'token', 'msg', 'strokes', 'board'];
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (m[k] === undefined) continue;
        if (k === 'token' && m.token && S.token && m.token.seq !== S.token.seq && m.token.call) { chime(); flashToken(); }
        if (k === 'msg' && m.msg && (!S.msg || S.msg.id !== m.msg.id)) chime();
        S[k] = m[k];
        changed[k] = true;
      }
      update(changed);
      return;
    }
    if (m.t === 'screen') { applyScreen(m.screen); render(true); return; }
    if (m.t === 'stroke') {
      if (m.v) S.v = m.v;
      var exists = false;
      for (var j = 0; j < S.strokes.length; j++) if (S.strokes[j].id === m.s.id) exists = true;
      if (!exists) S.strokes.push(m.s);
      delete inkLive[m.s.id];
      lastInk = new Date().getTime();
      inkActivity(m.s);
      return;
    }
    if (m.t === 'unstroke') {
      if (m.v) S.v = m.v;
      var keep = [];
      for (var q = 0; q < S.strokes.length; q++) if (S.strokes[q].id !== m.id) keep.push(S.strokes[q]);
      S.strokes = keep;
      delete inkLive[m.id];
      if (view.canvas) drawAll();
      return;
    }
    if (m.t === 'ink') {
      var live = inkLive[m.id];
      if (!live) live = inkLive[m.id] = { id: m.id, c: m.c, w: m.w, p: [] };
      var from = live.p.length;
      live.p = live.p.concat(m.p);
      lastInk = new Date().getTime();
      inkActivity(live, from);
      return;
    }
    if (m.t === 'reload') { location.reload(); return; }
    if (m.t === 'removed') { unpaired(); }
  }

  // A paired TV uses the language chosen for it on the phone; the preview uses the phone's language.
  function applyScreen(s) {
    screenInfo = s;
    if (!PREVIEW && s.lang) lang = pickLang(s.lang);
  }

  function maybeReload() {
    var last = 0;
    try { last = Number(sessionStorage.getItem('tk_tv_reload') || 0); } catch (e) { last = 0; }
    if (new Date().getTime() - last < 120000) return;
    try { sessionStorage.setItem('tk_tv_reload', String(new Date().getTime())); } catch (e) { /* no storage */ }
    setTimeout(function () { location.reload(); }, 3000);
  }

  // ---------- rendering ----------

  function stopAllTimers() {
    for (var k in timers) if (timers.hasOwnProperty(k)) { clearInterval(timers[k]); clearTimeout(timers[k]); }
    timers = {};
  }

  function render(full) {
    var m = screenInfo ? screenInfo.mode : 'board';
    if (full || m !== mode || !view.root) {
      mode = m;
      stopAllTimers();
      clear(root);
      view = {};
      if (mode === 'photos') layoutPhotos();
      else if (mode === 'slides') layoutSlides();
      else if (mode === 'token') layoutToken();
      else layoutBoard();
      timers.clock = setInterval(tick, 5000);
      tick();
    }
  }

  function update(c) {
    if (!view.root) { render(true); return; }
    if (c.board) { renderHead(); renderUpi(); }
    if (mode === 'board') {
      if (c.notes) renderNotes();
      if (c.reminders) renderReminders();
      if (c.photos || c.strokes) renderPanel(true);
    } else if (mode === 'photos') {
      if (c.photos) renderFullPhoto(true);
    } else if (mode === 'slides') {
      if (c.slides || c.slideSec || c.photos) { renderSlide(true); restartSlides(); }
      if (c.token) renderBand();
    } else if (mode === 'token') {
      if (c.token) renderToken();
    }
    if (c.msg) renderOverlay();
  }

  function base(cls) {
    var r = el('div', cls);
    r.style.position = 'absolute'; r.style.top = '0'; r.style.left = '0'; r.style.right = '0'; r.style.bottom = '0';
    root.appendChild(r);
    view.root = r;
    view.ov = el('div', '');
    view.banner = el('div', '');
    return r;
  }

  function clockBlock(cls) {
    var c = el('div', cls);
    view.time = el('div', 'clock-time', '');
    view.date = el('div', 'clock-date', '');
    c.appendChild(view.time);
    c.appendChild(view.date);
    return c;
  }

  function renderHead() {
    if (view.title) view.title.textContent = S.board.name;
  }

  function tick() {
    if (!S) return;
    var now = boardNow();
    var d = localDate(now);
    if (view.time) {
      var tt = timeText(d.getUTCHours(), d.getUTCMinutes());
      if (view.time.textContent !== tt) view.time.textContent = tt;
      var dd = DAYS[lang][d.getUTCDay()] + ', ' + d.getUTCDate() + ' ' + MONTHS[lang][d.getUTCMonth()];
      if (view.date.textContent !== dd) view.date.textContent = dd;
    }
    if (mode === 'board') {
      var key = ymd(d) + ' ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes());
      if (view.remKey !== key) { view.remKey = key; renderReminders(); }
      checkDue(d);
      renderPanel(false);
    }
    if (S.msg && S.msg.until && S.msg.until <= now && view.ovShown) renderOverlay();
  }

  // ----- board -----

  function layoutBoard() {
    var r = base('board-mode');
    var head = el('div', 'head');
    view.title = el('div', 'head-title', S.board.name);
    head.appendChild(view.title);
    head.appendChild(clockBlock('clock'));
    r.appendChild(head);
    var body = el('div', 'body');
    var left = el('div', 'left');
    view.rem = el('div', 'card');
    left.appendChild(view.rem);
    view.notes = el('div', 'notes');
    left.appendChild(view.notes);
    view.right = el('div', 'right');
    body.appendChild(left);
    body.appendChild(view.right);
    r.appendChild(body);
    r.appendChild(view.ov);
    r.appendChild(view.banner);
    view.notePage = 0;
    renderReminders();
    renderNotes();
    renderPanel(true);
    renderOverlay();
    timers.notes = setInterval(function () { view.notePage++; renderNotes(); }, 12000);
  }

  function todaysReminders(d) {
    var today = ymd(d);
    var nowMin = d.getUTCHours() * 60 + d.getUTCMinutes();
    var list = [];
    for (var i = 0; i < S.reminders.length; i++) {
      var r = S.reminders[i];
      if (r.date && r.date !== today) continue;
      var p = r.time.split(':');
      var at = Number(p[0]) * 60 + Number(p[1]);
      var state = r.done === today ? 'done' : (nowMin >= at && nowMin < at + 60 ? 'due' : (at > nowMin ? 'later' : 'past'));
      list.push({ r: r, at: at, state: state });
    }
    list.sort(function (a, b) { return a.at - b.at; });
    return list;
  }

  function renderReminders() {
    if (!view.rem) return;
    var d = localDate(boardNow());
    var list = todaysReminders(d);
    clear(view.rem);
    view.rem.appendChild(el('p', 'label', t('reminders')));
    var shown = [];
    for (var i = 0; i < list.length; i++) if (list[i].state === 'due') shown.push(list[i]);
    for (var j = 0; j < list.length; j++) if (list[j].state === 'later') shown.push(list[j]);
    shown = shown.slice(0, 3);
    if (!shown.length) { view.rem.appendChild(el('p', 'rem-none', S.reminders.length ? t('no_more_today') : t('no_reminders'))); return; }
    for (var k = 0; k < shown.length; k++) {
      var it = shown[k];
      var row = el('div', 'rem' + (it.state === 'due' ? ' due' : ''));
      var p = it.r.time.split(':');
      row.appendChild(el('span', 'rem-time', it.state === 'due' ? t('due_now') : timeText(Number(p[0]), Number(p[1]))));
      var tx = el('span', 'rem-text', it.r.text);
      tx.setAttribute('dir', 'auto');
      row.appendChild(tx);
      view.rem.appendChild(row);
    }
  }

  function checkDue(d) {
    var list = todaysReminders(d);
    var today = ymd(d);
    var nowMin = d.getUTCHours() * 60 + d.getUTCMinutes();
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      var key = it.r.id + today;
      if (it.state === 'due' && nowMin - it.at < 2 && !announced[key]) {
        announced[key] = true;
        chime();
        var p = it.r.time.split(':');
        showBanner(timeText(Number(p[0]), Number(p[1])) + '   ' + it.r.text);
      }
    }
  }

  // A reminder that falls due shows for a minute along the bottom; a big message on screen moves up to make room.
  function showBanner(text) {
    if (!view.banner || !view.root) return;
    var r = view.root;
    view.banner.className = 'banner';
    view.banner.textContent = text;
    view.banner.setAttribute('dir', 'auto');
    if (r.className.indexOf(' has-banner') < 0) r.className += ' has-banner';
    clearTimeout(timers.banner);
    timers.banner = setTimeout(function () {
      if (view.banner) { view.banner.className = ''; view.banner.textContent = ''; }
      r.className = r.className.replace(' has-banner', '');
    }, 60000);
  }

  function renderNotes() {
    if (!view.notes) return;
    clear(view.notes);
    var notes = S.notes;
    if (!notes.length) {
      if (!S.reminders.length && !S.photos.length) view.notes.appendChild(el('p', 'rem-none', t('empty_board')));
      return;
    }
    var per = 6;
    var pages = Math.ceil(notes.length / per);
    var page = view.notePage % pages;
    var slice = notes.slice(page * per, page * per + per);
    var rows = slice.length <= 2 ? 1 : slice.length <= 4 ? 2 : 3;
    // Heights in pixels, worked out here, because old TV browsers do not size percentages inside flex boxes.
    var unit = window.innerHeight / 100;
    var avail = view.notes.clientHeight - (pages > 1 ? 4 * unit : 0);
    clearTimeout(timers.notesAgain);
    if (avail < 10 * unit && (view.notesTries || 0) < 5) {
      view.notesTries = (view.notesTries || 0) + 1;
      timers.notesAgain = setTimeout(renderNotes, 400);
    } else if (avail >= 10 * unit) view.notesTries = 0;
    var cardH = Math.max(6 * unit, Math.floor(avail / rows - 1.6 * unit));
    for (var i = 0; i < slice.length; i++) {
      var n = slice[i];
      var card = el('div', 'note ' + n.color);
      card.style.height = cardH + 'px';
      if (slice.length === 1) card.style.width = 'calc(100% - 1.6vh)';
      var tx = el('div', 'note-text', n.text);
      tx.setAttribute('dir', 'auto');
      card.appendChild(tx);
      if (n.by) card.appendChild(el('div', 'note-by', t('by', { name: n.by })));
      view.notes.appendChild(card);
      fit(tx, rows === 1 ? 6 : rows === 2 ? 4.6 : 3.6, 2.2);
    }
    if (pages > 1) view.notes.appendChild(el('p', 'more', (page + 1) + ' / ' + pages));
  }

  function panelChoice() {
    var now = new Date().getTime();
    var hasStrokes = S.strokes.length > 0;
    var inking = now - lastInk < 60000;
    if (inking) return 'draw';
    if (S.photos.length) return 'photo';
    if (hasStrokes) return 'draw';
    return 'empty';
  }

  function renderPanel(force) {
    if (!view.right) return;
    var choice = panelChoice();
    if (!force && choice === view.panel) return;
    view.panel = choice;
    clear(view.right);
    view.canvas = null;
    clearInterval(timers.photo);
    if (choice === 'draw') {
      var c = el('canvas', 'draw');
      view.right.appendChild(c);
      view.right.appendChild(el('div', 'draw-tag', t('drawing')));
      view.canvas = c;
      sizeCanvas();
      drawAll();
    } else if (choice === 'photo') {
      view.phIdx = view.phIdx || 0;
      showPhoto(view.right, false);
      timers.photo = setInterval(function () { view.phIdx++; showPhoto(view.right, false); }, 12000);
    } else {
      view.right.appendChild(el('div', 'empty', t('empty_photos')));
    }
  }

  function showPhoto(box, full) {
    var ps = S.photos;
    if (!ps.length) { clear(box); box.appendChild(el('div', 'empty', t('empty_photos'))); return; }
    var p = ps[view.phIdx % ps.length];
    var img = new Image();
    img.onload = function () {
      var holder = el('div', 'ph');
      var bg = el('img', 'ph-bg');
      bg.src = p.url; bg.alt = '';
      holder.appendChild(bg);
      img.alt = p.cap || '';
      holder.appendChild(img);
      if (p.cap) { var cap = el('div', 'cap', p.cap); cap.setAttribute('dir', 'auto'); holder.appendChild(cap); }
      var old = box.querySelectorAll('.ph, .empty');
      box.appendChild(holder);
      for (var i = 0; i < old.length; i++) if (old[i].parentNode === box) box.removeChild(old[i]);
      var next = ps[(view.phIdx + 1) % ps.length];
      if (next && next.url !== p.url) { var pre = new Image(); pre.src = next.url; }
    };
    img.onerror = function () { /* keep the last photo on screen */ };
    img.src = p.url;
  }

  // drawing on the TV: the 1600 x 900 board, centred in the panel
  function sizeCanvas() {
    var c = view.canvas;
    if (!c) return;
    var w = c.clientWidth || view.right.clientWidth, h = c.clientHeight || view.right.clientHeight;
    c.width = Math.max(1, w);
    c.height = Math.max(1, h);
    var s = Math.min(w / 1600, h / 900);
    view.dscale = s;
    view.dx = (w - 1600 * s) / 2;
    view.dy = (h - 900 * s) / 2;
  }
  function strokeOn(ctx, s, from) {
    var k = view.dscale, ox = view.dx, oy = view.dy, p = s.p;
    ctx.strokeStyle = s.c; ctx.fillStyle = s.c;
    ctx.lineWidth = Math.max(1, s.w * k); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (p.length === 2) { ctx.beginPath(); ctx.arc(ox + p[0] * k, oy + p[1] * k, Math.max(1, s.w * k / 2), 0, Math.PI * 2); ctx.fill(); return; }
    var i = Math.max(0, (from || 0) - 2);
    ctx.beginPath();
    ctx.moveTo(ox + p[i] * k, oy + p[i + 1] * k);
    for (i += 2; i < p.length; i += 2) ctx.lineTo(ox + p[i] * k, oy + p[i + 1] * k);
    ctx.stroke();
  }
  function drawAll() {
    var c = view.canvas;
    if (!c) return;
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.strokeStyle = 'rgba(243,239,228,.08)';
    ctx.lineWidth = 2;
    ctx.strokeRect(view.dx + 1, view.dy + 1, 1600 * view.dscale - 2, 900 * view.dscale - 2);
    for (var i = 0; i < S.strokes.length; i++) strokeOn(ctx, S.strokes[i]);
    for (var k in inkLive) if (inkLive.hasOwnProperty(k)) strokeOn(ctx, inkLive[k]);
  }
  function inkActivity(s, from) {
    if (mode !== 'board') return;
    if (view.panel !== 'draw') { renderPanel(true); return; }
    if (view.canvas) strokeOn(view.canvas.getContext('2d'), s, from);
  }

  // ----- photos only -----

  function layoutPhotos() {
    var r = base('photos-mode');
    view.full = el('div', 'full');
    r.appendChild(view.full);
    r.appendChild(clockBlock('corner-clock'));
    r.appendChild(view.ov);
    view.phIdx = 0;
    renderFullPhoto(true);
    renderOverlay();
    timers.photo = setInterval(function () { view.phIdx++; renderFullPhoto(false); }, 12000);
  }
  function renderFullPhoto() { showPhoto(view.full, true); }

  // ----- slides -----

  function activeSlides() {
    var out = [];
    for (var i = 0; i < S.slides.length; i++) if (S.slides[i].on !== false) out.push(S.slides[i]);
    return out;
  }
  function photoUrl(id) {
    for (var i = 0; i < S.photos.length; i++) if (S.photos[i].id === id) return S.photos[i].url;
    return '';
  }

  function layoutSlides() {
    var opts = screenInfo && screenInfo.opts ? screenInfo.opts : { token: true, upi: true };
    var r = base('slides-mode' + (opts.token !== false ? ' with-band' : ''));
    view.slideBox = el('div', '');
    r.appendChild(view.slideBox);
    if (opts.token !== false) { view.band = el('div', 'band'); r.appendChild(view.band); }
    view.upiBox = el('div', '');
    r.appendChild(view.upiBox);
    r.appendChild(view.ov);
    view.slIdx = 0;
    renderUpi();
    renderSlide(true);
    renderBand();
    renderOverlay();
    restartSlides();
  }
  function restartSlides() {
    clearInterval(timers.slides);
    var sec = Math.max(4, Math.min(60, Number(S.slideSec) || 8));
    timers.slides = setInterval(function () { view.slIdx++; renderSlide(false); }, sec * 1000);
  }
  function renderSlide() {
    if (!view.slideBox) return;
    var list = activeSlides();
    clear(view.slideBox);
    if (!list.length) {
      var e = el('div', 'slide sl-slate');
      e.appendChild(el('div', 'empty', t('empty_slides')));
      view.slideBox.appendChild(e);
      return;
    }
    var idx = view.slIdx % list.length;
    var s = list[idx];
    var box = el('div', 'slide sl-' + (s.color || 'slate'));
    var url = s.photo ? photoUrl(s.photo) : '';
    if (url) {
      var ph = el('div', 'slide-photo');
      var img = el('img', '');
      img.src = url; img.alt = '';
      ph.appendChild(img);
      box.appendChild(ph);
    }
    var tx = el('div', 'slide-text');
    var title = el('h1', 'slide-title', s.title);
    title.setAttribute('dir', 'auto');
    tx.appendChild(title);
    if (s.price) { var pr = el('p', 'slide-price', s.price); pr.setAttribute('dir', 'auto'); tx.appendChild(pr); }
    if (s.body) { var bd = el('p', 'slide-body', s.body); bd.setAttribute('dir', 'auto'); tx.appendChild(bd); }
    box.appendChild(tx);
    if (list.length > 1) {
      var dots = el('div', 'dots');
      for (var i = 0; i < list.length && i < 30; i++) dots.appendChild(el('span', i === idx ? 'on' : ''));
      box.appendChild(dots);
    }
    if (view.upiShown) tx.style.paddingRight = '32vh';
    view.slideBox.appendChild(box);
    fit(title, url ? 9 : 12, 4.5);
    if (s.body) fit(tx.querySelector('.slide-body'), 4.6, 2.6);
  }
  function renderBand() {
    if (!view.band) return;
    clear(view.band);
    var tk = S.token;
    view.band.appendChild(el('span', 'band-label', (tk.label ? tk.label + ' · ' : '') + t('now_serving')));
    view.band.appendChild(el('span', 'band-n' + (tk.n > 0 ? '' : ' wait'), tk.n > 0 ? String(tk.n) : t('not_started')));
  }

  function renderUpi() {
    if (!view.upiBox) return;
    clear(view.upiBox);
    view.upiShown = false;
    var opts = screenInfo && screenInfo.opts ? screenInfo.opts : { upi: true };
    var u = S.board.upi;
    if (opts.upi === false || !u || !u.qr) { if (view.root) view.root.className = view.root.className.replace(' with-upi', ''); return; }
    var card = el('div', 'upi');
    card.appendChild(el('p', 'upi-title', u.sample ? t('sample_qr') : t('pay_upi')));
    card.appendChild(svgQr(u.qr));
    if (!u.sample) {
      card.appendChild(el('p', 'upi-id', u.id));
      if (u.name) { var nm = el('p', 'upi-name', u.name); nm.setAttribute('dir', 'auto'); card.appendChild(nm); }
    }
    view.upiBox.appendChild(card);
    view.upiShown = true;
    if (mode === 'token' && view.root && view.root.className.indexOf('with-upi') < 0) view.root.className += ' with-upi';
  }

  // ----- token -----

  function layoutToken() {
    var r = base('token-mode');
    view.token = el('div', 'token');
    view.token.setAttribute('aria-live', 'polite');
    r.appendChild(view.token);
    view.upiBox = el('div', '');
    r.appendChild(view.upiBox);
    r.appendChild(view.ov);
    renderUpi();
    renderToken();
    renderOverlay();
  }
  function renderToken() {
    if (!view.token) return;
    clear(view.token);
    var tk = S.token;
    if (tk.label) { var l = el('p', 'token-label', tk.label); l.setAttribute('dir', 'auto'); view.token.appendChild(l); }
    view.token.appendChild(el('p', 'token-now', t('now_serving')));
    if (tk.n > 0) {
      view.token.appendChild(el('p', 'token-n' + (String(tk.n).length > 3 ? ' small' : ''), String(tk.n)));
      if (tk.at) view.token.appendChild(el('p', 'token-at', t('called_at', { time: timeOf(tk.at) })));
    } else {
      view.token.appendChild(el('p', 'token-wait', t('not_started')));
    }
  }
  function flashToken() {
    var target = mode === 'token' ? view.root : view.band;
    if (!target) return;
    target.className = target.className.replace(' flash', '');
    void target.offsetWidth;
    target.className += ' flash';
    setTimeout(function () { if (target) target.className = target.className.replace(' flash', ''); }, 2600);
  }

  // ----- big message and AI answer -----

  function renderOverlay() {
    if (!view.ov) return;
    var m = S.msg;
    var now = boardNow();
    clear(view.ov);
    view.ov.className = '';
    view.ovShown = false;
    if (view.root) view.root.className = view.root.className.replace(' with-msg', '');
    if (!m || (m.until && m.until <= now)) return;
    // In a shop, a message sits above the slides or the token number instead of covering them.
    var top = (mode === 'slides' || mode === 'token') && m.kind !== 'ai';
    view.ov.className = top ? 'ov ov-top' : 'ov';
    if (top && view.root) view.root.className += ' with-msg';
    view.ovShown = true;
    var card;
    if (m.kind === 'ai') {
      card = el('div', 'ov-card ov-ai');
      var title = el('p', 'ov-title', m.title || m.q);
      title.setAttribute('dir', 'auto');
      card.appendChild(title);
      var ul = el('ul', 'ov-lines');
      for (var i = 0; i < m.lines.length; i++) { var li = el('li', '', m.lines[i]); li.setAttribute('dir', 'auto'); ul.appendChild(li); }
      card.appendChild(ul);
      card.appendChild(el('p', 'ov-meta', t('ai_note')));
      view.ov.appendChild(card);
      fit(ul, 5.4, 2.6);
    } else {
      card = el('div', 'ov-card ov-msg');
      var tx = el('div', 'ov-text', m.text);
      tx.setAttribute('dir', 'auto');
      card.appendChild(tx);
      var meta = (m.by ? t('from', { name: m.by }) : '') + (m.until ? (m.by ? ' · ' : '') + t('until', { time: timeOf(m.until) }) : '');
      if (meta) card.appendChild(el('p', 'ov-meta', meta));
      view.ov.appendChild(card);
      fit(tx, top ? 10 : 14, 3);
    }
  }

  // Shrink text until it fits its box (binary search on the font size in vh). Long words are measured
  // unbroken so a big title shrinks before it splits a word; letters that poke out of a tight line
  // (descenders, matras) are allowed a little room so they do not count as overflow.
  function fit(e, maxVh, minVh) {
    if (!e) return;
    var ow = e.style.overflowWrap, ww = e.style.wordWrap;
    e.style.overflowWrap = 'normal';
    e.style.wordWrap = 'normal';
    var unit = window.innerHeight / 100;
    function fits(vh) {
      e.style.fontSize = vh + 'vh';
      var px = vh * unit;
      var lh = parseFloat(window.getComputedStyle(e).lineHeight);
      var ratio = lh > 0 && px > 0 ? lh / px : 1.3;
      var room = Math.max(2, Math.ceil((1.32 - ratio) * px)) + 1;
      return e.scrollHeight <= e.clientHeight + room && e.scrollWidth <= e.clientWidth + 2;
    }
    var best = minVh;
    if (fits(maxVh)) best = maxVh;
    else {
      var lo = minVh, hi = maxVh;
      for (var i = 0; i < 7; i++) {
        var mid = (lo + hi) / 2;
        if (fits(mid)) { best = mid; lo = mid; } else hi = mid;
      }
    }
    e.style.fontSize = best + 'vh';
    e.style.overflowWrap = ow;
    e.style.wordWrap = ww;
  }

  window.addEventListener('resize', function () {
    if (!S) return;
    clearTimeout(timers.resize);
    timers.resize = setTimeout(function () { render(true); }, 300);
  });

  // ---------- sound ----------

  var audio = null;
  function audioCtx() {
    if (audio) return audio;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { audio = new AC(); } catch (e) { audio = null; }
    return audio;
  }
  function soundWanted() { return !PREVIEW && !soundOff && screenInfo && screenInfo.opts && screenInfo.opts.sound !== false; }
  function soundCheck() {
    if (!soundWanted()) return;
    var ctx = audioCtx();
    if (ctx && ctx.state === 'suspended') showHint(t('press_ok_sound'));
    else showHint(t('menu_hint'), 8000);
  }
  function tone(ctx, f, at, dur) {
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.6, at + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(at);
    o.stop(at + dur + 0.05);
  }
  function chime() {
    if (!soundWanted()) return;
    var ctx = audioCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) { /* needs a key press */ } showHint(t('press_ok_sound')); }
    try {
      var now = ctx.currentTime + 0.05;
      tone(ctx, 880, now, 0.5);
      tone(ctx, 659, now + 0.55, 0.8);
    } catch (e) { /* audio not available */ }
  }
  function unlockAudio() {
    var ctx = audioCtx();
    if (ctx && ctx.state === 'suspended') {
      try { ctx.resume(); } catch (e) { /* ignore */ }
      hideHint();
      return true;
    }
    return false;
  }

  // ---------- remote control menu ----------

  var menuOpen = false;
  function openMenu(confirmDisconnect) {
    if (PREVIEW) return;
    var m = $('menu');
    clear(m);
    var box = el('div', 'menu-box');
    var buttons = [];
    function addBtn(text, fn, cls) {
      var b = el('button', 'menu-btn' + (cls ? ' ' + cls : ''), text);
      b.setAttribute('type', 'button');
      b.onclick = fn;
      box.appendChild(b);
      buttons.push(b);
    }
    if (confirmDisconnect) {
      box.appendChild(el('h2', '', t('menu_disconnect')));
      box.appendChild(el('p', '', t('disconnect_q', { name: S && S.board ? S.board.name : '' })));
      addBtn(t('no'), function () { openMenu(false); });
      addBtn(t('yes_disconnect'), function () {
        closeMenu();
        xhr('POST', '/api/tv/forget', {}, function () { unpaired(); });
      }, 'danger');
    } else {
      box.appendChild(el('h2', '', t('menu_title')));
      if (!navigator.wakeLock) box.appendChild(el('p', '', t('sleep_tip')));
      addBtn(t('menu_close'), closeMenu);
      addBtn(t('menu_full'), function () { fullScreen(); closeMenu(); });
      addBtn(soundOff ? t('menu_sound_on') : t('menu_sound_off'), function () {
        soundOff = !soundOff;
        try { localStorage.setItem('tk_tv_sound', soundOff ? 'off' : 'on'); } catch (e) { /* no storage */ }
        if (!soundOff) { unlockAudio(); chime(); }
        openMenu(false);
      });
      if (S && !PREVIEW && screenInfo) addBtn(t('menu_disconnect'), function () { openMenu(true); }, 'danger');
    }
    m.appendChild(box);
    m.hidden = false;
    menuOpen = true;
    if (buttons[0]) buttons[0].focus();
  }
  function closeMenu() { $('menu').hidden = true; menuOpen = false; }
  function fullScreen() {
    var d = document.documentElement;
    var fn = d.requestFullscreen || d.webkitRequestFullscreen || d.webkitRequestFullScreen || d.mozRequestFullScreen || d.msRequestFullscreen;
    if (fn) { try { fn.call(d); } catch (e) { /* not allowed */ } }
  }
  function moveFocus(dir) {
    var scope = menuOpen ? $('menu') : root;
    var list = scope.querySelectorAll('button');
    if (!list.length) return;
    var i = -1;
    for (var k = 0; k < list.length; k++) if (list[k] === document.activeElement) i = k;
    i = i < 0 ? 0 : (i + dir + list.length) % list.length;
    list[i].focus();
  }

  document.addEventListener('keydown', function (e) {
    var k = e.keyCode;
    unlockAudio();
    if (PREVIEW) return;
    var isBack = k === 27 || k === 8 || k === 461 || k === 10009 || k === 4;
    if (menuOpen) {
      if (isBack) { e.preventDefault(); closeMenu(); return; }
      if (k === 38 || k === 37) { e.preventDefault(); moveFocus(-1); return; }
      if (k === 40 || k === 39) { e.preventDefault(); moveFocus(1); return; }
      return;
    }
    if (pair) {
      if (k === 37 || k === 38) { e.preventDefault(); moveFocus(-1); }
      if (k === 39 || k === 40) { e.preventDefault(); moveFocus(1); }
      return;
    }
    if (S && (k === 13 || k === 32 || k === 93 || k === 18 || k === 10133)) { e.preventDefault(); openMenu(false); }
  });
  document.addEventListener('click', function (e) {
    unlockAudio();
    if (PREVIEW || menuOpen || pair || !S) return;
    if (e.target && e.target.tagName === 'BUTTON') return;
    openMenu(false);
  });

  // ---------- keep the screen on, and move it a little against burn-in ----------

  var wakeLock = null;
  function wake() {
    if (PREVIEW || !navigator.wakeLock || !navigator.wakeLock.request) return;
    try {
      navigator.wakeLock.request('screen').then(function (l) { wakeLock = l; }, function () { /* not allowed */ });
    } catch (e) { /* not supported */ }
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') {
      wake();
      if (!pair && (!ws || ws.readyState > 1)) { backoff = 1000; connect(); }
    }
  });
  if (!PREVIEW) {
    wake();
    var shifts = [[0, 0], [0.4, 0.3], [-0.3, 0.4], [0.3, -0.4], [-0.4, -0.3]];
    var shiftAt = 0;
    setInterval(function () {
      shiftAt = (shiftAt + 1) % shifts.length;
      var s = 'translate(' + shifts[shiftAt][0] + 'vw,' + shifts[shiftAt][1] + 'vh)';
      root.style.webkitTransform = s;
      root.style.transform = s;
    }, 180000);
  }

  boot();
})();
