/* =========================================
   NEBULA X — OWNER CONTROL ENGINE
   Version 2.0
========================================= */

"use strict";

/* ---------- SUPABASE CONFIGURATION ---------- */

const SUPABASE_URL = "https://gefqkclgyivdgfffgqfu.supabase.co";

const SUPABASE_KEY =
  "sb_publishable_AhjyiIx5jtjUdj29dc9QOQ_NK4y4Aun";

const db = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

/* ---------- ELEMENTS ---------- */

const $ = (id) => document.getElementById(id);

const loginScreen = $("loginScreen");
const dashboard = $("dashboard");
const loginForm = $("loginForm");
const loginButton = $("loginButton");
const loginMessage = $("loginMessage");
const logoutButton = $("logoutButton");
const ownerEmail = $("ownerEmail");

const workspace = $("managementWorkspace");
const workspaceTitle = $("workspaceTitle");
const workspaceContent = $("workspaceContent");
const managementMessage = $("managementMessage");

/* ---------- CONFIGURATION ---------- */

const CONTENT_TABLE = "study_content";

let currentUser = null;
let editingContentId = null;

/* ---------- UTILITIES ---------- */

function showMessage(element, message, type = "") {
  if (!element) return;

  element.textContent = message;
  element.className = "notice";

  if (type) element.classList.add(type);
}

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function setLoading(button, loading, text) {
  if (!button) return;

  button.disabled = loading;

  if (loading) {
    button.dataset.originalText = button.textContent;
    button.textContent = text || "Please wait...";
  } else {
    button.textContent =
      button.dataset.originalText || text || "Submit";
  }
}

function showLogin() {
  loginScreen.classList.remove("hidden");
  dashboard.classList.add("hidden");
  workspace.classList.add("hidden");
}

function showDashboard(user) {
  loginScreen.classList.add("hidden");
  dashboard.classList.remove("hidden");

  ownerEmail.textContent = user.email || "Owner";
}

/* ---------- OWNER AUTHORIZATION ---------- */

async function verifyOwner(user) {
  const { data, error } = await db
    .from("owner_accounts")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    throw new Error(
      "Owner authorization check failed: " + error.message
    );
  }

  return Boolean(data);
}

/* ---------- LOGIN ---------- */

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = $("email").value.trim();
  const password = $("password").value;

  if (!email || !password) {
    showMessage(loginMessage, "Email and password required.", "error");
    return;
  }

  setLoading(loginButton, true, "Signing in...");
  showMessage(loginMessage, "Checking your account...");

  try {
    const { data, error } = await db.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    const user = data.user;

    const authorized = await verifyOwner(user);

    if (!authorized) {
      await db.auth.signOut();

      throw new Error(
        "This account is not authorized as an owner."
      );
    }

    currentUser = user;

    loginForm.reset();
    showDashboard(user);

    showMessage(
      managementMessage,
      "Owner login successful.",
      "success"
    );

  } catch (error) {
    showMessage(
      loginMessage,
      error.message || "Login failed.",
      "error"
    );
  } finally {
    setLoading(loginButton, false);
  }
});

/* ---------- LOGOUT ---------- */

logoutButton.addEventListener("click", async () => {
  logoutButton.disabled = true;

  try {
    const { error } = await db.auth.signOut();

    if (error) throw error;

    currentUser = null;
    showLogin();

    showMessage(loginMessage, "You have logged out.");

  } catch (error) {
    showMessage(
      managementMessage,
      error.message,
      "error"
    );
  } finally {
    logoutButton.disabled = false;
  }
});

/* ---------- SESSION RESTORE ---------- */

async function initializeApp() {
  try {
    const { data, error } = await db.auth.getSession();

    if (error) throw error;

    const session = data.session;

    if (!session) {
      showLogin();
      return;
    }

    const user = session.user;
    const authorized = await verifyOwner(user);

    if (!authorized) {
      await db.auth.signOut();
      showLogin();
      return;
    }

    currentUser = user;
    showDashboard(user);

  } catch (error) {
    console.error("Initialization error:", error);

    showLogin();

    showMessage(
      loginMessage,
      "Unable to verify session. Please log in again.",
      "error"
    );
  }
}

/* ---------- WORKSPACE ---------- */

