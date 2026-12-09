/* TAWQ landing page (V4.1 design). One language at a time, following the same switch as the portal. */
(function () {
  const TX = {
    en: { navScene: 'Watch a rescue', navCoast: 'Coverage', scT: 'Follow one rescue, step by step', scP: 'A worked example on the real coast at North Obhur, Jeddah. The search area and drone tracks come from the same planner the rescue team uses.', scAria: 'Satellite map of North Obhur beach showing an example rescue', scTabs: 'Rescue steps', scHint: 'Example scenario on real satellite imagery. Not live data.', scNoGl: 'Your browser cannot show the 3D scene, so the steps are shown as text.', cmT: 'Sixteen drone bases along both coasts', cmP: 'Pick a base to fly there, or let the tour take you along the Red Sea and the Arabian Gulf.', cmAria: 'Map of drone bases on the Saudi coast', cmBar: 'Map view controls', how: 'How it works', feat: 'Capabilities', team: 'Rescue team', badge: 'Research prototype, not an operational rescue service',
      tag: 'Someone missing in the water? Report it here.', desc: 'Your report goes straight to the rescue operations room. Drones search the area from your location while the rescue team decides what to do.',
      report: 'Report an emergency', note: 'In a real emergency, call your local emergency number or the coast guard. This prototype does not reach any rescue authority.',
      howT: 'How a search runs',
      s1: 'Report', s1p: 'A witness reports in the app or talks to the Tawq voice agent, in Arabic or English.',
      s2: 'Plan', s2p: 'Wind, current and drift turn the last-seen point into a search area and a drone plan.',
      s3: 'Search', s3p: 'Drones sweep the area and our YOLO model marks swimmers, boats and life-saving gear.',
      s4: 'Decide', s4p: 'The operator confirms or rejects each detection; Gemini writes the AI brief.',
      featT: 'For the rescue team',
      f1: 'Live operations deck', f1p: 'Priority queue, live map, drone missions and sea conditions on one screen.',
      f2: '3D drone view', f2p: 'Follow each drone in 3D, upload a frame and fly straight to what the model found.',
      f3: 'Human in the loop', f3p: 'Detections are candidates, not proof. Every confirmation is logged on the case.',
      foot: 'TAWQ طَوْق, a research prototype. Not an emergency service.' },
    ar: { navScene: 'شاهد عملية إنقاذ', navCoast: 'التغطية', scT: 'تابع عملية إنقاذ خطوة بخطوة', scP: 'مثال تطبيقي على الساحل الحقيقي في أبحر الشمالية بجدة. منطقة البحث ومسارات الدرون من نفس المخطط الذي يستخدمه فريق الإنقاذ.', scAria: 'خريطة أقمار صناعية لشاطئ أبحر الشمالية تعرض مثال عملية إنقاذ', scTabs: 'خطوات الإنقاذ', scHint: 'سيناريو مثال على صور أقمار صناعية حقيقية، وليس بيانات حية.', scNoGl: 'متصفحك لا يعرض المشهد ثلاثي الأبعاد، لذلك تظهر الخطوات كنص.', cmT: 'ست عشرة قاعدة درون على الساحلين', cmP: 'اختر قاعدة للطيران إليها، أو دع الجولة تأخذك على البحر الأحمر والخليج العربي.', cmAria: 'خريطة قواعد الدرون على الساحل السعودي', cmBar: 'أدوات عرض الخريطة', how: 'كيف يعمل', feat: 'القدرات', team: 'فريق الإنقاذ', badge: 'نموذج بحثي، وليس خدمة إنقاذ تشغيلية',
      tag: 'شخص مفقود في البحر؟ بلّغ من هنا.', desc: 'يصل بلاغك مباشرة إلى غرفة عمليات الإنقاذ، وتبحث الدرونات في المنطقة انطلاقًا من موقعك بينما يقرر فريق الإنقاذ الخطوة التالية.',
      report: 'تقديم بلاغ', note: 'في حالة طوارئ حقيقية اتصل فورًا برقم الطوارئ المحلي أو بخفر السواحل — هذا النموذج لا يصل إلى أي جهة إنقاذ.',
      howT: 'كيف يجري البحث',
      s1: 'البلاغ', s1p: 'يبلّغ الشاهد من التطبيق أو يتحدث مع مساعد طَوْق الصوتي بالعربية أو الإنجليزية.',
      s2: 'التخطيط', s2p: 'تحوّل الرياح والتيارات والانجراف آخر موقع إلى منطقة بحث وخطة للدرونات.',
      s3: 'البحث', s3p: 'تمسح الدرونات المنطقة ويحدد نموذج YOLO السبّاحين والقوارب ومعدات الإنقاذ.',
      s4: 'القرار', s4p: 'يؤكد المشغّل كل رصد أو يرفضه، ويكتب Gemini الملخّص الذكي.',
      featT: 'لفريق الإنقاذ',
      f1: 'غرفة عمليات مباشرة', f1p: 'قائمة الأولويات والخريطة الحية ومهام الدرونات وحالة البحر في شاشة واحدة.',
      f2: 'عرض الدرون ثلاثي الأبعاد', f2p: 'تابع كل درون بثلاثة أبعاد، وارفع صورة لتنتقل مباشرة إلى ما رصده النموذج.',
      f3: 'الإنسان صاحب القرار', f3p: 'الرصد احتمال وليس دليلًا، وكل تأكيد يُسجَّل في البلاغ.',
      foot: 'طَوْق TAWQ، نموذج بحثي وليس خدمة طوارئ.' }
  };
  const root = () => document.getElementById('landing');
  function apply() {
    const el = root(); if (!el) return;
    let l = 'en'; try { l = localStorage.getItem('tawq.plang') === 'ar' ? 'ar' : 'en'; } catch (e) { /* ignore */ }
    el.setAttribute('lang', l); el.setAttribute('dir', l === 'ar' ? 'rtl' : 'ltr');
    el.querySelectorAll('[data-t]').forEach((n) => { n.textContent = TX[l][n.dataset.t] || ''; });
    el.querySelectorAll('[data-t-aria]').forEach((n) => { n.setAttribute('aria-label', TX[l][n.dataset.tAria] || ''); });
    el.querySelectorAll('[data-plang]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.plang === l)));
  }
  document.addEventListener('click', (e) => { if (e.target.closest('[data-plang]')) setTimeout(apply, 0); });
  window.TAWQ_LANDING = { show: apply };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply); else apply();
})();
