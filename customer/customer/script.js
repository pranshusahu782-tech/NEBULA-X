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

  function supabaseErrorMessage(error) {
    const message = String(error?.message || error || "अज्ञात त्रुटि");

    if (/failed to fetch|fetch failed|network|offline|load failed/i.test(message)) {
      return "Internet connection उपलब्ध नहीं है। कृपया connection जाँचकर दोबारा कोशिश करें।";
    }

    return `Database error: ${message}`;
  }

  function showLoadError(element, label, error) {
    if (!element) return;
    element.innerHTML = `<p>${esc(label)} ${esc(supabaseErrorMessage(error))}</p>`;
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
    const syncResult = await syncProfileIfAuthenticated({ notifyOnError: true });
    if (syncResult.synced) {
      toast("Profile Device और Supabase दोनों में save हो गई।");
    } else if (syncResult.localOnly) {
      toast("Profile केवल इस Device पर save हुई; Supabase sync के लिए login जरूरी है।");
    }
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

  async function syncProfileIfAuthenticated({ notifyOnError = false } = {}) {
    try {
      const { data, error: authError } = await db.auth.getUser();
      if (authError) throw authError;

      if (!data?.user || !state.profile) {
        return { synced: false, localOnly: true };
      }

      const { error } = await db
        .from("user_profiles")
        .upsert({
          user_id: data.user.id,
          display_name: state.profile.name
        }, { onConflict: "user_id" });

      if (error) throw error;

      return { synced: true };
    } catch (error) {
      console.warn("Profile sync unavailable:", error);
      if (notifyOnError) {
        toast(`Profile इस Device पर save हुई, लेकिन Supabase sync नहीं हुआ। ${supabaseErrorMessage(error)}`);
      }
      return { synced: false, error };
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

      state.studyRows = Array.isArray(data)
        ? data.filter(item => item && typeof item === "object" && !Array.isArray(item))
        : [];

      if (!state.studyRows.length) {
        results.innerHTML = Array.isArray(data) || !data
          ? "<p>इस Class और Subject के लिए सामग्री उपलब्ध नहीं है।</p>"
          : "<p>Study Material का data सही format में नहीं है।</p>";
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
      console.error("Study content:", error);
      showLoadError(results, "Study Material लोड नहीं हो पाया।", error);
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

    let value = item.content;
    if (typeof value === "string") {
      try {
        value = JSON.parse(value);
      } catch {
        // Plain-text content is valid and displayed as text below.
      }
    }

    title.textContent = item.chapter || value?.title || "Study Material";

    function renderStudyValue(entry) {
      if (typeof entry === "string" || typeof entry === "number") {
        return `<p>${esc(entry)}</p>`;
      }

      if (Array.isArray(entry)) {
        return entry.map(section => {
          if (typeof section === "string" || typeof section === "number") {
            return `<p>${esc(section)}</p>`;
          }
          if (!section || typeof section !== "object") return "";

          const heading = section.heading || section.title;
          const body = section.text ?? section.body ?? section.content;
          return `
            <section class="study-section">
              ${heading ? `<h3>${esc(heading)}</h3>` : ""}
              ${body !== undefined && body !== null ? renderStudyValue(body) : ""}
            </section>
          `;
        }).join("");
      }

      if (entry && typeof entry === "object") {
        if (Object.prototype.hasOwnProperty.call(entry, "body")) {
          return renderStudyValue(entry.body);
        }
        if (Array.isArray(entry.sections)) {
          return renderStudyValue(entry.sections);
        }

        return Object.entries(entry)
          .filter(([heading]) => !["title", "type"].includes(heading))
          .map(([heading, body]) => `
            <section class="study-section">
              <h3>${esc(heading)}</h3>
              ${renderStudyValue(body)}
            </section>
          `).join("");
      }

      return "";
    }

    const rendered = renderStudyValue(value);
    content.innerHTML = rendered || "<p>इस अध्याय की सामग्री उपलब्ध नहीं है।</p>";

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

    if (options && typeof options === "object" && !Array.isArray(options)) {
      options = Object.entries(options).map(([label, option]) => (
        option && typeof option === "object"
          ? { label, ...option }
          : { label, text: option }
      ));
    }

    if (!Array.isArray(options)) return [];

    return options.map((option, index) => {
      if (typeof option === "string") {
        return {
          label: String.fromCharCode(65 + index),
          text: option
        };
      }

      if (!option || typeof option !== "object" || Array.isArray(option)) return null;

      const optionLabel = option.label ?? option.key ?? option.letter;
      const optionText = option.text ?? option.value ?? option.option ?? option.answer ?? "";
      return {
        label: typeof optionLabel === "string" || typeof optionLabel === "number"
          ? String(optionLabel)
          : String.fromCharCode(65 + index),
        text: optionText
      };
    }).filter(option => option && (typeof option.text === "string" || typeof option.text === "number")
      && String(option.text).trim());
  }

  function normalizeQuestion(question) {
    if (!question || typeof question !== "object" || Array.isArray(question)) return null;

    const questionText = question.question ?? question.title;
    return {
      ...question,
      question: typeof questionText === "string" || typeof questionText === "number"
        ? String(questionText).trim()
        : "",
      options: normalizeOptions(question.options),
      correct_answer: question.correct_answer ?? question.correctAnswer ?? question.answer ?? "",
      explanation: typeof question.explanation === "string" || typeof question.explanation === "number"
        ? String(question.explanation)
        : ""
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

      state.activeQuestions = (Array.isArray(data) ? data : [])
        .map(normalizeQuestion)
        .filter(item => item?.question);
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
      showLoadError(results, "Questions लोड नहीं हो पाए।", error);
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

    state.answered = question.options.length === 0;

    const optionsHTML = question.options.length
      ? question.options.map((option, index) => `
          <button type="button" class="practice-option" data-answer-index="${index}">
            <strong>${esc(option.label)}</strong>
            <span>${esc(option.text)}</span>
          </button>
        `).join("")
      : `
          <p>इस Question के Options उपलब्ध नहीं हैं, इसलिए इसे Score में सही उत्तर नहीं गिना जाएगा।</p>
          <p>${esc(question.explanation || "अगले Question पर जाने के लिए नीचे का बटन दबाएँ।")}</p>
        `;

    results.innerHTML = `
      <div class="content-card practice-question-card">
        <p>Question ${state.questionIndex + 1} / ${questions.length}</p>
        <h3>${esc(question.question)}</h3>
        <div class="practice-options">${optionsHTML}</div>
        <div id="answerFeedback" aria-live="polite"></div>
        <button type="button" id="nextPracticeQuestion" ${question.options.length ? "hidden" : ""}>
          ${state.questionIndex === questions.length - 1 ? "Result देखें" : "अगला Question"}
        </button>
      </div>
    `;
  }

  function answerCandidates(answer) {
    if (Array.isArray(answer)) return answer.flatMap(answerCandidates);
    if (answer && typeof answer === "object") {
      return ["answer", "correct_answer", "label", "key", "text", "value", "option", "index"]
        .filter(key => answer[key] !== undefined && answer[key] !== null)
        .flatMap(key => answerCandidates(answer[key]));
    }
    return answer === undefined || answer === null ? [] : [answer];
  }

  function answerMatchesOption(question, selectedIndex, answer) {
    const selected = question.options[selectedIndex];
    if (!selected) return false;

    if (typeof answer === "number") {
      return Number.isInteger(answer) && answer === selectedIndex;
    }

    if (typeof answer !== "string") return false;

    const normalized = answer.trim().toLowerCase();
    if (!normalized) return false;

    const letterAnswer = normalized.replace(/^(?:option|answer)\s*[:.-]?\s*/, "");
    const selectedLabel = String(selected.label).trim().toLowerCase();
    const selectedLetter = String.fromCharCode(97 + selectedIndex);

    if (letterAnswer === selectedLabel || letterAnswer === selectedLetter) return true;

    if (normalized === String(selected.text).trim().toLowerCase()) return true;

    if (/^\d+$/.test(letterAnswer)) {
      const numericAnswer = Number(letterAnswer);
      if (numericAnswer === 0) return selectedIndex === 0;
      if (numericAnswer >= 1 && numericAnswer <= question.options.length) {
        return selectedIndex === numericAnswer - 1;
      }
      return selectedIndex === numericAnswer;
    }

    return false;
  }

  function isCorrectAnswer(question, selectedIndex) {
    return answerCandidates(question.correct_answer)
      .some(answer => answerMatchesOption(question, selectedIndex, answer));
  }

  function correctAnswerDescription(question) {
    const correctOptions = question.options
      .filter((option, index) => isCorrectAnswer(question, index))
      .map(option => `${option.label}: ${option.text}`);

    if (correctOptions.length) return correctOptions.join(", ");

    return answerCandidates(question.correct_answer)
      .map(answer => String(answer))
      .join(", ") || "सही उत्तर उपलब्ध नहीं है।";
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
        ${!correct ? `<p>सही उत्तर: ${esc(correctAnswerDescription(question))}</p>` : ""}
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

      if (!Array.isArray(data)) {
        state.availableTests = [];
        results.innerHTML = data == null
          ? "<p>अभी कोई Test उपलब्ध नहीं है।</p>"
          : "<p>Practice Test का data सही format में नहीं है।</p>";
        return;
      }

      state.availableTests = data.filter(test => test && typeof test === "object" && !Array.isArray(test));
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
      showLoadError(results, "Practice Tests लोड नहीं हो पाए।", error);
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
        const results = $("practiceResults");
        if (results) {
          results.innerHTML = "<p>इस Test का Questions JSON पढ़ा नहीं जा सका। Owner से Test data ठीक करने को कहें।</p>";
        }
        return;
      }
    }

    if (questions && typeof questions === "object" && !Array.isArray(questions)) {
      questions = questions.questions ?? questions.items;
    }

    if (!Array.isArray(questions)) {
      const results = $("practiceResults");
      if (results) {
        results.innerHTML = "<p>इस Test का Question Data सही Format में नहीं है। Owner से Test data ठीक करने को कहें।</p>";
      }
      return;
    }

    state.activeQuestions = questions
      .map(normalizeQuestion)
      .filter(item => item?.question);

    if (!state.activeQuestions.length) {
      const results = $("practiceResults");
      if (results) {
        results.innerHTML = "<p>इस Test में कोई पढ़ने योग्य Question नहीं है।</p>";
      }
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

      if (!Array.isArray(data)) {
        results.innerHTML = "<p>Formula Library का data सही format में नहीं है।</p>";
        return;
      }

      const formulas = data.filter(item => item && typeof item === "object" && !Array.isArray(item)
        && ["formula", "content", "description", "title", "name"].some(key => {
          const value = item[key];
          return (typeof value === "string" && value.trim()) ||
            (typeof value === "number" && Number.isFinite(value)) ||
            (value && typeof value === "object" && Object.keys(value).length > 0);
        }));
      if (!formulas.length) {
        results.innerHTML = data.length
          ? "<p>Formula data खाली या सही format में नहीं है।</p>"
          : "<p>इस Subject के लिए Formula उपलब्ध नहीं हैं।</p>";
        return;
      }

      results.innerHTML = formulas.map(item => `
        <article class="content-card">
          <h3>${esc(item.title || item.name || "Formula")}</h3>
          ${item.class_level ? `<p>Class ${esc(item.class_level)}</p>` : ""}
          <p>${esc(displayLibraryValue(item.description))}</p>
          ${item.formula ? `<div class="formula-display">${esc(displayLibraryValue(item.formula))}</div>` : ""}
          ${item.content ? `<p>${esc(displayLibraryValue(item.content))}</p>` : ""}
        </article>
      `).join("");

    } catch (error) {
      console.error("Formula library:", error);
      showLoadError(results, "Formula Library लोड नहीं हो पाई।", error);
    }
  }

  function displayLibraryValue(value) {
    if (typeof value === "string" || typeof value === "number") return String(value);
    if (value === null || value === undefined) return "";

    try {
      return JSON.stringify(value);
    } catch {
      return "";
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
    expression = String(expression).replace(/π/g, "pi").replace(/×/g, "*").replace(/÷/g, "/");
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
      let value = parseTerm().value;

      while (peek()?.value === "+" || peek()?.value === "-") {
        const operator = tokens[position++].value;
        const right = parseTerm();
        const amount = right.isPercent ? value * right.value : right.value;
        value = operator === "+" ? value + amount : value - amount;
      }

      return value;
    }

    function parseTerm() {
      let value = parseUnary();

      while (peek()?.value === "*" || peek()?.value === "/") {
        const operator = tokens[position++].value;
        const right = parseUnary();

        if (operator === "/" && right.value === 0) {
          throw new Error("Division by zero");
        }

        if (operator === "*") value = { value: value.value * right.value, isPercent: false };
        if (operator === "/") value = { value: value.value / right.value, isPercent: false };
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
        const operand = parseUnary();
        return { value: -operand.value, isPercent: operand.isPercent };
      }

      const value = parsePower();
      if (peek()?.value === "%") {
        position++;
        return { value: value / 100, isPercent: true };
      }

      return { value, isPercent: false };
    }

    function parsePower() {
      const base = parsePrimary();

      if (peek()?.value === "^") {
        position++;
        const exponent = parseUnary().value;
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
        if (token.value === "e") return Math.E;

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

    try {
      const result = evaluateCalculatorExpression(expression);
      state.calcExpression = String(Number(result.toPrecision(12)));
      state.calculatorError = false;
      updateCalculatorDisplay();

    } catch (error) {
      console.warn("Calculator:", error.message);
      const message = String(error?.message || "");
      if (/division by zero/i.test(message)) {
        state.calcExpression = "Error: Division by zero";
      } else if (/square root|logarithm|tangent/i.test(message)) {
        state.calcExpression = `Error: ${message}`;
      } else {
        state.calcExpression = "Error: Invalid expression";
      }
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

  // This is only a UI gate; Supabase RLS must enforce access to protected rows.
  async function checkStudentAccess() {
    try {
      const { data: authData, error: authError } = await db.auth.getUser();
      if (authError) throw authError;

      if (!authData?.user) {
        state.access = { allowed: false, mode: "unauthenticated" };
        toast("Study Access जाँचने के लिए authenticated login जरूरी है।");
        return false;
      }

      const { data, error } = await db
        .from("user_access")
        .select("plan,status,expires_at,updated_at")
        .eq("user_id", authData.user.id)
        .order("updated_at", { ascending: false })
        .limit(1);

      if (error) throw error;

      const record = data?.[0] || null;

      if (!record) {
        state.access = { allowed: false, mode: "no-access-record" };
        toast("आपके Account के लिए Active Study Access नहीं मिला।");
        return false;
      }

      const expiryTime = record.expires_at === null || record.expires_at === undefined
        ? null
        : Date.parse(record.expires_at);
      const validExpiry = expiryTime === null ||
        (Number.isFinite(expiryTime) && expiryTime >= Date.now());
      const active = String(record.status).toLowerCase() === "active";

      state.access = {
        allowed: active && validExpiry,
        plan: record.plan,
        status: record.status,
        expiresAt: record.expires_at
      };

      if (!state.access.allowed) {
        toast("आपका Study Access Active नहीं है या इसकी expiry date अमान्य है।");
      }

      return state.access.allowed;

    } catch (error) {
      console.error("Access check:", error);
      state.access = { allowed: false, mode: "check-failed" };
      toast(`Study Access verify नहीं हो पाया। ${supabaseErrorMessage(error)}`);
      return false;
    }
  }

  async function requireStudentAccess() {
    const allowed = await checkStudentAccess();
    return allowed;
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
        ((target.tagName === "INPUT" && !target.readOnly) ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      const keyboardValue = ({ "×": "*", "÷": "/", "π": "pi" })[event.key] || event.key;
      if (/^[0-9a-z.+\-*/%^()]$/i.test(keyboardValue) || keyboardValue === "pi") {
        event.preventDefault();
        appendCalculatorValue(keyboardValue);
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
