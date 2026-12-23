/* Takhti words in English, Hindi and Gujarati, plus date and time formats. Plain ES2017. */
(function () {
  'use strict';
  var en = {
    brand: 'Takhti', skip: 'Skip to content', lang_label: 'Language', loading: 'Loading…',
    save: 'Save', cancel: 'Cancel', delete: 'Delete', remove: 'Remove', edit: 'Edit', add: 'Add', close: 'Close',
    back: 'Back', copy: 'Copy', copied: 'Copied', share_whatsapp: 'Share on WhatsApp', show_more: 'Show more',
    retry: 'Try again', saving: 'Saving…', saved: 'Saved', added: 'Added', removed: 'Removed', optional: 'optional',
    offline: 'You are offline. Changes will not be saved until you are back online.',
    err_network: 'Could not reach the server. Check your internet and try again.',
    err_generic: 'Something went wrong. Please try again.', live: 'Live', reconnecting: 'Reconnecting…',
    show: 'Show', hide: 'Hide', yes: 'Yes', menu: 'Menu',

    hero_title: 'Turn your TV into a notice board',
    hero_sub: 'Run it from your phone. Notes, reminders and photos at home. Offers, token numbers and your UPI QR in your shop.',
    try_demo: 'Try the demo', create_board: 'Create your board', sign_in: 'Sign in', sign_up: 'Create account',
    sign_out: 'Sign out', welcome_title: 'Run your TV from your phone',
    welcome_sub: 'Sign in or create a free account. Or try the demo first, no account needed.',
    code_title: 'Connect a TV', code_help: 'Is your TV showing 6 numbers? Type them here.', btn_continue: 'Continue',
    name: 'Your name', email: 'Email', password: 'Password', password_hint: 'At least 8 characters',
    board_name: 'Board name', board_name_hint: 'Like "Sharma family" or "Asha Clinic"', board_for: 'This board is for',
    kind_home: 'Home', kind_shop: 'Shop or clinic', have_account: 'Already have an account?', no_account: 'New here?',
    forgot: 'Forgot password?', reset_title: 'Reset your password',
    reset_help: 'Use the recovery code you saved when you made your account.', recovery_code: 'Recovery code',
    new_password: 'New password', reset_btn: 'Set new password', recovery_title: 'Save your recovery code',
    recovery_help: 'If you forget your password, this code is the only way back in. We cannot email you. Write it down or take a screenshot.',
    recovery_saved: 'I have saved it', signup_title: 'Create your account', signin_title: 'Sign in',
    signup_board_title: 'Your first board',

    your_boards: 'Your boards', new_board: 'New board', demo_tag: 'Demo', role_owner: 'Owner', role_member: 'Member', open: 'Open',
    no_boards: 'You are not in any board yet. Make one, or ask for an invite link.', create: 'Create board',
    home_board: 'Home board', shop_board: 'Shop board',

    tab_board: 'Board', tab_draw: 'Draw', tab_token: 'Token', tab_slides: 'Slides', tab_tvs: 'TVs', tab_settings: 'Settings',
    preview_show: 'Show TV preview', preview_hide: 'Hide TV preview', preview_label: 'TV preview', preview_as: 'Preview as',

    demo_banner: 'Demo board. Only you can see it, and it is deleted after 24 hours.',
    demo_again: 'Start again', demo_own: 'Make my own board', demo_for: 'Show the demo for', demo_reset_done: 'The demo is back to the start',
    demo_starting: 'Opening the demo…',

    msg_title: 'Show a message on the TV', msg_label: 'Message', msg_ph: 'Dinner is ready', msg_for: 'Show for',
    min1: '1 minute', min5: '5 minutes', min15: '15 minutes', hour1: '1 hour', hour4: '4 hours',
    until_removed: 'Until I remove it', msg_show: 'Show on TV', msg_now: 'On the TV now', msg_until: 'Until {time}',
    msg_remove: 'Remove from TV', msg_shown: 'The message is on the TV', msg_gone: 'Message removed from the TV',

    ask_title: 'Ask', ask_label: 'Your question', ask_ph: 'Like: steps to make poha', ask_show: 'Show the answer on the TV',
    ask_btn: 'Ask', asking: 'Asking…', ask_left: '{n} questions left today for this board',
    ask_note: 'Answers come from AI and can be wrong. Check before you rely on them.',
    ask_unsure: 'Could not answer that. Try asking in a different way.', ask_on_tv: 'The answer is on the TV.',

    rem_title: 'Reminders', rem_add: 'Add reminder', rem_text: 'What to remember', rem_ph: 'BP tablet', rem_time: 'Time',
    rem_repeat: 'Repeat', rem_daily: 'Every day', rem_once: 'Only on one date', rem_date: 'Date', rem_done: 'Mark done',
    rem_undone: 'Undo', rem_empty: 'No reminders yet. Add one, like "BP tablet at 9 pm".', rem_on: 'On {date}',
    rem_done_badge: 'Done today',

    notes_title: 'Notes', note_add: 'Add note', note_text: 'Note', note_ph: 'Milk, bread and eggs', note_color: 'Colour',
    color_yellow: 'Yellow', color_green: 'Green', color_blue: 'Blue', color_pink: 'Pink', color_white: 'White',
    notes_empty: 'No notes yet. Notes show on TVs set to Notes and photos.', by: 'by {name}',

    photos_title: 'Photos', photo_add: 'Add photo', photo_choose: 'Choose a photo', photo_caption: 'Caption',
    photo_uploading: 'Uploading…', photos_empty: 'No photos yet. Photos show on TVs set to Notes and photos or Photos only.', photo_count: '{n} of {max} photos',
    photo_delete_q: 'Delete this photo from the board and all TVs?', photo_read_fail: 'This file could not be opened as a picture.',
    photo_sample: 'Sample picture',

    draw_title: 'Draw', draw_help: 'Draw with your finger. It shows on the TV as you draw.', draw_color: 'Colour',
    draw_size: 'Size', size_thin: 'Thin', size_medium: 'Medium', size_thick: 'Thick', undo: 'Undo', clear_all: 'Clear all',
    clear_q: 'Clear the whole drawing for everyone?', draw_full: 'The drawing is full. Clear it to keep drawing.',
    ink_white: 'White', ink_yellow: 'Yellow', ink_red: 'Red', ink_blue: 'Blue', ink_green: 'Green', ink_orange: 'Orange',
    draw_tv_note: 'TVs set to Notes and photos show the drawing while someone draws.', draw_canvas: 'Drawing area',

    token_title: 'Token number', now_serving: 'Now serving', next: 'Next', call_again: 'Call again', back_one: 'Back one',
    set_number: 'Set a number', set: 'Set', start_over: 'Start over', start_over_q: 'Start the token numbers again from 0?',
    token_label: 'Name on the TV', token_label_ph: 'Like Counter 1 or Dr. Mehta', called_at: 'Called at {time}',
    not_started: 'Not started', token_help: 'Each Next and Call again plays a chime on TVs that have sound on.',

    slides_title: 'Slides', slide_add: 'Add slide', slide_edit: 'Edit slide', slide_title_f: 'Title', slide_title_ph: 'Masala dosa',
    slide_price: 'Price', slide_price_ph: '₹80', slide_body: 'Details', slide_body_ph: 'With sambar and two chutneys',
    slide_color: 'Background', color_slate: 'Dark', color_turmeric: 'Yellow', color_red: 'Red', slide_photo: 'Photo',
    no_photo: 'No photo', slide_on: 'Show this slide', slide_show: 'Show', slide_hidden: 'Hidden', move_up: 'Move up', move_down: 'Move down',
    slides_empty: 'No slides yet. Add your menu, offers or opening hours.', slide_time: 'Time per slide',
    seconds: '{n} seconds',

    upi_title: 'UPI payment QR', upi_id: 'UPI ID', upi_id_ph: 'shopname@okhdfcbank', upi_name: 'Name shown to customers',
    upi_help: 'Customers scan the QR on the TV and pay you straight from their UPI app. Takhti never touches the money.',
    upi_none: 'No UPI ID yet. The owner can add one in Settings.', upi_none_owner: 'No UPI ID yet. Add yours to show a payment QR on the TV.',
    upi_add: 'Add UPI ID', upi_change: 'Change UPI ID', upi_on: 'Your UPI QR shows on TVs: {id}',
    upi_demo: 'The demo shows a sample QR. Add your own UPI ID here to see your QR on the TV.',

    tvs_title: 'TVs', connect_tv: 'Connect a TV', connect_step1: 'On the TV, open the web browser and go to:',
    copy_address: 'Copy address', connect_step2: 'Type the 6 numbers the TV shows:', tv_code: 'Code on the TV',
    tv_name: 'Name for this TV', tv_name_ph: 'Living room TV', tv_name_ph_shop: 'Counter TV', tv_shows: 'This TV shows', mode_board: 'Notes and photos',
    mode_photos: 'Photos only', mode_slides: 'Slides', mode_token: 'Token number', tv_lang: 'TV language',
    connect_btn: 'Connect TV', connecting: 'Connecting…', connected: 'TV connected', no_browser: 'TV has no web browser?',
    tvs_empty: 'No TV connected yet.', tv_online: 'On now', tv_seen: 'Last seen {ago}', tv_never: 'Not seen yet',
    show_token_band: 'Show the token number', show_upi: 'Show the UPI QR', sound: 'Chime sound', refresh_tv: 'Refresh TV',
    remove_tv: 'Remove TV', remove_tv_q: 'Remove {name}? It will go back to showing a code.', rename: 'Rename',
    tv_refreshed: 'The TV is refreshing', tv_offline_refresh: 'This TV is not on right now.', tv_count: '{n} of {max} TVs',
    just_now: 'just now', min_ago: '{n} min ago', hr_ago: '{n} hr ago', days_ago: '{n} days ago', connected_tvs: 'Connected TVs',
    use_this_screen: 'Use this screen as the TV',

    settings_board: 'Board', board_type: 'Type', tv_language: 'Language on TVs', timezone: 'Time zone', people: 'People',
    invite: 'Invite someone', invite_help: 'Send this link to family or staff. It works for 7 days and for up to 10 people.',
    invite_made: 'Invite link ready', active_links: 'Active invite links', link_used: '{n} of {max} used',
    expires: 'Works until {date}', cancel_link: 'Cancel link', make_owner: 'Make owner',
    make_owner_q: 'Make {name} the owner? You will become a member.', remove_person_q: 'Remove {name} from this board?',
    you: 'You', leave: 'Leave board', leave_q: 'Leave {board}? You will need a new invite to come back.',
    delete_board: 'Delete board',
    delete_board_help: 'This deletes all notes, photos, slides and TVs for everyone. Type the board name to confirm.',
    type_name: 'Type the board name', deleted: 'Board deleted', owner_only: 'Only the owner can change these.',
    share_text: 'Join our board "{board}" on Takhti: {url}', demo_people: 'Make your own board to invite family or staff.',
    left_board: 'You left the board',

    account: 'Account', app_language: 'App language', change_password: 'Change password', current_password: 'Current password',
    new_recovery: 'Make a new recovery code', new_recovery_help: 'Your old code stops working.',
    delete_account: 'Delete my account',
    delete_account_help: 'Boards you own are deleted for everyone. Make someone else the owner first if you want to keep a board.',
    password_changed: 'Password changed', confirm_password: 'Your password', account_deleted: 'Your account is deleted',

    pair_title: 'Connect this TV', pair_pick: 'Which board should this TV show?', pair_board: 'This TV will show {board}.',
    pair_signin: 'Sign in or create an account to connect the TV.',
    join_title: 'You are invited', join_text: '{from} invited you to the board "{board}".', join_btn: 'Join board',
    joined: 'You joined {board}', join_signin: 'Sign in or create an account to join.',

    e_email_taken: 'An account with this email already exists. Sign in instead.',
    e_wrong_login: 'The email or password is wrong.', e_wrong_code: 'The email or recovery code is wrong.',
    e_wrong_password: 'The password is wrong.', e_slow_down: 'Too many tries. Please wait {n} minutes and try again.',
    e_signin: 'Please sign in again.', e_no_board: 'This board does not exist or you are not in it.',
    e_owner_only: 'Only the owner of this board can do this.', e_code_expired: 'This code has run out or is not right. Check the TV for the current code.',
    e_code_used: 'This code was already used. The TV will show a new one.', e_code_busy: 'Someone is connecting this TV right now. Wait a few seconds and try again.',
    e_photo_type: 'Use a JPG, PNG or WebP picture.', e_photo_big: 'This picture is too big. Use one under 1.5 MB.',
    e_token_max: 'The token number cannot go above 9999. Tap Start over to go back to 0.', e_ai_off: 'Ask is not available right now. Everything else works as usual.',
    e_ai_busy: 'Ask is busy right now. Try again in a few minutes.', e_ai_daily: 'This board has used all its questions for today. Ask again tomorrow.',
    e_gone: 'This was already removed.', e_nothing: 'There is nothing of yours to undo.', e_drawing_full: 'The drawing is full. Clear it to keep drawing.',
    e_invite_invalid: 'This invite link is not valid any more. Ask for a new one.',
    e_owner_leave: 'You own this board. Make someone else the owner first, or delete the board.',
    e_confirm: 'Type the board name exactly to delete it.', e_db: 'We could not reach the server. Please try again.',
    v_required: 'Please fill this in.', v_short: 'This needs at least {min} characters.', v_long: 'This can have up to {max} characters.',
    v_email: 'Enter a full email address, like name@example.com.', v_upi: 'Enter a UPI ID like shopname@okhdfcbank.',
    v_time: 'Enter a time like 21:00.', v_date: 'Enter a real date.', v_number: 'Enter a number from {min} to {max}.',
    v_code: 'Type the 6 numbers shown on the TV.', v_other: 'Check this and try again.'
  };

  var hi = {
    brand: 'Takhti', skip: 'मुख्य हिस्से पर जाएं', lang_label: 'भाषा', loading: 'लोड हो रहा है…',
    save: 'सेव करें', cancel: 'रद्द करें', delete: 'हटाएं', remove: 'हटाएं', edit: 'बदलें', add: 'जोड़ें', close: 'बंद करें',
    back: 'वापस', copy: 'कॉपी करें', copied: 'कॉपी हो गया', share_whatsapp: 'WhatsApp पर भेजें', show_more: 'और दिखाएं',
    retry: 'फिर से कोशिश करें', saving: 'सेव हो रहा है…', saved: 'सेव हो गया', added: 'जुड़ गया', removed: 'हटा दिया', optional: 'ज़रूरी नहीं',
    offline: 'आप ऑफ़लाइन हैं। इंटरनेट वापस आने तक बदलाव सेव नहीं होंगे।',
    err_network: 'सर्वर से जुड़ नहीं पाए। इंटरनेट देखें और फिर से कोशिश करें।',
    err_generic: 'कुछ गड़बड़ हो गई। फिर से कोशिश करें।', live: 'लाइव', reconnecting: 'फिर से जुड़ रहा है…',
    show: 'दिखाएं', hide: 'छिपाएं', yes: 'हां', menu: 'मेन्यू',

    hero_title: 'अपने टीवी को नोटिस बोर्ड बनाइए',
    hero_sub: 'इसे अपने फ़ोन से चलाएं। घर पर नोट, रिमाइंडर और फ़ोटो। दुकान में ऑफ़र, टोकन नंबर और आपका UPI QR।',
    try_demo: 'डेमो देखें', create_board: 'अपना बोर्ड बनाएं', sign_in: 'साइन इन करें', sign_up: 'अकाउंट बनाएं',
    sign_out: 'साइन आउट', welcome_title: 'अपना टीवी फ़ोन से चलाएं',
    welcome_sub: 'साइन इन करें या मुफ़्त अकाउंट बनाएं। या पहले डेमो देखें, उसके लिए अकाउंट नहीं चाहिए।',
    code_title: 'टीवी जोड़ें', code_help: 'क्या आपके टीवी पर 6 अंक दिख रहे हैं? उन्हें यहां डालें।', btn_continue: 'आगे बढ़ें',
    name: 'आपका नाम', email: 'ईमेल', password: 'पासवर्ड', password_hint: 'कम से कम 8 अक्षर',
    board_name: 'बोर्ड का नाम', board_name_hint: 'जैसे "शर्मा परिवार" या "आशा क्लिनिक"', board_for: 'यह बोर्ड किसके लिए है',
    kind_home: 'घर', kind_shop: 'दुकान या क्लिनिक', have_account: 'पहले से अकाउंट है?', no_account: 'पहली बार आए हैं?',
    forgot: 'पासवर्ड भूल गए?', reset_title: 'नया पासवर्ड बनाएं',
    reset_help: 'अकाउंट बनाते समय जो रिकवरी कोड आपने रखा था, उसे डालें।', recovery_code: 'रिकवरी कोड',
    new_password: 'नया पासवर्ड', reset_btn: 'नया पासवर्ड सेव करें', recovery_title: 'अपना रिकवरी कोड संभालकर रखें',
    recovery_help: 'पासवर्ड भूलने पर सिर्फ़ इसी कोड से आप वापस आ पाएंगे। हम आपको ईमेल नहीं भेज सकते। इसे लिख लें या स्क्रीनशॉट ले लें।',
    recovery_saved: 'मैंने कोड रख लिया है', signup_title: 'अपना अकाउंट बनाएं', signin_title: 'साइन इन करें',
    signup_board_title: 'आपका पहला बोर्ड',

    your_boards: 'आपके बोर्ड', new_board: 'नया बोर्ड', demo_tag: 'डेमो', role_owner: 'मालिक', role_member: 'सदस्य', open: 'खोलें',
    no_boards: 'आप अभी किसी बोर्ड में नहीं हैं। नया बोर्ड बनाएं, या इनवाइट लिंक मांगें।', create: 'बोर्ड बनाएं',
    home_board: 'घर का बोर्ड', shop_board: 'दुकान का बोर्ड',

    tab_board: 'बोर्ड', tab_draw: 'ड्रॉइंग', tab_token: 'टोकन', tab_slides: 'स्लाइड', tab_tvs: 'टीवी', tab_settings: 'सेटिंग',
    preview_show: 'टीवी की झलक दिखाएं', preview_hide: 'टीवी की झलक छिपाएं', preview_label: 'टीवी की झलक', preview_as: 'झलक',

    demo_banner: 'यह डेमो बोर्ड है। इसे सिर्फ़ आप देख सकते हैं, और 24 घंटे बाद यह हट जाएगा।',
    demo_again: 'फिर से शुरू करें', demo_own: 'अपना बोर्ड बनाएं', demo_for: 'डेमो किसके लिए देखें', demo_reset_done: 'डेमो फिर से शुरू हो गया',
    demo_starting: 'डेमो खुल रहा है…',

    msg_title: 'टीवी पर मैसेज दिखाएं', msg_label: 'मैसेज', msg_ph: 'खाना तैयार है', msg_for: 'कितनी देर दिखाएं',
    min1: '1 मिनट', min5: '5 मिनट', min15: '15 मिनट', hour1: '1 घंटा', hour4: '4 घंटे',
    until_removed: 'जब तक मैं न हटाऊं', msg_show: 'टीवी पर दिखाएं', msg_now: 'अभी टीवी पर', msg_until: '{time} तक',
    msg_remove: 'टीवी से हटाएं', msg_shown: 'मैसेज टीवी पर दिख रहा है', msg_gone: 'मैसेज टीवी से हट गया',

    ask_title: 'पूछें', ask_label: 'आपका सवाल', ask_ph: 'जैसे: पोहा बनाने का तरीका', ask_show: 'जवाब टीवी पर दिखाएं',
    ask_btn: 'पूछें', asking: 'पूछ रहे हैं…', ask_left: 'इस बोर्ड के आज {n} सवाल बचे हैं',
    ask_note: 'जवाब AI से आते हैं और गलत भी हो सकते हैं। भरोसा करने से पहले जांच लें।',
    ask_unsure: 'इसका जवाब नहीं मिल पाया। सवाल दूसरे तरीके से पूछें।', ask_on_tv: 'जवाब टीवी पर दिख रहा है।',

    rem_title: 'रिमाइंडर', rem_add: 'रिमाइंडर जोड़ें', rem_text: 'क्या याद रखना है', rem_ph: 'BP की गोली', rem_time: 'समय',
    rem_repeat: 'कब-कब', rem_daily: 'रोज़', rem_once: 'सिर्फ़ एक दिन', rem_date: 'तारीख', rem_done: 'हो गया',
    rem_undone: 'वापस लें', rem_empty: 'अभी कोई रिमाइंडर नहीं है। जैसे "रात 9 बजे BP की गोली" जोड़ें।', rem_on: '{date} को',
    rem_done_badge: 'आज हो गया',

    notes_title: 'नोट', note_add: 'नोट जोड़ें', note_text: 'नोट', note_ph: 'दूध, ब्रेड और अंडे', note_color: 'रंग',
    color_yellow: 'पीला', color_green: 'हरा', color_blue: 'नीला', color_pink: 'गुलाबी', color_white: 'सफ़ेद',
    notes_empty: 'अभी कोई नोट नहीं है। नोट उन टीवी पर दिखते हैं जिन पर "नोट और फ़ोटो" चुना है।', by: '{name} ने लिखा',

    photos_title: 'फ़ोटो', photo_add: 'फ़ोटो जोड़ें', photo_choose: 'फ़ोटो चुनें', photo_caption: 'फ़ोटो के नीचे लिखें',
    photo_uploading: 'फ़ोटो जा रही है…', photos_empty: 'अभी कोई फ़ोटो नहीं है। फ़ोटो उन टीवी पर दिखती हैं जिन पर "नोट और फ़ोटो" या "सिर्फ़ फ़ोटो" चुना है।', photo_count: '{max} में से {n} फ़ोटो',
    photo_delete_q: 'यह फ़ोटो बोर्ड और सभी टीवी से हटा दें?', photo_read_fail: 'यह फ़ाइल फ़ोटो की तरह नहीं खुल पाई।',
    photo_sample: 'नमूने की तस्वीर',

    draw_title: 'ड्रॉइंग', draw_help: 'उंगली से बनाएं। जैसे-जैसे आप बनाएंगे, टीवी पर दिखेगा।', draw_color: 'रंग',
    draw_size: 'मोटाई', size_thin: 'पतला', size_medium: 'मध्यम', size_thick: 'मोटा', undo: 'वापस लें', clear_all: 'सब मिटाएं',
    clear_q: 'पूरी ड्रॉइंग सबके लिए मिटा दें?', draw_full: 'ड्रॉइंग भर गई है। आगे बनाने के लिए इसे मिटाएं।',
    ink_white: 'सफ़ेद', ink_yellow: 'पीला', ink_red: 'लाल', ink_blue: 'नीला', ink_green: 'हरा', ink_orange: 'नारंगी',
    draw_tv_note: 'जब कोई ड्रॉ करता है, "नोट और फ़ोटो" वाले टीवी ड्रॉइंग दिखाते हैं।', draw_canvas: 'ड्रॉइंग की जगह',

    token_title: 'टोकन नंबर', now_serving: 'अभी बारी', next: 'अगला', call_again: 'फिर बुलाएं', back_one: 'एक पीछे',
    set_number: 'नंबर डालें', set: 'लगाएं', start_over: 'फिर से शुरू करें', start_over_q: 'टोकन नंबर फिर से 0 से शुरू करें?',
    token_label: 'टीवी पर नाम', token_label_ph: 'जैसे काउंटर 1 या डॉ. मेहता', called_at: '{time} पर बुलाया',
    not_started: 'शुरू नहीं हुआ', token_help: 'हर "अगला" और "फिर बुलाएं" पर, जिन टीवी पर आवाज़ चालू है वहां घंटी बजती है।',

    slides_title: 'स्लाइड', slide_add: 'स्लाइड जोड़ें', slide_edit: 'स्लाइड बदलें', slide_title_f: 'शीर्षक', slide_title_ph: 'मसाला डोसा',
    slide_price: 'दाम', slide_price_ph: '₹80', slide_body: 'जानकारी', slide_body_ph: 'सांभर और दो चटनी के साथ',
    slide_color: 'पीछे का रंग', color_slate: 'गहरा', color_turmeric: 'पीला', color_red: 'लाल', slide_photo: 'फ़ोटो',
    no_photo: 'कोई फ़ोटो नहीं', slide_on: 'यह स्लाइड दिखाएं', slide_show: 'दिखाएं', slide_hidden: 'छिपी हुई', move_up: 'ऊपर करें', move_down: 'नीचे करें',
    slides_empty: 'अभी कोई स्लाइड नहीं है। अपना मेन्यू, ऑफ़र या खुलने का समय जोड़ें।', slide_time: 'हर स्लाइड का समय',
    seconds: '{n} सेकंड',

    upi_title: 'UPI पेमेंट QR', upi_id: 'UPI ID', upi_id_ph: 'shopname@okhdfcbank', upi_name: 'ग्राहकों को दिखने वाला नाम',
    upi_help: 'ग्राहक टीवी पर QR स्कैन करके अपने UPI ऐप से सीधे आपको पैसे भेजते हैं। Takhti पैसों को कभी नहीं छूता।',
    upi_none: 'अभी कोई UPI ID नहीं है। मालिक इसे सेटिंग में जोड़ सकते हैं।', upi_none_owner: 'अभी कोई UPI ID नहीं है। टीवी पर पेमेंट QR दिखाने के लिए अपनी UPI ID डालें।',
    upi_add: 'UPI ID डालें', upi_change: 'UPI ID बदलें', upi_on: 'आपका UPI QR टीवी पर दिखता है: {id}',
    upi_demo: 'डेमो में नमूने का QR दिखता है। टीवी पर अपना QR देखने के लिए यहां अपनी UPI ID डालें।',

    tvs_title: 'टीवी', connect_tv: 'टीवी जोड़ें', connect_step1: 'टीवी पर वेब ब्राउज़र खोलें और यह पता डालें:',
    copy_address: 'पता कॉपी करें', connect_step2: 'टीवी पर दिख रहे 6 अंक यहां डालें:', tv_code: 'टीवी पर दिख रहा कोड',
    tv_name: 'इस टीवी का नाम', tv_name_ph: 'बैठक वाला टीवी', tv_name_ph_shop: 'काउंटर वाला टीवी', tv_shows: 'यह टीवी दिखाएगा', mode_board: 'नोट और फ़ोटो',
    mode_photos: 'सिर्फ़ फ़ोटो', mode_slides: 'स्लाइड', mode_token: 'टोकन नंबर', tv_lang: 'टीवी की भाषा',
    connect_btn: 'टीवी जोड़ें', connecting: 'जोड़ रहे हैं…', connected: 'टीवी जुड़ गया', no_browser: 'टीवी में ब्राउज़र नहीं है?',
    tvs_empty: 'अभी कोई टीवी नहीं जुड़ा है।', tv_online: 'अभी चालू', tv_seen: 'आख़िरी बार {ago} दिखा', tv_never: 'अभी तक नहीं दिखा',
    show_token_band: 'टोकन नंबर दिखाएं', show_upi: 'UPI QR दिखाएं', sound: 'घंटी की आवाज़', refresh_tv: 'टीवी रीफ़्रेश करें',
    remove_tv: 'टीवी हटाएं', remove_tv_q: '{name} हटा दें? उस पर फिर से कोड दिखने लगेगा।', rename: 'नाम बदलें',
    tv_refreshed: 'टीवी रीफ़्रेश हो रहा है', tv_offline_refresh: 'यह टीवी अभी चालू नहीं है।', tv_count: '{max} में से {n} टीवी',
    just_now: 'अभी-अभी', min_ago: '{n} मिनट पहले', hr_ago: '{n} घंटे पहले', days_ago: '{n} दिन पहले', connected_tvs: 'जुड़े हुए टीवी',
    use_this_screen: 'इसी स्क्रीन को टीवी बनाएं',

    settings_board: 'बोर्ड', board_type: 'किसके लिए', tv_language: 'टीवी पर भाषा', timezone: 'समय क्षेत्र', people: 'लोग',
    invite: 'किसी को बुलाएं', invite_help: 'यह लिंक परिवार या स्टाफ़ को भेजें। यह 7 दिन तक और 10 लोगों तक चलेगा।',
    invite_made: 'इनवाइट लिंक तैयार है', active_links: 'चालू इनवाइट लिंक', link_used: '{max} में से {n} इस्तेमाल हुए',
    expires: '{date} तक चलेगा', cancel_link: 'लिंक बंद करें', make_owner: 'मालिक बनाएं',
    make_owner_q: '{name} को मालिक बना दें? आप सदस्य बन जाएंगे।', remove_person_q: '{name} को इस बोर्ड से हटा दें?',
    you: 'आप', leave: 'बोर्ड छोड़ें', leave_q: '{board} छोड़ दें? वापस आने के लिए नया इनवाइट चाहिए होगा।',
    delete_board: 'बोर्ड हटाएं',
    delete_board_help: 'इससे सबके लिए सारे नोट, फ़ोटो, स्लाइड और टीवी हट जाएंगे। पक्का करने के लिए बोर्ड का नाम लिखें।',
    type_name: 'बोर्ड का नाम लिखें', deleted: 'बोर्ड हट गया', owner_only: 'इन्हें सिर्फ़ मालिक बदल सकते हैं।',
    share_text: 'Takhti पर हमारे बोर्ड "{board}" से जुड़ें: {url}', demo_people: 'परिवार या स्टाफ़ को बुलाने के लिए अपना बोर्ड बनाएं।',
    left_board: 'आपने बोर्ड छोड़ दिया',

    account: 'अकाउंट', app_language: 'ऐप की भाषा', change_password: 'पासवर्ड बदलें', current_password: 'अभी का पासवर्ड',
    new_recovery: 'नया रिकवरी कोड बनाएं', new_recovery_help: 'आपका पुराना कोड काम करना बंद कर देगा।',
    delete_account: 'मेरा अकाउंट हटाएं',
    delete_account_help: 'आपके बनाए बोर्ड सबके लिए हट जाएंगे। कोई बोर्ड रखना है तो पहले किसी और को मालिक बना दें।',
    password_changed: 'पासवर्ड बदल गया', confirm_password: 'आपका पासवर्ड', account_deleted: 'आपका अकाउंट हट गया',

    pair_title: 'यह टीवी जोड़ें', pair_pick: 'यह टीवी कौन सा बोर्ड दिखाए?', pair_board: 'यह टीवी {board} दिखाएगा।',
    pair_signin: 'टीवी जोड़ने के लिए साइन इन करें या अकाउंट बनाएं।',
    join_title: 'आपको बुलाया गया है', join_text: '{from} ने आपको "{board}" बोर्ड में बुलाया है।', join_btn: 'बोर्ड से जुड़ें',
    joined: 'आप {board} से जुड़ गए', join_signin: 'जुड़ने के लिए साइन इन करें या अकाउंट बनाएं।',

    e_email_taken: 'इस ईमेल से पहले से अकाउंट है। साइन इन करें।',
    e_wrong_login: 'ईमेल या पासवर्ड गलत है।', e_wrong_code: 'ईमेल या रिकवरी कोड गलत है।',
    e_wrong_password: 'पासवर्ड गलत है।', e_slow_down: 'बहुत बार कोशिश हुई। {n} मिनट रुककर फिर कोशिश करें।',
    e_signin: 'कृपया फिर से साइन इन करें।', e_no_board: 'यह बोर्ड नहीं है, या आप इसमें नहीं हैं।',
    e_owner_only: 'यह सिर्फ़ बोर्ड के मालिक कर सकते हैं।', e_code_expired: 'यह कोड पुराना है या सही नहीं है। टीवी पर अभी का कोड देखें।',
    e_code_used: 'यह कोड इस्तेमाल हो चुका है। टीवी पर नया कोड आएगा।', e_code_busy: 'कोई अभी यह टीवी जोड़ रहा है। कुछ सेकंड रुककर फिर कोशिश करें।',
    e_photo_type: 'JPG, PNG या WebP फ़ोटो चुनें।', e_photo_big: 'यह फ़ोटो बहुत बड़ी है। 1.5 MB से छोटी फ़ोटो चुनें।',
    e_token_max: 'टोकन नंबर 9999 से ऊपर नहीं जा सकता। 0 पर वापस जाने के लिए "फिर से शुरू करें" दबाएं।', e_ai_off: '"पूछें" अभी नहीं चल रहा। बाकी सब पहले जैसा चलता है।',
    e_ai_busy: '"पूछें" अभी व्यस्त है। कुछ मिनट बाद कोशिश करें।', e_ai_daily: 'इस बोर्ड के आज के सारे सवाल हो गए। कल फिर पूछें।',
    e_gone: 'यह पहले ही हटाया जा चुका है।', e_nothing: 'वापस लेने के लिए आपका कुछ नहीं है।', e_drawing_full: 'ड्रॉइंग भर गई है। आगे बनाने के लिए इसे मिटाएं।',
    e_invite_invalid: 'यह इनवाइट लिंक अब नहीं चलता। नया लिंक मांगें।',
    e_owner_leave: 'आप इस बोर्ड के मालिक हैं। पहले किसी और को मालिक बनाएं, या बोर्ड हटाएं।',
    e_confirm: 'हटाने के लिए बोर्ड का नाम बिल्कुल वैसा ही लिखें।', e_db: 'सर्वर से जुड़ नहीं पाए। फिर से कोशिश करें।',
    v_required: 'इसे भरें।', v_short: 'इसमें कम से कम {min} अक्षर चाहिए।', v_long: 'इसमें ज़्यादा से ज़्यादा {max} अक्षर हो सकते हैं।',
    v_email: 'पूरा ईमेल पता डालें, जैसे name@example.com', v_upi: 'UPI ID इस तरह डालें: shopname@okhdfcbank',
    v_time: 'समय इस तरह डालें: 21:00', v_date: 'सही तारीख डालें।', v_number: '{min} से {max} तक का नंबर डालें।',
    v_code: 'टीवी पर दिख रहे 6 अंक डालें।', v_other: 'इसे जांचकर फिर कोशिश करें।'
  };

  var gu = {
    brand: 'Takhti', skip: 'મુખ્ય ભાગ પર જાઓ', lang_label: 'ભાષા', loading: 'લોડ થાય છે…',
    save: 'સેવ કરો', cancel: 'રદ કરો', delete: 'કાઢી નાખો', remove: 'કાઢી નાખો', edit: 'બદલો', add: 'ઉમેરો', close: 'બંધ કરો',
    back: 'પાછા', copy: 'કૉપિ કરો', copied: 'કૉપિ થઈ ગયું', share_whatsapp: 'WhatsApp પર મોકલો', show_more: 'વધુ બતાવો',
    retry: 'ફરી પ્રયત્ન કરો', saving: 'સેવ થાય છે…', saved: 'સેવ થઈ ગયું', added: 'ઉમેરાઈ ગયું', removed: 'કાઢી નાખ્યું', optional: 'જરૂરી નથી',
    offline: 'તમે ઑફલાઇન છો. ઇન્ટરનેટ પાછું આવે ત્યાં સુધી ફેરફાર સેવ નહીં થાય.',
    err_network: 'સર્વર સાથે જોડાઈ શક્યા નહીં. ઇન્ટરનેટ તપાસો અને ફરી પ્રયત્ન કરો.',
    err_generic: 'કંઈક ગડબડ થઈ. ફરી પ્રયત્ન કરો.', live: 'લાઇવ', reconnecting: 'ફરી જોડાય છે…',
    show: 'બતાવો', hide: 'છુપાવો', yes: 'હા', menu: 'મેનુ',

    hero_title: 'તમારા ટીવીને નોટિસ બોર્ડ બનાવો',
    hero_sub: 'તેને તમારા ફોનથી ચલાવો. ઘરે નોંધ, રિમાઇન્ડર અને ફોટા. દુકાનમાં ઑફર, ટોકન નંબર અને તમારો UPI QR.',
    try_demo: 'ડેમો જુઓ', create_board: 'તમારું બોર્ડ બનાવો', sign_in: 'સાઇન ઇન કરો', sign_up: 'એકાઉન્ટ બનાવો',
    sign_out: 'સાઇન આઉટ', welcome_title: 'તમારું ટીવી ફોનથી ચલાવો',
    welcome_sub: 'સાઇન ઇન કરો અથવા મફત એકાઉન્ટ બનાવો. અથવા પહેલાં ડેમો જુઓ, તેના માટે એકાઉન્ટ જોઈતું નથી.',
    code_title: 'ટીવી જોડો', code_help: 'તમારા ટીવી પર 6 આંકડા દેખાય છે? તે અહીં નાખો.', btn_continue: 'આગળ વધો',
    name: 'તમારું નામ', email: 'ઈમેલ', password: 'પાસવર્ડ', password_hint: 'ઓછામાં ઓછા 8 અક્ષર',
    board_name: 'બોર્ડનું નામ', board_name_hint: 'જેમ કે "શર્મા પરિવાર" અથવા "આશા ક્લિનિક"', board_for: 'આ બોર્ડ શેના માટે છે',
    kind_home: 'ઘર', kind_shop: 'દુકાન કે ક્લિનિક', have_account: 'પહેલેથી એકાઉન્ટ છે?', no_account: 'પહેલી વાર આવ્યા છો?',
    forgot: 'પાસવર્ડ ભૂલી ગયા?', reset_title: 'નવો પાસવર્ડ બનાવો',
    reset_help: 'એકાઉન્ટ બનાવતી વખતે તમે સાચવેલો રિકવરી કોડ નાખો.', recovery_code: 'રિકવરી કોડ',
    new_password: 'નવો પાસવર્ડ', reset_btn: 'નવો પાસવર્ડ સેવ કરો', recovery_title: 'તમારો રિકવરી કોડ સાચવી રાખો',
    recovery_help: 'પાસવર્ડ ભૂલી જાઓ તો ફક્ત આ કોડથી જ પાછા આવી શકશો. અમે તમને ઈમેલ મોકલી શકતા નથી. તેને લખી લો અથવા સ્ક્રીનશૉટ લઈ લો.',
    recovery_saved: 'મેં કોડ સાચવી લીધો છે', signup_title: 'તમારું એકાઉન્ટ બનાવો', signin_title: 'સાઇન ઇન કરો',
    signup_board_title: 'તમારું પહેલું બોર્ડ',

    your_boards: 'તમારાં બોર્ડ', new_board: 'નવું બોર્ડ', demo_tag: 'ડેમો', role_owner: 'માલિક', role_member: 'સભ્ય', open: 'ખોલો',
    no_boards: 'તમે હજી કોઈ બોર્ડમાં નથી. નવું બોર્ડ બનાવો, અથવા ઇન્વાઇટ લિંક માંગો.', create: 'બોર્ડ બનાવો',
    home_board: 'ઘરનું બોર્ડ', shop_board: 'દુકાનનું બોર્ડ',

    tab_board: 'બોર્ડ', tab_draw: 'ડ્રોઇંગ', tab_token: 'ટોકન', tab_slides: 'સ્લાઇડ', tab_tvs: 'ટીવી', tab_settings: 'સેટિંગ',
    preview_show: 'ટીવીની ઝલક બતાવો', preview_hide: 'ટીવીની ઝલક છુપાવો', preview_label: 'ટીવીની ઝલક', preview_as: 'ઝલક',

    demo_banner: 'આ ડેમો બોર્ડ છે. તેને ફક્ત તમે જોઈ શકો છો, અને 24 કલાક પછી તે નીકળી જશે.',
    demo_again: 'ફરીથી શરૂ કરો', demo_own: 'મારું બોર્ડ બનાવો', demo_for: 'ડેમો શેના માટે જોવો', demo_reset_done: 'ડેમો ફરીથી શરૂ થયો',
    demo_starting: 'ડેમો ખૂલે છે…',

    msg_title: 'ટીવી પર મેસેજ બતાવો', msg_label: 'મેસેજ', msg_ph: 'જમવાનું તૈયાર છે', msg_for: 'કેટલી વાર બતાવવું',
    min1: '1 મિનિટ', min5: '5 મિનિટ', min15: '15 મિનિટ', hour1: '1 કલાક', hour4: '4 કલાક',
    until_removed: 'હું ન હટાવું ત્યાં સુધી', msg_show: 'ટીવી પર બતાવો', msg_now: 'અત્યારે ટીવી પર', msg_until: '{time} સુધી',
    msg_remove: 'ટીવી પરથી હટાવો', msg_shown: 'મેસેજ ટીવી પર દેખાય છે', msg_gone: 'મેસેજ ટીવી પરથી હટી ગયો',

    ask_title: 'પૂછો', ask_label: 'તમારો સવાલ', ask_ph: 'જેમ કે: પૌંઆ બનાવવાની રીત', ask_show: 'જવાબ ટીવી પર બતાવો',
    ask_btn: 'પૂછો', asking: 'પૂછીએ છીએ…', ask_left: 'આ બોર્ડના આજે {n} સવાલ બાકી છે',
    ask_note: 'જવાબ AI માંથી આવે છે અને ખોટા પણ હોઈ શકે. ભરોસો કરતાં પહેલાં તપાસી લો.',
    ask_unsure: 'આનો જવાબ મળી શક્યો નહીં. સવાલ બીજી રીતે પૂછો.', ask_on_tv: 'જવાબ ટીવી પર દેખાય છે.',

    rem_title: 'રિમાઇન્ડર', rem_add: 'રિમાઇન્ડર ઉમેરો', rem_text: 'શું યાદ રાખવું છે', rem_ph: 'BP ની ગોળી', rem_time: 'સમય',
    rem_repeat: 'ક્યારે ક્યારે', rem_daily: 'રોજ', rem_once: 'ફક્ત એક દિવસ', rem_date: 'તારીખ', rem_done: 'થઈ ગયું',
    rem_undone: 'પાછું લો', rem_empty: 'હજી કોઈ રિમાઇન્ડર નથી. જેમ કે "રાત્રે 9 વાગ્યે BP ની ગોળી" ઉમેરો.', rem_on: '{date} એ',
    rem_done_badge: 'આજે થઈ ગયું',

    notes_title: 'નોંધ', note_add: 'નોંધ ઉમેરો', note_text: 'નોંધ', note_ph: 'દૂધ, બ્રેડ અને ઈંડાં', note_color: 'રંગ',
    color_yellow: 'પીળો', color_green: 'લીલો', color_blue: 'વાદળી', color_pink: 'ગુલાબી', color_white: 'સફેદ',
    notes_empty: 'હજી કોઈ નોંધ નથી. "નોંધ અને ફોટા" પસંદ કરેલા ટીવી પર નોંધ દેખાય છે.', by: '{name} એ લખ્યું',

    photos_title: 'ફોટા', photo_add: 'ફોટો ઉમેરો', photo_choose: 'ફોટો પસંદ કરો', photo_caption: 'ફોટા નીચે લખાણ',
    photo_uploading: 'ફોટો જાય છે…', photos_empty: 'હજી કોઈ ફોટો નથી. ફોટા એ ટીવી પર દેખાય છે જેના પર "નોંધ અને ફોટા" કે "ફક્ત ફોટા" પસંદ કર્યું છે.', photo_count: '{max} માંથી {n} ફોટા',
    photo_delete_q: 'આ ફોટો બોર્ડ અને બધાં ટીવી પરથી કાઢી નાખીએ?', photo_read_fail: 'આ ફાઇલ ફોટા તરીકે ખૂલી નહીં.',
    photo_sample: 'નમૂનાનું ચિત્ર',

    draw_title: 'ડ્રોઇંગ', draw_help: 'આંગળીથી દોરો. જેમ જેમ દોરશો, ટીવી પર દેખાશે.', draw_color: 'રંગ',
    draw_size: 'જાડાઈ', size_thin: 'પાતળું', size_medium: 'મધ્યમ', size_thick: 'જાડું', undo: 'પાછું લો', clear_all: 'બધું ભૂંસો',
    clear_q: 'આખું ડ્રોઇંગ બધા માટે ભૂંસી નાખીએ?', draw_full: 'ડ્રોઇંગ ભરાઈ ગયું છે. આગળ દોરવા તેને ભૂંસો.',
    ink_white: 'સફેદ', ink_yellow: 'પીળો', ink_red: 'લાલ', ink_blue: 'વાદળી', ink_green: 'લીલો', ink_orange: 'નારંગી',
    draw_tv_note: 'કોઈ દોરે ત્યારે "નોંધ અને ફોટા" વાળાં ટીવી ડ્રોઇંગ બતાવે છે.', draw_canvas: 'દોરવાની જગ્યા',

    token_title: 'ટોકન નંબર', now_serving: 'અત્યારે વારો', next: 'આગળ', call_again: 'ફરી બોલાવો', back_one: 'એક પાછળ',
    set_number: 'નંબર નાખો', set: 'લગાવો', start_over: 'ફરીથી શરૂ કરો', start_over_q: 'ટોકન નંબર ફરીથી 0 થી શરૂ કરીએ?',
    token_label: 'ટીવી પર નામ', token_label_ph: 'જેમ કે કાઉન્ટર 1 અથવા ડૉ. મહેતા', called_at: '{time} એ બોલાવ્યા',
    not_started: 'શરૂ નથી થયું', token_help: 'દરેક "આગળ" અને "ફરી બોલાવો" પર, જે ટીવી પર અવાજ ચાલુ છે ત્યાં ઘંટડી વાગે છે.',

    slides_title: 'સ્લાઇડ', slide_add: 'સ્લાઇડ ઉમેરો', slide_edit: 'સ્લાઇડ બદલો', slide_title_f: 'શીર્ષક', slide_title_ph: 'મસાલા ઢોસા',
    slide_price: 'કિંમત', slide_price_ph: '₹80', slide_body: 'વિગત', slide_body_ph: 'સાંભાર અને બે ચટણી સાથે',
    slide_color: 'પાછળનો રંગ', color_slate: 'ઘેરો', color_turmeric: 'પીળો', color_red: 'લાલ', slide_photo: 'ફોટો',
    no_photo: 'કોઈ ફોટો નહીં', slide_on: 'આ સ્લાઇડ બતાવો', slide_show: 'બતાવો', slide_hidden: 'છુપાયેલી', move_up: 'ઉપર કરો', move_down: 'નીચે કરો',
    slides_empty: 'હજી કોઈ સ્લાઇડ નથી. તમારું મેનુ, ઑફર અથવા ખૂલવાનો સમય ઉમેરો.', slide_time: 'દરેક સ્લાઇડનો સમય',
    seconds: '{n} સેકન્ડ',

    upi_title: 'UPI પેમેન્ટ QR', upi_id: 'UPI ID', upi_id_ph: 'shopname@okhdfcbank', upi_name: 'ગ્રાહકોને દેખાતું નામ',
    upi_help: 'ગ્રાહકો ટીવી પરનો QR સ્કેન કરીને પોતાની UPI ઍપમાંથી સીધા તમને પૈસા મોકલે છે. Takhti પૈસાને ક્યારેય અડતું નથી.',
    upi_none: 'હજી કોઈ UPI ID નથી. માલિક તેને સેટિંગમાં ઉમેરી શકે છે.', upi_none_owner: 'હજી કોઈ UPI ID નથી. ટીવી પર પેમેન્ટ QR બતાવવા તમારી UPI ID નાખો.',
    upi_add: 'UPI ID નાખો', upi_change: 'UPI ID બદલો', upi_on: 'તમારો UPI QR ટીવી પર દેખાય છે: {id}',
    upi_demo: 'ડેમોમાં નમૂનાનો QR દેખાય છે. ટીવી પર તમારો QR જોવા અહીં તમારી UPI ID નાખો.',

    tvs_title: 'ટીવી', connect_tv: 'ટીવી જોડો', connect_step1: 'ટીવી પર વેબ બ્રાઉઝર ખોલો અને આ સરનામું નાખો:',
    copy_address: 'સરનામું કૉપિ કરો', connect_step2: 'ટીવી પર દેખાતા 6 આંકડા અહીં નાખો:', tv_code: 'ટીવી પર દેખાતો કોડ',
    tv_name: 'આ ટીવીનું નામ', tv_name_ph: 'બેઠકરૂમનું ટીવી', tv_name_ph_shop: 'કાઉન્ટરનું ટીવી', tv_shows: 'આ ટીવી બતાવશે', mode_board: 'નોંધ અને ફોટા',
    mode_photos: 'ફક્ત ફોટા', mode_slides: 'સ્લાઇડ', mode_token: 'ટોકન નંબર', tv_lang: 'ટીવીની ભાષા',
    connect_btn: 'ટીવી જોડો', connecting: 'જોડાય છે…', connected: 'ટીવી જોડાઈ ગયું', no_browser: 'ટીવીમાં બ્રાઉઝર નથી?',
    tvs_empty: 'હજી કોઈ ટીવી જોડાયું નથી.', tv_online: 'અત્યારે ચાલુ', tv_seen: 'છેલ્લે {ago} દેખાયું', tv_never: 'હજી દેખાયું નથી',
    show_token_band: 'ટોકન નંબર બતાવો', show_upi: 'UPI QR બતાવો', sound: 'ઘંટડીનો અવાજ', refresh_tv: 'ટીવી રીફ્રેશ કરો',
    remove_tv: 'ટીવી કાઢો', remove_tv_q: '{name} કાઢી નાખીએ? તેના પર ફરીથી કોડ દેખાશે.', rename: 'નામ બદલો',
    tv_refreshed: 'ટીવી રીફ્રેશ થાય છે', tv_offline_refresh: 'આ ટીવી અત્યારે ચાલુ નથી.', tv_count: '{max} માંથી {n} ટીવી',
    just_now: 'હમણાં જ', min_ago: '{n} મિનિટ પહેલાં', hr_ago: '{n} કલાક પહેલાં', days_ago: '{n} દિવસ પહેલાં', connected_tvs: 'જોડાયેલાં ટીવી',
    use_this_screen: 'આ જ સ્ક્રીનને ટીવી બનાવો',

    settings_board: 'બોર્ડ', board_type: 'શેના માટે', tv_language: 'ટીવી પર ભાષા', timezone: 'સમય ઝોન', people: 'લોકો',
    invite: 'કોઈને બોલાવો', invite_help: 'આ લિંક પરિવાર કે સ્ટાફને મોકલો. તે 7 દિવસ સુધી અને 10 લોકો સુધી ચાલશે.',
    invite_made: 'ઇન્વાઇટ લિંક તૈયાર છે', active_links: 'ચાલુ ઇન્વાઇટ લિંક', link_used: '{max} માંથી {n} વપરાઈ',
    expires: '{date} સુધી ચાલશે', cancel_link: 'લિંક બંધ કરો', make_owner: 'માલિક બનાવો',
    make_owner_q: '{name} ને માલિક બનાવીએ? તમે સભ્ય બની જશો.', remove_person_q: '{name} ને આ બોર્ડમાંથી કાઢી નાખીએ?',
    you: 'તમે', leave: 'બોર્ડ છોડો', leave_q: '{board} છોડી દઈએ? પાછા આવવા નવું ઇન્વાઇટ જોઈશે.',
    delete_board: 'બોર્ડ કાઢી નાખો',
    delete_board_help: 'આનાથી બધા માટે બધી નોંધ, ફોટા, સ્લાઇડ અને ટીવી નીકળી જશે. ખાતરી માટે બોર્ડનું નામ લખો.',
    type_name: 'બોર્ડનું નામ લખો', deleted: 'બોર્ડ કાઢી નાખ્યું', owner_only: 'આને ફક્ત માલિક બદલી શકે છે.',
    share_text: 'Takhti પર અમારા બોર્ડ "{board}" સાથે જોડાઓ: {url}', demo_people: 'પરિવાર કે સ્ટાફને બોલાવવા તમારું બોર્ડ બનાવો.',
    left_board: 'તમે બોર્ડ છોડી દીધું',

    account: 'એકાઉન્ટ', app_language: 'ઍપની ભાષા', change_password: 'પાસવર્ડ બદલો', current_password: 'અત્યારનો પાસવર્ડ',
    new_recovery: 'નવો રિકવરી કોડ બનાવો', new_recovery_help: 'તમારો જૂનો કોડ કામ કરતો બંધ થઈ જશે.',
    delete_account: 'મારું એકાઉન્ટ કાઢી નાખો',
    delete_account_help: 'તમે બનાવેલાં બોર્ડ બધા માટે નીકળી જશે. કોઈ બોર્ડ રાખવું હોય તો પહેલાં બીજા કોઈને માલિક બનાવો.',
    password_changed: 'પાસવર્ડ બદલાઈ ગયો', confirm_password: 'તમારો પાસવર્ડ', account_deleted: 'તમારું એકાઉન્ટ કાઢી નાખ્યું',

    pair_title: 'આ ટીવી જોડો', pair_pick: 'આ ટીવી કયું બોર્ડ બતાવે?', pair_board: 'આ ટીવી {board} બતાવશે.',
    pair_signin: 'ટીવી જોડવા સાઇન ઇન કરો અથવા એકાઉન્ટ બનાવો.',
    join_title: 'તમને બોલાવ્યા છે', join_text: '{from} એ તમને "{board}" બોર્ડમાં બોલાવ્યા છે.', join_btn: 'બોર્ડ સાથે જોડાઓ',
    joined: 'તમે {board} સાથે જોડાઈ ગયા', join_signin: 'જોડાવા સાઇન ઇન કરો અથવા એકાઉન્ટ બનાવો.',

    e_email_taken: 'આ ઈમેલથી પહેલેથી એકાઉન્ટ છે. સાઇન ઇન કરો.',
    e_wrong_login: 'ઈમેલ અથવા પાસવર્ડ ખોટો છે.', e_wrong_code: 'ઈમેલ અથવા રિકવરી કોડ ખોટો છે.',
    e_wrong_password: 'પાસવર્ડ ખોટો છે.', e_slow_down: 'ઘણી વાર પ્રયત્ન થયો. {n} મિનિટ રાહ જોઈ ફરી પ્રયત્ન કરો.',
    e_signin: 'કૃપા કરીને ફરી સાઇન ઇન કરો.', e_no_board: 'આ બોર્ડ નથી, અથવા તમે તેમાં નથી.',
    e_owner_only: 'આ ફક્ત બોર્ડના માલિક કરી શકે છે.', e_code_expired: 'આ કોડ જૂનો છે અથવા સાચો નથી. ટીવી પર અત્યારનો કોડ જુઓ.',
    e_code_used: 'આ કોડ વપરાઈ ગયો છે. ટીવી પર નવો કોડ આવશે.', e_code_busy: 'કોઈ અત્યારે આ ટીવી જોડી રહ્યું છે. થોડી સેકન્ડ રાહ જોઈ ફરી પ્રયત્ન કરો.',
    e_photo_type: 'JPG, PNG અથવા WebP ફોટો પસંદ કરો.', e_photo_big: 'આ ફોટો બહુ મોટો છે. 1.5 MB થી નાનો ફોટો પસંદ કરો.',
    e_token_max: 'ટોકન નંબર 9999 થી ઉપર ન જઈ શકે. 0 પર પાછા જવા "ફરીથી શરૂ કરો" દબાવો.', e_ai_off: '"પૂછો" અત્યારે ચાલતું નથી. બાકી બધું પહેલાં જેવું ચાલે છે.',
    e_ai_busy: '"પૂછો" અત્યારે વ્યસ્ત છે. થોડી મિનિટ પછી પ્રયત્ન કરો.', e_ai_daily: 'આ બોર્ડના આજના બધા સવાલ પૂરા થયા. કાલે ફરી પૂછો.',
    e_gone: 'આ પહેલેથી કાઢી નખાયું છે.', e_nothing: 'પાછું લેવા માટે તમારું કંઈ નથી.', e_drawing_full: 'ડ્રોઇંગ ભરાઈ ગયું છે. આગળ દોરવા તેને ભૂંસો.',
    e_invite_invalid: 'આ ઇન્વાઇટ લિંક હવે ચાલતી નથી. નવી લિંક માંગો.',
    e_owner_leave: 'તમે આ બોર્ડના માલિક છો. પહેલાં બીજા કોઈને માલિક બનાવો, અથવા બોર્ડ કાઢી નાખો.',
    e_confirm: 'કાઢવા માટે બોર્ડનું નામ બરાબર એવું જ લખો.', e_db: 'સર્વર સાથે જોડાઈ શક્યા નહીં. ફરી પ્રયત્ન કરો.',
    v_required: 'આ ભરો.', v_short: 'આમાં ઓછામાં ઓછા {min} અક્ષર જોઈએ.', v_long: 'આમાં વધુમાં વધુ {max} અક્ષર હોઈ શકે.',
    v_email: 'પૂરું ઈમેલ સરનામું નાખો, જેમ કે name@example.com', v_upi: 'UPI ID આ રીતે નાખો: shopname@okhdfcbank',
    v_time: 'સમય આ રીતે નાખો: 21:00', v_date: 'સાચી તારીખ નાખો.', v_number: '{min} થી {max} સુધીનો નંબર નાખો.',
    v_code: 'ટીવી પર દેખાતા 6 આંકડા નાખો.', v_other: 'આ તપાસીને ફરી પ્રયત્ન કરો.'
  };

  var MONTHS = {
    en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    hi: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
    gu: ['જાન્યુઆરી', 'ફેબ્રુઆરી', 'માર્ચ', 'એપ્રિલ', 'મે', 'જૂન', 'જુલાઈ', 'ઑગસ્ટ', 'સપ્ટેમ્બર', 'ઑક્ટોબર', 'નવેમ્બર', 'ડિસેમ્બર']
  };
  var DAYS = {
    en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    hi: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
    gu: ['રવિવાર', 'સોમવાર', 'મંગળવાર', 'બુધવાર', 'ગુરુવાર', 'શુક્રવાર', 'શનિવાર']
  };
  var PERIODS = {
    hi: function (h) { return h >= 4 && h < 12 ? 'सुबह' : h >= 12 && h < 16 ? 'दोपहर' : h >= 16 && h < 20 ? 'शाम' : 'रात'; },
    gu: function (h) { return h >= 4 && h < 12 ? 'સવારે' : h >= 12 && h < 16 ? 'બપોરે' : h >= 16 && h < 20 ? 'સાંજે' : 'રાત્રે'; }
  };

  var dicts = { en: en, hi: hi, gu: gu };
  var stored = '';
  try { stored = localStorage.getItem('tk_lang') || ''; } catch (e) { stored = ''; }
  var nav = (navigator.language || 'en').slice(0, 2);
  var current = dicts[stored] ? stored : (dicts[nav] ? nav : 'en');

  function t(key, vars) {
    var s = (dicts[current] && dicts[current][key]) || en[key] || key;
    if (vars) {
      s = s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : m; });
    }
    return s;
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  // h: 0-23, m: 0-59
  function fmtTime(h, m, lang) {
    lang = lang || current;
    var h12 = h % 12 === 0 ? 12 : h % 12;
    if (lang === 'hi' || lang === 'gu') return PERIODS[lang](h) + ' ' + h12 + ':' + pad(m);
    return h12 + ':' + pad(m) + ' ' + (h < 12 ? 'am' : 'pm');
  }

  // d: a Date whose UTC fields hold the board's local time
  function fmtDate(d, lang, withDay) {
    lang = lang || current;
    var s = d.getUTCDate() + ' ' + MONTHS[lang][d.getUTCMonth()];
    if (withDay) s = DAYS[lang][d.getUTCDay()] + ', ' + s;
    return s;
  }

  window.TK = window.TK || {};
  window.TK.i18n = {
    t: t, fmtTime: fmtTime, fmtDate: fmtDate, pad: pad,
    get lang() { return current; },
    setLang: function (l) {
      if (!dicts[l]) return;
      current = l;
      try { localStorage.setItem('tk_lang', l); } catch (e) { /* private mode */ }
      document.documentElement.lang = l;
    },
    names: { en: 'English', hi: 'हिंदी', gu: 'ગુજરાતી' }
  };
  document.documentElement.lang = current;
})();
