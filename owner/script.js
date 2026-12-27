/* NEBULA X — OWNER PORTAL */
(() => {
  "use strict";

  const SUPABASE_URL = "https://gefqkclgyivdgfffgqfu.supabase.co";
  const SUPABASE_KEY = "sb_publishable_AhjyiIx5jtjUdj29dc9QOQ_NK4y4Aun";

  if (!window.supabase) {
    alert("Supabase library load नहीं हुई।");
    return;
  }

  const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  const $ = (id) => document.getElementById(id);

  const loginForm = $("loginForm") || document.querySelector("form[data-owner-login]");
  const loginScreen = $("loginScreen") || $("ownerLogin") || loginForm?.parentElement;
  const workspace = $("managementWorkspace");
  const dashboard = $("dashboard") || $("ownerDashboard") || workspace?.closest("main");
  const loginButton = $("loginButton") || loginForm?.querySelector('button[type="submit"]');
  const loginMessage = $("loginMessage") || $("loginStatus");
  const logoutButton = $("logoutButton") || $("logoutBtn");
  const ownerEmail = $("ownerEmail") || $("ownerStatus");
  const workspaceTitle = $("workspaceTitle");
  const workspaceContent = $("workspaceContent");

  let managementMessage = $("managementMessage");

  if (!managementMessage && workspaceContent) {
    managementMessage = document.createElement("p");
    managementMessage.id = "managementMessage";
    managementMessage.setAttribute("role", "status");
    managementMessage.hidden = true;
    workspaceContent.parentNode.insertBefore(
      managementMessage,
      workspaceContent
    );
  }

  let activeUser = null;
  let currentModule = "";
  let cachedSettings = null;

  const esc = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[c]);

  function message(text, kind = "info") {
    if (managementMessage) {
      managementMessage.textContent = text;
      managementMessage.dataset.kind = kind;
      managementMessage.hidden = !text;
    }
  }

  function loginMsg(text) {
    if (loginMessage) loginMessage.textContent = text;
  }

  function busy(button, yes, label = "Please wait…") {
    if (!button) return;

    if (yes) {
      button.dataset.oldText = button.textContent;
      button.disabled = true;
      button.textContent = label;
    } else {
      button.disabled = false;
      if (button.dataset.oldText) {
        button.textContent = button.dataset.oldText;
      }
    }
  }

  function showDashboard(user) {
    activeUser = user;
    if (loginScreen) loginScreen.hidden = true;
    if (dashboard) dashboard.hidden = false;
    if (ownerEmail) ownerEmail.textContent = user.email || "Owner";
  }

  function showLogin() {
    activeUser = null;
    if (dashboard) dashboard.hidden = true;
    if (loginScreen) loginScreen.hidden = false;
  }

  async function verifyOwner(user) {
    if (!user?.id) return false;

    const { data, error } = await db
      .from("owner_accounts")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      console.error("Owner verification:", error);
      throw error;
    }

    return !!data;
  }

  async function openSession(user) {
    const allowed = await verifyOwner(user);

    if (!allowed) {
      await db.auth.signOut();
      showLogin();
      loginMsg("इस account को Owner access नहीं मिला है।");
      return false;
    }

    showDashboard(user);
    return true;
  }

  if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      const email = (
        $("loginEmail") ||
        $("email") ||
        loginForm.querySelector('input[type="email"]')
      )?.value?.trim();

      const password = (
        $("loginPassword") ||
        $("password") ||
        loginForm.querySelector('input[type="password"]')
      )?.value;

      if (!email || !password) {
        return loginMsg("Email और password भरें।");
      }

      busy(loginButton, true, "Signing in…");
      loginMsg("");

      try {
        const { data, error } = await db.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;
        await openSession(data.user);
      } catch (error) {
        console.error(error);
        loginMsg(error.message || "Login नहीं हो पाया।");
      } finally {
        busy(loginButton, false);
      }
    });
  }

  if (logoutButton) {
    logoutButton.addEventListener("click", async () => {
      await db.auth.signOut();
      showLogin();
      closeWorkspace();
    });
  }

  db.auth.onAuthStateChange((_event, session) => {
    if (session?.user && !activeUser) {
      setTimeout(() => {
        openSession(session.user).catch((err) => {
          loginMsg(err.message);
        });
      }, 0);
    } else if (!session?.user) {
      showLogin();
    }
  });

  async function restoreSession() {
    try {
      const { data, error } = await db.auth.getSession();
      if (error) throw error;

      if (data.session?.user) {
        await openSession(data.session.user);
      } else {
        showLogin();
      }
    } catch (error) {
      console.error(error);
      showLogin();
      loginMsg("Session जाँच नहीं हो सकी: " + error.message);
    }
  }

  function closeWorkspace() {
    if (workspace) workspace.hidden = true;
    currentModule = "";
    message("");
  }

  function openWorkspace(title) {
    if (workspaceTitle) workspaceTitle.textContent = title;
    if (workspace) workspace.hidden = false;

    workspace?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

    message("");
  }

  $("closeWorkspace")?.addEventListener("click", closeWorkspace);

  const field = (label, name, type = "text", value = "", extra = "") => `
    <label class="nebula-field">${esc(label)}
      <input name="${esc(name)}" type="${esc(type)}"
        value="${esc(value)}" ${extra}>
    </label>`;

  const selectField = (label, name, options, value = "") => `
    <label class="nebula-field">${esc(label)}
      <select name="${esc(name)}">
        ${options.map(o => `
          <option value="${esc(o)}"
            ${String(o) === String(value) ? "selected" : ""}>
            ${esc(o)}
          </option>
        `).join("")}
      </select>
    </label>`;

  const area = (label, name, value = "", rows = 5) => `
    <label class="nebula-field">${esc(label)}
      <textarea name="${esc(name)}" rows="${rows}">${esc(value)}</textarea>
    </label>`;

  const formData = (form) =>
    Object.fromEntries(new FormData(form).entries());

  function makeUUID() {
    if (window.crypto?.randomUUID) {
      return window.crypto.randomUUID();
    }

    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;

    const h = [...bytes]
      .map(b => b.toString(16).padStart(2, "0"))
      .join("");

    return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;
  }

  async function openContentManager() {
    openWorkspace("Study Content Manager");

    workspaceContent.innerHTML = "<p>Loading content…</p>";

    const { data, error } = await db
      .from("study_content")
      .select("*")
      .order("updated_at", { ascending: false });

    if (error) throw error;

    const rows = data || [];

    workspaceContent.innerHTML = `
      <section class="manager-form">
        <h3 id="contentFormHeading">नई Study Material जोड़ें</h3>

        <form id="contentForm">
          <input type="hidden" name="id">

          ${selectField("Board","board",
            ["MP Board","CBSE","ICSE","Other"],"MP Board")}

          ${selectField("Language","language",
            ["Hindi","English","Hinglish"],"Hindi")}

          ${selectField("Class","class_number",
            Array.from({length:12},(_,i)=>String(i+1)),"12")}

          ${field("Subject","subject")}
          ${field("Chapter","chapter")}
          ${field("Title","title")}

          ${selectField("Content type","type",
            ["notes","summary","important-questions","other"],"notes")}

          ${area("Content / Notes","body","",9)}

          <label>
            <input type="checkbox" name="is_published">
            Publish for students
          </label>

          <div class="manager-actions">
            <button type="submit">Save Material</button>
            <button type="button" id="cancelContentEdit">Clear</button>
          </div>
        </form>
      </section>

      <h3>Saved Materials (${rows.length})</h3>

      <div class="manager-list">
        ${rows.map(renderContentRow).join("") ||
          "<p>अभी कोई सामग्री नहीं है।</p>"}
      </div>
    `;

    $("contentForm")?.addEventListener("submit", saveContent);

    $("cancelContentEdit")?.addEventListener(
      "click",
      resetContentForm
    );

    workspaceContent.querySelectorAll("[data-edit-content]")
      .forEach(btn => {
        btn.addEventListener("click", () => {
          const item = rows.find(
            x => x.id === btn.dataset.editContent
          );

          if (item) fillContentForm(item);
        });
      });

    workspaceContent.querySelectorAll("[data-delete-content]")
      .forEach(btn => {
        btn.addEventListener("click", () => {
          deleteContent(btn.dataset.deleteContent);
        });
      });
  }

  function renderContentRow(item) {
    const c = item.content || {};

    return `
      <article class="manager-row">
        <div>
          <strong>${esc(c.title || "Untitled")}</strong>

          <small>
            ${esc(item.board)} · Class ${esc(item.class_number)}
            · ${esc(item.subject)} · ${esc(item.chapter)}
          </small>

          <small>
            Status: ${item.is_published ? "Published" : "Draft"}
            · ${esc(c.type || "notes")}
          </small>
        </div>

        <div class="manager-actions">
          <button type="button"
            data-edit-content="${esc(item.id)}">Edit</button>

          <button type="button"
            data-delete-content="${esc(item.id)}">Delete</button>
        </div>
      </article>
    `;
  }

  function fillContentForm(item) {
    const f = $("contentForm");
    const c = item.content || {};

    if (!f) return;

    f.elements.id.value = item.id;
    f.elements.board.value = item.board || "MP Board";
    f.elements.language.value = item.language || "Hindi";
    f.elements.class_number.value =
      String(item.class_number || 12);
    f.elements.subject.value = item.subject || "";
    f.elements.chapter.value = item.chapter || "";
    f.elements.title.value = c.title || "";
    f.elements.type.value = c.type || "notes";
    f.elements.body.value = c.body || "";
    f.elements.is_published.checked =
      !!item.is_published;

    $("contentFormHeading").textContent =
      "Study Material Edit करें";

    f.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  function resetContentForm() {
    $("contentForm")?.reset();

    if ($("contentForm")) {
      $("contentForm").elements.id.value = "";
    }

    if ($("contentFormHeading")) {
      $("contentFormHeading").textContent =
        "नई Study Material जोड़ें";
    }
  }

  async function saveContent(event) {
    event.preventDefault();

    const f = event.currentTarget;
    const v = formData(f);

    const payload = {
      board: v.board,
      language: v.language,
      class_number: Number(v.class_number),
      subject: v.subject.trim(),
      chapter: v.chapter.trim(),

      content: {
        title: v.title.trim(),
        type: v.type,
        body: v.body
      },

      is_published: f.elements.is_published.checked,
      updated_at: new Date().toISOString()
    };

    if (
      !payload.subject ||
      !payload.chapter ||
      !payload.content.title ||
      !payload.content.body.trim()
    ) {
      message(
        "Subject, Chapter, Title और Content भरना जरूरी है।",
        "error"
      );
      return;
    }

    try {
      const result = v.id
        ? await db.from("study_content")
            .update(payload)
            .eq("id", v.id)
        : await db.from("study_content").insert({
            id: makeUUID(),
            ...payload
          });

      if (result.error) throw result.error;

      await openContentManager();
      message("Study material save हो गया।", "success");

    } catch (error) {
      console.error(error);
      message("Save error: " + error.message, "error");
    }
  }

  async function deleteContent(id) {
    if (!confirm("इस study material को delete करना है?")) {
      return;
    }

    const { error } = await db
      .from("study_content")
      .delete()
      .eq("id", id);

    if (error) {
      return message(
        "Delete error: " + error.message,
        "error"
      );
    }

    await openContentManager();

    message("Material delete हो गया।", "success");
  }

  async function openQuestionManager() {
    openWorkspace("Questions & Tests");

    const [
      { data: qs, error: qe },
      { data: ts, error: te }
    ] = await Promise.all([
      db.from("practice_questions")
        .select("*")
        .order("created_at", { ascending: false }),

      db.from("practice_tests")
        .select("*")
        .order("created_at", { ascending: false })
    ]);

    if (qe) throw qe;
    if (te) throw te;

    const questions = qs || [];
    const tests = ts || [];

    workspaceContent.innerHTML = `
      <h3>Practice Question जोड़ें</h3>

      <form id="questionForm" class="manager-form">
        ${field("Question","question")}
        ${field("Subject","subject")}

        ${selectField("Class","class_level",
          Array.from({length:12},(_,i)=>String(i+1)),"12")}

        ${area("Options (हर option नई line में)",
          "options",
          "Option A\nOption B\nOption C\nOption D",4)}

        ${field("Correct answer (option का exact text)",
          "correct_answer")}

        ${area("Explanation","explanation","",3)}

        <button type="submit">Add Question</button>
      </form>

      <h3>Question Bank (${questions.length})</h3>

      <div class="manager-list">
        ${questions.map(q => `
          <article class="manager-row">
            <div>
              <strong>${esc(q.question)}</strong>
              <small>
                ${esc(q.subject)} · Class ${esc(q.class_level)}
              </small>
            </div>

            <button data-delete-question="${q.id}"
              type="button">Delete</button>
          </article>
        `).join("") || "<p>No questions yet.</p>"}
      </div>

      <hr>

      <h3>Practice Test बनाएं</h3>

      <form id="testForm" class="manager-form">
        ${field("Test title","title")}
        ${field("Subject","subject")}

        ${selectField("Class","class_level",
          Array.from({length:12},(_,i)=>String(i+1)),"12")}

        ${area("Questions JSON","questions",
          '[\n  {\n    "question": "2 + 2 = ?",\n    "options": ["3", "4", "5", "6"],\n    "correct_answer": "4",\n    "explanation": "2 + 2 = 4"\n  }\n]',9)}

        <small>
          हर question में question, options array,
          correct_answer और optional explanation रखें।
        </small>

        ${area("Description","description","",2)}

        <button type="submit">Create Test</button>
      </form>

      <h3>Tests (${tests.length})</h3>

      <div class="manager-list">
        ${tests.map(t => `
          <article class="manager-row">
            <div>
              <strong>${esc(t.title)}</strong>
              <small>
                ${esc(t.subject)} · Class ${esc(t.class_level)}
              </small>
            </div>

            <button data-delete-test="${t.id}"
              type="button">Delete</button>
          </article>
        `).join("") || "<p>No tests yet.</p>"}
      </div>
    `;

    $("questionForm")?.addEventListener("submit", async e => {
      e.preventDefault();

      const v = formData(e.currentTarget);

      const options = v.options
        .split("\n")
        .map(x => x.trim())
        .filter(Boolean);

      if (
        !v.question.trim() ||
        options.length < 2 ||
        !v.correct_answer.trim()
      ) {
        return message(
          "Question, कम से कम 2 options और correct answer जरूरी हैं।",
          "error"
        );
      }

      const { error } = await db
        .from("practice_questions")
        .insert({
          question: v.question.trim(),
          subject: v.subject.trim(),
          class_level: Number(v.class_level),
          options,
          correct_answer: v.correct_answer.trim(),
          explanation: v.explanation.trim()
        });

      if (error) {
        return message(error.message, "error");
      }

      await openQuestionManager();
      message("Question add हो गया।", "success");
    });

    $("testForm")?.addEventListener("submit", async e => {
      e.preventDefault();

      const v = formData(e.currentTarget);
      let questions;

      try {
        questions = JSON.parse(v.questions);

        if (!Array.isArray(questions) || !questions.length) {
          throw new Error("Questions JSON array खाली है।");
        }

        for (const q of questions) {
          if (
            !q.question ||
            !Array.isArray(q.options) ||
            !q.correct_answer
          ) {
            throw new Error(
              "हर question में question, options array और correct_answer जरूरी हैं।"
            );
          }
        }

      } catch (err) {
        return message("JSON error: " + err.message, "error");
      }

      const { error } = await db
        .from("practice_tests")
        .insert({
          title: v.title.trim(),
          description: v.description.trim(),
          subject: v.subject.trim(),
          class_level: Number(v.class_level),
          questions
        });

      if (error) {
        return message(error.message, "error");
      }

      await openQuestionManager();
      message("Test create हो गया।", "success");
    });

    workspaceContent
      .querySelectorAll("[data-delete-question]")
      .forEach(b => {
        b.addEventListener("click", async () => {
          if (!confirm("Delete question?")) return;

          const { error } = await db
            .from("practice_questions")
            .delete()
            .eq("id", b.dataset.deleteQuestion);

          if (error) {
            return message(error.message, "error");
          }

          await openQuestionManager();
        });
      });

    workspaceContent
      .querySelectorAll("[data-delete-test]")
      .forEach(b => {
        b.addEventListener("click", async () => {
          if (!confirm("Delete test?")) return;

          const { error } = await db
            .from("practice_tests")
            .delete()
            .eq("id", b.dataset.deleteTest);

          if (error) {
            return message(error.message, "error");
          }

          await openQuestionManager();
        });
      });
  }

  async function openFormulaManager() {
    openWorkspace("Formula Library");

    const { data, error } = await db
      .from("formula_library")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    const rows = data || [];

    workspaceContent.innerHTML = `
      <h3>Formula जोड़ें</h3>

      <form id="formulaForm" class="manager-form">
        ${field("Title","title")}
        ${field("Name (optional)","name")}
        ${field("Subject","subject")}

        ${selectField("Class","class_level",
          Array.from({length:12},(_,i)=>String(i+1)),"12")}

        ${field("Formula","formula")}
        ${area("Description / Explanation","description","",4)}

        <button type="submit">Save Formula</button>
      </form>

      <h3>Saved Formulas (${rows.length})</h3>

      <div class="manager-list">
        ${rows.map(x => `
          <article class="manager-row">
            <div>
              <strong>${esc(x.title || x.name)}</strong>
              <small>
                ${esc(x.subject)} · Class ${esc(x.class_level)}
              </small>
              <p>${esc(x.formula || x.content || "")}</p>
            </div>

            <button type="button"
              data-delete-formula="${x.id}">Delete</button>
          </article>
        `).join("") || "<p>No formulas yet.</p>"}
      </div>
    `;

    $("formulaForm")?.addEventListener("submit", async e => {
      e.preventDefault();

      const v = formData(e.currentTarget);

      if (
        !v.title.trim() ||
        !v.subject.trim() ||
        !v.formula.trim()
      ) {
        return message(
          "Title, Subject और Formula जरूरी हैं।",
          "error"
        );
      }

      const { error } = await db
        .from("formula_library")
        .insert({
          title: v.title.trim(),
          name: v.name.trim() || null,
          subject: v.subject.trim(),
          class_level: Number(v.class_level),
          formula: v.formula.trim(),
          description: v.description.trim(),
          content: v.description.trim()
        });

      if (error) {
        return message(error.message, "error");
      }

      await openFormulaManager();
      message("Formula save हो गया।", "success");
    });

    workspaceContent
      .querySelectorAll("[data-delete-formula]")
      .forEach(b => {
        b.addEventListener("click", async () => {
          if (!confirm("Delete formula?")) return;

          const { error } = await db
            .from("formula_library")
            .delete()
            .eq("id", b.dataset.deleteFormula);

          if (error) {
            return message(error.message, "error");
          }

          await openFormulaManager();
        });
      });
  }

  async function getSettings() {
    const { data, error } = await db
      .from("app_settings")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;

    return data || {
      id: 1,
      app_name: "NEBULA X",
      theme: {},
      layout: {},
      features: {
        study_library: true,
        practice_zone: true,
        formula_library: true,
        calculator: true
      }
    };
  }

  async function saveSettings(payload) {
    payload.updated_at = new Date().toISOString();

    const { data, error } = await db
      .from("app_settings")
      .upsert(payload, { onConflict: "id" })
      .select()
      .single();

    if (error) throw error;

    cachedSettings = data;
  }

  async function openBrandingManager() {
    openWorkspace("Branding & App Settings");

    const s = await getSettings();
    cachedSettings = s;

    workspaceContent.innerHTML = `
      <form id="brandingForm" class="manager-form">
        ${field("App name","app_name","text",s.app_name || "NEBULA X")}

        ${area(
          "Theme JSON",
          "theme",
          JSON.stringify(s.theme || {}, null, 2),
          5
        )}

        ${area(
          "Layout JSON",
          "layout",
          JSON.stringify(s.layout || {}, null, 2),
          5
        )}

        <button type="submit">Save Branding</button>
      </form>

      <p>
        Theme और Layout JSON fields हैं।
        इन्हें valid JSON ही रखें।
      </p>
    `;

    $("brandingForm")?.addEventListener("submit", async e => {
      e.preventDefault();

      const v = formData(e.currentTarget);
      let theme;
      let layout;

      try {
        theme = JSON.parse(v.theme || "{}");
        layout = JSON.parse(v.layout || "{}");
      } catch (err) {
        return message("JSON error: " + err.message, "error");
      }

      try {
        await saveSettings({
          id: s.id || 1,
          app_name: v.app_name.trim() || "NEBULA X",
          theme,
          layout,
          features: s.features || {}
        });

        message("Branding settings save हो गईं।", "success");

      } catch (err) {
        message(err.message, "error");
      }
    });
  }

  async function openFeaturesManager() {
    openWorkspace("Feature Controls");

    const s = await getSettings();
    cachedSettings = s;

    const defaults = {
      study_library: true,
      practice_zone: true,
      formula_library: true,
      calculator: true
    };

    const f = {
      ...defaults,
      ...(s.features || {})
    };

    const labels = {
      study_library: "Study Library",
      practice_zone: "Practice Zone",
      formula_library: "Formula Library",
      calculator: "Calculator"
    };

    workspaceContent.innerHTML = `
      <form id="featuresForm" class="manager-form">
        <p>
          बंद feature Student Panel में छिप जाएगा।
        </p>

        ${Object.entries(labels).map(([k,label]) => `
          <label>
            <input type="checkbox" name="${k}"
              ${f[k] ? "checked" : ""}>
            ${label}
          </label>
          <br>
        `).join("")}

        <button type="submit">
          Save Feature Settings
        </button>
      </form>
    `;

    $("featuresForm")?.addEventListener("submit", async e => {
      e.preventDefault();

      const next = {};

      Object.keys(labels).forEach(k => {
        next[k] = e.currentTarget.elements[k].checked;
      });

      try {
        await saveSettings({
          id: s.id || 1,
          app_name: s.app_name || "NEBULA X",
          theme: s.theme || {},
          layout: s.layout || {},
          features: next
        });

        message("Features update हो गए।", "success");

      } catch (err) {
        message(err.message, "error");
      }
    });
  }

  async function openUsersManager() {
    openWorkspace("Users & Access");

    const [
      { data: profiles, error: pe },
      { data: access, error: ae }
    ] = await Promise.all([
      db.from("user_profiles")
        .select("user_id,display_name,created_at")
        .order("created_at", { ascending: false }),

      db.from("user_access")
        .select("user_id,plan,status,expires_at,updated_at")
        .order("updated_at", { ascending: false })
    ]);

    if (pe) throw pe;
    if (ae) throw ae;

    const acc = new Map(
      (access || []).map(a => [a.user_id, a])
    );

    workspaceContent.innerHTML = `
      <p>
        यहाँ NEBULA X में profile/access row वाले users दिखेंगे।
      </p>

      <div class="manager-list">
        ${(profiles || []).map(p => {
          const a = acc.get(p.user_id) || {};

          return `
            <article class="manager-row user-row">
              <div>
                <strong>
                  ${esc(p.display_name || "Student")}
                </strong>

                <small>${esc(p.user_id)}</small>

                <small>
                  Plan: ${esc(a.plan || "none")}
                  · Status: ${esc(a.status || "not set")}
                  · Expires: ${esc(a.expires_at || "—")}
                </small>
              </div>

              <form data-access-form="${esc(p.user_id)}"
                class="access-form">

                <select name="plan">
                  <option value="free">free</option>
                  <option value="monthly">monthly</option>
                  <option value="yearly">yearly</option>
                  <option value="lifetime">lifetime</option>
                </select>

                <select name="status">
                  <option value="active">active</option>
                  <option value="inactive">inactive</option>
                  <option value="expired">expired</option>
                </select>

                <input name="expires_at"
                  type="datetime-local">

                <button type="submit">
                  Update Access
                </button>
              </form>
            </article>
          `;
        }).join("") ||
          "<p>अभी कोई student profile नहीं है।</p>"}
      </div>
    `;

    workspaceContent
      .querySelectorAll("[data-access-form]")
      .forEach(form => {
        const userId = form.dataset.accessForm;
        const old = acc.get(userId) || {};

        form.elements.plan.value = old.plan || "free";
        form.elements.status.value = old.status || "active";

        if (old.expires_at) {
          form.elements.expires_at.value =
            new Date(old.expires_at).toISOString().slice(0, 16);
        }

        form.addEventListener("submit", async e => {
          e.preventDefault();

          const v = formData(form);

          const payload = {
            user_id: userId,
            plan: v.plan,
            status: v.status,
            expires_at: v.expires_at
              ? new Date(v.expires_at).toISOString()
              : null,
            updated_at: new Date().toISOString()
          };

          const { error } = await db
            .from("user_access")
            .upsert(payload, { onConflict: "user_id" });

          if (error) {
            return message(error.message, "error");
          }

          message("User access update हो गया।", "success");
          await openUsersManager();
        });
      });
  }

  async function openPlansManager() {
    openWorkspace("Plans & Subscription Settings");

    const s = await getSettings();

    const plans = s.features?.plans || {
      free: { label: "Free", price: 0 },
      monthly: { label: "Monthly", price: 0 },
      yearly: { label: "Yearly", price: 0 },
      lifetime: { label: "Lifetime", price: 0 }
    };

    workspaceContent.innerHTML = `
      <p>
        यह manual access management है।
        Payment gateway अभी जुड़ा नहीं है।
      </p>

      <form id="plansForm" class="manager-form">
        ${area(
          "Plans JSON",
          "plans",
          JSON.stringify(plans, null, 2),
          10
        )}

        <button type="submit">
          Save Plan Details
        </button>
      </form>
    `;

    $("plansForm")?.addEventListener("submit", async e => {
      e.preventDefault();

      let p;

      try {
        p = JSON.parse(formData(e.currentTarget).plans);
      } catch (err) {
        return message("JSON error: " + err.message, "error");
      }

      try {
        await saveSettings({
          id: s.id || 1,
          app_name: s.app_name || "NEBULA X",
          theme: s.theme || {},
          layout: s.layout || {},
          features: {
            ...(s.features || {}),
            plans: p
          }
        });

        message("Plan details save हो गए।", "success");

      } catch (err) {
        message(err.message, "error");
      }
    });
  }

  async function openModule(module) {
    currentModule = module;

    try {
      const actions = {
        content: openContentManager,
        questions: openQuestionManager,
        formulas: openFormulaManager,
        branding: openBrandingManager,
        features: openFeaturesManager,
        users: openUsersManager,
        plans: openPlansManager
      };

      if (actions[module]) {
        await actions[module]();
      } else {
        openWorkspace("NEBULA X");
        workspaceContent.innerHTML =
          "<p>यह module उपलब्ध नहीं है।</p>";
      }

    } catch (error) {
      console.error(error);
      message("Module error: " + error.message, "error");
    }
  }

  document.querySelectorAll("[data-module]")
    .forEach(card => {
      card.addEventListener("click", () => {
        openModule(card.dataset.module);
      });
    });

  // Restore saved Owner session
  restoreSession();

})();
