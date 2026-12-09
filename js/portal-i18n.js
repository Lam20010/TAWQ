/* Rescue portal: English / Arabic switch and light / dark switch.
   Arabic works by translating the portal's text as it is drawn (text, placeholders, labels),
   so the English templates in portal.js stay the single source. Original English is kept on each node to switch back. */
(function () {
  const AR = {
    "Reports by incident type": "البلاغات حسب نوع الحادثة", "Time from report to drone launch": "الوقت من البلاغ إلى إطلاق الدرون", "number of cases, by minutes": "عدد الحالات حسب الدقائق", "local time": "بالتوقيت المحلي", "Average time to launch": "متوسط الوقت حتى الإطلاق", "Still active": "ما زالت نشطة", "Person found": "تم العثور على الشخص", "today": "اليوم",
    "Drone Ops Room": "غرفة عمليات الدرون", "Drone Operations Room": "غرفة عمليات الدرون", "SIMULATION — no real drone connected": "محاكاة — لا يوجد درون حقيقي متصل", "LIVE · MAVLink": "مباشر · MAVLink", "LIVE + SIMULATION": "مباشر + محاكاة", "Drone service offline": "خدمة الدرونات غير متصلة", "Case": "الحالة", "No case selected": "لم تُختر حالة", "Deploy drones…": "إطلاق الدرونات…", "3D map": "خريطة ثلاثية الأبعاد", "Drone camera": "كاميرا الدرون", "Searching": "يبحث", "Operator control": "تحكم المشغّل", "Holding / returning": "ثابت / عائد", "On ground": "على الأرض", "Detection": "رصد", "Detections": "الرصدات", "Analyse camera frame": "حلّل لقطة الكاميرا", "Auto every 8 s": "تلقائي كل 8 ث", "Fleet": "الأسطول", "All bases": "كل القواعد", "Selected drone": "الدرون المختار", "Battery": "البطارية", "Time left": "الوقت المتبقي", "Altitude": "الارتفاع", "Speed": "السرعة", "Flight": "الطيران", "Take off": "إقلاع", "Land": "هبوط", "Return home": "العودة للقاعدة", "Pause": "إيقاف مؤقت", "Resume mission": "استئناف المهمة", "Autonomous mission": "مهمة ذاتية", "Camera": "الكاميرا", "Gimbal": "الجيمبال", "Forward": "للأمام", "Look down": "للأسفل", "Navigate": "التنقل", "Fly to a point": "طيران إلى نقطة", "Go": "اذهب", "Flight parameters": "معايير الطيران", "Set": "تعيين", "Emergency stop (motors off)": "إيقاف طارئ (إطفاء المحركات)", "Command log": "سجل الأوامر", "Simulated drone — commands go to the simulator, not to an aircraft.": "درون محاكى — الأوامر تذهب للمحاكي وليس لطائرة.", "Holding": "ثابت", "Taking off": "يقلع", "Returning home": "يعود للقاعدة", "Landing": "يهبط", "Stopped": "متوقف", "No link": "لا اتصال", "Unavailable": "غير متاح", "Waiting for drone…": "بانتظار رد الدرون…", "Investigate": "تحقّق", "Return to mission": "العودة للمهمة", "Not relevant": "غير ذي صلة", "Mark as FOUND…": "تأكيد العثور…", "Needs attention": "يحتاج انتباه", "Investigating": "قيد التحقق", "FOUND": "تم العثور", "Open the evidence review": "افتح مراجعة الدليل", "model output (YOLO)": "مخرجات النموذج (YOLO)", "A detection is a lead, not a confirmed person. The operator decides.": "الرصد مؤشر وليس شخصاً مؤكداً. القرار للمشغّل.", "Cancel": "إلغاء", "Search assignment": "مهمة البحث", "Available drones": "الدرونات المتاحة", "Last seen": "آخر ظهور", "Area": "المنطقة", "Track spacing": "تباعد المسارات", "Plan": "الخطة", "Environment": "البيئة", "Approved in the Operations Deck": "معتمدة في غرفة العمليات", "Select at least one drone": "اختر درون واحد على الأقل", "Fix the ✕ checks first": "عالج الفحوصات ✕ أولاً", "Close": "إغلاق", "Yes, deploy": "نعم، أطلق", "Back": "رجوع", "Stop motors": "أطفئ المحركات", "Fly there": "طِر هناك", "Record as FOUND": "سجّل كـ\"تم العثور\"", "Location": "الموقع", "Seen by": "رصده", "Evidence": "الدليل", "Status": "الحالة", "Connection": "الاتصال", "GPS": "GPS", "Wind": "الرياح", "Heading": "الاتجاه", "Mission": "المهمة", "Signal": "الإشارة", "Base": "القاعدة",
    // shell
    'Show details': 'عرض التفاصيل', 'Hide details': 'إخفاء التفاصيل', 'Analyse a drone image': 'تحليل صورة درون', 'Hide image analysis': 'إخفاء تحليل الصورة', 'Flight settings': 'إعدادات الطيران', 'Hide flight settings': 'إخفاء إعدادات الطيران', 'Searches the most likely core first': 'يبحث في النطاق الأرجح أولاً', 'Show fewer': 'عرض أقل',
    'Operations Deck': 'غرفة العمليات', 'Reset view': 'إعادة العرض', 'Set position': 'تحديد الموقع', 'Live wind': 'الرياح الحالية', 'Analyse image': 'تحليل الصورة', 'Apply review': 'تطبيق المراجعة', 'Start real scan': 'بدء المسح الحقيقي', 'Stop real scan': 'إيقاف المسح', 'Drone image analysis': 'تحليل صور الدرون', 'View all cases': 'كل الحالات', '+ New distress report': '+ بلاغ استغاثة جديد', 'Border Guard · Red Sea SAR': 'حرس الحدود · البحث والإنقاذ بالبحر الأحمر',
    'Reports · drones · voice calls': 'البلاغات · الدرونات · المكالمات', 'Every critical case has drones searching or a unit on the way.': 'كل الحالات الحرجة عليها درونات أو وحدة في الطريق.', 'Open case': 'فتح الحالة',
    'Voice agent': 'المساعد الصوتي', 'All Cases': 'كل الحالات', 'Fleet & Bases': 'الأسطول والقواعد', 'Voice Agent': 'المساعد الصوتي',
    'Active cases by priority · click a row to open it on the Operations Deck': 'الحالات النشطة حسب الأولوية · اضغط على صف لفتحه في غرفة العمليات',
    'Reports, response times and outcomes': 'البلاغات وأزمنة الاستجابة والنتائج', 'Drones and their bases along the coast': 'الدرونات وقواعدها على الساحل',
    'Calls answered by the Tawq voice agent for people reporting by phone': 'مكالمات أجاب عليها مساعد طوق الصوتي للمبلّغين بالهاتف',
    'TAWQ': 'طَوْق', 'Operations': 'العمليات', 'Dashboard': 'لوحة القيادة', 'Drone live feed': 'بث الدرون المباشر', '3D drone view': 'عرض الدرون ثلاثي الأبعاد', 'View in 3D': 'عرض ثلاثي الأبعاد', 'Overview': 'نظرة عامة', 'Free': 'تجوّل حر', '3rd person': 'منظور خارجي', '1st person': 'كاميرا الدرون', 'Google 3D': 'جوجل ثلاثي الأبعاد', 'Basic 3D map': 'خريطة ثلاثية أساسية', 'Camera tilt': 'ميل الكاميرا', 'No drone mission running': 'لا توجد مهمة درون جارية', 'Go to Dashboard': 'اذهب للوحة القيادة', 'Voice off': 'الصوت مطفأ', 'Tawq Ops is off · tap to talk': 'طوق متوقف · اضغط للتحدث', 'Hands-free: talk any time, on any page': 'بدون يدين: تحدّث في أي وقت وفي أي صفحة', "Ops assistant": "المساعد التشغيلي", "Reads every report and drone for you": "يقرأ كل البلاغات والدرونات لك", "Brief me": "لخّص لي", "Drones now": "الدرونات الآن", "Most urgent": "الأكثر إلحاحاً", "Anyone found?": "هل عُثر على أحد؟", "Ask about any case or drone…": "اسأل عن أي بلاغ أو درون…", "Follow drone": "تتبّع الدرون", "Drone camera": "كاميرا الدرون", "Top-down": "من الأعلى", "Free fly": "طيران حر", "Uplink": "الاتصال", "Fleet list": "قائمة الأسطول", "Live telemetry": "القياسات المباشرة", "Live": "مباشر", "Power system": "نظام الطاقة", "Telemetry is simulated from the mission plan.": "القياسات محاكاة من خطة المهمة.", "Navigation": "الملاحة", "Mission map": "خريطة المهمة", "Flight control": "التحكم بالطيران", "Auto-track person": "تتبّع الشخص تلقائياً", "Drop life ring": "إسقاط طوق نجاة", "Survivor detection": "كشف الناجين", "Night vision": "رؤية ليلية", "Thermal scan": "مسح حراري", "Flight paths": "مسارات الطيران", "Next drone": "الدرون التالي", "Snapshot": "لقطة", "Airspeed": "السرعة الجوية", "Vertical speed": "السرعة العمودية", "Signal strength": "قوة الإشارة", "Battery level": "مستوى البطارية", "Remaining energy": "الطاقة المتبقية", "Est. flight left": "الطيران المتبقي", "Voltage · current": "الجهد · التيار", "Distance left": "المسافة المتبقية", "Bearing": "الاتجاه", "ETA home": "الوصول للقاعدة", "Searching": "يبحث", "En route": "في الطريق", "Returning": "عائد", "Landed": "هبط", "Base": "القاعدة", 'Turn on Google 3D': 'شغّل جوجل ثلاثي الأبعاد', 'Use Google 3D': 'استخدم جوجل ثلاثي الأبعاد', 'Not now': 'ليس الآن', 'Loading Google 3D…': 'جارٍ تحميل جوجل ثلاثي الأبعاد…', 'Select a case on the Dashboard and press “Launch drone search”. The flight appears here in 3D.': 'اختر بلاغاً من لوحة القيادة واضغط «أطلق بحث الدرون». ستظهر الرحلة هنا بالأبعاد الثلاثية.', 'Cases': 'البلاغات', 'Analytics': 'التحليلات',
    'Statistics': 'الإحصاءات', 'Resources': 'الموارد', 'Fleet & bases': 'الأسطول والقواعد', 'Tawq voice agent': 'وكيل طَوْق الصوتي', 'Open reporter app': 'افتح تطبيق المبلّغ',
    'Connecting…': 'جارٍ الاتصال…', 'Live · shared': 'مباشر · مشترك', 'Reconnecting…': 'إعادة الاتصال…', 'Operations room': 'غرفة العمليات', 'Border Guard · Western sector': 'حرس الحدود · القطاع الغربي',
    'Search case, place, beach or port…': 'ابحث عن بلاغ أو مكان أو شاطئ أو ميناء…', 'Alerts': 'التنبيهات', 'Light mode': 'الوضع الفاتح', 'Dark mode': 'الوضع الداكن',
    // KPIs
    'Active cases': 'بلاغات نشطة', 'Awaiting review': 'بانتظار المراجعة', 'confirm to dispatch': 'أكّد لإطلاق الفرق', 'Drones airborne': 'درونات في الجو', 'Report → launch': 'من البلاغ للإطلاق',
    'median': 'الوسيط', 'Found today': 'عُثر عليهم اليوم', 'bases': 'قواعد',
    // map
    'Operations map': 'خريطة العمليات', 'LIVE': 'مباشر', 'Probability': 'الاحتمالية', 'Set last-seen point': 'حدّد آخر نقطة', 'Set LKP': 'حدّد آخر نقطة', 'Saudi Arabia': 'المملكة',
    'Critical': 'حرج', 'High': 'عالٍ', 'Medium': 'متوسط', 'Low': 'منخفض', 'Drone': 'درون', 'Search area': 'منطقة البحث', 'Night': 'ليلي',
    // queue
    'Priority queue': 'قائمة الأولوية', 'All': 'الكل', 'Man overboard': 'سقوط من قارب', 'Missing swimmer': 'سبّاح مفقود', 'Missing diver': 'غوّاص مفقود', 'Disabled boat': 'قارب معطّل',
    'Jet ski': 'دباب بحري', 'Other': 'أخرى', 'No active cases in this category.': 'لا توجد بلاغات نشطة في هذا التصنيف.', 'NEW': 'جديد',
    'new': 'جديد', 'confirmed': 'مؤكَّد', 'dispatched': 'تم الإطلاق', 'searching': 'بحث جارٍ', 'found': 'عُثر عليه', 'closed': 'مغلق',
    'Drones in the air': 'درونات في الجو', 'No drone missions yet. Select a case and press “Launch drone search”.': 'لا توجد مهام درون بعد. اختر بلاغاً واضغط «أطلق بحث الدرون».', 'No drones in the air.': 'لا توجد درونات في الجو.',
    'Area covered': 'المساحة المغطّاة', 'Probability of success': 'احتمال النجاح', 'Drones': 'درونات', 'Flight time': 'زمن الطيران',
    // case card
    'Selected case': 'البلاغ المحدد', 'Pick a case on the map or in the queue.': 'اختر بلاغاً من الخريطة أو القائمة.', 'Incident': 'الحادثة', 'Missing': 'المفقود', 'Description': 'الوصف',
    'Last seen': 'آخر ظهور', 'Reporter phone': 'جوال المبلّغ', 'Call': 'اتصال', 'not given yet': 'لم يُضف بعد', 'Position': 'الموقع', 'Place': 'المكان', 'Reporter': 'المبلّغ', 'Confirm report': 'تأكيد البلاغ', 'Close case': 'إغلاق البلاغ', 'Reopen': 'إعادة فتح',
    'AI brief': 'ملخّص ذكي', 'Set position on map': 'حدّد الموقع على الخريطة', 'Mark person found': 'تم العثور على الشخص', 'Messages with the reporter appear here and in their app.': 'الرسائل مع المبلّغ تظهر هنا وفي تطبيقه.',
    'Message the reporter…': 'اكتب للمبلّغ…', 'Send': 'إرسال', 'AI brief is not available in this view': 'الملخّص الذكي غير متاح هنا', 'Child swimmer': 'طفل سبّاح', 'no flotation': 'بلا وسيلة طفو',
    'vulnerable': 'فئة هشّة', 'No life jacket': 'بلا سترة نجاة', 'Life jacket': 'سترة نجاة', 'estimated': 'تقديري', 'min ago': 'دقيقة مضت', 'agent': 'وكيل', 'form': 'نموذج', 'voice': 'صوت', 'app': 'تطبيق',
    // planner
    'Search planner': 'مخطّط البحث', 'IAMSAR-style': 'وفق IAMSAR', 'Object': 'الهدف', 'Altitude': 'الارتفاع', 'Speed': 'السرعة', 'Person, no flotation': 'شخص بلا طفو', 'Person, life jacket': 'شخص بسترة نجاة',
    'Life raft': 'قارب نجاة', 'Small boat': 'قارب صغير', 'Datum (most likely position now)': 'النقطة المرجعية (الموقع الأرجح الآن)', 'Drift': 'الانجراف', 'Leeway': 'انجراف الرياح', 'Sortie radius': 'نصف قطر الطلعة',
    'Area': 'المساحة', 'Footprint': 'عرض المسح', 'Track spacing': 'تباعد المسارات', 'GSD (4K)': 'دقة البكسل (4K)', 'Head @1280': 'الرأس @1280', 'P(detect)/pass': 'احتمال الرصد/مرور',
    'POC': 'احتمال الوجود', 'POD': 'احتمال الرصد', 'POS': 'احتمال النجاح', 'Search time': 'زمن البحث', 'Endurance': 'التحمّل', 'Drones for 30 min': 'درونات لـ٣٠ دقيقة',
    'Max altitude for 10 px': 'أقصى ارتفاع لـ١٠ بكسل', 'Launch drone search': 'أطلق بحث الدرون', 'Pause': 'إيقاف مؤقت', 'Resume': 'استئناف', 'Return to base': 'العودة للقاعدة',
    'Re-plan & relaunch': 'إعادة التخطيط والإطلاق', 'Select a case first': 'اختر بلاغاً أولاً', 'No free drones': 'لا توجد درونات متاحة',
    'Wind or visibility is beyond drone limits — dispatch a boat or helicopter.': 'الرياح أو الرؤية تتجاوز حدود الدرون — أرسل قارباً أو مروحية.',
    // conditions
    'Sea & flight conditions': 'ظروف البحر والطيران', 'Wind': 'الرياح', 'Sea state': 'حالة البحر', 'Daylight': 'نهار', 'Twilight': 'شفق', 'Fly': 'طيران', 'No-fly': 'ممنوع الطيران',
    'Drone limit 30 kt': 'حد الدرون ٣٠ عقدة', 'Wind kt': 'الرياح (عقدة)', 'From °': 'من (°)', 'Visibility km': 'الرؤية (كم)', 'Current kn': 'التيار (عقدة)', 'To °': 'إلى (°)', 'Water °C': 'الماء (°م)',
    'typical': 'قيم نموذجية', 'observed': 'مرصودة', 'Waves': 'الأمواج', 'Current': 'التيار', 'Sun': 'الشمس', 'Water': 'الماء', 'Visibility': 'الرؤية', 'Drone limit': 'حد الدرون',
    // alert
    'Show': 'اعرض', 'Confirm & send boat': 'أكّد وأرسل قارباً', 'Reject': 'رفض', 'Person located': 'تم تحديد موقع الشخص', 'Person found': 'تم العثور على الشخص',
    // console
    'Detections this flight': 'الرصد في هذه الرحلة', '1× real time': '١× الزمن الحقيقي', 'Launch a search from the dashboard planner to see live telemetry.': 'أطلق بحثاً من مخطّط لوحة القيادة لعرض البيانات الحية.',
    'Battery': 'البطارية', 'Mode': 'الوضع', 'Distance': 'المسافة', 'Nothing detected yet.': 'لم يُرصد شيء بعد.', 'All drones ordered back to base': 'صدر أمر بعودة كل الدرونات',
    // cases page
    'All cases': 'كل البلاغات', 'Filter…': 'تصفية…', 'All statuses': 'كل الحالات', 'Case': 'البلاغ', 'Priority': 'الأولوية', 'Language': 'اللغة', 'Channel': 'القناة', 'Status': 'الحالة',
    'Reported': 'وقت البلاغ', 'No cases.': 'لا توجد بلاغات.',
    // stats
    'Reports per day': 'البلاغات يومياً', 'last 14 days': 'آخر ١٤ يوماً', 'Distribution by incident': 'التوزيع حسب الحادثة', 'Report → drone launch': 'من البلاغ لإطلاق الدرون', 'minutes': 'دقائق',
    'Languages & channels': 'اللغات والقنوات', 'Reports by hour of day': 'البلاغات حسب الساعة', 'Outcomes': 'النتائج', 'Reports': 'البلاغات', 'all time': 'منذ البداية', 'People found': 'أشخاص عُثر عليهم',
    'Avg report → launch': 'متوسط البلاغ للإطلاق', 'Languages': 'اللغات', 'Arabic': 'العربية', 'English': 'الإنجليزية', 'Urdu': 'الأردية', 'Hindi': 'الهندية', 'Filipino': 'الفلبينية', 'Bengali': 'البنغالية', 'French': 'الفرنسية',
    'App form': 'نموذج التطبيق', 'Voice call': 'مكالمة صوتية', 'Web form': 'نموذج ويب', 'Voice agent': 'الوكيل الصوتي', 'AI chat': 'محادثة ذكية', 'Agent': 'وكيل', 'Voice': 'صوت',
    'Found': 'عُثر عليه', 'Closed': 'مغلق', 'Active': 'نشط',
    // fleet & voice
    'ready': 'جاهزة', 'in mission': 'في مهمة', 'Drones in mission': 'درونات في مهمة', 'Agent ID': 'معرّف الوكيل', 'Call': 'مكالمة', 'Call data': 'بيانات المكالمة', 'App tools': 'أدوات التطبيق',
    'Calls received by the voice agent': 'المكالمات التي استقبلها الوكيل الصوتي', 'Auto-import every minute': 'استيراد تلقائي كل دقيقة', 'Import calls': 'استيراد المكالمات', 'Loading calls…': 'جارٍ تحميل المكالمات…',
    'Open voice test page': 'افتح صفحة تجربة الصوت', 'Try it in the app': 'جرّبه في التطبيق', 'Create case': 'أنشئ بلاغاً', 'Could not read calls from ElevenLabs': 'تعذّرت قراءة المكالمات من ElevenLabs',
    '14 fields extracted after every call': '١٤ حقلاً تُستخرج بعد كل مكالمة', 'Speed / stability': 'السرعة / الثبات',
    'No calls yet. Open the voice test page or the app’s Tawq screen to make one.': 'لا توجد مكالمات بعد. افتح صفحة تجربة الصوت أو شاشة طَوْق في التطبيق.',
    'Report confirmed by operator': 'أكّد المشغّل البلاغ', 'Case closed': 'أُغلق البلاغ', 'Case reopened': 'أُعيد فتح البلاغ', 'No activity yet.': 'لا يوجد نشاط بعد.',
    'Jeddah': 'جدة', 'Flight settings': 'إعدادات الطيران', 'Technical details': 'تفاصيل فنية', 'Chance of success': 'فرصة النجاح', 'Survival time': 'زمن النجاة',
    'Edit observed conditions': 'عدّل الظروف المرصودة', 'Fleet & bases': 'الأسطول والقواعد', 'critical': 'حرج', 'high': 'عالٍ', 'medium': 'متوسط', 'low': 'منخفض',
    'Calm': 'هادئ', 'Light air': 'نسيم خفيف جداً', 'Light breeze': 'نسيم خفيف', 'Gentle breeze': 'نسيم لطيف', 'Moderate breeze': 'نسيم معتدل', 'Fresh breeze': 'نسيم نشط',
    'Strong breeze': 'رياح قوية', 'Near gale': 'شبه عاصفة', 'Gale': 'عاصفة', 'Strong gale': 'عاصفة قوية', 'Storm': 'عاصفة شديدة', 'Violent storm': 'عاصفة عنيفة', 'Hurricane': 'إعصار',
    'under 15 min': 'أقل من ١٥ د', '30–90 min': '٣٠–٩٠ د', '1–3 h': '١–٣ س', '1–6 h': '١–٦ س', '2–40 h': '٢–٤٠ س', '3 h – indefinite': '٣ س – مفتوح', 'indefinite (exhaustion-limited)': 'مفتوح (حسب الإرهاق)',
    'Typical values for the area and month until you enter observed ones; they feed drift, sea state and detection odds.': 'قيم نموذجية للمنطقة والشهر حتى تُدخل المرصودة؛ تُستخدم للانجراف وحالة البحر واحتمال الرصد.',
    'Rescue portal': 'بوابة الإنقاذ', 'Open console': 'افتح وحدة التحكم'
  };
  const PATTERNS = [
    [/^Show (\d+) more updates?$/, 'عرض $1 تحديثات أخرى'], [/^Show all (\d+) active cases$/, 'عرض كل الحالات النشطة ($1)'], [/^Show (\d+) found and closed cases?$/, 'عرض الحالات المنتهية والمغلقة ($1)'],
    [/^(\d+) active$/, '$1 نشطة'], [/^(\d+) critical$/, '$1 حرجة'], [/^(\d+) min$/, '$1 د'], [/^(\d+) h (\d+) m$/, '$1 س $2 د'], [/^(\d+) h$/, '$1 س'],
    [/^(\d+) min ago$/, 'قبل $1 د'], [/^(\d+) bases$/, '$1 قاعدة'], [/^(\d+) events$/, '$1 حدث'], [/^(\d+) m$/, '$1 م'], [/^Altitude (\d+) m$/, 'الارتفاع $1 م'], [/^Speed (\d+) m\/s$/, 'السرعة $1 م/ث'],
    [/^Wind from (\w+)$/, 'رياح من $1'], [/^Current to (\w+)$/, 'تيار نحو $1'], [/^BF (\d+)$/, 'بوفورت $1'], [/^Case (.+)$/, 'بلاغ $1'], [/^Waves ([\d.]+) m$/, 'الأمواج $1 م'], [/^Water$/, 'الماء'], [/^(\d+) critical · (\d+)$/, '$1 حرج · $2']
  ];
  const lookup = (t) => {
    const k = t.trim(); if (!k) return null;
    if (AR[k]) return t.replace(k, AR[k]);
    for (const [re, to] of PATTERNS) if (re.test(k)) return t.replace(k, k.replace(re, to));
    if (k.includes(' · ')) { let hit = false; const parts = k.split(' · ').map((p) => { const x = lookup(p); if (x != null) { hit = true; return x.trim(); } return p; }); if (hit) return t.replace(k, parts.join(' · ')); }
    return null;
  };
  const ORIG = '__en';
  function trNode(n) {
    if (n.nodeType === 3) {
      if (n.parentNode && /^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)) return;
      const src = n[ORIG] != null && n.nodeValue === n.__ar ? n[ORIG] : n.nodeValue;
      const out = lookup(src);
      if (out != null && out !== n.nodeValue) { n[ORIG] = src; n.__ar = out; n.nodeValue = out; }
      return;
    }
    if (n.nodeType !== 1) return;
    for (const a of ['placeholder', 'aria-label', 'title']) {
      const v = n.getAttribute(a); if (!v) continue;
      const key = 'data-en-' + a, src = n.getAttribute(key) || v, out = lookup(src);
      if (out != null && out !== v) { n.setAttribute(key, src); n.setAttribute(a, out); }
    }
    for (const c of n.childNodes) trNode(c);
  }
  function restore(root) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) if (n[ORIG] != null && n.nodeValue === n.__ar) n.nodeValue = n[ORIG];
    root.querySelectorAll('[data-en-placeholder],[data-en-aria-label],[data-en-title]').forEach((el) => ['placeholder', 'aria-label', 'title'].forEach((a) => { const v = el.getAttribute('data-en-' + a); if (v) { el.setAttribute(a, v); el.removeAttribute('data-en-' + a); } }));
  }
  let lang = 'en', obs = null;
  function setLang(l) {
    lang = l === 'ar' ? 'ar' : 'en';
    try { localStorage.setItem('tawq.plang', lang); } catch (e) { /* ignore */ }
    const root = document.getElementById('portal'); if (!root) return;
    root.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr'); root.setAttribute('lang', lang);
    document.querySelectorAll('[data-plang]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.plang === lang));
    if (obs) { obs.disconnect(); obs = null; }
    if (lang === 'ar') {
      trNode(root);
      obs = new MutationObserver((muts) => {
        obs.disconnect();
        for (const m of muts) { if (m.type === 'characterData') trNode(m.target); else m.addedNodes.forEach(trNode); }
        obs.observe(root, { childList: true, subtree: true, characterData: true });
      });
      obs.observe(root, { childList: true, subtree: true, characterData: true });
    } else restore(root);
  }
  /* light / dark: one setting shared by the portal and the app */
  function setTheme(th) {
    const dark = th === 'dark';
    try { localStorage.setItem('tawq.theme.v41', dark ? 'dark' : 'light'); } catch (e) { /* ignore */ }
    document.querySelectorAll('link[data-light-theme]').forEach((l) => { l.disabled = dark; });
    document.querySelectorAll('link[data-dark-theme]').forEach((l) => { l.disabled = !dark; });
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.querySelectorAll('[data-ptheme]').forEach((b) => { b.setAttribute('aria-label', dark ? 'Light mode' : 'Dark mode'); b.innerHTML = dark ? SUN : MOON; });
    const T = window.TAWQ; if (T && T.portalMap && T.setImagery) T.setImagery(T.portalMap, dark ? 'night' : 'natural');
    document.dispatchEvent(new CustomEvent('tawq:theme', { detail: { dark } }));
  }
  const SUN = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  const MOON = '<svg viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  window.TAWQ_PORTAL_UI = { setLang, setTheme, get lang() { return lang; } };
  document.addEventListener('click', (e) => {
    const l = e.target.closest('[data-plang]'); if (l) { setLang(l.dataset.plang); return; }
    const th = e.target.closest('[data-ptheme]'); if (th) setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  });
  const init = () => {
    let l = 'en', th = 'light';   /* TAWQ V4.1 colours on the light dashboard by default; the dark navy version is one click away */
    try { l = localStorage.getItem('tawq.plang') || 'en'; th = localStorage.getItem('tawq.theme.v41') || 'light'; } catch (e) { /* ignore */ }
    setTheme(th); setLang(l);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
