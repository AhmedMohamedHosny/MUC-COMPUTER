// MUC CSAI Doctor Portal UI Polish & Full AR/EN Localization (v15.1)
(function () {
  if (location.pathname.includes("admin")) return;

  function isAr() {
    const hl = (document.documentElement.lang || "").toLowerCase();
    if (hl.startsWith("ar")) return true;
    if (hl.startsWith("en")) return false;
    return (localStorage.getItem("muc_lang") || "ar").toLowerCase().startsWith("ar");
  }
  const L = (ar, en) => (isAr() ? ar : en);

  // Clean exact & phrase Arabic translations for LMS UI + Modals
  const AR_MAP = [
    ["Course Content & Online Quizzes Portal", "بوابة محتوى المقرر والاختبارات الإلكترونية"],
    ["Manage sections, upload files from your device, scan quizzes from images with AI, and sync grades to the Gradebook.", "إدارة أقسام المقرر، رفع المحاضرات والشيتات، مسح الاختبارات بالذكاء الاصطناعي، ومزامنة الدرجات تلقائياً."],
    ["Manage course sections, hide/show sections for students, reorder, or upload files up to", "نظّم أقسام المقرر، أخفِ أو أظهر الأقسام للطلاب، رتّبها، أو ارفع ملفاتك حتى"],
    ["directly from your device.", "مباشرة من جهازك."],
    ["Sections & Uploaded Files", "الأقسام والملفات المرفوعة"],
    ["Online Quizzes & AI Scanner", "الاختبارات الإلكترونية والذكاء الاصطناعي"],
    ["Doctor Notes & Notifications", "تنبيهات وإشعارات الدكتور"],
    ["Auto-Gradebook Sync Active: Publishing a quiz automatically creates its column in the", "المزامنة التلقائية مع شيت الدرجات مفعّلة: نشر أي اختبار يُنشئ عموده تلقائياً في"],
    ["and every student submission updates their score live.", "وتتحدث درجة كل طالب تلقائياً فور التسليم."],
    ["Create Online Quiz", "إنشاء اختبار إلكتروني"],
    ["AI Scan Quiz from Image / Text", "مسح اختبار من صورة / نص (AI)"],
    ["Quiz Title *", "عنوان الاختبار *"],
    ["Duration (Minutes)", "المدة (بالدقائق)"],
    ["Random Subset (0 = All)", "أسئلة عشوائية (0 = الكل)"],
    ["Access Code (Optional)", "رمز الدخول (اختياري)"],
    ["Opens At (Optional):", "يفتح في (اختياري):"],
    ["Closes At (Optional):", "يغلق في (اختياري):"],
    ["Max Tab-Switch Violations (0=off):", "أقصى تبديل للتبويب (0=إيقاف):"],
    ["Seconds per Question (0=off):", "ثوانٍ لكل سؤال (0=مفتوح):"],
    ["Online Anti-Cheating & Proctoring Controls:", "إعدادات مكافحة الغش والمراقبة"],
    ["Shuffle Questions", "ترتيب عشوائي للأسئلة"],
    ["Randomized order per student", "ترتيب مختلف لكل طالب"],
    ["Shuffle Answer Options", "ترتيب عشوائي للاختيارات"],
    ["Prevents sharing option letters", "يمنع تبادل حروف الإجابات"],
    ["One Question per Screen", "سؤال واحد في كل شاشة"],
    ["Blocks capturing full exam at once", "يمنع تصوير الامتحان كاملاً"],
    ["Prevent Backtracking", "منع الرجوع للأسئلة السابقة"],
    ["Locks previous questions on next", "يقفل السؤال عند الانتقال للتالي"],
    ["Force Fullscreen Mode", "إلزام وضع ملء الشاشة"],
    ["Exiting fullscreen counts as violation", "الخروج من ملء الشاشة يُحتسب مخالفة"],
    ["Anti-Copy + ID Watermark", "منع النسخ + علامة مائية برقم الطالب"],
    ["Blocks copy & overlays Student ID", "يمنع النسخ ويطبع الرقم الجامعي"],
    ["Single-Device Attempt Lock", "قفل المحاولة على جهاز واحد"],
    ["Blocks opening on 2 devices", "يمنع الفتح من جهازين معاً"],
    ["Show Score Immediately", "إظهار الدرجة فوراً"],
    ["Keep off until exam window closes", "يُفضّل إيقافه حتى إغلاق نافذة الاختبار"],
    ["Require Today's Attendance", "اشتراط تسجيل حضور اليوم"],
    ["Only checked-in students can enter", "يسمح فقط للطلاب الحاضرين بالدخول"],
    ["On-Campus GPS Only", "داخل الحرم الجامعي فقط (GPS)"],
    ["Off by default for home/online quizzes", "مغلق افتراضياً للاختبارات المنزلية"],
    ["+ Multiple Choice (MCQ)", "+ اختيار من متعدد (MCQ)"],
    ["+ True / False", "+ صح أم خطأ"],
    ["Save Draft", "حفظ كمسودة"],
    ["Publish Quiz & Add Gradebook Column", "نشر الاختبار وإضافة عموده للدرجات"],
    ["Published Quizzes & Proctoring Reports", "الاختبارات المنشورة وتقارير المراقبة"],
    ["No quizzes created for this course yet.", "لم يتم إنشاء اختبارات لهذا المقرر بعد."],
    ["+ Add Main Section", "+ إضافة قسم رئيسي"],
    ["Visible to Students", "ظاهر للطلاب"],
    ["Hidden from Students", "مخفي عن الطلاب"],
    ["+ Upload File / Content", "+ رفع ملف / محتوى"],
    ["Manage Quizzes →", "إدارة الاختبارات"],
    ["Rename", "تعديل الاسم"],
    ["Uncategorized Uploads", "ملفات غير مصنّفة"],
    ["No files uploaded in this section yet. Click", "لا توجد ملفات في هذا القسم بعد. اضغط"],
    ["to upload from your device.", "لرفع ملفاتك من الجهاز."],
    ["Post Note & Notify Course Students", "إرسال تنبيه وإشعار لطلاب المقرر"],
    ["Published Notes & Sent Notifications", "التنبيهات والإشعارات المنشورة"],
    ["No notes sent for this course yet.", "لم يتم إرسال تنبيهات لهذا المقرر بعد."],
    ["Note / Notification Message *", "نص التنبيه / الإشعار *"],
    ["Publish Note & Send Notification", "نشر التنبيه وإرسال الإشعار"],
    ["Normal Note", "تنبيه عادي"],
    ["Important", "مهم"],
    ["Urgent Alert", "تنبيه عاجل"],
    ["Add Main Course Section", "إضافة قسم رئيسي للمقرر"],
    ["Create a new accordion section visible in the student course stream.", "إنشاء قسم جديد يظهر في صفحة المقرر للطلاب."],
    ["Quick Presets:", "قوالب سريعة:"],
    ["Section Title *", "اسم القسم *"],
    ["Section Type", "نوع القسم"],
    ["Files, Lectures, Sheets & Links", "ملفات ومحاضرات وشيتات وروابط"],
    ["Online Quizzes Container", "حاوية الاختبارات الإلكترونية"],
    ["Create Section", "إنشاء القسم"],
    ["Rename Section", "إعادة تسمية القسم"],
    ["New Title *", "الاسم الجديد *"],
    ["Save Name", "حفظ الاسم"],
    ["Upload directly from your computer/phone (up to 50 MB) or attach a cloud link.", "ارفع مباشرة من جهازك (حتى 35–50 ميجا) أو أرفق رابطاً سحابياً."],
    ["Upload from Device (50 MB)", "رفع من الجهاز (50 ميجا)"],
    ["Drive / YouTube / URL", "رابط Drive / YouTube"],
    ["Click to choose a file or drag & drop here", "اضغط لاختيار ملف أو اسحبه وأفلته هنا"],
    ["Notes / Instructions (optional)", "ملاحظات / تعليمات (اختياري)"],
    ["Publish to Students", "نشر للطلاب"],
    ["AI Quiz Scanner (Image / Screenshot → Auto Quiz)", "استخراج الاختبار بالذكاء الاصطناعي (صورة / نص)"],
    ["Upload or paste (Ctrl+V) a photo of exam questions — AI extracts every question, options, and correct answer automatically.", "ارفع أو الصق (Ctrl+V) صورة للأسئلة ليتم استخراجها مع الإجابات الصحيحة تلقائياً."],
    ["Scan Image / Screenshot (AI)", "مسح صورة بالذكاء الاصطناعي"],
    ["Import from Text", "استيراد من نص"],
    ["Click to choose image, Drag & Drop, or press Ctrl+V to Paste", "اضغط لاختيار صورة أو اسحبها أو الصقها بـ Ctrl+V"],
    ["Supports printed exams, slides, screenshots, English & Arabic", "يدعم الامتحانات والشرائح واللقطات بالعربي والإنجليزي"],
    ["Auto-solve & mark the correct answer if not highlighted in the image", "تحديد الإجابة الصحيحة تلقائياً إذا لم تكن مظللة في الصورة"],
    ["Extract Questions & Correct Answers", "استخراج الأسئلة والإجابات الصحيحة"],
    ["Import Questions to Quiz Builder", "استيراد الأسئلة إلى المنشئ"],
    ["Release Scores", "إعلان الدرجات"],
    ["Hide Scores", "إخفاء الدرجات"],
    ["Export CSV", "تصدير CSV"],
    ["Unpublish", "إلغاء النشر"],
    ["Publish", "نشر"],
    ["Published", "منشور"],
    ["Draft", "مسودة"],
    ["Delete Section", "حذف القسم"],
    ["Delete File", "حذف الملف"],
    ["Delete Quiz", "حذف الاختبار"],
    ["Delete Note", "حذف التنبيه"],
    ["Delete", "حذف"],
    ["Cancel", "إلغاء"],
    ["Hide", "إخفاء"],
    ["Show", "إظهار"],
    ["Open ↗", "فتح"],
    ["Course:", "المقرر:"],
    ["Title *", "العنوان *"],
    ["Priority", "الأهمية"],
    ["Marks:", "الدرجة:"],
    ["Gradebook", "شيت الدرجات"],
    ["Multiple Choice", "اختيار من متعدد"],
    ["True / False", "صح أم خطأ"],
    ["Student ID", "الرقم الجامعي"],
    ["Grade (Synced)", "الدرجة (متزامنة)"],
    ["Violations", "المخالفات"],
    ["Status", "الحالة"],
    ["Submitted", "تم التسليم"],
    ["Clean", "سليم"],
    ["Name", "الاسم"],
    ["Time", "الوقت"],
    ["Questions:", "الأسئلة:"],
    ["Submissions:", "التسليمات:"],
    ["Max:", "الدرجة:"],
    ["Loading your courses & sections...", "جاري تحميل مقرراتك وأقسام المحتوى..."],
    ["No courses assigned to your account yet.", "لا توجد مقررات مسندة لحسابك حالياً."]
  ];

  const PH_MAP = [
    ["e.g. Quiz 1", "مثال: كويز 1"],
    ["Type question text here...", "اكتب نص السؤال هنا..."],
    ["e.g. Lecture 1 — Introduction to AI", "مثال: المحاضرة الأولى — مقدمة"],
    ["Optional notes or due date for students...", "ملاحظات إضافية للطلاب..."],
    ["e.g. Lecture 5 Hall Change / Quiz Reminder", "مثال: تغيير قاعة المحاضرة / تذكير بالكويز"],
    ["Write your message or instructions to students...", "اكتب رسالتك أو تعليماتك للطلاب..."],
    ["e.g. Week 5 — Deep Learning", "مثال: الأسبوع الخامس — الشبكات العصبية"]
  ];

  // Replace cluttered emojis with unified crisp FontAwesome icons
  const ICON_REPLACE = [
    ["📚", '<i class="fa-solid fa-layer-group lms-ic"></i>'],
    ["📂", '<i class="fa-solid fa-folder-open lms-ic"></i>'],
    ["📝", '<i class="fa-solid fa-file-pen lms-ic"></i>'],
    ["📢", '<i class="fa-solid fa-bullhorn lms-ic"></i>'],
    ["⚡", '<i class="fa-solid fa-bolt lms-ic"></i>'],
    ["✨", '<i class="fa-solid fa-wand-magic-sparkles lms-ic"></i>'],
    ["🛡️", '<i class="fa-solid fa-shield-halved lms-ic"></i>'],
    ["🔀", '<i class="fa-solid fa-shuffle lms-ic"></i>'],
    ["1️⃣", '<i class="fa-solid fa-square-check lms-ic"></i>'],
    ["⛔", '<i class="fa-solid fa-ban lms-ic"></i>'],
    ["🖥️", '<i class="fa-solid fa-expand lms-ic"></i>'],
    ["🚫", '<i class="fa-solid fa-copyright lms-ic"></i>'],
    ["📱", '<i class="fa-solid fa-mobile-screen-button lms-ic"></i>'],
    ["📊", '<i class="fa-solid fa-chart-column lms-ic"></i>'],
    ["✅", '<i class="fa-solid fa-circle-check lms-ic"></i>'],
    ["📍", '<i class="fa-solid fa-location-dot lms-ic"></i>'],
    ["🚀", '<i class="fa-solid fa-rocket lms-ic"></i>'],
    ["📋", '<i class="fa-solid fa-clipboard-list lms-ic"></i>'],
    ["📥", '<i class="fa-solid fa-file-csv lms-ic"></i>'],
    ["🗑️", '<i class="fa-solid fa-trash-can lms-ic"></i>'],
    ["👁️", '<i class="fa-solid fa-eye lms-ic"></i>'],
    ["🙈", '<i class="fa-solid fa-eye-slash lms-ic"></i>'],
    ["✏️", '<i class="fa-solid fa-pen lms-ic"></i>'],
    ["📄", '<i class="fa-regular fa-file-lines lms-ic"></i>'],
    ["🕒", '<i class="fa-regular fa-clock lms-ic"></i>'],
    ["📁", '<i class="fa-solid fa-upload lms-ic"></i>'],
    ["🔗", '<i class="fa-solid fa-link lms-ic"></i>'],
    ["📤", '<i class="fa-solid fa-paper-plane lms-ic"></i>'],
    ["➕", '<i class="fa-solid fa-plus lms-ic"></i>'],
    ["📸", '<i class="fa-solid fa-camera lms-ic"></i>'],
    ["🖼️", '<i class="fa-regular fa-image lms-ic"></i>']
  ];

  function translateTextNode(node) {
    if (!node || !node.nodeValue || !node.nodeValue.trim()) return;
    let txt = node.nodeValue;
    if (isAr()) {
      txt = txt.replace(/Question #(\d+)/g, "السؤال #$1");
      txt = txt.replace(/Add Content to "([^"]+)"/g, 'إضافة محتوى إلى "$1"');
      txt = txt.replace(/\bmin\b/g, "دقيقة");
      for (const [en, ar] of AR_MAP) {
        if (txt.includes(en)) txt = txt.split(en).join(ar);
      }
    }
    if (txt !== node.nodeValue) node.nodeValue = txt;
  }

  function replaceEmojisInEl(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    let n;
    while ((n = walker.nextNode())) {
      if (n.parentElement && /^(SCRIPT|STYLE|TEXTAREA|PRE|OPTION)$/.test(n.parentElement.tagName)) continue;
      nodes.push(n);
    }
    for (const tn of nodes) {
      translateTextNode(tn);
      let val = tn.nodeValue || "";
      let hit = false;
      for (const [em] of ICON_REPLACE) {
        if (val.includes(em)) { hit = true; break; }
      }
      if (hit && tn.parentNode) {
        let html = val.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        for (const [em, ic] of ICON_REPLACE) {
          if (html.includes(em)) html = html.split(em).join(ic);
        }
        const span = document.createElement("span");
        span.innerHTML = html;
        tn.parentNode.replaceChild(span, tn);
      }
    }
    // Translate placeholders & option texts in Arabic mode
    if (isAr()) {
      root.querySelectorAll("input[placeholder], textarea[placeholder]").forEach((inp) => {
        let ph = inp.getAttribute("placeholder") || "";
        ph = ph.replace(/^Option (\d+)$/, "الاختيار $1");
        for (const [en, ar] of PH_MAP) if (ph === en) ph = ar;
        inp.setAttribute("placeholder", ph);
      });
      root.querySelectorAll("option").forEach((opt) => {
        let t = opt.textContent || "";
        for (const [em] of ICON_REPLACE) t = t.split(em).join("").trim();
        for (const [en, ar] of AR_MAP) if (t.includes(en)) t = t.split(en).join(ar);
        opt.textContent = t;
      });
    }
  }

  function unifyButtonStyles(root) {
    const setVariant = (el, cls) => {
      if (!el || el.dataset.lmsStyled === cls) return;
      el.dataset.lmsStyled = cls;
      el.style.removeProperty("background");
      el.style.removeProperty("background-color");
      el.style.removeProperty("color");
      el.style.removeProperty("border");
      el.style.removeProperty("box-shadow");
      el.classList.add("lms-btn", ...cls.split(" ").filter(Boolean));
    };

    root.querySelectorAll(".lms-subtab").forEach((b) => {
      const isAct = (b.style.background || "").includes("127, 29, 29") || (b.style.background || "").includes("#7f1d1d") || b.classList.contains("active");
      b.style.removeProperty("background");
      b.style.removeProperty("color");
      b.style.removeProperty("border");
      b.classList.toggle("active", isAct);
    });

    setVariant(root.querySelector("#qz-ai-scan-btn"), "ai");
    setVariant(root.querySelector("#qz-add-mcq"), "neutral");
    setVariant(root.querySelector("#qz-add-tf"), "neutral");
    setVariant(root.querySelector("#qz-save-draft"), "neutral");
    setVariant(root.querySelector("#qz-save-pub"), "success");
    setVariant(root.querySelector("#lms-add-section-btn"), "primary");
    setVariant(root.querySelector("#ann-send-btn"), "primary");

    root.querySelectorAll(".sec-add-item, .sec-goto-quizzes").forEach((b) => setVariant(b, "sm primary"));
    root.querySelectorAll(".sec-rename, .sec-move-up, .sec-move-dn, .qz-toggle-pub").forEach((b) => setVariant(b, "sm neutral"));
    root.querySelectorAll(".sec-toggle-vis").forEach((b) => setVariant(b, b.dataset.vis === "1" ? "sm neutral" : "sm ok-soft"));
    root.querySelectorAll(".qz-toggle-res").forEach((b) => setVariant(b, "sm primary"));
    root.querySelectorAll(".qz-export, .mat-pubnow-btn").forEach((b) => setVariant(b, "sm ok-soft"));
    root.querySelectorAll(".mat-sched-btn").forEach((b) => setVariant(b, "sm warn-soft"));
    root.querySelectorAll(".sec-delete, .mat-del-btn, .ann-del-btn, .qz-del, .dq-remove").forEach((b) => setVariant(b, "sm danger-soft"));
    root.querySelectorAll('a[target="_blank"]').forEach((a) => {
      if ((a.style.background || "").includes("224, 242, 254") || (a.style.background || "").includes("#e0f2fe")) {
        setVariant(a, "sm neutral");
      }
    });
  }

  function collapseProctoringControls(root) {
    if (root.querySelector(".lms-proctor-acc")) return;
    const shuf = root.querySelector("#qz-shuf-q");
    const startInp = root.querySelector("#qz-start");
    if (!shuf) return;

    const checksGrid = shuf.closest("div");
    if (!checksGrid || !checksGrid.parentElement) return;
    const headingDiv = checksGrid.previousElementSibling;
    const datesGrid = startInp ? startInp.closest("div") : null;
    const parent = checksGrid.parentElement;

    const details = document.createElement("details");
    details.className = "lms-proctor-acc";

    const updateCnt = () => {
      const n = checksGrid.querySelectorAll('input[type="checkbox"]:checked').length;
      const badge = details.querySelector("#lms-proctor-cnt");
      if (badge) badge.textContent = `${n} ${L("مفعّلة افتراضياً", "active")}`;
    };

    const summary = document.createElement("summary");
    summary.className = "lms-proctor-sum";
    summary.innerHTML = `
      <span style="display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <i class="fa-solid fa-shield-halved" style="color:#7A0C16;"></i>
        <span>${L("إعدادات مكافحة الغش والمواعيد والمراقبة", "Anti-Cheating, Proctoring & Schedule Controls")}</span>
        <span id="lms-proctor-cnt" class="lms-pill ok"></span>
      </span>
      <i class="fa-solid fa-chevron-down lms-proctor-chev"></i>
    `;
    const body = document.createElement("div");
    body.className = "lms-proctor-body";

    parent.insertBefore(details, datesGrid && datesGrid.parentElement === parent ? datesGrid : (headingDiv || checksGrid));
    if (datesGrid && datesGrid.parentElement === parent) {
      datesGrid.style.marginBottom = "0";
      body.appendChild(datesGrid);
    }
    if (headingDiv && headingDiv.parentElement === parent) headingDiv.remove();
    checksGrid.style.marginBottom = "0";
    body.appendChild(checksGrid);

    details.appendChild(summary);
    details.appendChild(body);
    checksGrid.querySelectorAll('input[type="checkbox"]').forEach((c) => c.addEventListener("change", updateCnt));
    updateCnt();
  }

  let busy = false;
  function polishContainer(root) {
    if (!root || busy) return;
    busy = true;
    try {
      root.dir = isAr() ? "rtl" : "ltr";
      collapseProctoringControls(root);
      unifyButtonStyles(root);
      replaceEmojisInEl(root);
    } finally {
      busy = false;
    }
  }

  function syncSidebarAndQuickBar() {
    const navSpan = document.querySelector('.nav-item[data-view="course-content"] span');
    if (navSpan) navSpan.textContent = L("محتوى المقرر والاختبارات", "Course Content & Quizzes");

    const viewSec = document.getElementById("view-course-content");
    if (viewSec && viewSec.classList.contains("active")) {
      const h = document.getElementById("current-view-title");
      if (h) h.textContent = L("محتوى المقرر والاختبارات", "Course Content & Quizzes");
    }

    const sidebar = document.getElementById("sidebar");
    const profile = sidebar && sidebar.querySelector(".sidebar-doctor-profile");
    if (sidebar && profile && !document.getElementById("sb-quick-bar")) {
      const bar = document.createElement("div");
      bar.id = "sb-quick-bar";
      bar.className = "sidebar-quick-bar";
      bar.innerHTML = `
        <button id="sb-quick-lang" type="button" class="sidebar-quick-btn">
          <i class="fa-solid fa-globe"></i>
          <span id="sb-quick-lang-lbl">${isAr() ? "English" : "عربي"}</span>
        </button>
        <button id="sb-quick-theme" type="button" class="sidebar-quick-btn">
          <i class="fa-solid fa-circle-half-stroke"></i>
          <span>${L("المظهر", "Theme")}</span>
        </button>
      `;
      sidebar.insertBefore(bar, profile);

      bar.querySelector("#sb-quick-lang").onclick = () => {
        const next = isAr() ? "en" : "ar";
        localStorage.setItem("muc_lang", next);
        const sel = document.getElementById("setting-language-select");
        if (sel) sel.value = next;
        document.documentElement.lang = next;
        document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
        location.reload();
      };
      bar.querySelector("#sb-quick-theme").onclick = () => {
        document.getElementById("theme-toggle-btn")?.click();
      };
    }
    const lbl = document.getElementById("sb-quick-lang-lbl");
    if (lbl) lbl.textContent = isAr() ? "English" : "عربي";
  }

  function boot() {
    syncSidebarAndQuickBar();

    const lmsRoot = document.getElementById("csai-course-content-root");
    if (lmsRoot) {
      polishContainer(lmsRoot);
      new MutationObserver(() => polishContainer(lmsRoot)).observe(lmsRoot, { childList: true, subtree: true });
    }

    // Polish any clean modal opened by csai-doctor-lms.js
    new MutationObserver((muts) => {
      for (const m of muts) {
        for (const n of m.addedNodes) {
          if (n && n.id === "csai-lms-modal-backdrop") polishContainer(n);
        }
      }
    }).observe(document.body, { childList: true });

    // Scroll cleanly to top when opening Course Content tab
    const navLink = document.querySelector('.nav-item[data-view="course-content"]');
    if (navLink) {
      navLink.addEventListener("click", () => {
        setTimeout(() => {
          window.scrollTo({ top: 0, behavior: "instant" });
          syncSidebarAndQuickBar();
        }, 40);
      });
    }

    // React live when language changes
    new MutationObserver(() => {
      syncSidebarAndQuickBar();
      if (lmsRoot && lmsRoot.children.length) polishContainer(lmsRoot);
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang", "dir"] });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
