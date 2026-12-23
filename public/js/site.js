/* Landing, help and 404 pages: language switch and the TV shortcut. Plain ES5. */
(function () {
  'use strict';
  // A TV browser opening the home page goes straight to the TV screen.
  if (document.body.getAttribute('data-page') === 'home' && /SMART-TV|SmartTV|Tizen|Web0S|webOS|NetCast|BRAVIA|AFT[A-Z0-9]|CrKey|Android TV|GoogleTV|HbbTV|VIDAA|Opera TV/i.test(navigator.userAgent)) {
    location.replace('/tv');
    return;
  }
  var W = {
    en: {
      nav_signin: 'Sign in', nav_help: 'Help',
      h1: 'Turn your TV into a notice board', sub: 'Run it from your phone. Notes, reminders and photos at home. Offers, token numbers and your UPI QR in your shop.',
      demo: 'Try the demo', create: 'Create your board', free: 'Free. Nothing to install on the TV.',
      how: 'How it works',
      s1: 'On the TV, open the web browser and go to', s2: 'The TV shows 6 numbers. Type them on your phone.', s3: 'Change what the TV shows from your phone, any time.',
      home_h: 'At home', home_1: 'Big messages like "Dinner is ready"', home_2: 'Reminders like "BP tablet at 9 pm", with a chime',
      home_3: 'Notes and family photos', home_4: 'Draw together from several phones', home_5: 'Ask a question and see the answer in big letters',
      shop_h: 'In shops and clinics', shop_1: 'Menu, offers and opening hours as slides', shop_2: 'Token number with a Next button and a chime',
      shop_3: 'Your UPI QR on the screen. Customers pay you directly.', shop_4: 'Several TVs and several staff phones',
      works_h: 'What you need', works_1: 'A smart TV with a web browser, like Samsung or LG', works_2: 'Or a Fire TV Stick, with Silk Browser',
      works_3: 'Or a laptop or old tablet connected to the TV', works_help: 'TV has no browser? See your options',
      private_h: 'Private and free', private_1: 'No ads. Only the people you invite can see or change your board.',
      private_2: 'Works in English, Hindi and Gujarati, on cheap phones and slow internet.',
      foot_help: 'Help and TV setup', foot_demo: 'Try the demo',
      lost: 'This page does not exist.', lost_home: 'Go to the home page',
      mock_family: 'Sharma family', mock_time: '9:00 pm', mock_rem: 'Reminders', mock_due: 'Now: BP tablet for Dadi', mock_rem2: '9:30 pm: Lock the door',
      mock_note: 'Milk, bread and eggs', mock_title: 'Show a message on the TV', mock_input: 'Dinner is ready', mock_btn: 'Show on TV',
      help_h1: 'Help', help_sub: 'Setting up your TV, sound, payments and privacy.'
    },
    hi: {
      nav_signin: 'साइन इन', nav_help: 'मदद',
      h1: 'अपने टीवी को नोटिस बोर्ड बनाइए', sub: 'इसे अपने फ़ोन से चलाएं। घर पर नोट, रिमाइंडर और फ़ोटो। दुकान में ऑफ़र, टोकन नंबर और आपका UPI QR।',
      demo: 'डेमो देखें', create: 'अपना बोर्ड बनाएं', free: 'मुफ़्त। टीवी पर कुछ इंस्टॉल नहीं करना।',
      how: 'यह कैसे काम करता है',
      s1: 'टीवी पर वेब ब्राउज़र खोलें और यह पता डालें', s2: 'टीवी पर 6 अंक दिखेंगे। उन्हें अपने फ़ोन पर डालें।', s3: 'टीवी पर क्या दिखे, यह कभी भी अपने फ़ोन से बदलें।',
      home_h: 'घर पर', home_1: 'बड़े मैसेज, जैसे "खाना तैयार है"', home_2: 'रिमाइंडर, जैसे "रात 9 बजे BP की गोली", घंटी के साथ',
      home_3: 'नोट और परिवार की फ़ोटो', home_4: 'कई फ़ोन से मिलकर ड्रॉ करें', home_5: 'सवाल पूछें और जवाब बड़े अक्षरों में देखें',
      shop_h: 'दुकान और क्लिनिक में', shop_1: 'मेन्यू, ऑफ़र और खुलने का समय, स्लाइड में', shop_2: 'टोकन नंबर, "अगला" बटन और घंटी के साथ',
      shop_3: 'स्क्रीन पर आपका UPI QR। ग्राहक सीधे आपको पैसे भेजते हैं।', shop_4: 'कई टीवी और स्टाफ़ के कई फ़ोन',
      works_h: 'क्या चाहिए', works_1: 'वेब ब्राउज़र वाला स्मार्ट टीवी, जैसे Samsung या LG', works_2: 'या Fire TV Stick, Silk Browser के साथ',
      works_3: 'या टीवी से जुड़ा लैपटॉप या पुराना टैबलेट', works_help: 'टीवी में ब्राउज़र नहीं है? आपके विकल्प देखें',
      private_h: 'निजी और मुफ़्त', private_1: 'कोई विज्ञापन नहीं। आपका बोर्ड सिर्फ़ वही लोग देख या बदल सकते हैं जिन्हें आप बुलाते हैं।',
      private_2: 'अंग्रेज़ी, हिंदी और गुजराती में, सस्ते फ़ोन और धीमे इंटरनेट पर भी चलता है।',
      foot_help: 'मदद और टीवी सेटअप', foot_demo: 'डेमो देखें',
      lost: 'यह पेज मौजूद नहीं है।', lost_home: 'होम पेज पर जाएं',
      mock_family: 'शर्मा परिवार', mock_time: 'रात 9:00', mock_rem: 'रिमाइंडर', mock_due: 'अभी: दादी की BP की गोली', mock_rem2: 'रात 9:30: दरवाज़ा बंद करें',
      mock_note: 'दूध, ब्रेड और अंडे', mock_title: 'टीवी पर मैसेज दिखाएं', mock_input: 'खाना तैयार है', mock_btn: 'टीवी पर दिखाएं',
      help_h1: 'मदद', help_sub: 'टीवी सेट करना, आवाज़, पेमेंट और निजता।'
    },
    gu: {
      nav_signin: 'સાઇન ઇન', nav_help: 'મદદ',
      h1: 'તમારા ટીવીને નોટિસ બોર્ડ બનાવો', sub: 'તેને તમારા ફોનથી ચલાવો. ઘરે નોંધ, રિમાઇન્ડર અને ફોટા. દુકાનમાં ઑફર, ટોકન નંબર અને તમારો UPI QR.',
      demo: 'ડેમો જુઓ', create: 'તમારું બોર્ડ બનાવો', free: 'મફત. ટીવી પર કંઈ ઇન્સ્ટોલ કરવાનું નથી.',
      how: 'આ કેવી રીતે ચાલે છે',
      s1: 'ટીવી પર વેબ બ્રાઉઝર ખોલો અને આ સરનામું નાખો', s2: 'ટીવી પર 6 આંકડા દેખાશે. તેને તમારા ફોન પર નાખો.', s3: 'ટીવી પર શું દેખાય, તે ગમે ત્યારે તમારા ફોનથી બદલો.',
      home_h: 'ઘરે', home_1: 'મોટા મેસેજ, જેમ કે "જમવાનું તૈયાર છે"', home_2: 'રિમાઇન્ડર, જેમ કે "રાત્રે 9 વાગ્યે BP ની ગોળી", ઘંટડી સાથે',
      home_3: 'નોંધ અને પરિવારના ફોટા', home_4: 'ઘણા ફોનથી સાથે મળીને દોરો', home_5: 'સવાલ પૂછો અને જવાબ મોટા અક્ષરે જુઓ',
      shop_h: 'દુકાન અને ક્લિનિકમાં', shop_1: 'મેનુ, ઑફર અને ખૂલવાનો સમય, સ્લાઇડમાં', shop_2: 'ટોકન નંબર, "આગળ" બટન અને ઘંટડી સાથે',
      shop_3: 'સ્ક્રીન પર તમારો UPI QR. ગ્રાહકો સીધા તમને પૈસા મોકલે છે.', shop_4: 'ઘણાં ટીવી અને સ્ટાફના ઘણા ફોન',
      works_h: 'શું જોઈએ', works_1: 'વેબ બ્રાઉઝરવાળું સ્માર્ટ ટીવી, જેમ કે Samsung કે LG', works_2: 'અથવા Fire TV Stick, Silk Browser સાથે',
      works_3: 'અથવા ટીવી સાથે જોડેલું લૅપટૉપ કે જૂનું ટૅબ્લેટ', works_help: 'ટીવીમાં બ્રાઉઝર નથી? તમારા વિકલ્પ જુઓ',
      private_h: 'ખાનગી અને મફત', private_1: 'કોઈ જાહેરાત નહીં. તમારું બોર્ડ ફક્ત તમે બોલાવો તે લોકો જ જોઈ કે બદલી શકે.',
      private_2: 'અંગ્રેજી, હિંદી અને ગુજરાતીમાં, સસ્તા ફોન અને ધીમા ઇન્ટરનેટ પર પણ ચાલે છે.',
      foot_help: 'મદદ અને ટીવી સેટઅપ', foot_demo: 'ડેમો જુઓ',
      lost: 'આ પેજ નથી.', lost_home: 'હોમ પેજ પર જાઓ',
      mock_family: 'શર્મા પરિવાર', mock_time: 'રાત્રે 9:00', mock_rem: 'રિમાઇન્ડર', mock_due: 'અત્યારે: દાદીની BP ની ગોળી', mock_rem2: 'રાત્રે 9:30: દરવાજો બંધ કરો',
      mock_note: 'દૂધ, બ્રેડ અને ઈંડાં', mock_title: 'ટીવી પર મેસેજ બતાવો', mock_input: 'જમવાનું તૈયાર છે', mock_btn: 'ટીવી પર બતાવો',
      help_h1: 'મદદ', help_sub: 'ટીવી સેટ કરવું, અવાજ, પેમેન્ટ અને ખાનગીપણું.'
    }
  };
  var lang = 'en';
  try { lang = localStorage.getItem('tk_lang') || ''; } catch (e) { lang = ''; }
  if (!W[lang]) lang = W[(navigator.language || 'en').slice(0, 2)] ? (navigator.language || 'en').slice(0, 2) : 'en';

  function apply() {
    document.documentElement.lang = lang;
    var nodes = document.querySelectorAll('[data-t]');
    for (var i = 0; i < nodes.length; i++) {
      var k = nodes[i].getAttribute('data-t');
      if (W[lang][k]) nodes[i].textContent = W[lang][k];
    }
    // Help sections carry all three languages; show the chosen one.
    var blocks = document.querySelectorAll('[data-lang]');
    for (var j = 0; j < blocks.length; j++) blocks[j].hidden = blocks[j].getAttribute('data-lang') !== lang;
    var sel = document.getElementById('lang');
    if (sel) sel.value = lang;
  }
  var sel = document.getElementById('lang');
  if (sel) {
    sel.addEventListener('change', function () {
      lang = W[sel.value] ? sel.value : 'en';
      try { localStorage.setItem('tk_lang', lang); } catch (e) { /* private mode */ }
      apply();
    });
  }
  var host = document.querySelectorAll('[data-host]');
  for (var k = 0; k < host.length; k++) host[k].textContent = location.host + host[k].getAttribute('data-host');
  apply();
})();
