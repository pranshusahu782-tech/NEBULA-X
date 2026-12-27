/* NEBULA X — STUDENT PORTAL */
(() => {
  "use strict";

  const SUPABASE_URL = "https://gefqkclgyivdgfffgqfu.supabase.co";
  const SUPABASE_KEY = "sb_publishable_AhjyiIx5jtjUdj29dc9QOQ_NK4y4Aun";

  if (!window.supabase?.createClient) {
    alert("Supabase library load नहीं हुई।");
    return;
  }

  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  const $ = id => document.getElementById(id);

  const state = {
    profile: null,
    settings: null,
    currentPage: "homePage",
    studyRows: [],
    activeQuestions: [],
    questionIndex: 0,
    score: 0,
    answered: false,
    recent: [],
    calcExpression: ""
  };

  const esc = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  })[char]);

  function toast(message) {
    const el = $("toastMessage");
    if (!el) {
      console.log(message);
      return;
    }
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => el.classList.remove("show"), 2800);
  }

  function safeStorageRead(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch {
      return fallback;
    }
  }

  function safeStorageWrite(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      toast("फोन की storage में data save नहीं हो पाया।");
      return false;
    }
  }

  function readProfile() {
    return safeStorageRead("nebula_student_profile", null);
  }

  function saveLocalProfile(profile) {
    if (safeStorageWrite("nebula_student_profile", profile)) {
      state.profile = profile;
    }
  }

  function updateProfileUI() {
    const name = state.profile?.name || "Student";
    if ($("welcomeText")) $("welcomeText").textContent = `Welcome, ${name}`;
    if ($("profileName")) $("profileName").value = name;
  }

  function showSetup() {
    if ($("setupScreen")) $("setupScreen").hidden = false;
    if ($("mainApp")) $("mainApp").hidden = true;
  }

  function showApp() {
    if ($("setupScreen")) $("setupScreen").hidden = true;
    if $("mainApp") $("mainApp").hidden = false;
    updateProfileUI();
  }

  $("completeSetup")?.addEventListener("click", async () => {
    const name = $("setupName")?.value?.trim();

    if (!name) {
      toast("अपना नाम लिखें।");
      return;
    }

    saveLocalProfile({
      name,
      language: $("setupLanguage")?.value || "hi",
      updatedAt: new Date().toISOString()
    });

    showApp();
    await startApp();
  });

  $("saveProfile")?.addEventListener("click", async () => {
    const name = $("profileName")?.value?.trim();

    if (!name) {
      toast("नाम खाली नहीं हो सकता।");
      return;
    }

    saveLocalProfile({
      ...state.profile,
      name,
      updatedAt: new Date().toISOString()
    });

    updateProfileUI();
    await syncProfileIfAuthenticated();
    toast("Profile save हो गई।");
  });

  $("resetSetup")?.addEventListener("click", () => {
    if (!confirm("इस device की local profile reset करें?")) return;
    localStorage.removeItem("nebula_student_profile");
    state.profile = null;
    showSetup();
  });

  $("profileButton")?.addEventListener("click", () => {
    openPage("settingsPage");
  });

  async function syncProfileIfAuthenticated() {
    try {
      const { data: { user }, error: authError } = await db.auth.getUser();

      if (authError || !user || !state.profile) return;

      const { error } = await db.from("user_profiles").upsert({
        user_id: user.id,
        display_name: state.profile.name
      }, { onConflict: "user_id" });

      if (error) console.warn("Profile sync:", error.message);
    } catch (error) {
      console.warn("Profile sync unavailable:", error.message);
    }
  }

  function openPage(pageId) {
    const target = $(pageId);
    if (!target) return;

    document.querySelectorAll(".app-page").forEach(page => {
      page.hidden = true;
    });

    target.hidden = false;
    state.currentPage = pageId;

    document.querySelectorAll("[data-open-page]").forEach(button => {
      button.classList.toggle("active", button.dataset.openPage === pageId);
    });

    if (pageId === "formulaPage") loadFormulas();
  }

  document.querySelectorAll("[data-open-page]").forEach(button => {
    button.addEventListener("click", () => openPage(button.dataset.openPage));
  });

  async function loadSettings() {
    const { data, error } = await db
      .from("app_settings")
      .select("app_name,features,theme,layout")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.warn("Settings:", error.message);
      return;
    }

    state.settings = data || null;

    if (data?.app_name) {
      document.title = `${data.app_name} — Student`;
    }

    const features = {
      study_library: true,
      practice_zone: true,
      formula_library: true,
      calculator: true,
      ...(data?.features || {})
    };

    const pageMap = {
      libraryPage: "study_library",
      practicePage: "practice_zone",
      formulaPage: "formula_library",
      calculatorPage: "calculator"
    };

    Object.entries(pageMap).forEach(([page, feature]) => {
      document.querySelectorAll(`[data-open-page="${page}"]`).forEach(button => {
        button.hidden = features[feature] === false;
      });
    });
  }

