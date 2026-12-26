(function () {
  const SVG_NS = "http:" + "//" + "www.w3.org" + "/2000/svg";
  const SUPABASE_URL = "https:" + "//" + "nxrfgiimdfeigyazjiaa" + ".supabase.co";
  const SUPABASE_KEY = "sb_publishable_14Vrjl3MOj69Im1Wasw3PA_KSneU78o";
  const SDK_URL = "https:" + "//" + "cdn.jsdelivr.net" + "/npm/@supabase/supabase-js@2";

  function makeLogo() {
    const s = document.createElementNS(SVG_NS, "svg");
    s.setAttribute("viewBox", "0 0 64 64");
    s.setAttribute("width", "34");
    s.setAttribute("height", "34");
    s.innerHTML =
      '<rect x="2" y="2" width="60" height="60" rx="16" fill="#0F6B46"/>' +
      '<path d="M16 30.5L32 17l16 13.5" fill="none" stroke="#FFF" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M21 28.5V46a2 2 0 0 0 2 2h18a2 2 0 0 0 2-2V28.5" fill="none" stroke="#FFF" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M26.5 37.5l4 4 7.5-8" fill="none" stroke="#86EFAC" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>';
    return s;
  }

  document.getElementById("auth-logo").appendChild(makeLogo());
  document.getElementById("nav-logo").appendChild(makeLogo());

  const authView = document.getElementById("auth-view");
  const appView = document.getElementById("app-view");
  const tabSignin = document.getElementById("tab-signin");
  const tabRegister = document.getElementById("tab-register");
  const signinForm = document.getElementById("signin-form");
  const registerForm = document.getElementById("register-form");
  const authAlert = document.getElementById("auth-alert");
  const appAlert = document.getElementById("app-alert");
  const mainNav = document.getElementById("main-nav");
  const appContent = document.getElementById("app-content");
  const roleBadge = document.getElementById("role-badge");

  function showMsg(el, text, type) {
    el.textContent = text;
    el.className = "alert alert-" + (type || "error");
    el.hidden = false;
  }

  function hideMsg(el) {
    el.hidden = true;
    el.textContent = "";
  }

  function esc(v) {
    return String(v == null ? "" : v)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function ksh(n) {
    return "KSh " + Number(n || 0).toLocaleString("en-KE", { maximumFractionDigits: 2 });
  }

  function monthStart() {
    const d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-01";
  }

  function waPhone(raw) {
    const d = String(raw || "").replace(/\D/g, "");
    if (d.startsWith("254")) return d;
    if (d.startsWith("0") && d.length === 10) return "254" + d.slice(1);
    if ((d.startsWith("7") || d.startsWith("1")) && d.length === 9) return "254" + d;
    return d;
  }

  function waReminder(phone, name, prop, house, rent, balance, dueDay) {
    const msg =
      "Hello " + name + ",\n\n" +
      "This is a friendly reminder concerning your rent payment for " +
      (prop || "your property") + " (House " + (house || "-") + ").\n" +
      "Monthly rent: " + ksh(rent) + "\n" +
      "Due date: Day " + (dueDay || 5) + " of the month\n" +
      "Your outstanding rent balance is " + ksh(balance) + ".\n\n" +
      "Please make your payment using our normal payment method.\n\n" +
      "Thank you.\n\nRentTrack";
    return "https:" + "//" + "wa.me/" + waPhone(phone) + "?text=" + encodeURIComponent(msg);
  }

  tabSignin.addEventListener("click", function () {
    tabSignin.classList.add("active");
    tabRegister.classList.remove("active");
    signinForm.hidden = false;
    registerForm.hidden = true;
    hideMsg(authAlert);
  });

  tabRegister.addEventListener("click", function () {
    tabRegister.classList.add("active");
    tabSignin.classList.remove("active");
    registerForm.hidden = false;
    signinForm.hidden = true;
    hideMsg(authAlert);
  });

  let sbClient = null;
  function getSupabase() {
    if (sbClient) return Promise.resolve(sbClient);
    return new Promise(function (resolve, reject) {
      function init() {
        if (!window.supabase || typeof window.supabase.createClient !== "function") {
          reject(new Error("Supabase SDK failed to initialize."));
          return;
        }
        sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
          auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
        });
        resolve(sbClient);
      }
      if (window.supabase && typeof window.supabase.createClient === "function") {
        init();
        return;
      }
      const sc = document.createElement("script");
      sc.src = SDK_URL;
      sc.async = true;
      sc.onload = init;
      sc.onerror = function () {
        reject(new Error("Could not load Supabase SDK. Check your connection and retry."));
      };
      document.head.appendChild(sc);
    });
  }

  let profile = null;
  let activeTab = "dashboard";

  async function enterApp(sb, user) {
    const res = await sb.from("profiles").select("*").eq("id", user.id).single();
    if (res.error || !res.data) {
      showMsg(authAlert, "Profile not found. Make sure schema.sql ran in Supabase.", "error");
      return;
    }
    profile = res.data;
    if (profile.role === "tenant") {
      await sb.rpc("link_my_tenant_account");
    }
    authView.hidden = true;
    appView.hidden = false;
    roleBadge.textContent = profile.role === "landlord" ? "Landlord" : "Tenant";
    activeTab = "dashboard";
    renderNav(sb);
    await renderPage(sb);
  }

  function renderNav(sb) {
    const items = profile.role === "landlord"
      ? [
          ["dashboard", "Dashboard"],
          ["properties", "Properties"],
          ["tenants", "Tenants"],
          ["payments", "Payments"],
          ["receipts", "Receipts"],
          ["settings", "Settings"]
        ]
      : [
          ["dashboard", "My House"],
          ["payments", "Payments"],
          ["receipts", "Receipts"]
        ];
    mainNav.innerHTML = items.map(function (it) {
      return '<button type="button" data-tab="' + it[0] + '" class="nav-link' +
        (activeTab === it[0] ? " active" : "") + '" style="border:0;cursor:pointer;">' + it[1] + "</button>";
    }).join("");
    mainNav.querySelectorAll("button").forEach(function (b) {
      b.addEventListener("click", async function () {
        activeTab = b.dataset.tab;
        hideMsg(appAlert);
        renderNav(sb);
        await renderPage(sb);
      });
    });
  }

  async function renderPage(sb) {
    appContent.innerHTML = '<div class="card"><p class="muted">Loading...</p></div>';
    if (profile.role === "tenant") {
      await renderTenant(sb);
    } else {
      await renderLandlord(sb);
    }
  }

  async function renderLandlord(sb) {
    const m = monthStart();
    const [pR, uR, tR, payR, recR, sR] = await Promise.all([
      sb.from("properties").select("*").order("created_at", { ascending: false }),
      sb.from("units").select("*").order("house_number"),
      sb.from("tenants").select("*").order("created_at", { ascending: false }),
      sb.from("rent_payments").select("*").order("payment_date", { ascending: false }),
      sb.from("receipts").select("*").order("issued_at", { ascending: false }),
      sb.from("landlord_settings").select("*").eq("landlord_id", profile.id).maybeSingle()
    ]);
    const props = pR.data || [];
    const units = uR.data || [];
    const tenants = tR.data || [];
    const pays = payR.data || [];
    const recs = recR.data || [];
    const set = sR.data || { default_due_day: 5 };
    const pMap = Object.fromEntries(props.map(function (x) { return [x.id, x]; }));
    const uMap = Object.fromEntries(units.map(function (x) { return [x.id, x]; }));
    const tMap = Object.fromEntries(tenants.map(function (x) { return [x.id, x]; }));
    const active = tenants.filter(function (t) { return t.account_status === "active"; });
    const paidMap = {};
    pays.filter(function (p) { return p.billing_month === m; }).forEach(function (p) {
      paidMap[p.tenant_id] = (paidMap[p.tenant_id] || 0) + Number(p.amount_paid);
    });

    if (activeTab === "dashboard") {
      const occ = units.filter(function (u) { return u.status === "occupied"; }).length;
      const exp = active.reduce(function (s, t) { return s + Number(t.monthly_rent); }, 0);
      const col = active.reduce(function (s, t) { return s + (paidMap[t.id] || 0); }, 0);
      const due = active.map(function (t) {
        return {
          t: t,
          bal: Math.max(Number(t.monthly_rent) - (paidMap[t.id] || 0), 0),
          prop: (pMap[t.property_id] || {}).name || "",
          house: (uMap[t.unit_id] || {}).house_number || ""
        };
      }).filter(function (x) { return x.bal > 0; });

      appContent.innerHTML =
        '<div class="stats-grid">' +
          '<div class="stat-card"><span class="stat-label">Properties</span><span class="stat-value">' + props.length + '</span></div>' +
          '<div class="stat-card"><span class="stat-label">Total Units</span><span class="stat-value">' + units.length + '</span></div>' +
          '<div class="stat-card"><span class="stat-label">Occupied</span><span class="stat-value positive">' + occ + '</span></div>' +
          '<div class="stat-card"><span class="stat-label">Vacant</span><span class="stat-value">' + (units.length - occ) + '</span></div>' +
          '<div class="stat-card"><span class="stat-label">Expected Rent</span><span class="stat-value">' + ksh(exp) + '</span></div>' +
          '<div class="stat-card"><span class="stat-label">Collected</span><span class="stat-value positive">' + ksh(col) + '</span></div>' +
          '<div class="stat-card"><span class="stat-label">Outstanding</span><span class="stat-value due">' + ksh(Math.max(exp - col, 0)) + '</span></div>' +
        '</div>' +
        '<div class="card section-card"><h3>Balances &amp; WhatsApp Reminders</h3>' +
        (due.length
          ? '<div class="item-list">' + due.map(function (x) {
              const href = waReminder(x.t.phone, x.t.full_name, x.prop, x.house, x.t.monthly_rent, x.bal, set.default_due_day);
              return '<div class="item-row"><div class="item-main"><span class="item-title">' + esc(x.t.full_name) +
                '</span><span class="item-meta">' + esc(x.prop) + ' · House ' + esc(x.house) + ' · Bal ' + ksh(x.bal) +
                '</span></div><div class="item-actions"><a class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" href="' +
                href + '">WhatsApp</a></div></div>';
            }).join("") + '</div>'
          : '<div class="empty-state">All active tenants are cleared for this month.</div>') +
        '</div>';
      return;
    }

    if (activeTab === "properties") {
      appContent.innerHTML =
        '<div class="card section-card"><h3>Add Property</h3><form id="prop-form" class="form-grid">' +
          '<div class="field"><label>Property name</label><input name="name" required placeholder="e.g. Greenview Apartments"></div>' +
          '<div class="field"><label>Location</label><input name="location" required placeholder="e.g. Kilimani / Thika"></div>' +
          '<button class="btn btn-primary" type="submit">Save Property</button></form></div>' +
        (props.length
          ? '<div class="card section-card"><h3>Add Rental Unit</h3><form id="unit-form" class="form-grid">' +
              '<div class="field"><label>Property</label><select name="property_id" required>' +
              props.map(function (p) { return '<option value="' + p.id + '">' + esc(p.name) + '</option>'; }).join("") +
              '</select></div>' +
              '<div class="field"><label>House number</label><input name="house_number" required placeholder="e.g. A1"></div>' +
              '<div class="field"><label>Monthly rent (KSh)</label><input name="monthly_rent" type="number" min="0" required placeholder="12000"></div>' +
              '<button class="btn btn-primary" type="submit">Save Unit</button></form></div>'
          : '') +
        '<div class="card section-card"><h3>Units</h3>' +
        (units.length
          ? '<div class="item-list">' + units.map(function (u) {
              const p = pMap[u.property_id] || {};
              return '<div class="item-row"><div class="item-main"><span class="item-title">' + esc(p.name) + ' — House ' + esc(u.house_number) +
                '</span><span class="item-meta">' + esc(p.location) + ' · ' + ksh(u.monthly_rent) + '</span></div>' +
                '<span class="badge ' + (u.status === "occupied" ? "badge-success" : "badge-warning") + '">' + esc(u.status) + '</span></div>';
            }).join("") + '</div>'
          : '<div class="empty-state">No units added yet.</div>') +
        '</div>';

      document.getElementById("prop-form").addEventListener("submit", async function (e) {
        e.preventDefault();
        const fd = new FormData(e.target);
        const r = await sb.from("properties").insert({
          landlord_id: profile.id,
          name: String(fd.get("name") || "").trim(),
          location: String(fd.get("location") || "").trim()
        });
        if (r.error) showMsg(appAlert, r.error.message, "error");
        else { showMsg(appAlert, "Property saved.", "success"); await renderLandlord(sb); }
      });
      const uf = document.getElementById("unit-form");
      if (uf) uf.addEventListener("submit", async function (e) {
        e.preventDefault();
        const fd = new FormData(e.target);
        const r = await sb.from("units").insert({
          landlord_id: profile.id,
          property_id: fd.get("property_id"),
          house_number: String(fd.get("house_number") || "").trim(),
          monthly_rent: Number(fd.get("monthly_rent"))
        });
        if (r.error) showMsg(appAlert, r.error.message, "error");
        else { showMsg(appAlert, "Unit saved.", "success"); await renderLandlord(sb); }
      });
      return;
    }

    if (activeTab === "tenants") {
      const vacant = units.filter(function (u) { return u.status === "vacant"; });
      appContent.innerHTML =
        '<div class="card section-card"><h3>Register Tenant</h3>' +
        (vacant.length
          ? '<form id="tenant-form" class="form-grid">' +
              '<div class="field"><label>Vacant Unit</label><select name="unit_id" required>' +
              vacant.map(function (u) {
                return '<option value="' + u.id + '">' + esc((pMap[u.property_id] || {}).name) + ' — House ' + esc(u.house_number) + ' (' + ksh(u.monthly_rent) + ')</option>';
              }).join("") + '</select></div>' +
              '<div class="field"><label>Full name</label><input name="full_name" required></div>' +
              '<div class="field"><label>Phone number</label><input name="phone" required placeholder="0712345678"></div>' +
              '<div class="field"><label>Email (optional, links tenant account)</label><input name="email" type="email"></div>' +
              '<button class="btn btn-primary" type="submit">Assign Tenant</button></form>'
          : '<div class="empty-state">Add a vacant unit under Properties first.</div>') +
        '</div>' +
        '<div class="card section-card"><h3>Tenants</h3>' +
        (tenants.length
          ? '<div class="item-list">' + tenants.map(function (t) {
              const p = pMap[t.property_id] || {};
              const u = uMap[t.unit_id] || {};
              const bal = Math.max(Number(t.monthly_rent) - (paidMap[t.id] || 0), 0);
              const href = waReminder(t.phone, t.full_name, p.name, u.house_number, t.monthly_rent, bal, set.default_due_day);
              return '<div class="item-row"><div class="item-main"><span class="item-title">' + esc(t.full_name) +
                '</span><span class="item-meta">' + esc(p.name) + ' · House ' + esc(u.house_number) + ' · Bal ' + ksh(bal) +
                '</span></div><div class="item-actions"><a class="btn btn-whatsapp btn-sm" target="_blank" rel="noopener" href="' +
                href + '">WhatsApp</a></div></div>';
            }).join("") + '</div>'
          : '<div class="empty-state">No tenants yet.</div>') +
        '</div>';

      const tf = document.getElementById("tenant-form");
      if (tf) tf.addEventListener("submit", async function (e) {
        e.preventDefault();
        const fd = new FormData(e.target);
        const u = uMap[fd.get("unit_id")];
        const r = await sb.from("tenants").insert({
          landlord_id: profile.id,
          property_id: u.property_id,
          unit_id: u.id,
          full_name: String(fd.get("full_name") || "").trim(),
          phone: String(fd.get("phone") || "").trim(),
          email: String(fd.get("email") || "").trim() || null,
          monthly_rent: Number(u.monthly_rent)
        });
        if (r.error) showMsg(appAlert, r.error.message, "error");
        else { showMsg(appAlert, "Tenant assigned.", "success"); await renderLandlord(sb); }
      });
      return;
    }

    if (activeTab === "payments") {
      appContent.innerHTML =
        '<div class="card section-card"><h3>Record Rent Payment</h3>' +
        (active.length
          ? '<form id="pay-form" class="form-grid">' +
              '<div class="field"><label>Tenant</label><select name="tenant_id" required>' +
              active.map(function (t) { return '<option value="' + t.id + '">' + esc(t.full_name) + ' (' + ksh(t.monthly_rent) + ')</option>'; }).join("") +
              '</select></div>' +
              '<div class="field"><label>Amount paid (KSh)</label><input name="amount_paid" type="number" min="1" step="0.01" required></div>' +
              '<div class="field"><label>Method</label><select name="payment_method"><option>M-Pesa</option><option>Cash</option><option>Bank</option><option>Other</option></select></div>' +
              '<div class="field"><label>Transaction reference (optional)</label><input name="transaction_ref" placeholder="e.g. TJ48K92XYZ"></div>' +
              '<button class="btn btn-primary" type="submit">Record Payment</button></form>'
          : '<div class="empty-state">Assign an active tenant first.</div>') +
        '</div>' +
        '<div class="card section-card"><h3>Payment History</h3>' +
        (pays.length
          ? '<div class="item-list">' + pays.map(function (p) {
              return '<div class="item-row"><div class="item-main"><span class="item-title">' + esc((tMap[p.tenant_id] || {}).full_name) +
                ' · ' + ksh(p.amount_paid) + '</span><span class="item-meta">' + esc(p.payment_method) + ' · ' + esc(p.payment_date) +
                (p.transaction_ref ? ' · Ref ' + esc(p.transaction_ref) : '') + '</span></div></div>';
            }).join("") + '</div>'
          : '<div class="empty-state">No payments recorded yet.</div>') +
        '</div>';

      const pf = document.getElementById("pay-form");
      if (pf) pf.addEventListener("submit", async function (e) {
        e.preventDefault();
        const fd = new FormData(e.target);
        const r = await sb.rpc("record_rent_payment", {
          p_tenant_id: fd.get("tenant_id"),
          p_amount_paid: Number(fd.get("amount_paid")),
          p_payment_method: fd.get("payment_method"),
          p_payment_date: new Date().toISOString().slice(0, 10),
          p_billing_month: monthStart(),
          p_transaction_ref: fd.get("transaction_ref") || null,
          p_idempotency_key: "rt-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8),
          p_notes: null
        });
        if (r.error) showMsg(appAlert, r.error.message, "error");
        else { showMsg(appAlert, "Recorded! Receipt: " + r.data.receipt_number, "success"); await renderLandlord(sb); }
      });
      return;
    }

    if (activeTab === "receipts") {
      const payMap = Object.fromEntries(pays.map(function (x) { return [x.id, x]; }));
      appContent.innerHTML =
        '<div class="card section-card"><div class="section-head"><h3>Digital Receipts</h3>' +
        '<button type="button" class="btn btn-secondary btn-sm no-print" onclick="window.print()">Print / PDF</button></div>' +
        (recs.length
          ? '<div class="item-list">' + recs.map(function (rc) {
              const p = payMap[rc.payment_id] || {};
              const t = tMap[rc.tenant_id] || {};
              const u = uMap[t.unit_id] || {};
              return '<div class="item-row"><div class="item-main"><span class="item-title">' + esc(rc.receipt_number) + ' — ' + esc(t.full_name) +
                '</span><span class="item-meta">House ' + esc(u.house_number) + ' · Paid ' + ksh(p.amount_paid) + ' (' + esc(p.payment_method) +
                ') · Balance ' + ksh(rc.remaining_balance) + '</span></div></div>';
            }).join("") + '</div>'
          : '<div class="empty-state">No receipts issued yet.</div>') +
        '</div>';
      return;
    }

    appContent.innerHTML =
      '<div class="card section-card"><h3>Landlord Payment Instructions</h3><form id="set-form" class="form-grid">' +
        '<div class="field"><label>Landlord / Business name</label><input name="landlord_name" value="' + esc(set.landlord_name || "") + '"></div>' +
        '<div class="field"><label>WhatsApp number</label><input name="whatsapp_number" value="' + esc(set.whatsapp_number || "") + '"></div>' +
        '<div class="field"><label>Default rent due day (1-28)</label><input name="default_due_day" type="number" min="1" max="28" value="' + esc(set.default_due_day || 5) + '"></div>' +
        '<div class="field"><label>Optional M-Pesa Till / Paybill details</label><input name="mpesa_business_number" value="' + esc(set.mpesa_business_number || "") + '"></div>' +
        '<div class="field"><label>Optional Bank instructions</label><textarea name="bank_instructions">' + esc(set.bank_instructions || "") + '</textarea></div>' +
        '<button class="btn btn-primary" type="submit">Save Settings</button></form></div>';

    document.getElementById("set-form").addEventListener("submit", async function (e) {
      e.preventDefault();
      const fd = new FormData(e.target);
      const r = await sb.from("landlord_settings").upsert({
        landlord_id: profile.id,
        landlord_name: String(fd.get("landlord_name") || "").trim(),
        whatsapp_number: String(fd.get("whatsapp_number") || "").trim() || null,
        default_due_day: Number(fd.get("default_due_day") || 5),
        mpesa_business_number: String(fd.get("mpesa_business_number") || "").trim() || null,
        bank_instructions: String(fd.get("bank_instructions") || "").trim() || null
      });
      if (r.error) showMsg(appAlert, r.error.message, "error");
      else showMsg(appAlert, "Settings saved.", "success");
    });
  }

  async function renderTenant(sb) {
    const tR = await sb.from("tenants").select("*").eq("tenant_user_id", profile.id).eq("account_status", "active").maybeSingle();
    const t = tR.data;
    if (!t) {
      appContent.innerHTML =
        '<div class="card empty-state">No house linked yet. Ask your landlord to enter your exact email (' +
        esc(profile.email) + ') on your tenant profile.</div>';
      return;
    }
    const [pR, uR, payR, recR, sR] = await Promise.all([
      sb.from("properties").select("*").eq("id", t.property_id).maybeSingle(),
      sb.from("units").select("*").eq("id", t.unit_id).maybeSingle(),
      sb.from("rent_payments").select("*").eq("tenant_id", t.id).order("payment_date", { ascending: false }),
      sb.from("receipts").select("*").eq("tenant_id", t.id).order("issued_at", { ascending: false }),
      sb.from("landlord_settings").select("*").eq("landlord_id", t.landlord_id).maybeSingle()
    ]);
    const pays = payR.data || [];
    const recs = recR.data || [];
    const set = sR.data || {};
    const paid = pays.filter(function (x) { return x.billing_month === monthStart(); }).reduce(function (s, x) { return s + Number(x.amount_paid); }, 0);
    const bal = Math.max(Number(t.monthly_rent) - paid, 0);

    if (activeTab === "payments") {
      appContent.innerHTML =
        '<div class="card section-card"><h3>Payment History</h3>' +
        (pays.length
          ? '<div class="item-list">' + pays.map(function (p) {
              return '<div class="item-row"><div class="item-main"><span class="item-title">' + ksh(p.amount_paid) +
                '</span><span class="item-meta">' + esc(p.payment_method) + ' · ' + esc(p.payment_date) + '</span></div></div>';
            }).join("") + '</div>'
          : '<div class="empty-state">No payments yet.</div>') +
        '</div>';
      return;
    }
    if (activeTab === "receipts") {
      appContent.innerHTML =
        '<div class="card section-card"><div class="section-head"><h3>My Receipts</h3>' +
        '<button type="button" class="btn btn-secondary btn-sm no-print" onclick="window.print()">Print / PDF</button></div>' +
        (recs.length
          ? '<div class="item-list">' + recs.map(function (rc) {
              return '<div class="item-row"><div class="item-main"><span class="item-title">' + esc(rc.receipt_number) +
                '</span><span class="item-meta">Remaining balance: ' + ksh(rc.remaining_balance) + '</span></div></div>';
            }).join("") + '</div>'
          : '<div class="empty-state">No receipts yet.</div>') +
        '</div>';
      return;
    }
    appContent.innerHTML =
      '<div class="stats-grid">' +
        '<div class="stat-card"><span class="stat-label">Property</span><span class="stat-value">' + esc((pR.data || {}).name) + '</span></div>' +
        '<div class="stat-card"><span class="stat-label">House</span><span class="stat-value">' + esc((uR.data || {}).house_number) + '</span></div>' +
        '<div class="stat-card"><span class="stat-label">Monthly Rent</span><span class="stat-value">' + ksh(t.monthly_rent) + '</span></div>' +
        '<div class="stat-card"><span class="stat-label">Balance</span><span class="stat-value ' + (bal > 0 ? "due" : "positive") + '">' + ksh(bal) + '</span></div>' +
      '</div>' +
      (set.whatsapp_number
        ? '<a class="btn btn-whatsapp" target="_blank" rel="noopener" href="https:' + '//' + 'wa.me/' + waPhone(set.whatsapp_number) + '">Contact Landlord on WhatsApp</a>'
        : '');
  }

  signinForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    hideMsg(authAlert);
    const btn = document.getElementById("signin-btn");
    btn.disabled = true;
    btn.textContent = "Signing in...";
    try {
      const sb = await getSupabase();
      const res = await sb.auth.signInWithPassword({
        email: document.getElementById("signin-email").value.trim(),
        password: document.getElementById("signin-password").value
      });
      if (res.error) throw res.error;
      await enterApp(sb, res.data.user);
    } catch (err) {
      showMsg(authAlert, err.message || "Could not sign in.", "error");
    } finally {
      btn.disabled = false;
      btn.textContent = "Sign in";
    }
  });

  registerForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    hideMsg(authAlert);
    const btn = document.getElementById("register-btn");
    btn.disabled = true;
    btn.textContent = "Creating account...";
    try {
      const sb = await getSupabase();
      const res = await sb.auth.signUp({
        email: document.getElementById("reg-email").value.trim(),
        password: document.getElementById("reg-password").value,
        options: {
          data: {
            role: document.getElementById("reg-role").value,
            full_name: document.getElementById("reg-name").value.trim(),
            phone: document.getElementById("reg-phone").value.trim()
          }
        }
      });
      if (res.error) throw res.error;
      if (res.data && res.data.session && res.data.user) {
        await enterApp(sb, res.data.user);
      } else {
        showMsg(authAlert, "Account created! Check your email to confirm, then sign in.", "success");
      }
    } catch (err) {
      showMsg(authAlert, err.message || "Could not create account.", "error");
    } finally {
      btn.disabled = false;
      btn.textContent = "Create account";
    }
  });

  document.getElementById("logout-btn").addEventListener("click", async function () {
    const sb = await getSupabase();
    await sb.auth.signOut();
    appView.hidden = true;
    authView.hidden = false;
  });

  getSupabase().then(async function (sb) {
    const s = await sb.auth.getSession();
    if (s.data && s.data.session && s.data.session.user) {
      await enterApp(sb, s.data.session.user);
    }
  }).catch(function () {});
})();
