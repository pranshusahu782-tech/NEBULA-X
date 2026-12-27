/* ==========================================
   NEBULA X — STUDENT PORTAL
   FINAL SCRIPT — PART 1/3
========================================== */

(() => {
  "use strict";

  const SUPABASE_URL = "https://gefqkclgyivdgfffgqfu.supabase.co";
  const SUPABASE_KEY = "sb_publishable_AhjyiIx5jtjUdj29dc9QOQ_NK4y4Aun";

  if (!window.supabase?.createClient) {
    alert("Supabase load नहीं हुआ। Internet जाँचें।");
    return;
  }

  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  const $ = id => document.getElementById(id);

  const state = {
    user: null,
    profile: null,
    access: null,
    authMode: "login",
    currentPage: "homePage",
    calcExpression: "",
    calculatorError: false,
    calcMode: "normal"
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
    const el = $("toast");
    if (!el) {
      console.log(message);
      return;
    }
    el.textContent = message;
    el.classList.add("show");
    setTimeout(() => el.classList.remove("show"), 3000);
  }

  function showAuth() {
    if ($("authScreen")) $("authScreen").hidden = false;
    if ($("appShell")) $("appShell").hidden = true;
  }

  function showApp() {
    if ($("authScreen")) $("authScreen").hidden = true;
    if ($("appShell")) $("appShell").hidden = false;
  }

  function setAuthMode(mode) {
    state.authMode = mode;
    const signup = mode === "signup";

    if ($("signupNameGroup")) $("signupNameGroup").hidden = !signup;
    if ($("signupPreferences")) $("signupPreferences").hidden = !signup;

    $("loginTab")?.classList.toggle("active", !signup);
    $("signupTab")?.classList.toggle("active", signup);

    if ($("authSubmit")) {
      $("authSubmit").textContent = signup ? "Create Account" : "Login";
    }

    if ($("authPassword")) {
      $("authPassword").autocomplete = signup ? "new-password" : "current-password";
    }

    if ($("authMessage")) $("authMessage").textContent = "";
  }

  $("loginTab")?.addEventListener("click", () => setAuthMode("login"));
  $("signupTab")?.addEventListener("click", () => setAuthMode("signup"));

  async function handleAuth(event) {
    event.preventDefault();

    const email = $("authEmail")?.value.trim();
    const password = $("authPassword")?.value;
    const signup = state.authMode === "signup";

    if (!email || !password) {
      toast("Email और Password भरें।");
      return;
    }

    if (signup && password.length < 6) {
      toast("Password कम से कम 6 अक्षर का होना चाहिए।");
      return;
    }

    const submit = $("authSubmit");
    if (submit) {
      submit.disabled = true;
      submit.textContent = "Please wait...";
    }

    try {
      if (signup) {
        const name = $("signupName")?.value.trim();
        const board = $("authBoard")?.value || "MP Board";
        const language = $("authLanguage")?.value || "hi";

        if (!name) throw new Error("अपना नाम लिखें।");

        const { data, error } = await db.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: name,
              board,
              language
            }
          }
        });

        if (error) throw error;

        if (data.session) {
          toast("Account बन गया!");
          await initializeStudent(data.user);
        } else {
          if ($("authMessage")) {
            $("authMessage").textContent =
              "Account बन गया। Email Verification पूरा करके Login करें।";
          }
        }
      } else {
        const { data, error } = await db.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;

        await initializeStudent(data.user);
      }
    } catch (error) {
      console.error(error);
      toast(error?.message || "Login में समस्या हुई।");
    } finally {
      if (submit) {
        submit.disabled = false;
        submit.textContent = signup ? "Create Account" : "Login";
      }
    }
  }

  $("authForm")?.addEventListener("submit", handleAuth);

  async function loadAccess() {
    if (!state.user) return null;

    const { data, error } = await db
      .from("user_access")
      .select("plan,status,expires_at")
      .eq("user_id", state.user.id)
      .maybeSingle();

    if (error) throw error;

    const record = data || {
      plan: "free",
      status: "active",
      expires_at: null
    };

    const expiry = record.expires_at
      ? Date.parse(record.expires_at)
      : null;

    const valid = record.status === "active" &&
      (expiry === null || (Number.isFinite(expiry) && expiry > Date.now()));

    state.access = {
      plan: record.plan || "free",
      status: record.status,
      allowed: valid,
      premium: valid && record.plan === "premium"
    };

    updatePlanUI();
    return state.access;
  }

  function updatePlanUI() {
    const label = state.access?.premium ? "Premium Plan" : "Free Plan";
    if ($("studentPlan")) $("studentPlan").textContent = label;
    if ($("profilePlan")) $("profilePlan").textContent = label;
  }

  function getProfile() {
    const metadata = state.user?.user_metadata || {};

    return {
      name: metadata.full_name || state.user?.email?.split("@")[0] || "Student",
      board: metadata.board || "MP Board",
      language: metadata.language || "hi"
    };
  }

  async function initializeStudent(user) {
    state.user = user;
    state.profile = getProfile();

    try {
      const { error } = await db.from("user_profiles").upsert({
        user_id: user.id,
        display_name: state.profile.name
      }, { onConflict: "user_id" });

      if (error) throw error;

      await loadAccess();
    } catch (error) {
      console.error(error);
      toast("Account जानकारी लोड करने में समस्या: " + error.message);
    }

    showApp();
    updateProfileUI();
    openPage("homePage");
    toast("Welcome to NEBULA X");
  }

  function updateProfileUI() {
    const profile = state.profile || getProfile();

    if ($("welcomeText")) $("welcomeText").textContent = "Welcome, " + profile.name;
    if ($("profileName")) $("profileName").value = profile.name;
    if ($("profileEmail")) $("profileEmail").textContent = state.user?.email || "";
    if ($("profileBoard")) $("profileBoard").textContent = profile.board;
    if ($("studentBoard")) $("studentBoard").textContent = profile.board;
    if ($("profileLanguage")) $("profileLanguage").value = profile.language;

    updatePlanUI();
    document.documentElement.lang = profile.language;
  }

  $("profileButton")?.addEventListener("click", () => openPage("settingsPage"));

  $("logoutButton")?.addEventListener("click", async () => {
    const { error } = await db.auth.signOut();

    if (error) {
      toast(error.message);
      return;
    }

    state.user = null;
    state.profile = null;
    state.access = null;
    showAuth();
    setAuthMode("login");
    toast("Logged out successfully");
  });

  $("saveProfileButton")?.addEventListener("click", async () => {
    if (!state.user) return;

    const name = $("profileName")?.value.trim();
    const language = $("profileLanguage")?.value || "hi";

    if (!name) {
      toast("अपना नाम लिखें।");
      return;
    }

    const { data, error } = await db.auth.updateUser({
      data: { full_name: name, language }
    });

    if (error) {
      toast(error.message);
      return;
    }

    state.user = data.user;
    state.profile = getProfile();

    const { error: profileError } = await db.from("user_profiles").upsert({
      user_id: state.user.id,
      display_name: name
    }, { onConflict: "user_id" });

    if (profileError) {
      console.error("Profile:", profileError);
      updateProfileUI();
      toast("Account update हुआ, लेकिन profile record save नहीं हुआ।");
      return;
    }

    updateProfileUI();
    toast("Profile updated");
  });

  // ==========================================
  // NAVIGATION
  // ==========================================

  function openPage(pageId) {
    const targetPage = $(pageId);
    if (!targetPage?.classList.contains("app-page")) {
      console.error("Unknown application page:", pageId);
      return;
    }

    document.querySelectorAll(".app-page").forEach(page => {
      const isActive = page.id === pageId;
      page.hidden = !isActive;
      page.classList.toggle("active", isActive);
    });

    state.currentPage = pageId;

    document.querySelectorAll("[data-page]").forEach(button => {
      button.classList.toggle("active", button.dataset.page === pageId);
    });

    if (pageId === "studyPage") loadStudyContent();
    if (pageId === "formulaPage") loadFormulas();
    if (pageId === "homePage") loadRecentActivity();
  }

  document.querySelectorAll("[data-page]").forEach(button => {
    button.addEventListener("click", () => openPage(button.dataset.page));
  });

  // ==========================================
  // STUDY MATERIAL
  // ==========================================

  async function loadStudyContent() {
    const results = $("studyResults");
    if (!results || !state.user) return;

    results.innerHTML = "<p>Study Material लोड हो रहा है...</p>";

    try {
      const classNumber = Number($("studyClass")?.value || 12);
      const subject = $("studySubject")?.value || "";

      let query = db.from("study_content")
        .select("id,board,class_number,subject,chapter,language,content,is_premium")
        .eq("is_published", true)
        .eq("class_number", classNumber)
        .eq("board", state.profile.board)
        .eq("language", state.profile.language)
        .order("chapter", { ascending: true });

      if (subject) query = query.eq("subject", subject);

      const { data, error } = await query;
      if (error) throw error;

      if (!data?.length) {
        results.innerHTML = "<p>इस Class के लिए Content उपलब्ध नहीं है।</p>";
        return;
      }

      results.innerHTML = data.map(item => `
        <article class="content-card">
          <h3>${esc(item.chapter)}</h3>
          <p>${esc(item.subject)}</p>
          ${item.is_premium ? "<span>Premium</span>" : ""}
          <button type="button" data-study-id="${esc(item.id)}">
            Open Chapter
          </button>
        </article>
      `).join("");

      results.querySelectorAll("[data-study-id]").forEach(button => {
        button.addEventListener("click", () => {
          const item = data.find(row =>
            String(row.id) === button.dataset.studyId
          );

          if (!item) return;

          const viewer = $("studyViewer");
          const content = $("studyViewerContent");

          if (content) {
            content.textContent = typeof item.content === "string"
              ? item.content
              : JSON.stringify(item.content, null, 2);
          }

          if (viewer) viewer.hidden = false;
          saveRecentActivity(item.chapter);
        });
      });

    } catch (error) {
      console.error("Study:", error);
      results.innerHTML =
        `<p>Study Material लोड नहीं हुआ: ${esc(error.message)}</p>`;
    }
  }

  $("studyClass")?.addEventListener("change", loadStudyContent);
  $("studySubject")?.addEventListener("change", loadStudyContent);

  $("closeStudyViewer")?.addEventListener("click", () => {
    if ($("studyViewer")) $("studyViewer").hidden = true;
  });

  // ==========================================
  // FORMULA LIBRARY
  // ==========================================

  function displayLibraryValue(value) {
    if (typeof value === "string" || typeof value === "number") {
      return String(value);
    }

    if (value === null || value === undefined) return "";

    try {
      return JSON.stringify(value);
    } catch {
      return "";
    }
  }

  async function loadFormulas() {
    const results = $("formulaResults");
    if (!results || !state.user) return;

    results.innerHTML = "<p>Formulas लोड हो रहे हैं...</p>";

    try {
      const subject = $("formulaSubject")?.value || "";

      let query = db.from("formula_library")
        .select("id,class_level,subject,name,title,description,formula,content,is_premium")
        .order("id", { ascending: true });

      if (subject) query = query.eq("subject", subject);

      const { data, error } = await query;
      if (error) throw error;

      if (!data?.length) {
        results.innerHTML = "<p>Formula उपलब्ध नहीं हैं।</p>";
        return;
      }

      results.innerHTML = data.map(item => `
        <article class="content-card">
          <h3>${esc(item.title || item.name || "Formula")}</h3>
          <p>${esc(item.subject || "")}</p>
          <p>${esc(displayLibraryValue(item.description))}</p>

          ${item.formula
            ? `<div class="formula-display">${esc(displayLibraryValue(item.formula))}</div>`
            : ""}

          ${item.content
            ? `<p>${esc(displayLibraryValue(item.content))}</p>`
            : ""}

          ${item.is_premium ? "<span>Premium</span>" : ""}
        </article>
      `).join("");

    } catch (error) {
      console.error("Formula:", error);
      results.innerHTML =
        `<p>Formula लोड नहीं हुए: ${esc(error.message)}</p>`;
    }
  }

  $("formulaSubject")?.addEventListener("change", loadFormulas);

  // ==========================================
  // RECENT ACTIVITY
  // ==========================================

  function saveRecentActivity(name) {
    try {
      const recent = JSON.parse(
        localStorage.getItem("nebula_recent") || "[]"
      );

      recent.unshift({
        name,
        date: new Date().toLocaleDateString()
      });

      localStorage.setItem(
        "nebula_recent",
        JSON.stringify(recent.slice(0, 8))
      );

      loadRecentActivity();
    } catch (error) {
      console.warn("Recent activity:", error);
    }
  }

  function loadRecentActivity() {
    const container = $("recentActivity");
    if (!container) return;

    try {
      const recent = JSON.parse(
        localStorage.getItem("nebula_recent") || "[]"
      );

      container.innerHTML = recent.length
        ? recent.map(item => `
            <p>${esc(item.name)} — ${esc(item.date)}</p>
          `).join("")
        : "<p>No recent activity</p>";

    } catch {
      container.textContent = "No recent activity";
    }
  }

  // ==========================================
  // CALCULATOR
  // ==========================================

  function updateCalculatorDisplay() {
    const display = $("calculatorDisplay");
    if (display) {
      display.value = state.calcExpression || "0";
    }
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

  function tokenize(expression) {
    expression = String(expression)
      .replace(/π/g, "pi")
      .replace(/×/g, "*")
      .replace(/÷/g, "/");

    const tokens = [];
    let i = 0;

    while (i < expression.length) {
      const rest = expression.slice(i);

      if (/^\s+/.test(rest)) {
        i++;
        continue;
      }

      const number = rest.match(/^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/i);

      if (number) {
        tokens.push({
          type: "number",
          value: Number(number[0])
        });

        i += number[0].length;
        continue;
      }

      const name = rest.match(/^[a-zA-Z]+/);

      if (name) {
        tokens.push({
          type: "name",
          value: name[0].toLowerCase()
        });

        i += name[0].length;
        continue;
      }

      const char = expression[i];

      if ("+-*/%^()".includes(char)) {
        tokens.push({
          type: "operator",
          value: char
        });

        i++;
        continue;
      }

      throw new Error("Invalid character");
    }

    return tokens;
  }

  function evaluate(expression) {
    const tokens = tokenize(expression);
    let position = 0;

    function peek() {
      return tokens[position] || null;
    }

    function consume(value) {
      if (peek()?.value !== value) {
        throw new Error("Invalid expression");
      }

      position++;
    }

    function parseExpression() {
      let value = parseTerm();

      while (
        peek()?.value === "+" ||
        peek()?.value === "-"
      ) {
        const operator = tokens[position++].value;
        const right = parseTerm();

        value = operator === "+"
          ? value + right
          : value - right;
      }

      return value;
    }

    function parseTerm() {
      let value = parseUnary();

      while (
        peek()?.value === "*" ||
        peek()?.value === "/"
      ) {
        const operator = tokens[position++].value;
        const right = parseUnary();

        if (operator === "/" && right === 0) {
          throw new Error("Division by zero");
        }

        value = operator === "*"
          ? value * right
          : value / right;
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
        return Math.pow(base, parseUnary());
      }

      if (peek()?.value === "%") {
        position++;
        return base / 100;
      }

      return base;
    }

    function parsePrimary() {
      const token = peek();

      if (!token) {
        throw new Error("Incomplete expression");
      }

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

        if (![
          "sin", "cos", "tan",
          "sqrt", "log", "ln"
        ].includes(functionName)) {
          throw new Error("Unknown function");
        }

        consume("(");

        const input = parseExpression();

        consume(")");

        if (functionName === "sin") {
          return Math.sin(input * Math.PI / 180);
        }

        if (functionName === "cos") {
          return Math.cos(input * Math.PI / 180);
        }

        if (functionName === "tan") {
          const radians = input * Math.PI / 180;

          if (Math.abs(Math.cos(radians)) < 1e-12) {
            throw new Error("Undefined tangent");
          }

          return Math.tan(radians);
        }

        if (functionName === "sqrt") {
          if (input < 0) {
            throw new Error("Invalid square root");
          }

          return Math.sqrt(input);
        }

        if (functionName === "log") {
          if (input <= 0) {
            throw new Error("Invalid logarithm");
          }

          return Math.log10(input);
        }

        if (functionName === "ln") {
          if (input <= 0) {
            throw new Error("Invalid logarithm");
          }

          return Math.log(input);
        }
      }

      throw new Error("Invalid expression");
    }

    if (!tokens.length) {
      throw new Error("Empty expression");
    }

    const result = parseExpression();

    if (
      position !== tokens.length ||
      !Number.isFinite(result)
    ) {
      throw new Error("Invalid expression");
    }

    return result;
  }

  function calculateExpression() {
    try {
      const result = evaluate(state.calcExpression);

      state.calcExpression = String(
        Number(result.toPrecision(12))
      );

      state.calculatorError = false;

    } catch (error) {
      state.calcExpression = "Error: " + error.message;
      state.calculatorError = true;
    }

    updateCalculatorDisplay();
  }

  function switchCalculatorMode(mode) {
    state.calcMode = mode;

    if ($("scientificKeys")) {
      $("scientificKeys").hidden = mode !== "scientific";
    }

    $("normalCalcTab")?.classList.toggle(
      "active",
      mode === "normal"
    );

    $("scientificCalcTab")?.classList.toggle(
      "active",
      mode === "scientific"
    );
  }

  $("normalCalcTab")?.addEventListener(
    "click",
    () => switchCalculatorMode("normal")
  );

  $("scientificCalcTab")?.addEventListener(
    "click",
    () => switchCalculatorMode("scientific")
  );

  document.querySelectorAll("[data-calc]").forEach(button => {
    button.addEventListener("click", () => {
      const value = button.dataset.calc;

      if (value === "clear") return clearCalculator();
      if (value === "backspace") return backspaceCalculator();
      if (value === "equals") return calculateExpression();

      appendCalculatorValue(value);
    });
  });

  document.addEventListener("keydown", event => {
    if (state.currentPage !== "calculatorPage") return;

    if (
      event.target?.matches(
        "input,textarea,[contenteditable=true]"
      )
    ) {
      return;
    }

    if (/^[0-9.+\-*/%^()]$/.test(event.key)) {
      event.preventDefault();
      appendCalculatorValue(event.key);

    } else if (
      event.key === "Enter" ||
      event.key === "="
    ) {
      event.preventDefault();
      calculateExpression();

    } else if (event.key === "Backspace") {
      event.preventDefault();
      backspaceCalculator();

    } else if (event.key === "Escape") {
      clearCalculator();
    }
  });

  switchCalculatorMode("normal");
  updateCalculatorDisplay();

  // ==========================================
  // APPLICATION INITIALIZATION
  // ==========================================

  async function initializeApp() {
    try {
      const { data, error } = await db.auth.getSession();

      if (error) throw error;

      if (data.session?.user) {
        await initializeStudent(data.session.user);
      } else {
        showAuth();
      }

    } catch (error) {
      console.error("Initialization:", error);
      showAuth();
      toast("Login session जाँच नहीं हो सकी।");
    }
  }

  db.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT") {
      state.user = null;
      state.profile = null;
      state.access = null;
      showAuth();
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener(
      "DOMContentLoaded",
      initializeApp,
      { once: true }
    );
  } else {
    initializeApp();
  }

})();