async function loadStudyContent() {
    const results = $("studyResults");
    if (!results) return;

    results.innerHTML = "<p>Loading study material...</p>";

    const classNumber = Number($("classSelect")?.value || 12);
    const subject = $("subjectSelect")?.value || "";

    let query = db
      .from("study_content")
      .select("id,board,class_number,subject,chapter,language,content,updated_at")
      .eq("is_published", true)
      .eq("class_number", classNumber)
      .order("chapter", { ascending: true });

    if (subject) query = query.eq("subject", subject);

    const { data, error } = await query;

    if (error) {
      console.error("Study content:", error.message);
      results.innerHTML = "<p>अभी Study Material लोड नहीं हो पाया।</p>";
      return;
    }

    state.studyRows = data || [];

    if (!state.studyRows.length) {
      results.innerHTML = "<p>इस Class और Subject के लिए अभी सामग्री उपलब्ध नहीं है।</p>";
      return;
    }

    results.innerHTML = state.studyRows.map((item, index) => `
      <article class="content-card">
        <h3>${esc(item.chapter)}</h3>
        <p>${esc(item.subject)} · Class ${esc(item.class_number)}</p>
        <button type="button" data-study-index="${index}">
          पढ़ें
        </button>
      </article>
    `).join("");
  }

  function renderStudyViewer(item) {
    const viewer = $("studyViewer");
    const title = $("studyViewerTitle");
    const content = $("studyViewerContent");

    if (!viewer || !content || !title) {
      toast("Study Viewer HTML में नहीं मिला।");
      return;
    }

    title.textContent = item.chapter || "Study Material";

    const value = item.content;

    if (typeof value === "string") {
      content.textContent = value;
    } else if (Array.isArray(value)) {
      content.innerHTML = value.map(section => {
        if (typeof section === "string") {
          return `<p>${esc(section)}</p>`;
        }

        return `
          <section class="study-section">
            ${section.heading ? `<h3>${esc(section.heading)}</h3>` : ""}
            ${section.text ? `<p>${esc(section.text)}</p>` : ""}
            ${section.content ? `<p>${esc(section.content)}</p>` : ""}
          </section>
        `;
      }).join("");
    } else if (value && typeof value === "object") {
      content.innerHTML = Object.entries(value).map(([heading, text]) => `
        <section class="study-section">
          <h3>${esc(heading)}</h3>
          <p>${esc(typeof text === "string" ? text : JSON.stringify(text))}</p>
        </section>
      `).join("");
    } else {
      content.textContent = "इस अध्याय की सामग्री उपलब्ध नहीं है।";
    }

    viewer.hidden = false;
    viewer.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  $("loadStudyButton")?.addEventListener("click", loadStudyContent);

  $("studyResults")?.addEventListener("click", event => {
    const button = event.target.closest("[data-study-index]");
    if (!button) return;

    const index = Number(button.dataset.studyIndex);
    const item = state.studyRows[index];

    if (item) {
      saveRecentActivity(item);
      renderRecentActivity();
      renderStudyViewer(item);
    }
  });

  $("closeStudyViewer")?.addEventListener("click", () => {
    if $("studyViewer") $("studyViewer").hidden = true;
  });

  async function loadPracticeQuestions() {
    const results = $("practiceResults");
    if (!results) return;

    results.innerHTML = "<p>Questions लोड हो रहे हैं...</p>";

    const { data, error } = await db
      .from("practice_questions")
      .select("id,class_level,subject,title,question,options,correct_answer,explanation")
      .order("id", { ascending: true })
      .limit(100);

    if (error) {
      console.error("Practice questions:", error.message);
      results.innerHTML = "<p>Questions लोड नहीं हो पाए।</p>";
      return;
    }

    state.activeQuestions = data || [];
    state.questionIndex = 0;
    state.score = 0;
    state.answered = false;

    if (!state.activeQuestions.length) {
      results.innerHTML = "<p>अभी Practice Questions उपलब्ध नहीं हैं।</p>";
      return;
    }

    renderQuestion();
  }

  function renderQuestion() {
    const results = $("practiceResults");
    const question = state.activeQuestions[state.questionIndex];

    if (!results || !question) return;

    state.answered = false;

    let options = question.options;

    if (typeof options === "string") {
      try {
        options = JSON.parse(options);
      } catch {
        options = [];
      }
    }

    if (!Array.isArray(options)) options = [];

    results.innerHTML = `
      <article class="question-card">
        <p>Question ${state.questionIndex + 1} / ${state.activeQuestions.length}</p>
        <h3>${esc(question.question)}</h3>

        <div class="question-options">
          ${options.map((option, index) => {
            const label = typeof option === "object"
              ? option.text ?? option.label ?? option.value ?? ""
              : option;

            return `
              <button type="button"
                class="option-button"
                data-answer-index="${index}">
                ${esc(label)}
              </button>
            `;
          }).join("")}
        </div>

        <p id="answerFeedback" aria-live="polite"></p>

        <button type="button" id="nextQuestionButton" hidden>
          अगला प्रश्न
        </button>
      </article>
    `;
  }

  function normalizeAnswer(value) {
    return String(value ?? "").trim().toLowerCase();
  }

  function checkAnswer(index) {
    if (state.answered) return;

    const question = state.activeQuestions[state.questionIndex];
    if (!question) return;

    let options = question.options;

    if (typeof options === "string") {
      try {
        options = JSON.parse(options);
      } catch {
        options = [];
      }
    }

    if (!Array.isArray(options)) options = [];

    const selected = options[index];
    const selectedValue = typeof selected === "object"
      ? selected?.text ?? selected?.label ?? selected?.value ?? ""
      : selected;

    const correct = normalizeAnswer(question.correct_answer);
    const selectedIndex = normalizeAnswer(index);
    const selectedText = normalizeAnswer(selectedValue);

    const isCorrect =
      correct === selectedIndex ||
      correct === selectedText;

    state.answered = true;

    if (isCorrect) state.score++;

    document.querySelectorAll("[data-answer-index]").forEach(button => {
      button.disabled = true;
    });

    const feedback = $("answerFeedback");

    if (feedback) {
      feedback.textContent = isCorrect
        ? "सही उत्तर!"
        : `गलत उत्तर। सही उत्तर: ${question.correct_answer ?? "उपलब्ध नहीं"}`;

      if (question.explanation) {
        feedback.textContent += ` — ${question.explanation}`;
      }
    }

    const next = $("nextQuestionButton");
    if (next) next.hidden = false;
  }

  $("practiceResults")?.addEventListener("click", event => {
    const answerButton = event.target.closest("[data-answer-index]");

    if (answerButton) {
      checkAnswer(Number(answerButton.dataset.answerIndex));
      return;
    }

    if (event.target.closest("#nextQuestionButton")) {
      state.questionIndex++;

      if (state.questionIndex >= state.activeQuestions.length) {
        const results = $("practiceResults");
        if (results) {
          results.innerHTML = `
            <article class="result-card">
              <h2>Practice Complete</h2>
              <p>कुल प्रश्न: ${state.activeQuestions.length}</p>
              <p>सही उत्तर: ${state.score}</p>
              <p>Score: ${Math.round(
                state.score / state.activeQuestions.length * 100
              )}%</p>
              <button type="button" id="restartPracticeButton">
                फिर से अभ्यास करें
              </button>
            </article>
          `;
        }
      } else {
        renderQuestion();
      }
    }

    if (event.target.closest("#restartPracticeButton")) {
      state.questionIndex = 0;
      state.score = 0;
      renderQuestion();
    }
  });

async function loadPracticeTests() {
    const results = $("practiceResults");
    if (!results) return;

    results.innerHTML = "<p>Practice Tests लोड हो रहे हैं...</p>";

    const { data, error } = await db
      .from("practice_tests")
      .select("id,class_level,subject,title,description,questions")
      .order("id", { ascending: true })
      .limit(50);

    if (error) {
      console.error("Practice tests:", error.message);
      results.innerHTML = "<p>Practice Tests लोड नहीं हो पाए।</p>";
      return;
    }

    const tests = data || [];

    if (!tests.length) {
      results.innerHTML = "<p>अभी कोई Test उपलब्ध नहीं है।</p>";
      return;
    }

    results.innerHTML = tests.map((test, index) => `
      <article class="content-card">
        <h3>${esc(test.title)}</h3>
        <p>${esc(test.description || "Practice Test")}</p>
        <p>${test.class_level ? `Class ${esc(test.class_level)}` : ""}</p>
        <button type="button" data-test-index="${index}">
          Test शुरू करें
        </button>
      </article>
    `).join("");

    state.availableTests = tests;
  }

  async function startSelectedTest(index) {
    const test = state.availableTests?.[index];
    if (!test) return;

    let questions = test.questions;

    if (typeof questions === "string") {
      try {
        questions = JSON.parse(questions);
      } catch {
        questions = [];
      }
    }

    if (!Array.isArray(questions) || !questions.length) {
      toast("इस Test में Questions उपलब्ध नहीं हैं।");
      return;
    }

    state.activeQuestions = questions.map((question, questionIndex) => ({
      id: question.id ?? questionIndex,
      question: question.question ?? question.text ?? "",
      options: question.options ?? [],
      correct_answer: question.correct_answer ?? question.answer ?? "",
      explanation: question.explanation ?? ""
    }));

    state.questionIndex = 0;
    state.score = 0;
    state.answered = false;

    renderQuestion();
  }

  $("practiceResults")?.addEventListener("click", event => {
    const button = event.target.closest("[data-test-index]");
    if (!button) return;

    startSelectedTest(Number(button.dataset.testIndex));
  });

  document.querySelectorAll("[data-practice-type]").forEach(button => {
    button.addEventListener("click", () => {
      const type = button.dataset.practiceType;

      if (type === "questions") {
        loadPracticeQuestions();
      } else if (type === "tests") {
        loadPracticeTests();
      }
    });
  });

  async function loadFormulas() {
    const results = $("formulaResults");
    if (!results) return;

    results.innerHTML = "<p>Formulas लोड हो रहे हैं...</p>";

    const subject = $("formulaSubject")?.value || "";

    let query = db
      .from("formula_library")
      .select("id,class_level,subject,title,name,formula,description,content")
      .order("id", { ascending: true })
      .limit(200);

    if (subject) query = query.eq("subject", subject);

    const { data, error } = await query;

    if (error) {
      console.error("Formula library:", error.message);
      results.innerHTML = "<p>Formulas लोड नहीं हो पाए।</p>";
      return;
    }

    if (!data?.length) {
      results.innerHTML = "<p>इस Subject के लिए अभी Formula उपलब्ध नहीं हैं।</p>";
      return;
    }

    results.innerHTML = data.map(item => `
      <article class="formula-card">
        <h3>${esc(item.title || item.name || "Formula")}</h3>
        <p class="formula-expression">${esc(item.formula || "")}</p>
        ${item.description
          ? `<p>${esc(item.description)}</p>`
          : ""}
        ${item.content
          ? `<p>${esc(item.content)}</p>`
          : ""}
        ${item.class_level
          ? `<small>Class ${esc(item.class_level)}</small>`
          : ""}
      </article>
    `).join("");
  }

  $("formulaSubject")?.addEventListener("change", loadFormulas);

  function showCalculatorResult(value) {
    const output = $("calculatorDisplay") ||
      $("calcDisplay") ||
      $("calculatorResult");

    if (output) {
      if ("value" in output) {
        output.value = String(value);
      } else {
        output.textContent = String(value);
      }
    }
  }

  function calculateExpression(expression) {
    const cleaned = String(expression)
      .replace(/×/g, "*")
      .replace(/÷/g, "/")
      .replace(/π/g, "pi")
      .replace(/\^/g, "**")
      .replace(/\s+/g, "");

    const allowed = /^[-+*/().0-9pi%^a-zA-Z]+$/;

    if (!allowed.test(cleaned)) {
      throw new Error("Invalid expression");
    }

    if (cleaned.toLowerCase().includes("math")) {
      throw new Error("Invalid expression");
    }

    throw new Error("Use the safe parser implementation");
  }

  function updateCalculatorDisplay() {
    const display = $("calculatorDisplay") ||
      $("calcDisplay") ||
      $("calculatorResult");

    if (!display) return;

    if ("value" in display) {
      display.value = state.calcExpression || "0";
    } else {
      display.textContent = state.calcExpression || "0";
    }
  }

  document.querySelectorAll("[data-calc]").forEach(button => {
    button.addEventListener("click", () => {
      const key = button.dataset.calc;

      if (key === "clear" || key === "C") {
        state.calcExpression = "";
        updateCalculatorDisplay();
        return;
      }

      if (key === "delete" || key === "DEL") {
        state.calcExpression = state.calcExpression.slice(0, -1);
        updateCalculatorDisplay();
        return;
      }

      if (key === "=" || key === "equals") {
        try {
          const result = calculateExpression(state.calcExpression);
          state.calcExpression = String(result);
          updateCalculatorDisplay();
        } catch {
          showCalculatorResult("Error");
        }
        return;
      }

      const allowedKeys = [
        "0", "1", "2", "3", "4", "5", "6", "7", "8", "9",
        "+", "-", "*", "/", "×", "÷", ".", "(", ")", "%",
        "^", "pi", "π"
      ];

      if (allowedKeys.includes(key)) {
        state.calcExpression += key === "pi" ? "π" : key;
        updateCalculatorDisplay();
      }
    });
  });

function getSavedRecent() {
    const recent = safeStorageRead("nebula_recent_activity", []);
    return Array.isArray(recent) ? recent : [];
  }

  function saveRecentActivity(item) {
    const recent = getSavedRecent();

    recent.unshift({
      title: item.chapter || "Study Material",
      subject: item.subject || "",
      class_number: item.class_number || "",
      opened_at: new Date().toISOString()
    });

    safeStorageWrite(
      "nebula_recent_activity",
      recent.slice(0, 10)
    );
  }

  function renderRecentActivity() {
    const container = $("recentActivity");
    if (!container) return;

    const recent = getSavedRecent();

    if (!recent.length) {
      container.innerHTML = "<p>अभी कोई Recent Activity नहीं है।</p>";
      return;
    }

    container.innerHTML = recent.map(item => `
      <article class="content-card">
        <h3>${esc(item.title)}</h3>
        <p>${esc(item.subject)} ${
          item.class_number
            ? `· Class ${esc(item.class_number)}`
            : ""
        }</p>
      </article>
    `).join("");
  }

  function showPageMessage(message) {
    const container = $(state.currentPage);
    if (!container) return;

    const notice = document.createElement("p");
    notice.className = "app-notice";
    notice.textContent = message;
    container.prepend(notice);

    setTimeout(() => notice.remove(), 3500);
  }

  async function checkStudentAccess() {
    try {
      const { data: { user }, error } = await db.auth.getUser();

      if (error || !user) {
        return {
          authenticated: false,
          allowed: true
        };
      }

      const { data, error: accessError } = await db
        .from("user_access")
        .select("status,plan,expires_at")
        .eq("user_id", user.id)
        .maybeSingle();

      if (accessError) {
        console.warn("Access check:", accessError.message);

        return {
          authenticated: true,
          allowed: true,
          verified: false
        };
      }

      if (!data) {
        return {
          authenticated: true,
          allowed: true,
          verified: true
        };
      }

      const expired = data.expires_at &&
        new Date(data.expires_at).getTime() < Date.now();

      return {
        authenticated: true,
        allowed: data.status === "active" && !expired,
        plan: data.plan,
        verified: true
      };
    } catch (error) {
      console.warn("Access check unavailable:", error.message);

      return {
        authenticated: false,
        allowed: true,
        verified: false
      };
    }
  }

  function applyLanguage() {
    const language = state.profile?.language || "hi";

    document.documentElement.lang =
      language === "en" ? "en" : "hi";

    if $("setupLanguage") {
      $("setupLanguage").value = language;
    }
  }

  function setupNetworkStatus() {
    function updateStatus() {
      const online = navigator.onLine;

      document.body.classList.toggle("offline-mode", !online);

      const status = $("networkStatus");

      if (status) {
        status.textContent = online
          ? "Online"
          : "Offline — Internet connection नहीं है";
      }
    }

    window.addEventListener("online", updateStatus);
    window.addEventListener("offline", updateStatus);

    updateStatus();
  }

  function setupBackToTop() {
    const button = $("backToTop");
    if (!button) return;

    button.addEventListener("click", () => {
      window.scrollTo({
        top: 0,
        behavior: "smooth"
      });
    });
  }

  function setupPageRefresh() {
    $("refreshApp")?.addEventListener("click", async () => {
      toast("App data refresh हो रहा है...");

      await loadSettings();
      await loadStudyContent();
      renderRecentActivity();

      toast("Refresh पूरा हुआ।");
    });
  }

  function setupSubjectChange() {
    $("subjectSelect")?.addEventListener("change", () => {
      if (state.studyRows.length) {
        loadStudyContent();
      }
    });
  }

  function setupKeyboardSupport() {
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        const viewer = $("studyViewer");

        if (viewer && !viewer.hidden) {
          viewer.hidden = true;
        }
      }
    });
  }

  function setupAppEvents() {
    setupNetworkStatus();
    setupBackToTop();
    setupPageRefresh();
    setupSubjectChange();
    setupKeyboardSupport();

    $("homePage")?.addEventListener("click", event => {
      if (event.target.closest("[data-open-page]")) {
        renderRecentActivity();
      }
    });
  }

