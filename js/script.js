	/* * MUC Attendance Management System
	 * May University in Cairo (جامعة مايو بالقاهرة)
	 * Master Client Controller
	 */
	// ==========================================
	// MUC i18n Engine — English (Default) / Arabic
	// ==========================================
	const LANG_KEY = "muc_lang";
	let currentLang = localStorage.getItem(LANG_KEY) || "en";
	function getLang() { return currentLang; }
	function LOCALE() { return currentLang === "ar" ? "ar-EG" : "en-US"; }
	
	const EXACT_I18N = { "ت": "L", "ع": "E", "غ": "A", "✔": "✔", "–": "–" };
	
	const PATTERNS_I18N = [
	  [/(\d{1,2}:\d{2})\s*ص(?![\u0600-\u06FF])/g, "$1 AM"],
	  [/(\d{1,2}:\d{2})\s*م(?![\u0600-\u06FF])/g, "$1 PM"],
	  [/الطلاب:\s*(\d+)\s*طالب/g, "Students: $1"],
	  [/عدد الطلاب المعروضين:\s*(\d+)\s*طالب/g, "Students shown: $1"],
	  [/\((\d+)\s*مخفي عندك\)/g, "($1 hidden for you)"],
	  [/كم الدرجة العظمى ل\s*\((.*?)\)؟/g, "What is the maximum score for ($1)?"],
	  [/الدرجة العظمى ل\s*\((.*?)\) هي ([\d.]+)/g, "The maximum score for ($1) is $2"],
	  [/تمت إضافة عمود \((.*?)\) بنجاح وحفظه للجميع\./g, "Column ($1) was added successfully and saved for everyone."],
	  [/تمت إضافة الطالب \((.*?)\) بنجاح إلى المقرر!/g, "Student ($1) was added to the course successfully!"],
	  [/تم حذف الطالب \((.*?)\) من هذا المقرر بنجاح\./g, "Student ($1) was removed from this course."],
	  [/هل أنت متأكد من حذف الطالب \((.*?)\) من هذا المقرر وإلغاء قيده؟/g, "Are you sure you want to remove student ($1) from this course and unenroll them?"],
	  [/الباركود بيتجدد كل (\d+) ثانية/g, "Code refreshes every $1 seconds"]
	];
	
	const DICT_I18N = {
	    // الأيام والجروبات والمصطلحات الفرعية
	  "الأحد": "Sun",
	  "الإثنين": "Mon",
	  "الاثنين": "Mon",
	  "الثلاثاء": "Tue",
	  "الأربعاء": "Wed",
	  "الخميس": "Thu",
	  "الجمعة": "Fri",
	  "السبت": "Sat",
	  "جروب 1": "Group 1",
	  "جروب 2": "Group 2",
	  "جروب 3": "Group 3",
	  "جروب 4": "Group 4",
	  "جروب 5": "Group 5",
	  "جروب 6": "Group 6",
	  "(الدفعة كاملة)": "(All Cohort)",
	  "(مجموعاتك)": "(Your Groups)",
	  "جلسات مكتملة:": "Completed Sessions:",
	  "جلسات مكتملة": "Completed Sessions",
	  "حذف": "Delete",
	  "الفصل الدراسي الأول": "First Semester",
	  "الفصل الدراسي الثاني": "Second Semester",
	  "الفصل الدراسي الصيفي": "Summer Semester",
	  "الوقت الافتراضي الموصى به لمنع تصوير وتمرير الرمز بين الطلاب هو 20 ثانية.": "Recommended default to prevent students from sharing the code is 20s.",
	  "يُسجل الطالب متأخراً (Late) بدلاً من حاضر في حال مسح الرمز بعد هذا الوقت من بدء المحاضرة.": "Student is marked Late instead of Present if scanned after this time.",
	  // تسجيل الدخول
	  "جامعة مايو بالقاهرة": "May University in Cairo",
	  "جامعة مايو": "May University",
	  "بوابة أعضاء هيئة التدريس": "Faculty Portal",
	  "بوابة أعضاء هيئة التدريس | Doctor Portal": "Faculty Portal",
	  "البريد الجامعي الرسمي": "Official University Email",
	  "كلمة المرور": "Password",
	  "تذكر تسجيل الدخول": "Remember me",
	  "نسيت كلمة المرور؟": "Forgot password?",
		"إدارة المقرر والسكاشن": "Course & Sections Setup",
	  "تسجيل الدخول للمنظومة": "Sign In",
	  "جاري التحقق...": "Verifying...",
	  "نظام معتمد لإدارة الحضور الذكي — جامعة مايو بالقاهرة": "Accredited Smart Attendance System — May University in Cairo",
	  "تم تصميم وتنفيذ البرنامج بواسطة فريق عمل كلية الحاسبات والذكاء الاصطناعي جامعة مايو بالقاهرة": "Designed and developed by Faculty of Computers & AI, May University in Cairo",
	  "تم تسجيل الدخول بنجاح. أهلاً بك دكتور.": "Signed in successfully. Welcome.",
	  "مرحباً بك يا مسؤول المنظومة. جاري تحويلك للوحة الإدارة...": "Welcome Admin. Redirecting to admin panel...",
	  "هل تريد تسجيل الخروج من منظومة جامعة مايو؟": "Do you want to log out of the MUC system?",
	  "تم تسجيل الخروج بنجاح.": "Logged out successfully.",
	  "تسجيل الخروج": "Logout",
	
	  // القوائم والشريط العلوي
	  "MUC Attendance": "MUC Attendance",
	  "كورساتي": "Courses & Schedule",
	  "المقررات الدراسية": "Academic Courses",
	  "المقررات والجدول الدراسي": "Courses & Schedule",
	  "كشف الحضور": "Attendance Sheet",
	  "شيت الدرجات": "Gradebook",
	  "الإعدادات": "Settings",
	  "دكتور المادة": "Course Instructor",
	  "عضو هيئة تدريس": "Faculty Member",
	  "مهنس/مهندسة — ": "Eng. — ",
	  "تغيير المظهر": "Toggle Theme",
	  "تثبيت البرنامج على جهازك": "Install App",
	  "اللوحة الرئيسية": "Dashboard",
	
	  // الإحصائيات وجدول اليوم
	  "محاضرات اليوم": "Today's Lectures",
	  "إجمالي المقررات": "Total Courses",
	  "إجمالي الطلاب المسجلين": "Total Enrolled",
	  "الحضور اليوم": "Attended Today",
	  "الغياب اليوم": "Absent Today",
	  "نسبة الحضور العامة": "Overall Attendance",
	  "جدول محاضرات اليوم": "Today's Schedule",
	  "المحاضرات المقررة لعضو هيئة التدريس اليوم بجامعة مايو": "Scheduled sessions for faculty member today",
	  "لا توجد مقررات مسندة إليك حتى الآن.": "No courses assigned to you yet.",
	  "المحاضرة القادمة:": "Next session:",
	  "محاضرة #": "Lecture #",
	  "سكشن": "Section",
	  "معمل": "Lab",
	  "محاضرة": "Lecture",
	  "بدء المحاضرة": "Start Lecture",
	  "بدء السكشن": "Start Section",
	  "بدء العملي": "Start Lab",
	  "جاري فتح الجلسة...": "Opening session...",
	  "قاعة": "Room",
	  "مدرج رئيسي": "Main Hall",
	  "قاعة السكشن": "Section Room",
	  "معمل المقرر": "Lab Room",
	
	  // كشف الحضور
	  "كشف حضور مقرر:": "Attendance Sheet:",
	  "عرض في الكشف:": "View Filter:",
	  "محاضرات الدكتور فقط (الأساسي)": "Doctor Lectures Only (Default)",
	  "كافة الجلسات (محاضرات + سكاشن + معامل)": "All Sessions (Lectures + Sections + Labs)",
	  "السكاشن والمعامل فقط": "Sections & Labs Only",
	  "ابحث بالاسم أو الرقم الجامعي...": "Search by name or student ID...",
	  "🔍 ابحث بالاسم أو الرقم الجامعي...": "🔍 Search by name or student ID...",
	  "الترتيب: الرقم الجامعي (تصاعدي)": "Sort: Student ID (Asc)",
	  "الترتيب: الرقم الجامعي (تنازلي)": "Sort: Student ID (Desc)",
	  "الترتيب: أبجدياً بالاسم (أ - ي / A - Z)": "Sort: Name (A - Z)",
	  "الترتيب: أبجدياً بالاسم (ي - أ / Z - A)": "Sort: Name (Z - A)",
	  "الترتيب: الأكثر غياباً (حرمان أولاً ⚠️)": "Sort: Most Absent (Debarred First ⚠️)",
	  "الترتيب: الأكثر التزاماً (بدون غياب)": "Sort: Most Committed (No Absence)",
	  "الكل (": "All (",
	  "إنذار (": "Warning (",
	  "حرمان (": "Debarred (",
"تصدير Excel": "Export Excel",
  "استيراد حضور من Excel": "Import Attendance (Excel)",
		"ألوان الصفوف:": "Row Colors:",
	  "بدون غياب": "No Absence",
	  "غياب مرة": "1 Absence",
	  "غياب مرتين": "2 Absences",
	  "3 غيابات أو أكتر": "3+ Absences",
	  "3 غيابات أو أكثر": "3+ Absences",
	  "الرقم الجامعي": "Academic ID",
	  "اسم الطالب": "Student Name",
	  "المجموعة": "Group",
	  "حضور": "Present",
	  "تأخير": "Late",
	  "غياب": "Absent",
	  "عذر": "Excused",
	  "النسبة": "Rate",
	  "الموقف": "Status",
	  "منتظم": "Regular",
	  "إنذار": "Warning",
	  "حرمان": "Debarred",
	  "حرمان (تجاوز 25%)": "Debarred (>25%)",
	  "إنذار أكاديمي": "Academic Warning",
	  "لا يوجد طلاب ينطبق عليهم هذا الفلتر.": "No students match this filter.",
	  "حذف هذه الجلسة التجريبية": "Delete this session",
	
	  // شيت الدرجات
	  "شيت رصد أعمال السنة والدرجات": "Grades & Coursework Sheet",
	  "رصد درجات الكويزات، الميدتيرم، والتقييمات مع الحفظ التلقائي وتصدير إكسيل": "Record quizzes, midterms, and evaluations with auto-save & Excel export",
	  "كل مجموعاتي": "All My Groups",
	  "الترتيب: الدرجات (من الأعلى للأقل 🏆)": "Sort: Highest Score First 🏆",
	  "الترتيب: الدرجات (من الأقل للأعلى)": "Sort: Lowest Score First",
	  "إضافة طالب للمقرر (+)": "Add Student (+)",
	  "إضافة عمود تقييم (+)": "Add Assessment Column (+)",
	  "شروط تلوين الصفوف": "Row Color Rules",
	  "تصدير شيت الدرجات (Excel)": "Export Grades (Excel)",
	  "شيت درجات:": "Gradebook:",
	  "(بوابة المعيد)": "(TA Portal)",
	  "(بوابة الدكتور - الماستر)": "(Doctor Portal - Master)",
	  "الفرقة": "Year",
	  "التقييمات:": "Assessments:",
	  "المجموع": "Total",
	  "المجموع الكلي": "Grand Total",
	  "حذف الطالب من المقرر": "Delete student",
	  "إلغاء قيد الطالب من المقرر": "Unenroll student",
	  "إخفاء العمود": "Hide column",
	  "غير موجود": "Not set",
	  "لا يوجد طلاب مسجلين في هذا المقرر حالياً.": "No students enrolled in this course.",
	
	  // النوافذ والإعدادات
	  "ضبط شروط تلوين صفوف الطلاب": "Student Row Coloring Rules",
	  "حدد الشروط والألوان التي تريد تلوين صف الطالب بها تلقائياً (من لم ينطبق عليه شرط يظل أبيض عادي):": "Set rules and colors to automatically highlight student rows:",
	  "إضافة شرط جديد:": "Add New Rule:",
	  "تطبيق الشرط على:": "Apply Condition To:",
	  "العملية:": "Operation:",
	  "أقل من (<)": "Less Than (<)",
	  "أقل من أو يساوي (≤)": "Less Than or Equal (≤)",
	  "أكبر من أو يساوي (≥)": "Greater Than or Equal (≥)",
	  "أكبر من (>)": "Greater Than (>)",
	  "يساوي (=)": "Equals (=)",
	  "الدرجة:": "Grade / Value:",
	  "مثال: 20": "e.g. 20",
	  "لون تظليل الصف:": "Row Color:",
	  "أحمر تنبيه": "Alert Red",
	  "حفظ وإضافة هذا الشرط": "Save & Add Rule",
	  "إعدادات جلسات الحضور الأكاديمية": "Attendance Session Settings",
	  "ضبط ضوابط التحديث التلقائي لرمز الـ QR واحتساب التأخير": "Configure QR auto-refresh and late attendance threshold",
	  "معدل تحديث رمز QR (بالثواني)": "QR Refresh Interval (Seconds)",
	  "فترة احتساب التأخير (بالدقائق)": "Late Attendance Threshold (Minutes)",
	  "عدد الغيابات للإنذار": "Absences for Warning",
	  "عدد الغيابات للحرمان": "Absences for Debarment",
	  "الغياب بعذر معتمد لا يُحتسب ضمن الغيابات.": "Approved excused absence is not counted as unexcused.",
	  "لغة الواجهة الأساسية": "System Default Language",
	  "العربية (Arabic - MUC)": "العربية (Arabic)",
	  "الإنجليزية (English)": "English",
	  "حفظ الإعدادات": "Save Settings",
	  "إلغاء": "Cancel",
	  "تعديل حضور طالب (توثيق أكاديمي)": "Edit Attendance Record",
	  "الحالة الأكاديمية الجديدة": "New Academic Status",
	  "سبب التعديل الأكاديمي (يُسجل في سجلات التدقيق Audit Log)": "Reason for Override (Audit Log)",
	  "اعتماد وتوثيق التعديل": "Confirm & Save Override",
	
	  // شاشة الـ QR
	  "تكبير الشاشة": "Fullscreen",
	  "إنهاء جلسة الحضور": "End Attendance Session",
	  "يتجدد الرمز تلقائياً خلال:": "Code refreshes in:",
	  "وجّه كاميرا هاتفك المحمول نحو الرمز وسجل رقمك الجامعي لتثبيت الحضور": "Point your phone camera at the QR code and submit your ID",
	  "جاري بدء الجلسة...": "Initializing session...",
	  "آخر تحديث للرمز:": "Last updated:",
	  "تسجيل الحضور المباشر": "Real-time Attendance Feed",
	  "في انتظار قيام الطلاب بمسح رمز الـ QR...": "Waiting for students to scan...",
	  "🚨 رادار مكافحة الغش — جامعة مايو": "🚨 Anti-Cheat Radar — MUC",
	  "الآن": "Now",
	"تم رصد محاولة تسجيل غير نظامية!": "Irregular check-in attempt detected!",
	  "إغلاق التنبيه": "Close Alert",
	  "اسأل طلابك": "Ask Your Students",
	  "كم عدد الطلاب المطلوب اختيارهم عشوائياً من الحاضرين؟": "How many students do you want to pick randomly?",
	  "بدء السحب": "Start Shuffle",
	  "جاري الاختيار العشوائي...": "Selecting randomly...",
	"الطلاب المختارون للإجابة:": "Selected Students to Answer:",
	  "تم / إغلاق": "Done / Close",
	"خطابات الشؤون الرسمية (طباعة / PDF)": "Official Warning Letters (Print / PDF)",
	  "خطابات الشؤون الرسمية": "Official Warning Letters",
	
	  // نصوص المؤقت والتحضير السريع وملخص المحاضرة
	  "بدون مؤقت (يدوي)": "No Timer (Manual)",
	  "قفل تلقائي (5 دقائق)": "Auto-Close (5 mins)",
	  "قفل تلقائي (10 دقائق)": "Auto-Close (10 mins)",
	  "قفل تلقائي (15 دقيقة)": "Auto-Close (15 mins)",
	  "قفل تلقائي (20 دقيقة)": "Auto-Close (20 mins)",
	  "تحضير": "Check In",
	  "ملخص حضور المحاضرة المكتملة": "Lecture Attendance Summary",
	  "حضروا المحاضرة": "Attended",
	  "الغياب المسجل": "Absent",
	  "نسبة الحضور": "Attendance Rate",
	  "طلاب دخلوا مرحلة الخطر (إنذار / حرمان):": "Students at Risk (Warning / Debarred):",
	  "تصدير إكسيل هذه المحاضرة فوراً": "Export Excel for This Session",
	  "إغلاق ومتابعة": "Close & Continue"
	};
	
	const AR_REGEX = /[\u0600-\u06FF]/;
	const normText = (s) => String(s).replace(/[\u0640\u064B-\u065F]/g, "");
	const escRegex = (s) => s.replace(/[.*+?^${}()|[\]\\\/]/g, "\\$&");
	
	const EXACT_NORM = {};
	Object.keys(EXACT_I18N).forEach((k) => (EXACT_NORM[normText(k)] = EXACT_I18N[k]));
	
	const PHRASE_RULES_I18N = Object.keys(DICT_I18N)
	  .map((k) => [normText(k), DICT_I18N[k]])
	  .sort((a, b) => b[0].length - a[0].length)
	  .map(([k, v]) => [new RegExp(`(?<![\\u0600-\\u06FF])${escRegex(k)}(?![\\u0600-\\u06FF])`, "g"), () => v]);
	
	function translateI18N(str) {
	  const n = normText(str);
	  const core = n.trim();
	  if (EXACT_NORM[core] !== undefined) return n.replace(core, () => EXACT_NORM[core]);
	  let out = n;
	  for (const [re, rep] of PATTERNS_I18N) out = out.replace(re, rep);
	  for (const [re, rep] of PHRASE_RULES_I18N) out = out.replace(re, rep);
	  out = out.replace(/؟/g, "?").replace(/،/g, ",").replace(/؛/g, ";");
	  return out;
	}
	
	function T(input) {
	  if (currentLang !== "en" || input === null || input === undefined) return input;
	  const s = String(input);
	  return AR_REGEX.test(s) ? translateI18N(s) : s;
	}
	
	const textNodeState = new WeakMap();
	const attrNodeState = new WeakMap();
	const WATCH_ATTRS = ["placeholder", "title", "aria-label"];
	const SKIP_TAGS = /^(SCRIPT|STYLE)$/;
	
function doTranslateText(node) {
    if (!node.parentNode) return;
    if (SKIP_TAGS.test(node.parentNode.nodeName) || node.parentNode.closest("#official-warning-print-view, .notranslate")) return;
	  const cur = node.data;
	  if (currentLang === "en") {
	    if (!AR_REGEX.test(cur)) return;
	    const en = translateI18N(cur);
	    if (en === cur) return;
	    textNodeState.set(node, { ar: cur, en });
	    node.data = en;
	  } else {
	    const st = textNodeState.get(node);
	    if (st && node.data === st.en) node.data = st.ar;
	    textNodeState.delete(node);
	  }
	}
	
	function doTranslateAttr(el, name) {
	  const cur = el.getAttribute(name);
	  if (cur === null) return;
	  let st = attrNodeState.get(el);
	  if (currentLang === "en") {
	    if (!AR_REGEX.test(cur)) return;
	    const en = translateI18N(cur);
	    if (en === cur) return;
	    if (!st) attrNodeState.set(el, (st = {}));
	    st[name] = { ar: cur, en };
	    el.setAttribute(name, en);
	  } else if (st && st[name] && cur === st[name].en) {
	    el.setAttribute(name, st[name].ar);
	    delete st[name];
	  }
	}
	
	function doTranslateElement(el) {
	  if (SKIP_TAGS.test(el.nodeName)) return;
	  for (const a of WATCH_ATTRS) if (el.hasAttribute(a)) doTranslateAttr(el, a);
	}
	
	function walkDOM(root) {
	  if (!root) return;
	  if (root.nodeType === 3) return doTranslateText(root);
	  if (root.nodeType !== 1) return;
	  doTranslateElement(root);
	  const tw = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
	  let n;
	  while ((n = tw.nextNode())) (n.nodeType === 3 ? doTranslateText(n) : doTranslateElement(n));
	}
	
	function setLang(lang) {
	  currentLang = lang === "ar" ? "ar" : "en";
	  localStorage.setItem(LANG_KEY, currentLang);
	  const root = document.documentElement;
	  root.lang = currentLang;
	  root.dir = currentLang === "ar" ? "rtl" : "ltr";
	  walkDOM(document.body);
	}
	
	new MutationObserver((muts) => {
	  if (currentLang !== "en") return;
	  for (const m of muts) {
	    if (m.type === "childList") m.addedNodes.forEach(walkDOM);
	    else if (m.type === "characterData") doTranslateText(m.target);
	    else if (m.type === "attributes") doTranslateAttr(m.target, m.attributeName);
	  }
	}).observe(document.body, {
	  childList: true,
	  subtree: true,
	  characterData: true,
	  attributes: true,
	  attributeFilter: WATCH_ATTRS
	});
	// دالة التعقيم الأمني لمنع هجمات XSS
	function escapeHtml(str) {
	    if (str === null || str === undefined) return "";
	    return String(str)
	        .replace(/&/g, "&amp;")
	        .replace(/</g, "&lt;")
	        .replace(/>/g, "&gt;")
	        .replace(/"/g, "&quot;")
	        .replace(/'/g, "&#039;");
	}
	// دالة تطبيع الحروف العربية الموحدة لضمان البحث العادل (أحمد = احمد، مريم = مريم)
	function normalizeArabicText(str) {
	    if (!str) return "";
	    return String(str)
	        .replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)) // تحويل الأرقام العربية
	        .replace(/[أإآ]/g, "ا")
	        .replace(/ة/g, "ه")
	        .replace(/ى/g, "ي")
	        .replace(/[\u064B-\u065F]/g, "") // إزالة التشكيل
	        .trim()
	        .toLowerCase();
	}
	// دالة التحميل الديناميكي عند الطلب للمكتبات الثقيلة (تسريع الصفحة وخفض استهلاك الباقة)
	function loadDynamicScript(src) {
	    return new Promise((resolve, reject) => {
	        if (document.querySelector(`script[src="${src}"]`)) return resolve();
	        const script = document.createElement("script");
	        script.src = src;
	        script.onload = () => resolve();
	        script.onerror = () => reject(new Error(`فشل تحميل المكتبة: ${src}`));
	        document.head.appendChild(script);
	    });
	}
	import { CONFIG } from "./config.js";
// توحيد دفعة البراكسيس بالكامل (440 طالباً في محاضرة واحدة دون تقسيم)
const PRAXIS_LEC2_STUDENTS = new Set();
const PRAXIS_LEC_MAP = {
    size: 444,
    has() { return false; },
    get() { return 0; },
    set() {}
};

async function ensurePraxisMapLoaded() {
    return;
}

// فتح البراكسيس على بعضها لتشمل الدفعة كاملة (440 طالب) دائماً
function getTargetLectureNum(course) {
    return 0;
}
import { 
    auth,
    loginDoctor, 
    logoutDoctor,
    subscribeToAuthState,
    changeUserPassword,
	    
	    getStaffCourses,
	    getCourseStudents,
	    createLectureSession,
	    refreshSessionToken,
	    closeLectureSession,
	    subscribeToLiveAttendance,
	    subscribeToSessionAlerts, // 👈 دالة الرادار
	    subscribeToCourseAttendance,
		getCourseLecturesHistory,
	    getCourseRecords,
	    manualSetAttendance,
	    saveDoctorSettings,
	    deleteLectureSessionCascade,
	    getAcademicGroupsCloud,
sendDoctorPasswordReset,
	    getCourseWarningsHistory,
	    getCourseTAPermissions,
	    db
	} from "./firebase.js";
import { doc, getDoc, getDocs, setDoc, deleteDoc, updateDoc, arrayUnion, arrayRemove, deleteField, onSnapshot, Timestamp, writeBatch, increment, collection, query, where, documentId } from "./cf-firestore.js";
// ==========================================
	// Global State
	// ==========================================
	const AppState = {
	       records: [],
	    sheetCourse: null,
	    editCtx: null,
	    currentDoctor: null,
	    courses: [],
	    students: [],
	        sessions: [],
	    activeSession: null,
	    qrInstance: null,
	    qrIntervalId: null,
	    qrCountdownId: null,
	    qrSecondsRemaining: 15,
	    liveAttendanceUnsubscribe: null,
	    charts: { trend: null, distribution: null },
	currentLanguage: localStorage.getItem("muc_lang") || "en",
	    currentTheme: localStorage.getItem("muc_theme") || CONFIG.preferences.defaultTheme
	  
	};
let currentGradesCourseId = null;
	// إتاحة الكائنات للكونسول للفحص وإعادة الترقيم
window.AppState = AppState;
window.buildCourseMatrix = buildCourseMatrix;
window.standingOf = standingOf;
window.computeStudentTotal = computeStudentTotal;
window.getCourseGradesData = getCourseGradesData;
window.showToast = showToast;
window.nextLectureNumber = nextLectureNumber;
window.showCustomConfirm = showCustomConfirm;
window.populateDashboardUI = populateDashboardUI;
window.getCourseWarningsHistory = getCourseWarningsHistory;
window.renderCourseSheet = renderCourseSheet;
window.deleteLectureSessionCascade = deleteLectureSessionCascade;

// حفظ مؤجل ومضغوط للكاش المحلي (يقلل حجم السجلات لأكثر من 65% ويمنع تجميد الواجهة وخطأ QuotaExceededError)
let _offlineCacheSaveTimer = null;
function scheduleOfflineCacheSave() {
    clearTimeout(_offlineCacheSaveTimer);
    _offlineCacheSaveTimer = setTimeout(() => {
        try {
            const compactRecords = (AppState.records || []).map(r => ({
                id: r.id,
                sessionId: r.sessionId,
                courseId: r.courseId,
                studentId: r.studentId,
                studentName: r.studentName || "",
                status: r.status,
                method: r.method || "QR_SCAN",
                recordedAt: (r.recordedAt && r.recordedAt.seconds) ? { seconds: r.recordedAt.seconds } : undefined
            }));
            if (typeof safeStorageSet === "function") {
                safeStorageSet("muc_offline_sessions", JSON.stringify(AppState.sessions || []));
                safeStorageSet("muc_offline_records", JSON.stringify(compactRecords));
            } else {
                localStorage.setItem("muc_offline_sessions", JSON.stringify(AppState.sessions || []));
                localStorage.setItem("muc_offline_records", JSON.stringify(compactRecords));
            }
        } catch (e) {
            console.warn("Cache save notice:", e);
        }
    }, 600);
}

// تحديث لحظي ذكي لشيت المقرر المفتوح فقط (بدون سحب مزدوج وبدون مسح الفترات المدمجة)
let sheetLiveUnsub = null;
let sheetLiveCourseId = null;

function stopSheetLive() {
    if (sheetLiveUnsub) {
        try { sheetLiveUnsub(); } catch (e) {}
        sheetLiveUnsub = null;
    }
    sheetLiveCourseId = null;
}

function ensureSheetLive(courseId) {
    // البث اللحظي يعمل حصراً أثناء فتح شاشة الـ QR عبر bindRealtimeAttendance لتوفير القراءات
    return;
}
// دالة تنظيف الجروبات لتوحيدها رسمياً ومنع أي أسماء ملخبطة
function normalizeGroup(name) {
    if (!name) return "";
    return String(name).trim();
}

function isFullCohortGroup(name) {
    const s = String(name || "").trim().toLowerCase();
    return s === "الدفعة كاملة" || s === "الدفعة كلها" || s === "all cohort" || s === "full cohort" || s === "all";
}

function cleanCourseNameForTA(name) {
    if (!name) return "";
    return name.replace(/\s*[-–—]?\s*(Lecture|محاضرة|Lec)\s*[12]/gi, "").trim();
}

function cleanCourseCodeForTA(code) {
    if (!code) return "";
    return String(code).replace(/[-_]?(L\d|LEC\d|LECTURE\d)/gi, "").trim();
}

function mergeCoursesForTA(coursesList) {
    if (!Array.isArray(coursesList) || coursesList.length === 0) return [];
    const mergedMap = new Map();

    coursesList.forEach(c => {
        const isPraxis = String(c.id).toLowerCase().includes("praxis") || 
                         String(c.courseCode).toLowerCase().includes("praxis") || 
                         String(c.courseName).toLowerCase().includes("praxis");

        const baseName = isPraxis ? "Praxis Programming" : cleanCourseNameForTA(c.courseName);
        const baseCode = isPraxis ? "CSE212" : (cleanCourseCodeForTA(c.courseCode) || c.courseCode);
        const key = isPraxis ? "praxis_unified_master" : `${baseCode}_${baseName}`.toLowerCase();

        const defaultSubIds = isPraxis 
            ? ["praxis_programming", "praxis_programming_lec1", "praxis_programming_lec2"] 
            : [c.id];

        if (!mergedMap.has(key)) {
            mergedMap.set(key, {
                ...c,
                id: isPraxis ? "praxis_programming_lec1" : c.id,
                room: isPraxis ? "201 A" : (c.room || "201 A"),
                schedule: isPraxis ? "الإثنين 09:00 ص - 12:30 م" : (c.schedule || ""),
                courseCode: baseCode,
                courseName: baseName,
                subCourseIds: c.subCourseIds ? [...new Set([...c.subCourseIds, ...defaultSubIds])] : defaultSubIds,
                groupTAs: { ...(c.groupTAs || {}) },
                taSlots: { ...(c.taSlots || {}) },
                taNames: { ...(c.taNames || {}) },
                // إلغاء تقسيم محاضرة 1 ومحاضرة 2 نهائياً لتظهر كمحاضرة واحدة فقط
                lectureSlots: []
            });
        } else {
            const existing = mergedMap.get(key);
            if (isPraxis) {
                existing.room = "201 A";
                existing.schedule = "الإثنين 09:00 ص - 12:30 م";
                existing.lectureSlots = [];
            }
            const toAdd = c.subCourseIds || [c.id];
            toAdd.forEach(id => {
                if (!existing.subCourseIds.includes(id)) existing.subCourseIds.push(id);
            });
            if (isPraxis) {
                defaultSubIds.forEach(id => {
                    if (!existing.subCourseIds.includes(id)) existing.subCourseIds.push(id);
                });
            }
            existing.groupTAs = { ...existing.groupTAs, ...(c.groupTAs || {}) };
            existing.taSlots = { ...existing.taSlots, ...(c.taSlots || {}) };
            existing.taNames = { ...existing.taNames, ...(c.taNames || {}) };
        }
    });

    return [...mergedMap.values()];
}
function getStaffSlotsForCourse(course, uid) {
    const slots = [];
    const me = AppState.currentDoctor || {};
    const myEmail = (me.email || "").trim().toLowerCase();
    const myUid = String(uid || me.uid || "").trim().toLowerCase();
    const myDocId = String(me.id || me.docServerId || "").trim().toLowerCase();
    const myName = String(me.name || "").trim().toLowerCase();

const isMatch = (val, emailVal, nameVal) => {
        const v = String(val || "").trim().toLowerCase();
        const em = String(emailVal || "").trim().toLowerCase();
        const nm = String(nameVal || "").trim().toLowerCase();
        if (!v && !em && !nm) return false;
        return (myUid && v === myUid) || 
               (myDocId && v === myDocId) || 
               (myEmail && (v === myEmail || em === myEmail)) ||
               (myName && (v === myName || nm === myName || (myName.length > 5 && nm.includes(myName))));
    };

const addGroupSection = (grpName, room, sched, baseId) => {
        if (!grpName) return;
        const g = String(grpName).trim();
        if (!slots.some(sl => sl.groupName.toLowerCase() === g.toLowerCase() && sl.type === "section")) {
            slots.push({
                slotId: `${baseId}_sec`,
                type: "section",
                groupName: g,
                room: room || course.room || "A306",
                schedule: sched || course.schedule || ""
            });
        }
    };

    if (course.taSlots) {
        Object.entries(course.taSlots).forEach(([slotId, s]) => {
            if (isMatch(s.taId, s.taEmail, s.taName || s.assignedTA)) {
                addGroupSection(s.groupName || s.group, s.room, s.schedule, slotId);
            }
        });
    }

    if (course.groupTAs) {
        Object.entries(course.groupTAs).forEach(([grp, taVal]) => {
            if (isMatch(taVal, "", "")) {
                addGroupSection(grp, course.room, course.schedule, `grp_${grp}`);
            }
        });
    }

    return slots;
}

	// ==========================================
	// Initialization & Entry Point
	// ==========================================
	document.addEventListener("DOMContentLoaded", () => {
	const initialLang = localStorage.getItem("muc_lang") || "en";
	localStorage.setItem("muc_lang", initialLang);
		setLang(initialLang);
	    applyTheme(AppState.currentTheme);
	    startLiveClock();
	    initDoctorPortal();
	});
	
function showCustomConfirm({
    title = "Confirm Action",
    message = "Are you sure you want to proceed?",
    confirmText = "Confirm",
    cancelText = "Cancel",
    isDanger = true,
    icon = "",
    iconBg = "",
    iconColor = ""
} = {}) {
    return new Promise((resolve) => {
        const modal = document.getElementById("modal-confirm-dialog");
        const titleEl = document.getElementById("confirm-dialog-title");
        const msgEl = document.getElementById("confirm-dialog-message");
        const confirmBtn = document.getElementById("btn-dialog-confirm");
        const cancelBtn = document.getElementById("btn-dialog-cancel");
        const iconBox = document.getElementById("confirm-icon-box");

        titleEl.innerText = title;
        msgEl.innerText = message;
        confirmBtn.innerText = confirmText;
        cancelBtn.innerText = cancelText;

const t = String(title).toLowerCase();

        // 1. فحص عمليات الاعتماد وتثبيت الغياب الرسمية
        const isFinalize = t.includes("finalize") || t.includes("اعتماد");
        const isEndSession = !isFinalize && (t.includes("end") || t.includes("إنهاء") || t.includes("save"));

        // 2. فحص تنبيهات الحد الأقصى للدرجات (أيقونة الحذر ⚠️)
        const isWarning = t.includes("limit") || t.includes("maximum") || t.includes("score") || t.includes("warning") || t.includes("تنبيه") || t.includes("أقصى") || t.includes("حذر");

        // 3. فحص عمليات الحذف الصريحة
        const isDelete = !isFinalize && !isEndSession && !isWarning && (t.includes("delete") || t.includes("remove") || t.includes("حذف"));

        if (icon) {
            confirmBtn.className = isDanger ? "btn btn-danger" : "btn btn-primary";
            confirmBtn.style.background = isDanger ? "#DC2626" : (iconColor || "#16A34A");
            confirmBtn.style.borderColor = isDanger ? "#DC2626" : (iconColor || "#16A34A");
            iconBox.style.background = iconBg || (isDanger ? "#FEE2E2" : "#DCFCE7");
            iconBox.style.color = iconColor || (isDanger ? "#DC2626" : "#16A34A");
            iconBox.innerHTML = `<i class="fa-solid ${icon}"></i>`;
        } else if (isFinalize) {
            confirmBtn.className = "btn btn-primary";
            confirmBtn.style.background = "#16A34A";
            confirmBtn.style.borderColor = "#16A34A";
            iconBox.style.background = "#DCFCE7";
            iconBox.style.color = "#16A34A";
            iconBox.innerHTML = `<i class="fa-solid fa-clipboard-check"></i>`;
        } else if (isEndSession) {
            confirmBtn.className = "btn btn-primary";
            confirmBtn.style.background = "#16A34A";
            confirmBtn.style.borderColor = "#16A34A";
            iconBox.style.background = "#DCFCE7";
            iconBox.style.color = "#16A34A";
            iconBox.innerHTML = `<i class="fa-solid fa-floppy-disk"></i>`;
        } else if (isWarning || icon === "fa-triangle-exclamation") {
            confirmBtn.className = "btn btn-danger";
            confirmBtn.style.background = "#DC2626";
            confirmBtn.style.borderColor = "#DC2626";
            iconBox.style.background = "#FEE2E2";
            iconBox.style.color = "#DC2626";
            iconBox.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i>`;
        } else if (isDelete || isDanger) {
            confirmBtn.className = "btn btn-danger";
            confirmBtn.style.background = "#DC2626";
            confirmBtn.style.borderColor = "#DC2626";
            iconBox.style.background = "#FEE2E2";
            iconBox.style.color = "#DC2626";
            iconBox.innerHTML = `<i class="fa-solid fa-trash-can"></i>`;
        } else {
            confirmBtn.className = "btn btn-primary";
            confirmBtn.style.background = "";
            confirmBtn.style.borderColor = "";
            iconBox.style.background = "#E0E7FF";
            iconBox.style.color = "#1E3A8A";
            iconBox.innerHTML = `<i class="fa-solid fa-circle-question"></i>`;
        }

if (modal.parentElement !== document.body) {
            document.body.appendChild(modal);
        }
        modal.style.setProperty("z-index", "2147483647", "important");
        modal.classList.remove("d-none");
        const closeAndResolve = (result) => {
            modal.classList.add("d-none");
            confirmBtn.onclick = null;
            cancelBtn.onclick = null;
            resolve(result);
        };

        confirmBtn.onclick = () => closeAndResolve(true);
        cancelBtn.onclick = () => closeAndResolve(false);
    });
}
	// دالة إدخال البيانات المودرن بدون رسائل المتصفح
	function showCustomPrompt({
	    title = "إدخال بيانات",
	    message = "يرجى كتابة القيمة المطلوبة:",
	    defaultValue = "",
	    confirmText = "تأكيد",
	    cancelText = "إلغاء"
	} = {}) {
	    return new Promise((resolve) => {
	        const modal = document.getElementById("modal-confirm-dialog");
	        const titleEl = document.getElementById("confirm-dialog-title");
	        const msgEl = document.getElementById("confirm-dialog-message");
	        const inputEl = document.getElementById("confirm-dialog-input");
	        const confirmBtn = document.getElementById("btn-dialog-confirm");
	        const cancelBtn = document.getElementById("btn-dialog-cancel");
	        const iconBox = document.getElementById("confirm-icon-box");
	
	        const isEn = getLang() === "en";
	
	        titleEl.innerText = isEn ? (title.includes("عمود") ? "Add Assessment Column" : title) : title;
	        msgEl.innerText = isEn ? (message.includes("عنوان") ? "Enter column title (e.g. Quiz 2 or Midterm):" : (message.includes("الدرجة") ? `What is the maximum score for (${defaultValue})?` : message)) : message;
	        confirmBtn.innerText = isEn ? "Confirm" : confirmText;
	        cancelBtn.innerText = isEn ? "Cancel" : cancelText;
	
	        confirmBtn.className = "btn btn-primary";
	        iconBox.style.background = "#E0E7FF";
	        iconBox.style.color = "#1E3A8A";
	        iconBox.innerHTML = `<i class="fa-solid fa-pen-to-square"></i>`;
	
	        inputEl.classList.remove("d-none");
	        inputEl.value = defaultValue;
	
if (modal.parentElement !== document.body) {
            document.body.appendChild(modal);
        }
        modal.style.setProperty("z-index", "2147483647", "important");
        modal.classList.remove("d-none");
			        setTimeout(() => inputEl.focus(), 50);
	
	        const closeAndResolve = (val) => {
	            modal.classList.add("d-none");
	            inputEl.classList.add("d-none");
	            confirmBtn.onclick = null;
	            cancelBtn.onclick = null;
	            resolve(val);
	        };
	
	        confirmBtn.onclick = () => closeAndResolve(inputEl.value.trim());
	        cancelBtn.onclick = () => closeAndResolve(null);
	    });
	}
	// ==========================================
	// 2. بوابة الدكتور (Doctor Administration)
	// ==========================================
	function initDoctorPortal() {
	    setupAuthListeners();
	    setupNavigation();
	    setupUIControls();
	    setupModalHandlers();
	    setupAttendanceFilters();
	    setupReportsAndExport();
	        setupSettingsForm();
	}
	
	function setupAuthListeners() {
	    const authScreen = document.getElementById("auth-screen");
	    const appLayout = document.getElementById("app-layout");
	    const loginForm = document.getElementById("login-form");
	    const loginBtn = document.getElementById("btn-login-submit");
	
// لا نفتح الداشبورد إلا بعد تأكيد جلسة Firebase Auth الرسمية لمنع تقلب الحسابات
	    const cachedDoctorData = localStorage.getItem("muc_offline_doctor");
	    if (!navigator.onLine && cachedDoctorData) {
	        try {
	            const docData = JSON.parse(cachedDoctorData);
	            AppState.currentDoctor = docData;
	            authScreen.classList.add("d-none");
	            appLayout.classList.remove("d-none");
	            loadDoctorData();
	        } catch (e) {}
	    }
	
	    const savedDoctorEmail = localStorage.getItem("muc_saved_doctor_email");
	    const emailInput = document.getElementById("login-email");
	    const rememberCheckbox = document.getElementById("login-remember") || document.getElementById("remember-me");
	
	    if (savedDoctorEmail && emailInput) {
	        emailInput.value = savedDoctorEmail;
	        if (rememberCheckbox) rememberCheckbox.checked = true;
	    }
	
	    let isManualLoginClick = false;
	
loginForm.addEventListener("submit", async (e) => {
	        e.preventDefault();
	        const email = emailInput.value.trim();
	        const password = document.getElementById("login-password").value;
	        const isEn = getLang() === "en";

	        loginBtn.disabled = true;
	        loginBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> <span>${isEn ? "Signing in..." : "جاري التحقق..."}</span>`;

	        const rememberMe = rememberCheckbox ? rememberCheckbox.checked : true;
	        isManualLoginClick = true;

	        try {
	            await loginDoctor(email, password, rememberMe);

	            localStorage.setItem("muc_is_logged_in", "true");
	            if (rememberMe) {
	                localStorage.setItem("muc_saved_doctor_email", email);
	            } else {
	                localStorage.removeItem("muc_saved_doctor_email");
	            }

	            showToast(isEn ? "Signed in successfully. Welcome!" : "تم تسجيل الدخول بنجاح. أهلاً بك دكتور.", "success");
	        } catch (err) {
	            isManualLoginClick = false;
	            loginBtn.disabled = false;
	            loginBtn.innerHTML = `<span>${isEn ? "Sign In" : "تسجيل الدخول"}</span> <i class="fa-solid fa-arrow-right"></i>`;

	            // رسائل خطأ إنجليزية احترافية ودقيقة تمنع أي تداخل عربي
	            let errorMsg = err.message || "";
	            const code = err.code || "";

	            if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found" || errorMsg.includes("غير صحيحة")) {
	                errorMsg = isEn 
	                    ? "Invalid university email or password. Please try again." 
	                    : "البريد الإلكتروني الجامعي أو كلمة المرور غير صحيحة.";
	            } else if (code === "auth/too-many-requests") {
	                errorMsg = isEn 
	                    ? "Access temporarily locked due to many failed attempts. Try again later." 
	                    : "تم تجميد الدخول مؤقتاً بسبب تكرار المحاولات الخاطئة. يرجى الانتظار قليلاً.";
	            } else if (code === "auth/network-request-failed") {
	                errorMsg = isEn 
	                    ? "Network connection error. Please verify your internet connection." 
	                    : "تعذر الاتصال بالإنترنت. يرجى فحص الشبكة.";
	            }

	            showToast(errorMsg, "danger");
	        }
	    });
	
	    subscribeToAuthState(async (doctor) => {
	        if (doctor) {
	            const isAdmin = doctor.role === "admin" || doctor.role === "coordinator";
	            if (isAdmin) {
	                showToast("مرحباً بك يا مسؤول المنظومة. جاري تحويلك للوحة الإدارة...", "success");
	                setTimeout(() => {
	                    window.location.href = "muc-ops-9x4k.html";
	                }, 400);
	                return;
	            }
	
AppState.currentDoctor = doctor;
            sessionStorage.setItem("muc_is_logged_in", "true");
            sessionStorage.setItem("muc_session_doctor", JSON.stringify(doctor));
	
	            // تشغيل العداد الدائري فقط لو الدكتور داس بيده على الزرار، وليس عند فتح الموقع التلقائي
	            if (isManualLoginClick) {
	                showCircularLoginLoader(() => {
	                    authScreen.classList.add("d-none");
	                    appLayout.classList.remove("d-none");
	                });
	                isManualLoginClick = false;
	            } else {
	                authScreen.classList.add("d-none");
	                appLayout.classList.remove("d-none");
	            }
	
	            document.getElementById("sidebar-doctor-name").innerText = doctor.name || doctor.email;
	            if (doctor.photoURL) {
	                document.querySelector(".doctor-avatar").innerHTML = `<img src="${doctor.photoURL}" alt="">`;
	            }
document.getElementById("sidebar-doctor-dept").innerText =
                (doctor.role === "ta" ? " — " : "") + (doctor.department || "جامعة مايو بالقاهرة");
            // إخفاء تبويب إدارة المقرر والسكاشن تماماً عن المعيد
            const isTA = doctor.role === "ta";
            const courseMgmtNav = document.querySelector('.nav-item[data-view="course-mgmt"]');
            if (courseMgmtNav) {
                courseMgmtNav.style.display = isTA ? "none" : "";
            }



            await loadDoctorData();
} else {
            // لو مفيش جلسة نرجع لشاشة الدخول مع تنبيه باللغتين
            if (navigator.onLine || localStorage.getItem("muc_is_logged_in") !== "true") {
                const hadSession = localStorage.getItem("muc_is_logged_in") === "true";
sessionStorage.removeItem("muc_is_logged_in");
        sessionStorage.removeItem("muc_session_doctor");
        AppState.currentDoctor = null;
                appLayout.classList.add("d-none");
                authScreen.classList.remove("d-none");
                loginBtn.disabled = false;
                loginBtn.innerHTML = `<span>Sign In</span> <i class="fa-solid fa-arrow-right"></i>`;

                if (hadSession) {
                    const isEn = getLang() === "en";
                    showToast(
                        isEn ? "⚠️ Session expired. Please log in again." : "⚠️ انتهت الجلسة. يرجى إعادة تسجيل الدخول من جديد.", 
                        "warning"
                    );
                }
            }
        }
	    });
	
	document.getElementById("btn-logout")?.addEventListener("click", async () => {
	    const isEn = getLang() === "en";
const confirmed = await showCustomConfirm({
    title: isEn ? "Sign Out" : "تسجيل الخروج",
    message: isEn
        ? "Are you sure you want to sign out of the MUC system?"
        : "هل تريد تسجيل الخروج من منظومة جامعة مايو؟",
    confirmText: isEn ? "Sign Out" : "تسجيل الخروج",
    cancelText: isEn ? "Cancel" : "إلغاء",
    isDanger: false
});
	
if (confirmed) {
	        // 1. إذا كان هناك جلسات في طابور الأوفلاين والجهاز متصل، نرفعها قبل الخروج حتى لا تضيع
	        if (navigator.onLine && typeof syncOfflineQueue === "function") {
	            try { await syncOfflineQueue(); } catch (e) {}
	        }

	        // 2. إيقاف كافة المستمعات اللحظية النشطة (Attendance & Gradebook Listeners)
	        if (typeof stopSheetLive === "function") stopSheetLive();
	        if (window.gradesLiveListeners) {
	            Object.values(window.gradesLiveListeners).forEach(unsub => {
	                try { if (typeof unsub === "function") unsub(); } catch (e) {}
	            });
	            window.gradesLiveListeners = {};
	        }

	        // 3. تطهير كافة بيانات الطلاب والدرجات والكاش من LocalStorage و SessionStorage لحماية لاب المدرج المشترك
	        const savedEmail = localStorage.getItem("muc_saved_doctor_email");
	        const savedLang = localStorage.getItem("muc_lang") || "en";
	        const savedTheme = localStorage.getItem("muc_theme") || "light";
	        const pendingQueue = localStorage.getItem("muc_offline_queue");

	        Object.keys(localStorage).forEach(k => {
	            if (k.startsWith("muc_") && k !== "muc_saved_doctor_email" && k !== "muc_lang" && k !== "muc_theme" && k !== "muc_offline_queue") {
	                localStorage.removeItem(k);
	            }
	        });
	        if (savedEmail) localStorage.setItem("muc_saved_doctor_email", savedEmail);
	        localStorage.setItem("muc_lang", savedLang);
	        localStorage.setItem("muc_theme", savedTheme);
	        if (pendingQueue && pendingQueue !== "[]") localStorage.setItem("muc_offline_queue", pendingQueue);

	        AppState.currentDoctor = null;
	        AppState.courses = [];
	        AppState.students = [];
	        AppState.sessions = [];
	        AppState.records = [];
	        AppState.courseDataCache = {};
	        AppState.courseGradesCache = {};
	        AppState.taPermsCache = {};

	        await logoutDoctor();

	        document.getElementById("app-layout").classList.add("d-none");
	        document.getElementById("auth-screen").classList.remove("d-none");

	        showToast(isEn ? "Signed out and cleared local cache." : "تم تسجيل الخروج وتأمين البيانات المحلية بنجاح.", "info");
	    }
	});
	// معالج استعادة كلمة المرور الرسمي بنافذة المنظومة العصرية الأنيقة
	    document.getElementById("btn-forgot-password")?.addEventListener("click", async (e) => {
	        e.preventDefault();
	        const isEn = getLang() === "en";
	        const currentEmail = document.getElementById("login-email").value.trim();
	
	        // 1. نافذة إدخال الإيميل الأنيقة
	        const email = await showCustomPrompt({
	            title: isEn ? "Reset Password" : "استعادة كلمة المرور",
	            message: isEn 
	                ? "Enter your registered university email to receive the reset link:" 
	                : "أدخل بريدك الإلكتروني الجامعي المسجل لإرسال رابط إعادة التعيين:",
	            defaultValue: currentEmail,
	            confirmText: isEn ? "Send Link" : "إرسال الرابط",
	            cancelText: isEn ? "Cancel" : "إلغاء"
	        });
	
	        if (!email || !email.trim()) return;
	
	        try {
	            showToast(isEn ? "Sending reset link..." : "جاري إرسال رابط الاستعادة...", "info");
	            await sendDoctorPasswordReset(email.trim());
	
	            // 2. نافذة النجاح الملكية بأيقونة الإيميل وبدون رسائل المتصفح
	            const modal = document.getElementById("modal-confirm-dialog");
	            const titleEl = document.getElementById("confirm-dialog-title");
	            const msgEl = document.getElementById("confirm-dialog-message");
	            const confirmBtn = document.getElementById("btn-dialog-confirm");
	            const cancelBtn = document.getElementById("btn-dialog-cancel");
	            const iconBox = document.getElementById("confirm-icon-box");
	
	            titleEl.innerText = isEn ? "Reset Link Sent" : "تم إرسال الرابط بنجاح";
	            msgEl.innerText = isEn 
	                ? `A password reset link has been sent to:\n(${email.trim()})\n\nPlease check your Inbox (or Spam folder) and follow the instructions.`
	                : `تم إرسال رابط إعادة تعيين كلمة المرور بنجاح إلى:\n(${email.trim()})\n\nيرجى مراجعة صندوق الوارد (أو مجلد الـ Spam) واتباع التعليمات.`;
	
	            confirmBtn.innerText = isEn ? "Done" : "حسناً";
	            confirmBtn.className = "btn btn-primary";
	            cancelBtn.classList.add("d-none"); // إخفاء زر الإلغاء لأنها رسالة إعلام بالنجاح
	
	            iconBox.style.background = "#DCFCE7";
	            iconBox.style.color = "#16A34A";
	            iconBox.innerHTML = `<i class="fa-solid fa-envelope-circle-check"></i>`;
	
	            modal.classList.remove("d-none");
	
	            confirmBtn.onclick = () => {
	                modal.classList.add("d-none");
	                cancelBtn.classList.remove("d-none");
	                confirmBtn.onclick = null;
	            };
	        } catch (err) {
	            showToast((isEn ? "Failed to send link: " : "تعذر إرسال الرابط: ") + err.message, "danger");
	        }
	    });
	    // إظهار وإخفاء كلمة المرور
	    const togglePassBtn = document.getElementById("toggle-password-btn");
	    togglePassBtn.addEventListener("click", () => {
	        const passInput = document.getElementById("login-password");
	        const isPassword = passInput.type === "password";
	        passInput.type = isPassword ? "text" : "password";
	        togglePassBtn.innerHTML = isPassword ? `<i class="fa-regular fa-eye-slash"></i>` : `<i class="fa-regular fa-eye"></i>`;
	    });
	}
// نافذة تعيين وتأمين كلمة مرور المعيد مع أيقونات إظهار/إخفاء كلمة المرور (العين)
function promptTAFirstLoginPasswordChange(doctor) {
    let modal = document.getElementById("ta-first-login-pwd-modal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "ta-first-login-pwd-modal";
        modal.style.cssText = "position:fixed; inset:0; background:rgba(15,23,42,0.92); z-index:10000010; display:flex; align-items:center; justify-content:center; padding:1.2rem; backdrop-filter:blur(6px);";
        document.body.appendChild(modal);
    }

    const isEn = getLang() === "en";

    // تنظيف الاسم لمنع تكرار كلمة Eng.
    const rawName = String(doctor.name || "").trim();
    const cleanName = rawName.replace(/^(eng\.?|م\.?|مهندس[ة]?)\s*/i, "").trim();
    const displayName = isEn ? `Eng. ${cleanName}` : `م. ${cleanName}`;

    // جلب كلمة المرور المؤقتة المسجلة لملء الخانة تلقائياً
    const defaultOldPass = doctor.tempPassword || doctor.initialPassword || doctor.password || "";

    modal.innerHTML = `
        <div style="background:#fff; border-radius:14px; width:100%; max-width:420px; padding:1.8rem; border:2px solid var(--muc-primary); text-align:center; box-shadow:0 25px 50px rgba(0,0,0,0.5);">
            <div style="width:55px; height:55px; border-radius:50%; background:#DCFCE7; color:#16A34A; display:flex; align-items:center; justify-content:center; margin:0 auto 10px; font-size:1.6rem;">
                <i class="fa-solid fa-user-shield"></i>
            </div>
            <h3 style="margin:0 0 6px; font-size:1.25rem; font-weight:800; color:var(--muc-primary);">
                ${isEn ? `Welcome ${displayName}!` : `أهلاً بك ${displayName}!`}
            </h3>
            <p style="margin:0 0 16px; font-size:12.5px; color:var(--text-sub); line-height:1.6;">
                ${isEn 
                    ? "This is your first login with a temporary password. Please set your permanent, private password to secure your account."
                    : "لقد سجلت الدخول باستخدام كلمة مرور مؤقتة. يرجى تعيين كلمة مرورك الدائمة والسرية لتأمين حسابك الأكاديمي."}
            </p>

            <form id="form-ta-first-pwd" style="text-align:start;">
                <!-- 1. خانة كلمة المرور المؤقتة الحالية + زر العين -->
                <div style="margin-bottom:12px;">
                    <label style="font-size:11.5px; font-weight:700; display:block; margin-bottom:3px;">${isEn ? "Current Temporary Password *" : "كلمة المرور المؤقتة الحالية *"}</label>
                    <div style="position:relative; display:flex; align-items:center;">
                        <input type="password" id="ta-current-temp-pwd" class="form-control" value="${escapeHtml(defaultOldPass)}" placeholder="••••••••" required style="font-weight:800; font-family:monospace; background:#F8FAFC; padding-inline-end:38px; width:100%;">
                        <button type="button" class="btn-toggle-pwd-eye" data-target="ta-current-temp-pwd" style="position:absolute; inset-inline-end:10px; background:none; border:none; cursor:pointer; color:#64748B; font-size:14px; padding:4px;" title="إظهار / إخفاء">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                    </div>
                </div>

                <!-- 2. خانة كلمة المرور الجديدة + زر العين -->
                <div style="margin-bottom:12px;">
                    <label style="font-size:11.5px; font-weight:700; display:block; margin-bottom:3px;">${isEn ? "New Private Password *" : "كلمة المرور السرية الجديدة *"}</label>
                    <div style="position:relative; display:flex; align-items:center;">
                        <input type="password" id="ta-new-private-pwd" class="form-control" placeholder="••••••••" required minlength="6" style="font-weight:800; font-family:monospace; padding-inline-end:38px; width:100%;">
                        <button type="button" class="btn-toggle-pwd-eye" data-target="ta-new-private-pwd" style="position:absolute; inset-inline-end:10px; background:none; border:none; cursor:pointer; color:#64748B; font-size:14px; padding:4px;" title="إظهار / إخفاء">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                    </div>
                </div>

                <!-- 3. خانة تأكيد كلمة المرور + زر العين -->
                <div style="margin-bottom:18px;">
                    <label style="font-size:11.5px; font-weight:700; display:block; margin-bottom:3px;">${isEn ? "Confirm Password *" : "تأكيد كلمة المرور *"}</label>
                    <div style="position:relative; display:flex; align-items:center;">
                        <input type="password" id="ta-confirm-private-pwd" class="form-control" placeholder="••••••••" required minlength="6" style="font-weight:800; font-family:monospace; padding-inline-end:38px; width:100%;">
                        <button type="button" class="btn-toggle-pwd-eye" data-target="ta-confirm-private-pwd" style="position:absolute; inset-inline-end:10px; background:none; border:none; cursor:pointer; color:#64748B; font-size:14px; padding:4px;" title="إظهار / إخفاء">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                    </div>
                </div>

                <button type="submit" id="btn-submit-ta-private-pwd" class="btn btn-primary btn-block" style="font-weight:800; padding:0.75rem; background:var(--muc-primary); width:100%; cursor:pointer;">
                    <i class="fa-solid fa-lock"></i> ${isEn ? "Save & Activate Account" : "حفظ وتفعيل الحساب فوراً"}
                </button>
            </form>
        </div>
    `;

    modal.style.display = "flex";

    // تفعيل أزرار العين لتبديل إظهار/إخفاء النص في الخانات الثلاث
    modal.querySelectorAll(".btn-toggle-pwd-eye").forEach(btn => {
        btn.onclick = (e) => {
            e.preventDefault();
            const targetInputId = btn.dataset.target;
            const targetInput = document.getElementById(targetInputId);
            const icon = btn.querySelector("i");
            if (!targetInput || !icon) return;

            if (targetInput.type === "password") {
                targetInput.type = "text";
                icon.className = "fa-solid fa-eye-slash";
                icon.style.color = "var(--muc-primary)";
            } else {
                targetInput.type = "password";
                icon.className = "fa-solid fa-eye";
                icon.style.color = "#64748B";
            }
        };
    });

    document.getElementById("form-ta-first-pwd").onsubmit = async (e) => {
        e.preventDefault();
        const currentPass = document.getElementById("ta-current-temp-pwd").value.trim();
        const p1 = document.getElementById("ta-new-private-pwd").value.trim();
        const p2 = document.getElementById("ta-confirm-private-pwd").value.trim();
        const btn = document.getElementById("btn-submit-ta-private-pwd");

        if (!currentPass) {
            showToast(isEn ? "Please enter your temporary password." : "يرجى كتابة كلمة المرور المؤقتة الحالية.", "danger");
            return;
        }
        if (p1.length < 6) {
            showToast(isEn ? "New password must be at least 6 characters." : "يجب أن تتكون كلمة المرور من 6 أحرف/أرقام على الأقل.", "danger");
            return;
        }
        if (p1 !== p2) {
            showToast(isEn ? "Passwords do not match!" : "كلمتا المرور غير متطابقتين!", "danger");
            return;
        }

        btn.disabled = true;
        btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> ${isEn ? "Securing account..." : "جاري حفظ وتأمين الحساب..."}`;

        try {
            // 1. إعادة المصادقة اللحظية (Re-authentication) وتحديث كلمة المرور في سيرفر Firebase Auth
            const { updatePassword, reauthenticateWithCredential, EmailAuthProvider } = await import("./cf-auth.js");

            if (auth.currentUser && auth.currentUser.email) {
                const cred = EmailAuthProvider.credential(auth.currentUser.email, currentPass);
                await reauthenticateWithCredential(auth.currentUser, cred);
                await updatePassword(auth.currentUser, p1);
            }

// 2. تحديث المستند في Firestore ومسح أي كلمات مرور نصية نهائياً للأمان
            const targetUid = doctor.uid || (auth.currentUser ? auth.currentUser.uid : "");
            await updateDoc(doc(db, "doctors", targetUid), {
                mustChangePassword: false,
                tempPassword: deleteField(),
                initialPassword: deleteField(),
                password: deleteField(),
                passwordChangedAt: new Date().toISOString()
            });

            doctor.mustChangePassword = false;
            if (AppState.currentDoctor) AppState.currentDoctor.mustChangePassword = false;
            sessionStorage.setItem("muc_session_doctor", JSON.stringify({ ...doctor, mustChangePassword: false }));

            // 3. إغلاق النافذة والدخول المباشر للمنظومة
            modal.style.display = "none";
            modal.remove();

            showToast(isEn ? "🎉 Account secured! Welcome." : "🎉 تم بنجاح حفظ كلمة مرورك وتفعيل الحساب!", "success");

            if (typeof loadDoctorData === "function") {
                await loadDoctorData();
            }
        } catch (err) {
            console.error("Save password error:", err);
            const msg = err.code === "auth/invalid-credential" || err.code === "auth/wrong-password"
                ? (isEn ? "Current temporary password is incorrect!" : "كلمة المرور المؤقتة الحالية غير صحيحة!")
                : err.message;

            showToast((isEn ? "Failed: " : "تعذر الحفظ: ") + msg, "danger");
            btn.disabled = false;
            btn.innerHTML = `<i class="fa-solid fa-lock"></i> ${isEn ? "Save & Activate Account" : "حفظ وتفعيل الحساب فوراً"}`;
        }
    };
}
function isStudentInCourse(student, course) {
    if (!student || !course) return false;
    const isPraxis = String(course.id || "").toLowerCase().includes("praxis") || 
                     String(course.courseCode || "").toLowerCase().includes("praxis") ||
                     String(course.courseName || "").toLowerCase().includes("praxis");
    if (isPraxis) {
        const enrolled = student.enrolledCourses || [];
        return enrolled.some(id => String(id).toLowerCase().includes("praxis") || String(id).toLowerCase().includes("cse212")) ||
               (student.sections && Object.keys(student.sections).some(k => String(k).toLowerCase().includes("praxis") || String(k).toLowerCase().includes("cse212")));
    }
    const cIds = course.subCourseIds ? [...course.subCourseIds, course.id] : [course.id];
    return (student.enrolledCourses || []).some(id => cIds.includes(id));
}

function getStudentCourseSection(student, course) {
    if (!student) return null;
    if (student.section) return { group: student.section, groupName: student.section };
    if (student.group) return { group: student.group, groupName: student.group };
    if (!student.sections) return null;

    // 1. فحص كود ومعرفات المقرر وكافة فتراته المدمجة
    const cIds = (course && course.subCourseIds) ? course.subCourseIds : [course?.id].filter(Boolean);
    for (const id of cIds) {
        if (student.sections[id]) return student.sections[id];
        const lowerId = String(id).toLowerCase();
        for (const [k, v] of Object.entries(student.sections)) {
            if (String(k).toLowerCase() === lowerId) return v;
        }
    }

    // 2. فحص مرن لأي مفتاح يحتوي على اسم المادة (مثل praxis)
    for (const [k, v] of Object.entries(student.sections)) {
        const lk = String(k).toLowerCase();
        if (lk.includes("praxis") || lk.includes("comp") || lk.includes("eee") || lk.includes("robo")) {
            return v;
        }
    }

    // 3. أخذ السكشن المسجل في بيانات الطالب
    const firstSec = Object.values(student.sections)[0];
    if (firstSec) return firstSec;

    return null;
}


// دالة تحميل بيانات الدكتور والمعيد
async function loadDoctorData() {
    const isEn = getLang() === "en";
    const me = AppState.currentDoctor || {};
    const isTA = me.role === "ta";

    // 1. عرض فوري في 0 ثانية من الكاش المحلي
    const cachedCourses = localStorage.getItem("muc_offline_courses");
    const cachedStudents = localStorage.getItem("muc_offline_students");
    const cachedSessions = localStorage.getItem("muc_offline_sessions");
    const cachedRecords = localStorage.getItem("muc_offline_records");

    if (cachedCourses) {
        try {
let loadedCourses = JSON.parse(cachedCourses);
            AppState.courses = mergeCoursesForTA(loadedCourses);
            AppState.students = cachedStudents ? JSON.parse(cachedStudents) : [];
            AppState.sessions = cachedSessions ? JSON.parse(cachedSessions) : [];
            AppState.records = cachedRecords ? JSON.parse(cachedRecords) : [];

            AppState.sessions.forEach(s => {
                if (s.status === "active") s.status = "closed";
            });
            localStorage.setItem("muc_offline_sessions", JSON.stringify(AppState.sessions));

populateCourseSelects();
            populateDashboardUI();

            AppState.sheetCourse = AppState.courses[0] || null;
            if (AppState.sheetCourse) {
                const sheetSelect = document.getElementById("sheet-course-select");
                if (sheetSelect) sheetSelect.value = AppState.sheetCourse.id;
                if (document.getElementById("view-sheet")?.classList.contains("active")) {
                    renderCourseSheet();
                }
            }
        } catch(e) { console.warn("Cache load warning:", e); }
    }

    if (!navigator.onLine) return;

    try {
        const raw = await getStaffCourses(me.uid, me.email);
        let finalCoursesList = raw || [];
        
        if (finalCoursesList.length === 0) {
            const cached = localStorage.getItem("muc_offline_courses");
            if (cached) {
                try { finalCoursesList = JSON.parse(cached); } catch(e) {}
            }
        }
// دمج فترتي البراكسيس في مقرر واحد موحد للدكتور والمعيد
        AppState.courses = mergeCoursesForTA(finalCoursesList);
// 2. جلب الطلاب من الكاش المحلي لمدة 6 ساعات لتوفير 632 قراءة مع كل تحديث للصفحة
        const allCourseIdsToFetch = AppState.courses.flatMap(c => c.subCourseIds || [c.id]);
        const STU_CACHE_KEY = "muc_all_students_raw_v1";
        const STU_TS_KEY = "muc_all_students_ts_v1";
        const cachedRawStu = localStorage.getItem(STU_CACHE_KEY);
        const cachedStuAge = Date.now() - Number(localStorage.getItem(STU_TS_KEY) || 0);
        let allStudentsList = [];

        if (cachedRawStu && cachedStuAge < 6 * 60 * 60 * 1000) {
            try { allStudentsList = JSON.parse(cachedRawStu) || []; } catch (_) {}
        }
if (allStudentsList.length === 0) {
            // قراءة واحدة فقط من المستند المجمّع بدلاً من 675 قراءة
            try {
                const bundleSnap = await getDoc(doc(db, "meta", "students_bundle"));
                if (bundleSnap.exists() && bundleSnap.data().students) {
                    const allBundled = Object.values(bundleSnap.data().students);
                    allStudentsList = allBundled.filter(s =>
                        (s.enrolledCourses || []).some(cid => allCourseIdsToFetch.includes(cid))
                    );
                }
            } catch (bErr) {
                console.warn("Bundle read fallback:", bErr);
            }
            // احتياطي تلقائي في حال لم يُنشأ المستند المجمّع بعد
            if (allStudentsList.length === 0) {
                allStudentsList = (await Promise.all(allCourseIdsToFetch.map(id => getCourseStudents(id)))).flat();
            }
            if (allStudentsList.length > 0) {
                try {
                    localStorage.setItem(STU_CACHE_KEY, JSON.stringify(allStudentsList));
                    localStorage.setItem(STU_TS_KEY, String(Date.now()));
                } catch (_) {}
            }
        }
        const studentMap = new Map();
        allStudentsList.forEach(s => studentMap.set(s.studentId, s));
        const allStudentsArray = [...studentMap.values()];

if (isTA) {
            const myGroupsSet = new Set();
            const fullCohortCourseIds = new Set();
            const myUid = String(me.uid || "").trim().toLowerCase();
            const myEmail = String(me.email || "").trim().toLowerCase();
            const myDocId = String(me.id || me.docServerId || "").trim().toLowerCase();

            AppState.courses.forEach(c => {
                const cIds = c.subCourseIds ? [...c.subCourseIds, c.id] : [c.id];
                const slots = getStaffSlotsForCourse(c, me.uid);
                slots.forEach(sl => {
                    if (sl.groupName) {
                        myGroupsSet.add(String(sl.groupName).trim().toLowerCase());
                        if (isFullCohortGroup(sl.groupName)) cIds.forEach(id => fullCohortCourseIds.add(id));
                    }
                });

                if (c.groupTAs) {
                    Object.entries(c.groupTAs).forEach(([grp, taVal]) => {
                        const v = String(taVal || "").trim().toLowerCase();
                        if (v && (v === myUid || v === myEmail || v === myDocId)) {
                            myGroupsSet.add(String(grp).trim().toLowerCase());
                            if (isFullCohortGroup(grp)) cIds.forEach(id => fullCohortCourseIds.add(id));
                        }
                    });
                }
            });

            AppState.students = allStudentsArray.filter(s => {
                if ((s.enrolledCourses || []).some(cid => fullCohortCourseIds.has(cid))) return true;

                const sec = getStudentCourseSection(s, AppState.courses[0]);
                const grpName = String(sec?.group || sec?.groupName || s.section || s.group || "").trim().toLowerCase();
                if (myGroupsSet.has(grpName)) return true;

                if (s.sections) {
                    return Object.values(s.sections).some(secVal => {
                        if (!secVal) return false;
                        const g = (typeof secVal === "object" ? (secVal.group || secVal.groupName || "") : String(secVal)).trim().toLowerCase();
                        const assignedTa = typeof secVal === "object" ? String(secVal.taId || "").trim().toLowerCase() : "";
                        return myGroupsSet.has(g) || (assignedTa && (assignedTa === myUid || assignedTa === myEmail));
                    });
                }
                return false;
            });
        } else {
            AppState.students = allStudentsArray;
        }
// 3. جلب الجلسات وسجلات الحضور لجميع الفترات المدمجة
        const allSessionsPromises = allCourseIdsToFetch.map(cid => getCourseLecturesHistory(cid));
        const sessionsArrays = await Promise.all(allSessionsPromises);
        const rawAllSessions = sessionsArrays.flat();

        const sessionMap = new Map();
        rawAllSessions.forEach(s => {
            if (!isTA || s.doctorId === me.uid) {
                sessionMap.set(s.id, s);
            }
        });
        AppState.sessions = [...sessionMap.values()];

// (تم الحذف) كان بيسحب كل سجلات الحضور للمقرر الأول عند كل ريفريش.
        // دمج جلسات الأوفلاين اللي لسه ما اترفعتش (من الكاش المحلي فقط - 0 قراءة)
        try {
            const _knownIds = new Set(AppState.sessions.map(s => s.id));
            const _queueIds = new Set(JSON.parse(localStorage.getItem("muc_offline_queue") || "[]").map(q => q.id));
            JSON.parse(localStorage.getItem("muc_offline_sessions") || "[]").forEach(s => {
                if (s && s.id && !_knownIds.has(s.id) && _queueIds.has(s.id)) AppState.sessions.push(s);
            });
        } catch (_) {}

        try {
            if (AppState.courses.length > 0) localStorage.setItem("muc_offline_courses", JSON.stringify(AppState.courses));
            if (AppState.students.length > 0) localStorage.setItem("muc_offline_students", JSON.stringify(AppState.students));
        } catch (e) {}
        scheduleOfflineCacheSave();

        try { fillSettingsForm(); } catch(e) { console.error("❌ خطأ في الإعدادات:", e); }
        try { populateCourseSelects(); } catch(e) { console.error("❌ خطأ في قوائم المقررات:", e); }
        try { populateDashboardUI(); } catch(e) { console.error("❌ خطأ في كروت الداشبورد:", e); }

        // ضبط المقرر الافتراضي لكشف الحضور وشيت الدرجات بدون رسمهما في الخلفية إلا إذا كان التبويب مفتوحاً
        AppState.sheetCourse = AppState.courses.find(c => c.id === (AppState.sheetCourse || {}).id) || AppState.courses[0] || null;
        if (AppState.sheetCourse) {
            const sheetSelect = document.getElementById("sheet-course-select");
            if (sheetSelect) sheetSelect.value = AppState.sheetCourse.id;
            if (document.getElementById("view-sheet")?.classList.contains("active")) {
                renderCourseSheet();
            }
        }

        if (AppState.courses.length > 0) {
            currentGradesCourseId = AppState.courses[0].id;
            window.currentGradesCourseId = currentGradesCourseId;
            const gradesSelect = document.getElementById("grades-course-select");
            if (gradesSelect) gradesSelect.value = currentGradesCourseId;
            if (document.getElementById("view-grades")?.classList.contains("active")) {
                await renderGradesSheet(true);
            }
        }

    } catch (err) {
        console.warn("فشل الاتصال بالسيرفر، جاري استعادة الكاش المحلي:", err);
        const isPermErr = (err && err.code === "permission-denied") || /permission|insufficient/i.test(String(err));
if (navigator.onLine && isPermErr && !auth.currentUser) {
	console.error("loadDoctorData permission detail:", err.code, err.message, "user:", auth.currentUser && auth.currentUser.email);
	const isEn = getLang() === "en";
            localStorage.removeItem("muc_is_logged_in");
            localStorage.removeItem("muc_offline_doctor");
            AppState.currentDoctor = null;

            showCustomConfirm({
                title: isEn ? "Session Expired" : "انتهت جلسة تسجيل الدخول",
                message: isEn 
                    ? "Your session has expired or is no longer active. Please sign in again to continue." 
                    : "انتهت جلسة تسجيل الدخول الأكاديمية أو لم تعد نشطة. يرجى تسجيل الدخول من جديد للمتابعة.",
                confirmText: isEn ? "Sign In Now" : "تسجيل الدخول الآن",
                cancelText: isEn ? "Close" : "إغلاق",
                isDanger: false
            }).then(() => {
                document.getElementById("app-layout").classList.add("d-none");
                document.getElementById("auth-screen").classList.remove("d-none");
            });
            return;
        }

        const cachedCourses = localStorage.getItem("muc_offline_courses");
        const cachedStudents = localStorage.getItem("muc_offline_students");
        const cachedSessions = localStorage.getItem("muc_offline_sessions");
        const cachedRecords = localStorage.getItem("muc_offline_records");

        if (cachedCourses) {
            let loaded = JSON.parse(cachedCourses);
            if (isTA) loaded = mergeCoursesForTA(loaded);
            AppState.courses = loaded;
            AppState.students = cachedStudents ? JSON.parse(cachedStudents) : [];
            AppState.sessions = cachedSessions ? JSON.parse(cachedSessions) : [];
            AppState.records = cachedRecords ? JSON.parse(cachedRecords) : [];

            populateCourseSelects();
            populateDashboardUI();

            AppState.sheetCourse = AppState.courses[0] || null;
            if (AppState.sheetCourse) {
                const sheetSelect = document.getElementById("sheet-course-select");
                if (sheetSelect) sheetSelect.value = AppState.sheetCourse.id;
                renderCourseSheet();
            }

            showToast(
                isEn 
                    ? "⚡ Offline Mode: Working with locally cached records!" 
                    : "⚡ وضع الأوفلاين: تم استرجاع المقررات وشيت الحضور بنجاح!", 
                "warning"
            );
            return;
        }

showToast((getLang() === "en" ? "Error loading data: " : "خطأ أثناء جلب البيانات: ") + err.message, "danger");
	}
}
	
async function ensureCourseDataLoaded(courseId, forceRefresh = false) {
	    if (!courseId) return;
	    const me = AppState.currentDoctor || {};
	    const isTA = me.role === "ta";
	
	    if (!AppState.courseDataCache) AppState.courseDataCache = {};
	
const _localCrsKey = `muc_crs_cache_${courseId}`;
    if (!forceRefresh && !AppState.courseDataCache[courseId]) {
        try {
            const saved = JSON.parse(localStorage.getItem(_localCrsKey) || "null");
            if (saved && (Date.now() - saved.loadedAt) < 15 * 60 * 1000) {
                AppState.courseDataCache[courseId] = saved;
            }
        } catch (_) {}
    }

    if (!forceRefresh && AppState.courseDataCache[courseId]) {
        const _cObj = AppState.courses.find(c => c.id === courseId);
        const _ids = (_cObj && _cObj.subCourseIds) ? _cObj.subCourseIds : [courseId];
        AppState.sessions = [...AppState.sessions.filter(s => !_ids.includes(s.courseId)), ...AppState.courseDataCache[courseId].sessions];
        AppState.records = [...AppState.records.filter(r => !_ids.includes(r.courseId)), ...AppState.courseDataCache[courseId].records];
        return;
    }
	
	    try {
        const currentCourseObj = AppState.courses.find(c => c.id === courseId);
        const idsToQuery = (currentCourseObj && currentCourseObj.subCourseIds) ? currentCourseObj.subCourseIds : [courseId];

        const [sessionsArrays, recordsArrays] = await Promise.all([
            Promise.all(idsToQuery.map(cid => getCourseLecturesHistory(cid))),
            Promise.all(idsToQuery.map(cid => getCourseRecords(cid)))
        ]);
        const rawSessions = sessionsArrays.flat();
        const rawRecords = recordsArrays.flat();
	
        const filteredSessions = rawSessions.filter(s => !isTA || s.doctorId === me.uid);
        const otherSessions = AppState.sessions.filter(s => !idsToQuery.includes(s.courseId));
        
        // جلب جلسات الأوفلاين ورفعها فوراً إلى السيرفر ليتمكن الطلاب من المزامنة
        const localOffline = JSON.parse(localStorage.getItem("muc_offline_sessions") || "[]")
            .filter(s => idsToQuery.includes(s.courseId));
        const offlineQueue = JSON.parse(localStorage.getItem("muc_offline_queue") || "[]");

        const combined = [...filteredSessions];
        for (const os of localOffline) {
            const qItem = offlineQueue.find(q => q.id === os.id);
            const allPins = [...new Set([...(os.pinHistory || []), ...(qItem?.pinHistory || [])])];
            if (allPins.length > 0) os.pinHistory = allPins;

            if (!combined.some(s => s.id === os.id)) {
                combined.push(os);
            }

if (navigator.onLine && qItem && (os.qrOffline || String(os.id).startsWith("off_"))) {
                setDoc(doc(db, "attendance_sessions", os.id), {
                    ...os,
                    status: "closed",
                    pinClosed: false,
                    pinHistory: allPins
                }, { merge: true }).then(() => {
                    const curQ = JSON.parse(localStorage.getItem("muc_offline_queue") || "[]").filter(x => x.id !== os.id);
                    localStorage.setItem("muc_offline_queue", JSON.stringify(curQ));
                }).catch(() => {});
            }
        }

        const otherRecords = AppState.records.filter(r => !idsToQuery.includes(r.courseId));
        const localOfflineRecs = JSON.parse(localStorage.getItem("muc_offline_records") || "[]")
            .filter(r => idsToQuery.includes(r.courseId));
        const combinedRecords = [...rawRecords];
        localOfflineRecs.forEach(or => {
            if (!combinedRecords.some(r => r.id === or.id)) combinedRecords.push(or);
        });

        AppState.sessions = [...otherSessions, ...combined];
        AppState.records = [...otherRecords, ...combinedRecords];

// حفظ الجلسات والسجلات المدمجة في الكاش والذاكرة المحلية لمدة 15 دقيقة
        AppState.courseDataCache[courseId] = {
            sessions: combined,
            records: combinedRecords,
            loadedAt: Date.now()
        };

        scheduleOfflineCacheSave();
	    } catch (e) {
	        console.error("فشل جلب بيانات المقرر:", e);
	    }
	}
	

	
	// تشغيل الـ QR مباشرة مع الحفاظ التام على اسم الجروب ورقم المحاضرة على الزر (حل البند 37)
	document.addEventListener("click", async (e) => {
	    const btn = e.target.closest(".btn-start-direct-qr");
	    if (!btn || btn.disabled) return;
	    e.preventDefault();
	// فحص الاتصال بالإنترنت لمنع تعليق فتح الجلسة الأونلاين
	    if (!navigator.onLine) {
	        const isEn = getLang() === "en";
	        showToast(
	            isEn 
	                ? "⚠️ You are offline! Starting an online QR lecture requires an active internet connection. Please use the (Offline) mode instead." 
	                : "⚠️ أنت غير متصل بالإنترنت حالياً! فتح محاضرة الـ QR يتطلب اتصالاً بالإنترنت. يرجى استخدام زر (حضور بدون نت / Offline).",
	            "danger"
	        );
	        return;
	    }
	    const courseId = btn.dataset.courseId;
	    const slotId = btn.dataset.slotId;
	    const type = btn.dataset.type;
	    const room = btn.dataset.room;
	    const group = btn.dataset.group;
	
const isEn = getLang() === "en";
    const currentCourse = AppState.courses.find(c => c.id === courseId);
    if (!currentCourse) return;

    // 1. حساب رقم المحاضرة القادمة بدقة متطابقة مع المكتوب على الكارت
    const nextLec = nextLectureNumber(currentCourse, type, group);

// 2. احتساب الأسبوعين 1 و 2 وجلب جميع الجلسات المنعقدة للمجموعة
    const { sessions: matrixSessions } = (typeof buildCourseMatrix === "function")
        ? buildCourseMatrix(currentCourse)
        : { sessions: [] };

    const heldNumbers = new Set();
    const deletedSessionIds = new Set(JSON.parse(localStorage.getItem("muc_deleted_sessions") || "[]"));
    const isW1Del = deletedSessionIds.has(`${currentCourse.id}_sec_W1`) || deletedSessionIds.has(`${currentCourse.id}_lec_W1`);
    const isW2Del = deletedSessionIds.has(`${currentCourse.id}_sec_W2`) || deletedSessionIds.has(`${currentCourse.id}_lec_W2`);

    if (!isW1Del) heldNumbers.add(1);
    if (!isW2Del) heldNumbers.add(2);

(matrixSessions || []).forEach(s => {
        if (!s || s.status === "active") return;
        const sType = s.sessionType || (s.hostRole === "ta" ? "section" : "lecture");
        if (sType === type && (!group || !s.group || normalizeGroup(s.group) === normalizeGroup(group))) {
            const num = parseInt(s.lectureNumber, 10);
            if (!isNaN(num) && num > 0) heldNumbers.add(num);
        }
    });

    let sessionName = isEn ? "Lecture" : "محاضرة";
    if (type === "lab") sessionName = isEn ? "Lab" : "معمل";
    else if (type === "section") sessionName = isEn ? "Section" : "سكشن";

    document.getElementById("sel-lec-modal-title").innerText = isEn ? `Select ${sessionName} Number` : `تحديد رقم ال${sessionName}`;
    document.getElementById("sel-lec-modal-sub").innerText = isEn ? `Select session number to start attendance:` : `اختر رقم الجلسة المراد تسجيل حضورها:`;
    document.getElementById("sel-lec-hint").innerText = isEn ? "💡 Completed sessions are disabled to prevent duplicate entries." : "💡 الجلسات المنعقدة مسبقاً تظهر غير قابلة للاختيار لمنع التكرار.";
    
    const lblAcademic = document.querySelector("#modal-select-lecture-number label");
    if (lblAcademic) lblAcademic.innerText = isEn ? "Academic Session Number:" : "رقم الجلسة الأكاديمي:";

    document.getElementById("btn-cancel-select-lec").innerText = isEn ? "Cancel" : "إلغاء";
    document.getElementById("btn-confirm-start-lec").innerHTML = `<i class="fa-solid fa-play"></i> <span>${isEn ? `Start ${sessionName} Now` : `بدء ال${sessionName} الآن`}</span>`;

    const selDropdown = document.getElementById("select-chosen-lecture-no");
    selDropdown.innerHTML = "";

    // رسم القائمة: أي محاضرة أقل من رقم المحاضرة الحالية تُعتبر منتهية وتُقفل
    for (let i = 1; i <= 12; i++) {
        const isDone = heldNumbers.has(i) || i < nextLec;
        const opt = document.createElement("option");
        opt.value = i;
        
if (isDone) {
            opt.innerText = `${sessionName} ${i} ${isEn ? "— (Held ✔ / Add to same column)" : "— (منعقدة ✔ / استكمال الحضور بنفس العمود)"}`;
            opt.style.fontWeight = "bold";
        } else {
            opt.innerText = `${sessionName} ${i}`;
        }
        selDropdown.appendChild(opt);
    }

    // الاختيار الافتراضي يثبت على رقم المحاضرة القادمة (مطابقة برة وجوة 100%)
    selDropdown.value = nextLec;

    const modal = document.getElementById("modal-select-lecture-number");
modal.style.zIndex = "2147483645";
        modal.classList.remove("d-none");
    document.getElementById("btn-cancel-select-lec").onclick = () => modal.classList.add("d-none");

    document.getElementById("btn-confirm-start-lec").onclick = async () => {
        const chosenLectureNo = parseInt(selDropdown.value, 10);
        modal.classList.add("d-none");

        btn.disabled = true;
        const originalContent = btn.innerHTML;
        btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> ${isEn ? "Starting..." : "جاري الفتح..."}`;

        try {
            await startDynamicQRSession(courseId, chosenLectureNo, room, type, slotId, group);
        } finally {
            btn.disabled = false;
            btn.innerHTML = originalContent;
        }
    };
    return;
	});
	
	
	
	function populateCourseSelects() {
	    const selects = [
	        document.getElementById("modal-select-course"),
	        document.getElementById("filter-course-select"),
	        document.getElementById("report-course-select"),
	        document.getElementById("sheet-course-select"),
	        document.getElementById("grades-course-select")
	    ];
	
	    // فلترة المقررات الفريدة فقط بواسطة الـ ID لمنع تكرار القائمة
	    const seen = new Set();
	    const uniqueCourses = AppState.courses.filter(c => {
	        if (seen.has(c.id)) return false;
	        seen.add(c.id);
	        return true;
	    });
	
selects.forEach(select => {
	        if (!select) return;
	        const currentVal = select.value;
	        const isFilter = select.id.includes("filter");
	        select.innerHTML = isFilter ? `<option value="">جميع المقررات الدراسية</option>` : "";
	
	        const me = AppState.currentDoctor || {};
	        const isDoc = me.role !== "ta";

	        uniqueCourses.forEach(c => {
	            const opt = document.createElement("option");
	            opt.value = c.id;
	            const isTA = me.role === "ta";
	            const dispCode = isTA ? cleanCourseCodeForTA(c.courseCode) : c.courseCode;
	            const dispName = isTA ? cleanCourseNameForTA(c.courseName) : c.courseName;
	            opt.innerText = `${dispCode} - ${dispName}`;
	            select.appendChild(opt);
	        });



	        if (currentVal) select.value = currentVal;
	    });
	}
	
	// ==========================================
	// 4. تشغيل جلسة الـ QR الديناميكية (Core Engine)
	// ==========================================
function nextLectureNumber(course, sessionType = "lecture", group = "") {
    if (!course) return 1;

    const { sessions: matrixSessions } = (typeof buildCourseMatrix === "function") 
        ? buildCourseMatrix(course) 
        : { sessions: [] };

    const heldNumbers = new Set();
    const todayStr = new Date().toLocaleDateString("en-CA");

    const deletedSessionIds = new Set(JSON.parse(localStorage.getItem("muc_deleted_sessions") || "[]"));
    const isW1Del = deletedSessionIds.has(`${course.id}_sec_W1`) || deletedSessionIds.has(`${course.id}_lec_W1`);
    const isW2Del = deletedSessionIds.has(`${course.id}_sec_W2`) || deletedSessionIds.has(`${course.id}_lec_W2`);

    if (!isW1Del) heldNumbers.add(1);
    if (!isW2Del) heldNumbers.add(2);

    (matrixSessions || []).forEach(s => {
        if (!s || s.status === "active") return;
        const sType = s.sessionType || (s.hostRole === "ta" ? "section" : "lecture");
        if (sType === sessionType) {
            const num = parseInt(s.lectureNumber, 10);
            if (isNaN(num) || num <= 0) return;

            const normTargetGrp = normalizeGroup(group).toLowerCase();
            const mGroups = (s.mergedGroups || (s.group ? [s.group] : [])).map(g => normalizeGroup(g).toLowerCase());

            // لو الجلسة من يوم سابق أو الفترة دي خلصتها النهاردة -> تتحسب مكتملة لهذه الفترة
            if (!normTargetGrp || mGroups.length === 0 || s.startedAtDate !== todayStr || mGroups.includes(normTargetGrp)) {
                heldNumbers.add(num);
            }
        }
    });

    if (heldNumbers.size === 0) return 1;
    const maxNum = Math.max(...Array.from(heldNumbers));
    return Math.min(12, maxNum + 1);
}
async function startDynamicQRSession(courseId, lectureNumber = null, room = null, sessionType = null, slotId = null, groupName = null) {
	    if (window._isStartingSession) return;
	    window._isStartingSession = true;
	    try {
	    const course = AppState.courses.find(c => c.id === courseId && (!slotId || c.slotId === slotId)) || AppState.courses.find(c => c.id === courseId);
	    if (!course) return;
	
	    // التأكد من أن جلسة الدكتور نشطة بسيرفر فايربيز وليست مجرد كاش محلي
	    if (!auth.currentUser && navigator.onLine) {
	        showToast("انتهت جلسة تسجيل الدخول السحابية. يرجى تسجيل الخروج والدخول مجدداً للمزامنة.", "danger");
	        return;
	    }
	
	    const me = AppState.currentDoctor || {};
	    if (!me.uid && auth.currentUser) {
	        me.uid = auth.currentUser.uid;
	    }
	    const hostRole = me.role === "ta" ? "ta" : "doctor";
	    const finalType = sessionType || (hostRole === "ta" ? "section" : "lecture");
	
	    // تحديد الجروب والقاعة بدون أي أسماء ملخبطة
	    let finalGroup = normalizeGroup(groupName);
	    let finalRoom = room;
	
	finalRoom = finalRoom || course.room || (finalType === "lab" ? "معمل المقرر" : "قاعة السكشن");
	
	    // حساب رقم المحاضرة أو السكشن أو المعمل المستقل
	    const finalLectureNo = lectureNumber || nextLectureNumber(course, finalType);
	
	// حساب حقيقي لعدد الطلاب المقيدين فعلياً في قاعدة البيانات بدون أي أرقام عشوائية
	    let actualEnrolledCount = 0;
if (hostRole === "ta" && !isFullCohortGroup(finalGroup)) {	  
	actualEnrolledCount = AppState.students.filter(s => {
	            const sec = (s.sections || {})[course.id];
	            const stdGrp = typeof sec === "string" ? sec : (sec ? (sec.group || sec.groupName) : "");
	            return (s.enrolledCourses || []).includes(course.id) && normalizeGroup(stdGrp) === finalGroup;
	        }).length;
} else {
	        actualEnrolledCount = AppState.students.filter(s => isStudentInCourse(s, course)).length;
	    }
	

try {
        // إغلاق أي جلسات قديمة معلقة في الكاش لنفس المقرر حتى تبدأ المحاضرة الجديدة نظيفة وفورية
        AppState.sessions.forEach(s => {
            if (s.courseId === course.id && s.status === "active" && (!finalGroup || normalizeGroup(s.group) === finalGroup)) {
                s.status = "closed";
                closeLectureSession(s.id, { present: 0, late: 0 }).catch(() => {});
            }
        });

const isPraxis = String(course.id).toLowerCase().includes("praxis") || String(course.courseCode).toLowerCase().includes("praxis");
        const unifiedCourseName = isPraxis ? "Praxis Programming" : (cleanCourseNameForTA(course.courseName) || course.courseName);
        const unifiedCourseCode = isPraxis ? "PRAXIS" : (cleanCourseCodeForTA(course.courseCode) || course.courseCode);

        // MUC_REOPEN_SAME_COL_V157: Reuse existing sessionId when reopening a Held lecture (split lectures / 2 groups)
        const matchingHeld = (AppState.sessions || []).filter(s =>
            String(s.courseId) === String(course.id) &&
            Number(s.lectureNumber) === Number(finalLectureNo) &&
            String(s.sessionType || (s.hostRole === "ta" ? "section" : "lecture")) === String(finalType) &&
            (!finalGroup || normalizeGroup(s.group) === finalGroup) &&
            s.status !== "deleted"
        );
        // Prefer the session that already has attendance records (or the most recent one)
        const existingHeld = matchingHeld.sort((a, b) => {
            const cntA = (AppState.records || []).filter(r => r.sessionId === a.id && r.status !== "Absent").length;
            const cntB = (AppState.records || []).filter(r => r.sessionId === b.id && r.status !== "Absent").length;
            if (cntB !== cntA) return cntB - cntA;
            return ((b.startTime && b.startTime.seconds) || 0) - ((a.startTime && a.startTime.seconds) || 0);
        })[0] || null;

        let result;
        const nowSec = Math.floor(Date.now() / 1000);
        const todayStr = new Date().toLocaleDateString("en-CA");

        if (existingHeld && existingHeld.id) {
            const reuseToken = "REOPEN_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
            existingHeld.status = "active";
            existingHeld.room = finalRoom || existingHeld.room;
            result = {
                id: existingHeld.id,
                initialToken: reuseToken,
                writePromise: setDoc(doc(db, "attendance_sessions", existingHeld.id), {
                    status: "active",
                    room: finalRoom || existingHeld.room || "",
                    currentToken: reuseToken,
                    pinClosed: false,
                    updatedAt: Timestamp.now()
                }, { merge: true })
            };
        } else {
            result = await createLectureSession({
                courseId: course.id,
                courseName: unifiedCourseName,
                courseCode: unifiedCourseCode,
                doctorId: me.uid,
                doctorName: me.name || me.email,
                hostRole: hostRole,
                sessionType: finalType,
                group: finalGroup,
                slotId: slotId || "",
                room: finalRoom,
                lectureNumber: finalLectureNo,
                totalEnrolled: actualEnrolledCount,
                semester: CONFIG.semester.name,
                lateThresholdMinutes: 9999
            });

            AppState.sessions.push({
                id: result.id,
                sessionId: result.id,
                courseId: course.id,
                status: "active",
                room: finalRoom,
                lectureNumber: finalLectureNo,
                semester: CONFIG.semester.name,
                doctorId: me.uid,
                hostRole: hostRole,
                sessionType: finalType,
                group: finalGroup,
                startedAtDate: todayStr,
                startTime: { seconds: nowSec }
            });
        }
        localStorage.setItem("muc_offline_sessions", JSON.stringify(AppState.sessions));

if (result.writePromise) {
            await result.writePromise;
        }

        // فتح شاشة الـ QR فوراً (وداخلها renderQRCode يقوم بتوليد وحفظ الـ PIN في السيرفر تلقائياً)
        openQRScreen(result.id, result.initialToken, course, finalRoom, finalLectureNo, finalGroup, finalType);

        const isEn = getLang() === "en";
        let typeName = "";
        if (finalType === "lab") {
            typeName = isEn ? "Lab" : "معمل عملي";
        } else if (finalType === "section") {
            typeName = isEn ? "Section" : "سكشن نظري";
        } else {
            typeName = isEn ? "Lecture" : "محاضرة";
        }

        const toastMsg = isEn 
            ? `Attendance session opened (${typeName} #${finalLectureNo}).`
            : `تم فتح شاشة الحضور (${typeName} #${finalLectureNo}).`;

showToast(toastMsg, "success");
    } catch (err) {
        showToast(explainSaveError(err), "warning");
    }
    } finally {
        window._isStartingSession = false;
    }
}
	
	
	
	
	let autoCloseIntervalId = null;
	let autoCloseSecondsRemaining = 0;
	
	function openQRScreen(sessionId, token, course, room, lectureNumber, groupName = "", sessionType = "section") {
	    const me = AppState.currentDoctor || {};
	    const isTA = me.role === "ta";
	    const finalType = sessionType || (isTA ? "section" : "lecture");
	    const typeLabel = finalType === "lab" ? "معمل عملي" : (finalType === "section" ? "سكشن نظري" : "محاضرة");
	
	    const cleanGroup = normalizeGroup(groupName);
	    const grpText = isTA ? ` [${cleanGroup}]` : "";
	
	    AppState.activeSession = {
	        sessionId: sessionId,
	        currentToken: token,
	        course: course,
	        room: room,
	        lectureNumber: lectureNumber,
	        group: cleanGroup,
	        sessionType: finalType
	    };
	
	// إعادة ضبط المؤقت والتحضير السريع حسب لغة الواجهة
clearInterval(autoCloseIntervalId);
    const timerSelect = document.getElementById("select-auto-close-timer");
    const timerBadge = document.getElementById("auto-timer-countdown-badge");
    const isEnMode = getLang() === "en";

    if (timerSelect) {
        timerSelect.innerHTML = isEnMode ? `
            <option value="0">No Timer (Manual)</option>
            <option value="1">Auto-Close (1 min)</option>
            <option value="2">Auto-Close (2 mins)</option>
            <option value="3">Auto-Close (3 mins)</option>
            <option value="5">Auto-Close (5 mins)</option>
            <option value="10">Auto-Close (10 mins)</option>
            <option value="15">Auto-Close (15 mins)</option>
            <option value="20">Auto-Close (20 mins)</option>
            <option value="custom">Custom Duration...</option>
        ` : `
            <option value="0">بدون مؤقت (يدوي)</option>
            <option value="1">قفل تلقائي (دقيقة واحدة)</option>
            <option value="2">قفل تلقائي (دقيقتان)</option>
            <option value="3">قفل تلقائي (3 دقائق)</option>
            <option value="5">قفل تلقائي (5 دقائق)</option>
            <option value="10">قفل تلقائي (10 دقائق)</option>
            <option value="15">قفل تلقائي (15 دقيقة)</option>
            <option value="20">قفل تلقائي (20 دقيقة)</option>
            <option value="custom">وقت مخصص...</option>
        `;
        timerSelect.value = "0";
    }
    if (timerBadge) timerBadge.classList.add("d-none");
	
	    const quickInput = document.getElementById("input-quick-checkin-id");
	    const quickBtnLabel = document.getElementById("btn-quick-checkin-label");
	
	    if (quickInput) {
	        quickInput.placeholder = isEnMode 
	            ? "Quick check-in: Enter student ID and press Enter..." 
	            : "تحضير سريع: أدخل الرقم الجامعي واضغط Enter...";
	    }
	    if (quickBtnLabel) {
	        quickBtnLabel.innerText = isEnMode ? "Check In" : "تحضير";
	    }
	// بدء الاستماع لرادار الغش (تم تعطيله مؤقتاً)
	    /*
	    if (radarUnsubscribe) radarUnsubscribe();
	    radarUnsubscribe = subscribeToSessionAlerts(sessionId, (alertData) => {
	        showRadarAlert(alertData);
	    });
	    */
const qrModal = document.getElementById("qr-session-modal");
    if (qrModal) {
        qrModal.classList.remove("d-none");

    }
	if (document.getElementById("qr-display-course-name")) {
        document.getElementById("qr-display-course-name").innerText = `${course.courseName} (${course.courseCode})`;
    }
	    document.getElementById("qr-display-meta-info").innerText = `قاعة ${room} — ${typeLabel} #${lectureNumber}${grpText} — جامعة مايو بالقاهرة`;
	const badgeEl = document.getElementById("qr-display-meta-info");
	    if (badgeEl) {
	        badgeEl.innerHTML = `قاعة ${escapeHtml(room)} — ${typeLabel} #${escapeHtml(lectureNumber)}${grpText}`;
	    }
let myEnrolledCount = 0;
if (isTA && !isFullCohortGroup(cleanGroup)) {
	myEnrolledCount = AppState.students.filter(s => {
	        const sec = (s.sections || {})[course.id];
	        const stdGrp = typeof sec === "string" ? sec : (sec ? (sec.group || sec.groupName) : "");
	        return (s.enrolledCourses || []).includes(course.id) && (!cleanGroup || normalizeGroup(stdGrp) === cleanGroup);
	    }).length;
	} else {
	    const targetLec = (typeof getTargetLectureNum === "function") ? getTargetLectureNum(course) : 0;
	    const isPraxis = String(course.id || "").toLowerCase().includes("praxis") || String(course.courseCode || "").toLowerCase().includes("praxis");
myEnrolledCount = AppState.students.filter(s => {
	        if (!isStudentInCourse(s, course)) return false;
if (isPraxis && targetLec > 0) {
            const sId = String(s.studentId).trim();
            // 1. الفحص من بيانات الطالب المحفوظة في الفايربيز أولاً
            const secObj = getStudentCourseSection(s, course);
            const savedLecStr = String(s.lectureGroup || s.lecture || (secObj && (secObj.lecture || secObj.lectureGroup)) || "").toLowerCase();
            if (savedLecStr.includes("2") || (s.enrolledCourses || []).includes("praxis_programming_lec2")) {
                if (!(s.enrolledCourses || []).includes("praxis_programming_lec1")) return targetLec === 2;
            }
            if (savedLecStr.includes("1") || (s.enrolledCourses || []).includes("praxis_programming_lec1")) {
                if (!(s.enrolledCourses || []).includes("praxis_programming_lec2")) return targetLec === 1;
            }
            // 2. الاحتياطي من الخريطة إن وجدت
            const sLec = (typeof PRAXIS_LEC_MAP !== "undefined" && PRAXIS_LEC_MAP.has(sId))
                ? PRAXIS_LEC_MAP.get(sId)
                : undefined;
            if (sLec !== undefined) {
                return sLec === targetLec;
            }
            return true;
        }
        return true;
    }).length;
} // <--- أضف قوس الإغلاق الخاص بالـ else هنا!
    document.getElementById("qr-total-count").innerText = myEnrolledCount;
	    document.getElementById("qr-present-count").innerText = "0";
	    document.getElementById("qr-attendance-rate").innerText = "0%";
	
	    renderQRCode(sessionId, token);
	// إضافة زر تكبير الـ QR لشاشة الأونلاين تلقائياً بنفس تصميم الأوفلاين
	    let onlineEnlargeBtn = document.getElementById("btn-enlarge-online-qr");
	    if (!onlineEnlargeBtn) {
	        const qrCardLeft = document.getElementById("qr-canvas-target")?.parentElement;
	        if (qrCardLeft) {
	            onlineEnlargeBtn = document.createElement("button");
	            onlineEnlargeBtn.type = "button";
	            onlineEnlargeBtn.id = "btn-enlarge-online-qr";
	            onlineEnlargeBtn.className = "btn";
	            onlineEnlargeBtn.style.cssText = "width: 100%; margin-top: 14px; background: #C59B27; color: #000; font-weight: 800; border: none; border-radius: 8px; padding: 10px 14px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 13px; box-shadow: 0 4px 12px rgba(0,0,0,0.3);";
	            onlineEnlargeBtn.innerHTML = `<i class="fa-solid fa-expand"></i> <span>Enlarge QR (Full Scale for Far Students)</span>`;
	            qrCardLeft.appendChild(onlineEnlargeBtn);
	        }
	    }
	    startQRTimers(sessionId);
	    bindRealtimeAttendance(sessionId, myEnrolledCount);
	}
// حساب بصمة رقمية ثابتة للمقرر (0 إلى 29) لتشفير اسم المقرر داخل الـ PIN
function getCoursePinIndex(courseId) {
    const s = String(courseId || "").trim().toLowerCase();
    if (!s) return 0;
    let h = 0;
    for (let i = 0; i < s.length; i++) {
        h = (h * 31 + s.charCodeAt(i)) % 30;
    }
    return Math.abs(h) % 30;
}

// توليد كود PIN من 6 أرقام يحمل (نوع المحاضرة + رقم المحاضرة + بصمة المقرر + عشوائية متجددة)
function generateLecturePin(course, sessionType, lectureNo = null, isOfflineMode = false) {
    const lec = Math.max(1, Number(lectureNo || (AppState.activeSession && AppState.activeSession.lectureNumber) || currentOfflineLecNo || 1));
    const crsObj = course || (AppState.activeSession && AppState.activeSession.course) || currentOfflineCourse || {};
    const courseIdx = getCoursePinIndex(crsObj.id || crsObj.courseCode || "");

    const randBuf = new Uint32Array(1);
    window.crypto.getRandomValues(randBuf);
    const salt = randBuf[0] % 10; // يتغير عشوائياً كل 15 ثانية

    const modeBit = isOfflineMode ? 1 : 0; // 0 = أونلاين، 1 = أوفلاين
    const lecRem = lec % 15; // 0..14

    // دمج البيانات في أول 4 أرقام (1000 إلى 9999)
    const codeVal = modeBit + 2 * (lecRem + 15 * (courseIdx + 30 * salt));
    const prefixStr = String(1000 + codeVal);

    const d1 = Number(prefixStr[0]), d2 = Number(prefixStr[1]), d3 = Number(prefixStr[2]), d4 = Number(prefixStr[3]);
    const sig = ((d1 * 73 + d2 * 59 + d3 * 31 + d4 * 17 + 43) % 100);
    const sigStr = String(sig).padStart(2, "0");
    return Number(`${prefixStr}${sigStr}`);
}
	
// =========================================================
// 🔊 محرك القراءة الصوتية الذكي للكود الرقمي (بدون ملفات MP3 - 100% أوفلاين)
// =========================================================
let isAutoSpeakPinEnabled = false;

function speakLecturePin(pinCode, forceSpeak = false) {
    if (!pinCode || (!forceSpeak && !isAutoSpeakPinEnabled)) return;
    if (!("speechSynthesis" in window)) return;

    try {
        window.speechSynthesis.cancel(); // إيقاف أي قراءة سابقة فوراً

        const digitWordsEn = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
        const digits = String(pinCode).replace(/\D/g, "").split("");
        if (digits.length === 0) return;

        // فصل الأرقام بفاصل واضح ليقرأ كل رقم بمفرده بوضوح تام في المدرج
        const spokenText = digits.map(d => digitWordsEn[Number(d)] || d).join(" ... ");
        const utter = new SpeechSynthesisUtterance(spokenText);
        utter.lang = "en-US";
        utter.rate = 0.82; // سرعة هادئة وواضحة للطلاب
        utter.pitch = 1.0;
        utter.volume = 1.0;

        const voices = window.speechSynthesis.getVoices();
        const preferredVoice = voices.find(v => v.lang.startsWith("en") && (v.name.includes("Natural") || v.name.includes("Google") || v.name.includes("Zira") || v.name.includes("David"))) || voices.find(v => v.lang.startsWith("en"));
        if (preferredVoice) utter.voice = preferredVoice;

        window.speechSynthesis.speak(utter);
    } catch (e) {
        console.warn("Speech synthesis notice:", e);
    }
}

function updateAutoSpeakButtonsUI() {
    document.querySelectorAll(".btn-toggle-auto-voice").forEach(btn => {
        btn.style.background = isAutoSpeakPinEnabled ? "#16A34A" : "rgba(255,255,255,0.1)";
        btn.style.color = isAutoSpeakPinEnabled ? "#fff" : "#94A3B8";
        btn.style.borderColor = isAutoSpeakPinEnabled ? "#22C55E" : "rgba(255,255,255,0.2)";
        btn.innerHTML = isAutoSpeakPinEnabled
            ? `<i class="fa-solid fa-volume-high"></i> <span>Auto Voice: ON</span>`
            : `<i class="fa-solid fa-volume-xmark"></i> <span>Auto Voice: OFF</span>`;
    });
}

function createPinVoiceControlsBar(getPinFn) {
    const bar = document.createElement("div");
    bar.className = "pin-voice-controls-bar";
    bar.style.cssText = "display:flex; align-items:center; justify-content:center; gap:8px; margin-bottom:12px;";
    bar.innerHTML = `
        <button type="button" class="btn-speak-pin-now" style="background:#C59B27; color:#000; border:none; border-radius:20px; padding:4px 12px; font-size:11.5px; font-weight:800; cursor:pointer; display:flex; align-items:center; gap:5px; box-shadow:0 2px 8px rgba(0,0,0,0.25);" title="قراءة الكود الحالي بصوت مسموع">
            <i class="fa-solid fa-bullhorn"></i> <span>Speak PIN</span>
        </button>
        <button type="button" class="btn-toggle-auto-voice" style="background:rgba(255,255,255,0.1); color:#94A3B8; border:1px solid rgba(255,255,255,0.2); border-radius:20px; padding:4px 12px; font-size:11.5px; font-weight:800; cursor:pointer; display:flex; align-items:center; gap:5px;" title="تشغيل/إيقاف القراءة التلقائية مع كل تجديد للكود">
            <i class="fa-solid fa-volume-xmark"></i> <span>Auto Voice: OFF</span>
        </button>
    `;

    bar.querySelector(".btn-speak-pin-now").onclick = (e) => {
        e.stopPropagation();
        speakLecturePin(getPinFn(), true);
    };

    bar.querySelector(".btn-toggle-auto-voice").onclick = (e) => {
        e.stopPropagation();
        isAutoSpeakPinEnabled = !isAutoSpeakPinEnabled;
        updateAutoSpeakButtonsUI();
        if (isAutoSpeakPinEnabled) {
            speakLecturePin(getPinFn(), true);
        } else if ("speechSynthesis" in window) {
            window.speechSynthesis.cancel();
        }
    };

    return bar;
}

function renderQRCode(sessionId, token) {
    const target = document.getElementById("qr-canvas-target");
    if (!target) return;
    if (navigator.onLine && window.CSAI_ANTI_CHEAT) { window.CSAI_ANTI_CHEAT.start(sessionId); return; }

    const totalSeconds = getSettings().qrIntervalSec || 15;

    // 1. توليد كود 6 أرقام متغير مع كل دورة للباركود
    const prevPin = AppState.activeSession ? (AppState.activeSession.currentPinCode || null) : null;
    let pinCode = generateLecturePin(
        AppState.activeSession && AppState.activeSession.course,
        AppState.activeSession && AppState.activeSession.sessionType
    );
    // ضمان عدم تكرار نفس الرقم مرتين متتاليتين أبداً
    if (prevPin && pinCode === prevPin) {
        pinCode = generateLecturePin(
            AppState.activeSession && AppState.activeSession.course,
            AppState.activeSession && AppState.activeSession.sessionType
        );
    }

    if (AppState.activeSession) {
        AppState.activeSession.prevPinCode = prevPin;
        AppState.activeSession.currentPinCode = pinCode;
    }

// 2. تحديث الكود النشط في السحابة مع انتهاء فوري بمجرد انتهاء عداد الثواني
    if (navigator.onLine && sessionId) {
        const crs = (AppState.activeSession && AppState.activeSession.course) || {};
        const expiresAtMs = Date.now() + (totalSeconds * 1000);

        updateDoc(doc(db, "attendance_sessions", sessionId), {
            activePinCode: pinCode,
            prevPinCode: null,
            pinExpiresAtMs: expiresAtMs,
            pinHistory: arrayUnion(pinCode)
        }).catch(() => {});

        setDoc(doc(db, "attendance_pins", String(pinCode)), {
            sessionId: sessionId,
            courseId: crs.id || "",
            courseName: crs.courseName || "",
            lectureNumber: (AppState.activeSession && AppState.activeSession.lectureNumber) || 1,
            createdAtMs: Date.now(),
            expiresAtMs: expiresAtMs
        }, { merge: true }).catch(() => {});
    }

    // 3. رسم الكود في الشاشة العادية فوق الـ QR مع أزرار النطق الصوتي
    let pinContainer = document.getElementById("qr-dynamic-pin");
    if (!pinContainer) {
        pinContainer = document.createElement("div");
        pinContainer.id = "qr-dynamic-pin";
        pinContainer.style.cssText = "font-size: 32px; font-weight: 900; color: #F59E0B; letter-spacing: 10px; text-align: center; margin-bottom: 6px; background: rgba(0,0,0,0.4); padding: 8px 16px; border-radius: 10px; border: 2px dashed #C59B27; font-family: monospace; cursor: pointer;";
        pinContainer.title = "اضغط لسماع الكود صوتياً (Click to speak PIN)";
        pinContainer.onclick = () => speakLecturePin(AppState.activeSession?.currentPinCode, true);
        target.parentNode.insertBefore(pinContainer, target);

        const voiceBar = createPinVoiceControlsBar(() => AppState.activeSession?.currentPinCode);
        target.parentNode.insertBefore(voiceBar, target);
    }
    pinContainer.innerText = pinCode;
    updateAutoSpeakButtonsUI();
    speakLecturePin(pinCode, false);

const activeCrs = (AppState.activeSession && AppState.activeSession.course) || {};
    const activeLec = (AppState.activeSession && AppState.activeSession.lectureNumber) || 1;
    const studentBaseUrl = (CONFIG.urls && CONFIG.urls.studentPortal) || window.location.origin;
    const studentUrl = `${studentBaseUrl}?session=${sessionId}&token=${token}&cname=${encodeURIComponent(activeCrs.courseName || "")}&lec=${activeLec}`;

    if (target.children.length > 0) {
        target.classList.remove("qr-fly-in");
        target.classList.add("qr-fly-out");

        setTimeout(() => {
            target.innerHTML = "";
            AppState.qrInstance = new QRCode(target, {
                text: studentUrl,
                width: 260,
                height: 260,
                colorDark: "#000000",
                colorLight: "#FFFFFF",
                correctLevel: QRCode.CorrectLevel.M
            });
            target.removeAttribute("title");

            target.classList.remove("qr-fly-out");
            target.classList.add("qr-fly-in");

            const timeEl = document.getElementById("qr-last-updated-stamp");
            if (timeEl) {
                const isEn = getLang() === "en";
                const timeStr = new Date().toLocaleTimeString(isEn ? "en-US" : "ar-EG");
                timeEl.innerText = isEn ? `Last updated: ${timeStr}` : `آخر تحديث للرمز: ${timeStr}`;
            }
        }, 380);
    } else {
        target.innerHTML = "";
        AppState.qrInstance = new QRCode(target, {
            text: studentUrl,
            width: 260,
            height: 260,
            colorDark: "#000000",
            colorLight: "#FFFFFF",
            correctLevel: QRCode.CorrectLevel.M
        });
        target.classList.add("qr-fly-in");

        const timeEl = document.getElementById("qr-last-updated-stamp");
        if (timeEl) {
            const isEn = getLang() === "en";
            const timeStr = new Date().toLocaleTimeString(isEn ? "en-US" : "ar-EG");
            timeEl.innerText = isEn ? `Last updated: ${timeStr}` : `آخر تحديث للرمز: ${timeStr}`;
        }
    }
    updateFullScaleQR(false);
}

// حالة الإيقاف المؤقت للجلسة (Pause State)
AppState.isSessionPaused = false;
window.isOfflineSessionPaused = false;

function setQRVisualPauseState(isPaused, isOffline = false) {
    const isEn = getLang() === "en";
    const targetBoxId = isOffline ? "off-qr-target" : "qr-canvas-target";
    const pinBoxId = isOffline ? "off-dynamic-pin" : "qr-dynamic-pin";
    const btnId = isOffline ? "btn-pause-offline-qr" : "btn-pause-qr-session";

    const qrWrapper = document.getElementById(targetBoxId);
    const pinEl = document.getElementById(pinBoxId);
    const pauseBtn = document.getElementById(btnId);

    if (pauseBtn) {
        pauseBtn.style.background = isPaused ? "#16A34A" : "#F59E0B";
        pauseBtn.style.color = isPaused ? "#FFFFFF" : "#000000";
        pauseBtn.innerHTML = isPaused
            ? `<i class="fa-solid fa-play"></i> <span>${isEn ? "Resume Session" : "استئناف التسجيل"}</span>`
            : `<i class="fa-solid fa-pause"></i> <span>${isEn ? "Pause Session" : "إيقاف مؤقت"}</span>`;
    }

    if (pinEl) {
        pinEl.style.opacity = isPaused ? "0.2" : "1";
        pinEl.style.filter = isPaused ? "blur(6px)" : "none";
    }

    if (qrWrapper) {
        qrWrapper.style.position = "relative";
        let overlay = qrWrapper.querySelector(".qr-paused-overlay");
        if (isPaused) {
            if (!overlay) {
                overlay = document.createElement("div");
                overlay.className = "qr-paused-overlay";
                overlay.style.cssText = "position:absolute; inset:0; background:rgba(15, 23, 42, 0.94); border-radius:14px; display:flex; flex-direction:column; align-items:center; justify-content:center; color:#FDE047; padding:1rem; text-align:center; z-index:20; backdrop-filter:blur(6px);";
                qrWrapper.appendChild(overlay);
            }
            overlay.innerHTML = `
                <i class="fa-solid fa-circle-pause" style="font-size:3.2rem; margin-bottom:10px; color:#F59E0B;"></i>
                <strong style="font-size:1.15rem; font-weight:900; color:#fff;">${isEn ? "Session Paused" : "التسجيل متوقف مؤقتاً"}</strong>
                <span style="font-size:0.8rem; color:#CBD5E1; margin-top:4px;">${isEn ? "Click 'Resume Session' when next group is ready" : "اضغط (استئناف التسجيل) عند بدء تسجيل المجموعة التالية"}</span>
            `;
        } else if (overlay) {
            overlay.remove();
        }
    }
}

// ربط زر الإيقاف المؤقت للأونلاين
document.addEventListener("click", async (e) => {
    const pauseOnlineBtn = e.target.closest("#btn-pause-qr-session");
    if (pauseOnlineBtn && AppState.activeSession) {
        e.preventDefault();
        AppState.isSessionPaused = !AppState.isSessionPaused;
        const isEn = getLang() === "en";
        const sid = AppState.activeSession.sessionId;

        setQRVisualPauseState(AppState.isSessionPaused, false);

        if (AppState.isSessionPaused) {
            if ("speechSynthesis" in window) window.speechSynthesis.cancel();
            // تجميد التوكن والـ PIN مؤقتاً على السيرفر مع إبقاء الجلسة مفتوحة
            if (navigator.onLine && sid) {
                updateDoc(doc(db, "attendance_sessions", sid), {
                    activePinCode: null,
                    pinClosed: true,
                    "currentToken.token": "PAUSED_" + Date.now(),
                    "currentToken.prevToken": "PAUSED"
                }).catch(() => {});
            }
            showToast(isEn ? "⏸️ Session paused! Present students are saved. Click Resume anytime." : "⏸️ تم إيقاف التسجيل مؤقتاً مع الاحتفاظ بكل الحاضرين! اضغط استئناف في أي وقت.", "info");
        } else {
            // استئناف فوري وتوليد كود جديد لنفس الجلسة
            const arr = new Uint8Array(16);
            window.crypto.getRandomValues(arr);
            const newToken = Array.from(arr, b => b.toString(16).padStart(2, "0")).join("") + "_" + Date.now();
            AppState.activeSession.currentToken = newToken;
            AppState.qrSecondsRemaining = getSettings().qrIntervalSec || 15;

            if (navigator.onLine && sid) {
                updateDoc(doc(db, "attendance_sessions", sid), {
                    pinClosed: false,
                    "currentToken.token": newToken,
                    "currentToken.generatedAt": Timestamp.now()
                }).catch(() => {});
            }
            renderQRCode(sid, newToken);
            showToast(isEn ? "▶️ Session resumed! Students can now check in." : "▶️ تم استئناف المحاضرة! يمكن للطلاب التسجيل الآن.", "success");
        }
    }

    // ربط زر الإيقاف المؤقت للأوفلاين
    const pauseOfflineBtn = e.target.closest("#btn-pause-offline-qr");
    if (pauseOfflineBtn && offCurrentSessionId) {
        e.preventDefault();
        window.isOfflineSessionPaused = !window.isOfflineSessionPaused;
        const isEn = getLang() === "en";

        setQRVisualPauseState(window.isOfflineSessionPaused, true);

        if (window.isOfflineSessionPaused) {
            if ("speechSynthesis" in window) window.speechSynthesis.cancel();
            showToast(isEn ? "⏸️ Offline QR paused. Click Resume when ready." : "⏸️ تم إيقاف باركود الأوفلاين مؤقتاً. اضغط استئناف عند الجاهزية.", "info");
        } else {
            offQrSecondsRemaining = 15;
            if (currentOfflineCourse) {
                drawOfflineQRImage(currentOfflineCourse, currentOfflineLecNo, currentOfflineRoom, currentOfflineType, currentOfflineGroup);
            }
            showToast(isEn ? "▶️ Offline QR resumed!" : "▶️ تم استئناف باركود الأوفلاين!", "success");
        }
    }
});

function startQRTimers(sessionId) {
    clearInterval(AppState.qrIntervalId);
    clearInterval(AppState.qrCountdownId);
    AppState.isSessionPaused = false;
    setQRVisualPauseState(false, false);

    const totalSeconds = getSettings().qrIntervalSec || 15;
    AppState.qrSecondsRemaining = totalSeconds;

    const progressEl = document.getElementById("qr-countdown-progress");
    const secondsEl = document.getElementById("qr-countdown-seconds");

    AppState.qrCountdownId = setInterval(() => {
        // إذا كانت الجلسة في وضع الإيقاف المؤقت (Paused): لا نعد تنازلياً ولا نغير شيئاً
        if (AppState.isSessionPaused) {
            if (secondsEl) {
                secondsEl.innerText = getLang() === "en" ? "PAUSED ⏸️" : "متوقف مؤقتاً ⏸️";
            }
            return;
        }

        AppState.qrSecondsRemaining--;

        const shouldRotateNow = AppState.qrSecondsRemaining <= 0;
        if (shouldRotateNow) {
            AppState.qrSecondsRemaining = totalSeconds;
        }

        const pct = (AppState.qrSecondsRemaining / totalSeconds) * 100;
        const secVal = AppState.qrSecondsRemaining < 10 ? "0" + AppState.qrSecondsRemaining : AppState.qrSecondsRemaining;

        if (progressEl) {
            progressEl.style.width = `${pct}%`;
            progressEl.style.background = AppState.qrSecondsRemaining <= 4 ? "#DC2626" : (AppState.qrSecondsRemaining <= 8 ? "#F59E0B" : "#16A34A");
        }
        if (secondsEl) {
            const isEn = getLang() === "en";
            secondsEl.innerText = isEn ? `${secVal}s` : `${secVal} ثانية`;
        }

        const fsProg = document.getElementById("fullscale-progress");
        const fsCount = document.getElementById("fullscale-countdown");
        if (fsProg) {
            fsProg.style.width = `${pct}%`;
            fsProg.style.background = AppState.qrSecondsRemaining <= 4 ? "#DC2626" : (AppState.qrSecondsRemaining <= 8 ? "#F59E0B" : "#16A34A");
        }
        if (fsCount) {
            fsCount.innerText = `Code refreshes in: ${secVal}s`;
        }

        if (shouldRotateNow && AppState.activeSession) {
            const currentToken = AppState.activeSession.currentToken || "";
            const arr = new Uint8Array(16);
            window.crypto.getRandomValues(arr);
            const instantNewToken = Array.from(arr, b => b.toString(16).padStart(2, "0")).join("") + "_" + Date.now();

            AppState.activeSession.currentToken = instantNewToken;
            renderQRCode(sessionId, instantNewToken);

            if (navigator.onLine) {
                updateDoc(doc(db, "attendance_sessions", sessionId), {
                    "currentToken.prevToken": currentToken,
                    "currentToken.token": instantNewToken,
                    "currentToken.generatedAt": Timestamp.now()
                }).catch(() => {});
            }
        }
    }, 1000);
}
	

function bindRealtimeAttendance(sessionId, totalStudents) {
    const streamContainer = document.getElementById("qr-live-stream-list");
    if (streamContainer) {
        streamContainer.style.maxHeight = "calc(100vh - 240px)";
        streamContainer.style.overflowY = "auto";
        streamContainer.style.overflowX = "hidden";
        streamContainer.innerHTML = "";
    }

    if (AppState.liveAttendanceUnsubscribe) {
        AppState.liveAttendanceUnsubscribe();
    }

    // ذاكرة محلية ذكية لتتبع الطلاب المعروضين لمنع تدمير وإعادة بناء الـ DOM
    const renderedStudentIds = new Set();
    window._qrRenderedStudentIds = renderedStudentIds;
    let isInitialRender = true;

    // رسم فوري (0ms) للطلاب المسجلين مسبقاً في نفس المحاضرة من الذاكرة المحلية قبل انتظار السيرفر
    const preLocalRecs = (AppState.records || []).filter(r => r.sessionId === sessionId && r.status !== "Absent");
    if (preLocalRecs.length > 0 && streamContainer) {
        AppState.currentActiveRecords = [...preLocalRecs];
        const isEnInit = getLang() === "en";
        const preCount = preLocalRecs.length;
        const preRate = totalStudents > 0 ? ((preCount / totalStudents) * 100).toFixed(1) : 0;
        const pEl = document.getElementById("qr-present-count");
        const tEl = document.getElementById("qr-total-count");
        const rEl = document.getElementById("qr-attendance-rate");
        if (pEl) pEl.innerText = preCount;
        if (tEl) tEl.innerText = totalStudents;
        if (rEl) rEl.innerText = `${preRate}%`;
        streamContainer.innerHTML = "";
        preLocalRecs.forEach((rec, idx) => {
            const sIdStr = String(rec.studentId || "");
            if (!sIdStr || renderedStudentIds.has(sIdStr)) return;
            renderedStudentIds.add(sIdStr);
            const safeName = escapeHtml(rec.studentName || rec.name || "Student");
            const safeId = escapeHtml(sIdStr);
            const pill = document.createElement("div");
            pill.className = "live-student-pill";
            pill.dataset.sid = safeId;
            pill.title = `${safeName} (${safeId})`;
            pill.innerHTML = `
                <span class="live-std-num">${preCount - idx}</span>
                <i class="fa-solid fa-user live-std-icon"></i>
                <div class="live-std-info" style="min-width: 0; flex: 1;">
                    <span class="live-std-name" dir="auto" style="display: block; width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; unicode-bidi: plaintext; text-align: start; font-weight: 700;">${safeName}</span>
                    <span class="live-std-id" style="display: block; font-family: monospace; font-size: 11px; opacity: 0.8;">${safeId}</span>
                </div>
                <button type="button" class="btn-cancel-live-attendance" data-sid="${safeId}" data-sname="${safeName}" title="${isEnInit ? "Cancel Attendance" : "إلغاء التحضير"}">
                    <i class="fa-solid fa-xmark"></i>
                </button>`;
            streamContainer.appendChild(pill);
        });
        isInitialRender = false;
    }

    AppState.liveAttendanceUnsubscribe = subscribeToLiveAttendance(sessionId, (records) => {
        records = records || [];
        AppState.currentActiveRecords = records;

        // فرز: الأحدث أولاً
        records.sort((a, b) => {
            const timeA = (a.recordedAt && a.recordedAt.seconds) || 0;
            const timeB = (b.recordedAt && b.recordedAt.seconds) || 0;
            if (timeB !== timeA) return timeB - timeA;
            return String(a.studentId || "").localeCompare(String(b.studentId || ""));
        });

        const count = records.length;
        const isEn = getLang() === "en";
        const rate = totalStudents > 0 ? ((count / totalStudents) * 100).toFixed(1) : 0;

        // 1. تحديث العدادات الفورية في 0 ثانية
        const presEl = document.getElementById("qr-present-count");
        const totEl = document.getElementById("qr-total-count");
        const rateEl = document.getElementById("qr-attendance-rate");
        const unitEl = document.getElementById("qr-student-unit-text");

        if (presEl) presEl.innerText = count;
        if (totEl) totEl.innerText = totalStudents;
        if (rateEl) rateEl.innerText = `${rate}%`;
        if (unitEl) unitEl.innerText = isEn ? "Students" : "طالب";

        if (!streamContainer) return;

        // إذا لم يكن هناك أي طالب
        if (count === 0) {
            renderedStudentIds.clear();
            streamContainer.innerHTML = `
                <div class="empty-state-live" style="grid-column: 1 / -1; grid-row: 1 / -1; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%;">
                    <i class="fa-solid fa-qrcode" style="font-size: 2.5rem; opacity: 0.3; margin-bottom: 0.5rem;"></i>
                    <p style="color: #94A3B8;">${isEn ? 'Waiting for students to scan the QR code...' : 'في انتظار قيام الطلاب بمسح رمز الـ QR...'}</p>
                </div>
            `;
            isInitialRender = false;
            return;
        }

        // إزالة شاشة الانتظار بمجرد وصول أول طالب
        const emptyState = streamContainer.querySelector(".empty-state-live");
        if (emptyState) emptyState.remove();

        const currentIdsSet = new Set(records.map(r => String(r.studentId)));

        // 2. إذا حُذف طالب: نزيل عنصره هو فقط دون المساس بباقي القائمة
        renderedStudentIds.forEach(sid => {
            if (!currentIdsSet.has(sid)) {
                const el = streamContainer.querySelector(`.live-student-pill[data-sid="${sid}"]`);
                if (el) el.remove();
                renderedStudentIds.delete(sid);
            }
        });

        // 3. أول فتح للشاشة فقط: رسم كل الطلاب دفعة واحدة داخل Fragment
        if (isInitialRender) {
            streamContainer.innerHTML = "";
            const fragment = document.createDocumentFragment();
            records.forEach((rec, idx) => {
                const safeName = escapeHtml(rec.studentName || rec.name || "Student");
                const safeId = escapeHtml(rec.studentId || "");
                renderedStudentIds.add(String(rec.studentId));

                const pill = document.createElement("div");
                pill.className = "live-student-pill";
                pill.dataset.sid = safeId;
                pill.title = `${safeName} (${safeId})`;
                pill.innerHTML = `
                    <span class="live-std-num">${count - idx}</span>
                    <i class="fa-solid fa-user live-std-icon"></i>
                    <div class="live-std-info" style="min-width: 0; flex: 1;">
                        <span class="live-std-name" dir="auto" style="display: block; width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; unicode-bidi: plaintext; text-align: start; font-weight: 700;">${safeName}</span>
                        <span class="live-std-id" style="display: block; font-family: monospace; font-size: 11px; opacity: 0.8;">${safeId}</span>
                    </div>
                    <button type="button" class="btn-cancel-live-attendance" data-sid="${safeId}" data-sname="${safeName}" title="${isEn ? 'Cancel Attendance' : 'إلغاء التحضير'}">
                        <i class="fa-solid fa-xmark"></i>
                    </button>
                `;
                fragment.appendChild(pill);
            });
            streamContainer.appendChild(fragment);
            isInitialRender = false;
        } else {
            // 4. البث الحي الحقيقي (Incremental): إضافة الطالب الجديد فقط في أول القائمة دون لمس باقي الطلاب
            records.forEach(rec => {
                const sIdStr = String(rec.studentId);
                const existsInDom = Boolean(streamContainer.querySelector(`.live-student-pill[data-sid="${CSS.escape(sIdStr)}"]`));
                if (!renderedStudentIds.has(sIdStr) && !existsInDom) {
                    renderedStudentIds.add(sIdStr);
                    const safeName = escapeHtml(rec.studentName || rec.name || "Student");
                    const safeId = escapeHtml(rec.studentId || "");

                    const pill = document.createElement("div");
                    pill.className = "live-student-pill";
                    pill.dataset.sid = safeId;
                    pill.title = `${safeName} (${safeId})`;
                    pill.innerHTML = `
                        <span class="live-std-num">${renderedStudentIds.size}</span>
                        <i class="fa-solid fa-user live-std-icon"></i>
                        <div class="live-std-info" style="min-width: 0; flex: 1;">
                            <span class="live-std-name" dir="auto" style="display: block; width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; unicode-bidi: plaintext; text-align: start; font-weight: 700;">${safeName}</span>
                            <span class="live-std-id" style="display: block; font-family: monospace; font-size: 11px; opacity: 0.8;">${safeId}</span>
                        </div>
                        <button type="button" class="btn-cancel-live-attendance" data-sid="${safeId}" data-sname="${safeName}" title="${isEn ? 'Cancel Attendance' : 'إلغاء التحضير'}">
                            <i class="fa-solid fa-xmark"></i>
                        </button>
                    `;
                    // إدراج مباشر وسلس في رأس القائمة دون مسح الشاشة
                    streamContainer.insertBefore(pill, streamContainer.firstChild);
                }
            });
        }
    });

    // معالج حذف وإلغاء حضور الطالب فوراً من شاشة الـ QR
    streamContainer.onclick = async (e) => {
        const btn = e.target.closest(".btn-cancel-live-attendance");
        if (!btn) return;
        const sid = btn.dataset.sid;
        const sname = btn.dataset.sname;
        const isEn = getLang() === "en";

        try {
            btn.style.pointerEvents = "none";
            btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i>`;

            const recordId = `${sessionId}_${sid}`;
            await deleteDoc(doc(db, "attendance_records", recordId));

            AppState.records = AppState.records.filter(r => r.id !== recordId);
            if (AppState.currentActiveRecords) {
                AppState.currentActiveRecords = AppState.currentActiveRecords.filter(r => String(r.studentId) !== String(sid));
            }

            const pill = streamContainer.querySelector(`.live-student-pill[data-sid="${sid}"]`);
            if (pill) pill.remove();
            renderedStudentIds.delete(String(sid));

            showToast(isEn ? `Attendance cancelled for (${sname}).` : `تم إلغاء حضور الطالب (${sname}) ومسحه من الجلسة.`, "info");
        } catch (err) {
            showToast((isEn ? "Failed to cancel: " : "تعذر إلغاء الحضور: ") + err.message, "danger");
            btn.style.pointerEvents = "";
            btn.innerHTML = `<i class="fa-solid fa-trash-can"></i>`;
        }
    };
}
	
	
async function closeActiveSession(isAutoClose = false) {
	document.getElementById("modal-qr-fullscale")?.classList.add("d-none"); // 👈 حطه هنا
    if (!AppState.activeSession) return;

    if (isAutoClose !== true) {
        const isEn = getLang() === "en";
        const confirmed = await showCustomConfirm({
            title: isEn ? "End Attendance Session" : "إنهاء جلسة الحضور",
            message: isEn 
                ? "Are you sure you want to end this attendance session? Students will no longer be able to check in." 
                : "هل أنت متأكد من إنهاء جلسة الحضور لهذه المحاضرة؟ لن يتمكن الطلاب من تسجيل الحضور مجدداً.",
            confirmText: isEn ? "End Session" : "إنهاء الجلسة",
            cancelText: isEn ? "Continue Session" : "متابعة الحضور",
            isDanger: true
        });
        if (!confirmed) return;
    }

    // 1. إيقاف كل المؤقتات والمستمع اللحظي فوراً لمنع أي تحديثات لاحقة
    clearInterval(autoCloseIntervalId);
    clearInterval(AppState.qrIntervalId);
    clearInterval(AppState.qrCountdownId);
    if (AppState.liveAttendanceUnsubscribe) {
        try { AppState.liveAttendanceUnsubscribe(); } catch (e) {}
        AppState.liveAttendanceUnsubscribe = null;
    }
if (typeof radarUnsubscribe !== "undefined" && radarUnsubscribe) {
        try { radarUnsubscribe(); } catch (e) {}
        radarUnsubscribe = null;
    }
    document.getElementById("radar-alert-banner")?.classList.add("d-none");

const closedSessionId = AppState.activeSession.sessionId;
    const course = AppState.activeSession.course;
    const courseId = course.id;

    const activeRecs = AppState.currentActiveRecords || [];
    const knownCounts = {
        present: activeRecs.filter(r => r.status === "Present").length,
        late: activeRecs.filter(r => r.status === "Late").length
    };

    // 2. إخفاء شاشة الـ QR والخروج فوراً للداشبورد في 0 ثانية!
    document.getElementById("qr-session-modal").classList.add("d-none");
    AppState.activeSession = null;

    // 3. تحديث حالة الجلسة محلياً وحفظها في الكاش المضغوط
    const localSess = AppState.sessions.find(s => s.id === closedSessionId);
    if (localSess) localSess.status = "closed";
    scheduleOfflineCacheSave();

    // 4. إغلاق الجلسة في السحابة بدون إعادة قراءة السجلات
    try {
        await closeLectureSession(closedSessionId, knownCounts);
    } catch (err) {
        console.warn("Server session close notice:", err);
    }

    try {
        // دمج سجلات الجلسة اللحظية (متحملة بالفعل) بدل إعادة قراءة كل سجلات المقرر
        const _recIds = new Set(activeRecs.map(r => r.id));
        AppState.records = [...AppState.records.filter(r => !_recIds.has(r.id)), ...activeRecs];
        const _cc = AppState.courseDataCache && AppState.courseDataCache[courseId];
        if (_cc) _cc.records = [..._cc.records.filter(r => !_recIds.has(r.id)), ...activeRecs];
        scheduleOfflineCacheSave();
    } catch (err) {}

    populateDashboardUI();
    if (AppState.sheetCourse && AppState.sheetCourse.id === courseId) {
        renderCourseSheet();
    }
}
	
	// ==========================================
	// 5. إدارة الحضور والتعديل اليدوي (Manual Override)
	// ==========================================
function getSettings() {
	    const mine = (AppState.currentDoctor && AppState.currentDoctor.settings) || {};
	    const d = {
	        qrIntervalSec: mine.qrIntervalSec || 20,
	        lateMinutes: mine.lateMinutes || CONFIG.attendance.lateThresholdMinutes || 15,
	        warn1At: Number(mine.warn1At || mine.warnAt || 4), // إنذار أول عند 4 غيابات
	        warn2At: Number(mine.warn2At || 6),               // إنذار ثانٍ عند 6 غيابات
	        banAt: Number(mine.banAt || 8)                    // سحب/حرمان عند 8 غيابات
	    };
	    return { ...d, ...mine };
	}
	
// محرك الموقف الأكاديمي الموحّد (مرتبط بإعدادات الدكتور وتاريخ وسجل اعتماد كل إنذار)
    function getStudentStandingDetailed(studentId, absentCount, courseId) {
        const cfg = getSettings();
        const w1Limit = Number(cfg.warn1At || 4);
        const w2Step = Number(cfg.warn2Step || 2);
        const banStep = Number(cfg.banStep || 2);

        const targetCourseId = courseId || (AppState.sheetCourse && AppState.sheetCourse.id) || "";
        const warnings = (AppState.courseWarningsCache && AppState.courseWarningsCache[targetCourseId])
            ? AppState.courseWarningsCache[targetCourseId].filter(w => String(w.studentId) === String(studentId))
            : [];

        const warn1 = warnings.find(w => w.warningType === "FIRST_WARNING");
        const warn2 = warnings.find(w => w.warningType === "SECOND_WARNING");
        const warnFinal = warnings.find(w => w.warningType === "FINAL_WARNING");

        if (warnFinal) return "BANNED";

        if (!warn1) {
            if (absentCount >= w1Limit) return "WARN1_REQ";
            return "OK";
        }

        const baseline1 = Number(warn1.absenceBaseline || w1Limit);
        const postWarn1 = Math.max(0, absentCount - baseline1);

        if (!warn2) {
            if (postWarn1 >= w2Step) return "WARN2_REQ";
            return "WARN1_SERVED";
        }

        const baseline2 = Number(warn2.absenceBaseline || (baseline1 + w2Step));
        const postWarn2 = Math.max(0, absentCount - baseline2);

        if (postWarn2 >= banStep) return "BAN_REQ";
        return "WARN2_SERVED";
    }

    function standingOf(absentCount, studentId = null, courseId = null) {
        const cfg = getSettings();
        const w1Limit = Number(cfg.warn1At || 4);
        const w2Limit = Number(cfg.warn2At || (w1Limit + (cfg.warn2Step || 2)));
        const banLimit = Number(cfg.banAt || (w2Limit + (cfg.banStep || 2)));

        const resolvedCourseId = (courseId && typeof courseId === "string") ? courseId : (AppState.sheetCourse && AppState.sheetCourse.id);
        if (!studentId || typeof studentId === "number" || !resolvedCourseId) {
            return absentCount >= banLimit ? "BANNED" : (absentCount >= w2Limit ? "WARN2" : (absentCount >= w1Limit ? "WARN1" : "OK"));
        }
        const st = getStudentStandingDetailed(studentId, absentCount, resolvedCourseId);
        if (st === "BAN_REQ" || st === "BANNED") return "BANNED";
        if (st === "WARN2_REQ" || st === "WARN2_SERVED") return "WARN2";
        if (st === "WARN1_REQ" || st === "WARN1_SERVED") return "WARN1";
        return "OK";
    }

    function standingBadge(absentCount, studentId = null, courseId = null) {
        const isEnMode = getLang() === "en";
        const st = standingOf(absentCount, studentId, courseId);
        if (st === "BANNED") {
            return `<span class="badge badge-absent" style="background:#FEE2E2; color:#DC2626; font-weight:800;">${isEnMode ? "Debarred" : "سحب من المادة"}</span>`;
        }
        if (st === "WARN2") {
            return `<span class="badge badge-late" style="background:#FFEDD5; color:#C2410C; font-weight:800;">${isEnMode ? "Warning 2" : "إنذار ثانٍ"}</span>`;
        }
        if (st === "WARN1") {
            return `<span class="badge badge-late" style="background:#FEF3C7; color:#B45309; font-weight:800;">${isEnMode ? "Warning 1" : "إنذار أول"}</span>`;
        }
        return `<span class="badge badge-present" style="background:#DCFCE7; color:#15803D; font-weight:700;">${isEnMode ? "Regular" : "منتظم"}</span>`;
    }
// دوال إدارة درجات البونص والخصومات وربطها سحابياً بشيت الدرجات
	function getStudentBonus(courseId, studentId) {
	    try {
	        if (!courseId) return 0;
	        const gradeData = (typeof getCourseGradesData === "function") ? getCourseGradesData(courseId) : null;
	        const cloudBonus = gradeData?.scores?.[studentId]?._bonus;
	        if (cloudBonus !== undefined && cloudBonus !== null && cloudBonus !== "") {
	            return parseFloat(cloudBonus) || 0;
	        }
	        const key = `muc_bonuses_${courseId}`;
	        const data = JSON.parse(localStorage.getItem(key)) || {};
	        return parseFloat(data[studentId]) || 0;
	    } catch (e) {
	        return 0;
	    }
	}
	
async function setStudentBonus(courseId, studentId, amount, isDirectSet = false) {
	    try {
	        if (!courseId) return;
	        const numAmount = parseFloat(amount) || 0;
	        const key = `muc_bonuses_${courseId}`;
	        const localData = JSON.parse(localStorage.getItem(key)) || {};
	        const currentVal = getStudentBonus(courseId, studentId);
	        const finalVal = isDirectSet ? numAmount : (currentVal + numAmount);

	        if (finalVal === 0) {
	            delete localData[studentId];
	        } else {
	            localData[studentId] = finalVal;
	        }
	        localStorage.setItem(key, JSON.stringify(localData));

	        const gradeData = getCourseGradesData(courseId);
	        if (!gradeData.scores[studentId]) gradeData.scores[studentId] = {};
	        if (finalVal === 0) {
	            delete gradeData.scores[studentId]._bonus;
	        } else {
	            gradeData.scores[studentId]._bonus = finalVal;
	        }
	        localStorage.setItem(`muc_grades_${courseId}`, JSON.stringify(gradeData));

	        if (navigator.onLine) {
	            await updateDoc(doc(db, "course_grades", courseId), {
	                [`scores.${studentId}._bonus`]: finalVal === 0 ? deleteField() : (isDirectSet ? finalVal : increment(numAmount))
	            });
	        }
	    } catch (e) {
	        console.error("Bonus sync error:", e);
	    }
	}
	

	function isPendingOfflineSession(s) {
    const GRACE_MS = 72 * 60 * 60 * 1000; // مهلة الرفع، غيّر الرقم لو عايز
    const isQr = s.qrOffline === true || /_L\d+_\d{4}-\d{2}-\d{2}$/.test(String(s.id || ""));
    if (!isQr || s.finalized) return false;
    const startMs = ((s.startTime && s.startTime.seconds) || 0) * 1000;
    return startMs > 0 && (Date.now() - startMs) < GRACE_MS;
}
// دالة ذكية لحساب تاريخ الأسبوعين 1 و 2 ديناميكياً حسب اليوم الأسبوعي الفعلي للجلسة
function getDynamicSessionDate(scheduleText, weekNum) {
    const s = String(scheduleText || "").toLowerCase();
    let dayOffset = 2; // الافتراضي: إثنين

    if (s.includes("سبت") || s.includes("sat")) dayOffset = 0;
    else if (s.includes("أحد") || s.includes("احد") || s.includes("sun")) dayOffset = 1;
    else if (s.includes("إثنين") || s.includes("اثنين") || s.includes("mon")) dayOffset = 2;
    else if (s.includes("ثلاثاء") || s.includes("tue")) dayOffset = 3;
    else if (s.includes("أربعاء") || s.includes("اربعاء") || s.includes("wed")) dayOffset = 4;
    else if (s.includes("خميس") || s.includes("thu")) dayOffset = 5;

    // بداية التقويم الجامعي:
    // السبت الأول (الأسبوع 1): 26 سبتمبر 2026
    // السبت الثاني (الأسبوع 2): 3 أكتوبر 2026
    const baseSat = (weekNum === 1) ? new Date(2026, 8, 26) : new Date(2026, 9, 3);
    const targetDate = new Date(baseSat.getTime() + (dayOffset * 86400000));
    return targetDate.toLocaleDateString("en-CA"); // بصيغة YYYY-MM-DD
}
function buildCourseMatrix(course) {
    const me = AppState.currentDoctor || {};
    const isTA = me.role === "ta";
    const isEn = getLang() === "en";

    const mySlots = getStaffSlotsForCourse(course, me.uid);
    const myUniqueGroups = [...new Set(mySlots.map(s => s.groupName.trim()))];
    // تحديد المجموعة المفتوحة حالياً قبل فلترة الجلسات لمنع تداخل مجموعات المعيد (حل AUD-006)
    const activeGroup = isTA ? (window._selectedSheetGroup || myUniqueGroups[0] || "") : "";

    const validCourseIds = course.subCourseIds || [course.id];
    const deletedSessionIds = new Set(JSON.parse(localStorage.getItem("muc_deleted_sessions") || "[]"));
    const sessionMap = new Map();

const addOrMergeSession = (s, sessType) => {
        const lecNum = Number(s.lectureNumber || 1);
        const mergeKey = isTA 
            ? `${sessType}_${lecNum}_${normalizeGroup(s.group || activeGroup).toLowerCase()}`
            : `${sessType}_${lecNum}`;

        const sIsPendingOff = isPendingOfflineSession(s);

        if (!sessionMap.has(mergeKey)) {
            sessionMap.set(mergeKey, {
                ...s,
                lectureNumber: lecNum,
                mergedIds: [s.id],
                mergedGroups: s.group ? [normalizeGroup(s.group)] : [],
                qrOffline: Boolean(s.qrOffline),
                finalized: sIsPendingOff ? false : Boolean(s.finalized)
            });
        } else {
            const existing = sessionMap.get(mergeKey);
            if (!existing.mergedIds.includes(s.id)) {
                existing.mergedIds.push(s.id);
            }
            if (s.group) {
                const ng = normalizeGroup(s.group);
                if (!existing.mergedGroups.includes(ng)) existing.mergedGroups.push(ng);
            }
            if (s.startedAtDate && (!existing.startedAtDate || String(existing.id).includes("_W"))) {
                existing.startedAtDate = s.startedAtDate;
            }
            // لو إحدى الفترتين كانت أوفلاين ولم تُعتمد بعد، يظل العمود يقبل مزامنة الأوفلاين (⏳)
            if (sIsPendingOff) {
                existing.qrOffline = true;
                existing.finalized = false;
            }
        }
    };

    AppState.sessions
        .filter(s => validCourseIds.includes(s.courseId) && (!AppState.activeSession || s.id !== AppState.activeSession.sessionId) && !deletedSessionIds.has(s.id) && !deletedSessionIds.has(s.sessionId))
        .forEach(s => {
            const sessType = s.sessionType || (s.hostRole === "ta" ? "section" : "lecture");
            if (isTA) {
                if (s.doctorId !== me.uid) return;
                if (activeGroup && s.group && normalizeGroup(s.group).toLowerCase() !== normalizeGroup(activeGroup).toLowerCase()) {
                    return;
                }
                addOrMergeSession(s, sessType);
            } else {
                if (sheetSessionType === "lectures_only") {
                    if (sessType === "lecture" && s.hostRole !== "ta") addOrMergeSession(s, sessType);
                } else if (sheetSessionType === "sections_labs") {
                    if (sessType === "section" || sessType === "lab" || s.hostRole === "ta") addOrMergeSession(s, sessType);
                } else {
                    addOrMergeSession(s, sessType);
                }
            }
        });

    const typeRank = (s) => {
        const t = s.sessionType || (s.hostRole === "ta" ? "section" : "lecture");
        return t === "lecture" ? 0 : (t === "section" ? 1 : 2);
    };

    let sessions = [...sessionMap.values()];

    // 2. إدراج الأسبوعين 1 و 2 بتواريخ ديناميكية مع فحص مفاتيح المجموعات بدقة
    const isPractical = course.nature !== "theory";
    const existingKeys = new Set();
    sessions.forEach(s => {
        const sType = s.sessionType || (s.hostRole === "ta" ? "section" : "lecture");
        existingKeys.add(`${sType}_${s.lectureNumber}`);
        if (s.group) {
            existingKeys.add(`${sType}_${s.lectureNumber}_${normalizeGroup(s.group).toLowerCase()}`);
        }
    });
    const pastSessions = [];

    const targetSlot = isTA && activeGroup
        ? (mySlots.find(s => s.groupName.trim().toLowerCase() === activeGroup.toLowerCase()) || mySlots[0])
        : mySlots.find(sl => sl.type === "section");

    const lecSchedule = course.schedule || course.weeklyDay || "";
    const secSchedule = targetSlot ? (targetSlot.schedule || targetSlot.time || "") : (course.schedule || "");
    const labSchedule = course.schedule || "";

    [1, 2].forEach(num => {
        if (isTA) {
            const grpKey = normalizeGroup(activeGroup).toLowerCase();
            const secVirtualId = `${course.id}_${activeGroup}_sec_W${num}`;
            if (!existingKeys.has(`section_${num}_${grpKey}`) && !existingKeys.has(`section_${num}`) && !deletedSessionIds.has(secVirtualId)) {
                pastSessions.push({
                    id: secVirtualId,
                    courseId: course.id,
                    lectureNumber: num,
                    sessionType: "section",
                    hostRole: "ta",
                    group: activeGroup,
                    startedAtDate: getDynamicSessionDate(secSchedule, num),
                    status: "closed",
                    isExcusedSession: false
                });
            }
            if (isPractical && !existingKeys.has(`lab_${num}_${grpKey}`) && !existingKeys.has(`lab_${num}`)) {
                const labVirtualId = `${course.id}_lab_W${num}`;
                if (!deletedSessionIds.has(labVirtualId)) {
                    pastSessions.push({
                        id: labVirtualId,
                        courseId: course.id,
                        lectureNumber: num,
                        sessionType: "lab",
                        hostRole: "ta",
                        group: activeGroup,
                        startedAtDate: getDynamicSessionDate(labSchedule, num),
                        status: "closed",
                        isExcusedSession: false
                    });
                }
            }
        } else {
            if (sheetSessionType !== "sections_labs") {
                const lecVirtualId = `${course.id}_lec_W${num}`;
                if (!existingKeys.has(`lecture_${num}`) && !deletedSessionIds.has(lecVirtualId)) {
                    pastSessions.push({
                        id: lecVirtualId,
                        courseId: course.id,
                        lectureNumber: num,
                        sessionType: "lecture",
                        hostRole: "doctor",
                        startedAtDate: getDynamicSessionDate(lecSchedule, num),
                        status: "closed",
                        isExcusedSession: false
                    });
                }
            }

            if (sheetSessionType !== "lectures_only") {
                const secVirtualId = `${course.id}_sec_W${num}`;
                if (!existingKeys.has(`section_${num}`) && !deletedSessionIds.has(secVirtualId)) {
                    pastSessions.push({
                        id: secVirtualId,
                        courseId: course.id,
                        lectureNumber: num,
                        sessionType: "section",
                        hostRole: "ta",
                        startedAtDate: getDynamicSessionDate(secSchedule, num),
                        status: "closed",
                        isExcusedSession: false
                    });
                }
            }
        }
    });

    if (pastSessions.length > 0) {
        sessions = [...pastSessions, ...sessions];
    }

    sessions.forEach(s => {
        if (s.lectureNumber === 1 || s.lectureNumber === 2) {
            const sched = (s.sessionType === "lab") ? labSchedule : ((s.sessionType === "section") ? secSchedule : lecSchedule);
            s.startedAtDate = getDynamicSessionDate(sched, s.lectureNumber);
            s.isExcusedSession = false;
        }
    });

    sessions.sort((a, b) => {
        const tA = (a.startTime && a.startTime.seconds) || 0;
        const tB = (b.startTime && b.startTime.seconds) || 0;
        return (typeRank(a) - typeRank(b)) || ((a.lectureNumber || 0) - (b.lectureNumber || 0)) || (tA - tB);
    });

    // 3. فرز وتصنيف طلاب المقرر
    const isPraxis = String(course.id || "").toLowerCase().includes("praxis") || 
                     String(course.courseCode || "").toLowerCase().includes("praxis") || 
                     String(course.courseName || "").toLowerCase().includes("praxis");

    const targetLec = typeof getTargetLectureNum === "function" ? getTargetLectureNum(course) : 0;

    let students = AppState.students.filter(student => {
        const isPraxisStudent = (student.enrolledCourses || []).some(id => String(id).toLowerCase().includes("praxis") || String(id).toLowerCase().includes("cse212")) ||
            (student.sections && Object.keys(student.sections).some(k => String(k).toLowerCase().includes("praxis") || String(k).toLowerCase().includes("cse212")));
        const isInCourse = isStudentInCourse(student, course) || (isPraxis && isPraxisStudent);
        if (!isInCourse) return false;

if (isTA) {
            if (isFullCohortGroup(activeGroup)) return true;
            const sec = getStudentCourseSection(student, course);
            const stdGrp = (typeof sec === "object" ? (sec?.group || sec?.groupName || "") : String(sec)).trim().toLowerCase();
            return activeGroup ? (stdGrp === activeGroup.toLowerCase()) : true;
        }

        if (isPraxis && targetLec > 0) {
            const sId = String(student.studentId).trim();
            const sLec = (typeof PRAXIS_LEC_MAP !== "undefined" && PRAXIS_LEC_MAP.has(sId))
                ? PRAXIS_LEC_MAP.get(sId)
                : undefined;
            if (sLec !== undefined) {
                return sLec === targetLec;
            }
            return true;
        }

        return true;
    });
    students.sort((a, b) => String(a.studentId).localeCompare(String(b.studentId)));

const recMap = new Map();
    AppState.records.forEach(r => {
        if (r && r.sessionId && r.studentId) {
            recMap.set(`${String(r.sessionId).trim()}_${String(r.studentId).trim()}`, r);
        }
    });

const isSessionApplicableToStudent = (session, student, studentGroup) => {
        const sessType = session.sessionType || (session.hostRole === "ta" ? "section" : "lecture");
        if ((sessType === "section" || sessType === "lab") && session.group && !isFullCohortGroup(session.group)) {
            const sGrp = normalizeGroup(session.group).toLowerCase();
            const stdGrp = normalizeGroup(studentGroup).toLowerCase();
            if (sGrp && stdGrp && sGrp !== stdGrp) return false;
        }
        return true;
    };

    // 4. بناء خلايا الحضور وغياب الطلاب (دمج حضور المحاضرة الأولى والثانية في عمود واحد)
    const rows = students.map(student => {
        const t = { Present: 0, Late: 0, Absent: 0, Excused: 0, NA: 0, Pending: 0 };
        const sec = getStudentCourseSection(student, course);
        const studentGroup = typeof sec === "string" ? sec : (sec ? (sec.group || sec.groupName || "") : "");
        const cleanStdId = String(student.studentId).trim();

        const cells = sessions.map(session => {
            if (session.isExcusedSession) {
                t.Excused = (t.Excused || 0) + 1;
                return { session, record: null, status: "Excused" };
            }

            let record = null;
            const candidateIds = session.mergedIds || [session.id];
            for (const candId of candidateIds) {
                const found = recMap.get(`${String(candId).trim()}_${cleanStdId}`);
                if (found) {
                    record = found;
                    break;
                }
            }
            let status = "Absent";

            if (record) {
                status = record.status;
            } else if (!isSessionApplicableToStudent(session, student, studentGroup)) {
                // إذا كانت الجلسة لمجموعة أخرى غير مجموعة الطالب، لا تُحتسب غياباً عليه!
                status = "NA";
            } else if (isPendingOfflineSession(session)) {
                status = "Pending";
            }

            t[status] = (t[status] || 0) + 1;
            return { session, record, status };
        });

        const totalDueSessions = Math.max(0, sessions.length - t.Excused - t.NA - t.Pending);
        const attended = t.Present + t.Late;
        const rate = totalDueSessions > 0 ? Math.round((attended / totalDueSessions) * 100) : 100;

        return {
            student,
            cells,
            present: t.Present,
            late: t.Late,
            absent: t.Absent,
            excused: t.Excused,
            na: t.NA,
            pending: t.Pending,
            totalDue: totalDueSessions,
            rate: rate
        };
    });

    return { sessions, rows };
}

function populateDashboardUI() {
	    const container = document.getElementById("dashboard-lectures-container");
	    if (!container) return;
	    container.innerHTML = "";
	
	    const isEn = getLang() === "en";
	    const me = AppState.currentDoctor || {};
	    const isTA = me.role === "ta";
	
	    const dayFilter = document.getElementById("select-dashboard-day")?.value || "TODAY";
	const daySelectEl = document.getElementById("select-dashboard-day");
	    if (daySelectEl) {
	        const dayLabels = isEn
	            ? { ALL: "All Days", TODAY: "Today's Lectures", "السبت": "Saturday", "الأحد": "Sunday", "الإثنين": "Monday", "الثلاثاء": "Tuesday", "الأربعاء": "Wednesday", "الخميس": "Thursday" }
	            : { ALL: "جميع الأيام", TODAY: "محاضرات اليوم", "السبت": "السبت", "الأحد": "الأحد", "الإثنين": "الإثنين", "الثلاثاء": "الثلاثاء", "الأربعاء": "الأربعاء", "الخميس": "الخميس" };
	        Array.from(daySelectEl.options).forEach(opt => {
	            if (dayLabels[opt.value]) opt.text = dayLabels[opt.value];
	        });
	    }
	    const daysMapAr = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
	    const todayIndex = new Date().getDay();
	    const todayNameAr = daysMapAr[todayIndex];
	
// دالة فحص ذكية تطابق اليوم بالعربي والإنجليزي في المحاضرات والسكاشن وفترات الـ Slots
        const checkDayMatch = (text, dayTarget) => {
            if (!text || !dayTarget) return false;
            const str = String(text).toLowerCase();
            const target = String(dayTarget).toLowerCase();
            const map = {
                "السبت": ["sat", "saturday", "السبت"],
                "الأحد": ["sun", "sunday", "الأحد", "الاحد"],
                "الإثنين": ["mon", "monday", "الإثنين", "الاثنين"],
                "الثلاثاء": ["tue", "tuesday", "الثلاثاء"],
                "الأربعاء": ["wed", "wednesday", "الأربعاء", "الاربعاء"],
                "الخميس": ["thu", "thursday", "الخميس"],
                "الجمعة": ["fri", "friday", "الجمعة"]
            };
            let keys = [target];
            for (const [k, arr] of Object.entries(map)) {
                if (arr.some(a => target.includes(a))) { keys = arr; break; }
            }
            return keys.some(k => str.includes(k));
        };

        const targetDayQuery = dayFilter === "TODAY" ? todayNameAr : dayFilter;

      // دالة فحص ذكية وشاملة تطابق اليوم الفعلي للفترة بالعربي والإنجليزي
        const isDayMatching = (scheduleText, filterVal) => {
            if (!filterVal || filterVal === "ALL") return true;
            if (!scheduleText) return false;
            const s = String(scheduleText).toLowerCase();

            let targetKeywords = [];
            if (filterVal === "TODAY") {
                const todayIdx = new Date().getDay(); // 0: أحد .. 1: إثنين .. 4: خميس
                const dayMap = {
                    0: ["sun", "sunday", "أحد", "احد"],
                    1: ["mon", "monday", "إثنين", "اثنين"],
                    2: ["tue", "tuesday", "ثلاثاء"],
                    3: ["wed", "wednesday", "أربعاء", "اربعاء"],
                    4: ["thu", "thursday", "خميس"],
                    5: ["fri", "friday", "جمعة"],
                    6: ["sat", "saturday", "سبت"]
                };
                targetKeywords = dayMap[todayIdx] || [];
            } else {
                const f = String(filterVal).toLowerCase();
                if (f.includes("إثنين") || f.includes("اثنين") || f.includes("mon")) targetKeywords = ["mon", "monday", "إثنين", "اثنين"];
                else if (f.includes("ثلاثاء") || f.includes("tue")) targetKeywords = ["tue", "tuesday", "ثلاثاء"];
                else if (f.includes("أربعاء") || f.includes("اربعاء") || f.includes("wed")) targetKeywords = ["wed", "wednesday", "أربعاء", "اربعاء"];
                else if (f.includes("خميس") || f.includes("thu")) targetKeywords = ["thu", "thursday", "خميس"];
                else if (f.includes("جمعة") || f.includes("fri")) targetKeywords = ["fri", "friday", "جمعة"];
                else if (f.includes("سبت") || f.includes("sat")) targetKeywords = ["sat", "saturday", "سبت"];
                else if (f.includes("أحد") || f.includes("احد") || f.includes("sun")) targetKeywords = ["sun", "sunday", "أحد", "احد"];
            }

            return targetKeywords.some(kw => s.includes(kw));
        };

        // تصفية الكروت حسب اليوم المحدد بدقة تامة
        const cardsToRender = [];

        AppState.courses.forEach(course => {
            if (isTA) {
                // سكاشن ومعامل المعيد
                const mySlots = getStaffSlotsForCourse(course, me.uid);
                mySlots.forEach(s => {
                    const sched = s.schedule || course.schedule || "";
                    if (isDayMatching(sched, dayFilter)) {
                        cardsToRender.push({ course, kind: "taSlot", slot: s });
                    }
                });
            } else if (course.lectureSlots && course.lectureSlots.length > 0) {
                // فترات المحاضرات المتعددة للدكتور (مثل Praxis L1 و L2)
                course.lectureSlots.forEach(lecSlot => {
                    const sched = lecSlot.schedule || course.schedule || "";
                    if (isDayMatching(sched, dayFilter)) {
                        cardsToRender.push({ course, kind: "lecSlot", slot: lecSlot });
                    }
                });
            } else {
                // محاضرة مفردة عادية
                const sched = course.schedule || course.weeklyDay || "";
                if (isDayMatching(sched, dayFilter)) {
                    cardsToRender.push({ course, kind: "single" });
                }
            }
        });

        // 2. تحديث الكروت الإحصائية الـ 5
        if (cardsToRender.length === 0) {
            document.getElementById("dash-stat-lectures").innerText = "0";
            document.getElementById("dash-stat-students").innerText = "0";
            document.getElementById("dash-stat-present").innerText = "0";
            document.getElementById("dash-stat-absent").innerText = "0";
            document.getElementById("dash-stat-rate").innerText = "0.0%";

            container.innerHTML = `
                <div class="text-subtle" style="padding:2.5rem 1rem; text-align:center; grid-column: 1 / -1;">
                    <i class="fa-solid fa-calendar-xmark" style="font-size:2.4rem; margin-bottom:0.75rem; opacity:0.35;"></i>
                    <p style="font-weight:700; font-size:1rem;">${isEn ? 'No scheduled sessions found for the selected day.' : 'لا توجد محاضرات مقررة مسندة إليك في هذا اليوم.'}</p>
                </div>
            `;
            return;
        }

document.getElementById("dash-stat-lectures").innerText = cardsToRender.length;

        const uniqueCourseIds = [...new Set(cardsToRender.map(x => x.course.id))];
        const displayedCoursesOnly = AppState.courses.filter(c => uniqueCourseIds.includes(c.id));

        // تعديل مسمى كروت الإحصائيات للمعيد ليعكس السكاشن بدقة
        const statLabel = document.querySelector(".stat-card:nth-child(1) .stat-label");
        const dashTitle = document.querySelector(".section-card.mt-6 .header-titles h3");
        const dashSub = document.querySelector(".section-card.mt-6 .header-titles p");

        if (isTA) {
            let labelText = isEn ? "Today's Sections" : "سكاشن اليوم";
            if (statLabel) statLabel.innerText = labelText;
            if (dashTitle) dashTitle.innerHTML = `<i class="fa-solid fa-calendar-day"></i> ${labelText}`;
            if (dashSub) dashSub.innerText = isEn ? "Scheduled tutorial sections for teaching assistant" : "السكاشن المقررة للمعيد اليوم بجامعة مايو";
        } else {
            if (statLabel) statLabel.innerText = isEn ? "Today's Lectures" : "محاضرات اليوم";
            if (dashTitle) dashTitle.innerHTML = `<i class="fa-solid fa-calendar-day"></i> ${isEn ? "Today's Schedule" : "جدول محاضرات اليوم"}`;
            if (dashSub) dashSub.innerText = isEn ? "Scheduled sessions for faculty member today" : "المحاضرات المقررة لعضو هيئة التدريس اليوم بجامعة مايو";
        }

// تصفية وحساب طلاب السكاشن المعروضة فقط حسب فلتر اليوم
        let targetStudentsForStats = [];
if (isTA) {
            const displayedGroups = new Set(cardsToRender.filter(x => x.kind === "taSlot").map(x => (x.slot?.groupName || "").trim().toLowerCase()));
            const hasFullCohort = Array.from(displayedGroups).some(g => isFullCohortGroup(g));
            targetStudentsForStats = AppState.students.filter(s => {
                if (!displayedCoursesOnly.some(c => isStudentInCourse(s, c))) return false;
                if (hasFullCohort) return true;
                const sec = getStudentCourseSection(s, displayedCoursesOnly[0]);
                const stdG = (sec?.group || sec?.groupName || s.section || s.group || "").trim().toLowerCase();
                return displayedGroups.has(stdG);
            });
        } else {
            targetStudentsForStats = AppState.students.filter(s =>
                (s.enrolledCourses || []).some(cid => uniqueCourseIds.includes(cid))
            );
        }

        const enrolledInDisplayed = targetStudentsForStats.length;
        document.getElementById("dash-stat-students").innerText = enrolledInDisplayed;

        const st = computeDashboardStatsForCourses(displayedCoursesOnly, targetStudentsForStats);
        document.getElementById("dash-stat-present").innerText = st.present;
        document.getElementById("dash-stat-absent").innerText = st.absent;
        document.getElementById("dash-stat-rate").innerText = st.rate.toFixed(1) + "%";

        // 3. رسم الكروت المطابقة لليوم فقط
        if (!window._renderedTaCards) window._renderedTaCards = new Set();
        window._renderedTaCards.clear();

        cardsToRender.forEach(item => {
            const course = item.course;

            if (item.kind === "lecSlot") {
                const lecSlot = item.slot;
                const nextLec = nextLectureNumber(course, "lecture", lecSlot.name);
                const slotCard = document.createElement("div");
                slotCard.className = "section-card";

                const slotTitle = `${course.courseName} — ${lecSlot.name}`;
                const slotRoom = lecSlot.room || course.room || "مدرج A";
                const slotSchedule = lecSlot.schedule || course.schedule || "";
                const slotCount = lecSlot.totalStudents || 0;

                slotCard.innerHTML = `
                    <div class="card-header-flex">
                        <div>
                            <span class="badge badge-excused">${escapeHtml(course.courseCode)}</span>
                            <span class="tag" style="background:#E0E7FF; color:#1E3A8A; font-weight:800; margin-inline-start:4px;">
                                <i class="fa-solid fa-chalkboard"></i> ${escapeHtml(lecSlot.name)} (${slotCount} طالب)
                            </span>
                            <h4 class="mt-4">${escapeHtml(slotTitle)}</h4>
                            <p class="text-subtle">
                                <i class="fa-solid fa-location-dot"></i> قاعة ${escapeHtml(slotRoom)} | <i class="fa-solid fa-clock"></i> ${escapeHtml(slotSchedule)}
                            </p>
                        </div>
                        <div style="display:flex; gap:6px; flex-wrap:wrap;">
                            <button class="btn btn-primary btn-sm btn-start-direct-qr" 
                                data-course-id="${course.id}" 
                                data-type="lecture" 
                                data-room="${escapeHtml(slotRoom)}"
                                data-group="${escapeHtml(lecSlot.name)}">
                                <i class="fa-solid fa-qrcode"></i> ${isEn ? `Start ${lecSlot.name} (#${nextLec})` : `بدء ${lecSlot.name} (#${nextLec})`}
                            </button>
							<button class="btn btn-sm btn-excuse-direct" 
                                data-course-id="${course.id}" 
                                data-type="lecture" 
                                data-group="${escapeHtml(lecSlot.name)}"
                                style="background:#2563EB; color:#fff; font-weight:700; border:none; border-radius:6px; padding:0.4rem 0.8rem; cursor:pointer;"
                                title="${isEn ? 'Record Official Excuse / Holiday' : 'تسجيل عذر رسمي أو إجازة للمحاضرة القادمة'}">
                                <i class="fa-solid fa-umbrella"></i> ${isEn ? 'Excuse' : 'عذر رسمي'}
                            </button>
                            <button class="btn btn-offline-mode btn-sm btn-start-offline" 
                                data-course-id="${course.id}" 
                                data-type="lecture" 
                                data-room="${escapeHtml(slotRoom)}"
                                data-group="${escapeHtml(lecSlot.name)}"
                                data-lecture-no="${nextLec}" 
                                title="تسجيل الحضور في حال انقطاع النت بالمدرج">
                                <i class="fa-solid fa-wifi-slash"></i> ${isEn ? 'Offline' : 'حضور بدون نت'}
                            </button>
<button class="btn btn-secondary btn-sm btn-course-details" data-course-id="${course.id}" data-group="${escapeHtml(lecSlot.name || '')}">
                                <i class="fa-solid fa-table"></i> ${isEn ? 'Sheet' : 'كشف الحضور'}
                            </button>
                        </div>
                    </div>
                    <div class="receipt-row mt-4">
                        <span>${isEn ? 'Next session:' : 'المحاضرة القادمة:'}</span> 
                        <strong>${escapeHtml(lecSlot.name)} #${nextLec} (قاعة ${escapeHtml(slotRoom)})</strong>
                    </div>
                `;
                container.appendChild(slotCard);

            } else if (item.kind === "taSlot") {
                const s = item.slot;
                const uniqueCardKey = `${cleanCourseNameForTA(course.courseName)}_${s.type}_${s.groupName}`;
                if (window._renderedTaCards.has(uniqueCardKey)) return;
                window._renderedTaCards.add(uniqueCardKey);

                const nextNo = nextLectureNumber(course, s.type, s.groupName);
                const isLab = s.type === "lab";
                const typeLabel = isEn ? (isLab ? "Lab" : "Section") : (isLab ? "معمل" : "سكشن");
                const card = document.createElement("div");
                card.className = "section-card";

                card.innerHTML = `
                    <div class="card-header-flex">
                        <div>
                            <span class="badge badge-excused">${escapeHtml(course.courseCode)}</span>
                            <span class="tag" style="background:${isLab ? '#FEF3C7' : '#E0E7FF'}; color:${isLab ? '#B45309' : '#1E3A8A'}; font-weight:800; margin-inline-start:4px;">
                                <i class="fa-solid ${isLab ? 'fa-flask' : 'fa-chalkboard-user'}"></i> ${typeLabel} — ${escapeHtml(s.groupName)}
                            </span>
                            <h4 class="mt-4">${escapeHtml(cleanCourseNameForTA(course.courseName))}</h4>
                            <p class="text-subtle">
                                <i class="fa-solid fa-location-dot"></i> ${escapeHtml(s.room || "A108")} | <i class="fa-solid fa-clock"></i> ${escapeHtml(s.schedule || "-")}
                            </p>
                        </div>
<div style="display:flex; gap:6px; flex-wrap:wrap;">
                            <button class="btn ${isLab ? 'btn-primary-accent' : 'btn-primary'} btn-sm btn-start-direct-qr" 
                                data-course-id="${course.id}" 
                                data-type="${s.type}" 
                                data-room="${escapeHtml(s.room || 'A108')}" 
                                data-group="${escapeHtml(s.groupName)}"
                                data-slot-id="${s.slotId}">
                                <i class="fa-solid fa-qrcode"></i> ${isEn ? `Start ${typeLabel} (${s.groupName}) #${nextNo}` : `بدء ${typeLabel} (${s.groupName}) #${nextNo}`}
                            </button>
                            <button class="btn btn-secondary btn-sm btn-course-details" data-course-id="${course.id}">
                                <i class="fa-solid fa-table"></i> ${isEn ? 'Sheet' : 'كشف الحضور'}
                            </button>
                        </div>
                    </div>
                `;
                container.appendChild(card);

            } else {
                const nextLec = nextLectureNumber(course, "lecture");
                const card = document.createElement("div");
                card.className = "section-card";
                card.innerHTML = `
                    <div class="card-header-flex">
<div>
                            <span class="badge badge-excused">${escapeHtml(course.courseCode)}</span>
                            <h4 class="mt-4">${escapeHtml(course.courseName)}</h4>
                            <p class="text-subtle"><i class="fa-solid fa-location-dot"></i> ${escapeHtml(course.room || "-")} | <i class="fa-solid fa-clock"></i> ${escapeHtml(course.schedule || "-")}</p>
                        </div>
                        <div style="display:flex; gap:6px; flex-wrap:wrap;">

							<button class="btn btn-primary btn-sm btn-start-direct-qr" data-course-id="${course.id}" data-type="lecture" data-room="${course.room || 'مدرج رئيسي'}">
    <i class="fa-solid fa-qrcode"></i> ${isEn ? `Start Lecture (#${nextLec})` : `بدء المحاضرة (#${nextLec})`}
</button>
<button class="btn btn-sm btn-excuse-direct" 
    data-course-id="${course.id}" 
    data-type="lecture" 
    data-group=""
    style="background:#2563EB; color:#fff; font-weight:700; border:none; border-radius:6px; padding:0.4rem 0.8rem; cursor:pointer;"
    title="${isEn ? 'Record Official Excuse / Holiday' : 'تسجيل عذر رسمي أو إجازة'}">
    <i class="fa-solid fa-umbrella"></i> ${isEn ? 'Excuse' : 'عذر رسمي'}
</button>
<button class="btn btn-offline-mode btn-sm btn-start-offline" data-course-id="${course.id}" data-type="lecture" data-lecture-no="${nextLec}">
    <i class="fa-solid fa-wifi-slash"></i> ${isEn ? 'Offline' : 'حضور بدون نت'}
</button>
                            <button class="btn btn-secondary btn-sm btn-course-details" data-course-id="${course.id}">
                                <i class="fa-solid fa-table"></i> ${isEn ? 'Sheet' : 'كشف الحضور'}
                            </button>
                        </div>
                    </div>
                `;
                container.appendChild(card);
            }
        });
    }
	
function computeDashboardStatsForCourses(targetCourses, allowedStudents = null) {
    if (!targetCourses || targetCourses.length === 0) {
        return { present: 0, absent: 0, rate: 0 };
    }

    const todayStr = new Date().toLocaleDateString("en-CA");
    let totalPresent = 0;
    let totalDue = 0;
    const allowedIds = allowedStudents ? new Set(allowedStudents.map(s => String(s.studentId))) : null;

    targetCourses.forEach(course => {
        const { sessions, rows } = buildCourseMatrix(course);
        if (!sessions || sessions.length === 0) return;

        let targetSessionIdx = -1;
        for (let i = sessions.length - 1; i >= 0; i--) {
            if (sessions[i].startedAtDate === todayStr) {
                targetSessionIdx = i;
                break;
            }
        }
        if (targetSessionIdx === -1) {
            targetSessionIdx = sessions.length - 1;
        }

        rows.forEach(r => {
            // احتساب طلاب السكشن المعروض اليوم فقط
            if (allowedIds && !allowedIds.has(String(r.student.studentId))) return;

            const cell = r.cells[targetSessionIdx];
            if (!cell || cell.status === "NA" || cell.status === "Excused") return;
            totalDue++;
            if (cell.status === "Present" || cell.status === "Late") {
                totalPresent++;
            }
        });
    });

    if (totalDue === 0) {
        return { present: 0, absent: 0, rate: 0 };
    }

    const totalAbsent = Math.max(0, totalDue - totalPresent);
    const rate = (totalPresent / totalDue) * 100;

    return {
        present: totalPresent,
        absent: totalAbsent,
        rate: rate
    };
}
	
	async function refreshRecords() {
	    const activeCourseId = (AppState.sheetCourse || AppState.courses[0] || {}).id;
	    if (activeCourseId) {
	        await ensureCourseDataLoaded(activeCourseId, true);
	    }
	    populateAttendanceRecordsTable();
	    populateDashboardUI();
	    loadDoctorLecturesHistory();
	    renderReport();
	    renderAnalyticsCharts();
	    if (AppState.sheetCourse) renderCourseSheet();
	}
	
	// ---------- نافذة التعديل اليدوي ----------
	function openEditModal(ctx) {
	    AppState.editCtx = ctx;
	    document.getElementById("edit-record-id").value = ctx.sessionId;
	    document.getElementById("edit-student-name").innerText = ctx.student.name;
	    document.getElementById("edit-student-id").innerText = ctx.student.studentId;
	    document.getElementById("edit-status-select").value = ctx.status;
	    document.getElementById("edit-reason-input").value = "";
	    document.getElementById("modal-edit-attendance").classList.remove("d-none");
	}
	
	// ---------- جدول سجلات الحضور ----------
	function populateAttendanceRecordsTable() {
	    const tbody = document.querySelector("#table-attendance-records tbody");
	    tbody.innerHTML = "";
	
	    const courseFilter = document.getElementById("filter-course-select").value;
	    const statusFilter = document.getElementById("filter-status-select").value;
	    const q = document.getElementById("filter-student-search").value.toLowerCase().trim();
	
	    const STATUS_AR = { Present: "حاضر", Late: "متأخر", Absent: "غائب", Excused: "معذور" };
	    const METHOD_AR = { QR_SCAN: "مسح QR", MANUAL: "تعديل يدوي" };
	
	    const list = AppState.records
	        .filter(r => !courseFilter || r.courseId === courseFilter)
	        .filter(r => !statusFilter || r.status === statusFilter)
	        .filter(r => !q || (r.studentName || "").toLowerCase().includes(q) || String(r.studentId).includes(q))
	        .sort((a, b) => ((b.recordedAt && b.recordedAt.seconds) || 0) - ((a.recordedAt && a.recordedAt.seconds) || 0));
	
	    if (list.length === 0) {
	        tbody.innerHTML = `<tr><td colspan="7" class="text-center text-subtle">لا توجد سجلات حضور مطابقة.</td></tr>`;
	        return;
	    }
	
	list.forEach(rec => {
	                const sess = AppState.sessions.find(s => s.id === rec.sessionId);
	                const when = rec.recordedAt && rec.recordedAt.toDate
	                    ? rec.recordedAt.toDate().toLocaleString("ar-EG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
	                    : "-";
	
	                const tr = document.createElement("tr");
	                tr.innerHTML = `
	                    <td><strong>${escapeHtml(rec.studentName)}</strong></td>
	                    <td>${escapeHtml(rec.studentId)}</td>
	                    <td>${escapeHtml(rec.courseName)} — م${sess ? escapeHtml(sess.lectureNumber) : "-"}</td>
	                    <td><span class="badge badge-${String(rec.status).toLowerCase()}">${STATUS_AR[rec.status] || rec.status}</span></td>
	                    <td>${when}</td>
	                    <td><span class="badge badge-excused">${METHOD_AR[rec.method] || rec.method || "-"}</span></td>
	                    <td><button class="btn btn-secondary btn-sm btn-manual-edit" data-record-id="${escapeHtml(rec.id)}"><i class="fa-solid fa-pen-to-square"></i> تعديل</button></td>
	                `;
tbody.appendChild(tr);
    });

    // 12. حدث النقر على خلايا الجدول (لتسجيل الحضور وتعديله)
	
	    tbody.onclick = (e) => {
	        const btn = e.target.closest(".btn-manual-edit");
	        if (!btn) return;
	        const rec = AppState.records.find(r => r.id === btn.getAttribute("data-record-id"));
	        if (!rec) return;
	        const course = AppState.courses.find(c => c.id === rec.courseId);
	        const student = AppState.students.find(s => s.studentId === rec.studentId)
	            || { studentId: rec.studentId, name: rec.studentName };
	        openEditModal({ sessionId: rec.sessionId, course, student, status: rec.status });
	    };
	}
	
	function setupAttendanceFilters() {
	    document.getElementById("filter-student-search")?.addEventListener("input", populateAttendanceRecordsTable);
	    document.getElementById("filter-status-select")?.addEventListener("change", populateAttendanceRecordsTable);
	    document.getElementById("filter-course-select")?.addEventListener("change", populateAttendanceRecordsTable);
	    
document.getElementById("sheet-course-select")?.addEventListener("change", async (e) => {
	    const selectedId = e.target.value;
	    if (selectedId === "praxis_all") {
	        const base = AppState.courses.find(c => String(c.id).toLowerCase().includes("praxis")) || AppState.courses[0];
	        AppState.sheetCourse = {
	            ...base,
	            id: "praxis_all",
	            courseCode: "PRAXIS",
	            courseName: "Praxis Programming (محاضرة 1 + محاضرة 2 — الدفعة كاملة)",
	            subCourseIds: ["praxis_programming_lec1", "praxis_programming_lec2"]
	        };
	    } else {
	        AppState.sheetCourse = AppState.courses.find(c => c.id === selectedId) || null;
	    }
	    sheetTA = "ALL";
	    if (AppState.sheetCourse) {
	        await ensureCourseDataLoaded(AppState.sheetCourse.id);
	    }
	    renderCourseSheet();
	});
	document.getElementById("sheet-session-type-select")?.addEventListener("change", (e) => {
	        sheetSessionType = e.target.value;
	        renderCourseSheet();
	    });
	    // أحداث كشف الحضور تُربط مرة واحدة فقط لمنع تكرار الـ Render وتهنيج المتصفح
	    document.getElementById("sheet-search")?.addEventListener("input", (e) => { 
	        sheetSearch = e.target.value; 
	        renderCourseSheet(); 
	    });
	    document.getElementById("filter-sheet-all")?.addEventListener("click", () => { 
	        sheetFilter = "ALL"; 
	        renderCourseSheet(); 
	    });
document.getElementById("filter-sheet-warn1")?.addEventListener("click", () => { 
	        sheetFilter = "WARN1"; 
	        renderCourseSheet(); 
	    });
	    document.getElementById("filter-sheet-warn2")?.addEventListener("click", () => { 
	        sheetFilter = "WARN2"; 
	        renderCourseSheet(); 
	    });
	    document.getElementById("filter-sheet-banned")?.addEventListener("click", () => { 
	        sheetFilter = "BANNED"; 
	        renderCourseSheet(); 
	    });
	    document.getElementById("sheet-sort-select")?.addEventListener("change", (e) => {
	        sheetSortMode = e.target.value;
	        renderCourseSheet();
	    });
	}
	
	// ---------- الإعدادات ----------
function fillSettingsForm() {
	    const s = getSettings();
	    if (document.getElementById("setting-qr-interval")) document.getElementById("setting-qr-interval").value = s.qrIntervalSec;
	    if (document.getElementById("setting-late-threshold")) document.getElementById("setting-late-threshold").value = s.lateMinutes;
if (document.getElementById("setting-warn1-at")) document.getElementById("setting-warn1-at").value = s.warn1At || 4;
	    if (document.getElementById("setting-warn2-at")) document.getElementById("setting-warn2-at").value = s.warn2Step || 2;
	    if (document.getElementById("setting-ban-at")) document.getElementById("setting-ban-at").value = s.banStep || 2;
	    if (document.getElementById("setting-language-select")) document.getElementById("setting-language-select").value = AppState.currentLanguage;

// إخفاء كافة خانات الإنذار والحرمان عن المعيد نهائياً
	    const isTA = (AppState.currentDoctor || {}).role === "ta";
        
        const warn1Input = document.getElementById("setting-warn1-at");
        const warn2Input = document.getElementById("setting-warn2-at");
        const banInput = document.getElementById("setting-ban-at");

        [warn1Input, warn2Input, banInput].forEach(inp => {
            if (inp) {
                const group = inp.closest(".form-group") || inp.parentElement;
                if (group) group.style.display = isTA ? "none" : "";
            }
        });

// إخفاء النص المساعد أسفل الحرمان
                const helpBan = document.getElementById("help-setting-ban");
                if (helpBan) helpBan.style.display = isTA ? "none" : "";
	const isEn = getLang() === "en";
    const lblW1 = document.getElementById("lbl-setting-warn1");
    const lblW2 = document.getElementById("lbl-setting-warn2");
    const lblBan = document.getElementById("lbl-setting-ban");

    if (lblW1) lblW1.innerHTML = `<i class="fa-solid fa-triangle-exclamation" style="color: #F59E0B;"></i> ${isEn ? "Initial Absences for 1st Warning" : "عدد الغيابات للإنذار الأول"}`;
    if (lblW2) lblW2.innerHTML = `<i class="fa-solid fa-triangle-exclamation" style="color: #D97706;"></i> ${isEn ? "New Absences After 1st Warning (+2)" : "غيابات إضافية بعد تسليم الإنذار الأول (+2)"}`;
    if (lblBan) lblBan.innerHTML = `<i class="fa-solid fa-ban" style="color: #DC2626;"></i> ${isEn ? "New Absences After 2nd Warning for Debarment (+2)" : "غيابات إضافية بعد الإنذار الثاني للسحب/الحرمان (+2)"}`;
    if (helpBan) helpBan.innerText = isEn ? "Excused absence is not counted in unexcused total." : "الغياب بعذر معتمد لا يُحتسب ضمن إجمالي الغيابات.";
	}
	
	function setupSettingsForm() {
	    document.getElementById("settings-form").addEventListener("submit", async (e) => {
	        e.preventDefault();
	        if (!AppState.currentDoctor) return;
const isTA = (AppState.currentDoctor || {}).role === "ta";
	        const curSettings = (AppState.currentDoctor && AppState.currentDoctor.settings) || {};

	        
const w1 = isTA ? (curSettings.warn1At || 4) : parseInt(document.getElementById("setting-warn1-at").value, 10);
	        const w2Step = isTA ? (curSettings.warn2Step || 2) : parseInt(document.getElementById("setting-warn2-at").value, 10);
	        const banStep = isTA ? (curSettings.banStep || 2) : parseInt(document.getElementById("setting-ban-at").value, 10);

	        const next = {
	            qrIntervalSec: parseInt(document.getElementById("setting-qr-interval").value, 10),
	            lateMinutes: parseInt(document.getElementById("setting-late-threshold").value, 10),
	            warn1At: w1,
	            warn2Step: w2Step,
	            banStep: banStep,
	            warn2At: w1 + w2Step,
	            banAt: w1 + w2Step + banStep
	        };
	        try {
	            await saveDoctorSettings(AppState.currentDoctor.uid, next);
	            AppState.currentDoctor.settings = next;
	const chosenLang = document.getElementById("setting-language-select").value;
	setLang(chosenLang);            
	            showToast("تم حفظ الإعدادات.", "success");
	            populateDashboardUI();
	            renderReport();
	            if (AppState.sheetCourse) renderCourseSheet();
	        } catch (err) {
	            showToast("تعذر حفظ الإعدادات: " + err.message, "danger");
	        }
	    });
	}
	
	// ==========================================
	// 6. التقارير والتصدير والطباعة (Official Reports)
	// ==========================================
	function setupReportsAndExport() {
	    document.getElementById("report-course-select").addEventListener("change", renderReport);
	    document.getElementById("report-type-select").addEventListener("change", renderReport);
	    document.getElementById("btn-print-report").addEventListener("click", () => window.print());
	
	    document.getElementById("btn-export-csv").addEventListener("click", () => {
	        const table = document.getElementById("table-report-output");
	        let csv = "\uFEFF";
	        for (let row of table.rows) {
	            let rowData = [];
	            for (let cell of row.cells) rowData.push(`"${cell.innerText.replace(/"/g, '""')}"`);
	            csv += rowData.join(",") + "\r\n";
	        }
	        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
	        const link = document.createElement("a");
	        link.href = URL.createObjectURL(blob);
	        link.download = `MUC_Attendance_Report_${Date.now()}.csv`;
	        link.click();
	    });
	}
	
	function renderReport() {
	    const course = AppState.courses.find(c => c.id === document.getElementById("report-course-select").value);
	    const type = document.getElementById("report-type-select").value;
	    const thead = document.querySelector("#table-report-output thead");
	    const tbody = document.querySelector("#table-report-output tbody");
	    tbody.innerHTML = "";
	    if (!course) return;
	
	    document.getElementById("report-date-stamp").innerText = new Date().toLocaleDateString("ar-EG");
	    document.getElementById("report-doctor-stamp").innerText =
	        AppState.currentDoctor ? (AppState.currentDoctor.name || AppState.currentDoctor.email) : "--";
	
	    const titles = {
	        comprehensive: "تقرير الحضور الشامل",
	        detailed_lectures: "تقرير الحضور حسب المحاضرات",
	        at_risk_students: "تقرير الطلاب المنذرين والمحرومين"
	    };
	    document.getElementById("report-heading-title").innerText =
	        `${titles[type]} — ${course.courseName} (${course.courseCode}) — ${CONFIG.semester.name}`;
	
	    const { sessions, rows } = buildCourseMatrix(course);
	    const pct = (v) => (v === null ? "-" : v.toFixed(1) + "%");
	    const empty = (n, t) => `<tr><td colspan="${n}" style="text-align:center; padding:1rem;">${t}</td></tr>`;
	
	    if (type === "detailed_lectures") {
	        thead.innerHTML = `<tr><th>#</th><th>المحاضرة</th><th>التاريخ</th><th>القاعة</th><th>حضور</th><th>تأخير</th><th>غياب</th><th>نسبة الحضور</th></tr>`;
	        if (!sessions.length) { tbody.innerHTML = empty(8, "لا توجد محاضرات مكتملة بعد."); return; }
	        sessions.forEach((s, i) => {
	            let p = 0, l = 0, a = 0, x = 0, n = 0;
	            rows.forEach(r => {
	                const st = r.cells[i].status;
	                if (st === "Present") p++;
	                else if (st === "Late") l++;
	                else if (st === "Excused") x++;
	                else if (st === "NA") n++;
	                else a++;
	            });
	            const due = rows.length - x - n;
	            const tr = document.createElement("tr");
tr.innerHTML = `<td>${i + 1}</td><td>${s.hostRole === "ta" ? "سكشن" : "محاضرة"} ${escapeHtml(s.lectureNumber || i + 1)}</td><td>${escapeHtml(s.startedAtDate || "-")}</td>
	                <td>${escapeHtml(s.room || "-")}</td><td>${p}</td><td>${l}</td><td>${a}</td>
	                <td>${due > 0 ? (((p + l) / due) * 100).toFixed(1) + "%" : "-"}</td>`;
	            tbody.appendChild(tr);
	        });
	        return;
	    }
	
	    thead.innerHTML = `<tr><th>#</th><th>الرقم الجامعي</th><th>اسم الطالب</th><th>حضور</th><th>تأخير</th><th>غياب</th><th>النسبة المئوية</th><th>الموقف الأكاديمي</th></tr>`;
	    const list = type === "at_risk_students" ? rows.filter(r => standingOf(r.absent, r.student.studentId, course.id) !== "OK") : rows;
	    if (!list.length) {
	        tbody.innerHTML = empty(8, type === "at_risk_students" ? "لا يوجد طلاب منذرون حالياً." : "لا يوجد طلاب مقيدون في هذا المقرر.");
	        return;
	    }
	    list.forEach((r, i) => {
	        const tr = document.createElement("tr");
	        tr.innerHTML = `<td>${i + 1}</td><td><strong>${escapeHtml(r.student.studentId)}</strong></td><td>${escapeHtml(r.student.name)}</td>
	            <td>${r.present}</td><td>${r.late}</td><td>${r.absent}</td><td>${pct(r.rate)}</td><td>${standingBadge(r.absent, r.student.studentId, course.id)}</td>`;
	        tbody.appendChild(tr);
	    });
	}
	
	// ==========================================
	// 7. التحليلات والمؤشرات البيانية (Chart.js)
	// ==========================================
	async function renderAnalyticsCharts() {
	    const trendCtx = document.getElementById("chart-attendance-trend");
	    const distCtx = document.getElementById("chart-status-distribution");
	    if (!trendCtx || !distCtx) return;
	
	    // استدعاء مكتبة Chart.js ديناميكياً فقط عند الرغبة في عرض الرسوم
	    if (typeof Chart === "undefined") {
	        try {
	            await loadDynamicScript("https://cdn.jsdelivr.net/npm/chart.js");
	        } catch (e) {
	            console.warn("Chart.js loading error:", e);
	            return;
	        }
	    }
	
	    // 🛡️ شرط حماية إضافي لمنع الانهيار إذا لم تكتمل المكتبة
	    if (typeof Chart === "undefined") return;
	
	    if (AppState.charts.trend) AppState.charts.trend.destroy();
	    if (AppState.charts.distribution) AppState.charts.distribution.destroy();
	
	    const points = [];
	    const totals = { Present: 0, Late: 0, Absent: 0, Excused: 0 };
	    AppState.courses.forEach(course => {
	        const { sessions, rows } = buildCourseMatrix(course);
	        sessions.forEach((s, i) => {
	            let att = 0, due = 0;
	            rows.forEach(r => {
	                const st = r.cells[i].status;
	                if (st === "NA") return;
	                totals[st] = (totals[st] || 0) + 1;
	                if (st === "Present" || st === "Late") att++;
	                if (st !== "Excused") due++;
	            });
	            points.push({
	                label: `${course.courseCode} م${s.lectureNumber || i + 1}`,
	                time: (s.startTime && s.startTime.seconds) || 0,
	                rate: due > 0 ? Math.round((att / due) * 1000) / 10 : 0
	            });
	        });
	    });
	    points.sort((a, b) => a.time - b.time);
	    const last = points.slice(-12);
	
	    AppState.charts.trend = new Chart(trendCtx, {
	        type: "line",
	        data: {
	            labels: last.map(p => p.label),
	            datasets: [{
	                label: "نسبة الحضور %",
	                data: last.map(p => p.rate),
	                borderColor: "#7A0C16",
	                backgroundColor: "rgba(122, 12, 22, 0.10)",
	                fill: true,
	                tension: 0.3
	            }]
	        },
	        options: { responsive: true, maintainAspectRatio: false, scales: { y: { min: 0, max: 100 } } }
	    });
	
	    AppState.charts.distribution = new Chart(distCtx, {
	        type: "doughnut",
	        data: {
	            labels: ["حضور", "تأخير", "غياب", "غياب بعذر"],
	            datasets: [{
	                data: [totals.Present, totals.Late, totals.Absent, totals.Excused],
	                backgroundColor: ["#16A34A", "#D97706", "#DC2626", "#2563EB"]
	            }]
	        },
	        options: { responsive: true, maintainAspectRatio: false }
	    });
	}
	
	// ==========================================
	// 8. عناصر الواجهة والنوافذ المنبثقة (UI Helpers)
	// ==========================================
function setupNavigation() {
    const navItems = document.querySelectorAll(".nav-item");
    const views = document.querySelectorAll(".content-view");
    const viewTitle = document.getElementById("current-view-title");
    const dayFilterBox = document.getElementById("topbar-day-filter-container");

    navItems.forEach(item => {
item.addEventListener("click", async (e) => {
	e.preventDefault();
            navItems.forEach(n => n.classList.remove("active"));
            views.forEach(v => v.classList.remove("active"));

            item.classList.add("active");
            const targetView = item.getAttribute("data-view");
            const activeSection = document.getElementById(`view-${targetView}`);
            if (activeSection) activeSection.classList.add("active");

            viewTitle.innerText = item.querySelector("span").innerText;

            // إظهار قائمة اليوم في تبويب كورساتي فقط وإخفاؤها في باقي التبويبات
            if (dayFilterBox) {
                if (targetView === "dashboard") {
                    dayFilterBox.classList.remove("d-none");
                } else {
                    dayFilterBox.classList.add("d-none");
                }
            }

// إيقاف مستمع الشيت اللحظي عند الانتقال لأي تبويب آخر لتوفير حصة القراءات
            if (targetView !== "sheet") {
                stopSheetLive();
            }
            // تحميل سجلات المقرر مرة واحدة فقط عند أول فتح لشاشة تحتاجها
            if (["sheet", "attendance", "reports"].includes(targetView) && AppState.sheetCourse &&
                !(AppState.courseDataCache && AppState.courseDataCache[AppState.sheetCourse.id])) {
                try { await ensureCourseDataLoaded(AppState.sheetCourse.id); } catch (_) {}
            }
            // تحميل ورسم الشاشة المختارة فقط عند فتحها (Lazy Render on Demand)
            if (targetView === "dashboard") populateDashboardUI();
            if (targetView === "sheet") renderCourseSheet();
if (targetView === "grades") renderGradesSheet(true);
			if (targetView === "attendance") {
                populateAttendanceRecordsTable();
                loadDoctorLecturesHistory();
            }
            if (targetView === "reports") {
                renderReport();
                renderAnalyticsCharts();
            }
            if (targetView === "course-mgmt" && window.renderCourseMgmtView) window.renderCourseMgmtView();
            document.getElementById("sidebar")?.classList.remove("open");
        });
    });
}
function generateOfficialWarningLetter() {
	    const course = AppState.sheetCourse;
	    const isEn = getLang() === "en";
	
	    if (!course) {
	        showToast(isEn ? "Please select a course first." : "يرجى اختيار مقرر دراسي أولاً.", "danger");
	        return;
	    }
	
	    const { sessions, rows } = buildCourseMatrix(course);
	    // استخدام محرك الإنذارات الموحّد بدلاً من الأرقام القديمة الثابتة (2 و 3)
	    const atRisk = rows.filter(r => standingOf(r.absent, r.student.studentId, course.id) !== "OK");
	
	    if (atRisk.length === 0) {
	        showToast(isEn ? "No students at risk of warning or debarment yet." : "لا يوجد طلاب يستحقون إنذاراً أو سحباً من المقرر حتى الآن.", "info");
	        return;
	    }
	
	    const printArea = document.getElementById("official-warning-print-view");
	    if (!printArea) return;
	
	    let trs = "";
	    atRisk.forEach((r, i) => {
	        const st = standingOf(r.absent, r.student.studentId, course.id);
	        const isBanned = st === "BANNED";
	        const isWarn2 = st === "WARN2";
	        const statusText = isEn 
	            ? (isBanned ? `Debarred (${r.absent} Absences)` : (isWarn2 ? `2nd Academic Warning (${r.absent} Absences)` : `1st Academic Warning (${r.absent} Absences)`))
	            : (isBanned ? `سحب من المادة (${r.absent} غيابات)` : (isWarn2 ? `إنذار أكاديمي ثانٍ (${r.absent} غيابات)` : `إنذار أكاديمي أول (${r.absent} غيابات)`));
	        const statusColor = isBanned ? "#DC2626" : (isWarn2 ? "#C2410C" : "#B45309");
	        
	        // تجميع تواريخ الغياب الفعلية
	        const rawDates = r.cells
	            .filter(c => c.status === "Absent")
	            .map(c => escapeHtml((c.session.startedAtDate || "").slice(5)))
	            .filter(Boolean);
	
	        let formattedDatesHtml = "";
	        if (rawDates.length === 0) {
	            formattedDatesHtml = "-";
	        } else {
	            for (let k = 0; k < rawDates.length; k += 2) {
	                const chunk = rawDates.slice(k, k + 2).join(", ");
	                formattedDatesHtml += (k > 0 ? "<br>" : "") + chunk;
	            }
	        }
	
	        trs += `
	            <tr style="page-break-inside:avoid;">
	                <td style="text-align:center; font-size:8.5px; padding:4px 2px; border:1px solid #000;">${i + 1}</td>
	                <td style="text-align:center; font-family:monospace; font-weight:700; font-size:9px; padding:4px 2px; border:1px solid #000;">${escapeHtml(r.student.studentId)}</td>
	                <td style="text-align:left; font-weight:700; font-size:8.5px; padding:4px 6px; line-height:1.15; border:1px solid #000; white-space:normal; word-break:normal; overflow:hidden;">${escapeHtml(r.student.name)}</td>
	                <td style="text-align:center; font-weight:800; color:${statusColor}; font-size:10px; padding:4px 2px; border:1px solid #000;">${r.absent}</td>
	                <td style="text-align:center; font-size:8px; line-height:1.15; padding:3px 2px; border:1px solid #000;">${formattedDatesHtml}</td>
	                <td style="text-align:center; font-weight:800; color:${statusColor}; font-size:8.5px; line-height:1.15; padding:4px 2px; border:1px solid #000;">${statusText}</td>
	                <td style="border:1px solid #000; padding:4px 2px; background:#fff;"></td>
	            </tr>
	        `;
	    });
	
	    const currentLocale = isEn ? "en-US" : "ar-EG";
	    const now = new Date().toLocaleDateString(currentLocale, { year: 'numeric', month: 'short', day: 'numeric' });
	    const me = AppState.currentDoctor || {};
	
	    printArea.innerHTML = `
	        <div class="official-sheet-container" dir="ltr" style="width:100%; box-sizing:border-box; border:1.5px solid #000; padding:6mm 7mm; background:#fff;">
	            
	            <!-- الهيدر الأكاديمي: جامعة مايو شمال - كلية الحاسبات والذكاء الاصطناعي يمين -->
	            <div class="official-top-header" dir="ltr" style="display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #7A0C16; padding-bottom:5px; margin-bottom:8px;">
	                
	                <!-- الشمال: جامعة مايو بالقاهرة -->
	                <div style="display:flex; align-items:center; gap:8px; width:30%;">
	                    <img src="./assets/images/MUC.png" alt="MUC Logo" style="height:50px; object-fit:contain;">
	                    <div style="display:flex; flex-direction:column; text-align:left; line-height:1.05; color:#7A0C16; font-family:'Times New Roman', serif;">
	                        <span style="font-size:11px; font-weight:700; letter-spacing:1px;">MAY</span>
	                        <strong style="font-size:14px; font-weight:900;">UNIVERSITY</strong>
	                        <span style="font-size:9.5px; font-weight:700; letter-spacing:1px;">IN CAIRO</span>
	                    </div>
	                </div>
	
	                <!-- الوسط: عنوان المقرر ونوع الكشف -->
	                <div style="text-align:center; width:40%;">
	                    <h2 style="font-size:15px; font-weight:900; margin:0; text-transform:uppercase; color:#000;">${escapeHtml(course.courseName)}</h2>
	                    <span style="font-size:11.5px; font-weight:800; display:block; color:#333; margin-bottom:2px;">${escapeHtml(course.courseCode)}</span>
	                    <div style="display:inline-block; font-size:11px; font-weight:800; border-bottom:1.5px solid #000; padding-bottom:1px;">OFFICIAL REPORT OF DEBARRED & WARNED STUDENTS</div>
	                </div>
	
	                <!-- اليمين: كلية الحاسبات والذكاء الاصطناعي -->
	                <div style="display:flex; align-items:center; justify-content:flex-end; gap:8px; width:30%;">
	                    <img src="Engineering.png" alt="Engineering Logo" style="height:50px; object-fit:contain;">
	                    <div style="display:flex; flex-direction:column; text-align:left; line-height:1.1; color:#1E293B;">
	                        <span style="font-size:10px; font-weight:700;">FACULTY OF</span>
	                        <strong style="font-size:13px; font-weight:900;">ENGINEERING</strong>
	                    </div>
	                </div>
	            </div>
	
	            <!-- جدول البيانات الإحصائية للمقرر -->
	            <table class="official-meta-table" style="width:100%; border-collapse:collapse; margin-bottom:8px; font-size:10px;">
	                <tr>
	                    <td style="border:1px solid #000; padding:4px 6px; background:#f8fafc;"><strong>Semester:</strong> ${CONFIG.semester.name}</td>
	                    <td style="border:1px solid #000; padding:4px 6px; background:#f8fafc;"><strong>Room:</strong> ${course.room || 'A108'}</td>
	                    <td style="border:1px solid #000; padding:4px 6px; background:#f8fafc;"><strong>Instructor:</strong> ${me.name || me.email || '--'}</td>
	                    <td style="border:1px solid #000; padding:4px 6px; background:#f8fafc;"><strong>Date:</strong> ${now}</td>
	                </tr>
	            </table>
	
<!-- جدول رصد الطلاب بتوزيع مساحات يمنع التداخل نهائياً -->
	            <table class="official-records-table" style="width:100%; table-layout:fixed; border-collapse:collapse; border:1px solid #000;">
	                <thead>
	                    <tr>
	                        <th style="width:24px; text-align:center; padding:4px 2px; font-size:9px; background:#e2e8f0; border:1px solid #000;">#</th>
	                        <th style="width:72px; text-align:center; padding:4px 2px; font-size:9px; background:#e2e8f0; border:1px solid #000;">Student Code</th>
	                        <th style="width:215px; text-align:left; padding:4px 6px; font-size:9px; background:#e2e8f0; border:1px solid #000;">Student Name</th>
	                        <th style="width:44px; text-align:center; padding:4px 2px; font-size:9px; background:#e2e8f0; border:1px solid #000;">Absences</th>
	                        <th style="width:76px; text-align:center; padding:4px 2px; font-size:9px; background:#e2e8f0; border:1px solid #000;">Absence Dates</th>
	                        <th style="width:138px; text-align:center; padding:4px 2px; font-size:9px; background:#e2e8f0; border:1px solid #000;">Academic Status</th>
	                        <th style="width:110px; text-align:center; padding:4px 2px; font-size:9px; background:#e2e8f0; border:1px solid #000; white-space:nowrap;">Student Signature</th>
	                    </tr>
	                </thead>
	                <tbody>
	                    ${trs}
	                </tbody>
	            </table>
	
	            <!-- التوقيعات والاعتماد الرسمي -->
	            <div class="official-signatures-footer" style="display:flex; justify-content:space-between; margin-top:22px; padding:0 8px;">
	                <div class="sig-box" style="text-align:center; width:30%;">
	                    <span style="display:block; font-size:10px; font-weight:700; margin-bottom:24px;">Course Instructor</span>
	                    <strong style="display:block; font-size:10.5px; border-top:1px dotted #000; padding-top:4px;">${me.name || '.......................'}</strong>
	                </div>
	                <div class="sig-box" style="text-align:center; width:30%;">
	                    <span style="display:block; font-size:10px; font-weight:700; margin-bottom:24px;">Dept. Coordinator</span>
	                    <strong style="display:block; font-size:10.5px; border-top:1px dotted #000; padding-top:4px;">..................................</strong>
	                </div>
	                <div class="sig-box" style="text-align:center; width:30%;">
	                    <span style="display:block; font-size:10px; font-weight:700; margin-bottom:24px;">Vice Dean for Student Affairs</span>
	                    <strong style="display:block; font-size:10.5px; border-top:1px dotted #000; padding-top:4px;">Prof. / ....................................</strong>
	                </div>
	            </div>
	        </div>
	    `;
	
	    const printImages = printArea.querySelectorAll("img");
	    Promise.all(Array.from(printImages).map(img => {
	        if (img.complete) return Promise.resolve();
	        return new Promise(resolve => {
	            img.onload = resolve;
	            img.onerror = resolve;
	        });
	    })).then(() => {
	        setTimeout(() => {
	            window.print();
	        }, 100);
	    });
	}
	
	
	window.generateOfficialWarningLetter = generateOfficialWarningLetter;
	function setupModalHandlers() {
	
	
	    // إنهاء جلسة الـ QR
document.getElementById("btn-end-session").addEventListener("click", (e) => {
    e.preventDefault();
    closeActiveSession(false);
});	
	    // تكبير الشاشة للـ Projector
	    document.getElementById("btn-fullscreen-toggle").addEventListener("click", () => {
	        if (!document.fullscreenElement) {
	            document.documentElement.requestFullscreen();
	        } else {
	            if (document.exitFullscreen) document.exitFullscreen();
	        }
	    });
		// ==========================================
	    // محرك القرعة الاستعراضي (اسأل طلابك)
	    // ==========================================
	    const askBtn = document.getElementById("btn-ask-students");
	    const askModal = document.getElementById("modal-ask-count");
	    const askInput = document.getElementById("ask-students-count");
	    const rouletteModal = document.getElementById("modal-roulette-show");
	    const spinnerName = document.getElementById("roulette-spinner-name");
	    const spinnerId = document.getElementById("roulette-spinner-id");
	    const finalBox = document.getElementById("roulette-final-results");
	    const winnersList = document.getElementById("roulette-winners-list");
	
	    askBtn?.addEventListener("click", () => {
	        const attended = AppState.currentActiveRecords || [];
	        const isEn = getLang() === "en";
	
	        if (attended.length === 0) {
	            showToast(isEn ? "No students have checked in yet!" : "لم يقم أي طالب بتسجيل الحضور حتى الآن!", "danger");
	            return;
	        }
	
	askInput.max = attended.length;
	askInput.min = 1;
	askInput.value = Math.min(1, attended.length);
	
	// تقييد الإدخال فوراً أثناء الكتابة لمنع تجاوز عدد الحاضرين
	askInput.oninput = () => {
	    const maxVal = parseInt(askInput.max, 10) || 1;
	    const val = parseInt(askInput.value, 10);
	    if (val > maxVal) {
	        askInput.value = maxVal;
	    } else if (val < 1 && askInput.value !== "") {
	        askInput.value = 1;
	    }
	};
	
	        // ترجمة نصوص النافذة فورياً حسب اللغة
	        document.getElementById("ask-count-title").innerText = isEn ? "Ask Your Students" : "اسأل طلابك";
	        document.getElementById("ask-count-subtitle").innerText = isEn 
	            ? `Choose count (1 to ${attended.length}) from present students:`
	            : `اختر عدد الطلاب (من 1 إلى ${attended.length}) من الحاضرين:`;
	
	        askModal.classList.remove("d-none");
	        setTimeout(() => askInput.focus(), 100);
	    });
	
	    document.getElementById("btn-cancel-ask")?.addEventListener("click", () => {
	        askModal.classList.add("d-none");
	    });
	
	    document.getElementById("btn-start-roulette")?.addEventListener("click", () => {
	        const attended = AppState.currentActiveRecords || [];
	        let count = parseInt(askInput.value, 10);
	        const isEn = getLang() === "en";
	
	        if (isNaN(count) || count < 1) count = 1;
	if (count > attended.length) {
	    count = attended.length;
	    askInput.value = attended.length;
	    showToast(isEn ? `Only ${attended.length} students are present!` : `عدد الطلاب الحاضرين ${attended.length} فقط!`, "warning");
	    return;
	}
	        askModal.classList.add("d-none");
	        rouletteModal.classList.remove("d-none");
	        finalBox.classList.add("d-none");
	        document.getElementById("roulette-box").classList.remove("d-none");
	        document.getElementById("roulette-status-badge").innerText = isEn ? "Selecting randomly..." : "جاري الاختيار العشوائي...";
	
	        // بدء استعراض التقليب السريع لمدة 5 ثواني
	        let intervalTime = 60;
	        let elapsed = 0;
	        const totalDuration = 5000; // 5 ثواني بالمللي
	
	        const shuffleInterval = setInterval(() => {
	            elapsed += intervalTime;
	            const randomSample = attended[Math.floor(Math.random() * attended.length)];
	            spinnerName.innerText = randomSample.studentName || randomSample.name;
	            spinnerId.innerText = randomSample.studentId;
	
	            // بعد مرور الـ 5 ثواني: تثبيت الطلاب المختارين وعرضهم
	            if (elapsed >= totalDuration) {
	                clearInterval(shuffleInterval);
	
	                // اختيار عشوائي فريد بدون تكرار
	                const shuffled = [...attended].sort(() => 0.5 - Math.random());
	                const selectedWinners = shuffled.slice(0, count);
	
	                document.getElementById("roulette-box").classList.add("d-none");
	                winnersList.innerHTML = "";
	
	// ✅ الكود الجديد (بدون Question Turn وبنافذة إدخال أنيقة تتبع لغة الموقع)
	selectedWinners.forEach((std, idx) => {
	    const sId = std.studentId;
	    const sName = std.studentName || std.name;
	    const currentBonus = getStudentBonus(AppState.sheetCourse ? AppState.sheetCourse.id : "", sId);
	
	    const card = document.createElement("div");
	    card.className = "winner-card";
	    card.style.animationDelay = `${idx * 0.15}s`;
	    card.innerHTML = `
	        <div style="display:flex; align-items:center; gap:12px; text-align:start;">
	            <span style="background:var(--muc-accent); color:#000; width:28px; height:28px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-weight:800;">${idx + 1}</span>
	            <div>
	                <strong style="font-size:1.15rem; color:#fff; display:block;">${escapeHtml(sName)} <span id="winner_bonus_${sId}" style="color:#FDE047;">${currentBonus > 0 ? `(+${currentBonus})` : ''}</span></strong>
	                <span style="color:#94A3B8; font-size:0.85rem; font-family:monospace;">${escapeHtml(sId)}</span>
	            </div>
	        </div>
	        <div style="display:flex; align-items:center; gap:8px;">
	            <button type="button" class="btn btn-sm btn-award-bonus" data-sid="${sId}" data-sname="${escapeHtml(sName)}" style="background:#C59B27; color:#000; font-weight:800; border-radius:6px; padding:4px 10px; border:none; cursor:pointer;">
	                <i class="fa-solid fa-star"></i> + ${isEn ? 'Bonus' : 'بونص'}
	            </button>
	        </div>
	    `;
	    winnersList.appendChild(card);
	});
	
// معالج إضافة درجات البونص بنقرة واحدة بتبويب صغير وإنجليزي 100%
	winnersList.querySelectorAll(".btn-award-bonus").forEach(btn => {
	    btn.onclick = async () => {
	        const sid = btn.dataset.sid;
	        const sname = btn.dataset.sname;

	        // تخصيص النافذة بالأيقونة واللغة الإنجليزية كاملة
	        const iconBox = document.getElementById("confirm-icon-box");
	        if (iconBox) {
	            iconBox.style.background = "#FEF3C7";
	            iconBox.style.color = "#B45309";
	            iconBox.innerHTML = `<i class="fa-solid fa-star"></i>`;
	        }

	        const pts = await showCustomPrompt({
	            title: "Award Bonus Points",
	            message: `Enter bonus points for:\n${sname}`,
	            defaultValue: "1",
	            confirmText: "Add Bonus",
	            cancelText: "Cancel"
	        });

if (pts && !isNaN(parseFloat(pts))) {
	            const val = parseFloat(pts);
	            const crsId = AppState.sheetCourse ? AppState.sheetCourse.id : (AppState.activeSession ? AppState.activeSession.course.id : currentGradesCourseId);
	            await setStudentBonus(crsId, sid, val);
	            const updated = getStudentBonus(crsId, sid);
	            const badge = document.getElementById(`winner_bonus_${sid}`);
	            if (badge) badge.innerText = `(+${updated})`;
	            showToast(`⭐ (${val > 0 ? '+' + val : val}) added for ${sname} and saved to Gradebook!`, "success");
	            renderCourseSheet();
	            if (window.renderGradesSheet) renderGradesSheet(false);
	        }
	    };
	});
	
	                document.getElementById("roulette-winner-title").innerText = isEn ? "🏆 Selected Students:" : "🏆 الطلاب المختارون للإجابة:";
	                document.getElementById("btn-close-roulette").innerText = isEn ? "Done / Close" : "تم / إغلاق";
	                finalBox.classList.remove("d-none");
	
	            }
	        }, intervalTime);
	    });
	
	    document.getElementById("btn-close-roulette")?.addEventListener("click", () => {
	        rouletteModal.classList.add("d-none");
	    });
	// تفعيل إغلاق جميع النوافذ المنبثقة وزر الإلغاء وزر X
	    document.querySelectorAll(".modal-close").forEach(btn => {
	        btn.addEventListener("click", (e) => {
	            e.preventDefault();
	            const modal = btn.closest(".modal-backdrop");
	            if (modal) modal.classList.add("d-none");
	        });
	    });
	
	    // إغلاق النافذة عند الضغط على الخلفية المعتمة خارج الكارت
	    document.querySelectorAll(".modal-backdrop").forEach(backdrop => {
	        backdrop.addEventListener("click", (e) => {
	            if (e.target === backdrop) backdrop.classList.add("d-none");
	        });
	    });
	    // حفظ التعديل اليدوي
	    document.getElementById("form-edit-attendance").addEventListener("submit", async (e) => {
	        e.preventDefault();
	        const ctx = AppState.editCtx;
	        if (!ctx) return;
	        const newStatus = document.getElementById("edit-status-select").value;
	        const reason = document.getElementById("edit-reason-input").value;
	
	        try {
	            await manualSetAttendance(
	                { sessionId: ctx.sessionId, course: ctx.course, student: ctx.student },
	                newStatus, reason, AppState.currentDoctor
	            );
	            document.getElementById("modal-edit-attendance").classList.add("d-none");
	            showToast("تم تحديث وتوثيق حضور الطالب في السجل الأكاديمي.", "success");
	            await refreshRecords();
	        } catch (err) {
	            showToast("فشل التعديل: " + err.message, "danger");
	        }
	    });
	// ========================================================
	    // تفعيل الفكرة 1: التحضير السريع مع نزول الطالب في البث والعداد فوراً
	    // ========================================================
	    const quickInput = document.getElementById("input-quick-checkin-id");
	    const quickBtn = document.getElementById("btn-submit-quick-checkin");
	
	    async function handleQuickCheckin() {
	        const isEn = getLang() === "en";
	        const studentId = quickInput.value.trim();
	        if (!studentId) return;
	
	        if (!AppState.activeSession) {
	            showToast(isEn ? "No active session right now!" : "لا توجد جلسة نشطة حالياً!", "danger");
	            return;
	        }
	
	        const course = AppState.activeSession.course;
	        const sessionId = AppState.activeSession.sessionId;
	
// البحث عن الطالب والتأكد الأمني من قيده في هذا المقرر تحديداً
	        const student = AppState.students.find(s => String(s.studentId) === studentId);
	        const isEnrolled = student && isStudentInCourse(student, course);

	        if (!student || !isEnrolled) {
	            showToast(isEn ? `⚠️ Student ID (${studentId}) is not enrolled in this course!` : `⚠️ الطالب صاحب الرقم (${studentId}) غير مقيد في هذا المقرر!`, "danger");
	            quickInput.select();
	            return;
	        }

	        // منع تكرار تحضير طالب مسجّل حضوره بالفعل في هذه المحاضرة
	        const alreadyPresent =
	            (AppState.currentActiveRecords || []).some(r => String(r.studentId) === studentId && r.status !== "Absent") ||
	            (AppState.records || []).some(r => r.sessionId === sessionId && String(r.studentId) === studentId && r.status !== "Absent") ||
	            Boolean(document.querySelector(`#qr-live-stream-list .live-student-pill[data-sid="${CSS.escape(studentId)}"]`));
	        if (alreadyPresent) {
	            showToast(
	                isEn
	                    ? `ℹ️ Student (${student.name}) is already marked Present in this lecture!`
	                    : `ℹ️ الطالب (${student.name}) مسجّل حضوره بالفعل في هذه المحاضرة!`,
	                "info"
	            );
	            const existingPill = document.querySelector(`#qr-live-stream-list .live-student-pill[data-sid="${CSS.escape(studentId)}"]`);
	            if (existingPill) {
	                existingPill.style.outline = "2px solid #F59E0B";
	                existingPill.scrollIntoView({ behavior: "smooth", block: "nearest" });
	                setTimeout(() => { existingPill.style.outline = ""; }, 1800);
	            }
	            quickInput.value = "";
	            quickInput.focus();
	            return;
	        }
	
	        try {
	            quickBtn.disabled = true;
	            quickBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i>`;
	
	            // تسجيل حضور الطالب في فايربيز
	            await manualSetAttendance(
	                { sessionId, course, student },
	                "Present",
	                isEn ? "Direct QR check-in" : "تحضير مباشر من شاشة المحاضرة",
	                AppState.currentDoctor
	            );
	
	            // تحديث السجل الموضعي فوراً لينزل اسمه في البث اللحظي بدون انتظار
	            const now = new Date();
	            const timeFormatted = now.toLocaleTimeString(isEn ? "en-US" : "ar-EG");
	
	            if (!AppState.currentActiveRecords) AppState.currentActiveRecords = [];
	            const existingIdx = AppState.currentActiveRecords.findIndex(r => String(r.studentId) === studentId);
	            const newRec = {
	                studentId: student.studentId,
	                studentName: student.name,
	                status: "Present",
	                timeFormatted: timeFormatted
	            };
	
	            if (existingIdx !== -1) {
	                AppState.currentActiveRecords[existingIdx] = newRec;
	            } else {
	                AppState.currentActiveRecords.unshift(newRec);
	            }
	
	            // رسم الكارت وتحديث العداد بالكامل
	            const total = parseInt(document.getElementById("qr-total-count")?.innerText, 10) || 0;
	            const newCount = AppState.currentActiveRecords.length;
	            const rate = total > 0 ? ((newCount / total) * 100).toFixed(1) : 0;
	
	            document.getElementById("qr-present-count").innerText = newCount;
	            document.getElementById("qr-attendance-rate").innerText = `${rate}%`;
	
	            // إزالة حالة الانتظار ورسم الكارت في أول القائمة فوراً بدون انتظار دورة التحديث (0ms + 0 D1 reads)
	            const stream = document.getElementById("qr-live-stream-list");
	            const emptyState = stream && stream.querySelector(".empty-state-live");
	            if (emptyState) emptyState.remove();
	            if (stream && !stream.querySelector(`.live-student-pill[data-sid="${CSS.escape(String(student.studentId))}"]`)) {
	                const safeName = escapeHtml(student.name || "Student");
	                const safeId = escapeHtml(student.studentId || "");
	                const pill = document.createElement("div");
	                pill.className = "live-student-pill";
	                pill.dataset.sid = safeId;
	                pill.title = `${safeName} (${safeId})`;
	                pill.innerHTML = `
	                    <span class="live-std-num">${newCount}</span>
	                    <i class="fa-solid fa-user live-std-icon"></i>
	                    <div class="live-std-info" style="min-width: 0; flex: 1;">
	                        <span class="live-std-name" dir="auto" style="display: block; width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; unicode-bidi: plaintext; text-align: start; font-weight: 700;">${safeName}</span>
	                        <span class="live-std-id" style="display: block; font-family: monospace; font-size: 11px; opacity: 0.8;">${safeId}</span>
	                    </div>
	                    <button type="button" class="btn-cancel-live-attendance" data-sid="${safeId}" data-sname="${safeName}" title="${isEn ? "Cancel Attendance" : "إلغاء التحضير"}">
	                        <i class="fa-solid fa-xmark"></i>
	                    </button>`;
	                stream.insertBefore(pill, stream.firstChild);
	                if (window._qrRenderedStudentIds) window._qrRenderedStudentIds.add(String(student.studentId));
	                if (!AppState.records.some(r => r.sessionId === sessionId && String(r.studentId) === String(student.studentId))) {
	                    AppState.records.push({ id: `${sessionId}_${student.studentId}`, sessionId, courseId: course.id, studentId: student.studentId, studentName: student.name, status: "Present" });
	                }
	            }
	
	            showToast(isEn ? `✅ Student (${student.name}) checked in successfully!` : `✅ تم تحضير الطالب (${student.name}) بنجاح!`, "success");
	            quickInput.value = "";
	            quickInput.focus();
	
	        } catch (err) {
	            showToast((isEn ? "Check-in failed: " : "تعذر التحضير: ") + err.message, "danger");
	        } finally {
	            quickBtn.disabled = false;
	            const isEnMode = getLang() === "en";
	            quickBtn.innerHTML = `<i class="fa-solid fa-check"></i> <span>${isEnMode ? 'Check In' : 'تحضير'}</span>`;
	        }
	    }
	
	    quickBtn?.addEventListener("click", handleQuickCheckin);
	    quickInput?.addEventListener("keydown", (e) => {
	        if (e.key === "Enter") {
	            e.preventDefault();
	            handleQuickCheckin();
	        }
	    });
	
	    // ========================================================
	    // تفعيل الفكرة 2: مؤقت المحاضرة بدعم أي وقت (دقيقة واحدة أو مخصص)
	    // ========================================================
	    const timerSelect = document.getElementById("select-auto-close-timer");
	    const timerBadge = document.getElementById("auto-timer-countdown-badge");
	
	    timerSelect?.addEventListener("change", async (e) => {
	        const isEn = getLang() === "en";
	        clearInterval(autoCloseIntervalId);
	        let minutesVal = e.target.value;
	
	        if (minutesVal === "0") {
	            timerBadge.classList.add("d-none");
	            return;
	        }
	
	        let minutes = parseInt(minutesVal, 10);
	
	        // لو اختار مخصص (Custom) يسأله عن أي عدد دقايق يريده
if (minutesVal === "custom") {
            const promptVal = await showCustomPrompt({
                title: isEn ? "Custom Timer Duration" : "مدة المؤقت المخصصة",
                message: isEn ? "Enter auto-close duration in minutes:" : "أدخل عدد الدقائق لإغلاق المحاضرة تلقائياً:",
                defaultValue: "5",
                confirmText: isEn ? "Set Timer" : "تفعيل المؤقت",
                cancelText: isEn ? "Cancel" : "إلغاء"
            });
            if (!promptVal || isNaN(parseInt(promptVal, 10)) || parseInt(promptVal, 10) <= 0) {
                timerSelect.value = "0";
                timerBadge.classList.add("d-none");
                return;
            }
            minutes = parseInt(promptVal, 10);
        }
	
	        autoCloseSecondsRemaining = minutes * 60;
	        timerBadge.classList.remove("d-none");
	
	        autoCloseIntervalId = setInterval(() => {
	            autoCloseSecondsRemaining--;
	
	            const m = Math.floor(autoCloseSecondsRemaining / 60);
	            const s = autoCloseSecondsRemaining % 60;
	            timerBadge.innerText = `⏳ ${m < 10 ? '0' + m : m}:${s < 10 ? '0' + s : s}`;
	
	            if (autoCloseSecondsRemaining <= 0) {
	                clearInterval(autoCloseIntervalId);
	                showToast(isEn ? "⏰ Lecture time ended! Auto-closing session..." : "⏰ انتهى وقت المحاضرة المحدد! جاري إغلاق الجلسة تلقائياً...", "warning");
	                closeActiveSession(true);
	            }
	        }, 1000);
	
	        showToast(isEn ? `Auto-close set for ${minutes} min(s).` : `تم ضبط الإغلاق التلقائي للمحاضرة بعد ${minutes} دقيقة.`, "info");
	    });
	}
	
function setupUIControls() {
	    const sidebar = document.getElementById("sidebar");
	    const toggleBtn = document.getElementById("sidebar-toggle-btn");

	    toggleBtn?.addEventListener("click", (e) => {
	        e.stopPropagation();
	        sidebar?.classList.toggle("open");
	    });
	    document.getElementById("sidebar-close-btn")?.addEventListener("click", () => {
	        sidebar?.classList.remove("open");
	    });
	    document.addEventListener("click", (e) => {
	        if (sidebar?.classList.contains("open") && !sidebar.contains(e.target) && !toggleBtn?.contains(e.target)) {
	            sidebar.classList.remove("open");
	        }
	    });
	
	    // تبديل المظهر
	    document.getElementById("theme-toggle-btn")?.addEventListener("click", () => {
	        const newTheme = AppState.currentTheme === "light" ? "dark" : "light";
	        applyTheme(newTheme);
	    });
		// استماع لتغيير فلتر اليوم في الداشبورد
    document.getElementById("select-dashboard-day")?.addEventListener("change", populateDashboardUI);
	}
	
	function applyTheme(theme) {
	    AppState.currentTheme = theme;
	    localStorage.setItem("muc_theme", theme);
	    document.body.classList.remove("theme-light", "theme-dark"); document.body.classList.add(`theme-${theme}`);
	    const icon = document.querySelector("#theme-toggle-btn i");
	    if (icon) icon.className = theme === "light" ? "fa-solid fa-moon" : "fa-solid fa-sun";
	}
	

	
	function startLiveClock() {
	    const clockEl = document.getElementById("current-datetime");
	    setInterval(() => {
	        const now = new Date();
	        const currentLocale = getLang() === "ar" ? "ar-EG" : "en-US";
	        clockEl.innerText = now.toLocaleDateString(currentLocale, { 
	            weekday: 'long', 
	            year: 'numeric', 
	            month: 'short', 
	            day: 'numeric',
	            hour: '2-digit', 
	            minute: '2-digit'
	        });
	    }, 1000);
	}
let _lastMaintenancePopupAt = 0;

function isServerMaintenanceOrQuota(err) {
    const code = String(err?.code || "").toLowerCase();
    const msg = String(err?.message || err || "").toLowerCase();
    return (
        code.includes("resource-exhausted") ||
        code.includes("unavailable") ||
        code.includes("deadline-exceeded") ||
        msg.includes("resource-exhausted") ||
        msg.includes("quota") ||
        msg.includes("exceeded") ||
        msg.includes("unavailable") ||
        msg.includes("503") ||
        msg.includes("429")
    );
}

function notifyServerUpgradeGracefully() {
    const now = Date.now();
    if (now - _lastMaintenancePopupAt < 25000) return; // عدم إزعاج الدكتور بتكرار الرسالة كل ثانية
    _lastMaintenancePopupAt = now;

    const isEn = getLang() === "en";
    const title = isEn ? "Scheduled Server Upgrade" : "تطوير وتحديث في السيرفر";
    const body = isEn
        ? "System servers are currently undergoing scheduled upgrades to enhance performance.\n\nPlease try again shortly, or use (Offline Mode) to record attendance seamlessly without interruption."
        : "عذراً، جاري حالياً تنفيذ أعمال تطوير وتحديث على خوادم المنظومة لرفع كفاءة الأداء والاستيعاب.\n\nيرجى المحاولة في وقت لاحق، أو استخدام زر (حضور بدون نت / Offline) لتسجيل الحضور بأمان تام لحين اكتمال التحديث.";

    if (typeof showCustomConfirm === "function" && document.getElementById("modal-confirm-dialog")) {
        const cancelBtn = document.getElementById("btn-dialog-cancel");
        if (cancelBtn) cancelBtn.classList.add("d-none");
        showCustomConfirm({
            title,
            message: body,
            confirmText: isEn ? "Understood" : "حسناً، تفهمت ذلك",
            isDanger: false,
            icon: "fa-server",
            iconBg: "#FEF3C7",
            iconColor: "#B45309"
        }).then(() => {
            if (cancelBtn) cancelBtn.classList.remove("d-none");
        });
    } else {
        showToast(body.split("\n")[0], "warning");
    }
}

window.addEventListener("unhandledrejection", (ev) => {
    if (isServerMaintenanceOrQuota(ev.reason)) {
        ev.preventDefault();
        notifyServerUpgradeGracefully();
    }
});

// يحوّل أخطاء السيرفر أو الصلاحيات لرسالة واضحة ومهذبة
function explainSaveError(err) {
    if (isServerMaintenanceOrQuota(err)) {
        notifyServerUpgradeGracefully();
        return getLang() === "en"
            ? "Server is currently undergoing upgrades. Please try again later or use Offline Mode."
            : "جاري تطوير وتحديث السيرفر حالياً، يرجى المحاولة في وقت لاحق أو استخدام وضع الأوفلاين.";
    }

    const msg = String((err && err.message) || err);
    const denied = (err && err.code === "permission-denied") || /permission|insufficient/i.test(msg);
    if (!denied) return msg;

    const u = auth.currentUser;
    if (!u) return "مفيش لوجين فايربيز — اعمل Logout ثم Login";
    if (u.isAnonymous) return "الجهاز داخل كطالب (Anonymous) — اعمل Logout ثم Login بحساب الدكتور";
    return `اللوجين سليم (${escapeHtml(u.email)}) والسيرفر رافض — اعمل Publish للـ rules في مشروع "${escapeHtml(auth.app.options.projectId)}"`;
}
	function showToast(message, type = "info") {
	    const container = document.getElementById("toast-container");
	    const toast = document.createElement("div");
	    toast.className = `toast toast-${type}`;
	    
	    let icon = "fa-circle-info";
	    if (type === "success") icon = "fa-circle-check";
	    if (type === "danger") icon = "fa-circle-exclamation";
	
toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${escapeHtml(message)}</span>`;
	    container.appendChild(toast);
	
	    setTimeout(() => {
	        toast.style.opacity = "0";
	        setTimeout(() => toast.remove(), 300);
	    }, 3500);
	}
	
	
	
	// ==========================================
	// تشغيل كشف الحضور التراكمي (Excel Grid Sheet)
	// ==========================================
document.addEventListener("click", async (e) => {
	    const btn = e.target.closest(".btn-course-details");
	    if (btn) {
	        e.preventDefault();
	        const courseId = btn.getAttribute("data-course-id");
	        const group = btn.getAttribute("data-group") || null;
	        if (group) {
	            window._selectedSheetGroup = group;
	        }
	        const course = AppState.courses.find(c => c.id === courseId);
	        if (course) {
	            await openCourseAttendanceSheet(course);
	        }
	    }
	});
	
	let sheetFilter = "ALL";
	let sheetSearch = "";
	let sheetTA = "ALL";
	let sheetSortMode = "id_asc";
	let sheetSessionType = "lectures_only"; // الوضع الافتراضي للدكتور: محاضراته فقط
	
	async function openCourseAttendanceSheet(course) {
	    AppState.sheetCourse = course;
	    sheetFilter = "ALL";
	    sheetTA = "ALL";
	    document.getElementById("sheet-course-select").value = course.id;
	    
	    // جلب بيانات هذا المقرر فقط عند النقر عليه (توفير القراءات)
	    await ensureCourseDataLoaded(course.id);
	    
	    document.querySelector('.nav-item[data-view="sheet"]').click();
	    renderCourseSheet();
	}
function renderCourseSheet() {
    const course = AppState.sheetCourse;
    if (!course) return;

    const me = AppState.currentDoctor || {};
    const isTA = me.role === "ta";

    const isEn = getLang() === "en";

    try { 
        ensureSheetLive(course.id); 
    } catch(e) {
        console.warn("Sheet live listener notice:", e);
    }

    if (!AppState.courseWarningsCache) AppState.courseWarningsCache = {};
    if (!AppState.courseWarningsCache[course.id] && window.getCourseWarningsHistory) {
        window.getCourseWarningsHistory(course.id).then(wList => {
            AppState.courseWarningsCache[course.id] = wList;
        }).catch(() => {});
    }

    // 1. للمعيد: تثبيت الفلتر تلقائياً على السكاشن والمعامل
    if (isTA) {
        sheetSessionType = "sections_labs";
    }

    const sessionTypeSelect = document.getElementById("sheet-session-type-select");
    if (sessionTypeSelect) {
        if (isTA) {
            sessionTypeSelect.innerHTML = `<option value="sections_labs" selected>${isEn ? "Sections & Labs (Your Groups)" : "السكاشن والمعامل (مجموعاتك)"}</option>`;
            sessionTypeSelect.value = "sections_labs";
            sessionTypeSelect.disabled = true;
            sessionTypeSelect.style.opacity = "0.9";
            sessionTypeSelect.style.cursor = "default";
        } else {
            sessionTypeSelect.disabled = false;
            sessionTypeSelect.style.opacity = "1";
            sessionTypeSelect.style.cursor = "pointer";
            if (!sessionTypeSelect.querySelector("option[value='lectures_only']")) {
                sessionTypeSelect.innerHTML = isEn ? `
                    <option value="lectures_only">Doctor Lectures Only (Default)</option>
                    <option value="all">All Sessions (Lectures + Sections + Labs)</option>
                    <option value="sections_labs">Sections & Labs Only</option>
                ` : `
                    <option value="lectures_only">محاضرات الدكتور فقط (الأساسي)</option>
                    <option value="all">كافة الجلسات (محاضرات + سكاشن + معامل)</option>
                    <option value="sections_labs">السكاشن والمعامل فقط</option>
                `;
                sessionTypeSelect.value = sheetSessionType || "lectures_only";
            }
        }
    }

    const { sessions, rows } = buildCourseMatrix(course);

    // 2. فلتر اختيار المعيد (يظهر للدكتور فقط ويختفي عند المعيد)
    const taWrap = document.getElementById("sheet-ta-wrap");
    const taSel = document.getElementById("sheet-ta-select");
    const taIds = course.taIds || [];
    if (taWrap) {
        taWrap.classList.toggle("d-none", isTA || taIds.length === 0);
    }
    if (!isTA && taSel) {
        taSel.innerHTML = `<option value="ALL">${isEn ? "All Students" : "كل الطلاب"}</option><option value="NONE">${isEn ? "Doctor Students Only" : "طلاب الدكتور (بدون معيد)"}</option>` +
            taIds.map(id => `<option value="${id}">${(course.taNames || {})[id] || (isEn ? "TA" : "معيد")}</option>`).join("");
        taSel.value = sheetTA;
        if (taSel.value !== sheetTA) { sheetTA = "ALL"; taSel.value = "ALL"; }
        taSel.onchange = (e) => { sheetTA = e.target.value; renderCourseSheet(); };
    }

    // 3. اسم المقرر وشارات المجموعات للمعيد
    const mySlots = getStaffSlotsForCourse(course, me.uid);
    const myGroups = [...new Set(mySlots.map(s => s.groupName))];
const grpBadge = isTA && myGroups.length > 0 ? ` [${myGroups.join(" + ")}]` : "";
    const cleanName = (typeof cleanCourseNameForTA === "function") ? cleanCourseNameForTA(course.courseName) : course.courseName;
    const cleanCode = isTA ? cleanCourseCodeForTA(course.courseCode) : course.courseCode;

    document.getElementById("sheet-course-title").innerHTML =
        `<i class="fa-solid fa-table"></i> ${isEn ? 'Attendance Sheet:' : 'كشف حضور مقرر:'} ${escapeHtml(cleanName)} (${escapeHtml(cleanCode)})${grpBadge}`;

    let sheetRoom = course.room || "-";
    if (isTA) {
        const myRooms = [...new Set(mySlots.map(s => s.room).filter(Boolean))];
        sheetRoom = myRooms.length > 0 ? myRooms.join(" / ") : (course.room || "-");
    }

    const semName = isEn ? (CONFIG.semester.name === "الفصل الدراسي الأول 2026/2027" ? "First Semester 2026/2027" : CONFIG.semester.name) : CONFIG.semester.name;
    document.getElementById("sheet-course-subtitle").innerText = isEn
        ? `${semName} — Room: ${sheetRoom} — Students: ${rows.length} — Completed Sessions: ${sessions.length}`
        : `${semName} — القاعة: ${sheetRoom} — الطلاب: ${rows.length} طالب — جلسات مكتملة: ${sessions.length}`;

// 4. شريط توضيح دورة الإنذارات + تنبيه نظام الغياب بالمناداة السريعة بالكيبورد
    const legendEl = document.getElementById("sheet-row-legend-container");
    if (legendEl) {
        legendEl.style.display = "";
        const colorsLegendHtml = isTA ? "" : `<div style="margin-bottom:8px;">` + (isEn
            ? `Row Colors: <span class="legend-dot" style="background:#DCFCE7"></span> Regular <span class="legend-dot" style="background:#FED7AA"></span> Warning 1 Required (4+ Absences) <span class="legend-dot" style="background:#FDBA74"></span> Warning 2 Required (+2 After Warn 1) <span class="legend-dot" style="background:#FECACA"></span> Debarment Required (+2 After Warn 2)`
            : `ألوان الصفوف: <span class="legend-dot" style="background:#DCFCE7"></span> منتظم <span class="legend-dot" style="background:#FED7AA"></span> مطلوب إنذار أول (4 غيابات فأكثر) <span class="legend-dot" style="background:#FDBA74"></span> مطلوب إنذار ثانٍ (+2 غياب بعد اعتماد إنذار 1) <span class="legend-dot" style="background:#FECACA"></span> مطلوب سحب/حرمان (+2 غياب بعد اعتماد إنذار 2)`) + `</div>`;

        const rollCallGuideHtml = `
            <div style="background:#EFF6FF; border:1px solid #BFDBFE; border-inline-start:4px solid var(--muc-primary, #7A0C16); border-radius:8px; padding:8px 12px; color:#1E293B; font-size:12px; font-weight:700; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;">
                <div>
                    <i class="fa-solid fa-keyboard" style="color:var(--muc-primary, #7A0C16); margin-inline-end:6px;"></i>
                    ${isEn
                        ? `<strong>Roll-Call Mode (Keyboard):</strong> Click any student's cell in a lecture column to stand on it — Press <kbd style="background:#16A34A; color:#fff; padding:1px 6px; border-radius:4px; font-family:monospace;">Enter</kbd> to mark <strong>Present (✔)</strong> & move down, or press <kbd style="background:#475569; color:#fff; padding:1px 6px; border-radius:4px; font-family:monospace;">Ctrl</kbd> to leave <strong>Absent (Empty)</strong> & move down.`
                        : `<strong>وضع الغياب بالمناداة (الكيبورد):</strong> اضغط على خانة أي طالب في عمود المحاضرة للوقوف عليها — اضغط <kbd style="background:#16A34A; color:#fff; padding:1px 6px; border-radius:4px; font-family:monospace;">Enter</kbd> لتعليمه <strong>حاضر (✔)</strong> والنزول للتالي، أو اضغط <kbd style="background:#475569; color:#fff; padding:1px 6px; border-radius:4px; font-family:monospace;">Ctrl</kbd> لتركه <strong>غائباً (فارغ)</strong> والنزول للتالي.`}
                </div>
                <span id="rollcall-active-indicator" style="font-size:11.5px; font-weight:800; color:var(--muc-primary, #7A0C16); background:#fff; padding:3px 10px; border-radius:6px; border:1px solid #CBD5E1;">
                    ${isEn ? "Click a cell to start Roll-Call" : "اضغط على أي خانة لبدء المناداة"}
                </span>
            </div>
        `;
        legendEl.innerHTML = colorsLegendHtml + rollCallGuideHtml;
    }

    // 5. بناء رأس الجدول
    let head = `<tr><th>#</th><th>${T("الرقم الجامعي")}</th><th>${T("اسم الطالب")}</th>`;
    sessions.forEach((s, i) => {
        const stType = s.sessionType || (s.hostRole === "ta" ? "section" : "lecture");
        const prefix = isEn 
            ? (stType === "lab" ? "Lab" : (stType === "section" ? "S" : "L"))
            : (stType === "lab" ? "ع" : (stType === "section" ? "س" : "م"));
        const typeTitle = isEn
            ? (stType === "lab" ? "Lab Session" : (stType === "section" ? "Section Session" : "Doctor Lecture"))
            : (stType === "lab" ? "معمل عملي" : (stType === "section" ? "سكشن نظري" : "محاضرة دكتور"));
const isExcused = s.isExcusedSession === true;

// 1. علامة (✔) الخضراء: تظهر فقط في محاضرات الأوفلاين غير المعتمدة
        const isOfflineSession = Boolean(s.qrOffline === true || String(s.id || "").startsWith("off_") || String(s.id || "").startsWith("offline_"));
        const canFinalize = isOfflineSession && !s.finalized;

head += `
            <th title="${typeTitle}" style="${isExcused ? 'background:#EFF6FF; border:1.5px solid #2563EB;' : ''}">
                ${prefix}${s.lectureNumber || i + 1}
                <span class="btn-mark-all-present" data-session-id="${s.id}" data-col-idx="${i}" title="${isEn ? 'Mark All Students Present (✔)' : 'تحضير جميع الطلاب في هذه المحاضرة (✔)'}" style="cursor:pointer; color:#FDE047; margin-inline-start:4px; font-size:11px; font-weight:900;"><i class="fa-solid fa-check-double"></i></span>
                <span class="btn-move-session" data-session-id="${s.id}" data-col-idx="${i}" title="${isEn ? 'Move & Merge Attendance to Another Lecture' : 'نقل ودمج حضور هذه المحاضرة إلى محاضرة أخرى'}" style="cursor:pointer; color:#38BDF8; margin-inline-start:4px; font-size:11px;"><i class="fa-solid fa-arrow-right-arrow-left"></i></span>
                ${canFinalize ? `<span class="btn-finalize-session" data-session-id="${s.id}" title="${isEn ? 'Finalize Offline Absences' : 'اعتماد غياب محاضرة الأوفلاين'}" style="cursor:pointer; color:#22C55E; margin-inline-start:3px; font-size:12px; font-weight:bold;">✔</span>` : ''}
                <span class="btn-delete-session" data-session-id="${s.id}" data-merged-ids="${(s.mergedIds || [s.id]).join(',')}" title="${isEn ? 'Delete Session' : 'حذف هذه الجلسة'}" style="cursor:pointer; color:#EF4444; margin-inline-start:3px; font-size:11px;">✖</span>
                <br><span style="font-size:9px; font-weight:normal; opacity:0.8;">${(s.startedAtDate || "").slice(5)}</span>
            </th>`;
    });
    head += `
        <th class="col-stat">${T("حضور")}</th>
        <th class="col-stat">${T("تأخير")}</th>
        <th class="col-stat">${T("غياب")}</th>
        <th class="col-stat">${T("عذر")}</th>
        <th class="col-stat">${T("النسبة")}</th>
    </tr>`;
    document.querySelector("#table-matrix-sheet thead").innerHTML = head;

    // 6. أحداث رأس الجدول (تحضير الدفعة بالكامل + اعتماد الأوفلاين + حذف الجلسة)
    document.querySelector("#table-matrix-sheet thead").onclick = async (e) => {
        // أ) زر تحضير جميع طلاب العمود بضغطة واحدة (✔✔)
        const markAllBtn = e.target.closest(".btn-mark-all-present");
        if (markAllBtn) {
            const targetSessId = markAllBtn.dataset.sessionId;
            const colIdx = parseInt(markAllBtn.dataset.colIdx, 10);
            const targetSession = sessions.find(x => x.id === targetSessId) || sessions[colIdx];
            if (!targetSession) return;

            const targetRows = (Array.isArray(visible) && visible.length > 0) ? visible : rows;
            const applicableStudents = targetRows
                .filter(r => !r.cells[colIdx] || r.cells[colIdx].status !== "NA")
                .map(r => r.student);

            if (applicableStudents.length === 0) return;

            const ok = await showCustomConfirm({
                title: isEn ? "Mark All Present (✔)" : "تحضير جميع الطلاب (✔)",
                message: isEn
                    ? `Mark all (${applicableStudents.length}) students as Present (✔) in this session?`
                    : `هل تريد تعليم جميع الطلاب (${applicableStudents.length} طالب) كحاضرين (✔) في هذه المحاضرة؟`,
                confirmText: isEn ? "Mark All Present" : "تحضير الكل (✔)",
                cancelText: isEn ? "Cancel" : "إلغاء",
                isDanger: false,
                icon: "fa-check-double",
                iconBg: "#DCFCE7",
                iconColor: "#16A34A"
            });
            if (!ok) return;

            try {
                markAllBtn.style.pointerEvents = "none";
                markAllBtn.innerText = "⏳";

                const nowSec = Math.floor(Date.now() / 1000);
                const existingMap = new Map();
                AppState.records.forEach((rec, idx) => {
                    if (rec && rec.sessionId === targetSessId) {
                        existingMap.set(String(rec.studentId).trim(), idx);
                    }
                });

                const recordsToSave = [];

                applicableStudents.forEach(student => {
                    const cleanSid = String(student.studentId).trim();
                    const recordId = `${targetSessId}_${cleanSid}`;
                    const recPayload = {
                        id: recordId,
                        recordId: recordId,
                        sessionId: targetSessId,
                        studentId: cleanSid,
                        studentName: student.name || cleanSid,
                        courseId: course.id,
                        courseName: course.courseName,
                        lectureNumber: Number(targetSession.lectureNumber || (colIdx + 1)),
                        status: "Present",
                        method: "MANUAL",
                        recordedAt: { seconds: nowSec }
                    };

                    if (existingMap.has(cleanSid)) {
                        AppState.records[existingMap.get(cleanSid)] = recPayload;
                    } else {
                        AppState.records.push(recPayload);
                    }
                    recordsToSave.push(recPayload);
                });

                const fs = AppState.sessions.find(x => x.id === targetSessId);
                if (fs) fs.finalized = true;

                if (AppState.courseDataCache && AppState.courseDataCache[course.id]) {
                    AppState.courseDataCache[course.id].records = AppState.records.filter(r => r.courseId === course.id);
                }

                scheduleOfflineCacheSave();
                renderCourseSheet();
                populateDashboardUI();

                if (navigator.onLine) {
                    const CHUNK = 350;
                    for (let i = 0; i < recordsToSave.length; i += CHUNK) {
                        const chunk = recordsToSave.slice(i, i + CHUNK);
                        const batch = writeBatch(db);
                        chunk.forEach(r => {
                            const ref = doc(db, "attendance_records", r.id);
                            batch.set(ref, {
                                ...r,
                                updatedAt: new Date()
                            }, { merge: true });
                        });
                        await batch.commit();
                    }
                }

                showToast(
                    isEn
                        ? `Marked (${applicableStudents.length}) students as Present!`
                        : `تم تحضير (${applicableStudents.length}) طالب بنجاح!`,
                    "success"
                );
            } catch (err) {
                showToast((isEn ? "Failed: " : "تعذر الحفظ: ") + explainSaveError(err), "danger");
                renderCourseSheet();
            }
            return;
        }
// أ-2) زر نقل ودمج حضور محاضرة إلى محاضرة أخرى وحذف الحالية تلقائياً
        const moveBtn = e.target.closest(".btn-move-session");
        if (moveBtn) {
            const sourceSessId = moveBtn.dataset.sessionId;
            const sourceColIdx = parseInt(moveBtn.dataset.colIdx, 10);
            const sourceSession = sessions.find(x => x.id === sourceSessId) || sessions[sourceColIdx];
            if (!sourceSession) return;

            const otherSessions = sessions.filter(s => s.id !== sourceSession.id);
            if (otherSessions.length === 0) {
                showToast(isEn ? "No other lecture column available to move into." : "لا توجد محاضرة أخرى في الكشف للنقل إليها.", "warning");
                return;
            }

            const srcType = sourceSession.sessionType || (sourceSession.hostRole === "ta" ? "section" : "lecture");
            const srcPrefix = isEn ? (srcType === "lab" ? "Lab" : (srcType === "section" ? "S" : "L")) : (srcType === "lab" ? "ع" : (srcType === "section" ? "س" : "م"));
            const srcLabel = `${srcPrefix}${sourceSession.lectureNumber || (sourceColIdx + 1)} (${(sourceSession.startedAtDate || "").slice(5)})`;

            const sourceIdsSet = new Set(sourceSession.mergedIds || [sourceSession.id]);
            const sourceRecords = AppState.records.filter(r => sourceIdsSet.has(r.sessionId) && r.status !== "Absent");

            let moveModal = document.getElementById("modal-move-lecture-attendance");
            if (!moveModal) {
                moveModal = document.createElement("div");
                moveModal.id = "modal-move-lecture-attendance";
                moveModal.className = "modal-backdrop d-none";
                moveModal.style.cssText = "position:fixed; inset:0; background:rgba(15,23,42,0.75); z-index:2147483646; display:flex; align-items:center; justify-content:center; padding:1rem; backdrop-filter:blur(4px);";
                document.body.appendChild(moveModal);
            }

            const optionsHtml = otherSessions.map((os, idx) => {
                const oType = os.sessionType || (os.hostRole === "ta" ? "section" : "lecture");
                const oPref = isEn ? (oType === "lab" ? "Lab" : (oType === "section" ? "S" : "L")) : (oType === "lab" ? "ع" : (oType === "section" ? "س" : "م"));
                const oIds = new Set(os.mergedIds || [os.id]);
                const oCount = AppState.records.filter(r => oIds.has(r.sessionId) && (r.status === "Present" || r.status === "Late")).length;
                return `<option value="${escapeHtml(os.id)}">${oPref}${os.lectureNumber || idx + 1} (${(os.startedAtDate || "").slice(5)}) — ${oCount} ${isEn ? "Present" : "حاضر"}</option>`;
            }).join("");

            moveModal.dir = isEn ? "ltr" : "rtl";
            moveModal.innerHTML = `
                <div style="background:#fff; color:#0F172A; border-radius:16px; width:100%; max-width:430px; padding:1.5rem; box-shadow:0 25px 50px rgba(0,0,0,0.45); border-top:5px solid #0284C7; text-align:center;">
                    <div style="width:52px; height:52px; border-radius:50%; background:#E0F2FE; color:#0284C7; display:flex; align-items:center; justify-content:center; font-size:1.4rem; margin:0 auto 10px;">
                        <i class="fa-solid fa-arrow-right-arrow-left"></i>
                    </div>
                    <h3 style="margin:0 0 6px; font-size:1.15rem; font-weight:800;">${isEn ? "Move & Merge Lecture Attendance" : "نقل ودمج حضور المحاضرة"}</h3>
                    <p style="font-size:0.84rem; color:#475569; margin-bottom:14px; line-height:1.5;">
                        ${isEn
                            ? `Move <strong>(${sourceRecords.length})</strong> attended student(s) from <strong>${escapeHtml(srcLabel)}</strong> into the selected lecture below, and <strong>delete ${escapeHtml(srcLabel)}</strong> automatically.`
                            : `سيتم نقل ودمج <strong>(${sourceRecords.length})</strong> طالب مسجلين في <strong>${escapeHtml(srcLabel)}</strong> إلى المحاضرة المختارة بالأسفل، و<strong>حذف ${escapeHtml(srcLabel)}</strong> نهائياً.`}
                    </p>
                    <div style="text-align:start; margin-bottom:16px;">
                        <label style="font-size:12px; font-weight:800; display:block; margin-bottom:5px;">${isEn ? "Target Lecture:" : "المحاضرة المنقول إليها:"}</label>
                        <select id="select-move-target-session" class="form-control" style="font-weight:800; height:42px; border:2px solid #0284C7; color:#0F172A; cursor:pointer;">
                            ${optionsHtml}
                        </select>
                    </div>
                    <div style="display:flex; gap:8px;">
                        <button type="button" id="btn-cancel-move-session" class="btn btn-secondary" style="flex:1; font-weight:700;">${isEn ? "Cancel" : "إلغاء"}</button>
                        <button type="button" id="btn-confirm-move-session" class="btn btn-primary" style="flex:1.5; background:#0284C7; border-color:#0284C7; font-weight:800;">
                            <i class="fa-solid fa-check"></i> ${isEn ? "Move & Delete Source" : "نقل ودمج الآن"}
                        </button>
                    </div>
                </div>
            `;
            moveModal.classList.remove("d-none");

            moveModal.querySelector("#btn-cancel-move-session").onclick = () => moveModal.classList.add("d-none");
            moveModal.querySelector("#btn-confirm-move-session").onclick = async () => {
                const targetSessId = moveModal.querySelector("#select-move-target-session").value;
                const targetSession = otherSessions.find(s => s.id === targetSessId);
                if (!targetSession) return;

                const confirmMoveBtn = moveModal.querySelector("#btn-confirm-move-session");
                confirmMoveBtn.disabled = true;
                confirmMoveBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> ${isEn ? "Moving..." : "جاري النقل..."}`;

                try {
                    const ops = [];
                    const nowSec = Math.floor(Date.now() / 1000);
                    const targetLecNum = Number(targetSession.lectureNumber || 1);

                    // 1. إذا كانت المحاضرة المنقول إليها افتراضية (W1/W2)، نثبت مستندها في السحابة
                    if (String(targetSessId).includes("_W")) {
                        ops.push({
                            type: "set",
                            ref: doc(db, "attendance_sessions", targetSessId),
                            data: {
                                sessionId: targetSessId,
                                courseId: course.id,
                                courseName: course.courseName,
                                courseCode: course.courseCode,
                                doctorId: (AppState.currentDoctor && AppState.currentDoctor.uid) || "",
                                hostRole: targetSession.hostRole || "doctor",
                                sessionType: targetSession.sessionType || "lecture",
                                group: targetSession.group || "",
                                room: course.room || "Main Hall",
                                lectureNumber: targetLecNum,
                                startedAtDate: targetSession.startedAtDate || new Date().toLocaleDateString("en-CA"),
                                status: "closed",
                                finalized: true,
                                startTime: Timestamp.now()
                            }
                        });
                        if (!AppState.sessions.some(s => s.id === targetSessId)) {
                            AppState.sessions.push({ ...targetSession, status: "closed", finalized: true });
                        }
                    }

                    // 2. دمج سجلات الطلاب الحاضرين في المحاضرة الهدف وتجهيز مسح سجلاتهم من المحاضرة القديمة
                    let movedCount = 0;
                    sourceRecords.forEach(srcRec => {
                        const sid = String(srcRec.studentId).trim();
                        const newRecId = `${targetSessId}_${sid}`;
                        const existingTargetIdx = AppState.records.findIndex(r => r.sessionId === targetSessId && String(r.studentId).trim() === sid);
                        const existingTarget = existingTargetIdx !== -1 ? AppState.records[existingTargetIdx] : null;

                        // إذا كان الطالب غائباً في المحاضرة الهدف، أو مسجلاً متأخراً وجاء حاضراً، نكتب/نحدّث سجله
                        const shouldWriteTarget = !existingTarget || (existingTarget.status !== "Present" && srcRec.status === "Present");
                        if (shouldWriteTarget) {
                            const mergedRec = {
                                ...srcRec,
                                id: newRecId,
                                recordId: newRecId,
                                sessionId: targetSessId,
                                lectureNumber: targetLecNum,
                                recordedAt: srcRec.recordedAt || { seconds: nowSec }
                            };
                            if (existingTargetIdx !== -1) AppState.records[existingTargetIdx] = mergedRec;
                            else AppState.records.push(mergedRec);

                            ops.push({
                                type: "set",
                                ref: doc(db, "attendance_records", newRecId),
                                data: { ...mergedRec, updatedAt: new Date() }
                            });
                            movedCount++;
                        }

                        // مسح السجل القديم من المحاضرة المنقولة
                        ops.push({ type: "delete", ref: doc(db, "attendance_records", srcRec.id || `${srcRec.sessionId}_${sid}`) });
                    });

// 3. حذف وثيقة المحاضرة المنقولة (وكافة المعرفات المدمجة لها)
                    const allSrcIds = sourceSession.mergedIds || [sourceSession.id];
                    const srcLecNum = Number(sourceSession.lectureNumber || (sourceColIdx + 1));
                    const deletedList = JSON.parse(localStorage.getItem("muc_deleted_sessions") || "[]");
                    allSrcIds.forEach(id => {
                        if (!deletedList.includes(id)) deletedList.push(id);
                        if (!String(id).includes("_W")) {
                            ops.push({ type: "delete", ref: doc(db, "attendance_sessions", id) });
                        }
                    });
                    localStorage.setItem("muc_deleted_sessions", JSON.stringify(deletedList));

                    // 3-ب. إعادة ترقيم المحاضرات اللاحقة تلقائياً (8 -> 7، 9 -> 8...)
                    const validCIdsForShift = course.subCourseIds || [course.id];
                    const shiftedSessMap = new Map();
                    AppState.sessions.forEach(s => {
                        if (!validCIdsForShift.includes(s.courseId)) return;
                        if (allSrcIds.includes(s.id) || allSrcIds.includes(s.sessionId)) return;
                        if (String(s.id).includes("_W")) return;

                        const sType = s.sessionType || (s.hostRole === "ta" ? "section" : "lecture");
                        if (sType !== srcType) return;
                        if (isTA && normalizeGroup(s.group).toLowerCase() !== normalizeGroup(sourceSession.group).toLowerCase()) return;

                        const curNum = Number(s.lectureNumber || 0);
                        if (curNum > srcLecNum) {
                            const nextNum = curNum - 1;
                            s.lectureNumber = nextNum;
                            shiftedSessMap.set(s.id, nextNum);
                            ops.push({
                                type: "set",
                                ref: doc(db, "attendance_sessions", s.id),
                                data: { lectureNumber: nextNum }
                            });
                        }
                    });

                    if (shiftedSessMap.size > 0) {
                        AppState.records.forEach(r => {
                            if (shiftedSessMap.has(r.sessionId)) {
                                const nextNum = shiftedSessMap.get(r.sessionId);
                                r.lectureNumber = nextNum;
                                ops.push({
                                    type: "set",
                                    ref: doc(db, "attendance_records", r.id || `${r.sessionId}_${r.studentId}`),
                                    data: { lectureNumber: nextNum }
                                });
                            }
                        });
                    }

                    // 4. تنفيذ كل العمليات على دفعات آمنة في فايربيز

                    if (navigator.onLine && ops.length > 0) {
                        const CHUNK = 350;
                        for (let k = 0; k < ops.length; k += CHUNK) {
                            const chunk = ops.slice(k, k + CHUNK);
                            const batch = writeBatch(db);
                            chunk.forEach(op => {
                                if (op.type === "delete") batch.delete(op.ref);
                                else batch.set(op.ref, op.data, { merge: true });
                            });
                            await batch.commit();
                        }
                    }

                    // 5. تحديث الذاكرة والكاش المحلي فوراً لإخفاء المحاضرة المنقولة وإظهار الطلاب في المحاضرة الجديدة
                    AppState.sessions = AppState.sessions.filter(s => !allSrcIds.includes(s.id) && !allSrcIds.includes(s.sessionId));
                    AppState.records = AppState.records.filter(r => !allSrcIds.includes(r.sessionId));

                    const validCIds = course.subCourseIds || [course.id];
                    if (AppState.courseDataCache && AppState.courseDataCache[course.id]) {
                        AppState.courseDataCache[course.id] = {
                            sessions: AppState.sessions.filter(s => validCIds.includes(s.courseId)),
                            records: AppState.records.filter(r => validCIds.includes(r.courseId)),
                            loadedAt: Date.now()
                        };
                        try { localStorage.setItem(`muc_crs_cache_${course.id}`, JSON.stringify(AppState.courseDataCache[course.id])); } catch (_) {}
                    }

                    scheduleOfflineCacheSave();
                    moveModal.classList.add("d-none");
                    renderCourseSheet();
                    populateDashboardUI();

                    showToast(
                        isEn
                            ? `✅ Merged (${sourceRecords.length}) students into ${srcPrefix}${targetLecNum} and removed ${srcLabel}!`
                            : `✅ تم نقل ودمج (${sourceRecords.length}) طالب إلى ${srcPrefix}${targetLecNum} وحذف ${srcLabel} بنجاح!`,
                        "success"
                    );
                } catch (err) {
                    showToast((isEn ? "Move failed: " : "فشل النقل: ") + explainSaveError(err), "danger");
                    confirmMoveBtn.disabled = false;
                    confirmMoveBtn.innerHTML = `<i class="fa-solid fa-check"></i> ${isEn ? "Move & Delete Source" : "نقل ودمج الآن"}`;
                }
            };
            return;
        }

        // ب) زر اعتماد غياب محاضرة الأوفلاين فقط (✔)
        const finBtn = e.target.closest(".btn-finalize-session");
        if (finBtn) {
            const ok = await showCustomConfirm({
                title: isEn ? "Finalize Absences" : "اعتماد الغياب",
                message: isEn ? "Students without a synced record will be marked absent. Continue?" : "الطلاب الذين لم يُسجل حضورهم سيتم تحويلهم لغياب فعلي. هل تريد المتابعة؟",
                confirmText: isEn ? "Finalize" : "اعتماد",
                cancelText: isEn ? "Cancel" : "إلغاء",
                isDanger: false,
                icon: "fa-clipboard-check",
                iconBg: "#DCFCE7",
                iconColor: "#16A34A"
            });
            if (!ok) return;
            try {
                const targetSessId = finBtn.dataset.sessionId;
                const fs = AppState.sessions.find(x => x.id === targetSessId);
                if (fs) fs.finalized = true;
                scheduleOfflineCacheSave();

                const oq = JSON.parse(localStorage.getItem("muc_offline_queue") || "[]");
                oq.forEach(item => {
                    if (item.id === targetSessId) item.finalized = true;
                });
                localStorage.setItem("muc_offline_queue", JSON.stringify(oq));

                if (navigator.onLine) {
                    await setDoc(doc(db, "attendance_sessions", targetSessId), { finalized: true }, { merge: true });
                }
                renderCourseSheet();
                populateDashboardUI();
                showToast(isEn ? "Absences finalized successfully." : "تم اعتماد المحاضرة وتثبيت الغياب بنجاح.", "success");
            } catch (err) {
                showToast((isEn ? "Failed: " : "فشل الاعتماد: ") + err.message, "danger");
            }
            return;
        }



const delBtn = e.target.closest(".btn-delete-session");
    if (!delBtn) return;
    const sessId = delBtn.dataset.sessionId;

    const isConfirmed = await showCustomConfirm({
        title: isEn ? "Delete Session Permanently" : "حذف الجلسة نهائياً من الجذور",
        message: isEn 
            ? "This session, its records, and offline queue entries will be permanently erased from cloud and local storage. Continue?" 
            : "سيتم مسح هذه المحاضرة وجميع سجلاتها وطابور الأوفلاين نهائياً من السيرفر والجهاز ولن تعود مجدداً. هل تريد المتابعة؟",
        confirmText: isEn ? "Delete Permanently" : "حذف نهائي",
        cancelText: isEn ? "Cancel" : "إلغاء",
        isDanger: true
    });

    if (!isConfirmed) return;

    try {
delBtn.style.pointerEvents = "none";
        delBtn.innerText = "⏳";

        const allIdsToDelete = (delBtn.dataset.mergedIds || sessId || "").split(",").filter(Boolean);

        // 1. تسجيل كافة المعرفات المدمجة في القائمة السوداء الدائمة
        const deletedList = JSON.parse(localStorage.getItem("muc_deleted_sessions") || "[]");
        allIdsToDelete.forEach(id => {
            if (!deletedList.includes(id)) deletedList.push(id);
        });
        localStorage.setItem("muc_deleted_sessions", JSON.stringify(deletedList));

        // 2. مسح الجلسات المدمجة من طابور الأوفلاين
        const currentQueue = JSON.parse(localStorage.getItem("muc_offline_queue") || "[]");
        const filteredQueue = currentQueue.filter(q => !allIdsToDelete.includes(q.id) && !allIdsToDelete.includes(q.sessionId));
        localStorage.setItem("muc_offline_queue", JSON.stringify(filteredQueue));

        // 3. حذف الجلسات وسجلاتها من Firestore
        if (navigator.onLine) {
            for (const id of allIdsToDelete) {
                try { await deleteLectureSessionCascade(id); } catch(e) {}
            }
        }

        // 4. تطهير الجلسات المدمجة من الذاكرة الحية والكاش
        AppState.sessions = (AppState.sessions || []).filter(s => !allIdsToDelete.includes(s.id) && !allIdsToDelete.includes(s.sessionId));
        AppState.records = (AppState.records || []).filter(r => !allIdsToDelete.includes(r.sessionId));

        // تطهير كاش المقرر المفتوح لمنع استرجاعها عند التنقل
        if (AppState.courseDataCache && AppState.courseDataCache[course.id]) {
            delete AppState.courseDataCache[course.id];
        }

localStorage.setItem("muc_offline_sessions", JSON.stringify(AppState.sessions));
        localStorage.setItem("muc_offline_records", JSON.stringify(AppState.records));

        renderCourseSheet();
        populateDashboardUI();
        showToast(isEn ? "Session permanently deleted from database." : "تم حذف المحاضرة وتطهيرها من السيرفر والجهاز بنجاح.", "success");
    } catch (err) {
        showToast((isEn ? "Error: " : "فشل الحذف: ") + err.message, "danger");
        delBtn.style.pointerEvents = "";
        delBtn.innerText = "✖";
    }
};

// إخفاء أزرار الإنذارات الأربعة عن المعيد وإظهارها للدكتور فقط
    const btnAllFilter = document.getElementById("filter-sheet-all");
    const btnWarnFilter = document.getElementById("filter-sheet-warn1");
    const btnWarn2Filter = document.getElementById("filter-sheet-warn2");
    const btnBannedFilter = document.getElementById("filter-sheet-banned");

    [btnAllFilter, btnWarnFilter, btnWarn2Filter, btnBannedFilter].forEach(btn => {
        if (btn) btn.style.display = isTA ? "none" : "";
    });

    // تحديث أرقام العدادات على الأزرار
    const countAll = rows.length;
const countWarn1 = rows.filter(r => standingOf(r.absent, r.student.studentId, course.id) === "WARN1").length;
const countWarn2 = rows.filter(r => standingOf(r.absent, r.student.studentId, course.id) === "WARN2").length;
const countBanned = rows.filter(r => standingOf(r.absent, r.student.studentId, course.id) === "BANNED").length;

    const elCountAll = document.getElementById("sheet-count-all");
    const elCountWarn1 = document.getElementById("sheet-count-warn1");
    const elCountWarn2 = document.getElementById("sheet-count-warn2");
    const elCountBanned = document.getElementById("sheet-count-banned");

    if (elCountAll) elCountAll.innerText = countAll;
    if (elCountWarn1) elCountWarn1.innerText = countWarn1;
    if (elCountWarn2) elCountWarn2.innerText = countWarn2;
    if (elCountBanned) elCountBanned.innerText = countBanned;

    // إخفاء زر خطابات الشؤون الرسمية عن المعيد
    const warningLettersBtn = document.querySelector("#view-sheet button[onclick*='generateOfficialWarningLetter']") || 
                              document.querySelector("#view-sheet .btn-official-warning") ||
                              Array.from(document.querySelectorAll("#view-sheet button")).find(b => b.innerText.includes("خطابات الشؤون") || b.innerText.includes("Official Warning"));
    if (warningLettersBtn) warningLettersBtn.style.display = isTA ? "none" : "";

    // 8. إنشاء قائمة اختيار مجموعات المعيد في كشف الحضور (All My Groups + Comp 1 + Comp 4 + Comp 8)
    let taGroupWrap = document.getElementById("sheet-ta-group-filter-wrap");
    if (isTA) {
        if (!taGroupWrap) {
            const filtersBar = document.querySelector("#view-sheet .filters-bar");
            if (filtersBar) {
                taGroupWrap = document.createElement("div");
                taGroupWrap.id = "sheet-ta-group-filter-wrap";
                taGroupWrap.className = "filter-item";
                taGroupWrap.innerHTML = `<select id="sheet-ta-group-select" class="form-control" style="font-weight:700; min-width:175px; cursor:pointer;"></select>`;
                const searchBox = document.getElementById("sheet-search")?.parentElement;
                if (searchBox) filtersBar.insertBefore(taGroupWrap, searchBox);
                else filtersBar.appendChild(taGroupWrap);
            }
        }
const taGroupSelect = document.getElementById("sheet-ta-group-select");
        if (taGroupSelect) {
            const myUniqueGroups = [...new Set(mySlots.map(s => s.groupName.trim()))];

            // إلغاء خيار (الكل) نهائياً: التثبيت على المجموعة المختارة أو أول مجموعة تلقائياً
            if (!window._selectedSheetGroup || window._selectedSheetGroup === "ALL" || !myUniqueGroups.includes(window._selectedSheetGroup)) {
                window._selectedSheetGroup = myUniqueGroups[0] || "";
            }

// احتساب طلاب كل مجموعة بدقة من قاعدة البيانات
            taGroupSelect.innerHTML = myUniqueGroups.map(g => {
                const cnt = isFullCohortGroup(g)
                    ? AppState.students.filter(s => isStudentInCourse(s, course)).length
                    : AppState.students.filter(s => {
                        if (!isStudentInCourse(s, course)) return false;
                        const sec = getStudentCourseSection(s, course);
                        const stdG = typeof sec === "object" ? (sec?.group || sec?.groupName) : sec;
                        return String(stdG || "").trim().toLowerCase() === g.toLowerCase();
                    }).length;
                return `<option value="${g}">${g} (${cnt})</option>`;
            }).join("");

            taGroupSelect.value = window._selectedSheetGroup;
            taGroupSelect.onchange = (e) => {
                window._selectedSheetGroup = e.target.value;
                renderCourseSheet();
            };
        }
    } else if (taGroupWrap) {
        taGroupWrap.remove();
    }

    // 9. تصفية الطلاب المعروضين
    const q = (sheetSearch || "").toLowerCase().trim();
    const chosenGrp = window._selectedSheetGroup || "ALL";

    const visible = rows.filter(r => {
        if (isTA && chosenGrp !== "ALL" && !isFullCohortGroup(chosenGrp)) {
            const sec = getStudentCourseSection(r.student, course);
            const stdG = typeof sec === "object" ? (sec?.group || sec?.groupName) : sec;
            if (String(stdG || "").trim().toLowerCase() !== chosenGrp.toLowerCase()) return false;
        }

        // تصفية الدكتور لاختيار معيد معين
        if (!isTA && sheetTA !== "ALL") {
            const sec = (r.student.sections || {})[course.id];
            const studentTaId = typeof sec === "string" ? sec : (sec ? sec.taId : "");
            if (sheetTA === "NONE" && studentTaId) return false;
            if (sheetTA !== "NONE" && studentTaId !== sheetTA) return false;
        }

const stdStanding = standingOf(r.absent, r.student.studentId, course.id);
if (sheetFilter === "WARN1" && stdStanding !== "WARN1") return false;
if (sheetFilter === "WARN2" && stdStanding !== "WARN2") return false;
if (sheetFilter === "BANNED" && stdStanding !== "BANNED") return false;

        if (q && !(String(r.student.studentId).includes(q) || String(r.student.name || "").toLowerCase().includes(q))) return false;
        return true;
    });

    // 10. الترتيب
    visible.sort((a, b) => {
        if (sheetSortMode === "id_asc") return String(a.student.studentId).localeCompare(String(b.student.studentId));
        if (sheetSortMode === "id_desc") return String(b.student.studentId).localeCompare(String(a.student.studentId));
        if (sheetSortMode === "name_asc") return (a.student.name || "").localeCompare(b.student.name || "", undefined, { numeric: true, sensitivity: 'base' });
        if (sheetSortMode === "name_desc") return (b.student.name || "").localeCompare(a.student.name || "", undefined, { numeric: true, sensitivity: 'base' });
        if (sheetSortMode === "absent_desc") return b.absent - a.absent;
        if (sheetSortMode === "absent_asc") return a.absent - b.absent;
        return 0;
    });

    // 11. رسم جدول الطلاب
    const isEnMode = getLang() === "en";
    const SYMBOL = { 
        Present: ["✔", "cell-present"], 
        Late: [isEnMode ? "L" : "ت", "cell-late"], 
        Excused: [isEnMode ? "E" : "ع", "cell-excused"], 
        Absent: ["", "cell-absent"], 
        NA: ["–", "cell-na"],
        Pending: ["⏳", "cell-pending"]
    };

    const tbody = document.querySelector("#table-matrix-sheet tbody");
    tbody.innerHTML = "";

    if (!visible.length) {
        tbody.innerHTML = `<tr><td colspan="${sessions.length + 9}" style="padding:1.5rem; text-align:center;">${isEn ? 'No students match this filter.' : 'لا يوجد طلاب ينطبق عليهم هذا الفلتر.'}</td></tr>`;
        return;
    }

    visible.forEach((r, i) => {
        const safeStdId = escapeHtml(r.student.studentId);
        const safeStdName = escapeHtml(r.student.name);

let cells = "";
        r.cells.forEach(c => {
            const cellStatus = c.status || "Absent";
            const [sym, cls] = SYMBOL[cellStatus] || SYMBOL.Absent;
            if (cellStatus === "NA") {
                cells += `<td class="${cls}" style="background:#F8FAFC; color:#94A3B8; cursor:not-allowed;" title="${isEn ? 'Not applicable to this student group' : 'جلسة خاصة بمجموعة أخرى'}">${sym}</td>`;
            } else {
                cells += `<td class="matrix-cell ${cls}" style="${cellStatus === "Pending" ? "background:#FEF3C7;" : ""}" data-session="${escapeHtml(c.session.id)}" data-student="${safeStdId}">${sym}</td>`;
            }
        });

        const bonus = (typeof getStudentBonus === "function") ? getStudentBonus(course.id, r.student.studentId) : 0;
        const bonusHtml = bonus > 0 
            ? ` <span class="bonus-badge" style="color:#C59B27; font-weight:800; font-size:11px; margin-inline-start:4px;" title="درجات بونص إضافية">(+${bonus})</span>` 
            : "";

// حساب الموقف الأكاديمي الحقيقي للطالب (هل سُلم له إنذار أم مطلوب اعتماده الآن؟)
        const detailedState = getStudentStandingDetailed(r.student.studentId, r.absent, course.id);

        let actionBtnHtml = "";
        let docTypeToPrint = "FIRST_WARNING";

        if (!isTA) {
            if (detailedState === "WARN1_REQ") {
                // مطلوب إنذار 1: يظهر زر الاعتماد المباشر فوراً!
                docTypeToPrint = "FIRST_WARNING";
                actionBtnHtml = `
                    <button type="button" class="btn-quick-issue-warn" data-sid="${safeStdId}" data-sname="${safeStdName}" data-abs="${r.absent}" data-type="FIRST_WARNING" style="border:none; background:#DC2626; color:#fff; cursor:pointer; font-size:10px; margin-inline-start:6px; padding:2px 7px; border-radius:4px; font-weight:800;" title="اعتماد وتسليم إنذار 1 للبدء في عد غيابات المرحلة التالية">
                        <i class="fa-solid fa-check"></i> ${isEn ? "Issue Warn 1" : "اعتماد إنذار 1"}
                    </button>
                    <button type="button" class="btn-print-parent" data-sid="${safeStdId}" data-wtype="FIRST_WARNING" style="border:none; background:#FEE2E2; color:#DC2626; cursor:pointer; font-size:10px; margin-inline-start:4px; padding:2px 6px; border-radius:4px; font-weight:800;">
                        <i class="fa-solid fa-file-lines"></i> ${isEn ? "Document" : "وثيقة"}
                    </button>
                `;
            } else if (detailedState === "WARN2_REQ") {
                // مطلوب إنذار 2: بعد غيابين من اعتماد إنذار 1
                docTypeToPrint = "SECOND_WARNING";
                actionBtnHtml = `
                    <button type="button" class="btn-quick-issue-warn" data-sid="${safeStdId}" data-sname="${safeStdName}" data-abs="${r.absent}" data-type="SECOND_WARNING" style="border:none; background:#EA580C; color:#fff; cursor:pointer; font-size:10px; margin-inline-start:6px; padding:2px 7px; border-radius:4px; font-weight:800;">
                        <i class="fa-solid fa-check"></i> ${isEn ? "Issue Warn 2" : "اعتماد إنذار 2"}
                    </button>
                    <button type="button" class="btn-print-parent" data-sid="${safeStdId}" data-wtype="SECOND_WARNING" style="border:none; background:#FFEDD5; color:#C2410C; cursor:pointer; font-size:10px; margin-inline-start:4px; padding:2px 6px; border-radius:4px; font-weight:800;">
                        <i class="fa-solid fa-file-lines"></i> ${isEn ? "Document" : "وثيقة"}
                    </button>
                `;
            } else if (detailedState === "BAN_REQ" || detailedState === "BANNED") {
                // مطلوب سحب وحرمان
                docTypeToPrint = "FINAL_WARNING";
                actionBtnHtml = `
                    <button type="button" class="btn-quick-issue-warn" data-sid="${safeStdId}" data-sname="${safeStdName}" data-abs="${r.absent}" data-type="FINAL_WARNING" style="border:none; background:#7F1D1D; color:#fff; cursor:pointer; font-size:10px; margin-inline-start:6px; padding:2px 7px; border-radius:4px; font-weight:800;">
                        <i class="fa-solid fa-gavel"></i> ${isEn ? "Debar" : "اعتماد الحرمان"}
                    </button>
                    <button type="button" class="btn-print-parent" data-sid="${safeStdId}" data-wtype="FINAL_WARNING" style="border:none; background:#FEE2E2; color:#DC2626; cursor:pointer; font-size:10px; margin-inline-start:4px; padding:2px 6px; border-radius:4px; font-weight:800;">
                        <i class="fa-solid fa-file-lines"></i> ${isEn ? "Document" : "وثيقة"}
                    </button>
                `;
            } else if (detailedState === "WARN1_SERVED") {
                // تم اعتماد إنذار 1 وهو الآن في مرحلة السماح
                actionBtnHtml = `
                    <span class="badge" style="background:#FEF3C7; color:#B45309; font-size:9.5px; padding:2px 5px; margin-inline-start:4px;">${isEn ? "Warn 1 Served" : "إنذار 1 معتمد"}</span>
                    <button type="button" class="btn-print-parent" data-sid="${safeStdId}" data-wtype="FIRST_WARNING" style="border:none; background:#F1F5F9; color:#475569; cursor:pointer; font-size:10px; padding:2px 5px; border-radius:4px; font-weight:700;">
                        <i class="fa-solid fa-file-lines"></i>
                    </button>
                `;
            } else if (detailedState === "WARN2_SERVED") {
                actionBtnHtml = `
                    <span class="badge" style="background:#FFEDD5; color:#C2410C; font-size:9.5px; padding:2px 5px; margin-inline-start:4px;">${isEn ? "Warn 2 Served" : "إنذار 2 معتمد"}</span>
                    <button type="button" class="btn-print-parent" data-sid="${safeStdId}" data-wtype="SECOND_WARNING" style="border:none; background:#F1F5F9; color:#475569; cursor:pointer; font-size:10px; padding:2px 5px; border-radius:4px; font-weight:700;">
                        <i class="fa-solid fa-file-lines"></i>
                    </button>
                `;
            }
        }

const isPhoneBound = Boolean(window._boundPhoneStudentIds && window._boundPhoneStudentIds.has(String(r.student.studentId).trim()));
const unlockPhoneBtnHtml = !isTA ? `
            <button type="button" class="btn-unlock-student-phone" data-sid="${safeStdId}" data-sname="${safeStdName}" style="${isPhoneBound ? 'border:1.5px solid #16A34A; background:#DCFCE7; color:#15803D;' : 'border:1px solid #CBD5E1; background:#F1F5F9; color:#64748B; opacity:0.8;'} cursor:pointer; font-size:10px; padding:2px 6px; border-radius:4px; font-weight:800; display:inline-flex; align-items:center; gap:3px; flex-shrink:0;" title="${isPhoneBound ? (isEn ? 'Phone Registered & Bound (Click to unbind)' : 'مسجل بهاتفه بالفعل — اضغط لفك الربط') : (isEn ? 'Not registered with phone yet' : 'لم يسجل بهاتفه بعد')}">
                <i class="fa-solid fa-mobile-screen-button"></i>
                <i class="fa-solid ${isPhoneBound ? 'fa-lock' : 'fa-unlock-keyhole'}" style="font-size:9px;"></i>
            </button>
        ` : "";

        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td style="width:38px; text-align:center;">${i + 1}</td>
            <td style="width:105px; text-align:center;"><strong style="font-family:monospace;">${safeStdId}</strong></td>
            <td class="col-student-name" style="text-align:start;">
                <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; width:100%;">
                    <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap; flex:1; min-width:0;" title="${safeStdName}">${safeStdName}${bonusHtml}</span>
                    <div style="display:inline-flex; align-items:center; gap:4px; flex-shrink:0;">
                        ${unlockPhoneBtnHtml}
                        ${actionBtnHtml}
                    </div>
                </div>
            </td>
            ${cells}
            <td class="col-stat" style="font-weight:700; color:#16A34A;">${r.present}</td>
            <td class="col-stat" style="font-weight:700; color:#D97706;">${r.late}</td>
            <td class="col-stat" style="font-weight:700; color:#DC2626;">${r.absent}</td>
            <td class="col-stat" style="font-weight:700; color:#2563EB;">${r.excused}</td>
            <td class="col-stat" style="font-weight:800;">${r.rate === null ? "-" : r.rate.toFixed(0) + "%"}</td>
        `;

// تلوين خلفية الصف: للمعيد أخضر دائماً، ويتحول لأحمر فقط إذا غاب الطالب 4 سكاشن فأكثر
        let rowBg = "#DCFCE7";
        if (isTA) {
            rowBg = (r.absent >= 4) ? "#FECACA" : "#DCFCE7";
        } else {
            if (detailedState === "BAN_REQ" || detailedState === "BANNED") rowBg = "#FECACA";
            else if (detailedState === "WARN2_REQ") rowBg = "#FDBA74";
            else if (detailedState === "WARN1_REQ") rowBg = "#FED7AA";
            else if (detailedState === "WARN1_SERVED" || detailedState === "WARN2_SERVED") rowBg = "#DCFCE7";
        }

        tr.style.setProperty("background-color", rowBg, "important");
        tr.querySelectorAll("td").forEach(td => {
            td.style.setProperty("background-color", rowBg, "important");
        });

tbody.appendChild(tr);
    });

    if (!window.syncStudentPhoneLockBadges) {
        window._boundPhoneStudentIds = window._boundPhoneStudentIds || new Set();
        let _devicesListenerActive = false;
window.syncStudentPhoneLockBadges = function () {
            const nowMs = Date.now();
            const CACHE_KEY = "muc_bound_phones_v1";
            const LOCK_TTL = 6 * 60 * 60 * 1000; // كاش 6 ساعات
            if (!window._boundPhoneLastFetch) {
                try {
                    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) || "null");
                    if (cached && Array.isArray(cached.ids) && (nowMs - cached.ts) < LOCK_TTL) {
                        window._boundPhoneStudentIds = new Set(cached.ids);
                        window._boundPhoneLastFetch = cached.ts;
                    }
                } catch (_) {}
            }

            const shouldFetch = !_devicesListenerActive && navigator.onLine && (!window._boundPhoneLastFetch || (nowMs - window._boundPhoneLastFetch > LOCK_TTL));
            if (shouldFetch) {
                _devicesListenerActive = true;
                window._boundPhoneLastFetch = nowMs;
                // قراءة واحدة فقط من meta/locks_bundle بدلاً من 600+ قراءة
                getDoc(doc(db, "meta", "locks_bundle")).then((bSnap) => {
                    const ids = (bSnap.exists() && Array.isArray(bSnap.data().boundIds)) ? bSnap.data().boundIds : [];
                    window._boundPhoneStudentIds = new Set(ids.map(x => String(x).trim()));
                    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), ids: [...window._boundPhoneStudentIds] })); } catch (_) {}
                    _devicesListenerActive = false;
                    window.syncStudentPhoneLockBadges();
                }).catch(() => {
                    _devicesListenerActive = false;
                });
            }

            const sheetBody = document.querySelector("#table-matrix-sheet tbody");
            if (!sheetBody) return;

            const isEnMode = getLang() === "en";
            const boundSet = window._boundPhoneStudentIds || new Set();
            let regCount = 0;
            let unregCount = 0;

            sheetBody.querySelectorAll(".btn-unlock-student-phone").forEach((btn) => {
                const sid = String(btn.dataset.sid || "").trim();
                const isBound = boundSet.has(sid);
                if (isBound) regCount++;
                else unregCount++;

                const lockIcon = btn.querySelectorAll("i")[1];
                if (isBound) {
                    btn.style.setProperty("background", "#DCFCE7", "important");
                    btn.style.setProperty("color", "#15803D", "important");
                    btn.style.setProperty("border", "1.5px solid #16A34A", "important");
                    btn.style.setProperty("opacity", "1", "important");
                    btn.title = isEnMode ? "Phone Registered & Bound (Click to unbind)" : "مسجل بهاتفه بالفعل — اضغط لفك الربط";
                    if (lockIcon) lockIcon.className = "fa-solid fa-lock";
                } else {
                    btn.style.setProperty("background", "#F1F5F9", "important");
                    btn.style.setProperty("color", "#64748B", "important");
                    btn.style.setProperty("border", "1px solid #CBD5E1", "important");
                    btn.style.setProperty("opacity", "0.8", "important");
                    btn.title = isEnMode ? "Not registered with phone yet" : "لم يسجل بهاتفه بعد";
                    if (lockIcon) lockIcon.className = "fa-solid fa-unlock-keyhole";
                }
            });

            const legendBox = document.getElementById("sheet-row-legend-container");
            if (legendBox && (regCount + unregCount) > 0) {
                let bar = document.getElementById("phone-lock-legend-bar");
                if (!bar) {
                    bar = document.createElement("div");
                    bar.id = "phone-lock-legend-bar";
                    bar.style.cssText = "margin-bottom:6px; font-size:11.5px; font-weight:700; display:flex; align-items:center; gap:10px; flex-wrap:wrap;";
                    legendBox.insertBefore(bar, legendBox.firstChild);
                }
                bar.innerHTML = isEnMode
                    ? `<span>Phone Binding Status:</span>
                       <span style="display:inline-flex; align-items:center; gap:4px; background:#DCFCE7; color:#15803D; border:1px solid #16A34A; padding:1px 8px; border-radius:6px;">
                           <i class="fa-solid fa-mobile-screen-button"></i><i class="fa-solid fa-lock"></i> Registered (${regCount})
                       </span>
                       <span style="display:inline-flex; align-items:center; gap:4px; background:#F1F5F9; color:#64748B; border:1px solid #CBD5E1; padding:1px 8px; border-radius:6px;">
                           <i class="fa-solid fa-mobile-screen-button"></i><i class="fa-solid fa-unlock-keyhole"></i> Not Registered (${unregCount})
                       </span>`
                    : `<span>حالة تسجيل الهواتف:</span>
                       <span style="display:inline-flex; align-items:center; gap:4px; background:#DCFCE7; color:#15803D; border:1px solid #16A34A; padding:1px 8px; border-radius:6px;">
                           <i class="fa-solid fa-mobile-screen-button"></i><i class="fa-solid fa-lock"></i> مسجل بهاتفه (${regCount})
                       </span>
                       <span style="display:inline-flex; align-items:center; gap:4px; background:#F1F5F9; color:#64748B; border:1px solid #CBD5E1; padding:1px 8px; border-radius:6px;">
                           <i class="fa-solid fa-mobile-screen-button"></i><i class="fa-solid fa-unlock-keyhole"></i> لم يسجل بعد (${unregCount})
                       </span>`;
            }
        };
    }

    if (!isTA) {
        window.syncStudentPhoneLockBadges();
    }

// 12. حدث النقر على خلايا الجدول (لتسجيل الحضور وتعديله وفك قفل الهاتف)
    tbody.onclick = async (e) => {
        // 🔓 معالج فك ربط هاتف الطالب مباشرة بيد الدكتور
        const unlockPhoneBtn = e.target.closest(".btn-unlock-student-phone");
        if (unlockPhoneBtn) {
            e.stopPropagation();
            const sid = unlockPhoneBtn.dataset.sid;
            const sname = unlockPhoneBtn.dataset.sname;

            const confirmed = await showCustomConfirm({
                title: isEn ? "Reset Student Phone Lock" : "فك ربط هاتف الطالب",
                message: isEn
                    ? `Do you want to unbind the mobile phone linked to student:\n${sname} (${sid})?\n\nThe student will be able to log in and bind their phone again immediately.`
                    : `هل تريد فك ربط الهاتف المسجل للطالب:\n${sname} (${sid})؟\n\nسيتم مسح قفل الهاتف السحابي فوراً ليتمكن الطالب من الدخول والتسجيل من هاتفه من جديد.`,
                confirmText: isEn ? "Unbind Phone Now" : "فك ربط الهاتف الآن",
                cancelText: isEn ? "Cancel" : "إلغاء",
                isDanger: false,
                icon: "fa-unlock-keyhole",
                iconBg: "#EFF6FF",
                iconColor: "#0284C7"
            });

            if (!confirmed) return;

            const origHtml = unlockPhoneBtn.innerHTML;
            unlockPhoneBtn.disabled = true;
            unlockPhoneBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i>`;

            try {
                // MUC_D1_DEVICE_LOCKS_V153: Unlock directly in Cloudflare D1 student_device_locks
                const jwt = localStorage.getItem("muc_csai_jwt") || sessionStorage.getItem("muc_csai_jwt") || "";
                const res = await fetch(`${CONFIG.apiBaseUrl}/api/lms/device-locks/${encodeURIComponent(String(sid).trim())}`, {
                    method: "DELETE",
                    headers: jwt ? { Authorization: `Bearer ${jwt}` } : {}
                });
                if (!res.ok) {
                    const errData = await res.json().catch(() => ({}));
                    throw new Error(errData.error || "Failed to unlock device");
                }
                deleteDoc(doc(db, "attendance_devices", `id_lock_${sid}`)).catch(() => {});
                try {
                    window._boundPhoneStudentIds?.delete(String(sid));
                    localStorage.setItem("muc_bound_phones_v1", JSON.stringify({ ts: Date.now(), ids: [...(window._boundPhoneStudentIds || [])] }));
                    window.syncStudentPhoneLockBadges?.();
                } catch (_) {}
                unlockPhoneBtn.style.background = "#DCFCE7";
                unlockPhoneBtn.style.color = "#15803D";
                unlockPhoneBtn.style.borderColor = "#86EFAC";
                unlockPhoneBtn.innerHTML = `<i class="fa-solid fa-check"></i>`;

                showToast(
                    isEn
                        ? `✅ Phone lock reset for (${sname}). Student can log in now!`
                        : `✅ تم فك ربط هاتف الطالب (${sname}) بنجاح! يمكنه التسجيل الآن.`,
                    "success"
                );

                setTimeout(() => {
                    unlockPhoneBtn.disabled = false;
                    unlockPhoneBtn.style.background = "#EFF6FF";
                    unlockPhoneBtn.style.color = "#0284C7";
                    unlockPhoneBtn.style.borderColor = "#BAE6FD";
                    unlockPhoneBtn.innerHTML = origHtml;
                }, 2500);
            } catch (err) {
                showToast((isEn ? "Failed to unbind phone: " : "تعذر فك ربط الهاتف: ") + err.message, "danger");
                unlockPhoneBtn.disabled = false;
                unlockPhoneBtn.innerHTML = origHtml;
            }
            return;
        }

		// معالج اعتماد وتسليم الإنذار المباشر بنقرة زرار واحدة من داخل كشف الحضور
        const issueWarnBtn = e.target.closest(".btn-quick-issue-warn");
        if (issueWarnBtn) {
            e.stopPropagation();
            const sid = issueWarnBtn.dataset.sid;
            const sname = issueWarnBtn.dataset.sname;
            const wtype = issueWarnBtn.dataset.type;
            const curAbs = parseInt(issueWarnBtn.dataset.abs, 10) || 4;

            const typeLabel = wtype === "FIRST_WARNING" 
                ? (isEn ? "1st Warning" : "الإنذار الأول")
                : (wtype === "SECOND_WARNING" ? (isEn ? "2nd Warning" : "الإنذار الثاني") : (isEn ? "Debarment" : "سحب المادة"));

            const confirmMsg = isEn 
                ? `Officially issue and serve [${typeLabel}] to student (${sname})?\n\n• Baseline locked at: (${curAbs}) absences.\n• Next warning stage will ONLY trigger after +2 NEW absences.`
                : `هل تريد اعتماد وتسليم [${typeLabel}] للطالب (${sname}) رسمياً؟\n\n• سيتم تثبيت نقطة الأساس عند (${curAbs}) غيابات وتوثيق التاريخ.\n• لن يُطالب بإنذار جديد إلا بعد (+2) غياب لاحق لتاريخ اليوم.`;

            const confirmed = await showCustomConfirm({
                title: isEn ? "Confirm Disciplinary Action" : "تأكيد اعتماد وتسليم الإنذار",
                message: confirmMsg,
                confirmText: isEn ? "Issue & Lock Baseline" : "اعتماد وتسجيل الإنذار",
                cancelText: isEn ? "Cancel" : "إلغاء",
                isDanger: true,
                icon: "fa-triangle-exclamation"
            });

            if (!confirmed) return;

            issueWarnBtn.disabled = true;
            issueWarnBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i>`;
try {
                const docName = (AppState.currentDoctor && (AppState.currentDoctor.name || AppState.currentDoctor.email)) || "Faculty";
                const docRole = (AppState.currentDoctor && AppState.currentDoctor.role) || "doctor";
                const deterministicWarnId = `${course.id}_${sid}_${wtype}`;
                const targetRow = visible.find(x => String(x.student.studentId) === String(sid));
                const absentSessionIds = targetRow
                    ? targetRow.cells.filter(c => c.status === "Absent").map(c => c.session.id)
                    : [];

                const warningPayload = {
                    id: deterministicWarnId,
                    studentId: sid,
                    studentName: sname,
                    courseId: course.id,
                    courseName: course.courseName,
                    courseCode: course.courseCode,
                    warningType: wtype,
                    absenceBaseline: curAbs,
                    postWarningAbsences: 0,
                    absentSessionIds: absentSessionIds,
                    triggeringSessionId: absentSessionIds[absentSessionIds.length - 1] || "",
                    issuedBy: docName,
                    issuerRole: docRole,
                    issuedAtISO: new Date().toISOString(),
                    issuedAtDate: new Date().toLocaleDateString("en-CA"),
                    createdAt: Timestamp.now(),
                    semester: CONFIG.semester.name
                };

                await setDoc(doc(db, "attendance_warnings", deterministicWarnId), warningPayload);
                await setDoc(doc(db, "warning_audit_logs", `${deterministicWarnId}_${Date.now()}`), {
                    action: `SERVE_${wtype}`,
                    warningId: deterministicWarnId,
                    performedBy: docName,
                    performedByUid: (AppState.currentDoctor && AppState.currentDoctor.uid) || "",
                    role: docRole,
                    studentId: sid,
                    courseId: course.id,
                    createdAt: Timestamp.now()
                });

                if (!AppState.courseWarningsCache[course.id]) AppState.courseWarningsCache[course.id] = [];
                AppState.courseWarningsCache[course.id] = AppState.courseWarningsCache[course.id].filter(w => w.id !== deterministicWarnId && w.warningType !== wtype);
                AppState.courseWarningsCache[course.id].push(warningPayload);

                showToast(isEn ? `[${typeLabel}] officially served! Next stage starts +2.` : `تم اعتماد [${typeLabel}] بنجاح وتثبيت تاريخ التسليم! بدأ عد (+2) غياب لاحق.`, "success");
                renderCourseSheet();
            } catch (err) {
                showToast("Error: " + err.message, "danger");
                issueWarnBtn.disabled = false;
            }
            return;
        }
        const printBtn = e.target.closest(".btn-print-parent");
        if (printBtn) {
            e.stopPropagation();
            const sid = printBtn.dataset.sid;
            const targetStudent = AppState.students.find(s => String(s.studentId) === String(sid));
            if (!targetStudent) return;
            const rItem = visible.find(r => String(r.student.studentId) === String(sid));
const currentSt = standingOf(rItem ? rItem.absent : 0, sid, course.id);
            let targetDocType = "FIRST_WARNING";
            if (currentSt === "BANNED") targetDocType = "FINAL_WARNING";
            else if (currentSt === "WARN2") targetDocType = "SECOND_WARNING";

            const studentWarnings = (AppState.courseWarningsCache && AppState.courseWarningsCache[course.id]) 
                ? AppState.courseWarningsCache[course.id].filter(w => String(w.studentId) === String(sid)) : [];

            if (window.printOfficialDisciplinaryLetter) {
                window.printOfficialDisciplinaryLetter(targetStudent, course, targetDocType, studentWarnings);
            } else if (window.printStudentParentReport) {
                window.printStudentParentReport(sid);
            }
            return;
        }

const td = e.target.closest(".matrix-cell");
        if (!td || td.dataset.busy) return;

        const sessionId = td.dataset.session;
        const studentId = td.dataset.student;
        const session = sessions.find(s => s.id === sessionId);
        const student = AppState.students.find(s => String(s.studentId) === String(studentId));
        if (!session || !student) return;

        // إذا ضغط الدكتور على خانة جديدة غير المحددة حالياً: نقف عليها أولاً لتمكينه من المناداة بالكيبورد
        const isAlreadySelected = window._rollCallCursor &&
            window._rollCallCursor.sessionId === sessionId &&
            String(window._rollCallCursor.studentId) === String(studentId);

        if (!isAlreadySelected) {
            window._rollCallCursor = { sessionId, studentId: String(studentId) };
            highlightRollCallCell();
            return;
        }

        // إذا كانت الخانة محددة بالفعل وضغط عليها مرة أخرى بالماوس: نبدل الحالة يدوياً كالمعتاد
        td.dataset.busy = "true";
        const currentRec = AppState.records.find(r => r.sessionId === sessionId && String(r.studentId) === String(studentId));
        const currentStatus = currentRec ? currentRec.status : "Absent";
        const statusOrder = ["Present", "Late", "Excused", "Absent"];
        const nextStatus = statusOrder[(statusOrder.indexOf(currentStatus) + 1) % statusOrder.length];

        await applyCellAttendanceStatus(session, student, nextStatus, false);
        td.dataset.busy = "";
    };

    // دالة حفظ وتطبيق حالة الخانة (تستخدم للماوس وللكيبورد Enter / Ctrl)
    async function applyCellAttendanceStatus(session, student, targetStatus, moveNext = false) {
        const sidStr = String(student.studentId).trim();
        const recordId = `${session.id}_${sidStr}`;

        if (moveNext) {
            const curIdx = visible.findIndex(r => String(r.student.studentId).trim() === sidStr);
            if (curIdx !== -1 && curIdx + 1 < visible.length) {
                window._rollCallCursor = {
                    sessionId: session.id,
                    studentId: String(visible[curIdx + 1].student.studentId).trim()
                };
            }
        }

        if (targetStatus === "Absent") {
            AppState.records = AppState.records.filter(r => !(r.sessionId === session.id && String(r.studentId).trim() === sidStr));
        } else {
            const existingRec = AppState.records.find(r => r.sessionId === session.id && String(r.studentId).trim() === sidStr);
            if (existingRec) {
                existingRec.status = targetStatus;
            } else {
                AppState.records.push({
                    id: recordId,
                    sessionId: session.id,
                    studentId: sidStr,
                    studentName: student.name,
                    courseId: course.id,
                    courseName: course.courseName,
                    status: targetStatus,
                    method: "MANUAL",
                    recordedAt: { seconds: Math.floor(Date.now() / 1000) }
                });
            }
        }

        scheduleOfflineCacheSave();
        renderCourseSheet();

        try {
            const docRef = doc(db, "attendance_records", recordId);
            if (targetStatus === "Absent") {
                await deleteDoc(docRef);
            } else {
                await setDoc(docRef, {
                    id: recordId,
                    sessionId: session.id,
                    studentId: sidStr,
                    studentName: student.name,
                    courseId: course.id,
                    courseName: course.courseName,
                    status: targetStatus,
                    method: "MANUAL",
                    updatedAt: new Date()
                }, { merge: true });
            }
        } catch (err) {
            try {
                await manualSetAttendance({ sessionId: session.id, course, student }, targetStatus, "", AppState.currentDoctor);
            } catch (innerErr) {
                showToast("تعذر حفظ التعديل: " + explainSaveError(innerErr), "danger");
            }
        }
    }

// دالة تظليل الطالب والخانة النشطة أثناء المناداة (أو إلغاء التحديد وإرجاع الجدول لطبيعته)
    function highlightRollCallCell() {
        tbody.querySelectorAll(".rollcall-active-cell").forEach(el => {
            el.classList.remove("rollcall-active-cell");
            el.style.outline = "";
            el.style.boxShadow = "";
        });
        tbody.querySelectorAll(".rollcall-active-row").forEach(el => {
            el.classList.remove("rollcall-active-row");
            el.style.outline = "";
        });

        const indEl = document.getElementById("rollcall-active-indicator");
        const cur = window._rollCallCursor;

        if (!cur) {
            if (indEl) {
                indEl.style.background = "#fff";
                indEl.style.borderColor = "#CBD5E1";
                indEl.style.color = "var(--muc-primary, #7A0C16)";
                indEl.innerText = isEn ? "Click a cell to start Roll-Call" : "اضغط على أي خانة لبدء المناداة";
            }
            return;
        }

        const activeTd = tbody.querySelector(`.matrix-cell[data-session="${cur.sessionId}"][data-student="${cur.studentId}"]`);
        if (!activeTd) return;

        const activeTr = activeTd.closest("tr");
        activeTd.classList.add("rollcall-active-cell");
        activeTd.style.outline = "3px solid var(--muc-primary, #7A0C16)";
        activeTd.style.boxShadow = "inset 0 0 0 2px #C59B27";

        if (activeTr) {
            activeTr.classList.add("rollcall-active-row");
            activeTr.style.outline = "2px solid var(--muc-primary, #7A0C16)";
        }

        activeTd.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });

        const stdObj = AppState.students.find(s => String(s.studentId) === String(cur.studentId));
        const sessObj = sessions.find(s => s.id === cur.sessionId);
        if (indEl && stdObj) {
            const lecLabel = sessObj ? `L${sessObj.lectureNumber || 1}` : "";
            indEl.style.background = "#FEF3C7";
            indEl.style.borderColor = "#F59E0B";
            indEl.style.color = "#92400E";
            indEl.innerText = isEn
                ? `Active [${lecLabel}]: ${stdObj.name} (${stdObj.studentId})`
                : `الطالب المحدد [${lecLabel}]: ${stdObj.name} (${stdObj.studentId})`;
        }
    }

    window._highlightRollCallCell = highlightRollCallCell;
    highlightRollCallCell();

    // ربط أزرار الكيبورد (Enter = حاضر وينزل، Ctrl = غائب فارغ وينزل، Esc = إلغاء التحديد)
    window._rollCallKeyHandler = async (ev) => {
        const sheetSection = document.getElementById("view-sheet");
        if (!sheetSection || !sheetSection.classList.contains("active")) return;
        if (ev.target && ev.target.closest("input, textarea, select, [contenteditable='true']")) return;
        if (!window._rollCallCursor) return;

        if (ev.key === "Escape") {
            window._rollCallCursor = null;
            highlightRollCallCell();
            return;
        }

        const cur = window._rollCallCursor;
        const session = sessions.find(s => s.id === cur.sessionId);
        const student = AppState.students.find(s => String(s.studentId) === String(cur.studentId));
        if (!session || !student) return;

        if (ev.key === "Enter") {
            ev.preventDefault();
            await applyCellAttendanceStatus(session, student, "Present", true);
        } else if (ev.key === "Control" && !ev.altKey && !ev.shiftKey && !ev.metaKey) {
            ev.preventDefault();
            await applyCellAttendanceStatus(session, student, "Absent", true);
        } else if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
            ev.preventDefault();
            const curIdx = visible.findIndex(r => String(r.student.studentId) === String(cur.studentId));
            const nextIdx = ev.key === "ArrowDown" ? curIdx + 1 : curIdx - 1;
            if (nextIdx >= 0 && nextIdx < visible.length) {
                window._rollCallCursor = {
                    sessionId: cur.sessionId,
                    studentId: String(visible[nextIdx].student.studentId)
                };
                highlightRollCallCell();
            }
        }
    };

    if (!window._rollCallListenerBound) {
        window._rollCallListenerBound = true;
        window.addEventListener("keydown", (ev) => {
            if (typeof window._rollCallKeyHandler === "function") {
                window._rollCallKeyHandler(ev);
            }
        });

        // إلغاء تحديد الطالب فوراً عند الضغط في أي مكان في الشاشة خارج خلايا الحضور
        document.addEventListener("click", (ev) => {
            if (!window._rollCallCursor) return;
            if (!ev.target.closest(".matrix-cell")) {
                window._rollCallCursor = null;
                if (typeof window._highlightRollCallCell === "function") {
                    window._highlightRollCallCell();
                }
            }
        });
    }

    // 13. زر تصدير الإكسيل
    const exportBtn = document.getElementById("btn-export-sheet-csv");
    if (exportBtn) {
        exportBtn.onclick = async () => {
            if (typeof ExcelJS === "undefined") {
                showToast(isEn ? "Initializing Excel engine..." : "جاري تهيئة محرك Excel السريع...", "info");
                await loadDynamicScript("https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js");
            }

            const wb = new ExcelJS.Workbook();
            const ws = wb.addWorksheet(String(course.courseCode).slice(0, 31), {
                views: [{ rightToLeft: !isEn, state: "frozen", xSplit: 3, ySplit: 3 }]
            });

            const ncols = 3 + sessions.length + 5;
            const thin = { style: "thin", color: { argb: "FFCBD5E1" } };
            const border = { top: thin, left: thin, bottom: thin, right: thin };
            const center = { horizontal: "center", vertical: "middle", wrapText: false };
            const nameAlign = { horizontal: isEn ? "left" : "right", vertical: "middle", wrapText: false, indent: 1 };
            
            const paint = (cell, bg, color = "0F172A", bold = false, isName = false) => {
                cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF" + bg } };
                cell.font = { name: "Arial", size: 10.5, bold, color: { argb: "FF" + color } };
                cell.alignment = isName ? nameAlign : center;
                cell.border = border;
            };

            ws.mergeCells(1, 1, 1, ncols);
            ws.getCell(1, 1).value = isEn
                ? `May University in Cairo — Attendance Sheet: ${cleanName} (${course.courseCode})`
                : `جامعة مايو بالقاهرة — كشف حضور مقرر: ${cleanName} (${course.courseCode})`;
            paint(ws.getCell(1, 1), "7A0C16", "FFFFFF", true);
            ws.getRow(1).height = 26;

            ws.mergeCells(2, 1, 2, ncols);
            ws.getCell(2, 1).value = isEn
                ? `Semester: ${CONFIG.semester.name} — Room: ${sheetRoom} — Students: ${visible.length} — Completed Sessions: ${sessions.length}`
                : `${CONFIG.semester.name} — القاعة: ${sheetRoom} — عدد الطلاب: ${visible.length} — جلسات مكتملة: ${sessions.length}`;
            paint(ws.getCell(2, 1), "F1F5F9", "334155");

            const sessionPrefix = isEn ? "L" : "م";
            const headVals = [
                "#", 
                isEn ? "Academic ID" : "الرقم الجامعي", 
                isEn ? "Student Name" : "اسم الطالب",
                ...sessions.map((s, i) => `${s.hostRole === "ta" ? (isEn ? "S" : "س") : sessionPrefix}${s.lectureNumber || i + 1} (${(s.startedAtDate || "").slice(5)})`),
                isEn ? "Present" : "حضور", 
                isEn ? "Late" : "تأخير", 
                isEn ? "Absent" : "غياب", 
                isEn ? "Excused" : "عذر", 
                isEn ? "Rate" : "النسبة"
            ];
            const hr = ws.getRow(3);
            hr.values = headVals;
            hr.height = 30;
            hr.eachCell(c => paint(c, "7A0C16", "FFFFFF", true));

            const SYM = {
                Present: ["✔", "15803D"], 
                Late: [isEn ? "L" : "ت", "B45309"],
                Excused: [isEn ? "E" : "ع", "1D4ED8"], 
                Absent: ["", "DC2626"], 
                NA: ["–", "64748B"]
            };

            visible.forEach((r, i) => {
const st = standingOf(r.absent, r.student.studentId, course.id);
                const tint = st === "BANNED" ? "FECACA" : (st === "WARN2" ? "FDBA74" : (st === "WARN1" ? "FED7AA" : "DCFCE7"));
                const bonusVal = (typeof getStudentBonus === "function") ? getStudentBonus(course.id, r.student.studentId) : 0;
                const studentDisplayName = bonusVal > 0 ? `${r.student.name} (+${bonusVal})` : r.student.name;

                const row = ws.addRow([
                    i + 1, 
                    r.student.studentId, 
                    studentDisplayName,
                    ...r.cells.map(c => (SYM[c.status] || SYM.Absent)[0]),
                    r.present, 
                    r.late, 
                    r.absent, 
                    r.excused,
                    r.rate === null ? "-" : r.rate / 100
                ]);
                row.height = 22;

                for (let c = 1; c <= ncols; c++) {
                    const cell = row.getCell(c);
                    const isSessionCol = (c > 3 && c <= 3 + sessions.length);
                    const statColIdx = c - (3 + sessions.length);

                    if (isSessionCol) {
                        const statusObj = r.cells[c - 4];
                        const [, fontColor] = SYM[statusObj.status] || SYM.Absent;
                        paint(cell, tint, fontColor, true);
                    } else if (statColIdx === 1) {
                        paint(cell, tint, "15803D", true);
                    } else if (statColIdx === 2) {
                        paint(cell, tint, "B45309", true);
                    } else if (statColIdx === 3) {
                        paint(cell, tint, "DC2626", true);
                    } else if (statColIdx === 4) {
                        paint(cell, tint, "2563EB", true);
                    } else if (statColIdx === 5) {
                        paint(cell, tint, "0F172A", true);
                        if (r.rate !== null) cell.numFmt = "0%";
                    } else {
                        paint(cell, tint, "0F172A", false, c === 3);
                    }
                }
            });

            ws.getColumn(1).width = 6; 
            ws.getColumn(2).width = 16; 
            ws.getColumn(3).width = 44;
            for (let c = 4; c <= ncols; c++) ws.getColumn(c).width = 11;

            const buf = await wb.xlsx.writeBuffer();
            const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
            const a = document.createElement("a");
            a.href = URL.createObjectURL(blob);
            a.download = `MUC_${course.courseCode}_Attendance_${new Date().toISOString().slice(0, 10)}.xlsx`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        };
    }
}
// ========================================================
// 📥 محرك استيراد الحضور من Excel وبدء المحاضرات تلقائياً
// ========================================================
(function initAttendanceExcelImporter() {
    let parsedImportState = null;

    const btnTrigger = document.getElementById("btn-import-sheet-excel");
    const fileInput = document.getElementById("input-import-sheet-excel");
    const modal = document.getElementById("modal-import-attendance-excel");

    if (!btnTrigger || !fileInput || !modal) return;

    const closeImportModal = () => {
        modal.classList.add("d-none");
        parsedImportState = null;
    };

    document.getElementById("btn-close-imp-excel-top")?.addEventListener("click", closeImportModal);
    document.getElementById("btn-cancel-imp-excel")?.addEventListener("click", closeImportModal);

    btnTrigger.addEventListener("click", () => {
        const course = AppState.sheetCourse
            || AppState.courses.find(c => c.id === document.getElementById("sheet-course-select")?.value)
            || AppState.courses[0];

        if (!course) {
            showToast(getLang() === "en" ? "Please select a course first." : "يرجى اختيار المقرر الدراسي أولاً.", "danger");
            return;
        }
        fileInput.value = "";
        fileInput.click();
    });

    function parseAttendanceCellValue(raw) {
        if (raw === null || raw === undefined) return "Absent";
        const s = String(raw).trim().toLowerCase();
        if (!s || s === "-" || s === "–" || s === "0" || s === "a" || s === "absent" || s === "غ" || s === "غائب" || s === "✖" || s === "✗" || s === "no" || s === "false") {
            return "Absent";
        }
        if (s === "l" || s === "late" || s === "ت" || s === "تأخير" || s === "متأخر") {
            return "Late";
        }
        if (s === "e" || s === "excused" || s === "ع" || s === "عذر" || s === "معذور") {
            return "Excused";
        }
        if (s === "✔" || s === "✓" || s === "☑" || s === "✅" || s === "1" || s === "p" || s === "present" || s === "ح" || s === "حاضر" || s === "yes" || s === "true") {
            return "Present";
        }
        return "Absent";
    }

    function extractLectureNumberFromHeader(headerText, fallbackNum) {
        const h = String(headerText || "").trim();
        const m = h.match(/(?:lec(?:ture)?|l|s|sec(?:tion)?|lab|w|week|session|م|محاضرة|سكشن|معمل|أسبوع)\s*#?\s*(\d{1,2})/i);
        if (m) return parseInt(m[1], 10);
        const pureNum = h.match(/^(\d{1,2})$/);
        if (pureNum) return parseInt(pureNum[1], 10);
        return fallbackNum;
    }

    function extractDateFromHeader(headerText) {
        const h = String(headerText || "");
        const full = h.match(/(\d{4}-\d{2}-\d{2})/);
        if (full) return full[1];
        const short = h.match(/\((\d{1,2})[-/](\d{1,2})\)/);
        if (short) {
            const yr = new Date().getFullYear();
            return `${yr}-${short[1].padStart(2, "0")}-${short[2].padStart(2, "0")}`;
        }
        return new Date().toLocaleDateString("en-CA");
    }

    fileInput.addEventListener("change", async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const isEn = getLang() === "en";
        const course = AppState.sheetCourse
            || AppState.courses.find(c => c.id === document.getElementById("sheet-course-select")?.value)
            || AppState.courses[0];

        if (!course) return;

        try {
            if (typeof XLSX === "undefined") {
                showToast(isEn ? "Loading Excel reader..." : "جاري تحميل قارئ ملفات Excel...", "info");
                try {
                    await loadDynamicScript("https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js");
                } catch (_) {
                    await loadDynamicScript("https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js");
                }
            }

            const buffer = await file.arrayBuffer();
            const workbook = XLSX.read(buffer, { type: "array" });
            const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
            const grid = XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: "" });

            if (!grid || grid.length < 2) {
                showToast(isEn ? "The selected Excel file is empty!" : "ملف الإكسيل فارغ أو لا يحتوي على بيانات!", "danger");
                return;
            }

            // 1. اكتشاف صف العناوين تلقائياً (حتى لو كان الشيت مصدراً من النظام وفيه صفين عنوان بالأعلى)
            const idRegex = /^(academic\s*id|student\s*id|student\s*code|id|code|الرقم\s*الجامعي|كود\s*الطالب|رقم\s*الطالب)$/i;
            const nameRegex = /^(student\s*name|name|full\s*name|اسم\s*الطالب|الاسم)$/i;
            const ignoreColRegex = /^(#|no\.?|م|رقم|serial|group|sec(tion)?|المجموعة|السكشن|dept|department|القسم|email|البريد|present|late|absent|excused|rate|total|status|standing|warning|notes?|حضور|تأخير|غياب|عذر|النسبة|المجموع|الموقف|ملاحظات)$/i;

            let headerRowIdx = -1;
            let idColIdx = -1;
            let nameColIdx = -1;

            for (let r = 0; r < Math.min(grid.length, 10); r++) {
                const row = grid[r] || [];
                const foundId = row.findIndex(cell => idRegex.test(String(cell || "").trim()));
                if (foundId !== -1) {
                    headerRowIdx = r;
                    idColIdx = foundId;
                    nameColIdx = row.findIndex(cell => nameRegex.test(String(cell || "").trim()));
                    break;
                }
            }

            // احتياطي: لو الملف بدون عناوين قياسية، نبحث عن أول عمود فيه أرقام جامعية (6-10 أرقام)
            if (headerRowIdx === -1) {
                headerRowIdx = 0;
                const sampleRow = grid[1] || grid[0] || [];
                idColIdx = sampleRow.findIndex(cell => /^\d{6,10}$/.test(String(cell || "").trim()));
                if (idColIdx === -1) idColIdx = 0;
                nameColIdx = idColIdx + 1 < sampleRow.length ? idColIdx + 1 : -1;
            }

            const headerRow = grid[headerRowIdx] || [];
            const lectureCols = [];
            let seqCounter = 1;

            headerRow.forEach((cellVal, colIdx) => {
                if (colIdx === idColIdx || colIdx === nameColIdx) return;
                const label = String(cellVal || "").trim();
                if (!label || ignoreColRegex.test(label)) return;

                const lecNo = extractLectureNumberFromHeader(label, seqCounter);
                seqCounter = Math.max(seqCounter + 1, lecNo + 1);
                lectureCols.push({
                    colIdx,
                    header: label,
                    defaultLecNo: lecNo,
                    dateStr: extractDateFromHeader(label),
                    presentCount: 0
                });
            });

            if (lectureCols.length === 0) {
                showToast(isEn ? "No lecture columns detected in this file." : "لم يتم العثور على أعمدة محاضرات في هذا الملف.", "danger");
                return;
            }

            // 2. قراءة صفوف الطلاب ومطابقتها مع طلاب المقرر
            const enrolledStudents = AppState.students.filter(s => isStudentInCourse(s, course));
            const enrolledMap = new Map(enrolledStudents.map(s => [String(s.studentId).trim(), s]));

            const parsedRows = [];
            const unenrolledStudents = [];
            let totalPositiveMarks = 0;

            for (let r = headerRowIdx + 1; r < grid.length; r++) {
                const row = grid[r] || [];
                const rawSid = String(row[idColIdx] ?? "").trim().replace(/\.0+$/, "");
                if (!rawSid || !/^\d{5,12}$/.test(rawSid)) continue;

                const rawName = nameColIdx !== -1 ? String(row[nameColIdx] || "").trim() : "";
                const isEnrolled = enrolledMap.has(rawSid);
                const cellStatuses = {};

                lectureCols.forEach(lc => {
                    const st = parseAttendanceCellValue(row[lc.colIdx]);
                    cellStatuses[lc.colIdx] = st;
                    if (st === "Present" || st === "Late" || st === "Excused") {
                        lc.presentCount++;
                        totalPositiveMarks++;
                    }
                });

                if (!isEnrolled) {
                    unenrolledStudents.push({ studentId: rawSid, name: rawName || rawSid });
                }

                parsedRows.push({
                    studentId: rawSid,
                    name: (enrolledMap.get(rawSid)?.name) || rawName || rawSid,
                    isEnrolled,
                    cellStatuses
                });
            }

            if (parsedRows.length === 0) {
                showToast(isEn ? "No valid Student IDs found in the file." : "لم يتم العثور على أرقام جامعية صحيحة داخل الملف.", "danger");
                return;
            }

            parsedImportState = { course, fileName: file.name, lectureCols, parsedRows, unenrolledStudents };

// 3. ضبط اتجاه ولغة نافذة المعاينة حسب وضع الدكتور (English / عربي)
            modal.dir = isEn ? "ltr" : "rtl";
            modal.style.textAlign = isEn ? "left" : "right";

            document.getElementById("imp-excel-modal-title").innerText = isEn
                ? "Preview Attendance Import from Excel"
                : "معاينة استيراد الحضور من ملف Excel";
            document.getElementById("imp-lbl-matched").innerText = isEn
                ? "Matched Enrolled Students"
                : "طلاب المقرر المطابقون";
            document.getElementById("imp-lbl-lectures").innerText = isEn
                ? "Detected Lectures"
                : "المحاضرات المكتشفة";
            document.getElementById("imp-lbl-marks").innerText = isEn
                ? "Total Attendance Marks"
                : "إجمالي إشارات الحضور";

            document.getElementById("imp-unenrolled-title").innerHTML = isEn
                ? `<i class="fa-solid fa-triangle-exclamation"></i> Unenrolled students detected in Excel file`
                : `<i class="fa-solid fa-triangle-exclamation"></i> تم رصد طلاب في ملف الإكسيل غير مقيدين بالمقرر`;
            document.getElementById("imp-opt-enroll-yes").innerText = isEn
                ? "Auto-enroll them into the course & record attendance"
                : "إضافتهم وقيدهم تلقائياً في المقرر ورصد حضورهم";
            document.getElementById("imp-opt-enroll-no").innerText = isEn
                ? "Ignore them & import enrolled students only"
                : "تجاهلهم ورصد طلاب المقرر الحاليين فقط";

            document.getElementById("imp-lbl-map-table").innerHTML = isEn
                ? `<i class="fa-solid fa-table-columns" style="color:#15803D;"></i> Detected lecture columns (adjust lecture number or uncheck to skip):`
                : `<i class="fa-solid fa-table-columns" style="color:#15803D;"></i> أعمدة المحاضرات المكتشفة في الملف (يمكنك تعديل رقم المحاضرة أو إلغاء تحديد عمود):`;

            document.getElementById("imp-lbl-conflict-title").innerHTML = isEn
                ? `<i class="fa-solid fa-shield-halved" style="color:var(--muc-primary);"></i> How to handle previously recorded attendance:`
                : `<i class="fa-solid fa-shield-halved" style="color:var(--muc-primary);"></i> طريقة التعامل مع الحضور المسجل مسبقاً في النظام:`;

            document.getElementById("imp-opt-merge-title").innerHTML = isEn
                ? `Smart Merge (Recommended)`
                : `الدمج الذكي (<bdi>Smart Merge</bdi> — الخيار الآمن الموصى به)`;
            document.getElementById("imp-opt-merge-sub").innerText = isEn
                ? "Import present and excused records from Excel while preserving existing QR check-ins."
                : "اعتماد الحاضرين والأعذار من ملف الإكسيل مع الحفاظ على حضور الطلاب المسجلين بالباركود مسبقاً.";

            document.getElementById("imp-opt-overwrite-title").innerHTML = isEn
                ? `Full Overwrite`
                : `الاستبدال الكامل (<bdi>Full Overwrite</bdi>)`;
            document.getElementById("imp-opt-overwrite-sub").innerText = isEn
                ? "Use the Excel sheet as the final source and clear attendance for students marked absent in the file."
                : "اعتماد ملف الإكسيل كمرجع نهائي وإلغاء حضور أي طالب مسجل كغائب في الملف.";

            document.getElementById("btn-cancel-imp-excel").innerText = isEn ? "Cancel" : "إلغاء";
            document.getElementById("btn-confirm-imp-excel-text").innerText = isEn
                ? "Confirm & Update Attendance Sheet"
                : "اعتماد وتحديث كشف الحضور";

            // تعبئة الأرقام
            document.getElementById("imp-excel-file-name").innerText = file.name;
            document.getElementById("imp-stat-matched").innerText = parsedRows.filter(r => r.isEnrolled).length;
            document.getElementById("imp-stat-lectures").innerText = lectureCols.length;
            document.getElementById("imp-stat-marks").innerText = totalPositiveMarks;

            const unenrolledBox = document.getElementById("imp-unenrolled-box");
            if (unenrolledStudents.length > 0) {
                unenrolledBox.classList.remove("d-none");
                const sampleIds = unenrolledStudents.slice(0, 4).map(u => u.studentId).join(", ");
                document.getElementById("imp-unenrolled-preview").innerText = isEn
                    ? `${unenrolledStudents.length} students (${sampleIds}${unenrolledStudents.length > 4 ? "..." : ""})`
                    : `${unenrolledStudents.length} طالب (${sampleIds}${unenrolledStudents.length > 4 ? "..." : ""})`;
            } else {
                unenrolledBox.classList.add("d-none");
            }

            const mappingList = document.getElementById("imp-lectures-mapping-list");
            mappingList.innerHTML = lectureCols.map((lc, idx) => {
                let optionsHtml = "";
                for (let n = 1; n <= 16; n++) {
                    optionsHtml += `<option value="${n}" ${n === lc.defaultLecNo ? "selected" : ""}>${isEn ? `Lecture #${n}` : `محاضرة #${n}`}</option>`;
                }
                return `
                    <div style="background:#fff; border:1px solid var(--border-color); border-radius:8px; padding:8px 10px; display:flex; align-items:center; justify-content:space-between; gap:8px;">
                        <label style="display:flex; align-items:center; gap:6px; cursor:pointer; font-size:12px; font-weight:800; min-width:0; flex:1;">
                            <input type="checkbox" class="imp-col-enable" data-idx="${idx}" checked>
                            <span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${escapeHtml(lc.header)}">${escapeHtml(lc.header)}</span>
                            <span class="tag" style="background:#DCFCE7; color:#15803D; font-size:10px;">${lc.presentCount} ✔</span>
                        </label>
                        <select class="form-control imp-col-lec-select" data-idx="${idx}" style="width:auto; padding:3px 6px; font-size:11.5px; font-weight:800; color:var(--muc-primary);">
                            ${optionsHtml}
                        </select>
                    </div>
                `;
            }).join("");

            modal.classList.remove("d-none");
        } catch (err) {
            console.error("Excel import parse error:", err);
            showToast((isEn ? "Failed to read Excel file: " : "تعذر قراءة ملف الإكسيل: ") + err.message, "danger");
        }
    });

    // 4. اعتماد الاستيراد: إنشاء المحاضرات غير المبدوءة تلقائياً + حفظ الحضور في السحابة
    document.getElementById("btn-confirm-imp-excel")?.addEventListener("click", async () => {
        if (!parsedImportState) return;
        const isEn = getLang() === "en";
        const confirmBtn = document.getElementById("btn-confirm-imp-excel");
        const origHtml = confirmBtn.innerHTML;

        const { course, lectureCols, parsedRows, unenrolledStudents } = parsedImportState;
        const unenrolledMode = document.querySelector('input[name="imp-unenrolled-mode"]:checked')?.value || "enroll";
        const conflictMode = document.querySelector('input[name="imp-conflict-mode"]:checked')?.value || "merge";

        const activeMappings = [];
        modal.querySelectorAll(".imp-col-enable").forEach(chk => {
            if (!chk.checked) return;
            const idx = parseInt(chk.dataset.idx, 10);
            const targetLecNo = parseInt(modal.querySelector(`.imp-col-lec-select[data-idx="${idx}"]`)?.value, 10);
            if (lectureCols[idx] && !isNaN(targetLecNo)) {
                activeMappings.push({ ...lectureCols[idx], targetLecNo });
            }
        });

        if (activeMappings.length === 0) {
            showToast(isEn ? "Select at least one lecture column to import." : "اختر عمود محاضرة واحد على الأقل للاستيراد.", "danger");
            return;
        }

        confirmBtn.disabled = true;
        confirmBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> <span>${isEn ? "Importing & Starting Sessions..." : "جاري إنشاء المحاضرات وحفظ الحضور..."}</span>`;

        try {
            const me = AppState.currentDoctor || {};
            const isTA = me.role === "ta";
            const sessionType = isTA ? "section" : "lecture";
            const targetGroup = isTA ? (window._selectedSheetGroup || "") : "";
            const validCourseIds = course.subCourseIds || [course.id];

            const writeOps = [];
            const nowSec = Math.floor(Date.now() / 1000);

            // أ) قيد الطلاب الجدد غير المسجلين إذا اختار الدكتور إضافتهم تلقائياً
            if (unenrolledStudents.length > 0 && unenrolledMode === "enroll") {
                unenrolledStudents.forEach(u => {
                    const stdRef = doc(db, "students", u.studentId);
                    writeOps.push({
                        type: "set",
                        ref: stdRef,
                        data: {
                            studentId: u.studentId,
                            name: u.name,
                            academicYear: String(course.academicYear || "2"),
                            enrolledCourses: arrayUnion(course.id)
                        }
                    });

                    const existingLocal = AppState.students.find(s => String(s.studentId).trim() === u.studentId);
                    if (existingLocal) {
                        if (!existingLocal.enrolledCourses) existingLocal.enrolledCourses = [];
                        if (!existingLocal.enrolledCourses.includes(course.id)) existingLocal.enrolledCourses.push(course.id);
                    } else {
                        AppState.students.push({
                            id: u.studentId,
                            studentId: u.studentId,
                            name: u.name,
                            academicYear: String(course.academicYear || "2"),
                            enrolledCourses: [course.id],
                            sections: {}
                        });
                    }
                });
                localStorage.setItem("muc_offline_students", JSON.stringify(AppState.students));
            }

            const eligibleRows = parsedRows.filter(r => r.isEnrolled || unenrolledMode === "enroll");
            let createdSessionsCount = 0;
            let updatedRecordsCount = 0;

            // ب) لكل محاضرة في الشيت: لو الدكتور مبدأهاش يبدأها ويقفلها تلقائياً عشان تتسجل في الكشف
            for (const mapItem of activeMappings) {
                const lecNo = mapItem.targetLecNo;

                let sessionObj = AppState.sessions.find(s =>
                    validCourseIds.includes(s.courseId) &&
                    Number(s.lectureNumber) === lecNo &&
                    (s.sessionType || (s.hostRole === "ta" ? "section" : "lecture")) === sessionType &&
                    (!targetGroup || normalizeGroup(s.group).toLowerCase() === normalizeGroup(targetGroup).toLowerCase())
                );

                if (!sessionObj) {
                    const newSessId = `${course.id}_${isTA ? "S" : "L"}${lecNo}_imp_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
                    sessionObj = {
                        id: newSessId,
                        sessionId: newSessId,
                        courseId: course.id,
                        courseName: course.courseName,
                        courseCode: course.courseCode,
                        doctorId: me.uid || "",
                        doctorName: me.name || me.email || "Doctor",
                        hostRole: isTA ? "ta" : "doctor",
                        sessionType: sessionType,
                        group: targetGroup,
                        room: course.room || "Main Hall",
                        lectureNumber: lecNo,
                        totalEnrolled: eligibleRows.length,
                        status: "closed",
                        finalized: true,
                        importedFromExcel: true,
                        startedAtDate: mapItem.dateStr,
                        startTime: { seconds: nowSec },
                        semester: CONFIG.semester.name
                    };

                    AppState.sessions.push(sessionObj);
                    createdSessionsCount++;

                    writeOps.push({
                        type: "set",
                        ref: doc(db, "attendance_sessions", newSessId),
                        data: {
                            ...sessionObj,
                            startTime: Timestamp.now(),
                            closedAt: Timestamp.now()
                        }
                    });
                }

                const sessId = sessionObj.id;

                // ج) تسجيل حضور وغياب الطلاب في المحاضرة دي
                eligibleRows.forEach(r => {
                    const excelStatus = r.cellStatuses[mapItem.colIdx] || "Absent";
                    const recordId = `${sessId}_${r.studentId}`;
                    const existingIdx = AppState.records.findIndex(rec => rec.sessionId === sessId && String(rec.studentId).trim() === r.studentId);
                    const existingRec = existingIdx !== -1 ? AppState.records[existingIdx] : null;

                    if (excelStatus === "Absent") {
                        if (conflictMode === "overwrite" && existingRec) {
                            AppState.records.splice(existingIdx, 1);
                            writeOps.push({ type: "delete", ref: doc(db, "attendance_records", existingRec.id || recordId) });
                            updatedRecordsCount++;
                        }
                    } else {
                        // في وضع Smart Merge: لو الطالب مسجل QR مسبقاً كحاضر والإكسيل جايبه حاضر، نحتفظ بسجله
                        if (conflictMode === "merge" && existingRec && existingRec.status === "Present" && excelStatus !== "Excused") {
                            return;
                        }

                        const recPayload = {
                            id: recordId,
                            recordId: recordId,
                            sessionId: sessId,
                            studentId: r.studentId,
                            studentName: r.name,
                            courseId: course.id,
                            courseName: course.courseName,
                            lectureNumber: lecNo,
                            status: excelStatus,
                            method: "EXCEL_IMPORT",
                            recordedAt: { seconds: nowSec }
                        };

                        if (existingIdx !== -1) {
                            AppState.records[existingIdx] = recPayload;
                        } else {
                            AppState.records.push(recPayload);
                        }

                        writeOps.push({
                            type: "set",
                            ref: doc(db, "attendance_records", recordId),
                            data: { ...recPayload, recordedAt: Timestamp.now() }
                        });
                        updatedRecordsCount++;
                    }
                });
            }

            // د) رفع كل التعديلات على دفعات (400 عملية في الدفعة) لـ Firestore
            if (navigator.onLine && writeOps.length > 0) {
                const CHUNK_SIZE = 400;
                for (let i = 0; i < writeOps.length; i += CHUNK_SIZE) {
                    const chunk = writeOps.slice(i, i + CHUNK_SIZE);
                    const batch = writeBatch(db);
                    chunk.forEach(op => {
                        if (op.type === "delete") batch.delete(op.ref);
                        else batch.set(op.ref, op.data, { merge: true });
                    });
                    await batch.commit();
                }
            }

            if (AppState.courseDataCache && AppState.courseDataCache[course.id]) {
                AppState.courseDataCache[course.id] = {
                    sessions: AppState.sessions.filter(s => validCourseIds.includes(s.courseId)),
                    records: AppState.records.filter(r => validCourseIds.includes(r.courseId)),
                    loadedAt: Date.now()
                };
            }

            scheduleOfflineCacheSave();
            closeImportModal();
            renderCourseSheet();
            populateDashboardUI();

            showToast(
                isEn
                    ? `✅ Imported ${updatedRecordsCount} records (${createdSessionsCount} new session(s) auto-created)!`
                    : `✅ تم استيراد ${updatedRecordsCount} سجل حضور بنجاح (وتم بدء ${createdSessionsCount} محاضرة تلقائياً)!`,
                "success"
            );
        } catch (err) {
            console.error("Import execution error:", err);
            showToast((isEn ? "Import failed: " : "فشل حفظ البيانات المستوردة: ") + explainSaveError(err), "danger");
        } finally {
            confirmBtn.disabled = false;
            confirmBtn.innerHTML = origHtml;
        }
    });
})();
// حساب مجموع درجات الطالب شاملاً أعمدة التقييم + البونص والخصم
function computeStudentTotal(studentId, gradeData) {
    const scores = (gradeData && gradeData.scores && gradeData.scores[studentId]) || {};
    const columns = (gradeData && gradeData.columns) || [];
    let tot = 0;
    columns.forEach(col => {
        const val = scores[col.id];
        const isAbsent = String(val).toLowerCase() === "absent" || val === "غائب" || val === "a" || val === "غ";
        if (val !== undefined && val !== "" && !isAbsent && !isNaN(val)) {
            tot += parseFloat(val) || 0;
        }
    });

    // احتساب درجات البونص الإضافية (+) أو الخصومات (-) في المجموع
    const bonusVal = scores._bonus !== undefined 
        ? parseFloat(scores._bonus) 
        : (typeof getStudentBonus === "function" ? getStudentBonus(currentGradesCourseId, studentId) : 0);

    if (!isNaN(bonusVal) && bonusVal !== 0) {
        tot += bonusVal;
    }

    return Math.round(tot * 100) / 100;
}
	// ==========================================
	// ملء جدول المحاضرات السابقة في شاشة "جدول المحاضرات"
	// ==========================================
	async function loadDoctorLecturesHistory() {
	    const tbody = document.querySelector("#table-all-lectures tbody");
	    if (!tbody) return;
	    tbody.innerHTML = "";
	
	    const allSessions = [...AppState.sessions].reverse(); // الأحدث أولاً
	
	    if (allSessions.length === 0) {
	        tbody.innerHTML = `<tr><td colspan="8" class="text-center text-subtle">لا توجد محاضرات سابقة مسجلة.</td></tr>`;
	        return;
	    }
	
	    allSessions.forEach(s => {
	const total = s.totalEnrolled || AppState.students.filter(st => (st.enrolledCourses || []).includes(s.courseId)).length;
	        const present = AppState.records.filter(r => r.sessionId === s.id && (r.status === "Present" || r.status === "Late")).length;
	        const rate = total > 0 ? ((present / total) * 100).toFixed(1) : 0;
	        const tr = document.createElement("tr");
	        tr.innerHTML = `
	            <td><strong>${escapeHtml(s.courseName)} (${escapeHtml(s.courseCode || '')})</strong></td>
	            <td>${s.sessionType === 'lab' ? 'معمل' : (s.sessionType === 'section' ? 'سكشن' : 'محاضرة')} #${escapeHtml(s.lectureNumber || 1)}</td>
	            <td>${escapeHtml(s.room || '-')}</td>
	            <td>${escapeHtml(s.startedAtDate || '-')}</td>
	            <td><strong>${present}</strong> / ${total} طالب</td>
	            <td><strong style="color:var(--muc-primary);">${rate}%</strong></td>
	            <td><span class="badge ${s.status === 'active' ? 'badge-present' : 'badge-excused'}">${s.status === 'active' ? 'جارية الآن' : 'مكتملة'}</span></td>
	            <td>
	                <button class="btn btn-secondary btn-sm btn-course-details" data-course-id="${s.courseId}">
	                    <i class="fa-solid fa-table"></i> عرض الكشف
	                </button>
	            </td>
	        `;
	        tbody.appendChild(tr);
	    });
	}
	// ==========================================
	// دالة التحميل الدائرية من 1% إلى 100% عند تسجيل الدخول
	// ==========================================
	function showCircularLoginLoader(onComplete) {
	    const overlay = document.createElement("div");
	    overlay.className = "login-loader-overlay";
	    overlay.innerHTML = `
	        <div class="circular-loader-wrapper">
	            <svg class="circular-loader-svg" viewBox="0 0 100 100">
	                <circle class="loader-bg-circle" cx="50" cy="50" r="45"></circle>
	                <circle class="loader-progress-circle" id="login-circle-bar" cx="50" cy="50" r="45"></circle>
	            </svg>
	            <span class="loader-percent-text" id="login-percent-val">0%</span>
	        </div>
	        <div class="loader-status-text">${getLang() === 'en' ? 'Preparing dashboard...' : 'جاري تهيئة لوحة التحكم...'}</div>
	    `;
	    document.body.appendChild(overlay);
	
	    const circleBar = document.getElementById("login-circle-bar");
	    const percentVal = document.getElementById("login-percent-val");
	    const circumference = 2 * Math.PI * 45;
	
	    let progress = 0;
	    const interval = setInterval(() => {
	        progress += 2;
	        if (progress > 100) progress = 100;
	
	        const offset = circumference - (progress / 100) * circumference;
	        if (circleBar) circleBar.style.strokeDashoffset = offset;
	        if (percentVal) percentVal.innerText = `${progress}%`;
	
	        if (progress >= 100) {
	            clearInterval(interval);
	            setTimeout(() => {
	                overlay.remove();
	                if (onComplete) onComplete();
	            }, 150);
	        }
	    }, 15);
	}
	// ==========================================
	// محرك رصد الدرجات السحابي الذكي (MUC Smart Cloud Gradebook)
	// ==========================================
	Object.defineProperty(window, "currentGradesCourseId", {
	    get() { return currentGradesCourseId; },
	    set(val) { currentGradesCourseId = val; },
	    configurable: true,
	    enumerable: true
	});
	let gradesSearchQuery = "";
	let gradesSortMode = "id_asc";
	let gradesCloudSyncTimer = null;
	AppState.courseGradesCache = {};
	// جلب الأعمدة المستبعدة من تصدير الإكسيل لهذا المقرر
function getExcelExcludedCols(courseId) {
    if (!courseId) return [];
    try {
        return JSON.parse(localStorage.getItem(`muc_excel_excluded_${courseId}`)) || [];
    } catch (e) {
        return [];
    }
}

// تبديل حالة إخفاء/إظهار العمود في الإكسيل
function toggleExcelExcludedCol(courseId, colId) {
    if (!courseId || !colId) return false;
    let list = getExcelExcludedCols(courseId);
    let isNowExcluded = false;
    if (list.includes(colId)) {
        list = list.filter(id => id !== colId);
        isNowExcluded = false;
    } else {
        list.push(colId);
        isNowExcluded = true;
    }
    localStorage.setItem(`muc_excel_excluded_${courseId}`, JSON.stringify(list));
    return isNowExcluded;
}
	// جلب الأعمدة المخفية شخصياً لهذا المعيد أو الدكتور (حذف شخصي لا يؤثر على الآخرين)
function getMyHiddenCols(courseId) {
    const me = AppState.currentDoctor || {};
    // الدكتور الماستر يرى كافة أعمدة المقرر كاملة بدون أي إخفاء لضمان متابعة ورصد أعمال المعيدين
    if (me.role !== "ta") {
        localStorage.removeItem(`muc_hidden_cols_${me.uid || 'guest'}_${courseId}`);
        return [];
    }
    try {
        return JSON.parse(localStorage.getItem(`muc_hidden_cols_${me.uid}_${courseId}`)) || [];
    } catch (e) {
        return [];
    }
}
	
	function setMyHiddenCols(courseId, hiddenList) {
	    const meUid = (AppState.currentDoctor || {}).uid || "guest";
	    localStorage.setItem(`muc_hidden_cols_${meUid}_${courseId}`, JSON.stringify(hiddenList));
	}
	
	
	
	function saveCourseGradesData(courseId, data) {
	    if (!courseId) return;
	    AppState.courseGradesCache[courseId] = data;
	    syncGradesToCloud(courseId);
	}
	
	
	// مزامنة تلقائية لفايربيز يشوفها الدكتور والمعيدون فوراً
function syncGradesToCloud(courseId) {
	    const data = getCourseGradesData(courseId);
	    if (!data) return;

	    localStorage.setItem(`muc_grades_${courseId}`, JSON.stringify(data));

	    clearTimeout(gradesCloudSyncTimer);
	    gradesCloudSyncTimer = setTimeout(async () => {
	        try {
	            // تحديث الأعمدة وقواعد التلوين فقط دون لمس مصفوفة درجات الطلاب التزامنية
	            await updateDoc(doc(db, "course_grades", courseId), {
	                columns: data.columns || [],
	                rules: data.rules || []
	            });
	            console.log("☁️ تم تحديث إعدادات شيت الدرجات بالسحابة بأمان.");
	        } catch (err) {
	            // إذا كانت الوثيقة جديدة تماماً ولم تُنشأ بعد
	            try {
	                await setDoc(doc(db, "course_grades", courseId), {
	                    columns: data.columns || [],
	                    rules: data.rules || [],
	                    scores: data.scores || {}
	                }, { merge: true });
	            } catch (innerErr) {
	                console.error("Cloud grades sync error:", innerErr);
	            }
	        }
	    }, 400);
	}
	
async function renderGradesSheet(forceFetch = false) {
    // منع تمرير معرّف المؤقت (Timer ID) من setTimeout كـ forceFetch
    const shouldForce = forceFetch === true;
    
    const select = document.getElementById("grades-course-select");
    if (select && select.options.length === 0 && AppState.courses.length > 0) {
        populateCourseSelects();
    }

    if ((!currentGradesCourseId || !AppState.courses.some(c => c.id === currentGradesCourseId)) && AppState.courses.length > 0) {
        currentGradesCourseId = AppState.courses[0].id;
    }
    window.currentGradesCourseId = currentGradesCourseId;

    if (select && currentGradesCourseId) {
        select.value = currentGradesCourseId;
    }

let course = null;
if (currentGradesCourseId === "praxis_all") {
    const base = AppState.courses.find(c => String(c.id).toLowerCase().includes("praxis")) || AppState.courses[0];
    course = {
        ...base,
        id: "praxis_all",
        courseCode: "PRAXIS",
        courseName: "Praxis Programming (Lecture 1 + Lecture 2 — الدفعة كاملة)",
        subCourseIds: ["praxis_programming_lec1", "praxis_programming_lec2"]
    };
} else {
    course = AppState.courses.find(c => c.id === currentGradesCourseId) || AppState.courses[0] || AppState.sheetCourse;
}
	// إضافة شارة توضيحية بجانب زر تصدير إكسيل لتعريف الدكتور بكتابة (A) للغياب
    const exportBtn = document.getElementById("btn-export-grades-excel");
    if (exportBtn) {
        let hintBadge = document.getElementById("grade-absent-quick-hint");
        if (!hintBadge) {
            hintBadge = document.createElement("span");
            hintBadge.id = "grade-absent-quick-hint";
            exportBtn.parentNode.insertBefore(hintBadge, exportBtn.nextSibling);
        }
        hintBadge.style.cssText = "display:inline-flex; align-items:center; gap:5px; background:#FEF2F2; color:#DC2626; border:1px solid #FECACA; padding:5px 10px; border-radius:6px; font-size:12px; font-weight:800; margin-inline-start:8px;";
const isTipEn = getLang() === "en";
hintBadge.innerHTML = `<i class="fa-solid fa-circle-info"></i> ${isTipEn ? "Tip: Type 'A' for Absent" : "ملاحظة: كتابة (A) أو (غ) = غائب"}`;
    }
    if (!course) {
        const cached = localStorage.getItem("muc_offline_courses");
        if (cached) {
            try { 
                const list = JSON.parse(cached);
                course = list[0];
                if (AppState.courses.length === 0) AppState.courses = list;
            } catch(e) {}
        }
    }
if (!course) return;
    const lockedCourseId = course.id;
    currentGradesCourseId = lockedCourseId;
    window._gradesRenderToken = (window._gradesRenderToken || 0) + 1;
    const myRenderToken = window._gradesRenderToken;
    const isEn = getLang() === "en";

    let gradeData = AppState.courseGradesCache[lockedCourseId];
    if (shouldForce || !gradeData) {
        gradeData = await fetchCourseGradesFromCloud(lockedCourseId);
        // إذا غيّر الدكتور المقرر أثناء انتظار التحميل، نلغي الرسم القديم فوراً (حل AUD-010)
        if (myRenderToken !== window._gradesRenderToken || currentGradesCourseId !== lockedCourseId) {
            return;
        }
    }

    if (!window.gradesLiveListeners) window.gradesLiveListeners = {};
    if (!window.gradesLiveListeners[lockedCourseId]) {
        window.gradesLiveListeners[lockedCourseId] = onSnapshot(doc(db, "course_grades", lockedCourseId), (snap) => {
            if (snap.exists()) {
                const liveData = snap.data() || {};
                const localData = AppState.courseGradesCache[lockedCourseId] || { scores: {} };
                const mergedScores = { ...(localData.scores || {}), ...(liveData.scores || {}) };
                liveData.scores = mergedScores;

                AppState.courseGradesCache[lockedCourseId] = liveData;
                localStorage.setItem(`muc_grades_${lockedCourseId}`, JSON.stringify(liveData));

                // لا نحدث الجدول إلا إذا كان هذا المقرر هو المفتوح حالياً أمام المستخدم
                if (currentGradesCourseId !== lockedCourseId) return;

                const activeInput = document.activeElement;
                if (activeInput && activeInput.classList.contains("grade-input")) {
                    document.querySelectorAll(".grade-input").forEach(inp => {
                        if (inp !== activeInput) {
                            const sid = inp.dataset.sid;
                            const col = inp.dataset.col;
                            const serverVal = mergedScores[sid]?.[col];
                            inp.value = (serverVal !== undefined && serverVal !== "") ? serverVal : "";
                        }
                    });
                } else if (document.getElementById("view-grades")?.classList.contains("active")) {
                    renderGradesSheet(false);
                }
            }
        }, (err) => {
            console.warn("Live listener permissions notice:", err);
        });
    }

    const scores = gradeData.scores || {};
    const rules = gradeData.rules || [];

    const hiddenCols = getMyHiddenCols(lockedCourseId);
    const seenColIds = new Set();
    const uniqueCols = [];
    (gradeData.columns || []).forEach(col => {
        if (col && col.id && !seenColIds.has(col.id)) {
            seenColIds.add(col.id);
            uniqueCols.push(col);
        }
    });
    gradeData.columns = uniqueCols;
    const visibleColumns = uniqueCols.filter(c => !hiddenCols.includes(c.id));

    const me = AppState.currentDoctor || {};
    const isTA = me.role === "ta";

let allCourseStudents = AppState.students.filter(s => isStudentInCourse(s, course));
    let students = [];

    const groupWrap = document.getElementById("grades-group-filter-wrap");
    const groupSelect = document.getElementById("grades-group-filter");

// جلب الصلاحيات المفوضة للمعيد فعلياً من الـ Subcollection وفحص وقت انتهائها (حل البند 4 و 7)
    const mySlots = isTA ? getStaffSlotsForCourse(course, me.uid) : [];
    const myAllowedGroups = new Set(mySlots.map(s => String(s.groupName).trim().toLowerCase()));
    let myDelegatedPerms = [];

    if (isTA) {
        try {
            if (!AppState.taPermsCache) AppState.taPermsCache = {};
            if (shouldForce || !AppState.taPermsCache[lockedCourseId]) {
                AppState.taPermsCache[lockedCourseId] = await getCourseTAPermissions(lockedCourseId);
            }
            const nowMs = Date.now();
            myDelegatedPerms = (AppState.taPermsCache[lockedCourseId] || []).filter(p => {
                if (p.taUid !== me.uid && (p.taEmail || "").toLowerCase() !== (me.email || "").toLowerCase()) return false;
                if (p.status === "REVOKED" || p.status === "EXPIRED") return false;
                if (p.expiresAt) {
                    const expMs = p.expiresAt.toMillis ? p.expiresAt.toMillis() : (p.expiresAt.seconds * 1000);
                    if (nowMs >= expMs) return false;
                }
                return p.module === "grades" || p.module === "quizzes" || p.module === "assignments";
            });
        } catch (e) {
            console.warn("TA permissions fetch notice:", e);
        }
    }

    if (isTA) {
        if (groupWrap) groupWrap.style.display = "block";

const hasAllGroupsPerm = myDelegatedPerms.some(p => p.scopeType === "all_groups") || Array.from(myAllowedGroups).some(g => isFullCohortGroup(g));
		const delegatedGroupsSet = new Set();
        const delegatedStudentIdsSet = new Set();

        myDelegatedPerms.forEach(p => {
            if (p.scopeType === "specific_groups") {
                (p.groupIds || []).forEach(g => delegatedGroupsSet.add(String(g).trim().toLowerCase()));
            } else if (p.scopeType === "specific_students") {
                (p.studentIds || []).forEach(sid => delegatedStudentIdsSet.add(String(sid).trim()));
            }
        });

        students = AppState.students.filter(s => {
            if (!isStudentInCourse(s, course)) return false;
            if (hasAllGroupsPerm) return true;
            if (delegatedStudentIdsSet.has(String(s.studentId).trim())) return true;
            const sec = getStudentCourseSection(s, course);
            const grp = (typeof sec === "object" ? (sec?.group || sec?.groupName || "") : String(sec || "")).trim().toLowerCase();
            return myAllowedGroups.has(grp) || delegatedGroupsSet.has(grp);
        });

        if (groupSelect) {
            const combinedGroups = [...new Set([
                ...mySlots.map(s => s.groupName.trim()),
                ...Array.from(delegatedGroupsSet)
            ])].filter(Boolean);

            const cur = groupSelect.value;
            groupSelect.innerHTML = `<option value="ALL">${isEn ? `All Allowed (${students.length} Students)` : `كل المسموح (${students.length} طالب)`}</option>`;
            
            combinedGroups.forEach(g => {
                const countInGroup = students.filter(s => {
                    const sec = getStudentCourseSection(s, course);
                    const stdG = typeof sec === "object" ? (sec?.group || sec?.groupName) : String(sec || "");
                    return String(stdG).trim().toLowerCase() === g.toLowerCase();
                }).length;
                groupSelect.innerHTML += `<option value="${escapeHtml(g)}">${escapeHtml(g)} (${countInGroup})</option>`;
            });

            if (cur && (cur === "ALL" || combinedGroups.includes(cur))) groupSelect.value = cur;

if (groupSelect.value !== "ALL" && !isFullCohortGroup(groupSelect.value)) {
	students = students.filter(s => {
                    const sec = getStudentCourseSection(s, course);
                    const stdG = typeof sec === "object" ? (sec?.group || sec?.groupName) : String(sec || "");
                    return String(stdG).trim().toLowerCase() === groupSelect.value.toLowerCase();
                });
            }
        }
} else {
        if (groupWrap) groupWrap.style.display = "none";

        // تشغيل فلتر المحاضرات للدكتور في شيت الدرجات (محاضرة 1 = 273 | محاضرة 2 = 167 | الدفعة = 440)
        const isPraxis = String(course.id || "").toLowerCase().includes("praxis") ||
                         String(course.courseCode || "").toLowerCase().includes("praxis") ||
                         String(course.courseName || "").toLowerCase().includes("praxis");
        const targetLec = getTargetLectureNum(course);

        if (isPraxis && targetLec > 0) {
            students = allCourseStudents.filter(std => {
                const sLec = PRAXIS_LEC_MAP.get(String(std.studentId).trim());
                return sLec !== undefined ? (sLec === targetLec) : true;
            });
        } else {
            students = [...allCourseStudents];
        }
    }
	
	    // تصفية البحث
	    const q = gradesSearchQuery.toLowerCase().trim();
	    if (q) {
	        students = students.filter(s => s.studentId.includes(q) || (s.name || "").toLowerCase().includes(q));
	    }
	
	    // حساب المجموع الكلي لكل طالب
	students.forEach(std => {
	        std._calcTotal = computeStudentTotal(std.studentId, gradeData);
	    });
	
	    // تنفيذ الترتيب
	    students.sort((a, b) => {
	        if (gradesSortMode === "total_desc") return b._calcTotal - a._calcTotal;
	        if (gradesSortMode === "total_asc") return a._calcTotal - b._calcTotal;
	        if (gradesSortMode === "id_asc") return String(a.studentId).localeCompare(String(b.studentId));
	        if (gradesSortMode === "id_desc") return String(b.studentId).localeCompare(String(a.studentId));
	        if (gradesSortMode === "name_asc") return (a.name || "").localeCompare(b.name || "", undefined, { numeric: true, sensitivity: 'base' });
	        if (gradesSortMode === "name_desc") return (b.name || "").localeCompare(a.name || "", undefined, { numeric: true, sensitivity: 'base' });
	        return 0;
	    });
	
const taTitleBadge = isEn 
            ? `(TA Portal — ${me.name || 'Teaching Assistant'})` 
            : `(بوابة المعيد — ${me.name || 'مهندس المادة'})`;
        const docTitleBadge = isEn ? `(Doctor Portal - Master)` : `(بوابة الدكتور - الماستر)`;

	    document.getElementById("grades-course-title").innerHTML = 
	        `<i class="fa-solid fa-award"></i> ${isEn ? 'Gradebook' : 'شيت درجات'}: ${course.courseName} ${isTA ? taTitleBadge : docTitleBadge}`;
	
const lecScopeLabel = isTA
        ? (isEn ? "(Authorized Groups)" : "(مجموعاتك المصرح بها)")
        : (getTargetLectureNum(course) === 1 ? (isEn ? "(Lecture 1)" : "(محاضرة 1)") : (getTargetLectureNum(course) === 2 ? (isEn ? "(Lecture 2)" : "(محاضرة 2)") : (isEn ? "(Full Cohort)" : "(الدفعة كاملة)")));

    document.getElementById("grades-course-subtitle").innerText = isEn
        ? `Level ${course.academicYear || 2} — Students Shown: ${students.length} ${lecScopeLabel} — Assessments: ${visibleColumns.length}`
        : `الفرقة ${course.academicYear || 2} — عدد الطلاب المعروضين: ${students.length} طالب ${lecScopeLabel} — التقييمات: ${visibleColumns.length}`;

    // شريط إشعار التفويض الأكاديمي الرسمي للمعيد أعلى شيت الدرجات
    let taPermBanner = document.getElementById("ta-gradebook-auth-banner");
    if (isTA && myDelegatedPerms.length > 0) {
        if (!taPermBanner) {
            taPermBanner = document.createElement("div");
            taPermBanner.id = "ta-gradebook-auth-banner";
            const tableWrap = document.querySelector("#view-grades .sheet-wrap");
            if (tableWrap && tableWrap.parentNode) {
                tableWrap.parentNode.insertBefore(taPermBanner, tableWrap);
            }
        }
        const permSummaries = myDelegatedPerms.map(p => {
            const actText = p.action === "edit" ? (isEn ? "Edit & Record" : "تعديل ورصد") : (isEn ? "View Only" : "اطلاع فقط");
            const scopeText = p.scopeType === "all_groups" ? (isEn ? "All Groups" : "كل المجموعات") : (p.groupIds || []).join(", ");
            let expStr = isEn ? "Full Semester" : "طوال الفصل";
            if (p.expiresAt) {
                const expMs = p.expiresAt.toMillis ? p.expiresAt.toMillis() : (p.expiresAt.seconds * 1000);
                const remH = Math.max(0, Math.round((expMs - Date.now()) / 3600000));
                expStr = isEn ? `${remH}h left` : `متبقي ${remH} ساعة`;
            }
            return `<span style="display:inline-flex; align-items:center; gap:6px; background:#fff; border:1px solid #86EFAC; padding:3px 10px; border-radius:6px; font-size:11.5px; font-weight:700; color:#166534;">
                <i class="fa-solid fa-key" style="color:#15803D;"></i>
                <span>${escapeHtml(actText)} — ${escapeHtml(scopeText)} (${escapeHtml(expStr)})</span>
            </span>`;
        }).join(" ");

        taPermBanner.style.cssText = "margin-top:12px; padding:10px 14px; background:#F0FDF4; border:1px solid #BBF7D0; border-inline-start:4px solid #15803D; border-radius:8px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;";
        taPermBanner.innerHTML = `
            <div style="display:flex; align-items:center; gap:8px; font-size:12.5px; font-weight:800; color:#15803D;">
                <i class="fa-solid fa-user-shield"></i>
                <span>${isEn ? "Active Instructor Delegations:" : "التفويضات الأكاديمية النشطة من أستاذ المقرر:"}</span>
            </div>
            <div style="display:flex; flex-wrap:wrap; gap:6px;">${permSummaries}</div>
        `;
    } else if (taPermBanner) {
        taPermBanner.remove();
    }
// فحص: هل يوجد عمودين أو أكثر لعرض عمود المجموع؟
        const hasMultipleCols = visibleColumns.length >= 2;

        // 1. بناء رأس الجدول بأبعاد متطابقة بالمليمتر مع البودي
        const excelExcluded = getExcelExcludedCols(course.id);

const hideGroupCol = course.id === "phm112" || course.id === "cse111" || (course.doctorEmail && course.doctorEmail.includes("amaal.sayed"));

        let thead = `<tr>
            <th style="width:38px; min-width:38px; max-width:38px; text-align:center;">#</th>
            <th style="width:105px; min-width:105px; max-width:105px; text-align:center;">${isEn ? "Academic ID" : "الرقم الجامعي"}</th>
            <th style="min-width:190px; text-align:start;">${isEn ? "Student Name" : "اسم الطالب"}</th>
            ${!hideGroupCol ? `<th style="width:80px; min-width:80px; text-align:center;">${isEn ? "Group" : "المجموعة"}</th>` : ""}`;

        visibleColumns.forEach(col => {
            const safeTitle = escapeHtml(col.title);
            const isExcluded = excelExcluded.includes(col.id);
            const eyeIcon = isExcluded ? "fa-eye-slash" : "fa-eye";
            const eyeColor = isExcluded ? "#94A3B8" : "#38BDF8";
            const eyeTitle = isExcluded 
                ? (isEn ? "Hidden from Excel export (Click to show)" : "مخفي من الإكسيل (انقر للإظهار في الإكسيل)")
                : (isEn ? "Included in Excel export (Click to hide)" : "ظاهر في الإكسيل (انقر للإخفاء من الإكسيل)");

            thead += `
                <th style="width:65px; min-width:65px; max-width:75px; text-align:center; padding:4px 2px;" class="${isExcluded ? 'col-excel-muted' : ''}">
                    <div style="font-size:11px; font-weight:800; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${safeTitle}">${safeTitle}</div>
                    <small style="opacity:0.85; font-size:9.5px; display:block;">[${escapeHtml(col.max || 10)}]</small>
                    <div style="display:flex; align-items:center; justify-content:center; gap:5px; margin-top:2px;">
                        <button type="button" class="btn-toggle-excel-col" data-col-id="${escapeHtml(col.id)}" title="${eyeTitle}" style="color:${eyeColor};">
                            <i class="fa-solid ${eyeIcon}"></i>
                        </button>
                        <button type="button" class="btn-del-col" data-col-id="${escapeHtml(col.id)}" title="${isEn ? 'Delete Column' : 'حذف العمود'}" style="background:none; border:none; padding:0; cursor:pointer; color:#EF4444; font-size:10px;">✖</button>
                    </div>
                </th>`;
        });



        if (hasMultipleCols) {
            thead += `<th style="width:65px; min-width:65px; text-align:center;" class="col-total">${isEn ? "Total" : "المجموع"}</th>`;
        }

        thead += `<th style="width:42px; min-width:42px; text-align:center;" title="${isEn ? 'Unenroll Student' : 'حذف الطالب من المقرر'}">${isEn ? 'Delete' : 'حذف'}</th></tr>`;
        document.querySelector("#table-grades-sheet thead").innerHTML = thead;
	
	    // 2. بناء صفوف الطلاب بأبعاد متناسقة ومحاذاة start تمنع الفراغ الأبيض
	    const tbody = document.querySelector("#table-grades-sheet tbody");
	    tbody.innerHTML = "";
	
	    if (students.length === 0) {
	        const colspanCount = visibleColumns.length + (hasMultipleCols ? 6 : 5);
	        tbody.innerHTML = `<tr><td colspan="${colspanCount}" style="text-align:center; padding:1.5rem; color:var(--text-sub);">لا يوجد طلاب مسجلين في هذا المقرر حالياً.</td></tr>`;
	        return;
	    }
	
	    students.forEach((std, idx) => {
	        const stdScores = scores[std.studentId] || {};
	        let total = std._calcTotal || 0;
	
	        let cellsHtml = "";
visibleColumns.forEach(col => {
	            const rawScore = stdScores[col.id];
                const isExcluded = excelExcluded.includes(col.id);
                const isAbsent = String(rawScore).toLowerCase() === "absent" || rawScore === "غائب" || rawScore === "a" || rawScore === "غ";
                
                let displayVal = "";
                let inputStyle = "font-weight:700;";

                if (rawScore !== undefined && rawScore !== "") {
                    if (isAbsent) {
                        displayVal = isEn ? "Absent" : "غائب";
                        inputStyle = "color:#DC2626; font-weight:800;";
                    } else {
                        displayVal = rawScore;
                        inputStyle = rawScore === 0 ? "color:#475569; font-weight:700;" : "color:#0F172A; font-weight:700;";
                    }
                }

let canEditThisCell = true;
            if (isTA) {
                const sec = getStudentCourseSection(std, course);
                const stdGrp = (sec?.group || sec?.groupName || "").trim().toLowerCase();
                const hasFullCohort = myAllowedGroups && Array.from(myAllowedGroups).some(g => isFullCohortGroup(g));
                const isMyOriginalGroup = hasFullCohort || (myAllowedGroups && myAllowedGroups.has(stdGrp));

                if (!isMyOriginalGroup && myDelegatedPerms.length > 0) {
                    const hasDelegatedEdit = myDelegatedPerms.some(p => {
                        if (p.action !== "edit" || (p.module !== "grades" && p.module !== "quizzes")) return false;
                        if (p.gradeColumnIds && p.gradeColumnIds.length > 0 && !p.gradeColumnIds.includes(col.id)) return false;
                        if (p.scopeType === "specific_groups" && !(p.groupIds || []).map(g => g.trim().toLowerCase()).includes(stdGrp)) return false;
                        return true;
                    });
                    const hasViewOnly = myDelegatedPerms.some(p => p.action === "view");
                    canEditThisCell = hasDelegatedEdit || !hasViewOnly;
                } else {
                    canEditThisCell = true;
                }
            }

cellsHtml += `
                <td style="text-align:center; width:65px; min-width:65px;" class="${isExcluded ? 'col-excel-muted' : ''}">
                    <input type="text" 
                           class="grade-input" 
                           data-course-id="${escapeHtml(lockedCourseId)}"
                           data-sid="${escapeHtml(std.studentId)}" 
                           data-col="${escapeHtml(col.id)}" 
                           value="${escapeHtml(displayVal)}"
                           placeholder="-"
                           ${!canEditThisCell ? 'disabled title="Read Only (No Permission)" style="opacity:0.6; cursor:not-allowed; background:#F8FAFC;"' : ''}
                           style="${inputStyle}">
                </td>`;
	        });
	
const secInfo = getStudentCourseSection(std, course);
			const rawGrp = secInfo ? (typeof secInfo === "string" ? secInfo : (secInfo.group || secInfo.groupName || "")) : "";
	        const grpBadge = rawGrp ? normalizeGroup(rawGrp) : "غير موجود";
	
	        // فحص الألوان الشرطية الذكية
	        let rowBgColor = "";
	        for (const rule of rules) {
	            let actualValue = 0;
	            if (rule.target === "total") {
	                actualValue = visibleColumns.length === 1 && visibleColumns[0]
	                    ? (stdScores[visibleColumns[0].id] !== undefined ? parseFloat(stdScores[visibleColumns[0].id]) : 0)
	                    : total;
	            } else {
	                actualValue = stdScores[rule.target] !== undefined ? parseFloat(stdScores[rule.target]) : 0;
	            }
	
	            const targetVal = parseFloat(rule.val);
	            let isMatch = false;
	            if (rule.op === "<") isMatch = actualValue < targetVal;
	            else if (rule.op === "<=") isMatch = actualValue <= targetVal;
	            else if (rule.op === ">=") isMatch = actualValue >= targetVal;
	            else if (rule.op === ">") isMatch = actualValue > targetVal;
	            else if (rule.op === "==") isMatch = actualValue === targetVal;
	
	            if (isMatch) {
	                rowBgColor = rule.color;
	                break;
	            }
	        }
	
	        const safeStdId = escapeHtml(std.studentId);
	        const safeStdName = escapeHtml(std.name);
	        const safeGrp = escapeHtml(grpBadge);
	
// حساب قيمة البونص (+) أو الخصم (-)
            const rawBonusVal = stdScores._bonus !== undefined ? parseFloat(stdScores._bonus) : getStudentBonus(course.id, std.studentId);
            let bonusBadgeHtml = "";

            if (!isNaN(rawBonusVal) && rawBonusVal !== 0) {
                if (rawBonusVal > 0) {
                    bonusBadgeHtml = `<span class="badge-bonus-val" data-sid="${safeStdId}" data-sname="${safeStdName}" style="color:#15803D; background:#DCFCE7; border:1px solid #86EFAC; font-weight:800; font-size:11px; padding:1px 6px; border-radius:10px; margin-inline-start:6px; cursor:pointer;" title="${isEn ? 'Click to edit or remove' : 'انقر للتعديل أو الحذف'}">(+${rawBonusVal})</span>`;
                } else {
                    bonusBadgeHtml = `<span class="badge-bonus-val" data-sid="${safeStdId}" data-sname="${safeStdName}" style="color:#DC2626; background:#FEE2E2; border:1px solid #FECACA; font-weight:800; font-size:11px; padding:1px 6px; border-radius:10px; margin-inline-start:6px; cursor:pointer;" title="${isEn ? 'Click to edit or remove' : 'انقر للتعديل أو الحذف'}">(${rawBonusVal})</span>`;
                }
            }

            // أزرار + و - الصغيرة والمدمجة بجانب اسم الطالب
            const bonusButtonsHtml = `
                <span style="display:inline-flex; align-items:center; gap:3px; margin-inline-start:6px; vertical-align:middle;">
                    <button type="button" class="btn-std-bonus" data-sid="${safeStdId}" data-sname="${safeStdName}" style="width:19px; height:19px; border-radius:50%; background:#DCFCE7; color:#15803D; border:1px solid #86EFAC; font-size:11px; font-weight:900; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; padding:0; line-height:1;" title="${isEn ? 'Add Bonus (+)' : 'إضافة بونص (+)'}">+</button>
                    <button type="button" class="btn-std-minus" data-sid="${safeStdId}" data-sname="${safeStdName}" style="width:19px; height:19px; border-radius:50%; background:#FEE2E2; color:#DC2626; border:1px solid #FECACA; font-size:11px; font-weight:900; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; padding:0; line-height:1;" title="${isEn ? 'Add Deduction (-)' : 'إضافة خصم (-)'}">-</button>
                </span>
            `;

	        const totalCellHtml = hasMultipleCols 
	            ? `<td class="col-total" style="width:65px;"><span id="total_${safeStdId}">${total}</span></td>`
	            : "";
	
	        const tr = document.createElement("tr");
	        tr.dataset.sid = safeStdId;
	        tr.setAttribute("data-student-id", safeStdId);
	        tr.innerHTML = `
	            <td style="color:var(--text-sub); text-align:center; width:38px;">${idx + 1}</td>
	            <td style="text-align:center; width:105px;"><strong style="color:var(--muc-primary); font-family:monospace; font-size:12px;">${safeStdId}</strong></td>
<td class="col-student-name" style="text-align:start;">
	                <span>${safeStdName}</span>${bonusBadgeHtml}${bonusButtonsHtml}
	            </td>
	            ${!hideGroupCol ? `<td style="text-align:center; width:80px;"><span class="tag" style="${safeGrp === 'غير موجود' ? 'background:#FEE2E2; color:#DC2626;' : 'background:#FDF2F2; color:#7A0C16;'} font-weight:700; font-size:10px; padding:2px 5px;">${safeGrp}</span></td>` : ""}
	            ${cellsHtml}
	            ${totalCellHtml}
	            <td style="text-align:center; width:42px;">
	                <button type="button" class="btn-remove-course-student" data-sid="${safeStdId}" data-sname="${safeStdName}" title="إلغاء قيد الطالب من المقرر" style="border:none; background:none; color:#EF4444; cursor:pointer; font-size:13px;">
	                    <i class="fa-solid fa-trash-can"></i>
	                </button>
	            </td>
	        `;
	
if (rowBgColor) {
			// 1. تلوين السطر بالكامل لترثه الأعمدة الأولى المجمدة
			tr.style.backgroundColor = rowBgColor;
			// 2. إجبار كافة خلايا الصف (الرقم، الكود، الاسم، التقييم، الحذف) على أخذ اللون بالتساوي
			tr.querySelectorAll("td:not(.col-total)").forEach(td => {
				td.style.setProperty("background-color", rowBgColor, "important");
			});
		}
	
	        tbody.appendChild(tr);
	    });
	}
	// يعيد حساب لون صف طالب واحد حسب شروط التلوين (بدون إعادة رسم الجدول كله)
function recolorGradeRow(tr, sid) {
    if (!tr) return;
const courseId = currentGradesCourseId;
    const gradeData = getCourseGradesData(courseId);
    const rules = gradeData.rules || [];
    const hidden = getMyHiddenCols(courseId);
    const visibleColumns = (gradeData.columns || []).filter(c => !hidden.includes(c.id));
    const stdScores = (gradeData.scores && gradeData.scores[sid]) || {};
    const total = computeStudentTotal(sid, gradeData);

    let color = "";
    for (const rule of rules) {
        const actual = rule.target === "total"
            ? (visibleColumns.length === 1
                ? (parseFloat(stdScores[visibleColumns[0].id]) || 0)
                : total)
            : (parseFloat(stdScores[rule.target]) || 0);
        const t = parseFloat(rule.val);
        const hit =
            (rule.op === "<"  && actual <  t) ||
            (rule.op === "<=" && actual <= t) ||
            (rule.op === ">=" && actual >= t) ||
            (rule.op === ">"  && actual >  t) ||
            (rule.op === "==" && actual === t);
        if (hit) { color = rule.color; break; }
    }

    tr.style.backgroundColor = color;
    tr.querySelectorAll("td:not(.col-total)").forEach(td => {
        if (color) td.style.setProperty("background-color", color, "important");
        else td.style.removeProperty("background-color");
    });
}
// عند الضغط على Enter: يحفظ الدرجة فوراً وينزل لخانة الطالب التالي
	document.addEventListener("keydown", (e) => {
	    if (e.key !== "Enter" || !e.target.classList.contains("grade-input")) return;
	    e.preventDefault();
	    const currentInput = e.target;
	    const colId = currentInput.dataset.col;
	    const nextRow = currentInput.closest("tr")?.nextElementSibling;
	    const nextInput = nextRow?.querySelector(`.grade-input[data-col="${colId}"]`);
	    currentInput.blur(); // بيشغل الحفظ السحابي فوراً
	    if (nextInput && !nextInput.disabled) {
	        nextInput.focus();
	        nextInput.select();
	    }
	});
	// رصد وحفظ الدرجات بشكل ذري لكل خانة مستقلة (يمنع مسح عمل الزملاء ويحفظ مسح الخانة)
	document.addEventListener("change", async (e) => {
	    if (!e.target.classList.contains("grade-input")) return;
	    const input = e.target;
	    const sid = input.dataset.sid;
	    const colId = input.dataset.col;
	    let rawVal = input.value.trim();
	
	    const courseId = currentGradesCourseId;
	    if (!courseId) return;
	
const isEn = getLang() === "en";
	    const gradeData = getCourseGradesData(courseId);
	    const colObj = (gradeData.columns || []).find(c => c.id === colId);
	    const maxGrade = colObj ? (colObj.max || 10) : 10;
	    const docRef = doc(db, "course_grades", courseId);

	    if (!gradeData.scores[sid]) gradeData.scores[sid] = {};

	    // فحص هل المدخل غياب: A أو Absent أو غ أو غائب
	    const isAbsentInput = /^(a|abs|absent|غ|غائب)$/i.test(rawVal);

	    try {
	        if (rawVal === "" || rawVal === "." || rawVal === "-") {
	            // مسح الدرجة وتفريغ الخانة
	            delete gradeData.scores[sid][colId];
	            input.value = "";
	            input.style.color = "";
	            input.style.fontWeight = "700";
	            await updateDoc(docRef, {
	                [`scores.${sid}.${colId}`]: deleteField()
	            });
	        } else if (isAbsentInput) {
	            // تسجيل غياب رسمي للطالب (Absent) وتمييزه بالأحمر
	            const absentVal = "Absent";
	            gradeData.scores[sid][colId] = absentVal;
	            input.value = isEn ? "Absent" : "غائب";
	            input.style.color = "#DC2626";
	            input.style.fontWeight = "800";
	            await updateDoc(docRef, {
	                [`scores.${sid}.${colId}`]: absentVal
	            });
	            showToast(isEn ? "Marked as Absent." : "تم تسجيل الطالب كغائب (Absent).", "info");
	        } else {
     // معالجة خاصة لخانة البونص والخصم (_bonus) تتيح السالب والموجب والمسح
        if (colId === "_bonus") {
            rawVal = rawVal.replace(/[,،]/g, ".").replace(/[^0-9.+-]/g, "");
            let bonusNum = parseFloat(rawVal);

            if (isNaN(bonusNum) || bonusNum === 0) {
                delete gradeData.scores[sid]._bonus;
                input.value = "";
                input.style.color = "#94A3B8";
                input.style.border = "1px dashed #CBD5E1";
                input.style.background = "";
                await updateDoc(docRef, { [`scores.${sid}._bonus`]: deleteField() });
                const bKey = `muc_bonuses_${courseId}`;
                const bData = JSON.parse(localStorage.getItem(bKey)) || {};
                delete bData[sid];
                localStorage.setItem(bKey, JSON.stringify(bData));
            } else {
                gradeData.scores[sid]._bonus = bonusNum;
                input.value = bonusNum > 0 ? `+${bonusNum}` : `${bonusNum}`;
                input.style.color = bonusNum > 0 ? "#15803D" : "#DC2626";
                input.style.background = bonusNum > 0 ? "#F0FDF4" : "#FEF2F2";
                input.style.border = bonusNum > 0 ? "1px solid #86EFAC" : "1px solid #FECACA";
                await updateDoc(docRef, { [`scores.${sid}._bonus`]: bonusNum });
                const bKey = `muc_bonuses_${courseId}`;
                const bData = JSON.parse(localStorage.getItem(bKey)) || {};
                bData[sid] = bonusNum;
                localStorage.setItem(bKey, JSON.stringify(bData));
            }

            localStorage.setItem(`muc_grades_${courseId}`, JSON.stringify(gradeData));
            showToast(isEn ? "Bonus / Deduction updated." : "تم تحديث البونص/الخصم وحسابه في المجموع.", "success");
            const totalEl = document.getElementById(`total_${sid}`);
            if (totalEl) totalEl.innerText = computeStudentTotal(sid, gradeData);
            return;
        }

        // تسجيل درجة رقمية عادية للأعمدة الأخرى
        rawVal = rawVal.replace(/[,،]/g, ".").replace(/[^0-9.]/g, "");
        let numVal = parseFloat(rawVal);

        if (isNaN(numVal)) {
            input.value = "";
            return;
        }

        const colTitle = colObj ? colObj.title : (isEn ? "this evaluation" : "هذا التقييم");

        if (numVal > maxGrade) {
            input.value = "";
            input.focus();
            const cancelBtn = document.getElementById("btn-dialog-cancel");
            if (cancelBtn) cancelBtn.classList.add("d-none");

            await showCustomConfirm({
                title: isEn ? "Maximum Score Limit" : "تنبيه: الحد الأقصى للدرجات",
                message: isEn 
                    ? `Please do not exceed [${maxGrade}] marks for (${colTitle}), as this is the maximum allowed score!` 
                    : `رجاءً لا تتجاوز [${maxGrade}] درجات في (${colTitle})، لأن هذا هو الحد الأقصى المقرر للتقييم!`,
                confirmText: isEn ? "OK" : "حسناً، فهمت",
                isDanger: true
            });

            if (cancelBtn) cancelBtn.classList.remove("d-none");
            return;
        } else if (numVal < 0) {
            input.value = "";
            input.focus();
            showToast(isEn ? "⚠️ Score cannot be negative!" : "⚠️ لا يمكن أن تكون الدرجة بالسالب!", "danger");
            return;
        }

        gradeData.scores[sid][colId] = numVal;
        input.value = numVal;
        input.style.color = numVal === 0 ? "#64748B" : "#0F172A";
        input.style.fontWeight = "700";
        input.style.background = "";

await setDoc(docRef, {
            scores: {
                [sid]: {
                    [colId]: numVal
                }
            }
        }, { merge: true });
	        }
	
	        // تحديث الذاكرة المحلية وحساب المجموع الموحد
        localStorage.setItem(`muc_grades_${courseId}`, JSON.stringify(gradeData));
    } catch (err) {
        showToast("فشل حفظ الدرجة بالسحابة: " + explainSaveError(err), "danger");
		} finally {
        // المجموع ولون الصف يتحدثوا في كل الأحوال
        const totalEl = document.getElementById(`total_${sid}`);
        if (totalEl) totalEl.innerText = computeStudentTotal(sid, gradeData);
        recolorGradeRow(input.closest("tr"), sid);
    }
	});
// معالج زر العين: تبديل إظهار/إخفاء العمود من تصدير الإكسيل وخفت لونه
	document.addEventListener("click", (e) => {
	    const eyeBtn = e.target.closest(".btn-toggle-excel-col");
	    if (!eyeBtn) return;
	    e.preventDefault();
	    e.stopPropagation();

	    const colId = eyeBtn.dataset.colId;
	    const courseId = currentGradesCourseId;
	    if (!courseId || !colId) return;

	    const isNowExcluded = toggleExcelExcludedCol(courseId, colId);
	    const isEn = getLang() === "en";

	    renderGradesSheet(false);

	    const gradeData = getCourseGradesData(courseId);
	    const colObj = (gradeData.columns || []).find(c => c.id === colId);
	    const colName = colObj ? colObj.title : colId;

	    if (isNowExcluded) {
	        showToast(
	            isEn 
	                ? `Column [${colName}] is dimmed and excluded from Excel export.` 
	                : `تم خفت عمود [${colName}] وإخفاؤه من تصدير الإكسيل.`,
	            "info"
	        );
	    } else {
	        showToast(
	            isEn 
	                ? `Column [${colName}] will now appear in Excel export.` 
	                : `تم إعادة إظهار عمود [${colName}] في تصدير الإكسيل.`,
	            "success"
	        );
	    }
	});
	// ----------------------------------------------------
	// إضافة عمود تقييم جديد (+) مشترك بين الجميع في المادة
	// ----------------------------------------------------
	document.getElementById("btn-add-grade-col")?.addEventListener("click", async () => {
	    if (!currentGradesCourseId) return;
	
	    const title = await showCustomPrompt({
	        title: "إضافة عمود تقييم",
	        message: "اكتب عنوان عمود التقييم الجديد (مثال: Quiz 2 أو Midterm):",
	        defaultValue: ""
	    });
	    if (!title) return;
	
	    const maxStr = await showCustomPrompt({
	        title: "الدرجة العظمى",
	        message: `كم الدرجة العظمى لـ (${title})؟`,
	        defaultValue: "10"
	    });
	    const maxVal = parseFloat(maxStr) || 10;
	
const me = AppState.currentDoctor || {};
	    const newCol = {
	        id: `col_${Date.now()}`,
	        title: title,
	        max: maxVal,
	        createdBy: me.uid || "",
	        createdByRole: me.role || "doctor"
	    };
	
	    try {
	        await updateDoc(doc(db, "course_grades", currentGradesCourseId), {
	            columns: arrayUnion(newCol)
	        });
	
	        const gradeData = getCourseGradesData(currentGradesCourseId);
	        if (!gradeData.columns) gradeData.columns = [];
	        if (!gradeData.columns.some(c => c.id === newCol.id)) {
	            gradeData.columns.push(newCol);
	        }
	        localStorage.setItem(`muc_grades_${currentGradesCourseId}`, JSON.stringify(gradeData));
	        renderGradesSheet(false);
	        showToast(getLang() === "en" ? `Column (${title}) added successfully.` : `تمت إضافة عمود (${title}) بنجاح.`, "success");
	    } catch (err) {
	        showToast("تعذر إضافة العمود: " + err.message, "danger");
	    }
	});
	
	// ----------------------------------------------------
	// حذف عمود التقييم بصلاحيات محمية (منع المعيد من مسح أعمدة الدكتور ودرجات الدفعة AUD-017)
	// ----------------------------------------------------
	document.addEventListener("click", async (e) => {
	    const btn = e.target.closest(".btn-del-col");
	    if (!btn) return;
	    e.preventDefault();
	
	    const colId = btn.dataset.colId;
	    const isEn = getLang() === "en";
	    const me = AppState.currentDoctor || {};
	    const isTA = me.role === "ta";
	    const targetCourseId = currentGradesCourseId;
	    if (!targetCourseId) return;
	
	    const gradeData = getCourseGradesData(targetCourseId);
	    const colObj = (gradeData.columns || []).find(c => c.id === colId);
	    const colName = colObj ? colObj.title : "";
	
	    // إذا كان المستخدم معيداً والعمود أنشأه الدكتور، لا نسمح بحذفه من السيرفر بل نعرض إخفاءه من شاشته فقط
	    if (isTA && (!colObj || !colObj.createdBy || colObj.createdBy !== me.uid)) {
	        const hideConfirmed = await showCustomConfirm({
	            title: isEn ? "Hide Instructor Column" : "إخفاء عمود التقييم من شاشتك",
	            message: isEn
	                ? `Column (${colName}) is a main course column. Only the Course Instructor can permanently delete it.\n\nWould you like to hide it from your view instead?`
	                : `عمود (${colName}) خاص بالمقرر الأساسي ولا يمكن حذفه نهائياً إلا بواسطة دكتور المادة.\n\nهل ترغب في إخفائه من شاشتك أنت فقط دون مسح درجات الطلاب؟`,
	            confirmText: isEn ? "Hide for Me" : "إخفاء عندي فقط",
	            cancelText: isEn ? "Cancel" : "إلغاء",
	            isDanger: false
	        });
	        if (hideConfirmed) {
	            const hidden = getMyHiddenCols(targetCourseId);
	            if (!hidden.includes(colId)) {
	                hidden.push(colId);
	                setMyHiddenCols(targetCourseId, hidden);
	            }
	            renderGradesSheet(false);
	            showToast(isEn ? `Column (${colName}) hidden from your view.` : `تم إخفاء عمود (${colName}) من شاشتك بأمان دون المساس بالدرجات.`, "info");
	        }
	        return;
	    }
	
	    const confirmed = await showCustomConfirm({
	        title: isEn ? "Delete Column" : "حذف عمود التقييم",
	        message: isEn
	            ? `Delete column (${colName}) and all its scores? This cannot be undone.`
	            : `هل أنت متأكد من حذف عمود (${colName}) وكل درجاته؟ لا يمكن التراجع عن هذا الإجراء.`,
	        confirmText: isEn ? "Delete Permanently" : "حذف نهائي",
	        cancelText: isEn ? "Cancel" : "إلغاء",
	        isDanger: true
	    });
	
	    if (!confirmed) return;
	
	    try {
	        gradeData.columns = (gradeData.columns || []).filter(c => c.id !== colId);
	
	        const updatesPayload = {
	            columns: gradeData.columns
	        };
	        if (gradeData.scores) {
	            Object.keys(gradeData.scores).forEach(sid => {
	                if (gradeData.scores[sid] && gradeData.scores[sid][colId] !== undefined) {
	                    delete gradeData.scores[sid][colId];
	                    updatesPayload[`scores.${sid}.${colId}`] = deleteField();
	                }
	            });
	        }
	
	        localStorage.setItem(`muc_grades_${targetCourseId}`, JSON.stringify(gradeData));
	        await updateDoc(doc(db, "course_grades", targetCourseId), updatesPayload);
	
	        renderGradesSheet(false);
	        showToast(isEn ? "Column deleted successfully." : "تم حذف العمود نهائياً بنجاح.", "success");
	    } catch (err) {
	        showToast((isEn ? "Failed to delete column: " : "تعذر حذف العمود: ") + err.message, "danger");
	    }
	});
	
	
	// إضافة طالب جديد للمقرر — يعرض المجموعات الفعلية للمقرر فقط بدون 5 جروبات وهمية
	document.getElementById("btn-add-student-to-course")?.addEventListener("click", async () => {
	    const groupSelect = document.getElementById("new-std-group");
	    const isEn = getLang() === "en";
	    if (groupSelect) {
	        const cid = currentGradesCourseId || document.getElementById("grades-course-select")?.value || document.getElementById("mgmt-course-select")?.value || "";
	        const crs = (AppState.courses || []).find(c => String(c.id) === String(cid));
	        const realSet = new Set();
	        if (crs && crs.groupTAs && typeof crs.groupTAs === "object") {
	            Object.keys(crs.groupTAs).forEach(g => { if (g && g.trim()) realSet.add(g.trim()); });
	        }
	        if (crs && crs.taSlots && typeof crs.taSlots === "object") {
	            Object.values(crs.taSlots).forEach(sl => {
	                const g = sl && (sl.groupName || sl.group);
	                if (g && String(g).trim()) realSet.add(String(g).trim());
	            });
	        }
	        (AppState.students || []).forEach(s => {
	            const sec = s.sections && s.sections[cid];
	            const g = typeof sec === "string" ? sec : (sec && (sec.group || sec.groupName));
	            if (g && String(g).trim()) realSet.add(String(g).trim());
	        });
	        const realGroups = Array.from(realSet).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
	        if (realGroups.length === 0) {
	            groupSelect.innerHTML = `<option value="">${isEn ? "No groups configured (Full Cohort)" : "بدون مجموعة (الدفعة كاملة)"}</option>`;
	            groupSelect.value = "";
	        } else {
	            groupSelect.innerHTML =
	                `<option value="">${isEn ? "-- Without Group --" : "-- بدون تحديد مجموعة --"}</option>` +
	                realGroups.map(g => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join("");
	            groupSelect.value = "";
	        }
	    }
	    document.getElementById("modal-add-course-student").classList.remove("d-none");
	});
	
	document.getElementById("form-add-course-student")?.addEventListener("submit", async (e) => {
	    e.preventDefault();
	    if (!currentGradesCourseId) return;
	
	    const sid = document.getElementById("new-std-id").value.trim();
	    const sname = document.getElementById("new-std-name").value.trim();
	    const sgroup = document.getElementById("new-std-group").value.trim();
	
	    if (!sid || !sname) return;
	
	    try {
	        const studentRef = doc(db, "students", sid);
	        const me = AppState.currentDoctor || {};
	
	        // تحديث أو إنشاء الطالب في فايربيز وقيده بالمقرر والجروب
const crsObj = AppState.courses.find(c => c.id === currentGradesCourseId);
        const courseYear = crsObj ? String(crsObj.academicYear || "2") : "2";

        await setDoc(studentRef, {
            studentId: sid,
            name: sname,
            academicYear: courseYear, // حفظ الفرقة السحابية ليتعرف عليها المشرف فوراً
            enrolledCourses: arrayUnion(currentGradesCourseId),
            sections: {
                [currentGradesCourseId]: {
                    taId: me.role === "ta" ? me.uid : "",
                    group: sgroup,
                    groupName: sgroup
                }
            }
        }, { merge: true });
	
	        // تحديث الذاكرة المحلية
	        let localStd = AppState.students.find(s => s.studentId === sid);
	        if (localStd) {
	            if (!(localStd.enrolledCourses || []).includes(currentGradesCourseId)) {
	                localStd.enrolledCourses.push(currentGradesCourseId);
	            }
	            if (!localStd.sections) localStd.sections = {};
	            localStd.sections[currentGradesCourseId] = { taId: me.role === "ta" ? me.uid : "", group: sgroup, groupName: sgroup };
	} else {
	            const crs = AppState.courses.find(c => c.id === currentGradesCourseId);
	            const actualYear = crs ? String(crs.academicYear || "1") : "1";
	
	            AppState.students.push({
	                studentId: sid,
	                name: sname,
	                academicYear: actualYear,
	                enrolledCourses: [currentGradesCourseId],
	                sections: {
	                    [currentGradesCourseId]: { taId: me.role === "ta" ? me.uid : "", group: sgroup, groupName: sgroup }
	                }
	            });
	        }
	
	        document.getElementById("modal-add-course-student").classList.add("d-none");
	        document.getElementById("form-add-course-student").reset();
	        showToast(`تمت إضافة الطالب (${sname}) بنجاح إلى المقرر!`, "success");
	        renderGradesSheet();
	    } catch (err) {
	        showToast("فشلت إضافة الطالب: " + err.message, "danger");
	    }
	});
	
// حذف وإلغاء قيد طالب من المقرر وتطهيره فوراً من الجريدبوك وكشف الحضور والداشبورد والكاش
document.querySelector("#table-grades-sheet tbody")?.addEventListener("click", async (e) => {
	// 1. النقر على زر البونص (+)
    const bonusBtn = e.target.closest(".btn-std-bonus");
    if (bonusBtn) {
        e.stopPropagation();
        const sid = bonusBtn.dataset.sid;
        const sname = bonusBtn.dataset.sname;
        const isEn = getLang() === "en";

        const valStr = await showCustomPrompt({
            title: isEn ? "Add Bonus Points (+)" : "إضافة درجات بونص (+)",
            message: isEn ? `Enter bonus points for: ${sname}` : `أدخل درجات البونص للطالب: ${sname}`,
            defaultValue: "1",
            confirmText: isEn ? "Add" : "إضافة",
            cancelText: isEn ? "Cancel" : "إلغاء"
        });

        if (valStr !== null && valStr.trim() !== "") {
            const num = Math.abs(parseFloat(valStr)) || 0;
            if (num > 0) {
                await setStudentBonus(currentGradesCourseId, sid, num, false);
                showToast(isEn ? `(+${num}) bonus points added for ${sname}.` : `تمت إضافة (+${num}) بونص للطالب ${sname} وحُسب في المجموع.`, "success");
                renderGradesSheet(false);
            }
        }
        return;
    }

    // 2. النقر على زر الخصم (-)
    const minusBtn = e.target.closest(".btn-std-minus");
    if (minusBtn) {
        e.stopPropagation();
        const sid = minusBtn.dataset.sid;
        const sname = minusBtn.dataset.sname;
        const isEn = getLang() === "en";

        const valStr = await showCustomPrompt({
            title: isEn ? "Deduct Points (-)" : "خصم درجات (-)",
            message: isEn ? `Enter deduction points for: ${sname}` : `أدخل درجات الخصم على الطالب: ${sname}`,
            defaultValue: "1",
            confirmText: isEn ? "Deduct" : "خصم",
            cancelText: isEn ? "Cancel" : "إلغاء"
        });

        if (valStr !== null && valStr.trim() !== "") {
            const num = Math.abs(parseFloat(valStr)) || 0;
            if (num > 0) {
                await setStudentBonus(currentGradesCourseId, sid, -num, false);
                showToast(isEn ? `(-${num}) deducted from ${sname}.` : `تم خصم (-${num}) من الطالب ${sname} وطُرح من المجموع.`, "warning");
                renderGradesSheet(false);
            }
        }
        return;
    }

    // 3. النقر على شارة البونص أو الخصم لتعديلها أو مسحها نهائياً
    const badgeVal = e.target.closest(".badge-bonus-val");
    if (badgeVal) {
        e.stopPropagation();
        const sid = badgeVal.dataset.sid;
        const sname = badgeVal.dataset.sname;
        const isEn = getLang() === "en";
        const currentVal = getStudentBonus(currentGradesCourseId, sid);

        const valStr = await showCustomPrompt({
            title: isEn ? "Edit / Remove Bonus or Deduction" : "تعديل أو مسح البونص / الخصم",
            message: isEn 
                ? `Current: (${currentVal > 0 ? '+' + currentVal : currentVal})\nEnter new value (e.g. +2 or -1), or 0 to remove:`
                : `القيمة الحالية: (${currentVal > 0 ? '+' + currentVal : currentVal})\nأدخل القيمة الجديدة (مثال: 2 أو -1) أو اكتب 0 للمسح:`,
            defaultValue: String(currentVal),
            confirmText: isEn ? "Update" : "حفظ التعديل",
            cancelText: isEn ? "Cancel" : "إلغاء"
        });

        if (valStr !== null) {
            const cleanNum = parseFloat(valStr.replace(/[^0-9.-]/g, "")) || 0;
            if (cleanNum === 0) {
                await setStudentBonus(currentGradesCourseId, sid, 0, true);
                showToast(isEn ? "Bonus/Deduction removed." : "تم مسح البونص/الخصم وعاد المجموع لأصله.", "info");
            } else {
                await setStudentBonus(currentGradesCourseId, sid, cleanNum, true);
                showToast(isEn ? "Value updated." : "تم تحديث القيمة بنجاح.", "success");
            }
            renderGradesSheet(false);
        }
        return;
    }
    const btn = e.target.closest(".btn-remove-course-student");
    if (!btn) return;
    const sid = btn.dataset.sid;
    const sname = btn.dataset.sname;

    const isEn = getLang() === "en";
    const confirmed = await showCustomConfirm({
        title: isEn ? "Remove Student" : "إلغاء قيد الطالب",
        message: isEn 
            ? `Are you sure you want to remove student (${sname}) from this course?`
            : `هل أنت متأكد من حذف الطالب (${sname}) من هذا المقرر وإلغاء قيده؟`,
        confirmText: isEn ? "Remove" : "حذف",
        cancelText: isEn ? "Cancel" : "إلغاء",
        isDanger: true
    });

    if (!confirmed) return;

    try {
        const targetStudent = AppState.students.find(s => String(s.studentId) === String(sid));
        const docId = (targetStudent && targetStudent.id) ? targetStudent.id : sid;

// 1. إلغاء قيده وحذف درجاته وسجلاته من السيرفر السحابي
        await updateDoc(doc(db, "students", docId), {
            enrolledCourses: arrayRemove(currentGradesCourseId),
            [`sections.${currentGradesCourseId}`]: deleteField()
        });

        try {
            await updateDoc(doc(db, "course_grades", currentGradesCourseId), {
                [`scores.${sid}`]: deleteField()
            });
        } catch(e) {}

        // 2. تحديث قائمة الطلاب المحلية فوراً
        if (targetStudent) {
            targetStudent.enrolledCourses = (targetStudent.enrolledCourses || []).filter(cid => cid !== currentGradesCourseId);
            if (targetStudent.sections) delete targetStudent.sections[currentGradesCourseId];
        }
        AppState.records = AppState.records.filter(r => !(String(r.studentId) === String(sid) && r.courseId === currentGradesCourseId));

        localStorage.setItem("muc_offline_students", JSON.stringify(AppState.students));
scheduleOfflineCacheSave();
        const gradeData = getCourseGradesData(currentGradesCourseId);
        if (gradeData.scores && gradeData.scores[sid]) {
            delete gradeData.scores[sid];
            localStorage.setItem(`muc_grades_${currentGradesCourseId}`, JSON.stringify(gradeData));
        }

        // 3. إعادة رسم كافة الشاشات فوراً لتوحيد العدد في كل مكان
        renderGradesSheet(false);
        renderCourseSheet();
        populateDashboardUI();

        showToast(isEn ? `Student (${sname}) removed successfully.` : `تم إلغاء قيد الطالب (${sname}) بنجاح.`, "info");
    } catch (err) {
        showToast((isEn ? "Failed to remove student: " : "تعذر إلغاء قيد الطالب: ") + err.message, "danger");
    }
});
	
	// أحداث الفلترة والترتيب
	document.getElementById("grades-course-select")?.addEventListener("change", (e) => {
	    currentGradesCourseId = e.target.value;
	    renderGradesSheet(true); // جلب سحابي للمقرر الجديد فقط
	});
	document.getElementById("grades-search-input")?.addEventListener("input", (e) => {
	    gradesSearchQuery = e.target.value;
	    // فلترة محلية سريعة بدون إعادة جلب من فايربيز
	    const course = AppState.courses.find(c => c.id === currentGradesCourseId);
	    if (course) {
	        const rows = document.querySelectorAll("#table-grades-sheet tbody tr");
	        const q = gradesSearchQuery.toLowerCase().trim();
	        rows.forEach(r => {
	            const sid = r.dataset.sid || "";
	            const text = r.innerText.toLowerCase();
	            r.style.display = (!q || text.includes(q) || sid.includes(q)) ? "" : "none";
	        });
	    }
	});
	document.getElementById("grades-sort-select")?.addEventListener("change", (e) => {
	    gradesSortMode = e.target.value;
	    renderGradesSheet(false); // 0 قراءات من فايربيز
	});
	document.getElementById("grades-group-filter")?.addEventListener("change", () => renderGradesSheet(false));
// تحديث فوري بمجرد الرجوع لتبويب المتصفح (يمنع تأخير Chrome في التبويبات الخلفية)
let _lastHiddenAt = 0;
	document.addEventListener("visibilitychange", () => {
	    if (document.visibilityState === "hidden") { _lastHiddenAt = Date.now(); return; }
	    if (document.visibilityState === "visible" && navigator.onLine && (Date.now() - _lastHiddenAt) > 5 * 60 * 1000) {
	        if (document.getElementById("view-grades")?.classList.contains("active")) {
	            renderGradesSheet(true);
	        } else if (document.getElementById("view-sheet")?.classList.contains("active") && AppState.sheetCourse) {
	            ensureCourseDataLoaded(AppState.sheetCourse.id, true).then(() => renderCourseSheet());
	        }
	    }
	});
	
	// ==========================================
	// دالة جلب بيانات الدرجات السحابية المحسنة
	// ==========================================
	function getCourseGradesData(courseId) {
	    if (!courseId && AppState.courses && AppState.courses.length > 0) {
	        courseId = currentGradesCourseId || AppState.courses[0].id;
	    }
	    if (!courseId) {
	        return {
	            columns: [],
	            scores: {},
	            rules: []
	        };
	    }
	
	    if (!AppState.courseGradesCache[courseId]) {
	        const raw = localStorage.getItem(`muc_grades_${courseId}`);
	        if (raw) {
	            try { AppState.courseGradesCache[courseId] = JSON.parse(raw); } catch (e) {}
	        }
	    }
	
	    let data = AppState.courseGradesCache[courseId];
	    if (!data || typeof data !== "object") {
	        data = {
	            columns: [],
	            scores: {},
	            rules: []
	        };
	        AppState.courseGradesCache[courseId] = data;
	    }
	
	    if (!data.columns || !Array.isArray(data.columns)) {
	        data.columns = [];
	    }
	

	
	    return data;
	}
	
	async function fetchCourseGradesFromCloud(courseId) {
	    if (!courseId && AppState.courses && AppState.courses.length > 0) {
	        courseId = currentGradesCourseId || AppState.courses[0].id;
	    }
	    if (!courseId) return getCourseGradesData(null);
	
	    try {
	        const snap = await getDoc(doc(db, "course_grades", courseId));
	        if (snap.exists()) {
	            const fetched = snap.data() || {};
	            if (!fetched.columns || !Array.isArray(fetched.columns)) {
	                fetched.columns = [];
	            }
	            AppState.courseGradesCache[courseId] = fetched;
	            localStorage.setItem(`muc_grades_${courseId}`, JSON.stringify(fetched));
	        } else {
	            const initialData = getCourseGradesData(courseId);
	            await setDoc(doc(db, "course_grades", courseId), initialData, { merge: true });
	        }
	    } catch (e) {
	        console.warn("Cloud grades fetch warning:", e);
	    }
	    return getCourseGradesData(courseId);
	}
	
	// ==========================================
	// دالة تصدير الإكسيل المحدثة (مطابقة الشاشة 100%)
	// ==========================================
	async function exportGradesToExcel() {
	    if (typeof ExcelJS === "undefined") {
	        showToast("جاري تهيئة محرك Excel السريع...", "info");
	        await loadDynamicScript("https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js");
	    }
	
	    if (!currentGradesCourseId && AppState.courses && AppState.courses.length > 0) {
	        currentGradesCourseId = AppState.courses[0].id;
	    }
	
	    let course = AppState.courses.find(c => c.id === currentGradesCourseId);
	    if (!course && AppState.courses && AppState.courses.length > 0) {
	        course = AppState.courses[0];
	        currentGradesCourseId = course.id;
	    }
	    if (!course) return;
	
let gradeData = getCourseGradesData(course.id);
	    let hiddenCols = getMyHiddenCols(course.id);
	    let excelExcluded = getExcelExcludedCols(course.id);
	    // استبعاد الأعمدة المخفية شخصياً أو التي ضغط الدكتور على زر العين لإخفائها من الإكسيل
	    let columns = (gradeData.columns || []).filter(c => !hiddenCols.includes(c.id) && !excelExcluded.includes(c.id));
	
	    const scores = gradeData.scores || {};
	    const me = AppState.currentDoctor || {};
	    const isTA = me.role === "ta";
	
	    let allCourseStudents = AppState.students.filter(s => 
	        (s.enrolledCourses && s.enrolledCourses.includes(course.id)) ||
	        (s.sections && s.sections[course.id])
	    );
	    if (allCourseStudents.length === 0 && AppState.students.length > 0) {
	        allCourseStudents = [...AppState.students];
	    }
	
	    let students = [];
	    const groupSelect = document.getElementById("grades-group-filter");
	
	    if (isTA) {
	        const mySlots = getStaffSlotsForCourse(course, me.uid);
	        const myAllowedGroups = new Set(mySlots.map(s => s.groupName));
	
	        students = allCourseStudents.filter(s => {
	            const sec = (s.sections || {})[course.id];
	            if (!sec) return false;
	            if (typeof sec === "string") return sec === me.uid;
	            const stdGroup = normalizeGroup(sec.group || sec.groupName || "");
	            return sec.taId === me.uid || 
	                   (Array.isArray(sec.taIds) && sec.taIds.includes(me.uid)) ||
	                   (stdGroup && myAllowedGroups.has(stdGroup));
	        });
	
	        if (groupSelect && groupSelect.value && groupSelect.value !== "ALL") {
	            students = students.filter(s => {
	                const sec = (s.sections || {})[course.id];
	                return sec && (sec.group === groupSelect.value || sec.groupName === groupSelect.value);
	            });
	        }
} else {
	        const isPraxis = String(course.id || "").toLowerCase().includes("praxis") ||
	                         String(course.courseCode || "").toLowerCase().includes("praxis") ||
	                         String(course.courseName || "").toLowerCase().includes("praxis");
	        const targetLec = getTargetLectureNum(course);
	        if (isPraxis && targetLec > 0) {
	            students = allCourseStudents.filter(std => PRAXIS_LEC_MAP.get(String(std.studentId).trim()) === targetLec);
	        } else {
	            students = [...allCourseStudents];
	        }
	    }
	
	    const q = (gradesSearchQuery || "").toLowerCase().trim();
	    if (q) {
	        students = students.filter(s => String(s.studentId).includes(q) || (s.name || "").toLowerCase().includes(q));
	    }
	
	    students.forEach(std => {
	        std._calcTotal = computeStudentTotal(std.studentId, gradeData);
	    });
	
	    students.sort((a, b) => {
	        if (gradesSortMode === "total_desc") return b._calcTotal - a._calcTotal;
	        if (gradesSortMode === "total_asc") return a._calcTotal - b._calcTotal;
	        if (gradesSortMode === "id_asc") return String(a.studentId).localeCompare(String(b.studentId));
	        if (gradesSortMode === "id_desc") return String(b.studentId).localeCompare(String(a.studentId));
	        if (gradesSortMode === "name_asc") return (a.name || "").localeCompare(b.name || "", undefined, { numeric: true, sensitivity: 'base' });
	        if (gradesSortMode === "name_desc") return (b.name || "").localeCompare(a.name || "", undefined, { numeric: true, sensitivity: 'base' });
	        return 0;
	    });
	
	    const isEn = getLang() === "en";
	    const wb = new ExcelJS.Workbook();
	    const ws = wb.addWorksheet(isEn ? "Grades Sheet" : "كشف الدرجات", {
	        views: [{ rightToLeft: !isEn, state: "frozen", xSplit: 3, ySplit: 3 }]
	    });
	
	    const totalCols = 3 + columns.length + (columns.length >= 2 ? 1 : 0);
	    const thin = { style: "thin", color: { argb: "FFCBD5E1" } };
	    const border = { top: thin, left: thin, bottom: thin, right: thin };
	    const center = { horizontal: "center", vertical: "middle", wrapText: false };
	    const nameAlign = { horizontal: isEn ? "left" : "right", vertical: "middle", wrapText: false, indent: 1 };
	
	    const paint = (cell, bg, color = "0F172A", bold = false, isName = false) => {
	        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF" + bg } };
	        cell.font = { name: "Arial", size: 11, bold, color: { argb: "FF" + color } };
	        cell.alignment = isName ? nameAlign : center;
	        cell.border = border;
	    };
	
	    // الصف 1: الهيدر
	    ws.mergeCells(1, 1, 1, totalCols);
	    const titleCell = ws.getCell(1, 1);
	    titleCell.value = isEn 
	        ? `May University in Cairo — Grades & Coursework Sheet: ${course.courseName} (${course.courseCode})`
	        : `جامعة مايو بالقاهرة — كشف رصد درجات وأعمال سنة مقرر: ${course.courseName} (${course.courseCode})`;
	    paint(titleCell, "7A0C16", "FFFFFF", true);
	    ws.getRow(1).height = 28;
	
	    // الصف 2: البيانات
	    ws.mergeCells(2, 1, 2, totalCols);
	    const subCell = ws.getCell(2, 1);
	    subCell.value = isEn
	        ? `Semester: ${CONFIG.semester.name} — Year ${course.academicYear || 2} — Students: ${students.length}`
	        : `الفصل الدراسي: ${CONFIG.semester.name} — الفرقة ${course.academicYear || 2} — عدد الطلاب: ${students.length}`;
	    paint(subCell, "F1F5F9", "334155");
	    ws.getRow(2).height = 20;
	
	    // الصف 3: العناوين
	    const headers = [
	        "#", 
	        isEn ? "Academic ID" : "الرقم الجامعي", 
	        isEn ? "Student Name" : "اسم الطالب", 
	        ...columns.map(c => `${c.title} (${c.max || 10})`), 
	        ...(columns.length >= 2 ? [isEn ? "Total" : "المجموع"] : [])
	    ];
	    const hr = ws.getRow(3);
	    hr.values = headers;
	    hr.height = 30;
	    hr.eachCell(c => paint(c, "7A0C16", "FFFFFF", true));
	
	    // تعبئة درجات الطلاب
	    students.forEach((std, i) => {
	        const stdScores = scores[std.studentId] || {};
	        let total = std._calcTotal || 0;
const rowVals = columns.map(col => {
	            const s = stdScores[col.id];
	            if (s !== undefined && s !== "") {
                    const isAbsent = String(s).toLowerCase() === "absent" || s === "غائب" || s === "a" || s === "غ";
                    if (isAbsent) return isEn ? "Absent" : "غائب";
	                return parseFloat(s);
	            }
	            return "-";
	        });
	
	        const rowContent = [i + 1, std.studentId, std.name, ...rowVals];
	        if (columns.length >= 2) rowContent.push(total);
	
	        const row = ws.addRow(rowContent);
	        row.height = 22;
	
	        let excelRowBg = i % 2 === 0 ? "F8FAFC" : "FFFFFF";
	        const rules = gradeData.rules || [];
	        for (const rule of rules) {
	            let actualValue = rule.target === "total" ? total : (stdScores[rule.target] !== undefined ? parseFloat(stdScores[rule.target]) : 0);
	            const targetVal = parseFloat(rule.val);
	            let isMatch = false;
	            if (rule.op === "<") isMatch = actualValue < targetVal;
	            else if (rule.op === "<=") isMatch = actualValue <= targetVal;
	            else if (rule.op === ">=") isMatch = actualValue >= targetVal;
	            else if (rule.op === ">") isMatch = actualValue > targetVal;
	            else if (rule.op === "==") isMatch = actualValue === targetVal;
	
	            if (isMatch) {
	                excelRowBg = rule.color.replace("#", "");
	                break;
	            }
	        }
	
	        row.eachCell((cell, colIdx) => {
	            if (columns.length >= 2 && colIdx === totalCols) {
	                paint(cell, "DCFCE7", "15803D", true);
	            } else {
	                paint(cell, excelRowBg, "0F172A", false, colIdx === 3);
	            }
	        });
	    });
	
	    const longestNameLength = students.reduce((max, s) => Math.max(max, (s.name || "").length), 20);
	    const dynamicNameWidth = Math.max(longestNameLength + 6, 48);
	
	    ws.getColumn(1).width = 6;
	    ws.getColumn(2).width = 18;
	    ws.getColumn(3).width = dynamicNameWidth;
	    for (let c = 4; c <= totalCols; c++) ws.getColumn(c).width = 16;
	
	    const buf = await wb.xlsx.writeBuffer();
	    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
	    const a = document.createElement("a");
	    a.href = URL.createObjectURL(blob);
	    a.download = `MUC_${course.courseCode}_Grades_${new Date().toISOString().slice(0, 10)}.xlsx`;
	    a.click();
	    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
	    showToast("تم استخراج شيت إكسيل الدرجات بنجاح!", "success");
	}
	
	window.exportGradesToExcel = exportGradesToExcel;
	document.getElementById("btn-export-grades-excel")?.addEventListener("click", exportGradesToExcel);
	// فتح نافذة إدارة شروط التلوين الذكية بدعم اللغتين واستخراج اسم العمود الفعلي
	document.getElementById("btn-grades-rules")?.addEventListener("click", () => {
	    if (!currentGradesCourseId) return;
	    const course = AppState.courses.find(c => c.id === currentGradesCourseId);
	    if (!course) return;
	
	    const isEn = getLang() === "en";
	    const gradeData = getCourseGradesData(course.id);
	    const hiddenCols = getMyHiddenCols(course.id);
// تنقية مصفوفة الأعمدة ومنع أي تكرار للمعرفات البرمجية
    const uniqueColsMap = new Map();
    (gradeData.columns || []).forEach(c => {
        if (c && c.id && !uniqueColsMap.has(c.id)) {
            uniqueColsMap.set(c.id, c);
        }
    });
    gradeData.columns = Array.from(uniqueColsMap.values());
    const visibleColumns = gradeData.columns.filter(c => !hiddenCols.includes(c.id));	
	    const targetSelect = document.getElementById("rule-target");
	    targetSelect.innerHTML = "";
	    
	    // المجموع الكلي أو Grand Total حسب لغة الواجهة
	    if (visibleColumns.length >= 2) {
	        targetSelect.innerHTML += `<option value="total">${isEn ? "Grand Total" : "المجموع الكلي"}</option>`;
	    }
	    visibleColumns.forEach(col => {
	        const optionLabel = isEn ? `[${col.title}] Score` : `درجة عمود [${col.title}]`;
	        targetSelect.innerHTML += `<option value="${col.id}">${escapeHtml(optionLabel)}</option>`;
	    });
	
	    renderRulesListInModal(gradeData.rules || []);
	    document.getElementById("modal-grades-rules").classList.remove("d-none");
	});
	
	// عرض الشروط مع استخراج اسم العمود الحقيقي بدلاً من col_xxxxxx
	function renderRulesListInModal(rules) {
	    const listEl = document.getElementById("grades-rules-list");
	    if (!listEl) return;
	    listEl.innerHTML = "";
	
	    const isEn = getLang() === "en";
	
	    if (rules.length === 0) {
	        listEl.innerHTML = `<div style="text-align:center; color:var(--text-sub); font-size:11.5px; padding:8px;">${isEn ? "No active rules. Rows appear in standard white." : "لا توجد شروط نشطة حالياً. الصفوف تظهر باللون الأبيض العادي."}</div>`;
	        return;
	    }
	
	    // الرموز والعمليات حسب اللغة
	    const opSymbols = isEn 
	        ? { "<": "less than (<)", "<=": "less than or equal (≤)", ">=": "greater than or equal (≥)", ">": "greater than (>)", "==": "equals (=)" }
	        : { "<": "أقل من", "<=": "أقل من أو يساوي", ">=": "أكبر من أو يساوي", ">": "أكبر من", "==": "يساوي" };
	
	    const gradeData = getCourseGradesData(currentGradesCourseId);
	    const columns = (gradeData && gradeData.columns) || [];
	
	    rules.forEach((r, idx) => {
	        const item = document.createElement("div");
	        item.style.cssText = "display:flex; justify-content:space-between; align-items:center; padding:6px 8px; margin-bottom:4px; border-radius:4px; border:1px solid #CBD5E1; background:#fff; font-size:12px;";
	        
	        // جلب اسم العمود الحقيقي وليس الـ ID
	        let targetName = "";
	        if (r.target === "total") {
	            targetName = isEn ? "Grand Total" : "المجموع الكلي";
	        } else {
	            const foundCol = columns.find(c => c.id === r.target);
	            targetName = foundCol ? foundCol.title : r.target;
	        }
	
	        const conditionText = isEn
	            ? `If <b>${escapeHtml(targetName)}</b> is ${opSymbols[r.op] || r.op} <b>${r.val}</b>`
	            : `إذا كان <b>${escapeHtml(targetName)}</b> ${opSymbols[r.op] || r.op} <b>${r.val}</b>`;
	
	        item.innerHTML = `
	            <div style="display:flex; align-items:center; gap:8px;">
	                <span style="display:inline-block; width:18px; height:18px; border-radius:3px; background:${r.color}; border:1px solid #94A3B8;"></span>
	                <span>${conditionText}</span>
	            </div>
	            <button type="button" class="btn-del-rule" data-rule-idx="${idx}" style="border:none; background:none; color:#DC2626; cursor:pointer; font-size:13px;" title="${isEn ? 'Delete Rule' : 'حذف الشرط'}">
	                <i class="fa-solid fa-trash"></i>
	            </button>
	        `;
	        listEl.appendChild(item);
	    });
	}
	
	// حفظ شرط جديد
	document.getElementById("form-add-grade-rule")?.addEventListener("submit", (e) => {
	    e.preventDefault();
	    if (!currentGradesCourseId) return;
	
	    const target = document.getElementById("rule-target").value;
	    const op = document.getElementById("rule-op").value;
	    const val = parseFloat(document.getElementById("rule-val").value);
	    const color = document.getElementById("rule-color").value;
	
	    const gradeData = getCourseGradesData(currentGradesCourseId);
	    if (!gradeData.rules) gradeData.rules = [];
	
	    gradeData.rules.push({ target, op, val, color });
	syncGradesToCloud(currentGradesCourseId);
	    renderRulesListInModal(gradeData.rules);
	    renderGradesSheet();
	    showToast("تمت إضافة شرط التلوين بنجاح وتطبيقه على الجدول!", "success");
	    document.getElementById("rule-val").value = "";
	});
	
	// حذف شرط
	document.getElementById("grades-rules-list")?.addEventListener("click", (e) => {
	    const btn = e.target.closest(".btn-del-rule");
	    if (!btn) return;
	    const idx = parseInt(btn.dataset.ruleIdx, 10);
	
	    const gradeData = getCourseGradesData(currentGradesCourseId);
	    gradeData.rules.splice(idx, 1);
	    saveCourseGradesData(currentGradesCourseId, gradeData);
	
	    renderRulesListInModal(gradeData.rules);
	    renderGradesSheet();
	    showToast("تم حذف الشرط وعادت الصفوف لطبيعتها.", "info");
	});
	
// ==========================================
	// محرك تثبيت البرنامج الذكي (يختفي تلقائياً إذا كان التطبيق مُثبتاً)
	// ==========================================
	const pwaTopBtn = document.getElementById("btn-pwa-install");

	async function syncPWAInstallButtonVisibility() {
	    if (!pwaTopBtn) return;

	    const isStandalone = window.matchMedia("(display-mode: standalone)").matches ||
	                         window.matchMedia("(display-mode: window-controls-overlay)").matches ||
	                         window.navigator.standalone === true;

	    // فحص ما إذا كان المتصفح يكتشف وجود التطبيق مثبتاً بالفعل على النظام
	    let isRelatedInstalled = false;
	    if ("getInstalledRelatedApps" in navigator) {
	        try {
	            const relatedApps = await navigator.getInstalledRelatedApps();
	            if (relatedApps && relatedApps.length > 0) isRelatedInstalled = true;
	        } catch (e) {}
	    }

	    if (isStandalone || isRelatedInstalled || !window.deferredPrompt) {
	        pwaTopBtn.classList.add("d-none");
	    } else {
	        pwaTopBtn.classList.remove("d-none");
	    }
	}

	syncPWAInstallButtonVisibility();

	window.addEventListener("beforeinstallprompt", (e) => {
	    e.preventDefault();
	    window.deferredPrompt = e;
	    syncPWAInstallButtonVisibility();
	});

	async function triggerPWAInstall() {
	    const isEn = getLang() === "en";
	    const promptEvent = window.deferredPrompt;

	    if (promptEvent) {
	        promptEvent.prompt();
	        const { outcome } = await promptEvent.userChoice;
	        if (outcome === "accepted") {
	            window.deferredPrompt = null;
	            pwaTopBtn?.classList.add("d-none");
	            showToast(isEn ? "Installing application..." : "جاري تثبيت المنظومة على جهازك...", "success");
	        }
	    } else {
	        pwaTopBtn?.classList.add("d-none");
	    }
	}

	pwaTopBtn?.addEventListener("click", triggerPWAInstall);

	window.addEventListener("appinstalled", () => {
	    window.deferredPrompt = null;
	    pwaTopBtn?.classList.add("d-none");
	    const isEn = getLang() === "en";
	    showToast(isEn ? "App installed successfully!" : "تم تثبيت البرنامج بنجاح على جهازك.", "success");
	});
	// صفارة إنذار إلكترونية طريفة باستخدام Web Audio API المدمجة (بدون ملفات صوتية خارجية)
	function playRadarSiren() {
	    try {
	        const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
	        const osc = audioCtx.createOscillator();
	        const gain = audioCtx.createGain();
	        osc.connect(gain);
	        gain.connect(audioCtx.destination);
	        osc.type = "sawtooth";
	        gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
	
	        const now = audioCtx.currentTime;
	        // تردد صفارة شرطة سريعة
	        osc.frequency.setValueAtTime(500, now);
	        osc.frequency.linearRampToValueAtTime(1100, now + 0.2);
	        osc.frequency.linearRampToValueAtTime(500, now + 0.4);
	        osc.frequency.linearRampToValueAtTime(1100, now + 0.6);
	        osc.frequency.linearRampToValueAtTime(500, now + 0.8);
	
	        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.95);
	        osc.start(now);
	        osc.stop(now + 0.95);
	    } catch (e) {
	        console.warn("تعذر تشغيل الصوت:", e);
	    }
	}
	
	let radarDismissTimer = null;
	let radarUnsubscribe = null;
	
	// عرض القفشة فور رصدها
	function showRadarAlert(alertData) {
	    const banner = document.getElementById("radar-alert-banner");
	    const mainMsg = document.getElementById("radar-main-msg");
	    const jokeSub = document.getElementById("radar-joke-sub");
	    const timeEl = document.getElementById("radar-time");
	    if (!banner || !mainMsg) return;
	
	    playRadarSiren();
	
	    if (timeEl) timeEl.innerText = new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
	
	    if (alertData.type === "SAME_DEVICE") {
	        mainMsg.innerHTML = `🚨 قفشة جهاز مكرر: الطالب <b style="color:#FDE047;">[${escapeHtml(alertData.originalStudentName)}]</b> بيحاول يسجل لزميله <b style="color:#FDE047;">[${escapeHtml(alertData.targetStudentName)}]</b> من نفس الموبايل!`;
	        jokeSub.innerText = "الجدعنة حلوة يا بشمهندس.. بس مش في الحضور! سيب صاحبك يصحى ييجي! 😂🕵️‍♂️";
	    } else if (alertData.type === "EXPIRED_SCREENSHOT") {
	        mainMsg.innerHTML = `🚨 قفشة واتساب: الطالب <b style="color:#FDE047;">[${escapeHtml(alertData.targetStudentName)}]</b> بيحاول يسجل بلقطة شاشة (سكرين شوت) مبعوتة له!`;
	        jokeSub.innerText = "الباركود بيتجدد كل 15 ثانية يا هندسة.. السكرين شوت دي تبلوها وتشربوا ميتها! 😂📲";
	    }
	
	    banner.classList.remove("d-none");
	    banner.classList.add("radar-shake-anim");
	    setTimeout(() => banner.classList.remove("radar-shake-anim"), 800);
	
	    // إخفاء تلقائي بعد 10 ثوانٍ
	    clearTimeout(radarDismissTimer);
	    radarDismissTimer = setTimeout(() => {
	        banner.classList.add("d-none");
	    }, 10000);
	}
	
	// زر إغلاق القفشة يدوياً
	document.getElementById("btn-close-radar")?.addEventListener("click", () => {
	    document.getElementById("radar-alert-banner")?.classList.add("d-none");
	});

	window.AppState = AppState;
		window.openFullScaleQRModal = openFullScaleQRModal;
	window.buildCourseMatrix = buildCourseMatrix;
	window.standingOf = standingOf;
	window.computeStudentTotal = computeStudentTotal;
	window.getCourseGradesData = getCourseGradesData;
	window.getCurrentGradesCourseId = () => currentGradesCourseId;
	
	// ========================================================
	// 📴 محرك الحضور بدون إنترنت والمزامنة التلقائية (Offline Roll Call Engine)
	// ========================================================
let currentOfflineCourse = null;
	let currentOfflineType = "lecture";
	let currentOfflineGroup = "";
	let currentOfflineRoom = "";
	let currentOfflineLecNo = 1;
	let offlineStudentsState = new Map();

// 1. فتح نافذة اختيار نمط الحضور الأوفلاين (QR بروجيكتور أو كشف يدوي)
	let offQrCountdownTimer = null;
	let offQrSecondsRemaining = 15;
	let offCurrentSessionId = null;

	document.addEventListener("click", (e) => {
	    const btn = e.target.closest(".btn-start-offline");
	    if (!btn) return;
	    e.preventDefault();

	    const courseId = btn.dataset.courseId;
	    const course = AppState.courses.find(c => c.id === courseId);
	    if (!course) return;

	    currentOfflineCourse = course;
	    currentOfflineType = btn.dataset.type || "lecture";
	    currentOfflineGroup = btn.dataset.group || "";
	    currentOfflineRoom = btn.dataset.room || course.room || "قاعة السكشن";
	    currentOfflineLecNo = parseInt(btn.dataset.lectureNo, 10) || 1;

	    const isEn = getLang() === "en";
	    const chooseTitle = document.getElementById("choose-offline-course-title");
	    const chooseSub = document.getElementById("choose-offline-course-sub");
	    if (chooseTitle) chooseTitle.innerText = isEn ? `Offline Attendance: ${course.courseName}` : `تسجيل حضور أوفلاين: ${course.courseName}`;
	    if (chooseSub) chooseSub.innerText = isEn ? "Select check-in mode for this session:" : "اختر طريقة تسجيل الحضور في هذه المحاضرة:";

	    document.getElementById("modal-choose-offline-type")?.classList.remove("d-none");
	});

	// إغلاق نافذة الاختيار
	document.getElementById("btn-cancel-offline-choice")?.addEventListener("click", () => {
	    document.getElementById("modal-choose-offline-type")?.classList.add("d-none");
	});

	// الخيار 1: فتح الكشف اليدوي
	document.getElementById("btn-opt-offline-manual")?.addEventListener("click", () => {
	    document.getElementById("modal-choose-offline-type")?.classList.add("d-none");
	    if (!currentOfflineCourse) return;

	    const isEn = getLang() === "en";
	    const isTA = (AppState.currentDoctor || {}).role === "ta";

let students = AppState.students.filter(s => isStudentInCourse(s, currentOfflineCourse));
if (isTA && currentOfflineGroup && !isFullCohortGroup(currentOfflineGroup)) {
	students = students.filter(s => {
	            const sec = (s.sections || {})[currentOfflineCourse.id];
	            const stdGrp = typeof sec === "string" ? sec : (sec ? (sec.group || sec.groupName) : "");
	            return normalizeGroup(stdGrp) === currentOfflineGroup;
	        });
	    }

	    offlineStudentsState.clear();
	    students.forEach(s => offlineStudentsState.set(String(s.studentId), false));

	    const titleEl = document.getElementById("offline-modal-title");
	    const subEl = document.getElementById("offline-modal-sub");
	    if (titleEl) titleEl.innerText = isEn ? `Offline Roll Call: ${currentOfflineCourse.courseName}` : `كشف حضور يدوي: ${currentOfflineCourse.courseName}`;
	    if (subEl) subEl.innerText = isEn ? `Room: ${currentOfflineRoom} — Stored locally` : `القاعة: ${currentOfflineRoom} — السجل يُحفظ على الجهاز`;

	    renderOfflineTable();
	    document.getElementById("modal-offline-attendance")?.classList.remove("d-none");
	});

	// الخيار 2: فتح شاشة بروجيكتور الـ QR الأوفلاين وتشغيل مؤقت الـ 10 ثوانٍ
	document.getElementById("btn-opt-offline-qr")?.addEventListener("click", () => {
	    document.getElementById("modal-choose-offline-type")?.classList.add("d-none");
	    if (!currentOfflineCourse) return;

	    openOfflineQRPresenter(currentOfflineCourse, currentOfflineLecNo, currentOfflineRoom, currentOfflineType, currentOfflineGroup);
	});

	// دالة تشغيل البروجيكتور الأوفلاين
	function openOfflineQRPresenter(course, lectureNo, room, type, group) {
	    const modal = document.getElementById("offline-projector-modal");
	    if (!modal) return;

	    const isEn = getLang() === "en";
	    const typeLabel = type === "lab" ? (isEn ? "Lab" : "معمل") : (type === "section" ? (isEn ? "Section" : "سكشن") : (isEn ? "Lecture" : "محاضرة"));
	    const grpText = group ? ` (${group})` : "";

	    document.getElementById("off-projector-course-name").innerText = `${course.courseName} (${course.courseCode})`;
	    document.getElementById("off-projector-meta-info").innerText = `Room: ${room} — ${typeLabel} #${lectureNo}${grpText} — May University in Cairo`;

	    offCurrentSessionId = `off_${course.id}_L${lectureNo}_${Date.now()}`;
	    offQrSecondsRemaining = 15;
	    modal.classList.remove("d-none");

		// 🛡️ تسجيل وحفظ جلسة الأوفلاين فوراً لمنع اختفائها عند الريفريش
    const meUser = AppState.currentDoctor || {};
    const todayStr = new Date().toLocaleDateString("en-CA");
const isPraxis = String(course.id).toLowerCase().includes("praxis");
    const unifiedName = isPraxis ? "Praxis Programming" : course.courseName;
    const unifiedCode = isPraxis ? "PRAXIS" : course.courseCode;
    const finalRoom = isPraxis ? "201 A" : (room || course.room || "201 A");

    const offSessionObj = {
        id: offCurrentSessionId,
        sessionId: offCurrentSessionId,
        courseId: course.id,
        courseName: unifiedName,
        courseCode: unifiedCode,
        room: finalRoom,
        lectureNumber: lectureNo,
        sessionType: type || "lecture",
        hostRole: meUser.role === "ta" ? "ta" : "doctor",
        doctorId: meUser.uid || "",
        doctorName: meUser.name || meUser.email || "",
        group: group || "",
        status: "closed",
        qrOffline: true,
        finalized: false,
        startedAtDate: todayStr,
        startTime: { seconds: Math.floor(Date.now() / 1000) },
        semester: CONFIG.semester.name
    };

    if (!AppState.sessions.some(s => s.id === offCurrentSessionId)) {
        AppState.sessions.push(offSessionObj);
    }
    localStorage.setItem("muc_offline_sessions", JSON.stringify(AppState.sessions));

    const queue = JSON.parse(localStorage.getItem("muc_offline_queue") || "[]");
    if (!queue.some(q => q.id === offCurrentSessionId)) {
        queue.push({ kind: "qr", ...offSessionObj, startedAt: Date.now() });
        localStorage.setItem("muc_offline_queue", JSON.stringify(queue));
    }

setDoc(doc(db, "attendance_sessions", offCurrentSessionId), offSessionObj, { merge: true }).catch(() => {});

    if (AppState.sheetCourse && AppState.sheetCourse.id === course.id) {
        renderCourseSheet();
    }

	    // رسم الرمز لأول مرة
	    drawOfflineQRImage(course, lectureNo, room, type, group);

	    // بدء مؤقت الـ 10 ثوانٍ
	    clearInterval(offQrCountdownTimer);
	    const progressEl = document.getElementById("off-countdown-progress");
	    const secondsEl = document.getElementById("off-countdown-seconds");
	    const OFF_TOTAL = 15;
	    offQrSecondsRemaining = OFF_TOTAL;
		
offQrCountdownTimer = setInterval(() => {
	        if (window.isOfflineSessionPaused) {
	            if (secondsEl) secondsEl.innerText = "PAUSED ⏸️";
	            return;
	        }
	        offQrSecondsRemaining--;
	        const refresh = offQrSecondsRemaining <= 0;
	        if (refresh) offQrSecondsRemaining = OFF_TOTAL;

	        const secVal = offQrSecondsRemaining < 10 ? '0' + offQrSecondsRemaining : offQrSecondsRemaining;
	        const pct = (offQrSecondsRemaining / OFF_TOTAL) * 100;
	        const color = offQrSecondsRemaining <= 4 ? "#DC2626" : (offQrSecondsRemaining <= 8 ? "#F59E0B" : "#16A34A");

	        // الشاشة العادية + شاشة التكبير: نفس الشريط ونفس الألوان
	        [progressEl, document.getElementById("fullscale-progress")].forEach(bar => {
	            if (!bar) return;
	            bar.style.width = `${pct}%`;
	            bar.style.background = color;
	        });
	        if (secondsEl) secondsEl.innerText = `${secVal}s`;
	        const fsCount = document.getElementById("fullscale-countdown");
	        if (fsCount) fsCount.innerText = `Code refreshes in: ${secVal}s`;

	        if (refresh) {
	            drawOfflineQRImage(course, lectureNo, room, type, group);
	            if (typeof updateFullScaleQR === "function") updateFullScaleQR(true);
	        }
	    }, 1000);
	}

function drawOfflineQRImage(course, lectureNo, room, type, group) {
	    window.offCurrentPinCode = (typeof generateLecturePin === "function")
	        ? generateLecturePin(course, type, lectureNo, true)
	        : Math.floor(100000 + Math.random() * 900000);
	    const pin = window.offCurrentPinCode;

// حفظ كل PIN في الطابور المحلي وفي جلسات AppState ليُرفع للسيرفر فوراً أو عند عودة النت
	    try {
	        const oq = JSON.parse(localStorage.getItem("muc_offline_queue") || "[]");
	        const oi = oq.find(x => x.id === offCurrentSessionId);
	        if (oi) {
	            oi.pinHistory = [...new Set([...(oi.pinHistory || []), pin])];
	            oi.activePinCode = pin;
	            localStorage.setItem("muc_offline_queue", JSON.stringify(oq));
	        }
	        const memSess = (AppState.sessions || []).find(s => s.id === offCurrentSessionId);
	        if (memSess) {
	            memSess.pinHistory = [...new Set([...(memSess.pinHistory || []), pin])];
	            memSess.activePinCode = pin;
	            localStorage.setItem("muc_offline_sessions", JSON.stringify(AppState.sessions));
	        }
	    } catch (e) {}

// لو الدكتور عنده نت: ارفع الـ PIN للسيرفر بصلاحية 15 ثانية فقط مثل العداد
if (offCurrentSessionId) {
	        const offExpiresMs = Date.now() + 15000;
	        setDoc(doc(db, "attendance_sessions", offCurrentSessionId), {
	            activePinCode: pin,
	            pinExpiresAtMs: offExpiresMs,
	            pinClosed: false,
	            pinHistory: arrayUnion(pin)
	        }, { merge: true }).catch(() => {});
	        setDoc(doc(db, "attendance_pins", String(pin)), {
	            sessionId: offCurrentSessionId,
	            courseId: course.id || "",
	            courseName: course.courseName || "",
	            sessionType: type || "lecture",
	            group: group || "",
	            lectureNumber: lectureNo || 1,
	            createdAtMs: Date.now(),
	            expiresAtMs: offExpiresMs
	        }, { merge: true }).catch(() => {});
	    }

	    const target = document.getElementById("off-qr-target");
	    if (!target) return;
	    target.innerHTML = "";

// عرض الـ PIN في أول اللوحة اللي فيها الـ QR مع أزرار النطق الصوتي للأوفلاين
	    let offPinBox = document.getElementById("off-dynamic-pin");
	    if (!offPinBox) {
	        offPinBox = document.createElement("div");
	        offPinBox.id = "off-dynamic-pin";
	        offPinBox.style.cssText = "display:block; flex-shrink:0; align-self:center; position:relative; z-index:2; font-size:34px; font-weight:900; color:#FDE047; letter-spacing:10px; text-align:center; margin:0 auto 6px; background:#0F172A; padding:8px 18px; border-radius:10px; border:2px dashed #C59B27; font-family:monospace; width:fit-content; cursor:pointer;";
	        offPinBox.title = "اضغط لسماع الكود صوتياً (Click to speak PIN)";
	        offPinBox.onclick = () => speakLecturePin(window.offCurrentPinCode, true);

	        const progressEl = document.getElementById("off-countdown-progress");
	        let panel = target.parentElement;
	        while (panel && progressEl && !panel.contains(progressEl)) panel = panel.parentElement;
	        panel = panel || target.parentElement;

	        const offVoiceBar = createPinVoiceControlsBar(() => window.offCurrentPinCode);
	        panel.insertBefore(offVoiceBar, panel.firstChild);
	        panel.insertBefore(offPinBox, offVoiceBar);
	    }
	    offPinBox.innerText = pin;
	    updateAutoSpeakButtonsUI();
	    speakLecturePin(pin, false);
	    const timeSlot = Math.floor(Date.now() / 10000);
	    const studentBaseUrl = (CONFIG.urls && CONFIG.urls.studentPortal) || window.location.origin;
	    const token = `OFF_${course.id}_${timeSlot}_${Math.random().toString(36).substring(2, 6)}`;
	    const qrUrl = `${studentBaseUrl}?session=${offCurrentSessionId}&token=${token}&course=${course.id}&cname=${encodeURIComponent(course.courseName)}&lec=${lectureNo}&offline=1&ts=${Date.now()}`;
new QRCode(target, {
	        text: qrUrl,
	        width: 250,
	        height: 250,
	        colorDark: "#000000",
	        colorLight: "#FFFFFF",
	        correctLevel: QRCode.CorrectLevel.M
	    });

	    // 1. السماح بتكبير الباركود فوراً بمجرد الضغط على مربع الـ QR نفسه
	    target.style.cursor = "zoom-in";
	    target.title = "اضغط لتكبير الباركود لملء الشاشة (Click to Enlarge QR)";
	    target.onclick = () => openFullScaleQRModal(true);

// إزالة أي زر تكبير مكرر والاكتفاء بالزر الأصلي فقط
	    document.getElementById("btn-enlarge-offline-qr")?.remove();
	}

// إنهاء جلسة الـ QR الأوفلاين بنافذة تأكيد فوق البروجيكتور + حفظ علامة الانتظار (⏳)
	document.addEventListener("click", async (e) => {
	    const endBtn = e.target.closest("#btn-end-offline-qr, #btn-close-offline-qr, #offline-projector-modal .btn-danger");
	    if (!endBtn) return;
	    // التأكد أن الزر ليس زر ملء الشاشة أو زر تكبير الباركود
	    if (endBtn.id === "btn-off-fullscreen" || endBtn.id === "btn-enlarge-offline-qr") return;

	    e.preventDefault();
	    e.stopPropagation();
	    const isEn = getLang() === "en";

	    // 1. إظهار نافذة التأكيد فوق شاشة الأوفلاين مباشرة
	    const confirmed = await showCustomConfirm({
	        title: isEn ? "End Attendance Session" : "إنهاء جلسة الحضور",
	        message: isEn 
	            ? "Are you sure you want to end this attendance session? Students will no longer be able to check in." 
	            : "هل أنت متأكد من إنهاء جلسة الحضور لهذه المحاضرة؟ لن يتمكن الطلاب من تسجيل الحضور مجدداً.",
	        confirmText: isEn ? "End Session" : "إنهاء الجلسة",
	        cancelText: isEn ? "Continue Session" : "متابعة الحضور",
	        isDanger: true
	    });

	    if (!confirmed) return;

	    // 2. إيقاف الصوت التلقائي والمؤقت والخروج من ملء الشاشة وإغلاق البروجيكتور
	    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
	    if (document.fullscreenElement && document.exitFullscreen) {
	        document.exitFullscreen().catch(() => {});
	    }
	    document.getElementById("modal-qr-fullscale")?.classList.add("d-none");
	    clearInterval(offQrCountdownTimer);
	    document.getElementById("offline-projector-modal")?.classList.add("d-none");

// 3. حفظ الجلسة وإيقاف صلاحية الـ PIN فوراً على السيرفر
	    if (offCurrentSessionId) {
	        const sess = AppState.sessions.find(s => s.id === offCurrentSessionId);
	        if (sess) {
	            sess.status = "closed";
	            sess.finalized = false;
	        }
	        if (navigator.onLine) {
	            setDoc(doc(db, "attendance_sessions", offCurrentSessionId), {
	                activePinCode: null,
	                pinClosed: true
	            }, { merge: true }).catch(() => {});
	        }
	        scheduleOfflineCacheSave();
	        if (AppState.sheetCourse) renderCourseSheet();
	        populateDashboardUI();
	    }

	    showToast(
	        isEn 
	            ? "⏳ Offline session saved! Waiting for students to sync (Click ✔ in sheet header to finalize absences)." 
	            : "⏳ تم حفظ محاضرة الأوفلاين في وضع الانتظار! (اضغط ✔ أعلى العمود في الكشف عندما ترغب في اعتماد الغياب النهائي).", 
	        "success"
	    );
	});

// ========================================================
// 🔍 محرك تكبير الـ QR للشاشة الكاملة مع التكبير بالماوس والأزرار
// ========================================================
let currentQRZoomLevel = 1.0;

function openFullScaleQRModal(isOffline = false) {
    window._isCurrentFullScaleOffline = isOffline;
    currentQRZoomLevel = 1.0; // إعادة ضبط التكبير عند كل فتح

    let modal = document.getElementById("modal-qr-fullscale");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "modal-qr-fullscale";
        modal.style.cssText = "position:fixed; inset:0; background:rgba(10,15,30,0.98); z-index:2147483000; display:flex; flex-direction:column; align-items:center; justify-content:flex-start; padding:1.5rem; backdrop-filter:blur(10px); overflow-y:auto;";
        modal.innerHTML = `
            <!-- الهيدر: تم تنزيله تحت بـ margin-top مضبوط -->
            <div style="display:flex; justify-content:space-between; align-items:center; width:100%; max-width:600px; margin-top:28px; margin-bottom:14px;">
                <div>
                    <h3 id="fullscale-course-title" style="color:#fff; font-size:1.35rem; font-weight:800; margin:0;"></h3>
                    <p id="fullscale-meta-info" style="color:#94A3B8; font-size:0.85rem; margin:4px 0 0;"></p>
                </div>
                <button type="button" id="btn-close-fullscale-qr" style="background:#DC2626; color:#fff; border:none; padding:10px 22px; border-radius:8px; font-weight:800; cursor:pointer; display:flex; align-items:center; gap:8px; font-size:14px; box-shadow:0 4px 14px rgba(220,38,38,0.45); transition:transform 0.15s ease;">
                    <i class="fa-solid fa-compress"></i> <span>Close</span>
                </button>
            </div>
            
            <!-- الكود الرقمي: عريض وماسك عرض الباركود بالكامل من فوق -->
            <div id="fullscale-pin-wrapper" style="width:100%; max-width:580px; margin-bottom:12px; text-align:center;">
                <span style="display:block; font-size:11px; font-weight:800; color:#94A3B8; letter-spacing:2px; text-transform:uppercase; margin-bottom:4px;">Lecture Quick PIN</span>
                <div id="fullscale-pin-box" style="width:100%; box-sizing:border-box; font-size:52px; font-weight:900; color:#FDE047; letter-spacing:18px; text-align:center; background:rgba(0,0,0,0.65); padding:8px 0; border-radius:12px; border:2px dashed #C59B27; font-family:monospace; display:block;">
                    ------
                </div>
            </div>

            <!-- شريط أدوات التكبير والتصغير (+ / - / Reset) -->
            <div style="display:flex; align-items:center; gap:10px; margin-bottom:12px; background:rgba(255,255,255,0.08); padding:6px 16px; border-radius:30px; border:1px solid rgba(255,255,255,0.15);">
                <button type="button" id="btn-zoom-out-qr" style="background:rgba(255,255,255,0.15); color:#fff; border:none; width:32px; height:32px; border-radius:50%; font-size:16px; font-weight:900; cursor:pointer; display:flex; align-items:center; justify-content:center;">−</button>
                <span id="qr-zoom-level-text" style="color:#fff; font-size:12px; font-weight:800; min-width:45px; text-align:center;">100%</span>
                <button type="button" id="btn-zoom-in-qr" style="background:rgba(255,255,255,0.15); color:#fff; border:none; width:32px; height:32px; border-radius:50%; font-size:16px; font-weight:900; cursor:pointer; display:flex; align-items:center; justify-content:center;">+</button>
                <button type="button" id="btn-zoom-reset-qr" style="background:none; border:none; color:#94A3B8; font-size:11px; cursor:pointer; margin-inline-start:6px; text-decoration:underline;">Reset</button>
                <small style="color:#64748B; font-size:11px; margin-inline-start:8px;"><i class="fa-solid fa-computer-mouse"></i> Scroll mouse to zoom</small>
            </div>

            <!-- إطار الـ QR المكبر -->
            <div id="fullscale-qr-container-outer" style="overflow:visible; display:flex; align-items:center; justify-content:center; padding:10px;">
                <div id="fullscale-qr-box" style="background:#fff; padding:16px; border-radius:22px; box-shadow:0 0 70px rgba(197,155,39,0.35); display:flex; align-items:center; justify-content:center; transform-origin:center top; transition:transform 0.1s ease-out; cursor:grab;">
                    <div id="fullscale-qr-target"></div>
                </div>
            </div>

            <!-- شريط الثواني التنازلي -->
            <div style="width:100%; max-width:580px; margin-top:16px; text-align:center;">
                <div style="background:#334155; height:10px; border-radius:6px; overflow:hidden; margin-bottom:8px;">
                    <div id="fullscale-progress" style="width:100%; height:100%; background:#16A34A; transition:width 1s linear;"></div>
                </div>
                <span id="fullscale-countdown" style="color:#FDE047; font-weight:800; font-size:1rem; letter-spacing:0.5px;">Code refreshes in: 15s</span>
            </div>
        `;
        document.body.appendChild(modal);

        // إغلاق الشاشة
        document.getElementById("btn-close-fullscale-qr").onclick = () => {

            modal.classList.add("d-none");
        };
		document.getElementById("fullscale-pin-box").style.cursor = "pointer";
        document.getElementById("fullscale-pin-box").title = "Click to speak PIN";
        document.getElementById("fullscale-pin-box").onclick = () => {
            const p = window._isCurrentFullScaleOffline ? window.offCurrentPinCode : AppState.activeSession?.currentPinCode;
            speakLecturePin(p, true);
        };

        // التحكم في التكبير والتصغير بالأزرار
        const updateZoomTransform = () => {
            const box = document.getElementById("fullscale-qr-box");
            const label = document.getElementById("qr-zoom-level-text");
            if (box) box.style.transform = `scale(${currentQRZoomLevel})`;
            if (label) label.innerText = `${Math.round(currentQRZoomLevel * 100)}%`;
        };

        document.getElementById("btn-zoom-in-qr").onclick = () => {
            if (currentQRZoomLevel < 2.0) {
                currentQRZoomLevel = Math.min(2.0, currentQRZoomLevel + 0.15);
                updateZoomTransform();
            }
        };

        document.getElementById("btn-zoom-out-qr").onclick = () => {
            if (currentQRZoomLevel > 0.6) {
                currentQRZoomLevel = Math.max(0.6, currentQRZoomLevel - 0.15);
                updateZoomTransform();
            }
        };

        document.getElementById("btn-zoom-reset-qr").onclick = () => {
            currentQRZoomLevel = 1.0;
            updateZoomTransform();
        };

        // التكبير والتصغير باستخدام عجلة الماوس (Mouse Wheel)
        modal.addEventListener("wheel", (e) => {
            // لو مؤشر الماوس فوق الباركود أو الكونتينر بتاعه
            if (e.target.closest("#fullscale-qr-box, #fullscale-pin-wrapper, #fullscale-qr-container-outer")) {
                e.preventDefault();
                if (e.deltaY < 0) {
                    // Scroll لفوق = تكبير
                    currentQRZoomLevel = Math.min(2.0, currentQRZoomLevel + 0.08);
                } else {
                    // Scroll لتحت = تصغير
                    currentQRZoomLevel = Math.max(0.6, currentQRZoomLevel - 0.08);
                }
                updateZoomTransform();
            }
        }, { passive: false });

        window.addEventListener("keydown", (e) => {
            if (e.key === "Escape" && !modal.classList.contains("d-none")) {
                modal.classList.add("d-none");
            }
        });
    }

    modal.classList.remove("d-none");
    document.body.appendChild(modal);

    const curSec = isOffline ? (offQrSecondsRemaining || 15) : (AppState.qrSecondsRemaining || 15);
    const fsCount = document.getElementById("fullscale-countdown");
    const fsProg = document.getElementById("fullscale-progress");
    if (fsCount) fsCount.innerText = `Code refreshes in: ${curSec < 10 ? '0' + curSec : curSec}s`;
    if (fsProg) fsProg.style.width = `${(curSec / 15) * 100}%`;

    const box = document.getElementById("fullscale-qr-box");
    const label = document.getElementById("qr-zoom-level-text");
    if (box) box.style.transform = "scale(1)";
    if (label) label.innerText = "100%";

    updateFullScaleQR(isOffline);
}

function updateFullScaleQR(isOffline = false) {
    const modal = document.getElementById("modal-qr-fullscale");
    if (!modal || modal.classList.contains("d-none")) return;

    const target = document.getElementById("fullscale-qr-target");
    if (!target) return;
    target.innerHTML = "";

    const studentBaseUrl = (CONFIG.urls && CONFIG.urls.studentPortal) || window.location.origin;

    if (isOffline && currentOfflineCourse) {
        const course = currentOfflineCourse;
        document.getElementById("fullscale-course-title").innerText = `${course.courseName} (${course.courseCode})`;
        document.getElementById("fullscale-meta-info").innerText = `Room: ${currentOfflineRoom || '108 A'} — Lecture #${currentOfflineLecNo} — May University in Cairo (Offline)`;
        
        const offPin = window.offCurrentPinCode || "------";
        document.getElementById("fullscale-pin-box").innerText = offPin;

        const timeSlot = Math.floor(Date.now() / 15000);
        const token = `OFF_${course.id}_${timeSlot}_${Math.random().toString(36).substring(2, 6)}`;
const qrUrl = `${studentBaseUrl}?session=${offCurrentSessionId}&token=${token}&course=${course.id}&cname=${encodeURIComponent(course.courseName)}&lec=${currentOfflineLecNo}&offline=1&ts=${Date.now()}`;
        new QRCode(target, {
            text: qrUrl,
            width: 520,
            height: 520,
            colorDark: "#000000",
            colorLight: "#FFFFFF",
            correctLevel: QRCode.CorrectLevel.M
        });
    } else if (!isOffline && AppState.activeSession) {
        const sess = AppState.activeSession;
        const course = sess.course;
        document.getElementById("fullscale-course-title").innerText = `${course.courseName} (${course.courseCode})`;
        document.getElementById("fullscale-meta-info").innerText = `Room: ${sess.room || '108 A'} — ${sess.sessionType || 'Lecture'} #${sess.lectureNumber} — May University in Cairo`;

        const onPin = AppState.activeSession.currentPinCode || "------";
        document.getElementById("fullscale-pin-box").innerText = onPin;
const studentUrl = `${studentBaseUrl}?session=${sess.sessionId}&token=${sess.currentToken}&ts=${Date.now()}`;
        new QRCode(target, {
            text: studentUrl,
            width: 520,
            height: 520,
            colorDark: "#000000",
            colorLight: "#FFFFFF",
            correctLevel: QRCode.CorrectLevel.M
        });
    }
}

// 1. الزر المربع العلوي [ ] (بجانب زر الإنهاء في الأوفلاين): يملأ الشاشة كلها (Browser Fullscreen) مثل الأونلاين
	document.getElementById("btn-off-fullscreen")?.addEventListener("click", (e) => {
	    e.preventDefault();
	    e.stopPropagation();
	    if (!document.fullscreenElement) {
	        document.documentElement.requestFullscreen().catch(() => {});
	    } else if (document.exitFullscreen) {
	        document.exitFullscreen().catch(() => {});
	    }
	});

// 2. الزر الأصفر الأسفل (Enlarge QR): يكبر الباركود والكود الرقمي للطلاب البعيدين
	document.addEventListener("click", (e) => {
	    if (e.target.closest("#btn-off-fullscreen, #btn-fullscreen-toggle")) return;
	    const btn = e.target.closest("#btn-enlarge-online-qr, #btn-enlarge-offline-qr, #btn-off-qr-enlarge, .btn-enlarge-qr, [data-action='enlarge-qr']") ||
	                (e.target.closest("button") && e.target.closest("button").innerText.includes("Enlarge QR") ? e.target.closest("button") : null);
	    if (!btn) return;
	    e.preventDefault();

	    const offlineModal = document.getElementById("offline-projector-modal");
	    const isOffline = !!(offlineModal && !offlineModal.classList.contains("d-none"));
	    openFullScaleQRModal(isOffline);
	});
	
	// 2. رسم جدول الطلاب وأزرار التحضير
	function renderOfflineTable() {
	    const tbody = document.querySelector("#table-offline-rollcall tbody");
	    if (!tbody || !currentOfflineCourse) return;
	    tbody.innerHTML = "";
	
	    const isEn = getLang() === "en";
	    const q = (document.getElementById("offline-search-input")?.value || "").toLowerCase().trim();
const students = AppState.students.filter(s => isStudentInCourse(s, currentOfflineCourse));	
	    const filtered = students.filter(s => {
	        if (!q) return true;
	        return String(s.studentId).includes(q) || (s.name || "").toLowerCase().includes(q);
	    });
	
	    let presentCount = 0;
	    offlineStudentsState.forEach(v => { if (v) presentCount++; });
	    
	    const presCounter = document.getElementById("offline-present-counter");
	    const totCounter = document.getElementById("offline-total-counter");
	    if (presCounter) presCounter.innerText = presentCount;
	    if (totCounter) totCounter.innerText = students.length;
	
	    if (filtered.length === 0) {
	        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:1.5rem; color:#94A3B8;">${isEn ? 'No students found.' : 'لا يوجد طلاب مطابقين للبحث.'}</td></tr>`;
	        return;
	    }
	
	    filtered.forEach((std, idx) => {
	        const sid = String(std.studentId);
	        const isPres = offlineStudentsState.get(sid) === true;
	        const tr = document.createElement("tr");
	        tr.innerHTML = `
	            <td style="text-align:center; width:35px;">${idx + 1}</td>
	            <td style="text-align:center; font-family:monospace; font-weight:700; width:110px;">${escapeHtml(sid)}</td>
	            <td style="text-align:start; font-weight:600;">${escapeHtml(std.name)}</td>
	            <td style="text-align:center; width:110px;">
	                <button type="button" class="offline-toggle-btn ${isPres ? 'is-present' : 'is-absent'}" data-sid="${escapeHtml(sid)}">
	                    <i class="fa-solid ${isPres ? 'fa-check' : 'fa-xmark'}"></i>
	                    <span>${isPres ? (isEn ? 'Present' : 'حاضر') : (isEn ? 'Absent' : 'غائب')}</span>
	                </button>
	            </td>
	        `;
	        tbody.appendChild(tr);
	    });
	}
	
	// 3. تبديل حالة الطالب بنقرة زر
	document.querySelector("#table-offline-rollcall tbody")?.addEventListener("click", (e) => {
	    const btn = e.target.closest(".offline-toggle-btn");
	    if (!btn) return;
	    const sid = btn.dataset.sid;
	    const cur = offlineStudentsState.get(sid) || false;
	    offlineStudentsState.set(sid, !cur);
	    renderOfflineTable();
	});
	
	// 4. البحث وتحضير الكل
	document.getElementById("offline-search-input")?.addEventListener("input", renderOfflineTable);
	
	document.getElementById("btn-offline-mark-all")?.addEventListener("click", () => {
	    const students = AppState.students.filter(s => (s.enrolledCourses || []).includes(currentOfflineCourse.id));
	    const allArePresent = Array.from(offlineStudentsState.values()).every(v => v === true);
	    students.forEach(s => offlineStudentsState.set(String(s.studentId), !allArePresent));
	    renderOfflineTable();
	});
	
// 5. حفظ المحاضرة/السكشن الأوفلاين بكامل بيانات المجموعة والدور (حل AUD-011)
	document.getElementById("btn-save-offline-session")?.addEventListener("click", () => {
	    if (!currentOfflineCourse) return;
	    const isEn = getLang() === "en";
	    const isTA = (AppState.currentDoctor || {}).role === "ta";
	    const resolvedType = currentOfflineType || (isTA ? "section" : "lecture");
	    const resolvedGroup = currentOfflineGroup || "";
	    const resolvedHostRole = isTA ? "ta" : "doctor";

	    const nextLec = currentOfflineLecNo || nextLectureNumber(currentOfflineCourse, resolvedType, resolvedGroup);
	    const presentStudentsList = [];

	    offlineStudentsState.forEach((isPres, sid) => {
	        if (isPres) {
	            const std = AppState.students.find(s => String(s.studentId) === String(sid));
	            presentStudentsList.push({
	                studentId: String(sid),
	                name: std ? std.name : "طالب",
	                academicYear: (std && std.academicYear) || "1"
	            });
	        }
	    });

	    const newSessionId = `offline_${currentOfflineCourse.id}_${Date.now()}`;
	    const todayStr = new Date().toLocaleDateString("en-CA");
	    const doctorUid = (AppState.currentDoctor && AppState.currentDoctor.uid) || "";
	    const doctorName = (AppState.currentDoctor && (AppState.currentDoctor.name || AppState.currentDoctor.email)) || "أستاذ المادة";

	    const offlineSessionObj = {
	        id: newSessionId,
	        sessionId: newSessionId,
	        courseId: currentOfflineCourse.id,
	        courseName: currentOfflineCourse.courseName,
	        courseCode: currentOfflineCourse.courseCode,
	        room: currentOfflineRoom || currentOfflineCourse.room || "قاعة السكشن",
	        lectureNumber: nextLec,
	        status: "closed",
	        finalized: true,
	        startedAtDate: todayStr,
	        doctorId: doctorUid,
	        doctorName: doctorName,
	        hostRole: resolvedHostRole,
	        sessionType: resolvedType,
	        group: resolvedGroup,
	        startTime: { seconds: Math.floor(Date.now() / 1000) }
	    };

	    AppState.sessions.push(offlineSessionObj);
	    safeStorageSet("muc_offline_sessions", JSON.stringify(AppState.sessions));

	    presentStudentsList.forEach(std => {
	        const recObj = {
	            id: `${newSessionId}_${std.studentId}`,
	            sessionId: newSessionId,
	            courseId: currentOfflineCourse.id,
	            courseName: currentOfflineCourse.courseName,
	            studentId: std.studentId,
	            studentName: std.name,
	            status: "Present",
	            method: "OFFLINE_ROLLCALL",
	            recordedAt: { seconds: Math.floor(Date.now() / 1000) }
	        };
	        AppState.records.push(recObj);
	    });
	    safeStorageSet("muc_offline_records", JSON.stringify(AppState.records));

	    // حفظ الجلسة في طابور الرفع مع الاحتفاظ الكامل بـ sessionType و group و hostRole
	    const queuePayload = {
	        id: newSessionId,
	        sessionId: newSessionId,
	        kind: "manual",
	        courseId: currentOfflineCourse.id,
	        courseName: currentOfflineCourse.courseName,
	        courseCode: currentOfflineCourse.courseCode,
	        room: offlineSessionObj.room,
	        lectureNumber: nextLec,
	        sessionType: resolvedType,
	        hostRole: resolvedHostRole,
	        group: resolvedGroup,
	        startedAtDate: todayStr,
	        presentStudents: presentStudentsList,
	        doctorId: doctorUid,
	        doctorName: doctorName,
	        savedAt: new Date().toISOString()
	    };

	    const queue = JSON.parse(localStorage.getItem("muc_offline_queue") || "[]");
	    queue.push(queuePayload);
	    safeStorageSet("muc_offline_queue", JSON.stringify(queue));

	    document.getElementById("modal-offline-attendance")?.classList.add("d-none");

	    AppState.sheetCourse = currentOfflineCourse;
	    const sheetSelect = document.getElementById("sheet-course-select");
	    if (sheetSelect) sheetSelect.value = currentOfflineCourse.id;

	    populateDashboardUI();
	    renderCourseSheet();

	    showToast(
	        isEn 
	            ? `💾 Offline attendance saved for (${presentStudentsList.length}) students! Sheet updated.`
	            : `💾 تم تسجيل حضور (${presentStudentsList.length}) طالب بنجاح وظهروا في كشف الغياب!`,
	        "success"
	    );

	    if (navigator.onLine) {
	        syncOfflineQueue();
	    }
	});

	// 6. المزامنة التلقائية المحمية بقفل التزامن والمسح الذري بالـ ID فقط (حل 13.h)
	let isSyncingOfflineQueue = false;

async function syncOfflineQueue() {
	    if (isSyncingOfflineQueue || !navigator.onLine) return;
	    const queue = JSON.parse(localStorage.getItem("muc_offline_queue") || "[]");
	    if (!queue || queue.length === 0) return;

	    isSyncingOfflineQueue = true;
	    const syncedIds = new Set();

	    try {
	        for (const session of queue) {
	            try {
	                // أ. جلسة QR أوفلاين: رفع الجلسة وأكواد الـ PIN المرتبطة بها
	                if (session.kind === "qr") {
	                    const pinsList = Array.isArray(session.pinHistory) ? session.pinHistory : [];
	                    
	                    // 1. تسجيل الجلسة في attendance_sessions
	                    await setDoc(doc(db, "attendance_sessions", session.id), {
	                        sessionId: session.id,
	                        courseId: session.courseId,
	                        courseName: session.courseName,
	                        courseCode: session.courseCode,
	                        room: session.room || "",
	                        lectureNumber: Number(session.lectureNumber) || 1,
	                        sessionType: session.sessionType || "lecture",
	                        hostRole: session.hostRole || "doctor",
	                        group: session.group || "",
	                        doctorId: session.doctorId,
	                        doctorName: session.doctorName,
	                        status: "closed",
	                        pinHistory: pinsList,
	                        qrOffline: true,
	                        finalized: Boolean(session.finalized),
	                        startedAtDate: session.startedAtDate,
	                        startTime: Timestamp.fromMillis(Number(session.startedAt) || Date.now()),
	                        semester: CONFIG.semester.name
	                    }, { merge: true });

	                    // 1.5 تسجيل المفتاح السري لجلسة الأوفلاين على السيرفر واعتماد تذاكر الطلاب المنتظرة تلقائياً
	                    if (session.offlineSecret) {
	                        try {
	                            const jwt = localStorage.getItem("muc_csai_jwt") || sessionStorage.getItem("muc_csai_jwt") || "";
	                            await fetch(`${CONFIG.apiBaseUrl}/api/attendance/offline-session/register`, {
	                                method: "POST",
	                                headers: { "Content-Type": "application/json", ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}) },
	                                body: JSON.stringify({
	                                    sessionId: session.id,
	                                    courseId: session.courseId,
	                                    courseName: session.courseName || "",
	                                    courseCode: session.courseCode || "",
	                                    lectureNumber: Number(session.lectureNumber) || 1,
	                                    secret: session.offlineSecret,
	                                    startedAt: Number(session.startedAt) || Date.now()
	                                })
	                            });
	                        } catch (_) {}
	                    }

	                    // 2. تسجيل كل كود PIN في جدول attendance_pins ليلتقطه هاتف الطالب فوراً
	                    for (const pinVal of pinsList) {
	                        await setDoc(doc(db, "attendance_pins", String(pinVal)), {
	                            sessionId: session.id,
	                            courseId: session.courseId || "",
	                            courseName: session.courseName || "",
	                            sessionType: session.sessionType || "lecture",
	                            group: session.group || "",
	                            lectureNumber: Number(session.lectureNumber) || 1,
	                            createdAtMs: Number(session.startedAt) || Date.now()
	                        }, { merge: true }).catch(() => {});
	                    }

	                    syncedIds.add(session.id);
	                    continue;
	                }

	                // ب. كشف حضور أوفلاين يدوي
	                const targetSessionId = session.id;
	                const nowSec = Math.floor(Date.now() / 1000);

	                await setDoc(doc(db, "attendance_sessions", targetSessionId), {
	                    sessionId: targetSessionId,
	                    courseId: session.courseId,
	                    courseName: session.courseName,
	                    courseCode: session.courseCode,
	                    doctorId: session.doctorId,
	                    doctorName: session.doctorName,
	                    hostRole: session.hostRole || "doctor",
	                    sessionType: session.sessionType || "lecture",
	                    group: session.group || "",
	                    room: session.room || "مدرج رئيسي",
	                    lectureNumber: Number(session.lectureNumber) || 1,
	                    totalEnrolled: (session.presentStudents || []).length,
	                    status: "closed",
	                    finalized: true,
	                    startedAtDate: session.startedAtDate || (session.savedAt ? session.savedAt.slice(0, 10) : new Date().toLocaleDateString("en-CA")),
	                    semester: CONFIG.semester.name,
	                    startTime: Timestamp.fromMillis(nowSec * 1000),
	                    closedAt: Timestamp.fromMillis(nowSec * 1000)
	                }, { merge: true });

	                const studentsList = session.presentStudents || [];
	                const BATCH_SIZE = 450;

	                for (let i = 0; i < studentsList.length; i += BATCH_SIZE) {
	                    const chunk = studentsList.slice(i, i + BATCH_SIZE);
	                    const batch = writeBatch(db);

	                    chunk.forEach(std => {
	                        const recordId = `${targetSessionId}_${std.studentId}`;
	                        const recRef = doc(db, "attendance_records", recordId);
	                        batch.set(recRef, {
	                            recordId: recordId,
	                            sessionId: targetSessionId,
	                            courseId: session.courseId,
	                            courseName: session.courseName,
	                            studentId: std.studentId,
	                            studentName: std.name,
	                            status: "Present",
	                            method: "OFFLINE_SYNC",
	                            recordedAt: { seconds: nowSec }
	                        }, { merge: true });
	                    });

	                    await batch.commit();
	                }

	                syncedIds.add(targetSessionId);
	            } catch (err) {
	                console.error("فشل مزامنة جلسة أوفلاين:", err);
	            }
	        }

	        // حذف الجلسات التي تم رفعها فقط
	        if (syncedIds.size > 0) {
	            const latestQueue = JSON.parse(localStorage.getItem("muc_offline_queue") || "[]");
	            const remaining = latestQueue.filter(q => !syncedIds.has(q.id));
	            safeStorageSet("muc_offline_queue", JSON.stringify(remaining));
	        }
	    } finally {
	        isSyncingOfflineQueue = false;
	    }
	}
	// دالة الحفظ الآمن في LocalStorage لتفادي خطأ QuotaExceededError
function safeStorageSet(key, value) {
    try {
        localStorage.setItem(key, value);
    } catch (e) {
        if (e.name === "QuotaExceededError" || e.code === 22) {
            console.warn("⚠️ سقف LocalStorage ممتلئ — جاري تقليم الكاش القديم مع الحفاظ على سجلات الأوفلاين...");
            try {
                // 1. حذف كاشات الدرجات القديمة غير المفتوحة حالياً لتوفير المساحة أولاً
                Object.keys(localStorage).forEach(k => {
                    if (k.startsWith("muc_grades_") && k !== `muc_grades_${currentGradesCourseId}`) {
                        localStorage.removeItem(k);
                    }
                });
                // 2. إذا كنا نحفظ السجلات، نحتفظ بسجلات طابور الأوفلاين غير المرفوع + أحدث 2500 سجل فقط بدلاً من مسح الكل
                const unsyncedIds = new Set(JSON.parse(localStorage.getItem("muc_offline_queue") || "[]").map(q => q.id));
                const rawRecs = JSON.parse(localStorage.getItem("muc_offline_records") || "[]");
                if (rawRecs.length > 2500) {
                    const mustKeep = rawRecs.filter(r => unsyncedIds.has(r.sessionId) || String(r.sessionId).startsWith("off_") || String(r.sessionId).startsWith("offline_"));
                    const syncedRecent = rawRecs.filter(r => !unsyncedIds.has(r.sessionId)).slice(-2000);
                    localStorage.setItem("muc_offline_records", JSON.stringify([...mustKeep, ...syncedRecent]));
                }
                localStorage.setItem(key, value);
            } catch (retryErr) {
                console.warn("Storage quota retry notice:", retryErr);
            }
        }
    }
}
	
window.syncOfflineQueue = syncOfflineQueue;

	window.addEventListener("online", () => {
	    showToast(getLang() === "en" ? "Internet reconnected! Syncing offline records..." : "تم الاتصال بالإنترنت! جاري رفع سجلات الأوفلاين...", "info");
	    syncOfflineQueue();
	});

	// تشغيل المزامنة تلقائياً فور فتح الدكتور للموقع في المكتب + فحص دوري كل 20 ثانية
	setTimeout(() => { if (navigator.onLine) syncOfflineQueue(); }, 2500);
	setInterval(() => { if (navigator.onLine) syncOfflineQueue(); }, 20000);
// معالج زر العذر الرسمي المباشر من كارت المحاضرة
document.addEventListener("click", async (e) => {
    const btn = e.target.closest(".btn-excuse-direct");
    if (!btn) return;
    e.preventDefault();

    const courseId = btn.dataset.courseId;
    const type = btn.dataset.type || "lecture";
    const group = btn.dataset.group || "";
    const course = AppState.courses.find(c => c.id === courseId);
    if (!course) return;

    const isEn = getLang() === "en";
    const nextLec = nextLectureNumber(course, type, group);
    const sessionLabel = isEn ? (type === "lab" ? "Lab" : (type === "section" ? "Section" : "Lecture")) : (type === "lab" ? "معمل" : (type === "section" ? "سكشن" : "محاضرة"));

    const confirmed = await showCustomConfirm({
        title: isEn ? `Official Excuse — ${sessionLabel} #${nextLec}` : `عذر رسمي — ${sessionLabel} #${nextLec}`,
        message: isEn 
            ? `Record ${sessionLabel} #${nextLec} as an official excuse / holiday? All students will be excused with zero absences.` 
            : `هل تريد تسجيل ${sessionLabel} #${nextLec} كعذر رسمي معتمد (إجازة رسمية / عذر أستاذ المادة)؟ سيتم إعفاء جميع الطلاب بدون احتساب أي غياب.`,
        confirmText: isEn ? "Confirm Excuse" : "اعتماد العذر",
        cancelText: isEn ? "Cancel" : "إلغاء",
        isDanger: false,
        icon: "fa-umbrella"
    });

    if (!confirmed) return;

    const me = AppState.currentDoctor || {};
    const newSessionId = `${course.id}_excuse_${type}_${Date.now()}`;
    const todayStr = new Date().toLocaleDateString("en-CA");

    const excuseSession = {
        id: newSessionId,
        sessionId: newSessionId,
        courseId: course.id,
        courseName: course.courseName,
        courseCode: course.courseCode,
        room: course.room || "",
        lectureNumber: nextLec,
        sessionType: type,
        hostRole: me.role === "ta" ? "ta" : "doctor",
        group: group,
        doctorId: me.uid,
        doctorName: me.name || me.email,
        status: "closed",
        isExcusedSession: true,
        startedAtDate: todayStr,
        startTime: { seconds: Math.floor(Date.now() / 1000) },
        semester: CONFIG.semester.name
    };

    AppState.sessions.push(excuseSession);
    localStorage.setItem("muc_offline_sessions", JSON.stringify(AppState.sessions));

    try {
        await setDoc(doc(db, "attendance_sessions", newSessionId), excuseSession);
    } catch(err) {}

    populateDashboardUI();
    if (AppState.sheetCourse && AppState.sheetCourse.id === course.id) {
        renderCourseSheet();
    }
    showToast(isEn ? `${sessionLabel} #${nextLec} officially excused!` : `تم اعتماد ${sessionLabel} #${nextLec} كعذر رسمي بنجاح!`, "success");
});

// ========================================================
// الحماية الشاملة + القائمة المختصرة الأكاديمية (Right-Click & DevTools Guard)
// ========================================================
(function initAcademicContextMenuAndGuard() {
    // 1. منع اختصارات سرقة الأكواد وفحص العناصر (F12, Ctrl+U, Ctrl+S, Ctrl+Shift+I/J/C)
    window.addEventListener("keydown", (e) => {
        const key = (e.key || "").toLowerCase();
        if (
            e.key === "F12" ||
            e.keyCode === 123 ||
            (e.ctrlKey && e.shiftKey && (key === "i" || key === "j" || key === "c")) ||
            (e.ctrlKey && (key === "u" || key === "s"))
        ) {
            e.preventDefault();
            e.stopPropagation();
            return false;
        }
    }, true);

    function getMenuEl() {
        let el = document.getElementById("muc-context-menu");
        if (!el && document.body) {
            el = document.createElement("div");
            el.id = "muc-context-menu";
            el.className = "muc-context-menu notranslate d-none";
            document.body.appendChild(el);
        }
        return el;
    }

    function hideContextMenu() {
        const menuEl = document.getElementById("muc-context-menu");
        if (menuEl) menuEl.classList.add("d-none");
    }

    function detectStudentFromTarget(target) {
        if (!target || typeof target.closest !== "function") return null;
        const tr = target.closest("tbody tr");
        if (!tr) return null;

        let sid = tr.dataset.sid || tr.getAttribute("data-student-id") || "";
        if (!sid) {
            const cellWithStudent = tr.querySelector("[data-student]");
            if (cellWithStudent) sid = cellWithStudent.getAttribute("data-student");
        }
        if (!sid) {
            const secondTd = tr.querySelector("td:nth-child(2)");
            if (secondTd) {
                const candidate = secondTd.innerText.trim();
                if (/^\d{6,10}$/.test(candidate)) sid = candidate;
            }
        }
        if (!sid) return null;

        const stdObj = (AppState.students || []).find(s => String(s.studentId) === String(sid));
        const nameCell = tr.querySelector(".col-student-name span") || tr.querySelector(".col-student-name") || tr.querySelector("td:nth-child(3)");
        const fallbackName = nameCell ? nameCell.innerText.split("(")[0].trim() : sid;

        return {
            studentId: String(sid),
            name: stdObj ? stdObj.name : fallbackName
        };
    }

    // 2. التقاط الكليك يمين في مرحلة الـ Capture وإلغاء قائمة المتصفح في كل الحالات
    window.addEventListener("contextmenu", (e) => {
        // إلغاء قائمة المتصفح الافتراضية فوراً في السطر الأول
        e.preventDefault();
        e.stopPropagation();

        const authScreen = document.getElementById("auth-screen");
        const isLoginScreenVisible = authScreen && !authScreen.classList.contains("d-none");

        // في شاشة تسجيل الدخول أو قبل الدخول: لا يفتح أي شيء نهائياً
        if (isLoginScreenVisible || !AppState.currentDoctor) {
            hideContextMenu();
            return false;
        }

        const menuEl = getMenuEl();
        if (!menuEl) return false;

        const isEn = getLang() === "en";
        const me = AppState.currentDoctor || {};
        const isTA = me.role === "ta";
        const activeCourse = AppState.sheetCourse || AppState.courses.find(c => c.id === currentGradesCourseId) || AppState.courses[0] || null;
        const detectedStudent = detectStudentFromTarget(e.target);

        menuEl.dir = isEn ? "ltr" : "rtl";

        let html = "";

        if (detectedStudent && activeCourse) {
            const currentBonus = (typeof getStudentBonus === "function") ? getStudentBonus(activeCourse.id, detectedStudent.studentId) : 0;
            const bonusTag = currentBonus !== 0 ? ` (${currentBonus > 0 ? "+" + currentBonus : currentBonus})` : "";

            html += `
                <div class="muc-ctx-header">
                    <strong>${escapeHtml(detectedStudent.name)}${escapeHtml(bonusTag)}</strong>
                    <span>ID: ${escapeHtml(detectedStudent.studentId)}</span>
                </div>
                <div class="muc-ctx-section-title">${isEn ? "Student Actions" : "إجراءات الطالب"}</div>
                <button type="button" class="muc-ctx-item" data-ctx-action="copy-student-id" data-sid="${escapeHtml(detectedStudent.studentId)}">
                    <span class="muc-ctx-item-main"><i class="fa-regular fa-copy"></i> <span>${isEn ? "Copy Academic ID" : "نسخ الرقم الجامعي"}</span></span>
                </button>
                <button type="button" class="muc-ctx-item" data-ctx-action="copy-student-name" data-sname="${escapeHtml(detectedStudent.name)}">
                    <span class="muc-ctx-item-main"><i class="fa-solid fa-user-tag"></i> <span>${isEn ? "Copy Student Name" : "نسخ اسم الطالب"}</span></span>
                </button>
                <button type="button" class="muc-ctx-item" data-ctx-action="student-bonus-plus" data-sid="${escapeHtml(detectedStudent.studentId)}" data-sname="${escapeHtml(detectedStudent.name)}">
                    <span class="muc-ctx-item-main"><i class="fa-solid fa-circle-plus"></i> <span>${isEn ? "Award Bonus (+1 Mark)" : "إضافة درجة بونص (+1)"}</span></span>
                    <span class="muc-ctx-shortcut">+1</span>
                </button>
                <button type="button" class="muc-ctx-item" data-ctx-action="student-bonus-minus" data-sid="${escapeHtml(detectedStudent.studentId)}" data-sname="${escapeHtml(detectedStudent.name)}">
                    <span class="muc-ctx-item-main"><i class="fa-solid fa-circle-minus"></i> <span>${isEn ? "Apply Deduction (-1 Mark)" : "خصم درجة (-1)"}</span></span>
                    <span class="muc-ctx-shortcut">-1</span>
                </button>
                ${!isTA ? `
                <button type="button" class="muc-ctx-item" data-ctx-action="student-print-notice" data-sid="${escapeHtml(detectedStudent.studentId)}">
                    <span class="muc-ctx-item-main"><i class="fa-solid fa-file-contract"></i> <span>${isEn ? "Print Disciplinary Notice" : "طباعة إخطار غياب رسمي"}</span></span>
                </button>
                ` : ""}
                <div class="muc-ctx-divider"></div>
            `;
        } else {
            const roleLabel = isTA
                ? (isEn ? "Teaching Assistant Portal" : "بوابة عضو الهيئة المعاونة")
                : (isEn ? "Course Instructor Portal" : "بوابة أستاذ المقرر");
            html += `
                <div class="muc-ctx-header">
                    <strong>${escapeHtml(me.name || me.email || "")}</strong>
                    <span>${roleLabel}</span>
                </div>
            `;
        }

        html += `
            <div class="muc-ctx-section-title">${isEn ? "Quick Navigation & Sessions" : "التنقل السريع والجلسات"}</div>
            ${activeCourse ? `
            <button type="button" class="muc-ctx-item" data-ctx-action="quick-start-qr">
                <span class="muc-ctx-item-main"><i class="fa-solid fa-qrcode"></i> <span>${isTA ? (isEn ? "Start Section QR Session" : "بدء جلسة حضور السكشن (QR)") : (isEn ? "Start Lecture QR Session" : "بدء جلسة حضور المحاضرة (QR)")}</span></span>
            </button>
            ` : ""}
            <button type="button" class="muc-ctx-item" data-ctx-action="nav-view" data-view="dashboard">
                <span class="muc-ctx-item-main"><i class="fa-solid fa-calendar-day"></i> <span>${isEn ? "Courses & Schedule" : "المقررات والجدول الدراسي"}</span></span>
            </button>
            <button type="button" class="muc-ctx-item" data-ctx-action="nav-view" data-view="sheet">
                <span class="muc-ctx-item-main"><i class="fa-solid fa-table"></i> <span>${isEn ? "Attendance Sheet" : "كشف الحضور والغياب"}</span></span>
            </button>
            <button type="button" class="muc-ctx-item" data-ctx-action="nav-view" data-view="grades">
                <span class="muc-ctx-item-main"><i class="fa-solid fa-award"></i> <span>${isEn ? "Coursework Gradebook" : "شيت رصد الدرجات"}</span></span>
            </button>
            ${!isTA ? `
            <button type="button" class="muc-ctx-item" data-ctx-action="nav-view" data-view="course-mgmt">
                <span class="muc-ctx-item-main"><i class="fa-solid fa-sliders"></i> <span>${isEn ? "Course & Sections Setup" : "إدارة المقرر والسكاشن"}</span></span>
            </button>
            ` : ""}
            <div class="muc-ctx-divider"></div>
            <div class="muc-ctx-section-title">${isEn ? "Reports & System Preferences" : "التقارير وإعدادات العرض"}</div>
            <button type="button" class="muc-ctx-item" data-ctx-action="export-attendance-excel">
                <span class="muc-ctx-item-main"><i class="fa-solid fa-file-excel"></i> <span>${isEn ? "Export Attendance (Excel)" : "تصدير كشف الحضور (Excel)"}</span></span>
            </button>
            <button type="button" class="muc-ctx-item" data-ctx-action="export-grades-excel">
                <span class="muc-ctx-item-main"><i class="fa-solid fa-file-arrow-down"></i> <span>${isEn ? "Export Gradebook (Excel)" : "تصدير شيت الدرجات (Excel)"}</span></span>
            </button>
            <button type="button" class="muc-ctx-item" data-ctx-action="toggle-theme">
                <span class="muc-ctx-item-main"><i class="fa-solid fa-circle-half-stroke"></i> <span>${isEn ? "Toggle Dark / Light Mode" : "تبديل المظهر (نهاري / ليلي)"}</span></span>
            </button>
            <button type="button" class="muc-ctx-item" data-ctx-action="toggle-language">
                <span class="muc-ctx-item-main"><i class="fa-solid fa-globe"></i> <span>${isEn ? "Switch Language to Arabic" : "التحويل إلى اللغة الإنجليزية"}</span></span>
                <span class="muc-ctx-shortcut">${isEn ? "AR" : "EN"}</span>
            </button>
        `;

        menuEl.innerHTML = html;
        menuEl.classList.remove("d-none");

        const rect = menuEl.getBoundingClientRect();
        let left = e.clientX;
        let top = e.clientY;
        if (left + rect.width > window.innerWidth - 12) {
            left = Math.max(12, window.innerWidth - rect.width - 12);
        }
        if (top + rect.height > window.innerHeight - 12) {
            top = Math.max(12, window.innerHeight - rect.height - 12);
        }
        menuEl.style.left = `${left}px`;
        menuEl.style.top = `${top}px`;

        return false;
    }, true);

    document.addEventListener("click", async (e) => {
        const menuEl = document.getElementById("muc-context-menu");
        if (!menuEl || menuEl.classList.contains("d-none")) return;

        const btn = e.target.closest(".muc-ctx-item");
        if (!btn) {
            hideContextMenu();
            return;
        }

        const action = btn.dataset.ctxAction;
        const isEn = getLang() === "en";
        const activeCourse = AppState.sheetCourse || AppState.courses.find(c => c.id === currentGradesCourseId) || AppState.courses[0] || null;

        hideContextMenu();

        if (action === "copy-student-id") {
            const sid = btn.dataset.sid;
            await navigator.clipboard.writeText(sid);
            showToast(isEn ? `Academic ID (${sid}) copied.` : `تم نسخ الرقم الجامعي (${sid}).`, "success");
        } else if (action === "copy-student-name") {
            const sname = btn.dataset.sname;
            await navigator.clipboard.writeText(sname);
            showToast(isEn ? `Student name copied.` : `تم نسخ اسم الطالب.`, "success");
        } else if (action === "student-bonus-plus" && activeCourse) {
            const sid = btn.dataset.sid;
            const sname = btn.dataset.sname;
            await setStudentBonus(activeCourse.id, sid, 1, false);
            showToast(isEn ? `Added (+1) bonus mark for ${sname}.` : `تمت إضافة (+1) درجة بونص للطالب ${sname}.`, "success");
            if (document.getElementById("view-sheet")?.classList.contains("active")) renderCourseSheet();
            if (document.getElementById("view-grades")?.classList.contains("active")) renderGradesSheet(false);
        } else if (action === "student-bonus-minus" && activeCourse) {
            const sid = btn.dataset.sid;
            const sname = btn.dataset.sname;
            await setStudentBonus(activeCourse.id, sid, -1, false);
            showToast(isEn ? `Applied (-1) mark deduction for ${sname}.` : `تم خصم (-1) درجة من الطالب ${sname}.`, "warning");
            if (document.getElementById("view-sheet")?.classList.contains("active")) renderCourseSheet();
            if (document.getElementById("view-grades")?.classList.contains("active")) renderGradesSheet(false);
        } else if (action === "student-print-notice" && activeCourse) {
            const sid = btn.dataset.sid;
            const targetStudent = (AppState.students || []).find(s => String(s.studentId) === String(sid));
            if (targetStudent && window.printOfficialDisciplinaryLetter) {
                const studentWarnings = (AppState.courseWarningsCache && AppState.courseWarningsCache[activeCourse.id])
                    ? AppState.courseWarningsCache[activeCourse.id].filter(w => String(w.studentId) === String(sid))
                    : [];
                window.printOfficialDisciplinaryLetter(targetStudent, activeCourse, "FIRST_WARNING", studentWarnings);
            }
        } else if (action === "quick-start-qr" && activeCourse) {
            document.querySelector('.nav-item[data-view="dashboard"]')?.click();
            setTimeout(() => {
                const startBtn = document.querySelector(`.btn-start-direct-qr[data-course-id="${activeCourse.id}"]`) || document.querySelector(".btn-start-direct-qr");
                if (startBtn) startBtn.click();
            }, 80);
        } else if (action === "nav-view") {
            const targetView = btn.dataset.view;
            document.querySelector(`.nav-item[data-view="${targetView}"]`)?.click();
        } else if (action === "export-attendance-excel") {
            document.querySelector('.nav-item[data-view="sheet"]')?.click();
            setTimeout(() => document.getElementById("btn-export-sheet-csv")?.click(), 120);
        } else if (action === "export-grades-excel") {
            if (typeof exportGradesToExcel === "function") exportGradesToExcel();
        } else if (action === "toggle-theme") {
            document.getElementById("theme-toggle-btn")?.click();
        } else if (action === "toggle-language") {
            const nextLang = isEn ? "ar" : "en";
            setLang(nextLang);
            const langSel = document.getElementById("setting-language-select");
            if (langSel) langSel.value = nextLang;
            populateDashboardUI();
            if (document.getElementById("view-sheet")?.classList.contains("active")) renderCourseSheet();
            if (document.getElementById("view-grades")?.classList.contains("active")) renderGradesSheet(false);
            if (document.getElementById("view-course-mgmt")?.classList.contains("active") && window.renderCourseMgmtView) window.renderCourseMgmtView();
        }
    });

    window.addEventListener("scroll", hideContextMenu, true);
    window.addEventListener("resize", hideContextMenu);
    window.addEventListener("keydown", (e) => {
        if (e.key === "Escape") hideContextMenu();
    });
})();
// ========================================================
// 📥 محرك استيراد كشف الحضور الذكي متعدد المحاضرات من Excel
// ========================================================
let _pendingExcelImportState = null;

function parseAttendanceCellStatus(rawVal) {
    if (rawVal === null || rawVal === undefined) return "Absent";
    if (typeof rawVal === "object") {
        if (rawVal.result !== undefined) rawVal = rawVal.result;
        else if (rawVal.text !== undefined) rawVal = rawVal.text;
        else if (Array.isArray(rawVal.richText)) rawVal = rawVal.richText.map(t => t.text).join("");
    }
    const str = String(rawVal).trim();
    if (!str) return "Absent";
    const lower = str.toLowerCase();

    // 1. فحص الحضور (Present)
    if (
        str.includes("✔") || str.includes("✓") || str.includes("☑") ||
        lower === "1" || lower === "p" || lower === "present" ||
        lower === "ح" || lower === "حاضر" || lower === "حضور" ||
        lower === "yes" || lower === "true" || lower === "نعم" ||
        lower === "+" || lower === "*" || lower === "x"
    ) {
        return "Present";
    }

    // 2. فحص التأخير (Late)
    if (
        lower === "l" || lower === "late" ||
        lower === "ت" || lower === "تأخير" || lower === "تاخير" || lower === "متأخر" || lower === "متاخر"
    ) {
        return "Late";
    }

    // 3. فحص العذر الرسمي (Excused)
    if (
        lower === "e" || lower === "excused" || lower === "excuse" ||
        lower === "ع" || lower === "عذر" || lower === "معذور" || lower === "اجازه" || lower === "إجازة"
    ) {
        return "Excused";
    }

    // 4. فحص الغياب الصريح
    if (
        lower === "0" || lower === "a" || lower === "abs" || lower === "absent" ||
        lower === "غ" || lower === "غائب" || lower === "غياب" ||
        lower === "-" || lower === "–" || lower === "no" || lower === "false" ||
        str.includes("✖") || str.includes("✗")
    ) {
        return "Absent";
    }

    // إذا كان رقماً أكبر من صفر يُعتبر حاضر
    const num = parseFloat(lower);
    if (!isNaN(num) && num > 0) return "Present";

    return "Absent";
}

function detectLectureColumnMeta(headerText, fallbackOrder) {
    const h = String(headerText || "").trim();
    if (!h) return null;
    const lower = h.toLowerCase();

    // استبعاد أعمدة الإحصائيات والبيانات الأساسية
    const ignoreWords = [
        "#", "مسلسل", "الرقم الجامعي", "كود الطالب", "كود", "academic id", "student id", "student code", "id", "code",
        "اسم الطالب", "الاسم", "student name", "name", "المجموعة", "السكشن", "group", "section",
        "حضور", "تأخير", "تاخير", "غياب", "عذر", "النسبة", "النسبة المئوية", "الموقف", "الموقف الأكاديمي",
        "present", "late", "absent", "absences", "excused", "rate", "percentage", "status", "standing",
        "total", "المجموع", "المجموع الكلي", "ملاحظات", "notes", "signature", "توقيع"
    ];
    if (ignoreWords.includes(lower)) return null;

    // استخراج التاريخ الاختياري إن وجد مثل (10-05) أو 2026-10-05
    let extractedDate = "";
    const dateMatch = h.match(/(\d{4}-\d{2}-\d{2})/) || h.match(/(\d{1,2}[-/]\d{1,2})/);
    if (dateMatch) {
        extractedDate = dateMatch[1].replace(/\//g, "-");
        if (/^\d{1,2}-\d{1,2}$/.test(extractedDate)) {
            const parts = extractedDate.split("-");
            extractedDate = `2026-${parts[0].padStart(2, "0")}-${parts[1].padStart(2, "0")}`;
        }
    }

    // إزالة التاريخ بين قوسين قبل قراءة رقم المحاضرة
    const cleanHeader = h.replace(/\(.*?\)/g, "").replace(/\[.*?\]/g, "").trim();

    // مطابقة أنماط: L1, م1, س1, ع1, S1, Lab 1, محاضرة 1, Lecture 1, Week 1, أسبوع 1, أو رقم صريح 1..15
    const lecMatch = cleanHeader.match(/^(?:l|lec|lecture|s|sec|section|lab|w|wk|week|م|س|ع|محاضرة|محاضره|سكشن|معمل|أسبوع|اسبوع)\s*#?\s*(\d{1,2})$/i)
        || cleanHeader.match(/(?:l|lec|lecture|sec|section|lab|week|محاضرة|محاضره|سكشن|معمل|أسبوع|اسبوع)\s*#?\s*(\d{1,2})/i)
        || cleanHeader.match(/^(\d{1,2})$/);

    if (lecMatch) {
        const num = parseInt(lecMatch[1], 10);
        if (num >= 1 && num <= 20) {
            return { lectureNumber: num, dateStr: extractedDate, rawTitle: h };
        }
    }

    // إذا كان العمود عنوانه تاريخ فقط مثل 10-12
    if (extractedDate) {
        return { lectureNumber: fallbackOrder, dateStr: extractedDate, rawTitle: h };
    }

    return null;
}

// فتح اختيار الملف عند الضغط على زر استيراد Excel
document.addEventListener("click", (e) => {
    const btn = e.target.closest("#btn-import-sheet-excel");
    if (!btn) return;
    e.preventDefault();
    const fileInput = document.getElementById("input-import-sheet-excel");
    if (fileInput) {
        fileInput.value = "";
        fileInput.click();
    }
});

// قراءة وتحليل ملف الإكسيل المرفوع
document.getElementById("input-import-sheet-excel")?.addEventListener("change", async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const course = AppState.sheetCourse || AppState.courses[0];
    const isEn = getLang() === "en";
    if (!course) {
        showToast(isEn ? "Please select a course first." : "يرجى اختيار المقرر الدراسي أولاً.", "danger");
        return;
    }

    try {
        showToast(isEn ? "Reading Excel file..." : "جاري قراءة وتحليل ملف الإكسيل...", "info");
        if (typeof ExcelJS === "undefined") {
            await loadDynamicScript("https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js");
        }

        const arrayBuffer = await file.arrayBuffer();
        const wb = new ExcelJS.Workbook();
        await wb.xlsx.load(arrayBuffer);

        const ws = wb.worksheets[0];
        if (!ws || ws.rowCount === 0) {
            showToast(isEn ? "The uploaded Excel file is empty!" : "ملف الإكسيل المرفوع فارغ!", "danger");
            return;
        }

        // استخراج الصفوف كمصفوفة ثنائية الأبعاد
        const rawRows = [];
        ws.eachRow({ includeEmpty: false }, (row, rowNumber) => {
            const vals = [];
            for (let c = 1; c <= Math.max(row.cellCount, 30); c++) {
                let v = row.getCell(c).value;
                if (v && typeof v === "object") {
                    if (v.result !== undefined) v = v.result;
                    else if (v.text !== undefined) v = v.text;
                    else if (Array.isArray(v.richText)) v = v.richText.map(t => t.text).join("");
                }
                vals.push(v !== null && v !== undefined ? String(v).trim() : "");
            }
            rawRows.push({ rowNumber, vals });
        });

        if (rawRows.length < 2) {
            showToast(isEn ? "Not enough data rows found in the sheet." : "لا توجد بيانات كافية داخل الشيت.", "danger");
            return;
        }

        // 1. اكتشاف صف العناوين (Header Row) بذكاء ضمن أول 15 صفاً
        let headerRowIdx = 0;
        let idColIdx = -1;
        let nameColIdx = -1;
        let groupColIdx = -1;

        for (let r = 0; r < Math.min(rawRows.length, 15); r++) {
            const rowVals = rawRows[r].vals;
            const foundIdCol = rowVals.findIndex(v => {
                const s = v.toLowerCase();
                return s.includes("الرقم الجامعي") || s.includes("كود الطالب") || s === "كود" || s === "id" || s === "academic id" || s === "student id" || s === "student code";
            });
            if (foundIdCol !== -1) {
                headerRowIdx = r;
                idColIdx = foundIdCol;
                break;
            }
        }

        // إذا لم نجد عنوان صريح للـ ID، نفحص الأعمدة رقمياً لاكتشاف العمود الذي يحتوي على أرقام جامعية (6 إلى 10 أرقام)
        if (idColIdx === -1) {
            const maxCols = Math.max(...rawRows.slice(0, 20).map(r => r.vals.length));
            for (let c = 0; c < maxCols; c++) {
                let idLikeCount = 0;
                for (let r = 0; r < Math.min(rawRows.length, 25); r++) {
                    const cellVal = (rawRows[r].vals[c] || "").replace(/\s+/g, "");
                    if (/^\d{6,10}$/.test(cellVal)) idLikeCount++;
                }
                if (idLikeCount >= 2) {
                    idColIdx = c;
                    // تحديد صف الهيدر كأول صف فوق أول رقم جامعي
                    const firstDataIdx = rawRows.findIndex(r => /^\d{6,10}$/.test((r.vals[c] || "").replace(/\s+/g, "")));
                    headerRowIdx = Math.max(0, firstDataIdx - 1);
                    break;
                }
            }
        }

        if (idColIdx === -1) {
            showToast(
                isEn ? "Could not detect the Academic ID column in this Excel sheet!" : "تعذر العثور على عمود الرقم الجامعي (ID) داخل ملف الإكسيل!",
                "danger"
            );
            return;
        }

        const headerVals = rawRows[headerRowIdx] ? rawRows[headerRowIdx].vals : [];

        // 2. اكتشاف عمود اسم الطالب وعمود المجموعة
        nameColIdx = headerVals.findIndex((v, idx) => {
            if (idx === idColIdx) return false;
            const s = v.toLowerCase();
            return s.includes("اسم") || s.includes("name");
        });
        if (nameColIdx === -1) {
            nameColIdx = idColIdx + 1 < headerVals.length ? idColIdx + 1 : -1;
        }

        groupColIdx = headerVals.findIndex((v, idx) => {
            if (idx === idColIdx || idx === nameColIdx) return false;
            const s = v.toLowerCase();
            return s.includes("مجموع") || s.includes("سكشن") || s.includes("group") || s.includes("section");
        });

        // 3. اكتشاف جميع أعمدة المحاضرات في الشيت (سواء محاضرة واحدة أو 8+ محاضرات)
        const detectedColumns = [];
        let fallbackLecCounter = 1;

        for (let c = 0; c < headerVals.length; c++) {
            if (c === idColIdx || c === nameColIdx || c === groupColIdx) continue;
            const hText = headerVals[c];
            const meta = detectLectureColumnMeta(hText, fallbackLecCounter);
            if (meta) {
                detectedColumns.push({
                    colIdx: c,
                    rawTitle: meta.rawTitle || `Col ${c + 1}`,
                    lectureNumber: meta.lectureNumber,
                    dateStr: meta.dateStr || "",
                    enabled: true
                });
                fallbackLecCounter = Math.max(fallbackLecCounter + 1, meta.lectureNumber + 1);
            }
        }

        // إذا لم تكن أعمدة المحاضرات مسماة بوضوح، نلتقط أي عمود بعد الاسم يحتوي على رموز حضور (✔, 1, 0, P, A, ح, غ)
        if (detectedColumns.length === 0) {
            const startCol = Math.max(idColIdx, nameColIdx, groupColIdx) + 1;
            let autoNum = 1;
            const maxCols = Math.max(...rawRows.map(r => r.vals.length));
            for (let c = startCol; c < maxCols; c++) {
                const hText = (headerVals[c] || "").toLowerCase();
                if (["حضور", "غياب", "تأخير", "عذر", "النسبة", "present", "absent", "late", "excused", "rate", "total", "المجموع"].includes(hText)) {
                    continue;
                }
                let hasAttendanceMarks = 0;
                for (let r = headerRowIdx + 1; r < Math.min(rawRows.length, headerRowIdx + 35); r++) {
                    const v = (rawRows[r].vals[c] || "").trim();
                    if (/^(✔|✓|1|0|p|a|l|e|ح|غ|ت|ع|حاضر|غائب|present|absent)$/i.test(v)) {
                        hasAttendanceMarks++;
                    }
                }
                if (hasAttendanceMarks >= 1) {
                    detectedColumns.push({
                        colIdx: c,
                        rawTitle: headerVals[c] || `L${autoNum}`,
                        lectureNumber: autoNum,
                        dateStr: "",
                        enabled: true
                    });
                    autoNum++;
                }
            }
        }

        if (detectedColumns.length === 0) {
            showToast(
                isEn ? "No lecture attendance columns were detected in the file." : "لم يتم العثور على أعمدة محاضرات صالحة داخل الملف.",
                "danger"
            );
            return;
        }

        // 4. استخراج صفوف الطلاب ومطابقتها مع طلاب المقرر الحالي
        const enrolledMap = new Map();
        AppState.students.forEach(s => {
            if (isStudentInCourse(s, course)) {
                enrolledMap.set(String(s.studentId).trim(), s);
            }
        });

        const allSystemStudentsMap = new Map();
        AppState.students.forEach(s => {
            allSystemStudentsMap.set(String(s.studentId).trim(), s);
        });

        const parsedStudents = [];
        const unenrolledStudents = [];
        let totalPositiveMarks = 0;

        for (let r = headerRowIdx + 1; r < rawRows.length; r++) {
            const rowVals = rawRows[r].vals;
            const rawId = (rowVals[idColIdx] || "").replace(/\s+/g, "").trim();
            if (!rawId || !/^\d{5,12}$/.test(rawId)) continue;

            // تنظيف الاسم من أي شارات بونص مثل (+2) عند استيراد شيت مصدر من المنظومة
            const rawName = nameColIdx !== -1
                ? String(rowVals[nameColIdx] || "").replace(/\(\+\d+(\.\d+)?\)/g, "").trim()
                : "";
            const rawGroup = groupColIdx !== -1 ? String(rowVals[groupColIdx] || "").trim() : "جروب 1";

            const statusesByCol = {};
            detectedColumns.forEach(col => {
                const st = parseAttendanceCellStatus(rowVals[col.colIdx]);
                statusesByCol[col.colIdx] = st;
                if (st === "Present" || st === "Late" || st === "Excused") {
                    totalPositiveMarks++;
                }
            });

            const isEnrolled = enrolledMap.has(rawId);
            const existingSysStd = allSystemStudentsMap.get(rawId);

            const stdEntry = {
                studentId: rawId,
                name: rawName || (existingSysStd ? existingSysStd.name : `Student ${rawId}`),
                group: rawGroup || "جروب 1",
                isEnrolled,
                statusesByCol
            };

            parsedStudents.push(stdEntry);
            if (!isEnrolled) {
                unenrolledStudents.push(stdEntry);
            }
        }

        if (parsedStudents.length === 0) {
            showToast(isEn ? "No valid student IDs found in the file." : "لم يتم العثور على أرقام جامعية صالحة للطلاب في الملف.", "danger");
            return;
        }

        _pendingExcelImportState = {
            fileName: file.name,
            course,
            detectedColumns,
            parsedStudents,
            unenrolledStudents,
            totalPositiveMarks
        };

        openExcelImportPreviewModal();
    } catch (err) {
        console.error("Excel import error:", err);
        showToast((isEn ? "Failed to read Excel file: " : "تعذر قراءة ملف الإكسيل: ") + err.message, "danger");
    }
});

function openExcelImportPreviewModal() {
    const st = _pendingExcelImportState;
    if (!st) return;

    const isEn = getLang() === "en";
    const me = AppState.currentDoctor || {};
    const isTA = me.role === "ta";
    const unitTitle = isTA ? (isEn ? "Section" : "سكشن") : (isEn ? "Lecture" : "محاضرة");

    document.getElementById("imp-excel-modal-title").innerText = isEn
        ? `Import Attendance Preview — ${st.course.courseCode}`
        : `معاينة استيراد الحضور من Excel — ${st.course.courseCode}`;
    document.getElementById("imp-excel-file-name").innerText = `📄 ${st.fileName}`;

    document.getElementById("imp-lbl-matched").innerText = isEn ? "Matched Enrolled Students" : "طلاب المقرر المطابقون";
    document.getElementById("imp-lbl-lectures").innerText = isEn ? `Detected ${unitTitle}s` : `أعمدة ال${unitTitle} المكتشفة`;
    document.getElementById("imp-lbl-marks").innerText = isEn ? "Present / Excused Marks" : "إجمالي إشارات الحضور والعذر";

    const matchedCount = st.parsedStudents.length - st.unenrolledStudents.length;
    document.getElementById("imp-stat-matched").innerText = matchedCount;
    document.getElementById("imp-stat-lectures").innerText = st.detectedColumns.length;
    document.getElementById("imp-stat-marks").innerText = st.totalPositiveMarks;

    // صندوق الطلاب غير المقيدين
    const unenrolledBox = document.getElementById("imp-unenrolled-box");
    if (st.unenrolledStudents.length > 0) {
        unenrolledBox.classList.remove("d-none");
        document.getElementById("imp-unenrolled-title").innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> ` + (isEn
            ? `Found (${st.unenrolledStudents.length}) students in file not enrolled in this course`
            : `تم رصد (${st.unenrolledStudents.length}) طلاب في الملف غير مقيدين في المقرر`);
        const sampleIds = st.unenrolledStudents.slice(0, 3).map(s => s.studentId).join(", ");
        document.getElementById("imp-unenrolled-preview").innerText = `(${sampleIds}${st.unenrolledStudents.length > 3 ? "..." : ""})`;
        document.getElementById("imp-opt-enroll-yes").innerText = isEn
            ? "Auto-enroll them into the course & import their attendance"
            : "إضافتهم وقيدهم تلقائياً في المقرر ورصد حضورهم";
        document.getElementById("imp-opt-enroll-no").innerText = isEn
            ? "Ignore them (import enrolled students only)"
            : "تجاهلهم ورصد طلاب المقرر فقط";
    } else {
        unenrolledBox.classList.add("d-none");
    }

    // ترجمة نصوص التعارض والأزرار
    document.getElementById("imp-lbl-map-table").innerHTML = `<i class="fa-solid fa-table-columns" style="color:#15803D;"></i> ` + (isEn
        ? `Detected ${unitTitle} Columns (Select target ${unitTitle.toLowerCase()} number for each column):`
        : `أعمدة ال${unitTitle} المكتشفة في الملف (حدد رقم ال${unitTitle} المقابل لكل عمود):`);
    document.getElementById("imp-lbl-conflict-title").innerHTML = `<i class="fa-solid fa-shield-halved" style="color:var(--muc-primary);"></i> ` + (isEn
        ? "Conflict Resolution with Existing QR Attendance:"
        : "طريقة التعامل مع الحضور المسجل مسبقاً في السيستم:");
    document.getElementById("imp-opt-merge-title").innerText = isEn
        ? "Smart Merge (Recommended & Safe)"
        : "دمج ذكي (Smart Merge — الخيار الآمن الموصى به)";
    document.getElementById("imp-opt-merge-sub").innerText = isEn
        ? "Adds Present/Late/Excused marks from Excel while preserving students who already scanned QR."
        : "اعتماد الحاضرين والأعذار من ملف الإكسيل مع الاحتفاظ بحضور أي طالب سجل بالـ QR مسبقاً.";
    document.getElementById("imp-opt-overwrite-title").innerText = isEn
        ? "Full Overwrite"
        : "استبدال تام (Full Overwrite)";
    document.getElementById("imp-opt-overwrite-sub").innerText = isEn
        ? "Matches the Excel sheet 100% (removes existing attendance if marked absent in Excel)."
        : "اعتماد ملف الإكسيل كمرجع نهائي وتصفير حضور أي طالب مكتوب غائب في الملف.";

    document.getElementById("btn-cancel-imp-excel").innerText = isEn ? "Cancel" : "إلغاء";
    document.getElementById("btn-confirm-imp-excel-text").innerText = isEn
        ? "Confirm & Import Attendance"
        : "اعتماد وتحديث كشف الحضور";

    // رسم كروت ربط كل عمود برقم المحاضرة (من 1 إلى 15)
    const mapContainer = document.getElementById("imp-lectures-mapping-list");
    mapContainer.innerHTML = "";

    st.detectedColumns.forEach((col, idx) => {
        // حساب عدد الحاضرين داخل هذا العمود لمعاينته أمام الدكتور
        let colPresentCount = 0;
        st.parsedStudents.forEach(s => {
            const status = s.statusesByCol[col.colIdx];
            if (status === "Present" || status === "Late") colPresentCount++;
        });

        let optionsHtml = "";
        for (let n = 1; n <= 15; n++) {
            const sel = n === col.lectureNumber ? "selected" : "";
            optionsHtml += `<option value="${n}" ${sel}>${unitTitle} #${n}</option>`;
        }

        const item = document.createElement("div");
        item.style.cssText = "display:flex; align-items:center; justify-content:space-between; gap:8px; background:var(--bg-surface); border:1px solid var(--border-color); border-radius:8px; padding:7px 10px;";
        item.innerHTML = `
            <label style="display:flex; align-items:center; gap:7px; cursor:pointer; min-width:0; flex:1;">
                <input type="checkbox" class="imp-col-check" data-idx="${idx}" checked style="width:15px; height:15px; accent-color:#15803D;">
                <div style="min-width:0; overflow:hidden;">
                    <strong style="font-size:11.5px; color:var(--text-main); display:block; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${escapeHtml(col.rawTitle)}">${escapeHtml(col.rawTitle)}</strong>
                    <span style="font-size:10px; color:#15803D; font-weight:700;">✔ ${colPresentCount} ${isEn ? "Present" : "حاضر"}</span>
                </div>
            </label>
            <div style="display:flex; align-items:center; gap:5px;">
                <i class="fa-solid fa-arrow-left-long" style="color:#94A3B8; font-size:11px;"></i>
                <select class="form-control imp-col-lec-select" data-idx="${idx}" style="padding:3px 6px; font-size:11.5px; font-weight:800; width:108px; height:28px; color:var(--muc-primary); cursor:pointer;">
                    ${optionsHtml}
                </select>
            </div>
        `;
        mapContainer.appendChild(item);
    });

    const modal = document.getElementById("modal-import-attendance-excel");
    if (modal.parentElement !== document.body) {
        document.body.appendChild(modal);
    }
    modal.classList.remove("d-none");
}

document.getElementById("btn-cancel-imp-excel")?.addEventListener("click", () => {
    document.getElementById("modal-import-attendance-excel")?.classList.add("d-none");
});
document.getElementById("btn-close-imp-excel-top")?.addEventListener("click", () => {
    document.getElementById("modal-import-attendance-excel")?.classList.add("d-none");
});

// تنفيذ الاستيراد الفعلي والحفظ السحابي المجمع (Batch Write)
document.getElementById("btn-confirm-imp-excel")?.addEventListener("click", async () => {
    const st = _pendingExcelImportState;
    if (!st) return;

    const isEn = getLang() === "en";
    const course = st.course;
    const me = AppState.currentDoctor || {};
    const isTA = me.role === "ta";
    const sessType = isTA ? "section" : (sheetSessionType === "sections_labs" ? "section" : "lecture");
    const mySlots = getStaffSlotsForCourse(course, me.uid);
    const activeGroup = isTA ? (window._selectedSheetGroup || (mySlots[0] && mySlots[0].groupName) || "جروب 1") : "";

    // قراءة اختيارات الأعمدة وأرقام المحاضرات من المودال
    const checks = document.querySelectorAll("#imp-lectures-mapping-list .imp-col-check");
    const selects = document.querySelectorAll("#imp-lectures-mapping-list .imp-col-lec-select");

    const activeMappings = [];
    checks.forEach((chk, idx) => {
        if (chk.checked) {
            const chosenLecNum = parseInt(selects[idx].value, 10) || 1;
            activeMappings.push({
                ...st.detectedColumns[idx],
                targetLectureNumber: chosenLecNum
            });
        }
    });

    if (activeMappings.length === 0) {
        showToast(isEn ? "Please select at least one lecture column to import." : "يرجى تحديد عمود محاضرة واحد على الأقل للاستيراد.", "warning");
        return;
    }

    const conflictMode = document.querySelector('input[name="imp-conflict-mode"]:checked')?.value || "merge";
    const unenrolledMode = document.querySelector('input[name="imp-unenrolled-mode"]:checked')?.value || "enroll";

    const confirmBtn = document.getElementById("btn-confirm-imp-excel");
    const origBtnHtml = confirmBtn.innerHTML;
    confirmBtn.disabled = true;
    confirmBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> <span>${isEn ? "Importing..." : "جاري الاستيراد والحفظ..."}</span>`;

    try {
        const cloudOps = []; // قائمة العمليات السحابية المجمعة
        const deletedSessionIds = new Set(JSON.parse(localStorage.getItem("muc_deleted_sessions") || "[]"));

        // 1. معالجة الطلاب غير المقيدين إذا اختار الدكتور إضافتهم تلقائياً
        const targetStudents = st.parsedStudents.filter(s => s.isEnrolled || unenrolledMode === "enroll");

        if (unenrolledMode === "enroll" && st.unenrolledStudents.length > 0) {
            const courseYear = String(course.academicYear || "2");
            st.unenrolledStudents.forEach(uStd => {
                let localStd = AppState.students.find(x => String(x.studentId).trim() === uStd.studentId);
                if (localStd) {
                    if (!Array.isArray(localStd.enrolledCourses)) localStd.enrolledCourses = [];
                    if (!localStd.enrolledCourses.includes(course.id)) localStd.enrolledCourses.push(course.id);
                    if (!localStd.sections) localStd.sections = {};
                    localStd.sections[course.id] = {
                        taId: isTA ? (me.uid || "") : "",
                        group: uStd.group || activeGroup || "جروب 1",
                        groupName: uStd.group || activeGroup || "جروب 1"
                    };
                } else {
                    localStd = {
                        studentId: uStd.studentId,
                        name: uStd.name,
                        academicYear: courseYear,
                        enrolledCourses: [course.id],
                        sections: {
                            [course.id]: {
                                taId: isTA ? (me.uid || "") : "",
                                group: uStd.group || activeGroup || "جروب 1",
                                groupName: uStd.group || activeGroup || "جروب 1"
                            }
                        }
                    };
                    AppState.students.push(localStd);
                }

                cloudOps.push({
                    type: "set",
                    ref: doc(db, "students", uStd.studentId),
                    data: {
                        studentId: uStd.studentId,
                        name: uStd.name,
                        academicYear: courseYear,
                        enrolledCourses: arrayUnion(course.id),
                        sections: {
                            [course.id]: {
                                taId: isTA ? (me.uid || "") : "",
                                group: uStd.group || activeGroup || "جروب 1",
                                groupName: uStd.group || activeGroup || "جروب 1"
                            }
                        }
                    },
                    merge: true
                });
            });
            localStorage.setItem("muc_offline_students", JSON.stringify(AppState.students));
        }

        // 2. تجهيز أو إنشاء الجلسات المقابلة لكل رقم محاضرة مستورد (من 1 إلى N)
        const { sessions: currentMatrixSessions } = buildCourseMatrix(course);
        const sessionByLecNum = new Map();

        activeMappings.forEach(m => {
            const lecNum = m.targetLectureNumber;
            if (sessionByLecNum.has(lecNum)) return;

            // البحث عن جلسة موجودة لنفس رقم المحاضرة ونفس النوع
            let existingSess = currentMatrixSessions.find(s => {
                const sType = s.sessionType || (s.hostRole === "ta" ? "section" : "lecture");
                if (sType !== sessType || Number(s.lectureNumber) !== lecNum) return false;
                if (isTA && activeGroup && s.group && normalizeGroup(s.group).toLowerCase() !== normalizeGroup(activeGroup).toLowerCase()) {
                    return false;
                }
                return true;
            });

            const todayStr = m.dateStr || new Date().toLocaleDateString("en-CA");
            const nowSec = Math.floor(Date.now() / 1000) + lecNum;

            if (existingSess) {
                // إذا كانت الجلسة افتراضية للأسبوع 1 أو 2 أو حقيقية، نتأكد من وجودها في AppState.sessions والسحابة
                const realInState = AppState.sessions.find(s => s.id === existingSess.id);
                if (!realInState) {
                    const promotedSess = {
                        ...existingSess,
                        id: existingSess.id,
                        sessionId: existingSess.id,
                        courseId: course.id,
                        courseName: course.courseName,
                        courseCode: course.courseCode,
                        doctorId: me.uid || "",
                        doctorName: me.name || me.email || "",
                        hostRole: isTA ? "ta" : "doctor",
                        sessionType: sessType,
                        group: isTA ? activeGroup : "",
                        room: course.room || "201 A",
                        lectureNumber: lecNum,
                        status: "closed",
                        finalized: true,
                        startedAtDate: m.dateStr || existingSess.startedAtDate || todayStr,
                        startTime: existingSess.startTime || { seconds: nowSec },
                        semester: CONFIG.semester.name
                    };
                    AppState.sessions.push(promotedSess);
                    cloudOps.push({
                        type: "set",
                        ref: doc(db, "attendance_sessions", promotedSess.id),
                        data: promotedSess,
                        merge: true
                    });
                }
                sessionByLecNum.set(lecNum, existingSess);
            } else {
                // إنشاء جلسة جديدة للمحاضرة (مثلاً محاضرة 3، 4، 5... 8)
                const grpSlug = isTA && activeGroup ? `_${normalizeGroup(activeGroup).replace(/\s+/g, "")}` : "";
                const newSessId = `imp_${course.id}_${sessType}${grpSlug}_L${lecNum}`;

                // إزالتها من القائمة السوداء إن كانت محذوفة سابقاً
                if (deletedSessionIds.has(newSessId)) {
                    deletedSessionIds.delete(newSessId);
                }

                const newSess = {
                    id: newSessId,
                    sessionId: newSessId,
                    courseId: course.id,
                    courseName: course.courseName,
                    courseCode: course.courseCode,
                    doctorId: me.uid || "",
                    doctorName: me.name || me.email || "",
                    hostRole: isTA ? "ta" : "doctor",
                    sessionType: sessType,
                    group: isTA ? activeGroup : "",
                    room: course.room || "201 A",
                    lectureNumber: lecNum,
                    status: "closed",
                    finalized: true,
                    startedAtDate: todayStr,
                    startTime: { seconds: nowSec },
                    semester: CONFIG.semester.name
                };

                AppState.sessions.push(newSess);
                sessionByLecNum.set(lecNum, newSess);

                cloudOps.push({
                    type: "set",
                    ref: doc(db, "attendance_sessions", newSessId),
                    data: newSess,
                    merge: true
                });
            }
        });

        localStorage.setItem("muc_deleted_sessions", JSON.stringify([...deletedSessionIds]));

        // 3. بناء خريطة السجلات الحالية لسرعة الفحص والتحديث
        const existingRecordIdxMap = new Map();
        AppState.records.forEach((r, idx) => {
            if (r && r.sessionId && r.studentId) {
                existingRecordIdxMap.set(`${String(r.sessionId).trim()}_${String(r.studentId).trim()}`, idx);
            }
        });

        const nowSec = Math.floor(Date.now() / 1000);
        const recordsToDeleteIds = new Set();
        let updatedRecordsCount = 0;

        // 4. تطبيق حالات الحضور والغياب لكل طالب عبر كافة المحاضرات المحددة
        targetStudents.forEach(std => {
            const cleanSid = String(std.studentId).trim();

            activeMappings.forEach(m => {
                const lecNum = m.targetLectureNumber;
                const targetSess = sessionByLecNum.get(lecNum);
                if (!targetSess) return;

                const excelStatus = std.statusesByCol[m.colIdx] || "Absent";
                const candidateSessIds = targetSess.mergedIds || [targetSess.id];
                const primarySessId = targetSess.id;
                const primaryRecKey = `${primarySessId}_${cleanSid}`;

                // البحث هل للطالب سجل حضور سابق في هذه المحاضرة (أو إحدى جلساتها المدمجة)
                let foundExistingRec = null;
                let foundExistingKey = null;
                for (const cid of candidateSessIds) {
                    const k = `${String(cid).trim()}_${cleanSid}`;
                    if (existingRecordIdxMap.has(k)) {
                        foundExistingKey = k;
                        foundExistingRec = AppState.records[existingRecordIdxMap.get(k)];
                        break;
                    }
                }

                if (excelStatus === "Absent") {
                    // في وضع الاستبدال التام فقط: إذا كان الطالب غائباً في الإكسيل وله حضور سابق، نحذف حضوره
                    if (conflictMode === "overwrite" && foundExistingRec) {
                        candidateSessIds.forEach(cid => {
                            const recId = `${String(cid).trim()}_${cleanSid}`;
                            recordsToDeleteIds.add(recId);
                            cloudOps.push({
                                type: "delete",
                                ref: doc(db, "attendance_records", recId)
                            });
                        });
                        updatedRecordsCount++;
                    }
                } else {
                    // الطالب في الإكسيل Present أو Late أو Excused
                    // في وضع الدمج الذكي: إذا كان الطالب مسجلاً Present مسبقاً بالـ QR، نحافظ عليه
                    if (conflictMode === "merge" && foundExistingRec && foundExistingRec.status === "Present" && excelStatus !== "Present") {
                        return;
                    }

                    const targetRecId = foundExistingRec ? foundExistingRec.id : primaryRecKey;
                    const targetSessId = foundExistingRec ? foundExistingRec.sessionId : primarySessId;

                    const recPayload = {
                        id: targetRecId,
                        recordId: targetRecId,
                        sessionId: targetSessId,
                        studentId: cleanSid,
                        studentName: std.name,
                        courseId: course.id,
                        courseName: course.courseName,
                        lectureNumber: lecNum,
                        status: excelStatus,
                        method: "EXCEL_IMPORT",
                        recordedAt: (foundExistingRec && foundExistingRec.recordedAt) ? foundExistingRec.recordedAt : { seconds: nowSec }
                    };

                    const mapKey = `${targetSessId}_${cleanSid}`;
                    if (existingRecordIdxMap.has(mapKey)) {
                        AppState.records[existingRecordIdxMap.get(mapKey)] = recPayload;
                    } else {
                        const newIdx = AppState.records.push(recPayload) - 1;
                        existingRecordIdxMap.set(mapKey, newIdx);
                    }

                    recordsToDeleteIds.delete(targetRecId);
                    cloudOps.push({
                        type: "set",
                        ref: doc(db, "attendance_records", targetRecId),
                        data: { ...recPayload, updatedAt: new Date() },
                        merge: true
                    });
                    updatedRecordsCount++;
                }
            });
        });

        if (recordsToDeleteIds.size > 0) {
            AppState.records = AppState.records.filter(r => !recordsToDeleteIds.has(r.id));
        }

        // تحديث كاش المقرر والكاش المحلي فوراً
        if (!AppState.courseDataCache) AppState.courseDataCache = {};
        const validCourseIds = course.subCourseIds || [course.id];
        AppState.courseDataCache[course.id] = {
            sessions: AppState.sessions.filter(s => validCourseIds.includes(s.courseId)),
            records: AppState.records.filter(r => validCourseIds.includes(r.courseId)),
            loadedAt: Date.now()
        };

        scheduleOfflineCacheSave();
        renderCourseSheet();
        populateDashboardUI();

        // 5. رفع التعديلات إلى Firestore في دفعات سريعة (400 عملية في كل Batch)
        if (navigator.onLine && cloudOps.length > 0) {
            const CHUNK = 400;
            for (let i = 0; i < cloudOps.length; i += CHUNK) {
                const slice = cloudOps.slice(i, i + CHUNK);
                const batch = writeBatch(db);
                slice.forEach(op => {
                    if (op.type === "delete") {
                        batch.delete(op.ref);
                    } else {
                        batch.set(op.ref, op.data, { merge: Boolean(op.merge) });
                    }
                });
                await batch.commit();
            }
        }

        document.getElementById("modal-import-attendance-excel")?.classList.add("d-none");
        _pendingExcelImportState = null;

        showToast(
            isEn
                ? `Successfully imported (${activeMappings.length}) lectures for (${targetStudents.length}) students!`
                : `تم بنجاح استيراد (${activeMappings.length}) محاضرات وتحديث حضور (${targetStudents.length}) طالب!`,
            "success"
        );
    } catch (err) {
        console.error("Batch import commit error:", err);
        showToast((isEn ? "Import error: " : "حدث خطأ أثناء حفظ الاستيراد: ") + explainSaveError(err), "danger");
    } finally {
        confirmBtn.disabled = false;
        confirmBtn.innerHTML = origBtnHtml;
    }
});
// ========================================================
// 📱 تمييز الطلاب المسجلين بهواتفهم (أخضر) عن غير المسجلين (رمادي)
// ========================================================
(function initPhoneRegistrationColorizer() {
    window._boundPhoneStudentIds = new Set();
    let _devicesListenerStarted = false;
    let _devicesNextTryAt = 0;

    // بدل onSnapshot على كولكشن attendance_devices كله (آلاف المستندات):
    // استعلام على مستندات id_lock_ فقط + كاش 10 دقايق
    function startDevicesListener() {
        if (_devicesListenerStarted || !navigator.onLine) return;
        const KEY = "muc_bound_phones_v1";
        const TTL = 10 * 60 * 1000;
        try {
            const cc = JSON.parse(localStorage.getItem(KEY) || "null");
            if (cc && Array.isArray(cc.ids) && (Date.now() - cc.ts) < TTL) {
                window._boundPhoneStudentIds = new Set(cc.ids);
                return;
            }
        } catch (_) {}
        if (Date.now() < _devicesNextTryAt) return;

        _devicesListenerStarted = true;
        const jwt = localStorage.getItem("muc_csai_jwt") || sessionStorage.getItem("muc_csai_jwt") || "";
        fetch(`${CONFIG.apiBaseUrl}/api/lms/device-locks`, {
            headers: jwt ? { Authorization: `Bearer ${jwt}` } : {}
        }).then((r) => r.ok ? r.json() : { locks: [] }).then((payload) => {
            const nextSet = new Set();
            for (const row of (payload.locks || [])) {
                const sid = String(row.student_id || "").trim();
                if (sid) nextSet.add(sid);
            }
            window._boundPhoneStudentIds = nextSet;
            try { localStorage.setItem(KEY, JSON.stringify({ ts: Date.now(), ids: [...nextSet] })); } catch (_) {}
            _devicesListenerStarted = false;
            syncStudentPhoneLockBadges();
        }).catch(() => {
            _devicesListenerStarted = false;
            _devicesNextTryAt = Date.now() + 60 * 1000;
        });
    }

    function syncStudentPhoneLockBadges() {
        startDevicesListener();
        const tbody = document.querySelector("#table-matrix-sheet tbody");
        if (!tbody) return;

        const isEn = (typeof getLang === "function" ? getLang() : "en") === "en";
        const boundSet = window._boundPhoneStudentIds || new Set();
        let registeredCount = 0;
        let unregisteredCount = 0;

        tbody.querySelectorAll("tr").forEach((tr) => {
            const idCell = tr.querySelector("td:nth-child(2)");
            const sid = idCell ? idCell.innerText.trim() : "";
            if (!sid || !/^\d+$/.test(sid)) return;

            const isRegistered = boundSet.has(sid);
            if (isRegistered) registeredCount++;
            else unregisteredCount++;

            // البحث عن زر الهاتف الموجود بجانب اسم الطالب
            const nameCell = tr.querySelector(".col-student-name");
            if (!nameCell) return;

            const phoneBtn = Array.from(nameCell.querySelectorAll("button")).find((b) =>
                b.querySelector(".fa-mobile-screen, .fa-mobile-screen-button, .fa-mobile, .fa-lock, .fa-lock-open") ||
                /device|lock|phone/i.test(b.className || "")
            );

            if (phoneBtn) {
                const lockIcon = phoneBtn.querySelector(".fa-lock, .fa-lock-open");
                if (isRegistered) {
                    // مسجل بهاتفه بالفعل -> أخضر واضح
                    phoneBtn.style.setProperty("background", "#DCFCE7", "important");
                    phoneBtn.style.setProperty("color", "#15803D", "important");
                    phoneBtn.style.setProperty("border", "1.5px solid #16A34A", "important");
                    phoneBtn.style.setProperty("opacity", "1", "important");
                    phoneBtn.title = isEn ? "Phone Registered & Bound (Click to unlock)" : "مسجل بهاتفه بالفعل (مربوط) — اضغط لفك الربط";
                    if (lockIcon) {
                        lockIcon.classList.remove("fa-lock-open");
                        lockIcon.classList.add("fa-lock");
                    }
                } else {
                    // لسه مسجلش بهاتفه -> رمادي باهت وقفل مفتوح
                    phoneBtn.style.setProperty("background", "#F1F5F9", "important");
                    phoneBtn.style.setProperty("color", "#64748B", "important");
                    phoneBtn.style.setProperty("border", "1px solid #CBD5E1", "important");
                    phoneBtn.style.setProperty("opacity", "0.75", "important");
                    phoneBtn.title = isEn ? "Not registered with phone yet" : "لم يسجل بهاتفه بعد";
                    if (lockIcon) {
                        lockIcon.classList.remove("fa-lock");
                        lockIcon.classList.add("fa-lock-open");
                    }
                }
            }
        });

        // تحديث دليل الألوان والعدّاد أعلى الجدول
        const legendEl = document.getElementById("sheet-row-legend-container");
        if (legendEl && (registeredCount + unregisteredCount) > 0) {
            let badgeLegend = document.getElementById("phone-lock-legend-bar");
            if (!badgeLegend) {
                badgeLegend = document.createElement("div");
                badgeLegend.id = "phone-lock-legend-bar";
                badgeLegend.style.cssText = "margin-bottom: 6px; font-size: 11.5px; font-weight: 700; display: flex; align-items: center; gap: 10px; flex-wrap: wrap;";
                legendEl.insertBefore(badgeLegend, legendEl.firstChild);
            }
            badgeLegend.innerHTML = isEn
                ? `<span>Phone Binding Status:</span>
                   <span style="display:inline-flex; align-items:center; gap:5px; background:#DCFCE7; color:#15803D; border:1px solid #16A34A; padding:1px 8px; border-radius:6px;">
                       <i class="fa-solid fa-mobile-screen-button"></i><i class="fa-solid fa-lock"></i> Registered (${registeredCount})
                   </span>
                   <span style="display:inline-flex; align-items:center; gap:5px; background:#F1F5F9; color:#64748B; border:1px solid #CBD5E1; padding:1px 8px; border-radius:6px;">
                       <i class="fa-solid fa-mobile-screen-button"></i><i class="fa-solid fa-lock-open"></i> Not Registered (${unregisteredCount})
                   </span>`
                : `<span>حالة تسجيل الهواتف:</span>
                   <span style="display:inline-flex; align-items:center; gap:5px; background:#DCFCE7; color:#15803D; border:1px solid #16A34A; padding:1px 8px; border-radius:6px;">
                       <i class="fa-solid fa-mobile-screen-button"></i><i class="fa-solid fa-lock"></i> مسجل بهاتفه (${registeredCount})
                   </span>
                   <span style="display:inline-flex; align-items:center; gap:5px; background:#F1F5F9; color:#64748B; border:1px solid #CBD5E1; padding:1px 8px; border-radius:6px;">
                       <i class="fa-solid fa-mobile-screen-button"></i><i class="fa-solid fa-lock-open"></i> لم يسجل بعد (${unregisteredCount})
                   </span>`;
        }
    }

    window.syncStudentPhoneLockBadges = syncStudentPhoneLockBadges;

    // مراقب تلقائي يلون أي زر يضاف ديناميكياً في الجدول فور ظهوره
    const attachSheetObserver = () => {
        const tbody = document.querySelector("#table-matrix-sheet tbody");
        if (!tbody || tbody._phoneColorObserverAttached) return;
        tbody._phoneColorObserverAttached = true;
        let timer = null;
        new MutationObserver(() => {
            clearTimeout(timer);
            timer = setTimeout(syncStudentPhoneLockBadges, 40);
        }).observe(tbody, { childList: true, subtree: true });
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", attachSheetObserver);
    } else {
        attachSheetObserver();
    }
})();
