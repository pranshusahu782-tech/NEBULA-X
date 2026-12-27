/* ==========================================
   NEBULA X — STUDENT PORTAL
   Complete Student Application
   Parts 1/5–5/5 Combined
========================================== */

(() => {
  "use strict";

  const SUPABASE_URL = "https://gefqkclgyivdgfffgqfu.supabase.co";
  const SUPABASE_KEY = "sb_publishable_AhjyiIx5jtjUdj29dc9QOQ_NK4y4Aun";

  if (!window.supabase?.createClient) {
    alert("Supabase library load नहीं हुई। Internet connection जाँचें।");
    return;
  }

  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  const $ = id => document.getElementById(id);

  const state = {
    profile: null,
    settings: null,
    access: null,
    currentPage: "homePage",
    studyRows: [],
    activeQuestions: [],
    availableTests: [],
    questionIndex: 0,
    score: 0,
    answered: false,
    practiceMode: "questions",
    recent: [],
    calcExpression: "",
    calcMode: "normal",
    calculatorError: false
  };

  function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
  }

  function toast(message) {
    const element = $("toastMessage");

    if (!element) {
      console.log(message);
      return;
    }

    element.textContent = message;
    element.classList.add("show");
    clearTimeout(toast.timer);

    toast.timer = setTimeout(() => {
      element.classList.remove("show");
    }, 2800);
  }

  function safeStorageRead(key, fallback = null) {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) : fallback;
    } catch (error) {
      console.warn("Storage read:", error);
      return fallback;
    }
  }

  function safeStorageWrite(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.warn("Storage write:", error);
      toast("फोन की Storage में Data Save नहीं हुआ।");
      return false;
    }
  }

  function readProfile() {
    return safeStorageRead("nebula_student_profile", null);
  }

  function saveLocalProfile(profile) {
    if (safeStorageWrite("nebula_student_profile", profile)) {
      state.profile = profile;
      return true;
    }

    return false;
  }

  function updateProfileUI() {
    const name = state.profile?.name || "Student";

    if ($("welcomeText")) {
      $("welcomeText").textContent = `Welcome, ${name}`;
    }

    if ($("profileName")) {
      $("profileName").value = name;
    }

    if ($("setupName") && state.profile) {
      $("setupName").value = name;
    }
  }

  function showSetup() {
    if ($("setupScreen")) $("setupScreen").hidden = false;
    if ($("mainApp")) $("mainApp").hidden = true;
  }

  function showApp() {
    if ($("setupScreen")) $("setupScreen").hidden = true;
    if ($("mainApp")) $("mainApp").hidden = false;
    updateProfileUI();
  }

  $("completeSetup")?.addEventListener("click", async () => {
    const name = $("setupName")?.value?.trim();

    if (!name) {
      toast("अपना नाम लिखें।");
      return;
    }

    const profile = {
      name,
      language: $("setupLanguage")?.value || "hi",
      createdAt: new Date().toISOString()
    };

    if (!saveLocalProfile(profile)) return;

    showApp();
    applyLanguage();
    await startApp();
  });

  $("saveProfile")?.addEventListener("click", async () => {
    const name = $("profileName")?.value?.trim();

    if (!name) {
      toast("नाम खाली नहीं हो सकता।");
      return;
    }

    const updatedProfile = {
      ...state.profile,
      name,
      updatedAt: new Date().toISOString()
    };

    if (!saveLocalProfile(updatedProfile)) return;

    updateProfileUI();
    await syncProfileIfAuthenticated();
    toast("Profile Save हो गई।");
  });

  $("resetSetup")?.addEventListener("click", () => {
    const confirmed = confirm("क्या आप इस Device की Local Profile Reset करना चाहते हैं?");
    if (!confirmed) return;

    localStorage.removeItem("nebula_student_profile");
    state.profile = null;
    showSetup();
    toast("Setup Reset हो गया।");
  });

  $("profileButton")?.addEventListener("click", () => {
    openPage("settingsPage");
  });

  async function syncProfileIfAuthenticated() {
    try {
      const {
        data: { user },
        error: authError
      } = await db.auth.getUser();

      if (authError || !user || !state.profile) return;

      const { error } = await db
        .from("user_profiles")
        .upsert({
          user_id: user.id,
          display_name: state.profile.name
        }, { onConflict: "user_id" });

      if (error) console.warn("Profile sync:", error.message);

    } catch (error) {
      console.warn("Profile sync unavailable:", error.message);
    }
  }

  function applyLanguage() {
    const language = state.profile?.language || "hi";
    document.documentElement.lang = language === "en" ? "en" : "hi";

    if ($("setupLanguage")) {
      $("setupLanguage").value = language;
    }
  }

  function openPage(pageId) {
    const target = $(pageId);

    if (!target) {
      console.warn("Page not found:", pageId);
      return;
    }

    document.querySelectorAll(".app-page").forEach(page => {
      page.hidden = true;
      page.classList.remove("active");
    });

    target.hidden = false;
    target.classList.add("active");
    state.currentPage = pageId;

    document.querySelectorAll("[data-open-page]").forEach(button => {
      button.classList.toggle("active", button.dataset.openPage === pageId);
    });

    if (pageId === "formulaPage") loadFormulas();
    if (pageId === "homePage") renderRecentActivity();
  }

  document.querySelectorAll("[data-open-page]").forEach(button => {
    button.addEventListener("click", () => {
      openPage(button.dataset.openPage);
    });
  });

  function initializeNavigation() {
    document.querySelectorAll(".app-page").forEach(page => {
      page.hidden = page.id !== "homePage";
      page.classList.toggle("active", page.id === "homePage");
    });

    state.currentPage = "homePage";
  }

  async function loadSettings() {
    try {
      const { data, error } = await db
        .from("app_settings")
        .select("app_name,features,theme,layout")
        .limit(1)
        .maybeSingle();

      if (error) {
        console.warn("Settings:", error.message);
        return;
      }

      state.settings = data || null;

      if (data?.app_name) {
        document.title = `${data.app_name} | Student Portal`;
      }

      applyFeatureSettings();

    } catch (error) {
      console.error("Settings loading:", error);
    }
  }

  function applyFeatureSettings() {
    const features = {
      study_library: true,
      practice_zone: true,
      formula_library: true,
      calculator: true,
      ...(state.settings?.features || {})
    };

    const pageMap = {
      libraryPage: "study_library",
      practicePage: "practice_zone",
      formulaPage: "formula_library",
      calculatorPage: "calculator"
    };

    Object.entries(pageMap).forEach(([pageId, feature]) => {
      const enabled = features[feature] !== false;

      document.querySelectorAll(`[data-open-page="${pageId}"]`).forEach(button => {
        button.hidden = !enabled;
      });

      const page = $(pageId);

      if (page && !enabled && state.currentPage === pageId) {
        openPage("homePage");
      }
    });

    const homeCards = {
      libraryPage: "study_library",
      practicePage: "practice_zone",
      formulaPage: "formula_library",
      calculatorPage: "calculator"
    };

    Object.entries(homeCards).forEach(([pageId, feature]) => {
      document.querySelectorAll(`#homePage [data-open-page="${pageId}"]`).forEach(button => {
        button.hidden = features[feature] === false;
      });
    });
  }

  async function loadStudyContent() {
    const results = $("studyResults");
    if (!results) return;

    const classNumber = Number($("classSelect")?.value || 0);
    const subject = $("subjectSelect")?.value || "";

    if (!classNumber) {
      toast("पहले अपनी Class चुनें।");
      return;
    }

    results.innerHTML = "<p>Study Material लोड हो रहा है...</p>";

    try {
      let query = db
        .from("study_content")
        .select(`id,board,class_number,subject,chapter,language,content,updated_at`)
        .eq("is_published", true)
        .eq("class_number", classNumber)
        .order("chapter", { ascending: true });

      if (subject) query = query.eq("subject", subject);

      const { data, error } = await query;
      if (error) throw error;

      state.studyRows = data || [];

      if (!state.studyRows.length) {
        results.innerHTML = "<p>इस Class और Subject के लिए सामग्री उपलब्ध नहीं है।</p>";
        return;
      }

      results.innerHTML = state.studyRows.map((item, index) => `
        <article class="content-card">
          <h3>${esc(item.chapter)}</h3>
          <p>${esc(item.subject)} · Class ${esc(item.class_number)}</p>
          <button type="button" data-study-index="${index}">पढ़ें</button>
        </article>
      `).join("");

    } catch (error) {
      console.error("Study content:", error.message);
      results.innerHTML = "<p>Study Material लोड नहीं हो पाया। कृपया दोबारा कोशिश करें।</p>";
    }
  }

  function renderStudyViewer(item) {
    const viewer = $("studyViewer");
    const title = $("studyViewerTitle");
    const content = $("studyViewerContent");

    if (!viewer || !title || !content) {
      toast("Study Viewer नहीं मिला।");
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
    saveRecentActivity(item);

    viewer.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  $("loadStudyButton")?.addEventListener("click", () => loadStudyContent());

  $("studyResults")?.addEventListener("click", event => {
    const button = event.target.closest("[data-study-index]");
    if (!button) return;

    const index = Number(button.dataset.studyIndex);
    const item = state.studyRows[index];

    if (item) renderStudyViewer(item);
  });

  $("closeStudyViewer")?.addEventListener("click", () => {
    if ($("studyViewer")) $("studyViewer").hidden = true;
  });

  function getSavedRecent() {
    const recent = safeStorageRead("nebula_recent_activity", []);
    return Array.isArray(recent) ? recent : [];
  }

  function saveRecentActivity(item) {
    const recent = getSavedRecent();

    recent.unshift({
      id: item.id,
      title: item.chapter || "Study Material",
      subject: item.subject || "",
      class_number: item.class_number || "",
      opened_at: new Date().toISOString()
    });

    state.recent = recent.slice(0, 10);
    safeStorageWrite("nebula_recent_activity", state.recent);
    renderRecentActivity();
  }

  function renderRecentActivity() {
    const container = $("recentContent");
    if (!container) return;

    const recent = getSavedRecent();
    state.recent = recent;

    if (!recent.length) {
      container.innerHTML = '<p class="empty-message">अभी कोई हाल की सामग्री उपलब्ध नहीं है।</p>';
      return;
    }

    container.innerHTML = recent.map(item => `
      <article class="content-card">
        <h3>${esc(item.title)}</h3>
        <p>${esc(item.subject)}${item.class_number ? ` · Class ${esc(item.class_number)}` : ""}</p>
      </article>
    `).join("");
  }

  $("subjectSelect")?.addEventListener("change", () => {
    if (Number($("classSelect")?.value)) loadStudyContent();
  });

  function normalizeOptions(options) {
    if (!options) return [];

    if (typeof options === "string") {
      try {
        options = JSON.parse(options);
      } catch {
        return [];
      }
    }

    if (!Array.isArray(options)) return [];

    return options.map((option, index) => {
      if (typeof option === "string") {
        return {
          label: String.fromCharCode(65 + index),
          text: option
        };
      }

      return {
        label: option.label || option.key || String.fromCharCode(65 + index),
        text: option.text || option.value || option.option || ""
      };
    });
  }

  function normalizeQuestion(question) {
    return {
      ...question,
      question: question.question || question.title || "",
      options: normalizeOptions(question.options),
      correct_answer: question.correct_answer ?? "",
      explanation: question.explanation || ""
    };
  }

  async function loadPracticeQuestions() {
    const results = $("practiceResults");
    if (!results) return;

    results.innerHTML = "<p>Practice Questions लोड हो रहे हैं...</p>";

    try {
      const classNumber = Number($("classSelect")?.value || 12);

      const { data, error } = await db
        .from("practice_questions")
        .select(`id,class_level,subject,title,question,options,correct_answer,explanation`)
        .eq("class_level", classNumber)
        .order("id", { ascending: true });

      if (error) throw error;

      state.activeQuestions = (data || []).map(normalizeQuestion).filter(item => item.question);
      state.questionIndex = 0;
      state.score = 0;
      state.answered = false;
      state.practiceMode = "questions";

      if (!state.activeQuestions.length) {
        results.innerHTML = `
          <div class="content-card">
            <h3>अभी Questions उपलब्ध नहीं हैं।</h3>
            <p>इस Class के लिए Owner द्वारा Questions जोड़े जाने बाकी हैं।</p>
          </div>
        `;
        return;
      }

      renderQuestion();

    } catch (error) {
      console.error("Practice questions:", error);
      results.innerHTML = "<p>Questions लोड नहीं हो पाए। Internet और Supabase settings जाँचें।</p>";
    }
  }

  function renderQuestion() {
    const results = $("practiceResults");
    if (!results) return;

    const questions = state.activeQuestions;
    const question = questions[state.questionIndex];

    if (!question) {
      renderPracticeResult();
      return;
    }

    state.answered = false;

    const optionsHTML = question.options.length
      ? question.options.map((option, index) => `
          <button type="button" class="practice-option" data-answer-index="${index}">
            <strong>${esc(option.label)}</strong>
            <span>${esc(option.text)}</span>
          </button>
        `).join("")
      : "<p>इस Question के Options उपलब्ध नहीं हैं।</p>";

    results.innerHTML = `
      <div class="content-card practice-question-card">
        <p>Question ${state.questionIndex + 1} / ${questions.length}</p>
        <h3>${esc(question.question)}</h3>
        <div class="practice-options">${optionsHTML}</div>
        <div id="answerFeedback" aria-live="polite"></div>
        <button type="button" id="nextPracticeQuestion" hidden>अगला Question</button>
      </div>
    `;
  }

  function isCorrectAnswer(question, selectedIndex) {
    const selected = question.options[selectedIndex];
    if (!selected) return false;

    const correct = String(question.correct_answer ?? "").trim().toLowerCase();
    if (!correct) return false;

    const selectedLabel = String(selected.label).trim().toLowerCase();
    const selectedText = String(selected.text).trim().toLowerCase();
    const selectedLetter = String.fromCharCode(97 + selectedIndex);

    const acceptedAnswers = [
      selectedLabel,
      selectedText,
      selectedLetter,
      String(selectedIndex),
      String(selectedIndex + 1)
    ];

    return acceptedAnswers.includes(correct);
  }

  function submitPracticeAnswer(selectedIndex) {
    if (state.answered) return;

    const question = state.activeQuestions[state.questionIndex];
    if (!question) return;

    const selected = question.options[selectedIndex];
    if (!selected) return;

    state.answered = true;

    const correct = isCorrectAnswer(question, selectedIndex);
    if (correct) state.score++;

    document.querySelectorAll("[data-answer-index]").forEach(button => {
      button.disabled = true;

      const index = Number(button.dataset.answerIndex);

      if (isCorrectAnswer(question, index)) {
        button.classList.add("correct");
      } else if (index === selectedIndex && !correct) {
        button.classList.add("incorrect");
      }
    });

    const feedback = $("answerFeedback");

    if (feedback) {
      feedback.innerHTML = `
        <p><strong>${correct ? "सही जवाब!" : "जवाब सही नहीं है।"}</strong></p>
        ${question.explanation ? `<p>${esc(question.explanation)}</p>` : ""}
      `;
    }

    const nextButton = $("nextPracticeQuestion");

    if (nextButton) {
      nextButton.hidden = false;
      nextButton.textContent = state.questionIndex === state.activeQuestions.length - 1
        ? "Result देखें"
        : "अगला Question";
    }
  }

  function nextPracticeQuestion() {
    if (!state.answered) return;

    state.questionIndex++;

    if (state.questionIndex >= state.activeQuestions.length) {
      renderPracticeResult();
      return;
    }

    renderQuestion();
  }

  function renderPracticeResult() {
    const results = $("practiceResults");
    if (!results) return;

    const total = state.activeQuestions.length;
    const percentage = total ? Math.round((state.score / total) * 100) : 0;

    results.innerHTML = `
      <div class="content-card practice-result">
        <h2>Practice Complete!</h2>
        <h3>${state.score} / ${total}</h3>
        <p>आपका Score: ${percentage}%</p>
        <button type="button" id="restartPractice">दोबारा Practice करें</button>
      </div>
    `;
  }

  async function loadPracticeTests() {
    const results = $("practiceResults");
    if (!results) return;

    results.innerHTML = "<p>Practice Tests लोड हो रहे हैं...</p>";

    try {
      const classNumber = Number($("classSelect")?.value || 12);

      const { data, error } = await db
        .from("practice_tests")
        .select(`id,class_level,subject,title,description,questions`)
        .eq("class_level", classNumber)
        .order("id", { ascending: true });

      if (error) throw error;

      state.availableTests = data || [];
      state.practiceMode = "tests";

      if (!state.availableTests.length) {
        results.innerHTML = `
          <div class="content-card">
            <h3>अभी कोई Test उपलब्ध नहीं है।</h3>
            <p>Owner द्वारा Test प्रकाशित होने के बाद यहाँ दिखाई देंगे।</p>
          </div>
        `;
        return;
      }

      results.innerHTML = state.availableTests.map((test, index) => `
        <article class="content-card">
          <h3>${esc(test.title)}</h3>
          <p>${esc(test.description || "Practice Test")}</p>
          <p>${esc(test.subject || "All Subjects")}</p>
          <button type="button" data-start-test="${index}">Test शुरू करें</button>
        </article>
      `).join("");

    } catch (error) {
      console.error("Practice tests:", error);
      results.innerHTML = "<p>Practice Tests लोड नहीं हो पाए।</p>";
    }
  }

  function startPracticeTest(index) {
    const test = state.availableTests[index];
    if (!test) return;

    let questions = test.questions;

    if (typeof questions === "string") {
      try {
        questions = JSON.parse(questions);
      } catch {
        questions = [];
      }
    }

    if (!Array.isArray(questions)) {
      toast("इस Test का Question Data सही Format में नहीं है।");
      return;
    }

    state.activeQuestions = questions.map(normalizeQuestion).filter(item => item.question);

    if (!state.activeQuestions.length) {
      toast("इस Test में अभी Questions उपलब्ध नहीं हैं।");
      return;
    }

    state.questionIndex = 0;
    state.score = 0;
    state.answered = false;
    state.practiceMode = "test";

    renderQuestion();
  }

  $("practicePage")?.addEventListener("click", event => {
    const typeButton = event.target.closest("[data-practice-type]");

    if (typeButton) {
      const type = typeButton.dataset.practiceType;
      if (type === "questions") loadPracticeQuestions();
      if (type === "tests") loadPracticeTests();
      return;
    }

    const answerButton = event.target.closest("[data-answer-index]");

    if (answerButton) {
      submitPracticeAnswer(Number(answerButton.dataset.answerIndex));
      return;
    }

    if (event.target.closest("#nextPracticeQuestion")) {
      nextPracticeQuestion();
      return;
    }

    const testButton = event.target.closest("[data-start-test]");

    if (testButton) {
      startPracticeTest(Number(testButton.dataset.startTest));
      return;
    }

    if (event.target.closest("#restartPractice")) {
      if (state.practiceMode === "test") {
        state.questionIndex = 0;
        state.score = 0;
        state.answered = false;
        renderQuestion();
      } else {
        loadPracticeQuestions();
      }
    }
  });

  async function loadFormulas() {
    const results = $("formulaResults");
    if (!results) return;

    results.innerHTML = "<p>Formula Library लोड हो रही है...</p>";

    try {
      const subject = $("formulaSubject")?.value || "";

      let query = db
        .from("formula_library")
        .select(`id,class_level,subject,name,title,description,formula,content`)
        .order("id", { ascending: true });

      if (subject) query = query.eq("subject", subject);

      const { data, error } = await query;
      if (error) throw error;

      if (!data?.length) {
        results.innerHTML = "<p>इस Subject के लिए Formula उपलब्ध नहीं हैं।</p>";
        return;
      }

      results.innerHTML = data.map(item => `
        <article class="content-card">
          <h3>${esc(item.title || item.name || "Formula")}</h3>
          ${item.class_level ? `<p>Class ${esc(item.class_level)}</p>` : ""}
          <p>${esc(item.description || "")}</p>
          ${item.formula ? `<div class="formula-display">${esc(item.formula)}</div>` : ""}
          ${item.content ? `<p>${esc(item.content)}</p>` : ""}
        </article>
      `).join("");

    } catch (error) {
      console.error("Formula library:", error);
      results.innerHTML = "<p>Formula Library लोड नहीं हो पाई।</p>";
    }
  }

  $("formulaSubject")?.addEventListener("change", () => loadFormulas());

  function updateCalculatorDisplay() {
    const display = $("calculatorDisplay");
    if (!display) return;
    display.value = state.calcExpression || "0";
  }

  function appendCalculatorValue(value) {
    if (state.calculatorError) {
      state.calcExpression = "";
      state.calculatorError = false;
    }

    state.calcExpression += value;
    updateCalculatorDisplay();
  }

  function clearCalculator() {
    state.calcExpression = "";
    state.calculatorError = false;
    updateCalculatorDisplay();
  }

  function backspaceCalculator() {
    if (state.calculatorError) {
      clearCalculator();
      return;
    }

    state.calcExpression = state.calcExpression.slice(0, -1);
    updateCalculatorDisplay();
  }

  function tokenizeExpression(expression) {
    const tokens = [];
    let index = 0;

    while (index < expression.length) {
      const remaining = expression.slice(index);

      if (/^\s+/.test(remaining)) {
        index++;
        continue;
      }

      const numberMatch = remaining.match(/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/i);
      if (numberMatch) {
        tokens.push({ type: "number", value: Number(numberMatch[0]) });
        index += numberMatch[0].length;
        continue;
      }

      const nameMatch = remaining.match(/^[a-zA-Z]+/);

      if (nameMatch) {
        tokens.push({ type: "name", value: nameMatch[0].toLowerCase() });
        index += nameMatch[0].length;
        continue;
      }

      const char = expression[index];

      if ("+-*/%^()".includes(char)) {
        tokens.push({ type: "operator", value: char });
        index++;
        continue;
      }

      throw new Error("Invalid character");
    }

    return tokens;
  }

  function evaluateCalculatorExpression(expression) {
    const tokens = tokenizeExpression(expression);
    if (!tokens.length) throw new Error("Empty expression");

    let position = 0;

    function peek() {
      return tokens[position] || null;
    }

    function consume(value) {
      const token = peek();
      if (!token || token.value !== value) throw new Error("Unexpected expression");
      position++;
    }

    function parseExpression() {
      let value = parseTerm();

      while (peek()?.value === "+" || peek()?.value === "-") {
        const operator = tokens[position++].value;
        const right = parseTerm();
        value = operator === "+" ? value + right : value - right;
      }

      return value;
    }

    function parseTerm() {
      let value = parseUnary();

      while (peek()?.value === "*" || peek()?.value === "/" || peek()?.value === "%") {
        const operator = tokens[position++].value;
        const right = parseUnary();

        if ((operator === "/" || operator === "%") && right === 0) {
          throw new Error("Cannot divide by zero");
        }

        if (operator === "*") value *= right;
        if (operator === "/") value /= right;
        if (operator === "%") value %= right;
      }

      return value;
    }

    function parseUnary() {
      if (peek()?.value === "+") {
        position++;
        return parseUnary();
      }

      if (peek()?.value === "-") {
        position++;
        return -parseUnary();
      }

      return parsePower();
    }

    function parsePower() {
      const base = parsePrimary();

      if (peek()?.value === "^") {
        position++;
        const exponent = parseUnary();
        return Math.pow(base, exponent);
      }

      return base;
    }

    function parsePrimary() {
      const token = peek();
      if (!token) throw new Error("Incomplete expression");

      if (token.value === "(") {
        position++;
        const value = parseExpression();
        consume(")");
        return value;
      }

      if (token.type === "number") {
        position++;
        return token.value;
      }

      if (token.type === "name") {
        position++;

        if (token.value === "pi") return Math.PI;

        const functionName = token.value;
        const allowedFunctions = ["sin", "cos", "tan", "sqrt", "log", "ln"];

        if (!allowedFunctions.includes(functionName)) throw new Error("Unknown function");

        consume("(");
        const input = parseExpression();
        consume(")");

        if (functionName === "sin") return Math.sin(input * Math.PI / 180);
        if (functionName === "cos") return Math.cos(input * Math.PI / 180);

        if (functionName === "tan") {
          const radians = input * Math.PI / 180;
          if (Math.abs(Math.cos(radians)) < 1e-12) throw new Error("Undefined tangent");
          return Math.tan(radians);
        }

        if (functionName === "sqrt") {
          if (input < 0) throw new Error("Invalid square root");
          return Math.sqrt(input);
        }

        if (functionName === "log") {
          if (input <= 0) throw new Error("Invalid logarithm");
          return Math.log10(input);
        }

        if (functionName === "ln") {
          if (input <= 0) throw new Error("Invalid logarithm");
          return Math.log(input);
        }
      }

      throw new Error("Invalid expression");
    }

    const result = parseExpression();

    if (position !== tokens.length) throw new Error("Extra expression");
    if (!Number.isFinite(result)) throw new Error("Result is not finite");

    return result;
  }

  function calculateExpression() {
    const expression = state.calcExpression;
    if (!expression.trim()) return;

    try {
      const result = evaluateCalculatorExpression(expression);
      state.calcExpression = String(Number(result.toPrecision(12)));
      state.calculatorError = false;
      updateCalculatorDisplay();

    } catch (error) {
      console.warn("Calculator:", error.message);
      state.calcExpression = "Error";
      state.calculatorError = true;
      updateCalculatorDisplay();
    }
  }

  function switchCalculatorMode(mode) {
    state.calcMode = mode;

    const scientific = $("scientificKeys");
    if (scientific) scientific.hidden = mode !== "scientific";

    $("normalCalcTab")?.classList.toggle("active", mode === "normal");
    $("scientificCalcTab")?.classList.toggle("active", mode === "scientific");
  }

  $("normalCalcTab")?.addEventListener("click", () => switchCalculatorMode("normal"));
  $("scientificCalcTab")?.addEventListener("click", () => switchCalculatorMode("scientific"));

  document.querySelectorAll("[data-calc]").forEach(button => {
    button.addEventListener("click", () => {
      const value = button.dataset.calc;

      if (value === "clear") {
        clearCalculator();
        return;
      }

      if (value === "backspace") {
        backspaceCalculator();
        return;
      }

      if (value === "equals") {
        calculateExpression();
        return;
      }

      appendCalculatorValue(value);
    });
  });

  switchCalculatorMode("normal");
  updateCalculatorDisplay();

  async function checkStudentAccess() {
    try {
      const {
        data: { user },
        error: authError
      } = await db.auth.getUser();

      if (authError || !user) {
        state.access = { allowed: true, mode: "local" };
        return true;
      }

      const { data, error } = await db
        .from("user_access")
        .select("plan,status,expires_at,updated_at")
        .eq("user_id", user.id)
        .order("updated_at", { ascending: false })
        .limit(1);

      if (error) throw error;

      const record = data?.[0] || null;

      if (!record) {
        state.access = { allowed: true, mode: "default" };
        return true;
      }

      const expired = record.expires_at && new Date(record.expires_at).getTime() < Date.now();
      const active = String(record.status).toLowerCase() === "active";

      state.access = {
        allowed: active && !expired,
        plan: record.plan,
        status: record.status,
        expiresAt: record.expires_at
      };

      if (!state.access.allowed) toast("आपका Study Access अभी Active नहीं है।");

      return state.access.allowed;

    } catch (error) {
      console.error("Access check:", error);
      state.access = { allowed: true, mode: "offline-check-failed" };
      return true;
    }
  }

  async function requireStudentAccess() {
    const allowed = await checkStudentAccess();

    if (!allowed) {
      toast("Study Material देखने के लिए Active Access आवश्यक है।");
      return false;
    }

    return true;
  }

  async function startApp() {
    await loadSettings();
    await syncProfileIfAuthenticated();
    await checkStudentAccess();
    renderRecentActivity();
    updateProfileUI();
    applyLanguage();
    console.log("NEBULA X Student Portal initialized.");
  }

  function setupKeyboardSupport() {
    document.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        const viewer = $("studyViewer");
        if (viewer && !viewer.hidden) viewer.hidden = true;
      }

      if (
        state.currentPage !== "calculatorPage" ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;

      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      ) {
        return;
      }

      if (/^[0-9.+\-*/()%]$/.test(event.key)) {
        event.preventDefault();
        appendCalculatorValue(event.key);
      }

      if (event.key === "Enter" || event.key === "=") {
        event.preventDefault();
        calculateExpression();
      }

      if (event.key === "Backspace") {
        event.preventDefault();
        backspaceCalculator();
      }

      if (event.key === "Escape") clearCalculator();
    });
  }

  function setupPageVisibility() {
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) renderRecentActivity();
    });
  }

  async function initializeApp() {
    initializeNavigation();
    setupKeyboardSupport();
    setupPageVisibility();

    state.profile = readProfile();

    if (state.profile?.name) {
      showApp();
      await startApp();
    } else {
      showSetup();
    }
  }

  const originalLoadStudyContent = loadStudyContent;
  loadStudyContent = async function () {
    if (!(await requireStudentAccess())) return;
    return originalLoadStudyContent();
  };

  const originalLoadPracticeQuestions = loadPracticeQuestions;
  loadPracticeQuestions = async function () {
    if (!(await requireStudentAccess())) return;
    return originalLoadPracticeQuestions();
  };

  const originalLoadPracticeTests = loadPracticeTests;
  loadPracticeTests = async function () {
    if (!(await requireStudentAccess())) return;
    return originalLoadPracticeTests();
  };

  const originalLoadFormulas = loadFormulas;
  loadFormulas = async function () {
    if (!(await requireStudentAccess())) return;
    return originalLoadFormulas();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeApp, { once: true });
  } else {
    initializeApp();
  }

})();
