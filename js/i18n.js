/* TAWQ reporter app strings. Add a language by adding one block with the same keys. */
window.TAWQ_I18N = {
  langs: [
    { code: 'ar', name: 'العربية', dir: 'rtl' },
    { code: 'en', name: 'English', dir: 'ltr' },
    { code: 'ur', name: 'اردو', dir: 'rtl' },
    { code: 'hi', name: 'हिन्दी', dir: 'ltr' },
    { code: 'tl', name: 'Filipino', dir: 'ltr' }
  ],
  s: {
    ar: {
      tag: 'البحث والإنقاذ البحري', heroT: 'بلّغ عن مفقود في البحر', heroS: 'تحدّث أو اكتب بلغتك، ويصل بلاغك لفريق الإنقاذ مباشرة مع منطقة بحث محسوبة.',
      agent: 'تحدّث مع مساعد طَوْق', agentS: 'بالصوت أو الكتابة — يسألك ما يحتاجه المنقذون', form: 'نموذج سريع', track: 'تتبّع بلاغي', emerg: 'طوارئ: 911 · حرس الحدود 994',
      lang: 'اللغة', back: 'رجوع', chatT: 'مساعد طَوْق', chatPh: 'اكتب أو اضغط الميكروفون…', send: 'إرسال', listening: 'أستمع…', addPin: 'حدّد الموقع',
      greet: 'أنا مساعد الإنقاذ في طَوْق. أخبرني ماذا حدث: من المفقود، وأين شوهد آخر مرة؟', noAgent: 'المساعد غير متاح هنا. استخدم النموذج السريع.',
      formT: 'بلاغ جديد', describe: 'صف ما حدث', describePh: 'مثال: سقط شخص من القارب قرب العوامة الحمراء قبل ٢٠ دقيقة، يلبس سترة نجاة برتقالية',
      evType: 'نوع الحادثة', ev_mob: 'سقوط من قارب', ev_swimmer: 'سبّاح مفقود', ev_diver: 'غوّاص مفقود', ev_boat: 'قارب معطّل', ev_jetski: 'جت سكي', ev_other: 'أخرى',
      people: 'عدد الأشخاص', flot: 'سترة نجاة؟', yes: 'نعم', no: 'لا', unk: 'لا أعرف', lastSeen: 'آخر ظهور (دقائق مضت)', loc: 'آخر موقع معروف', locNone: 'لم يُحدَّد بعد', pickMap: 'حدّد على الخريطة', pinT: 'اضغط على الخريطة لتحديد آخر موقع', ok: 'تم', cancel: 'إلغاء',
      contact: 'رقم التواصل', analyze: 'حلّل البلاغ', analyzing: 'جارٍ التحليل…', reviewT: 'راجع التفاصيل', reviewS: 'استخرجها طَوْق من بلاغك — عدّل أي خطأ قبل الإرسال.',
      f_event: 'الحادثة', f_target: 'المفقود', f_desc: 'الوصف', f_last: 'آخر ظهور', f_loc: 'الموقع', f_refs: 'أجسام مرجعية', f_people: 'الأشخاص', f_flot: 'سترة نجاة',
      edit: 'تعديل', confirm: 'تأكيد وإرسال', sending: 'جارٍ الإرسال…', trackT: 'بلاغك', live: 'فريق الإنقاذ يرى بلاغك مباشرة', none: 'لا يوجد بلاغ من هذا الجهاز بعد.',
      st_new: 'استلام البلاغ', st_confirmed: 'تأكيد فريق الإنقاذ', st_dispatched: 'إطلاق الدرون', st_searching: 'البحث بالصور', st_found: 'تم العثور', st_closed: 'أُغلق البلاغ',
      addInfo: 'أضف معلومة للفريق', addPh: 'معلومة جديدة…', safety: 'ابقَ قرب هاتفك. لا تدخل الماء بنفسك. لوّح بشيء ملوّن إن رأيت الدرون.', team: 'رسائل الفريق', filed: 'تم إرسال البلاغ', minAgo: 'دقيقة', speak: 'استمع'
    },
    en: {
      tag: 'Maritime search & rescue', heroT: 'Report someone missing at sea', heroS: 'Speak or type in your language. Your report reaches the rescue team instantly, with a calculated search area.',
      agent: 'Talk to the TAWQ assistant', agentS: 'Voice or text — it asks what rescuers need', form: 'Quick form', track: 'Track my report', emerg: 'Emergency: 911 · Border Guard 994',
      lang: 'Language', back: 'Back', chatT: 'TAWQ assistant', chatPh: 'Type or tap the mic…', send: 'Send', listening: 'Listening…', addPin: 'Pin location',
      greet: "I'm TAWQ's rescue assistant. Tell me what happened: who is missing, and where were they last seen?", noAgent: 'The assistant is not available here. Please use the quick form.',
      formT: 'New report', describe: 'Describe what happened', describePh: 'e.g. A man fell off our boat near the red buoy 20 minutes ago, orange life jacket',
      evType: 'Type of incident', ev_mob: 'Man overboard', ev_swimmer: 'Missing swimmer', ev_diver: 'Missing diver', ev_boat: 'Disabled boat', ev_jetski: 'Jet ski', ev_other: 'Other',
      people: 'People involved', flot: 'Life jacket?', yes: 'Yes', no: 'No', unk: "Don't know", lastSeen: 'Last seen (minutes ago)', loc: 'Last known position', locNone: 'Not set yet', pickMap: 'Pick on map', pinT: 'Tap the map at the last known position', ok: 'Done', cancel: 'Cancel',
      contact: 'Contact number', analyze: 'Analyze report', analyzing: 'Analyzing…', reviewT: 'Check the details', reviewS: 'TAWQ extracted these from your report — fix anything wrong before sending.',
      f_event: 'Incident', f_target: 'Missing', f_desc: 'Description', f_last: 'Last seen', f_loc: 'Position', f_refs: 'Reference objects', f_people: 'People', f_flot: 'Life jacket',
      edit: 'Edit', confirm: 'Confirm & send', sending: 'Sending…', trackT: 'Your report', live: 'The rescue team sees your report live', none: 'No report from this device yet.',
      st_new: 'Report received', st_confirmed: 'Confirmed by rescue team', st_dispatched: 'Drone launched', st_searching: 'Searching imagery', st_found: 'Person found', st_closed: 'Case closed',
      addInfo: 'Add information for the team', addPh: 'New information…', safety: 'Stay by your phone. Do not enter the water yourself. Wave something bright if you see the drone.', team: 'Team messages', filed: 'Report sent', minAgo: 'min', speak: 'Listen'
    },
    ur: {
      tag: 'سمندری تلاش و بچاؤ', heroT: 'سمندر میں لاپتہ شخص کی اطلاع دیں', heroS: 'اپنی زبان میں بولیں یا لکھیں۔ آپ کی اطلاع فوراً ریسکیو ٹیم تک پہنچتی ہے۔',
      agent: 'طوق اسسٹنٹ سے بات کریں', agentS: 'آواز یا تحریر — یہ وہ پوچھے گا جو ریسکیو کو چاہیے', form: 'فوری فارم', track: 'میری رپورٹ', emerg: 'ایمرجنسی: 911 · بارڈر گارڈ 994',
      lang: 'زبان', back: 'واپس', chatT: 'طوق اسسٹنٹ', chatPh: 'لکھیں یا مائیک دبائیں…', send: 'بھیجیں', listening: 'سن رہا ہوں…', addPin: 'مقام لگائیں',
      greet: 'میں طوق کا ریسکیو اسسٹنٹ ہوں۔ بتائیں کیا ہوا: کون لاپتہ ہے اور آخری بار کہاں دیکھا گیا؟', noAgent: 'اسسٹنٹ یہاں دستیاب نہیں۔ فوری فارم استعمال کریں۔',
      formT: 'نئی رپورٹ', describe: 'بتائیں کیا ہوا', describePh: 'مثلاً: ایک شخص سرخ بوائے کے قریب کشتی سے گر گیا، نارنجی لائف جیکٹ',
      evType: 'واقعے کی قسم', ev_mob: 'کشتی سے گرنا', ev_swimmer: 'لاپتہ تیراک', ev_diver: 'لاپتہ غوطہ خور', ev_boat: 'خراب کشتی', ev_jetski: 'جیٹ اسکی', ev_other: 'دیگر',
      people: 'افراد کی تعداد', flot: 'لائف جیکٹ؟', yes: 'ہاں', no: 'نہیں', unk: 'معلوم نہیں', lastSeen: 'آخری بار دیکھا (منٹ پہلے)', loc: 'آخری معلوم مقام', locNone: 'ابھی نہیں لگایا', pickMap: 'نقشے پر چنیں', pinT: 'آخری مقام پر نقشہ دبائیں', ok: 'ٹھیک', cancel: 'منسوخ',
      contact: 'رابطہ نمبر', analyze: 'رپورٹ کا تجزیہ', analyzing: 'تجزیہ ہو رہا ہے…', reviewT: 'تفصیلات دیکھیں', reviewS: 'طوق نے یہ آپ کی رپورٹ سے نکالا — بھیجنے سے پہلے درست کریں۔',
      f_event: 'واقعہ', f_target: 'لاپتہ', f_desc: 'تفصیل', f_last: 'آخری بار', f_loc: 'مقام', f_refs: 'حوالہ اشیاء', f_people: 'افراد', f_flot: 'لائف جیکٹ',
      edit: 'ترمیم', confirm: 'تصدیق کریں اور بھیجیں', sending: 'بھیجا جا رہا ہے…', trackT: 'آپ کی رپورٹ', live: 'ریسکیو ٹیم آپ کی رپورٹ براہ راست دیکھ رہی ہے', none: 'اس ڈیوائس سے ابھی کوئی رپورٹ نہیں۔',
      st_new: 'رپورٹ موصول', st_confirmed: 'ٹیم نے تصدیق کی', st_dispatched: 'ڈرون روانہ', st_searching: 'تصاویر میں تلاش', st_found: 'شخص مل گیا', st_closed: 'کیس بند',
      addInfo: 'ٹیم کو معلومات دیں', addPh: 'نئی معلومات…', safety: 'فون کے پاس رہیں۔ خود پانی میں نہ جائیں۔ ڈرون دکھے تو رنگین چیز لہرائیں۔', team: 'ٹیم کے پیغامات', filed: 'رپورٹ بھیج دی گئی', minAgo: 'منٹ', speak: 'سنیں'
    },
    hi: {
      tag: 'समुद्री खोज और बचाव', heroT: 'समुद्र में लापता व्यक्ति की सूचना दें', heroS: 'अपनी भाषा में बोलें या लिखें। आपकी सूचना तुरंत बचाव दल तक पहुँचती है।',
      agent: 'TAWQ सहायक से बात करें', agentS: 'आवाज़ या टेक्स्ट — यह बचाव दल के ज़रूरी सवाल पूछेगा', form: 'त्वरित फ़ॉर्म', track: 'मेरी रिपोर्ट', emerg: 'आपातकाल: 911 · बॉर्डर गार्ड 994',
      lang: 'भाषा', back: 'वापस', chatT: 'TAWQ सहायक', chatPh: 'लिखें या माइक दबाएँ…', send: 'भेजें', listening: 'सुन रहा हूँ…', addPin: 'स्थान चुनें',
      greet: 'मैं TAWQ का बचाव सहायक हूँ। बताइए क्या हुआ: कौन लापता है और आख़िरी बार कहाँ देखा गया?', noAgent: 'सहायक यहाँ उपलब्ध नहीं है। त्वरित फ़ॉर्म इस्तेमाल करें।',
      formT: 'नई रिपोर्ट', describe: 'बताइए क्या हुआ', describePh: 'जैसे: लाल बोया के पास एक व्यक्ति नाव से गिर गया, नारंगी लाइफ़ जैकेट',
      evType: 'घटना का प्रकार', ev_mob: 'नाव से गिरना', ev_swimmer: 'लापता तैराक', ev_diver: 'लापता गोताखोर', ev_boat: 'ख़राब नाव', ev_jetski: 'जेट स्की', ev_other: 'अन्य',
      people: 'लोगों की संख्या', flot: 'लाइफ़ जैकेट?', yes: 'हाँ', no: 'नहीं', unk: 'पता नहीं', lastSeen: 'आख़िरी बार देखा (मिनट पहले)', loc: 'आख़िरी ज्ञात स्थान', locNone: 'अभी तय नहीं', pickMap: 'नक्शे पर चुनें', pinT: 'आख़िरी स्थान पर नक्शा दबाएँ', ok: 'ठीक', cancel: 'रद्द',
      contact: 'संपर्क नंबर', analyze: 'रिपोर्ट विश्लेषण', analyzing: 'विश्लेषण हो रहा है…', reviewT: 'विवरण जाँचें', reviewS: 'TAWQ ने यह आपकी रिपोर्ट से निकाला — भेजने से पहले सुधारें।',
      f_event: 'घटना', f_target: 'लापता', f_desc: 'विवरण', f_last: 'आख़िरी बार', f_loc: 'स्थान', f_refs: 'संदर्भ वस्तुएँ', f_people: 'लोग', f_flot: 'लाइफ़ जैकेट',
      edit: 'बदलें', confirm: 'पुष्टि करें और भेजें', sending: 'भेजा जा रहा है…', trackT: 'आपकी रिपोर्ट', live: 'बचाव दल आपकी रिपोर्ट लाइव देख रहा है', none: 'इस डिवाइस से अभी कोई रिपोर्ट नहीं।',
      st_new: 'रिपोर्ट प्राप्त', st_confirmed: 'दल ने पुष्टि की', st_dispatched: 'ड्रोन रवाना', st_searching: 'तस्वीरों में खोज', st_found: 'व्यक्ति मिला', st_closed: 'मामला बंद',
      addInfo: 'दल को जानकारी दें', addPh: 'नई जानकारी…', safety: 'फ़ोन के पास रहें। ख़ुद पानी में न जाएँ। ड्रोन दिखे तो कोई चमकीली चीज़ लहराएँ।', team: 'दल के संदेश', filed: 'रिपोर्ट भेजी गई', minAgo: 'मिनट', speak: 'सुनें'
    },
    tl: {
      tag: 'Maritime search & rescue', heroT: 'Mag-ulat ng nawawala sa dagat', heroS: 'Magsalita o mag-type sa sarili mong wika. Agad na makakarating ang ulat sa rescue team.',
      agent: 'Kausapin ang TAWQ assistant', agentS: 'Boses o text — itatanong nito ang kailangan ng rescuers', form: 'Mabilis na form', track: 'Ang ulat ko', emerg: 'Emergency: 911 · Border Guard 994',
      lang: 'Wika', back: 'Bumalik', chatT: 'TAWQ assistant', chatPh: 'Mag-type o pindutin ang mic…', send: 'Ipadala', listening: 'Nakikinig…', addPin: 'Ilagay ang lokasyon',
      greet: 'Ako ang rescue assistant ng TAWQ. Ano ang nangyari: sino ang nawawala at saan siya huling nakita?', noAgent: 'Hindi available ang assistant dito. Gamitin ang mabilis na form.',
      formT: 'Bagong ulat', describe: 'Ilarawan ang nangyari', describePh: 'hal. May nahulog sa bangka malapit sa pulang boya 20 minuto na, orange na life jacket',
      evType: 'Uri ng insidente', ev_mob: 'Nahulog sa bangka', ev_swimmer: 'Nawawalang manlalangoy', ev_diver: 'Nawawalang diver', ev_boat: 'Sirang bangka', ev_jetski: 'Jet ski', ev_other: 'Iba pa',
      people: 'Bilang ng tao', flot: 'May life jacket?', yes: 'Oo', no: 'Wala', unk: 'Hindi alam', lastSeen: 'Huling nakita (minuto na)', loc: 'Huling alam na lokasyon', locNone: 'Wala pa', pickMap: 'Pumili sa mapa', pinT: 'Pindutin ang mapa sa huling lokasyon', ok: 'Tapos', cancel: 'Kanselahin',
      contact: 'Numero ng contact', analyze: 'Suriin ang ulat', analyzing: 'Sinusuri…', reviewT: 'Suriin ang detalye', reviewS: 'Kinuha ito ng TAWQ mula sa ulat mo — ayusin bago ipadala.',
      f_event: 'Insidente', f_target: 'Nawawala', f_desc: 'Paglalarawan', f_last: 'Huling nakita', f_loc: 'Lokasyon', f_refs: 'Mga palatandaan', f_people: 'Tao', f_flot: 'Life jacket',
      edit: 'I-edit', confirm: 'Kumpirmahin at ipadala', sending: 'Ipinapadala…', trackT: 'Ang ulat mo', live: 'Nakikita ng rescue team ang ulat mo nang live', none: 'Wala pang ulat mula sa device na ito.',
      st_new: 'Natanggap ang ulat', st_confirmed: 'Kinumpirma ng team', st_dispatched: 'Pinalipad ang drone', st_searching: 'Hinahanap sa larawan', st_found: 'Natagpuan', st_closed: 'Sarado na',
      addInfo: 'Magdagdag ng impormasyon', addPh: 'Bagong impormasyon…', safety: 'Manatili malapit sa telepono. Huwag lumusong sa tubig. Iwagayway ang makulay na bagay kapag nakita ang drone.', team: 'Mensahe ng team', filed: 'Naipadala ang ulat', minAgo: 'min', speak: 'Pakinggan'
    }
  }
};
/* App flow strings */
(function () {
  const add = {
    ar: { reportBtn: 'أبلغ عن حالة طارئة', reportS: 'أقل من دقيقة — ٤ خطوات بسيطة', whereT: 'أين شوهد آخر مرة؟', whereS: 'حرّك الخريطة ليقع الدبوس على المكان، أو اضغط على أي نقطة.', searchPh: 'ابحث عن شاطئ أو مدينة أو ميناء', precise: 'مدى الدقة', confirmLoc: 'تأكيد هذا المكان', whatT: 'ماذا حدث؟', detT: 'تفاصيل قليلة', optional: 'اختياري', whenT: 'متى شوهد آخر مرة؟', justNow: 'الآن', review: 'مراجعة', skip: 'تخطَّ', navHome: 'الرئيسية', navAgent: 'المساعد', navMine: 'بلاغاتي', noResults: 'لا توجد نتائج', stepOf: 'الخطوة', of: 'من', area: 'منطقة البحث', change: 'تغيير', zoomIn: 'تكبير', zoomOut: 'تصغير' },
    en: { reportBtn: 'Report an emergency', reportS: 'Under a minute — 4 simple steps', whereT: 'Where were they last seen?', whereS: 'Move the map so the pin sits on the spot, or tap any point.', searchPh: 'Search a beach, city or port', precise: 'How precise?', confirmLoc: 'Confirm this spot', whatT: 'What happened?', detT: 'A few details', optional: 'optional', whenT: 'When were they last seen?', justNow: 'Just now', review: 'Review', skip: 'Skip', navHome: 'Home', navAgent: 'Assistant', navMine: 'My reports', noResults: 'No place found', stepOf: 'Step', of: 'of', area: 'Search area', change: 'Change', zoomIn: 'Zoom in', zoomOut: 'Zoom out' },
    ur: { reportBtn: 'ایمرجنسی کی اطلاع دیں', reportS: 'ایک منٹ سے کم — 4 آسان مراحل', whereT: 'آخری بار کہاں دیکھا گیا؟', whereS: 'نقشہ ہلائیں تاکہ پن جگہ پر آ جائے، یا کسی بھی جگہ دبائیں۔', searchPh: 'ساحل، شہر یا بندرگاہ تلاش کریں', precise: 'کتنا درست؟', confirmLoc: 'یہ جگہ تصدیق کریں', whatT: 'کیا ہوا؟', detT: 'کچھ تفصیلات', optional: 'اختیاری', whenT: 'آخری بار کب دیکھا؟', justNow: 'ابھی', review: 'جائزہ', skip: 'چھوڑیں', navHome: 'ہوم', navAgent: 'اسسٹنٹ', navMine: 'میری رپورٹس', noResults: 'کوئی جگہ نہیں ملی', stepOf: 'مرحلہ', of: 'از', area: 'تلاش کا علاقہ', change: 'تبدیل کریں', zoomIn: 'زوم ان', zoomOut: 'زوم آؤٹ' },
    hi: { reportBtn: 'आपातकाल की सूचना दें', reportS: 'एक मिनट से कम — 4 आसान चरण', whereT: 'आख़िरी बार कहाँ देखा गया?', whereS: 'नक्शा खिसकाएँ ताकि पिन जगह पर आ जाए, या कहीं भी टैप करें।', searchPh: 'बीच, शहर या बंदरगाह खोजें', precise: 'कितना सटीक?', confirmLoc: 'यह जगह पक्की करें', whatT: 'क्या हुआ?', detT: 'कुछ विवरण', optional: 'वैकल्पिक', whenT: 'आख़िरी बार कब देखा?', justNow: 'अभी', review: 'जाँचें', skip: 'छोड़ें', navHome: 'होम', navAgent: 'सहायक', navMine: 'मेरी रिपोर्ट', noResults: 'कोई जगह नहीं मिली', stepOf: 'चरण', of: 'में से', area: 'खोज क्षेत्र', change: 'बदलें', zoomIn: 'ज़ूम इन', zoomOut: 'ज़ूम आउट' },
    tl: { reportBtn: 'Mag-ulat ng emergency', reportS: 'Wala pang isang minuto — 4 na hakbang', whereT: 'Saan sila huling nakita?', whereS: 'Igalaw ang mapa para mapunta ang pin sa lugar, o pindutin ang kahit saan.', searchPh: 'Maghanap ng beach, lungsod o daungan', precise: 'Gaano katiyak?', confirmLoc: 'Kumpirmahin ang lugar', whatT: 'Ano ang nangyari?', detT: 'Ilang detalye', optional: 'opsyonal', whenT: 'Kailan huling nakita?', justNow: 'Ngayon lang', review: 'Suriin', skip: 'Laktawan', navHome: 'Home', navAgent: 'Assistant', navMine: 'Mga ulat ko', noResults: 'Walang nahanap', stepOf: 'Hakbang', of: 'ng', area: 'Lugar ng paghahanap', change: 'Palitan', zoomIn: 'Mag-zoom in', zoomOut: 'Mag-zoom out' }
  };
  Object.keys(add).forEach((k) => Object.assign(window.TAWQ_I18N.s[k], add[k]));
})();
/* v3 strings: voice agent, location access, live search, team chat */
(function () {
  const add = {
    ar: { talkT: 'تحدّث مع طَوْق', talkS: 'قل وش صار بلغتك ولهجتك — وطَوْق يعبّي البلاغ عنك', tapSpeak: 'اضغط وتكلّم', tapStop: 'اضغط إذا خلّصت', connecting: 'جارٍ الاتصال…', listeningV: 'أسمعك…', thinking: 'لحظة…', speaking: 'طَوْق يتكلّم', endV: 'إنهاء', typeHere: 'أو اكتب هنا…', filled: 'البلاغ حتى الآن', sendNow: 'راجع وأرسل', myLoc: 'استخدم موقعي الحالي', locating: 'جارٍ تحديد موقعك…', locOk: 'تم تحديد الموقع من جوالك', locBlocked: 'الوصول للموقع غير متاح هنا. ابحث عن مكان أو حرّك الخريطة.', locDenied: 'تم رفض إذن الموقع. ابحث عن مكان أو حرّك الخريطة.', locWhy: 'يُستخدم موقعك لهذا البلاغ فقط.', liveT: 'البحث المباشر', dronesN: 'درون يبحث', covered: 'من المنطقة تمت تغطيتها', sighting: 'رصد محتمل — الفريق يتحقق منه الآن', foundMsg: 'الفريق عثر على الشخص. المساعدة في الطريق.', chatT: 'رسائل فريق الإنقاذ', chatPh2: 'اكتب لفريق الإنقاذ…', voiceBy: 'الصوت: ElevenLabs', voiceByC: 'الصوت: Claude', noVoice: 'الصوت غير متاح هنا — اكتب بدلاً منه.', navTalk: 'طَوْق', you: 'أنت', team: 'الفريق' },
    en: { talkT: 'Talk to Tawq', talkS: 'Say what happened in your language — Tawq fills in the report for you', tapSpeak: 'Tap and speak', tapStop: 'Tap when you finish', connecting: 'Connecting…', listeningV: 'Listening…', thinking: 'One moment…', speaking: 'Tawq is speaking', endV: 'End', typeHere: 'Or type here…', filled: 'Report so far', sendNow: 'Review & send', myLoc: 'Use my current location', locating: 'Finding your location…', locOk: 'Location set from your phone', locBlocked: "Location access isn't allowed here. Search a place or drag the map.", locDenied: 'Location permission was denied. Search a place or drag the map.', locWhy: 'Used only for this report.', liveT: 'Live search', dronesN: 'drones searching', covered: 'of the area covered', sighting: 'Possible sighting — the team is checking it now', foundMsg: 'The team found the person. Help is on the way.', chatT: 'Messages with the rescue team', chatPh2: 'Write to the rescue team…', voiceBy: 'Voice: ElevenLabs', voiceByC: 'Voice: Claude', noVoice: "Voice isn't available here — type instead.", navTalk: 'Tawq', you: 'You', team: 'Team' },
    ur: { talkT: 'طوق سے بات کریں', talkS: 'اپنی زبان میں بتائیں کیا ہوا — طوق آپ کے لیے رپورٹ بھرے گا', tapSpeak: 'دبائیں اور بولیں', tapStop: 'ختم ہو تو دبائیں', connecting: 'رابطہ ہو رہا ہے…', listeningV: 'سن رہی ہوں…', thinking: 'ایک لمحہ…', speaking: 'طوق بول رہی ہے', endV: 'ختم', typeHere: 'یا یہاں لکھیں…', filled: 'اب تک کی رپورٹ', sendNow: 'جائزہ لیں اور بھیجیں', myLoc: 'میرا موجودہ مقام', locating: 'مقام تلاش ہو رہا ہے…', locOk: 'فون سے مقام لگ گیا', locBlocked: 'یہاں مقام تک رسائی ممکن نہیں۔ جگہ تلاش کریں یا نقشہ ہلائیں۔', locDenied: 'مقام کی اجازت نہیں ملی۔ جگہ تلاش کریں یا نقشہ ہلائیں۔', locWhy: 'صرف اس رپورٹ کے لیے استعمال ہوگا۔', liveT: 'براہ راست تلاش', dronesN: 'ڈرون تلاش میں', covered: 'علاقہ کور ہو چکا', sighting: 'ممکنہ نشاندہی — ٹیم تصدیق کر رہی ہے', foundMsg: 'ٹیم کو شخص مل گیا۔ مدد راستے میں ہے۔', chatT: 'ریسکیو ٹیم کے پیغامات', chatPh2: 'ریسکیو ٹیم کو لکھیں…', voiceBy: 'آواز: ElevenLabs', voiceByC: 'آواز: Claude', noVoice: 'آواز یہاں دستیاب نہیں — لکھیں۔', navTalk: 'طوق', you: 'آپ', team: 'ٹیم' },
    hi: { talkT: 'तौक़ से बात करें', talkS: 'अपनी भाषा में बताइए क्या हुआ — तौक़ आपकी रिपोर्ट भरेगी', tapSpeak: 'दबाएँ और बोलें', tapStop: 'बोल लें तो दबाएँ', connecting: 'जुड़ रहा है…', listeningV: 'सुन रही हूँ…', thinking: 'एक पल…', speaking: 'तौक़ बोल रही है', endV: 'समाप्त', typeHere: 'या यहाँ लिखें…', filled: 'अब तक की रिपोर्ट', sendNow: 'जाँचें और भेजें', myLoc: 'मेरी मौजूदा जगह', locating: 'जगह ढूँढी जा रही है…', locOk: 'फ़ोन से जगह मिल गई', locBlocked: 'यहाँ लोकेशन की अनुमति नहीं है। जगह खोजें या नक्शा खिसकाएँ।', locDenied: 'लोकेशन की अनुमति नहीं मिली। जगह खोजें या नक्शा खिसकाएँ।', locWhy: 'सिर्फ़ इस रिपोर्ट के लिए।', liveT: 'लाइव खोज', dronesN: 'ड्रोन खोज रहे हैं', covered: 'क्षेत्र कवर हुआ', sighting: 'संभावित दिखा — दल जाँच रहा है', foundMsg: 'दल को व्यक्ति मिल गया। मदद रास्ते में है।', chatT: 'बचाव दल के संदेश', chatPh2: 'बचाव दल को लिखें…', voiceBy: 'आवाज़: ElevenLabs', voiceByC: 'आवाज़: Claude', noVoice: 'आवाज़ यहाँ उपलब्ध नहीं — लिखें।', navTalk: 'तौक़', you: 'आप', team: 'दल' },
    tl: { talkT: 'Kausapin si Tawq', talkS: 'Sabihin ang nangyari sa sarili mong wika — si Tawq ang magpupuno ng ulat', tapSpeak: 'Pindutin at magsalita', tapStop: 'Pindutin kapag tapos na', connecting: 'Kumokonekta…', listeningV: 'Nakikinig…', thinking: 'Sandali…', speaking: 'Nagsasalita si Tawq', endV: 'Tapusin', typeHere: 'O mag-type dito…', filled: 'Ulat sa ngayon', sendNow: 'Suriin at ipadala', myLoc: 'Gamitin ang lokasyon ko', locating: 'Hinahanap ang lokasyon…', locOk: 'Nakuha ang lokasyon mula sa telepono', locBlocked: 'Hindi pinapayagan ang lokasyon dito. Maghanap ng lugar o igalaw ang mapa.', locDenied: 'Tinanggihan ang lokasyon. Maghanap ng lugar o igalaw ang mapa.', locWhy: 'Para lang sa ulat na ito.', liveT: 'Live na paghahanap', dronesN: 'drone na naghahanap', covered: 'ng lugar ang nasuri', sighting: 'Posibleng nakita — sinusuri na ng team', foundMsg: 'Natagpuan ng team ang tao. Papunta na ang tulong.', chatT: 'Mensahe sa rescue team', chatPh2: 'Sumulat sa rescue team…', voiceBy: 'Boses: ElevenLabs', voiceByC: 'Boses: Claude', noVoice: 'Walang boses dito — mag-type na lang.', navTalk: 'Tawq', you: 'Ikaw', team: 'Team' }
  };
  Object.keys(add).forEach((k) => Object.assign(window.TAWQ_I18N.s[k], add[k]));
})();
/* hands-free voice keys */
(function () {
  const S = window.TAWQ_I18N.s;
  Object.assign(S.ar, { alwaysOn: 'طَوْق يسمعك — تكلّم في أي وقت', micOff: 'الميكروفون مقفل — اضغط لتشغيله', tapAny: 'اضغط أي مكان ليبدأ طَوْق بالاستماع', micBlocked: 'الميكروفون محجوب. افتح قائمة «الأذونات» في هذه الصفحة واسمح بالإملاء، أو اسمح للمتصفح باستخدام الميكروفون.', micUnavail: 'الإملاء الصوتي غير متاح لحسابك أو لهذه اللغة — اكتب بدلاً منه.', micBrowser: 'الصوت لا يعمل في هذا العرض. افتح الصفحة في Chrome أو Edge على الكمبيوتر (أو النافذة الرئيسية لتطبيق Claude) — أو اكتب.', micBusy: 'الميكروفون مشغول الآن — حاول بعد لحظة.', micFail: 'تعذّر تشغيل الميكروفون — اضغط للمحاولة مرة أخرى.', tapResume: 'توقف الاستماع — اضغط أي مكان للمتابعة', micPaused: 'أوقفت الاستماع — اضغط للمتابعة', muteMic: 'إيقاف الاستماع', unmuteMic: 'تشغيل الاستماع' });
  Object.assign(S.en, { alwaysOn: 'Tawq is listening — speak any time', micOff: 'Microphone off — tap to turn on', tapAny: 'Tap anywhere and Tawq starts listening', micBlocked: "The microphone is blocked. Open this page's Permissions menu and allow dictation, or let the browser use the microphone.", micUnavail: "Voice dictation isn't available for this account or language — type instead.", micBrowser: "Voice doesn't work in this view. Open the page in Chrome or Edge on a computer (or the Claude app's main window) — or type.", micBusy: 'The microphone is busy — try again in a moment.', micFail: "Couldn't start the microphone — tap to try again.", tapResume: 'Listening paused — tap anywhere to continue', micPaused: 'You stopped listening — tap to continue', muteMic: 'Stop listening', unmuteMic: 'Start listening' });
})();
(function () {
  const S = window.TAWQ_I18N.s;
  Object.assign(S.ar, { callT: 'تكلّم مع طَوْق بمكالمة صوتية', callS: 'الميكروفون ما يشتغل داخل هذه المعاينة. افتح مكالمة طَوْق (بنفس الصوت واللهجة) في تبويب جديد، وبعد ما تخلص ارجع هنا وخلّ التطبيق يعبّي البلاغ من المكالمة.', callGo: 'ابدأ مكالمة صوتية مع طَوْق', callFill: 'عبّي بلاغي من المكالمة', callBack: 'بعد ما تنهي المكالمة ارجع واضغط «عبّي بلاغي من المكالمة».', callLoading: 'جارٍ قراءة المكالمة…', callNoConn: 'ربط ElevenLabs غير متاح هنا — افتح الصفحة على claude.ai مع ربط ElevenLabs في الإعدادات.', callFail: 'تعذّر قراءة المكالمة — حاول مرة ثانية.', callNone: 'ما لقيت مكالمة جديدة. ابدأ المكالمة أولاً ثم ارجع.', callWait: 'المكالمة لسه تُعالج — انتظر ثواني وحاول مرة ثانية.', callDone: 'تم تعبئة البلاغ من المكالمة. راجعه وأرسله.' });
  Object.assign(S.en, { callT: 'Talk to Tawq in a voice call', callS: "The microphone can't run inside this preview. Open a Tawq voice call (same voice and dialects) in a new tab; when you finish, come back and let the app fill the report from the call.", callGo: 'Start a voice call with Tawq', callFill: 'Fill my report from the call', callBack: 'When the call ends, come back and tap “Fill my report from the call”.', callLoading: 'Reading the call…', callNoConn: 'The ElevenLabs connection isn’t available here — open the page on claude.ai with ElevenLabs connected in Settings.', callFail: "Couldn't read the call — try again.", callNone: 'No new call found. Start the call first, then come back.', callWait: 'The call is still being processed — wait a few seconds and try again.', callDone: 'Report filled from the call. Check it and send.' });
})();
(function () {
  const S = window.TAWQ_I18N.s;
  Object.assign(S.ar, { hostT: 'الصوت يشتغل في نسخة التطبيق المستضافة', hostS: 'معاينة Claude تمنع الميكروفون. في النسخة المستضافة طَوْق (صوت منى من ElevenLabs) يسمعك طول الوقت داخل التطبيق ويعبّي البلاغ وأنت تتكلم.', hostGo: 'افتح تطبيق طَوْق' });
  Object.assign(S.en, { hostT: 'Voice works in the hosted app', hostS: "Claude's preview blocks the microphone. In the hosted app, Tawq (the ElevenLabs Mona voice) listens the whole time inside the app and fills the report while you talk.", hostGo: 'Open the Tawq app' });
})();
(function () {
  const S = window.TAWQ_I18N.s;
  Object.assign(S.ar, { chatLog: 'المحادثة', tapOrb: 'اضغط على طَوْق' });
  Object.assign(S.en, { chatLog: 'Conversation', tapOrb: 'Tap Tawq' });
})();