function openWorkspace(title, content) {
  workspaceTitle.textContent = title;
  workspaceContent.innerHTML = content;

  workspace.classList.remove("hidden");

  workspace.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

$("closeWorkspace").addEventListener("click", () => {
  workspace.classList.add("hidden");
  editingContentId = null;
});

/* ---------- MANAGEMENT NAVIGATION ---------- */

document.querySelectorAll(".management-card").forEach((card) => {
  const button = card.querySelector(".module-button");

  button.addEventListener("click", async () => {
    if (!currentUser) {
      showMessage(
        managementMessage,
        "Please log in first.",
        "error"
      );
      return;
    }

    const module = card.dataset.module;

    if (module === "content") {
      await openContentManager();
      return;
    }

    if (module === "branding") {
      openWorkspace(
        "Branding & Settings",
        `<p class="muted">
          Branding settings module will be connected
          through the app_settings database.
        </p>`
      );
      return;
    }

    if (module === "questions") {
      openWorkspace(
        "Questions & Tests",
        `<p class="muted">
          Question and test management requires its
          dedicated database tables and publishing interface.
        </p>`
      );
      return;
    }

    if (module === "features") {
      openWorkspace(
        "App Features",
        `<p class="muted">
          Feature controls will be connected through
          the platform settings system.
        </p>`
      );
      return;
    }

    if (module === "users") {
      openWorkspace(
        "User Management",
        `<p class="muted">
          Student account management requires the
          configured user_profiles and access policies.
        </p>`
      );
      return;
    }

    if (module === "plans") {
      openWorkspace(
        "Plans & Access",
        `<p class="muted">
          Subscription and access management requires
          its configured database and payment system.
        </p>`
      );
    }
  });
});

/* =========================================
   STUDY CONTENT MANAGEMENT
========================================= */

async function openContentManager() {
  editingContentId = null;

  openWorkspace(
    "Study Content Management",
    `
      <div class="content-manager">
        <h3>Add Study Material</h3>

        <form id="contentForm">
          <label>Board</label>
          <select id="contentBoard" required>
            <option value="MP Board">MP Board</option>
            <option value="CBSE">CBSE</option>
          </select>

          <label>Class</label>
          <select id="contentClass" required>
            ${Array.from({length: 12}, (_, i) =>
              `<option value="${i + 1}">Class ${i + 1}</option>`
            ).join("")}
          </select>

          <label>Subject</label>
          <input
            id="contentSubject"
            placeholder="Example: Mathematics"
            required
          >

          <label>Chapter</label>
          <input
            id="contentChapter"
            placeholder="Chapter name"
            required
          >

          <label>Title</label>
          <input
            id="contentTitle"
            placeholder="Study material title"
            required
          >

          <label>Content Type</label>
          <select id="contentType">
            <option value="notes">Notes</option>
            <option value="lesson">Lesson</option>
            <option value="formula">Formula</option>
            <option value="question">Question</option>
          </select>

          <label>Study Material</label>
          <textarea
            id="contentBody"
            placeholder="Write your study material here..."
            required
          ></textarea>

          <button type="submit" id="saveContentButton">
            Publish Content
          </button>

          <button
            type="button"
            id="cancelEditButton"
            class="module-button hidden"
          >
            Cancel Editing
          </button>
        </form>

        <p id="contentMessage" class="notice"></p>

        <hr>

        <h3>Published Materials</h3>
        <div id="contentList">
          Loading content...
        </div>
      </div>
    `
  );

  $("contentForm").addEventListener(
    "submit",
    saveContent
  );

  $("cancelEditButton").addEventListener(
    "click",
    resetContentForm
  );

  await loadContent();
}

/* ---------- LOAD CONTENT ---------- */

async function loadContent() {
  const list = $("contentList");

  if (!list) return;

  list.textContent = "Loading content...";

  try {
    const { data, error } = await db
      .from(CONTENT_TABLE)
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    if (!data || data.length === 0) {
      list.innerHTML =
        `<p class="muted">No study materials published yet.</p>`;
      return;
    }

    list.innerHTML = data.map((item) => `
      <article class="management-card content-item">
        <h3>${escapeHTML(item.title)}</h3>

        <p>
          ${escapeHTML(item.board)} ·
          Class ${escapeHTML(item.class_level)} ·
          ${escapeHTML(item.subject)}
        </p>

        <p>${escapeHTML(item.chapter)}</p>

        <p class="muted">
          ${escapeHTML(item.content_type)}
        </p>

        <div class="content-actions">
          <button
            type="button"
            class="module-button"
            data-edit="${escapeHTML(item.id)}"
          >
            Edit
          </button>

          <button
            type="button"
            class="module-button"
            data-delete="${escapeHTML(item.id)}"
          >
            Delete
          </button>
        </div>
      </article>
    `).join("");

    list.querySelectorAll("[data-edit]").forEach((button) => {
      button.addEventListener("click", () => {
        const item = data.find(
          (entry) => String(entry.id) === button.dataset.edit
        );

        if (item) fillContentForm(item);
      });
    });

    list.querySelectorAll("[data-delete]").forEach((button) => {
      button.addEventListener("click", () => {
        deleteContent(button.dataset.delete);
      });
    });

  } catch (error) {
    console.error("Content loading error:", error);

    list.textContent =
      "Unable to load content: " + error.message;
  }
}

/* ---------- SAVE CONTENT ---------- */

async function saveContent(event) {
  event.preventDefault();

  const button = $("saveContentButton");
  const message = $("contentMessage");

  if (!currentUser) {
    showMessage(message, "Owner session required.", "error");
    return;
  }

  const record = {
    board: $("contentBoard").value,
    class_level: Number($("contentClass").value),
    subject: $("contentSubject").value.trim(),
    chapter: $("contentChapter").value.trim(),
    title: $("contentTitle").value.trim(),
    content_type: $("contentType").value,
    content: $("contentBody").value.trim()
  };

  if (
    !record.subject ||
    !record.chapter ||
    !record.title ||
    !record.content
  ) {
    showMessage(message, "Please complete all fields.", "error");
    return;
  }

  setLoading(button, true, "Publishing...");

  try {
    let result;

    if (editingContentId !== null) {
      result = await db
        .from(CONTENT_TABLE)
        .update(record)
        .eq("id", editingContentId);
    } else {
      result = await db
        .from(CONTENT_TABLE)
        .insert(record);
    }

    if (result.error) throw result.error;

    showMessage(
      message,
      editingContentId !== null
        ? "Content updated successfully."
        : "Content published successfully.",
      "success"
    );

    resetContentForm(false);
    await loadContent();

  } catch (error) {
    console.error("Save error:", error);

    showMessage(
      message,
      "Unable to save content: " + error.message,
      "error"
    );
  } finally {
    setLoading(button, false);
  }
}

/* ---------- EDIT CONTENT ---------- */

function fillContentForm(item) {
  editingContentId = item.id;

  $("contentBoard").value = item.board || "MP Board";
  $("contentClass").value = String(item.class_level || 1);
  $("contentSubject").value = item.subject || "";
  $("contentChapter").value = item.chapter || "";
  $("contentTitle").value = item.title || "";
  $("contentType").value = item.content_type || "notes";
  $("contentBody").value = item.content || "";

  $("saveContentButton").textContent = "Update Content";

  $("cancelEditButton").classList.remove("hidden");

  $("contentForm").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

/* ---------- RESET FORM ---------- */

function resetContentForm(clearMessage = true) {
  const form = $("contentForm");

  if (!form) return;

  form.reset();

  editingContentId = null;

  $("saveContentButton").textContent = "Publish Content";
  $("cancelEditButton").classList.add("hidden");

  if (clearMessage) {
    showMessage($("contentMessage"), "");
  }
}

/* ---------- DELETE CONTENT ---------- */

async function deleteContent(id) {
  const confirmed = window.confirm(
    "Are you sure you want to delete this study material?"
  );

  if (!confirmed) return;

  try {
    const { error } = await db
      .from(CONTENT_TABLE)
      .delete()
      .eq("id", id);

    if (error) throw error;

    showMessage(
      $("contentMessage"),
      "Content deleted successfully.",
      "success"
    );

    await loadContent();

  } catch (error) {
    console.error("Delete error:", error);

    showMessage(
      $("contentMessage"),
      "Delete failed: " + error.message,
      "error"
    );
  }
}

/* ---------- AUTH STATE LISTENER ---------- */

db.auth.onAuthStateChange(async (event, session) => {
  if (event === "SIGNED_OUT") {
    currentUser = null;
    showLogin();
  }

  if (event === "TOKEN_REFRESHED" && session) {
    currentUser = session.user;
  }
});

/* ---------- START APPLICATION ---------- */

initializeApp();
