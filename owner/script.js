
"use strict";

// NEBULA X OWNER PORTAL
// Use Supabase Project URL and Publishable/anon key only.
// Never put service_role or secret keys in this file.

const SUPABASE_URL = "https://gefqkclgyivdgfffgqfu.supabase.co/rest/v1/";
const SUPABASE_KEY = "sb_publishable_AhjyiIx5jtjUdj29dc9QOQ_NK4y4Aun";

const client = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

const loginScreen = document.getElementById("loginScreen");
const dashboard = document.getElementById("dashboard");
const loginForm = document.getElementById("loginForm");
const loginButton = document.getElementById("loginButton");
const loginMessage = document.getElementById("loginMessage");
const logoutButton = document.getElementById("logoutButton");
const ownerEmail = document.getElementById("ownerEmail");
const managementMessage = document.getElementById("managementMessage");

function showLogin(message = "") {
  loginScreen.hidden = false;
  dashboard.hidden = true;
  loginMessage.textContent = message;
}

function showDashboard(email) {
  loginScreen.hidden = true;
  dashboard.hidden = false;
  ownerEmail.textContent = email || "Verified owner";
}

async function verifyOwner() {
  const { data: sessionData, error: sessionError } =
    await client.auth.getSession();

  if (sessionError || !sessionData.session) {
    showLogin();
    return;
  }

  const { data, error } = await client
    .from("owner_accounts")
    .select("user_id")
    .eq("user_id", sessionData.session.user.id)
    .maybeSingle();

  if (error || !data) {
    await client.auth.signOut();
    showLogin("Owner permission not found.");
    return;
  }

  showDashboard(sessionData.session.user.email);
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  loginButton.disabled = true;
  loginButton.textContent = "Checking...";
  loginMessage.textContent = "";

  const email = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  try {
    const { data, error } = await client.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      showLogin(error.message);
      return;
    }

    const { data: owner, error: ownerError } = await client
      .from("owner_accounts")
      .select("user_id")
      .eq("user_id", data.user.id)
      .maybeSingle();

    if (ownerError || !owner) {
      await client.auth.signOut();
      showLogin("This account does not have Owner access.");
      return;
    }

    showDashboard(data.user.email);

  } catch (error) {
    showLogin("Connection failed. Check your internet.");
  } finally {
    loginButton.disabled = false;
    loginButton.textContent = "Secure Login";
  }
});

logoutButton.addEventListener("click", async () => {
  await client.auth.signOut();
  showLogin("You have signed out.");
});

document.querySelectorAll(".management-card").forEach((button) => {
  button.addEventListener("click", () => {
    const section = button.dataset.section;

    managementMessage.textContent =
      section.toUpperCase() +
      " management will be connected in the next development step.";
  });
});

client.auth.onAuthStateChange((event) => {
  if (event === "SIGNED_OUT") {
    showLogin();
  }
});

// Initial session check
verifyOwner();
