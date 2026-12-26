/* ==========================================
   NEBULA X - CUSTOMER / STUDENT APPLICATION
   ========================================== */

(() => {
  "use strict";

  // SUPABASE CONFIGURATION
  const SUPABASE_URL = "https://gefqkclgyivdgfffgqfu.supabase.co";
  const SUPABASE_KEY = "sb_publishable_AhjyiIx5jtjUdj29dc9QOQ_NK4y4Aun";

  const db = window.supabase
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
    : null;

  const $ = (id) => document.getElementById(id);

  const state = {
    profile: null,
    currentPage: "homePage",
    calculatorMode: "normal",
    calculatorExpression: "",
    currentStudy: [],
    currentQuestions: [],
    currentTests: []
  };

  // SAFE HTML OUTPUT
  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[char]);
  }

  function showToast(message) {
    const toast = $("toastMessage");
    if (!toast) return;

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => {
      toast.classList.remove("show");
    }, 2600);
  }

  function showPage(pageId) {
    const page = $(pageId);
    if (!page || !page.classList.contains("app-page")) return;

    document.querySelectorAll(".app-page").forEach((item) => {
      item.classList.toggle("active", item.id === pageId);
    });

    document.querySelectorAll(".nav-item").forEach((item) => {
      item.classList.toggle(
        "active",
        item.dataset.openPage === pageId
      );
    });

    state.currentPage = pageId;
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // FIRST TIME SETUP
  function loadProfile() {
    try {
      const saved = localStorage.getItem("nebula_student_profile");
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  }

  function saveProfileData(profile) {
    try {
      localStorage.setItem(
        "nebula_student_profile",
        JSON.stringify(profile)
      );
      state.profile = profile;
      return true;
    } catch {
      showToast("Profile save नहीं हो पाया।");
      return false;
    }
  }

  function updateProfileUI() {
    const name = state.profile?.name || "Student";

    if ($("welcomeText")) {
      $("welcomeText").textContent = `Welcome, ${name}`;
    }

    if ($("profileName")) {
      $("profileName").value = name;
    }

    if ($("setupName")) {
      $("setupName").value = name;
    }

    if ($("setupLanguage")) {
      $("setupLanguage").value = state.profile?.language || "hi";
    }
  }

  function initializeSetup() {
    state.profile = loadProfile();

    if (state.profile && state.profile.name) {
      $("setupScreen").hidden = true;
      $("mainApp").hidden = false;
      updateProfileUI();
      loadRecentContent();
      return;
    }

    $("setupScreen").hidden = false;
    $("mainApp").hidden = true;
  }

  $("completeSetup")?.addEventListener("click", () => {
    const name = $("setupName")?.value.trim();
    const language = $("setupLanguage")?.value || "hi";

    if (!name) {
      showToast("कृपया अपना नाम लिखें।");
      return;
    }

    if (saveProfileData({ name, language })) {
      $("setupScreen").hidden = true;
      $("mainApp").hidden = false;
      updateProfileUI();
      showToast("Welcome to NEBULA X!");
      loadRecentContent();
    }
  });

  $("saveProfile")?.addEventListener("click", () => {
    const name = $("profileName")?.value.trim();

    if (!name) {
      showToast("नाम खाली नहीं हो सकता।");
      return;
    }

    saveProfileData({
      ...state.profile,
      name
    });

    updateProfileUI();
    showToast("Profile saved.");
  });

  $("resetSetup")?.addEventListener("click", () => {
    const confirmed = confirm(
      "क्या आप अपना स्थानीय ऐप सेटअप रीसेट करना चाहते हैं?"
    );

    if (!confirmed) return;

    localStorage.removeItem("nebula_student_profile");
    state.profile = null;
    initializeSetup();
  });

  // NAVIGATION
  document.querySelectorAll("[data-open-page]").forEach((button) => {
    button.addEventListener("click", () => {
      showPage(button.dataset.openPage);
    });
  });

  $("profileButton")?.addEventListener("click", () => {
    showPage("settingsPage");
  });

  // SUPABASE CONTENT
  async function fetchStudyContent(classLevel, subject) {
    if (!db) {
      showToast("Database connection उपलब्ध नहीं है।");
      return [];
    }

    const { data, error } = await db
      .from("study_content")
      .select("id, board, class_level, subject, chapter, title, content_type, content")
      .eq("class_level", Number(classLevel))
      .eq("subject", subject)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Study content error:", error);
      showToast("Study material लोड नहीं हो पाया।");
      return [];
    }

    return data || [];
  }

  function renderStudyResults(items) {
    const container = $("studyResults");
    if (!container) return;

    state.currentStudy = items;

    if (!items.length) {
      container.innerHTML =
        '<p class="empty-message">इस कक्षा और विषय के लिए अभी सामग्री उपलब्ध नहीं है।</p>';
      return;
    }

    container.innerHTML = items.map((item, index) => `
      <article class="content-item">
        <h3>${escapeHTML(item.title || item.chapter || "Study Material")}</h3>
        <p>${escapeHTML(item.chapter || item.content_type || "Study content")}</p>
        <button type="button" data-study-index="${index}">
          Open Material
        </button>
      </article>
    `).join("");
  }

  $("loadStudyButton")?.addEventListener("click", async () => {
    const classLevel = $("classSelect")?.value;
    const subject = $("subjectSelect")?.value;
    const button = $("loadStudyButton");

    if (!classLevel || !subject) {
      showToast("कक्षा और विषय दोनों चुनें।");
      return;
    }

    button.disabled = true;
    button.textContent = "Loading...";

    const items = await fetchStudyContent(classLevel, subject);
    renderStudyResults(items);

    button.disabled = false;
    button.textContent = "Find Study Material";
  });

  $("studyResults")?.addEventListener("click", (event) => {
    const button = event.target.closest("[data-study-index]");
    if (!button) return;

    const item = state.currentStudy[Number(button.dataset.studyIndex)];
    if (!item) return;

    $("studyViewerTitle").textContent =
      item.title || item.chapter || "Study Material";

    $("studyViewerContent").textContent = item.content || "";
    $("studyViewer").hidden = false;
  });

  $("closeStudyViewer")?.addEventListener("click", () => {
    $("studyViewer").hidden = true;
  });

  // RECENT CONTENT
  async function loadRecentContent() {
    const container = $("recentContent");
    if (!container || !db) return;

    const { data, error } = await db
      .from("study_content")
      .select("id, title, chapter, subject, class_level")
      .order("created_at", { ascending: false })
      .limit(5);

    if (error) {
      console.error("Recent content error:", error);
      return;
    }

    if (!data?.length) {
      container.innerHTML =
        '<p class="empty-message">अभी कोई सामग्री उपलब्ध नहीं है।</p>';
      return;
    }

    container.innerHTML = data.map((item) => `
      <article class="content-item">
        <h3>${escapeHTML(item.title || item.chapter || "Study Material")}</h3>
        <p>Class ${escapeHTML(item.class_level)} · ${escapeHTML(item.subject)}</p>
      </article>
    `).join("");
  }

  // QUESTION AND TEST MODULES
  async function loadPractice(type) {
    const container = $("practiceResults");
    if (!container) return;

    if (!db) {
      showToast("Database connection उपलब्ध नहीं है।");
      return;
    }

    container.innerHTML =
      '<p class="empty-message">Loading...</p>';

    const tableName = type === "questions" ? "practice_questions" : "practice_tests";

    const { data, error } = await db
      .from(tableName)
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      console.error("Practice loading error:", error);
      container.innerHTML =
        '<p class="empty-message">अभ्यास सामग्री अभी उपलब्ध नहीं है। Database setup जाँचें।</p>';
      return;
    }

    if (!data?.length) {
      container.innerHTML =
        '<p class="empty-message">अभी कोई अभ्यास सामग्री उपलब्ध नहीं है।</p>';
      return;
    }

    if (type === "questions") {
      state.currentQuestions = data;
      container.innerHTML = data.map((item, index) => `
        <article class="content-item">
          <h3>${escapeHTML(item.question || item.title || "Question")}</h3>
          <p>${escapeHTML(item.subject || "")}</p>
          <button type="button" data-question-index="${index}">
            View Question
          </button>
        </article>
      `).join("");
    } else {
      state.currentTests = data;
      container.innerHTML = data.map((item, index) => `
        <article class="content-item">
          <h3>${escapeHTML(item.title || "Practice Test")}</h3>
          <p>${escapeHTML(item.description || "Test your knowledge")}</p>
          <button type="button" data-test-index="${index}">
            View Test
          </button>
        </article>
      `).join("");
    }
  }

  document.querySelectorAll("[data-practice-type]").forEach((button) => {
    button.addEventListener("click", () => {
      loadPractice(button.dataset.practiceType);
    });
  });

  $("practiceResults")?.addEventListener("click", (event) => {
    const questionButton = event.target.closest("[data-question-index]");
    const testButton = event.target.closest("[data-test-index]");

    if (questionButton) {
      const item = state.currentQuestions[
        Number(questionButton.dataset.questionIndex)
      ];

      if (item) {
        showToast(item.question || item.title || "Question selected");
      }
    }

    if (testButton) {
      const item = state.currentTests[
        Number(testButton.dataset.testIndex)
      ];

      if (item) {
        showToast(item.title || "Test selected");
      }
    }
  });

  // FORMULA LIBRARY
  async function loadFormulas(subject) {
    const container = $("formulaResults");
    if (!container) return;

    if (!db) {
      showToast("Database connection उपलब्ध नहीं है।");
      return;
    }

    const { data, error } = await db
      .from("formula_library")
      .select("*")
      .eq("subject", subject)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Formula error:", error);
      container.innerHTML =
        '<p class="empty-message">Formula database अभी तैयार नहीं है।</p>';
      return;
    }

    if (!data?.length) {
      container.innerHTML =
        '<p class="empty-message">इस विषय के सूत्र अभी उपलब्ध नहीं हैं।</p>';
      return;
    }

    container.innerHTML = data.map((item) => `
      <article class="content-item">
        <h3>${escapeHTML(item.title || item.name || "Formula")}</h3>
        <p>${escapeHTML(item.formula || item.content || "")}</p>
        <p>${escapeHTML(item.description || "")}</p>
      </article>
    `).join("");
  }

  $("formulaSubject")?.addEventListener("change", (event) => {
    loadFormulas(event.target.value);
  });

  // CALCULATOR
  function updateCalculatorDisplay() {
    if ($("calculatorDisplay")) {
      $("calculatorDisplay").value = state.calculatorExpression;
    }
  }

  function setCalculatorMode(mode) {
    state.calculatorMode = mode;

    $("normalCalcTab")?.classList.toggle("active", mode === "normal");
    $("scientificCalcTab")?.classList.toggle("active", mode === "scientific");

    $("scientificKeys").hidden = mode !== "scientific";
  }

  $("normalCalcTab")?.addEventListener("click", () => {
    setCalculatorMode("normal");
  });

  $("scientificCalcTab")?.addEventListener("click", () => {
    setCalculatorMode("scientific");
  });

  function safeCalculate(expression) {
    const allowed = /^[0-9+\-*/().%\s^a-zA-Z]*$/;

    if (!expression || !allowed.test(expression)) {
      throw new Error("Invalid expression");
    }

    let exp = expression
      .replace(/\^/g, "**")
      .replace(/\bpi\b/gi, "Math.PI")
      .replace(/\bsqrt\(/gi, "Math.sqrt(")
      .replace(/\bsin\(/gi, "Math.sin(")
      .replace(/\bcos\(/gi, "Math.cos(")
      .replace(/\btan\(/gi, "Math.tan(")
      .replace(/\blog\(/gi, "Math.log10(")
      .replace(/\bln\(/gi, "Math.log(");

    // Only allow the mathematical functions used above.
    if (!/^[0-9+\-*/().%\s*MathPIlogincosqrtat]+$/.test(exp)) {
      throw new Error("Invalid expression");
    }

    const result = Function('"use strict"; return (' + exp + ')')();

    if (!Number.isFinite(result)) {
      throw new Error("Math error");
    }

    return Number(result.toPrecision(12));
  }

  function handleCalculatorInput(value) {
    if (value === "clear") {
      state.calculatorExpression = "";
    } else if (value === "backspace") {
      state.calculatorExpression =
        state.calculatorExpression.slice(0, -1);
    } else if (value === "equals") {
      try {
        state.calculatorExpression = String(
          safeCalculate(state.calculatorExpression)
        );
      } catch {
        showToast("Invalid calculation");
      }
    } else {
      if (state.calculatorExpression.length >= 100) {
        showToast("Expression बहुत लंबा है।");
        return;
      }

      state.calculatorExpression += value;
    }

    updateCalculatorDisplay();
  }

  document.querySelectorAll("[data-calc]").forEach((button) => {
    button.addEventListener("click", () => {
      handleCalculatorInput(button.dataset.calc);
    });
  });

  // START APP
  function startApp() {
    initializeSetup();
    setCalculatorMode("normal");

    if (db) {
      console.log("NEBULA X: Supabase client initialized.");
    } else {
      console.warn("NEBULA X: Supabase SDK unavailable.");
    }
  }

  startApp();
})();
