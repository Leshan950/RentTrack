import {
  supabase,
  isConfigured,
  showAlert,
  setButtonLoading,
} from "./supabase.js";

export function normalizeKenyanPhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("254") && digits.length === 12) return `+${digits}`;
  if (digits.startsWith("0") && digits.length === 10) return `+254${digits.slice(1)}`;
  if ((digits.startsWith("7") || digits.startsWith("1")) && digits.length === 9) {
    return `+254${digits}`;
  }
  return `+${digits}`;
}

export async function getCurrentProfile() {
  if (!isConfigured || !supabase) return null;
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session?.user) return null;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, role, full_name, phone, email, created_at")
    .eq("id", session.user.id)
    .single();

  if (profileError || !profile) return null;

  if (profile.role === "tenant") {
    await supabase.rpc("link_my_tenant_account");
  }

  return profile;
}

export async function requireRole(expectedRole) {
  if (!isConfigured || !supabase) {
    window.location.replace("login.html");
    return null;
  }

  const profile = await getCurrentProfile();
  if (!profile) {
    window.location.replace("login.html");
    return null;
  }

  if (expectedRole && profile.role !== expectedRole) {
    const target =
      profile.role === "landlord"
        ? "landlord-dashboard.html"
        : "tenant-dashboard.html";
    window.location.replace(target);
    return null;
  }

  return profile;
}

export function bindLogoutButtons() {
  document.querySelectorAll("[data-logout]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (supabase) {
        await supabase.auth.signOut();
      }
      window.location.href = "login.html";
    });
  });
}

function redirectByRole(role) {
  if (role === "landlord") {
    window.location.href = "landlord-dashboard.html";
  } else {
    window.location.href = "tenant-dashboard.html";
  }
}

export function initLoginPage() {
  const form = document.getElementById("login-form");
  const alertEl = document.getElementById("auth-alert");
  const submitBtn = document.getElementById("login-submit");

  if (!form) return;

  if (!isConfigured) {
    showAlert(
      alertEl,
      "Supabase is not configured yet. Add your Project URL and anon key in supabase.js.",
      "warning"
    );
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    showAlert(alertEl, "");

    if (!isConfigured || !supabase) {
      showAlert(
        alertEl,
        "Please add your Supabase Project URL and anon key in supabase.js first.",
        "error"
      );
      return;
    }

    const email = form.email.value.trim().toLowerCase();
    const password = form.password.value;

    if (!email || !password) {
      showAlert(alertEl, "Enter both your email address and password.", "error");
      return;
    }

    setButtonLoading(submitBtn, true, "Sign in");

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        showAlert(alertEl, error.message || "Invalid email or password.", "error");
        return;
      }

      const profile = await getCurrentProfile();
      if (!profile) {
        showAlert(
          alertEl,
          "Signed in, but your account profile could not be loaded. Confirm schema.sql was run in Supabase.",
          "error"
        );
        return;
      }

      redirectByRole(profile.role);
    } catch (err) {
      showAlert(alertEl, err.message || "Could not sign in. Try again.", "error");
    } finally {
      setButtonLoading(submitBtn, false, "Sign in");
    }
  });
}

export function initRegisterPage() {
  const form = document.getElementById("register-form");
  const alertEl = document.getElementById("auth-alert");
  const submitBtn = document.getElementById("register-submit");

  if (!form) return;

  if (!isConfigured) {
    showAlert(
      alertEl,
      "Supabase is not configured yet. Add your Project URL and anon key in supabase.js.",
      "warning"
    );
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    showAlert(alertEl, "");

    if (!isConfigured || !supabase) {
      showAlert(
        alertEl,
        "Please add your Supabase Project URL and anon key in supabase.js first.",
        "error"
      );
      return;
    }

    const role = form.role.value === "landlord" ? "landlord" : "tenant";
    const fullName = form.full_name.value.trim();
    const phone = normalizeKenyanPhone(form.phone.value);
    const email = form.email.value.trim().toLowerCase();
    const password = form.password.value;
    const confirmPassword = form.confirm_password.value;

    if (fullName.length < 2) {
      showAlert(alertEl, "Enter your full name.", "error");
      return;
    }

    if (phone.length < 10) {
      showAlert(alertEl, "Enter a valid Kenyan phone number (e.g. 0712345678).", "error");
      return;
    }

    if (!email) {
      showAlert(alertEl, "Enter a valid email address.", "error");
      return;
    }

    if (password.length < 6) {
      showAlert(alertEl, "Password must be at least 6 characters.", "error");
      return;
    }

    if (password !== confirmPassword) {
      showAlert(alertEl, "Passwords do not match.", "error");
      return;
    }

    setButtonLoading(submitBtn, true, "Create account");

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            role,
            full_name: fullName,
            phone,
          },
        },
      });

      if (error) {
        showAlert(alertEl, error.message || "Could not create account.", "error");
        return;
      }

      if (data.session) {
        if (role === "tenant") {
          await supabase.rpc("link_my_tenant_account");
        }
        redirectByRole(role);
        return;
      }

      showAlert(
        alertEl,
        "Account created! Check your email to confirm your account, then sign in.",
        "success"
      );
      form.reset();
    } catch (err) {
      showAlert(alertEl, err.message || "Registration failed. Try again.", "error");
    } finally {
      setButtonLoading(submitBtn, false, "Create account");
    }
  });
}