// SAFE CALCULATOR — Function/eval के बिना गणना
  function calculateExpressionSafe(expression) {
    const input = String(expression)
      .replace(/×/g, "*")
      .replace(/÷/g, "/")
      .replace(/π/g, "pi")
      .replace(/\s+/g, "");

    const tokens = input.match(
      /(?:\d+(?:\.\d*)?|\.\d+)|pi|[()+\-*/%^]/gi
    );

    if (!tokens || tokens.join("") !== input) {
      throw new Error("Invalid expression");
    }

    let position = 0;

    function peek() {
      return tokens[position];
    }

    function consume() {
      return tokens[position++];
    }

    function parsePrimary() {
      const token = consume();

      if (token === undefined) {
        throw new Error("Incomplete expression");
      }

      if (token === "+") return parsePrimary();
      if (token === "-") return -parsePrimary();

      if (token === "(") {
        const value = parseAddSubtract();

        if (consume() !== ")") {
          throw new Error("Missing closing bracket");
        }

        return value;
      }

      if (String(token).toLowerCase() === "pi") {
        return Math.PI;
      }

      const number = Number(token);

      if (!Number.isFinite(number)) {
        throw new Error("Invalid number");
      }

      return number;
    }

    function parsePower() {
      let value = parsePrimary();

      if (peek() === "^") {
        consume();
        value = Math.pow(value, parsePower());
      }

      return value;
    }

    function parseMultiplyDivide() {
      let value = parsePower();

      while (peek() === "*" || peek() === "/" || peek() === "%") {
        const operator = consume();
        const next = parsePower();

        if (operator === "*") value *= next;
        if (operator === "/") value /= next;
        if (operator === "%") value %= next;
      }

      return value;
    }

    function parseAddSubtract() {
      let value = parseMultiplyDivide();

      while (peek() === "+" || peek() === "-") {
        const operator = consume();
        const next = parseMultiplyDivide();

        if (operator === "+") value += next;
        if (operator === "-") value -= next;
      }

      return value;
    }

    const result = parseAddSubtract();

    if (position !== tokens.length || !Number.isFinite(result)) {
      throw new Error("Invalid calculation");
    }

    return Number(result.toPrecision(12));
  }

  async function startApp() {
    try {
      state.profile = readProfile();

      if (!state.profile) {
        showSetup();
        return;
      }

      showApp();
      applyLanguage();

      await loadSettings();
      await syncProfileIfAuthenticated();

      renderRecentActivity();

      const access = await checkStudentAccess();

      if (!access.allowed) {
        toast("आपका access अभी सक्रिय नहीं है।");
      }
    } catch (error) {
      console.error("App initialization:", error);
      toast("App शुरू करने में समस्या आई।");
    }
  }

  async function initializeApp() {
    state.profile = readProfile();

    if (state.profile) {
      showApp();
      applyLanguage();
      await startApp();
    } else {
      showSetup();
    }

    setupAppEvents();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeApp, {
      once: true
    });
  } else {
    initializeApp();
  }
})();
