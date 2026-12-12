/* ============ Main application (SPA, hash routing) ============ */
const SKILL_LIST = ["Java", "Spring Boot", "Python", "JavaScript", "PHP", "SQL", "MySQL", "HTML/CSS", "React", "Networking", "Linux",
  "Git", "Cybersecurity", "Cloud", "Mobile Development", "UI/UX", "Data Analysis", "Excel", "Communication", "Teamwork",
  "Problem Solving", "Project Management", "Accounting", "Customer Service"];
const ICONS = ["bi-code-slash", "bi-hdd-network", "bi-database", "bi-cpu", "bi-shield-lock", "bi-graph-up", "bi-phone", "bi-palette"];
const GRADS = ["g-violet", "g-teal", "g-orange", "g-pink", "g-blue", "g-green"];

const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const $ = id => document.getElementById(id);
const fmtDate = ms => new Date(ms).toLocaleDateString(LANG === "sw" ? "sw-TZ" : "en-GB", { day: "numeric", month: "short", year: "numeric" });
const levelClass = l => ({ high: "lvl-high", rec: "lvl-rec", fair: "lvl-fair", low: "lvl-low" }[l]);
const jobIcon = j => ICONS[j.id % ICONS.length];
const jobGrad = j => GRADS[j.id % GRADS.length];

const App = {
  me: null,
  go(h) { location.hash = h; },
  toast(msg, type = "success") {
    const el = document.createElement("div");
    el.className = "toast-msg " + type;
    el.innerHTML = `<i class="bi ${type === "success" ? "bi-check-circle-fill" : "bi-exclamation-triangle-fill"}"></i> ${esc(msg)}`;
    document.body.appendChild(el);
    setTimeout(() => el.classList.add("show"), 10);
    setTimeout(() => { el.classList.remove("show"); setTimeout(() => el.remove(), 300); }, 3000);
  },

  async act(fn, okKey) {
    try { await fn(); if (okKey) this.toast(t(okKey)); return true; }
    catch (e) { this.toast(t(e.network ? "err_server" : e.message), "error"); return false; }
  },

  skillList() { const c = (DB.load().skills || []).map(x => x.name); return c.length ? c : SKILL_LIST; },
  lvl(score) { return score >= 80 ? "high" : score >= 60 ? "rec" : score >= 40 ? "fair" : "low"; },
  roleBadge(r) {
    const ic = { graduate: "bi-mortarboard-fill", employer: "bi-building-fill", admin: "bi-shield-lock-fill" }[r] || "bi-person";
    return `<span class="badge role-${r}"><i class="bi ${ic}"></i> ${t(r)}</span>`;
  },

  /* ---------- Router ---------- */
  _seq: 0,
  async render() {
    const seq = ++this._seq;
    try { await DB.sync(); }
    catch (e) {
      if (seq !== this._seq) return;
      $("app").innerHTML = this.navbar() + `<div class="container py-5"><div class="alert alert-danger"><i class="bi bi-exclamation-triangle-fill"></i> ${t("err_server")}</div></div>`;
      return;
    }
    if (seq !== this._seq) return;
    this.me = DB.currentUser();
    const raw = (location.hash || "#/").slice(1);
    const [path, qs] = raw.split("?");
    const parts = path.split("/").filter(Boolean);
    const q = new URLSearchParams(qs || "");
    const r = parts[0] || "home";
    const needAuth = ["dashboard", "profile", "applications", "post-job", "applicants", "match", "company", "users", "admin-jobs", "admin-apps", "admin-skills"];
    let html;
    if (needAuth.includes(r) && !this.me) { this.toast(t("login_first"), "error"); return this.go("#/login"); }
    const isG = this.me && this.me.role === "graduate", isE = this.me && this.me.role === "employer";
    const isA = this.me && this.me.role === "admin";
    const home = () => isG ? this.vGradDash() : isE ? this.vEmpDash() : this.vAdminDash();
    try {
      switch (r) {
        case "home": html = this.vHome(); break;
        case "login": html = this.vLogin(); break;
        case "register": html = this.vRegister(q.get("role") || "graduate"); break;
        case "dashboard": html = home(); break;
        case "profile": html = isG ? this.vProfile() : home(); break;
        case "company": html = isE ? this.vCompany() : home(); break;
        case "browse": html = isA ? this.vAdminJobs() : this.vBrowse(); break;
        case "applications": html = isG ? this.vMyApps() : home(); break;
        case "post-job": html = isE ? this.vPostJob() : home(); break;
        case "applicants": html = isE ? this.vApplicants(+parts[1]) : home(); break;
        case "match": html = isA ? home() : this.vMatch(+parts[1], parts[2] ? +parts[2] : null); break;
        case "job": html = this.vJobPublic(+parts[1]); break;
        case "users": html = isA ? this.vAdminUsers() : home(); break;
        case "admin-jobs": html = isA ? this.vAdminJobs() : home(); break;
        case "admin-apps": html = isA ? this.vAdminApps() : home(); break;
        case "admin-skills": html = isA ? this.vAdminSkills() : home(); break;
        default: html = this.shellPublic(`<div class="container py-5 text-center"><h3>${t("not_found")}</h3></div>`);
      }
    } catch (e) { console.error(e); html = this.shellPublic(`<div class="container py-5"><div class="alert alert-danger">${esc(e.message)}</div></div>`); }
    $("app").innerHTML = html;
    window.scrollTo(0, 0);
    this.afterRender(r);
  },
  afterRender(r) { if (r === "register") this.toggleRegRole(); },

  /* ---------- Shared components ---------- */
  langSwitch() {
    return `<div class="lang-switch" title="Language / Lugha"><i class="bi bi-translate"></i>
      <button class="${LANG === "sw" ? "active" : ""}" onclick="setLang('sw')">SW</button>
      <button class="${LANG === "en" ? "active" : ""}" onclick="setLang('en')">EN</button></div>`;
  },
  navbar() {
    const m = this.me;
    return `<nav class="navbar navbar-expand-lg top-nav sticky-top"><div class="container">
      <a class="navbar-brand brand" href="#/"><span class="brand-logo"><i class="bi bi-briefcase-fill"></i></span> ${t("app_short")}</a>
      <div class="d-flex align-items-center gap-2 ms-auto">
        <a class="nav-link-x d-none d-md-inline" href="#/">${t("nav_home")}</a>
        <a class="nav-link-x d-none d-md-inline" href="#/browse">${t("nav_jobs")}</a>
        ${this.langSwitch()}
        ${m ? `<a class="btn btn-sm btn-grad" href="#/dashboard"><i class="bi bi-speedometer2"></i> ${t("dashboard")}</a>
               <button class="btn btn-sm btn-outline-light-x" onclick="App.logout()"><i class="bi bi-box-arrow-right"></i></button>`
            : `<a class="btn btn-sm btn-outline-light-x" href="#/login"><i class="bi bi-box-arrow-in-right"></i> ${t("nav_login")}</a>
               <a class="btn btn-sm btn-grad" href="#/register"><i class="bi bi-person-plus"></i> ${t("nav_register")}</a>`}
      </div></div></nav>`;
  },
  footer() { return `<footer class="foot">${t("footer")}</footer>`; },
  shellPublic(c) { return this.navbar() + `<main>${c}</main>` + this.footer(); },

  shell(active, content) {
    const m = this.me, isG = m.role === "graduate";
    const items = isG
      ? [["dashboard", "bi-speedometer2", "dashboard", "c1"], ["profile", "bi-person-vcard", "my_profile", "c2"], ["browse", "bi-search", "all_jobs", "c3"], ["applications", "bi-send-check", "my_applications", "c4"]]
      : [["dashboard", "bi-speedometer2", "dashboard", "c1"], ["post-job", "bi-plus-circle", "post_job", "c2"], ["browse", "bi-briefcase", "all_jobs", "c3"], ["company", "bi-building", "company_profile", "c4"]];
    const adminItems = [["dashboard", "bi-speedometer2", "dashboard", "c1"], ["users", "bi-people-fill", "manage_users", "c2"], ["admin-jobs", "bi-briefcase-fill", "manage_jobs", "c3"], ["admin-apps", "bi-send-check-fill", "all_applications", "c4"], ["admin-skills", "bi-stars", "manage_skills", "c6"]];
    const side = (m.role === "admin" ? adminItems : items).map(([h, ic, k, c]) => `<a href="#/${h}" class="side-link ${active === h ? "active" : ""}"><span class="side-ic ${c}"><i class="bi ${ic}"></i></span>${t(k)}</a>`).join("");
    return this.navbar() + `<div class="dash-wrap">
      <aside class="sidebar">
        <div class="side-user"><div class="avatar ${m.role === "admin" ? "g-pink" : isG ? "g-violet" : "g-orange"}"><i class="bi ${m.role === "admin" ? "bi-shield-lock-fill" : isG ? "bi-mortarboard-fill" : "bi-building-fill"}"></i></div>
          <div><div class="fw-bold">${esc(m.name)}</div><small class="opacity-75">${t(m.role)}</small></div></div>
        <nav class="side-nav">${side}</nav>
        <button class="side-link logout" onclick="App.logout()"><span class="side-ic c5"><i class="bi bi-box-arrow-right"></i></span>${t("nav_logout")}</button>
      </aside>
      <section class="dash-main">${content}</section></div>` + this.footer();
  },
  statCard(icon, grad, value, label) {
    return `<div class="col-6 col-lg-3"><div class="stat-card"><div class="stat-ic ${grad}"><i class="bi ${icon}"></i></div>
      <div><div class="stat-val">${value}</div><div class="stat-lbl">${label}</div></div></div></div>`;
  },
  scoreRing(score, lvl, size = 90) {
    return `<div class="ring ${levelClass(lvl)}" style="--p:${score};--s:${size}px"><span>${score}%</span></div>`;
  },
  matchBadge(score, lvl) { return `<span class="badge-match ${levelClass(lvl)}">${t("match")}: ${score}%</span>`; },
  statusBadge(s) {
    const map = { pending: ["st_pending", "bg-warning text-dark", "bi-hourglass-split"], shortlisted: ["st_shortlisted", "bg-info text-dark", "bi-star-fill"],
      accepted: ["st_accepted", "bg-success", "bi-check-circle-fill"], rejected: ["st_rejected", "bg-danger", "bi-x-circle-fill"] };
    const [k, c, ic] = map[s] || map.pending;
    return `<span class="badge ${c}"><i class="bi ${ic}"></i> ${t(k)}</span>`;
  },
  chips(arr, cls = "chip") { return (arr || []).map(s => `<span class="${cls}">${esc(s)}</span>`).join(""); },
  jobCard(j, m) {
    const emp = DB.employer(j.employer_id);
    return `<div class="job-card"><div class="job-ic ${jobGrad(j)}"><i class="bi ${jobIcon(j)}"></i></div>
      <div class="flex-grow-1"><div class="job-title">${esc(j.title)}</div>
        <div class="job-meta"><i class="bi bi-building"></i> ${esc(emp ? emp.company_name : "")} · <i class="bi bi-geo-alt"></i> ${esc(j.location || "")}</div>
        <div class="mt-1">${this.chips(j.requirements.slice(0, 5), "chip chip-sm")}</div></div>
      <div class="text-end">${m ? this.matchBadge(m.score, m.level) : ""}
        <div class="mt-2"><a class="btn btn-sm btn-grad" href="${this.me && this.me.role === "graduate" ? `#/match/${j.id}` : `#/job/${j.id}`}"><i class="bi bi-eye"></i> ${t("view_details")}</a></div></div></div>`;
  },

  /* ---------- Public views ---------- */
  vHome() {
    const jobs = [...DB.load().jobs].sort((a, b) => b.created_at - a.created_at).slice(0, 4);
    const steps = [["bi-cloud-upload", "g-violet", "step1"], ["bi-gear-wide-connected", "g-teal", "step2"], ["bi-robot", "g-orange", "step3"], ["bi-bullseye", "g-pink", "step4"]]
      .map(([ic, g, k], i) => `<div class="col-6 col-md-3"><div class="step-card"><div class="step-num">${i + 1}</div><div class="stat-ic ${g} mx-auto mb-2"><i class="bi ${ic}"></i></div><div class="fw-semibold">${t(k)}</div></div></div>`).join("");
    const feats = [["bi-robot", "g-violet", "feat1"], ["bi-trophy", "g-orange", "feat2"], ["bi-translate", "g-teal", "feat3"]]
      .map(([ic, g, k]) => `<div class="col-md-4"><div class="feat-card"><div class="stat-ic ${g} mb-3"><i class="bi ${ic}"></i></div><h5>${t(k + "_t")}</h5><p class="text-muted mb-0">${t(k + "_d")}</p></div></div>`).join("");
    return this.shellPublic(`
      <section class="hero"><div class="container text-center position-relative">
        <div class="hero-pill"><i class="bi bi-stars"></i> ${t("app_name")}</div>
        <h1 class="hero-title">${t("hero_title")}</h1><p class="hero-sub">${t("hero_sub")}</p>
        <div class="d-flex flex-wrap justify-content-center gap-3 mt-4">
          <a href="#/register?role=graduate" class="btn btn-lg btn-light-x"><i class="bi bi-mortarboard-fill"></i> ${t("reg_graduate")}</a>
          <a href="#/register?role=employer" class="btn btn-lg btn-orange"><i class="bi bi-building-fill"></i> ${t("reg_employer")}</a></div>
        <p class="mt-4 mb-0 text-white-50">${t("have_account")} <a href="#/login" class="text-white fw-bold">${t("login")}</a></p>
      </div></section>
      <section class="container py-5"><div class="row g-4">${feats}</div></section>
      <section class="container pb-5"><h3 class="sec-title"><i class="bi bi-lightning-charge-fill text-warning"></i> ${t("recent_jobs")}</h3>
        <div class="vstack gap-3">${jobs.map(j => this.jobCard(j, null)).join("") || `<p>${t("no_jobs")}</p>`}</div></section>
      <section class="how"><div class="container"><h3 class="sec-title text-white text-center mb-4">${t("how_it_works")}</h3><div class="row g-3">${steps}</div></div></section>`);
  },
  vJobPublic(id) {
    const j = DB.job(id); if (!j) return this.shellPublic(`<div class="container py-5">${t("not_found")}</div>`);
    const emp = DB.employer(j.employer_id);
    return this.shellPublic(`<div class="container py-5" style="max-width:800px"><div class="card-x">
      <div class="d-flex gap-3 align-items-center mb-3"><div class="job-ic ${jobGrad(j)}"><i class="bi ${jobIcon(j)}"></i></div>
      <div><h3 class="mb-0">${esc(j.title)}</h3><div class="job-meta">${esc(emp.company_name)} · ${esc(j.location)}</div></div></div>
      <p>${esc(j.description)}</p><h6>${t("requirements")}</h6><div class="mb-3">${this.chips(j.requirements)}</div>
      <p><b>${t("experience")}:</b> ${j.experience || t("no_experience")} ${j.experience ? (j.experience > 1 ? t("years") : t("year_s")) : ""}</p>
      <a href="#/login" class="btn btn-grad"><i class="bi bi-box-arrow-in-right"></i> ${t("login")}</a></div></div>`);
  },
  vLogin() {
    return this.shellPublic(`<div class="auth-bg"><div class="auth-card">
      <div class="text-center mb-3"><div class="brand-logo lg mx-auto"><i class="bi bi-shield-lock-fill"></i></div><h3 class="mt-2">${t("login_title")}</h3><p class="text-muted">${t("login_sub")}</p></div>
      <div class="mb-3"><label class="form-label">${t("email")}</label><div class="input-group"><span class="input-group-text"><i class="bi bi-envelope"></i></span><input id="l_email" type="email" class="form-control"></div></div>
      <div class="mb-3"><label class="form-label">${t("password")}</label><div class="input-group"><span class="input-group-text"><i class="bi bi-key"></i></span><input id="l_pass" type="password" class="form-control" onkeydown="if(event.key==='Enter')App.doLogin()"></div></div>
      <div id="l_err" class="text-danger small mb-2"></div>
      <button class="btn btn-grad w-100" onclick="App.doLogin()"><i class="bi bi-box-arrow-in-right"></i> ${t("login")}</button>
      <p class="text-center mt-3 mb-2">${t("no_account")} <a href="#/register">${t("nav_register")}</a></p>
      <div class="demo-box"><b><i class="bi bi-info-circle"></i> ${t("demo_accounts")}</b>
        <div><a href="#" onclick="App.fillDemo('baraka@demo.com');return false">baraka@demo.com</a> (${t("graduate")})</div>
        <div><a href="#" onclick="App.fillDemo('abc@demo.com');return false">abc@demo.com</a> (${t("employer")})</div>
        <div><a href="#" onclick="App.fillDemo('admin@demo.com');return false">admin@demo.com</a> (${t("admin")})</div>
        <small>${t("demo_pass")}: 1234</small></div></div></div>`);
  },
  fillDemo(e) { $("l_email").value = e; $("l_pass").value = "1234"; },
  async doLogin() {
    try {
      await DB.api("POST", "/api/auth/login", { email: $("l_email").value.trim(), password: $("l_pass").value });
      this.go("#/dashboard"); this.render();
    } catch (e) { $("l_err").textContent = t(e.network ? "err_server" : e.message); }
  },
  async logout() { try { await DB.api("POST", "/api/auth/logout"); } catch (e) { /* ignore */ } this.go("#/"); this.render(); },

  vRegister(role) {
    return this.shellPublic(`<div class="auth-bg"><div class="auth-card wide">
      <div class="text-center mb-3"><div class="brand-logo lg mx-auto"><i class="bi bi-person-plus-fill"></i></div><h3 class="mt-2">${t("create_account")}</h3></div>
      <div class="role-pick mb-3">
        <button id="rp_graduate" onclick="App.setRole('graduate')"><i class="bi bi-mortarboard-fill"></i> ${t("graduate")}</button>
        <button id="rp_employer" onclick="App.setRole('employer')"><i class="bi bi-building-fill"></i> ${t("employer")}</button></div>
      <input type="hidden" id="r_role" value="${role === "employer" ? "employer" : "graduate"}">
      <div class="row g-3">
        <div class="col-md-6"><label class="form-label" id="r_name_lbl">${t("full_name")} *</label><input id="r_name" class="form-control"></div>
        <div class="col-md-6"><label class="form-label">${t("email")} *</label><input id="r_email" type="email" class="form-control"></div>
        <div class="col-md-6"><label class="form-label">${t("password")} *</label><input id="r_pass" type="password" class="form-control"></div>
        <div class="col-md-6 g-only"><label class="form-label">${t("university")}</label><input id="r_uni" class="form-control"></div>
        <div class="col-md-6 g-only"><label class="form-label">${t("course")}</label><input id="r_course" class="form-control"></div>
        <div class="col-md-6 e-only"><label class="form-label">${t("location")}</label><input id="r_loc" class="form-control"></div>
      </div>
      <div id="r_err" class="text-danger small my-2"></div>
      <button class="btn btn-grad w-100 mt-2" onclick="App.doRegister()"><i class="bi bi-check2-circle"></i> ${t("register")}</button>
      <p class="text-center mt-3 mb-0">${t("have_account")} <a href="#/login">${t("login")}</a></p></div></div>`);
  },
  setRole(r) { $("r_role").value = r; this.toggleRegRole(); },
  toggleRegRole() {
    const r = $("r_role").value;
    document.querySelectorAll(".g-only").forEach(e => e.style.display = r === "graduate" ? "" : "none");
    document.querySelectorAll(".e-only").forEach(e => e.style.display = r === "employer" ? "" : "none");
    $("rp_graduate").classList.toggle("on", r === "graduate"); $("rp_employer").classList.toggle("on", r === "employer");
    $("r_name_lbl").textContent = (r === "employer" ? t("company_name") : t("full_name")) + " *";
  },
  async doRegister() {
    const role = $("r_role").value, name = $("r_name").value.trim(), email = $("r_email").value.trim(), pass = $("r_pass").value;
    const err = m => $("r_err").textContent = m;
    if (!name || !email || !pass) return err(t("err_fill"));
    if (pass.length < 4) return err(t("err_pass_short"));
    try {
      await DB.api("POST", "/api/auth/register", { name, email, password: pass, role,
        university: $("r_uni").value.trim(), course: $("r_course").value.trim(), location: $("r_loc").value.trim() });
      this.toast(t("ok_registered")); this.go("#/dashboard"); this.render();
    } catch (e) { err(t(e.network ? "err_server" : e.message)); }
  },

  /* ---------- Graduate ---------- */
  completion(g) {
    const checks = [g.university, g.course, g.skills.length >= 1, g.skills.length >= 4, g.cv_file, g.phone, g.bio];
    return Math.round(checks.filter(Boolean).length / checks.length * 100);
  },
  vGradDash() {
    const g = DB.graduateOf(this.me.id), pct = this.completion(g), d = DB.load();
    const reco = Matching.recommend(g, d.jobs);
    const apps = d.applications.filter(a => a.graduate_id === g.id);
    const top = reco.filter(r => r.m.score >= 60).length;
    return this.shell("dashboard", `
      <div class="welcome-banner"><div><h2>${t("welcome")}, ${esc(this.me.name.split(" ")[0])} 👋</h2><p class="mb-0">${t("hi_graduate")}</p></div><i class="bi bi-rocket-takeoff-fill big-ic"></i></div>
      <div class="row g-3 mb-4">${this.statCard("bi-person-check-fill", "g-violet", pct + "%", t("stat_profile"))}${this.statCard("bi-stars", "g-teal", g.skills.length, t("stat_skills"))}
        ${this.statCard("bi-send-fill", "g-orange", apps.length, t("stat_apps"))}${this.statCard("bi-bullseye", "g-pink", top, t("stat_top"))}</div>
      <div class="row g-4"><div class="col-lg-5"><div class="card-x h-100">
        <h5 class="card-h"><i class="bi bi-person-lines-fill text-primary"></i> ${t("profile_completion")}: ${pct}%</h5>
        <div class="progress prog mb-3"><div class="progress-bar" style="width:${pct}%"></div></div>
        ${pct < 100 ? `<small class="text-muted">${t("profile_hint")}</small>` : ""}
        <h6 class="mt-3">${t("skills")}:</h6><div>${g.skills.map(s => `<span class="chip ok"><i class="bi bi-check-lg"></i> ${esc(s)}</span>`).join("") || `<span class="text-muted">${t("none")}</span>`}</div>
        <div class="mt-3 d-flex flex-wrap gap-2"><a href="#/profile" class="btn btn-sm btn-grad"><i class="bi bi-pencil-square"></i> ${t("my_profile")}</a>
        <button class="btn btn-sm btn-orange" onclick="$('cvfile').click()"><i class="bi bi-upload"></i> ${t("upload_cv")}</button>
        <input type="file" id="cvfile" hidden accept=".pdf,.doc,.docx" onchange="App.uploadCV(this)"></div>
        <div class="mt-2 small ${g.cv_file ? "text-success" : "text-muted"}"><i class="bi bi-file-earmark-text"></i> ${g.cv_file ? esc(g.cv_file) : t("no_cv")}</div></div></div>
      <div class="col-lg-7"><div class="card-x h-100"><h5 class="card-h"><i class="bi bi-magic text-warning"></i> ${t("recommended_jobs")}</h5>
        <div class="vstack gap-2">${reco.slice(0, 4).map(r => `<div class="reco"><div class="job-ic sm ${jobGrad(r.job)}"><i class="bi ${jobIcon(r.job)}"></i></div>
          <div class="flex-grow-1"><b>${esc(r.job.title)}</b><div class="progress prog sm mt-1"><div class="progress-bar ${levelClass(r.m.level)}-bar" style="width:${r.m.score}%"></div></div></div>
          ${this.matchBadge(r.m.score, r.m.level)}<a class="btn btn-sm btn-outline-grad" href="#/match/${r.job.id}"><i class="bi bi-eye"></i></a></div>`).join("") || `<p>${t("no_reco")}</p>`}</div>
        <a href="#/browse" class="btn btn-sm btn-grad mt-3">${t("all_jobs")} <i class="bi bi-arrow-right"></i></a></div></div></div>`);
  },
  async uploadCV(inp) {
    const f = inp.files[0]; if (!f) return;
    const fd = new FormData(); fd.append("file", f);
    if (await this.act(() => DB.api("POST", "/api/graduate/cv", fd), "ok_cv")) this.render();
    inp.value = "";
  },
  vProfile() {
    const g = DB.graduateOf(this.me.id);
    const opts = this.skillList().filter(s => !g.skills.includes(s)).map(s => `<option>${esc(s)}</option>`).join("");
    return this.shell("profile", `<h3 class="page-h"><i class="bi bi-person-vcard text-primary"></i> ${t("my_profile")}</h3>
      <div class="row g-4"><div class="col-lg-7"><div class="card-x"><div class="row g-3">
        <div class="col-md-6"><label class="form-label">${t("full_name")}</label><input id="p_name" class="form-control" value="${esc(this.me.name)}"></div>
        <div class="col-md-6"><label class="form-label">${t("phone")}</label><input id="p_phone" class="form-control" value="${esc(g.phone)}"></div>
        <div class="col-md-6"><label class="form-label">${t("university")}</label><input id="p_uni" class="form-control" value="${esc(g.university)}"></div>
        <div class="col-md-6"><label class="form-label">${t("course")}</label><input id="p_course" class="form-control" value="${esc(g.course)}"></div>
        <div class="col-md-6"><label class="form-label">${t("experience_years")}</label><input id="p_exp" type="number" min="0" max="40" class="form-control" value="${g.experience || 0}"></div>
        <div class="col-12"><label class="form-label">${t("bio")}</label><textarea id="p_bio" rows="3" class="form-control">${esc(g.bio)}</textarea></div></div>
        <button class="btn btn-grad mt-3" onclick="App.saveProfile()"><i class="bi bi-save"></i> ${t("save")}</button></div></div>
      <div class="col-lg-5"><div class="card-x mb-3"><h5 class="card-h"><i class="bi bi-stars text-warning"></i> ${t("skills")}</h5>
        <div class="mb-3">${g.skills.map((s, i) => `<span class="chip ok">${esc(s)} <a href="#" class="x" onclick="App.removeSkill(${i});return false"><i class="bi bi-x-circle-fill"></i></a></span>`).join("") || `<span class="text-muted">${t("none")}</span>`}</div>
        <div class="input-group mb-2"><select id="sk_sel" class="form-select"><option value="">${t("add_skill")}...</option>${opts}</select><button class="btn btn-grad" onclick="App.addSkill($('sk_sel').value)"><i class="bi bi-plus-lg"></i></button></div>
        <div class="input-group"><input id="sk_cus" class="form-control" placeholder="${t("custom_skill")}" onkeydown="if(event.key==='Enter')App.addSkill($('sk_cus').value)"><button class="btn btn-orange" onclick="App.addSkill($('sk_cus').value)"><i class="bi bi-plus-lg"></i></button></div></div>
      <div class="card-x"><h5 class="card-h"><i class="bi bi-file-earmark-person text-danger"></i> CV</h5>
        <div class="small mb-2 ${g.cv_file ? "text-success" : "text-muted"}"><i class="bi bi-file-earmark-text"></i> ${g.cv_file ? esc(g.cv_file) : t("no_cv")}</div>
        <button class="btn btn-orange" onclick="$('cvfile').click()"><i class="bi bi-upload"></i> ${t("upload_cv")}</button>
        <input type="file" id="cvfile" hidden accept=".pdf,.doc,.docx" onchange="App.uploadCV(this)"></div></div></div>`);
  },
  profilePayload(g, extra) {
    return Object.assign({ name: this.me.name, phone: g.phone, university: g.university, course: g.course,
      experience: g.experience || 0, bio: g.bio, skills: g.skills }, extra || {});
  },
  async saveProfile() {
    const g = DB.graduateOf(this.me.id);
    const p = this.profilePayload(g, { name: $("p_name").value.trim() || this.me.name, phone: $("p_phone").value.trim(),
      university: $("p_uni").value.trim(), course: $("p_course").value.trim(),
      experience: Math.max(0, +$("p_exp").value || 0), bio: $("p_bio").value.trim() });
    if (await this.act(() => DB.api("PUT", "/api/graduate/profile", p), "ok_saved")) this.render();
  },
  async addSkill(v) {
    v = (v || "").trim(); if (!v) return;
    const g = DB.graduateOf(this.me.id);
    if (g.skills.some(s => s.toLowerCase() === v.toLowerCase())) return;
    const p = this.profilePayload(g, { skills: [...g.skills, v] });
    if (await this.act(() => DB.api("PUT", "/api/graduate/profile", p))) this.render();
  },
  async removeSkill(i) {
    const g = DB.graduateOf(this.me.id);
    const p = this.profilePayload(g, { skills: g.skills.filter((_, k) => k !== i) });
    if (await this.act(() => DB.api("PUT", "/api/graduate/profile", p))) this.render();
  },

  vBrowse() {
    const d = DB.load(), g = this.me && this.me.role === "graduate" ? DB.graduateOf(this.me.id) : null;
    const list = [...d.jobs].sort((a, b) => b.created_at - a.created_at).map(j => ({ j, m: g ? Matching.compute(j, g) : null }));
    if (g) list.sort((a, b) => b.m.score - a.m.score);
    const body = `<h3 class="page-h"><i class="bi bi-briefcase text-primary"></i> ${t("all_jobs")}</h3>
      <div class="input-group mb-3"><span class="input-group-text"><i class="bi bi-search"></i></span><input class="form-control" placeholder="${t("search")}" oninput="App.filterJobs(this.value)"></div>
      <div class="vstack gap-3" id="joblist">${list.map(x => `<div class="jfilter" data-q="${esc((x.j.title + " " + x.j.requirements.join(" ") + " " + x.j.location).toLowerCase())}">${this.jobCard(x.j, x.m)}</div>`).join("") || t("no_jobs")}</div>`;
    return this.me ? this.shell("browse", body) : this.shellPublic(`<div class="container py-4">${body}</div>`);
  },
  filterJobs(q) { q = q.toLowerCase(); document.querySelectorAll(".jfilter").forEach(e => e.style.display = e.dataset.q.includes(q) ? "" : "none"); },

  vMatch(jobId, gradId) {
    const j = DB.job(jobId); if (!j) return this.shell("dashboard", t("not_found"));
    const isE = this.me.role === "employer";
    const g = isE ? DB.graduate(gradId) : DB.graduateOf(this.me.id);
    if (!g) return this.shell("dashboard", t("not_found"));
    const m = Matching.compute(j, g), gu = DB.user(g.user_id), emp = DB.employer(j.employer_id);
    const app = DB.load().applications.find(a => a.job_id === j.id && a.graduate_id === g.id);
    const rows = j.requirements.map(r => { const ok = m.matched.includes(r);
      return `<tr><td>${esc(r)}</td><td class="text-end">${ok ? `<span class="tick ok"><i class="bi bi-check-circle-fill"></i></span>` : `<span class="tick no"><i class="bi bi-x-circle-fill"></i></span>`}</td></tr>`; }).join("");
    const back = isE ? `#/applicants/${j.id}` : `#/dashboard`;
    return this.shell(isE ? "dashboard" : "browse", `<a href="${back}" class="btn btn-sm btn-outline-grad mb-3"><i class="bi bi-arrow-left"></i> ${t("back")}</a>
      <h3 class="page-h"><i class="bi bi-robot text-primary"></i> ${t("match_result")}</h3>
      <div class="row g-4"><div class="col-lg-7"><div class="card-x">
        <div class="row mb-3"><div class="col-6"><small class="text-muted">${t("graduate_name")}</small><div class="fw-bold fs-5"><i class="bi bi-person-circle text-primary"></i> ${esc(gu.name)}</div></div>
        <div class="col-6"><small class="text-muted">${t("job_name")}</small><div class="fw-bold fs-5"><i class="bi ${jobIcon(j)} text-warning"></i> ${esc(j.title)}</div><small>${esc(emp.company_name)}</small></div></div>
        <h5 class="card-h"><i class="bi bi-list-check text-success"></i> ${t("skills_analysis")}</h5>
        <table class="table table-sm skill-table"><thead><tr><th>${t("required_skill")}</th><th class="text-end">✓ / ✗</th></tr></thead><tbody>${rows}</tbody></table>
        <p class="small text-muted mb-1"><b>${t("formula")}:</b> (${m.matched.length} / ${m.total}) × 100 = ${m.score}%</p>
        <p class="small mb-1"><b>${t("exp_needed")}:</b> ${j.experience || 0} ${t("years")} · <b>${t("exp_yours")}:</b> ${g.experience || 0} ${t("years")} ${m.expOk ? '<i class="bi bi-check-circle-fill text-success"></i>' : '<i class="bi bi-exclamation-circle-fill text-warning"></i>'}</p>
        ${m.extra.length ? `<div class="mt-2"><small class="text-muted">${t("extra_skills")}:</small><div>${this.chips(m.extra, "chip chip-sm")}</div></div>` : ""}</div></div>
      <div class="col-lg-5"><div class="card-x text-center h-100"><h5 class="card-h justify-content-center">${t("overall_score")}</h5>
        ${this.scoreRing(m.score, m.level, 170)}
        <div class="mt-3 text-muted">${t("status")}:</div><div class="status-pill ${levelClass(m.level)}">${t(m.statusKey)}</div>
        ${!isE ? `<hr><p class="small text-start">${esc(j.description)}</p>${app ? `<div>${this.statusBadge(app.status)}</div>` :
          `<button class="btn btn-grad btn-lg w-100" onclick="App.apply(${j.id})"><i class="bi bi-send-fill"></i> ${t("apply")}</button>`}` : ""}</div></div></div>`);
  },
  async apply(jobId) {
    const g = DB.graduateOf(this.me.id);
    if (DB.load().applications.some(a => a.job_id === jobId && a.graduate_id === g.id)) return this.toast(t("already_applied"), "error");
    if (await this.act(() => DB.api("POST", "/api/applications", { job_id: jobId }), "ok_applied")) { this.go("#/applications"); this.render(); }
  },
  vMyApps() {
    const g = DB.graduateOf(this.me.id), apps = DB.load().applications.filter(a => a.graduate_id === g.id).sort((a, b) => b.created_at - a.created_at);
    const rows = apps.map(a => { const j = DB.job(a.job_id); if (!j) return ""; return `<tr><td><b>${esc(j.title)}</b><br><small class="text-muted">${esc(DB.employer(j.employer_id).company_name)}</small></td>
      <td>${this.matchBadge(a.match_score, a.match_score >= 80 ? "high" : a.match_score >= 60 ? "rec" : a.match_score >= 40 ? "fair" : "low")}</td><td>${this.statusBadge(a.status)}</td><td>${fmtDate(a.created_at)}</td>
      <td><a class="btn btn-sm btn-outline-grad" href="#/match/${j.id}"><i class="bi bi-eye"></i></a></td></tr>`; }).join("");
    return this.shell("applications", `<h3 class="page-h"><i class="bi bi-send-check text-primary"></i> ${t("my_applications")}</h3>
      <div class="card-x">${rows ? `<div class="table-responsive"><table class="table align-middle"><tbody>${rows}</tbody></table></div>` : `<p class="text-muted mb-0">${t("no_apps")}</p>`}</div>`);
  },


  /* ---------- Admin ---------- */
  vAdminDash() {
    const d = DB.load();
    const cnt = s => d.applications.filter(a => a.status === s).length, total = d.applications.length || 1;
    const people = d.users.filter(u => u.role !== "admin");
    const bars = ["pending", "shortlisted", "accepted", "rejected"].map(s => `<div class="mb-3"><div class="d-flex justify-content-between small mb-1"><span>${this.statusBadge(s)}</span><b>${cnt(s)}</b></div>
      <div class="progress prog sm"><div class="progress-bar" style="width:${cnt(s) / total * 100}%"></div></div></div>`).join("");
    const freq = {}; d.jobs.forEach(j => j.requirements.forEach(r => { freq[r] = (freq[r] || 0) + 1; }));
    const top = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 6), max = top.length ? top[0][1] : 1;
    const topHtml = top.map(([sk, n]) => `<div class="mb-3"><div class="d-flex justify-content-between small mb-1"><span>${esc(sk)}</span><b>${n}</b></div>
      <div class="progress prog sm"><div class="progress-bar" style="width:${n / max * 100}%"></div></div></div>`).join("") || `<span class="text-muted">${t("none")}</span>`;
    const recent = people.slice(-5).reverse().map(u => `<div class="reco"><div class="avatar sm ${u.role === "graduate" ? "g-violet" : "g-orange"}"><i class="bi ${u.role === "graduate" ? "bi-mortarboard-fill" : "bi-building-fill"}"></i></div>
      <div class="flex-grow-1"><b>${esc(u.name)}</b><div class="small text-muted">${esc(u.email)}</div></div>${this.roleBadge(u.role)}</div>`).join("") || t("no_users");
    return this.shell("dashboard", `
      <div class="welcome-banner admin"><div><h2>${t("welcome")}, ${esc(this.me.name)} 🛡️</h2><p class="mb-0">${t("admin_hi")}</p></div><i class="bi bi-shield-check big-ic"></i></div>
      <div class="row g-3 mb-4">
        ${this.statCard("bi-mortarboard-fill", "g-violet", people.filter(u => u.role === "graduate").length, t("stat_graduates"))}
        ${this.statCard("bi-building-fill", "g-teal", people.filter(u => u.role === "employer").length, t("stat_employers"))}
        ${this.statCard("bi-briefcase-fill", "g-orange", d.jobs.length, t("stat_jobs"))}
        ${this.statCard("bi-send-fill", "g-pink", d.applications.length, t("stat_apps"))}
        ${this.statCard("bi-hourglass-split", "g-blue", cnt("pending"), t("stat_pending"))}
        ${this.statCard("bi-star-fill", "g-orange", cnt("shortlisted"), t("stat_shortlisted"))}
        ${this.statCard("bi-patch-check-fill", "g-green", cnt("accepted"), t("stat_hired"))}
        ${this.statCard("bi-slash-circle-fill", "g-pink", people.filter(u => u.suspended).length, t("stat_suspended"))}</div>
      <div class="row g-4">
        <div class="col-lg-4"><div class="card-x h-100"><h5 class="card-h"><i class="bi bi-pie-chart-fill text-primary"></i> ${t("status_overview")}</h5>${bars}</div></div>
        <div class="col-lg-4"><div class="card-x h-100"><h5 class="card-h"><i class="bi bi-bar-chart-fill text-warning"></i> ${t("top_skills")}</h5>${topHtml}</div></div>
        <div class="col-lg-4"><div class="card-x h-100"><h5 class="card-h"><i class="bi bi-person-plus-fill text-success"></i> ${t("recent_users")}</h5><div class="vstack gap-2">${recent}</div></div></div></div>`);
  },
  vAdminUsers() {
    const d = DB.load();
    const rows = d.users.filter(u => u.role !== "admin").map(u => {
      const g = d.graduates.find(x => x.user_id === u.id), e = d.employers.find(x => x.user_id === u.id);
      const info = g ? `${esc(g.university)}<br><small class="text-muted">${esc(g.course)}</small>` : e ? `${esc(e.company_name)}<br><small class="text-muted">${esc(e.location)}</small>` : "";
      const st = u.suspended ? `<span class="badge bg-danger"><i class="bi bi-slash-circle-fill"></i> ${t("suspended")}</span>` : `<span class="badge bg-success"><i class="bi bi-check-circle-fill"></i> ${t("active")}</span>`;
      const btn = u.suspended
        ? `<button class="btn btn-sm btn-success" onclick="App.adminSuspend(${u.id},false)"><i class="bi bi-play-circle"></i> ${t("activate")}</button>`
        : `<button class="btn btn-sm btn-outline-warning" onclick="App.adminSuspend(${u.id},true)"><i class="bi bi-slash-circle"></i> ${t("suspend")}</button>`;
      return `<tr class="jfilter" data-q="${esc((u.name + " " + u.email + " " + u.role).toLowerCase())}"><td><b>${esc(u.name)}</b><br><small class="text-muted">${esc(u.email)}</small></td>
        <td>${this.roleBadge(u.role)}</td><td>${info}</td><td>${st}</td>
        <td class="text-nowrap">${btn} <button class="btn btn-sm btn-outline-danger" title="${t("delete")}" onclick="App.adminDeleteUser(${u.id})"><i class="bi bi-trash"></i></button></td></tr>`;
    }).join("");
    return this.shell("users", `<h3 class="page-h"><i class="bi bi-people-fill text-primary"></i> ${t("manage_users")}</h3>
      <div class="input-group mb-3"><span class="input-group-text"><i class="bi bi-search"></i></span><input class="form-control" placeholder="${t("search_users")}" oninput="App.filterJobs(this.value)"></div>
      <div class="card-x">${rows ? `<div class="table-responsive"><table class="table align-middle"><thead><tr><th>${t("name")}</th><th>${t("role")}</th><th>${t("details")}</th><th>${t("status")}</th><th>${t("action")}</th></tr></thead><tbody>${rows}</tbody></table></div>` : `<p class="text-muted mb-0">${t("no_users")}</p>`}</div>`);
  },
  vAdminJobs() {
    const d = DB.load();
    const rows = [...d.jobs].sort((a, b) => b.created_at - a.created_at).map(j => {
      const emp = DB.employer(j.employer_id), n = d.applications.filter(a => a.job_id === j.id).length;
      return `<tr class="jfilter" data-q="${esc((j.title + " " + (emp ? emp.company_name : "") + " " + j.requirements.join(" ") + " " + j.location).toLowerCase())}">
        <td><div class="d-flex gap-2 align-items-center"><div class="job-ic sm ${jobGrad(j)}"><i class="bi ${jobIcon(j)}"></i></div><div><b>${esc(j.title)}</b><div class="small text-muted">${esc(j.location)}</div></div></div></td>
        <td>${esc(emp ? emp.company_name : "")}</td><td>${this.chips(j.requirements, "chip chip-sm")}</td>
        <td><span class="applicant-count"><i class="bi bi-people-fill"></i> ${n}</span></td><td>${fmtDate(j.created_at)}</td>
        <td><button class="btn btn-sm btn-outline-danger" onclick="App.adminDeleteJob(${j.id})"><i class="bi bi-trash"></i> ${t("delete")}</button></td></tr>`;
    }).join("");
    return this.shell("admin-jobs", `<h3 class="page-h"><i class="bi bi-briefcase-fill text-primary"></i> ${t("manage_jobs")}</h3>
      <div class="input-group mb-3"><span class="input-group-text"><i class="bi bi-search"></i></span><input class="form-control" placeholder="${t("search")}" oninput="App.filterJobs(this.value)"></div>
      <div class="card-x">${rows ? `<div class="table-responsive"><table class="table align-middle"><thead><tr><th>${t("job_title")}</th><th>${t("company")}</th><th>${t("requirements")}</th><th>${t("applicants")}</th><th>${t("date")}</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>` : `<p class="text-muted mb-0">${t("no_jobs")}</p>`}</div>`);
  },
  vAdminApps() {
    const d = DB.load();
    const rows = [...d.applications].sort((a, b) => b.created_at - a.created_at).map(a => {
      const g = DB.graduate(a.graduate_id), j = DB.job(a.job_id); if (!g || !j) return "";
      const u = DB.user(g.user_id), emp = DB.employer(j.employer_id);
      return `<tr class="appfilter" data-status="${a.status}"><td><b>${esc(u ? u.name : "")}</b><br><small class="text-muted">${esc(g.university)}</small></td>
        <td>${esc(j.title)}<br><small class="text-muted">${esc(emp ? emp.company_name : "")}</small></td>
        <td>${this.matchBadge(a.match_score, this.lvl(a.match_score))}</td><td>${this.statusBadge(a.status)}</td><td>${fmtDate(a.created_at)}</td>
        <td>${g.has_cv ? `<a class="btn btn-sm btn-orange" href="/api/graduates/${g.id}/cv" title="${t("cv")}"><i class="bi bi-download"></i></a>` : ""}</td></tr>`;
    }).join("");
    const opts = ["pending", "shortlisted", "accepted", "rejected"].map(s => `<option value="${s}">${t("st_" + s)}</option>`).join("");
    return this.shell("admin-apps", `<h3 class="page-h"><i class="bi bi-send-check-fill text-primary"></i> ${t("all_applications")}</h3>
      <div class="mb-3" style="max-width:260px"><select class="form-select" onchange="App.filterApps(this.value)"><option value="">${t("filter_all")}</option>${opts}</select></div>
      <div class="card-x">${rows ? `<div class="table-responsive"><table class="table align-middle"><thead><tr><th>${t("graduate")}</th><th>${t("job_name")}</th><th>${t("match")}</th><th>${t("status")}</th><th>${t("date")}</th><th>${t("cv")}</th></tr></thead><tbody>${rows}</tbody></table></div>` : `<p class="text-muted mb-0">${t("no_apps")}</p>`}</div>`);
  },
  filterApps(v) { document.querySelectorAll(".appfilter").forEach(e => e.style.display = !v || e.dataset.status === v ? "" : "none"); },
  vAdminSkills() {
    const d = DB.load();
    const rows = (d.skills || []).map(sk => {
      const n = Matching.norm(sk.name);
      const jc = d.jobs.filter(j => j.requirements.some(r => Matching.norm(r) === n)).length;
      const gc = d.graduates.filter(g => g.skills.some(x => Matching.norm(x) === n)).length;
      return `<div class="skill-row"><span class="chip mb-0">${esc(sk.name)}</span><small class="text-muted">${jc} ${t("stat_jobs")} · ${gc} ${t("stat_graduates")}</small>
        <button class="btn btn-sm btn-outline-danger ms-auto" onclick="App.adminDeleteSkill(${sk.id})"><i class="bi bi-trash"></i></button></div>`;
    }).join("");
    return this.shell("admin-skills", `<h3 class="page-h"><i class="bi bi-stars text-warning"></i> ${t("skill_catalog")}</h3>
      <div class="row g-4"><div class="col-lg-5"><div class="card-x"><div class="input-group mb-2"><input id="sk_new" class="form-control" placeholder="${t("new_skill")}" onkeydown="if(event.key==='Enter')App.adminAddSkill()">
        <button class="btn btn-grad" onclick="App.adminAddSkill()"><i class="bi bi-plus-lg"></i> ${t("add")}</button></div><small class="text-muted"><i class="bi bi-info-circle"></i> ${t("skill_note")}</small></div></div>
      <div class="col-lg-7"><div class="card-x vstack gap-2">${rows || `<span class="text-muted">${t("none")}</span>`}</div></div></div>`);
  },
  async adminSuspend(id, flag) {
    if (await this.act(() => DB.api("PUT", `/api/admin/users/${id}/suspend`, { suspended: flag }), flag ? "ok_suspended" : "ok_activated")) this.render();
  },
  async adminDeleteUser(id) {
    if (!confirm(t("confirm_delete_user"))) return;
    if (await this.act(() => DB.api("DELETE", "/api/admin/users/" + id), "ok_deleted")) this.render();
  },
  async adminDeleteJob(id) {
    if (!confirm(t("confirm_delete_job"))) return;
    if (await this.act(() => DB.api("DELETE", "/api/admin/jobs/" + id), "ok_deleted")) this.render();
  },
  async adminAddSkill() {
    const v = $("sk_new").value.trim(); if (!v) return;
    if (await this.act(() => DB.api("POST", "/api/admin/skills", { name: v }), "ok_saved")) this.render();
  },
  async adminDeleteSkill(id) {
    if (!confirm(t("confirm_delete_skill"))) return;
    if (await this.act(() => DB.api("DELETE", "/api/admin/skills/" + id), "ok_deleted")) this.render();
  },

  /* ---------- Employer ---------- */
  vEmpDash() {
    const e = DB.employerOf(this.me.id), d = DB.load();
    const jobs = d.jobs.filter(j => j.employer_id === e.id), ids = jobs.map(j => j.id);
    const apps = d.applications.filter(a => ids.includes(a.job_id));
    const cards = jobs.map(j => { const n = apps.filter(a => a.job_id === j.id).length;
      return `<div class="job-card"><div class="job-ic ${jobGrad(j)}"><i class="bi ${jobIcon(j)}"></i></div>
        <div class="flex-grow-1"><div class="job-title">${esc(j.title)}</div><div class="job-meta"><i class="bi bi-geo-alt"></i> ${esc(j.location)} · ${fmtDate(j.created_at)}</div>
        <div class="mt-1">${this.chips(j.requirements, "chip chip-sm")}</div></div>
        <div class="text-end"><div class="applicant-count"><i class="bi bi-people-fill"></i> ${t("applicants")}: <b>${n}</b></div>
        <div class="mt-2 d-flex gap-1 justify-content-end"><a class="btn btn-sm btn-grad" href="#/applicants/${j.id}"><i class="bi bi-people"></i> ${t("view_applicants")}</a>
        <button class="btn btn-sm btn-outline-danger" onclick="App.deleteJob(${j.id})"><i class="bi bi-trash"></i></button></div></div></div>`; }).join("");
    return this.shell("dashboard", `<div class="welcome-banner emp"><div><h2>${esc(e.company_name)}</h2><p class="mb-0">${t("hi_employer")}</p></div><i class="bi bi-buildings-fill big-ic"></i></div>
      <div class="row g-3 mb-4">${this.statCard("bi-briefcase-fill", "g-violet", jobs.length, t("stat_jobs"))}${this.statCard("bi-people-fill", "g-teal", apps.length, t("stat_applicants"))}
        ${this.statCard("bi-star-fill", "g-orange", apps.filter(a => a.status === "shortlisted").length, t("stat_shortlisted"))}${this.statCard("bi-patch-check-fill", "g-green", apps.filter(a => a.status === "accepted").length, t("stat_hired"))}</div>
      <div class="d-flex justify-content-between align-items-center mb-3"><h4 class="mb-0"><i class="bi bi-lightning-charge-fill text-warning"></i> ${t("active_jobs")}</h4>
        <a href="#/post-job" class="btn btn-grad"><i class="bi bi-plus-circle-fill"></i> ${t("post_job")}</a></div>
      <div class="vstack gap-3">${cards || `<div class="card-x text-muted">${t("no_jobs")}</div>`}</div>`);
  },
  async deleteJob(id) {
    if (!confirm(t("confirm_delete"))) return;
    if (await this.act(() => DB.api("DELETE", "/api/jobs/" + id), "ok_deleted")) this.render();
  },
  vPostJob() {
    const boxes = this.skillList().map((s, i) => `<label class="skill-check"><input type="checkbox" class="jr" value="${esc(s)}"><span>${esc(s)}</span></label>`).join("");
    return this.shell("post-job", `<h3 class="page-h"><i class="bi bi-plus-circle-fill text-primary"></i> ${t("post_job")}</h3><div class="card-x"><div class="row g-3">
      <div class="col-md-8"><label class="form-label">${t("job_title")} *</label><input id="j_title" class="form-control"></div>
      <div class="col-md-4"><label class="form-label">${t("location")}</label><input id="j_loc" class="form-control" value="${esc(DB.employerOf(this.me.id).location)}"></div>
      <div class="col-12"><label class="form-label">${t("description")}</label><textarea id="j_desc" rows="3" class="form-control"></textarea></div>
      <div class="col-12"><label class="form-label">${t("requirements")} *</label><div class="skill-grid">${boxes}</div>
        <input id="j_custom" class="form-control mt-2" placeholder="${t("custom_skill")} (a, b, c)"></div>
      <div class="col-md-4"><label class="form-label">${t("experience")}</label><select id="j_exp" class="form-select"><option value="0">${t("no_experience")}</option><option value="1">1 ${t("year_s")}</option><option value="2">2 ${t("years")}</option><option value="3">3 ${t("years")}</option><option value="5">5 ${t("years")}</option></select></div></div>
      <div id="j_err" class="text-danger small mt-2"></div>
      <button class="btn btn-grad btn-lg mt-3" onclick="App.publishJob()"><i class="bi bi-rocket-takeoff"></i> ${t("publish_job")}</button></div>`);
  },
  async publishJob() {
    const title = $("j_title").value.trim();
    const reqs = [...document.querySelectorAll(".jr:checked")].map(c => c.value);
    $("j_custom").value.split(",").map(s => s.trim()).filter(Boolean).forEach(s => { if (!reqs.some(r => r.toLowerCase() === s.toLowerCase())) reqs.push(s); });
    if (!title || !reqs.length) return $("j_err").textContent = t("err_fill");
    const body = { title, description: $("j_desc").value.trim(), requirements: reqs, experience: +$("j_exp").value, location: $("j_loc").value.trim() };
    if (await this.act(() => DB.api("POST", "/api/jobs", body), "ok_published")) { this.go("#/dashboard"); this.render(); }
  },
  vApplicants(jobId) {
    const j = DB.job(jobId); if (!j) return this.shell("dashboard", t("not_found"));
    const d = DB.load();
    const list = d.applications.filter(a => a.job_id === jobId).map(a => { const g = DB.graduate(a.graduate_id); return { a, g, u: DB.user(g.user_id), m: Matching.compute(j, g) }; }).sort((x, y) => y.m.score - x.m.score);
    const rows = list.map(({ a, g, u, m }) => `<tr><td><b>${esc(u.name)}</b><br><small class="text-muted">${esc(u.email)}</small></td><td>${esc(g.university)}<br><small class="text-muted">${esc(g.course)}</small></td>
      <td>${this.scoreRing(m.score, m.level, 56)}</td>
      <td><select class="form-select form-select-sm" onchange="App.setStatus(${a.id},this.value)">${["pending", "shortlisted", "accepted", "rejected"].map(s => `<option value="${s}" ${a.status === s ? "selected" : ""}>${t("st_" + s)}</option>`).join("")}</select></td>
      <td class="text-nowrap"><a class="btn btn-sm btn-outline-grad" href="#/match/${j.id}/${g.id}" title="${t("match_result")}"><i class="bi bi-robot"></i></a>
      ${g.has_cv ? `<a class="btn btn-sm btn-orange" href="/api/graduates/${g.id}/cv"><i class="bi bi-download"></i></a>` : `<span class="text-muted small ms-1">${g.cv_file ? esc(g.cv_file) : "—"}</span>`}</td></tr>`).join("");
    return this.shell("dashboard", `<a href="#/dashboard" class="btn btn-sm btn-outline-grad mb-3"><i class="bi bi-arrow-left"></i> ${t("back")}</a>
      <h3 class="page-h"><i class="bi bi-people-fill text-primary"></i> ${t("applicants_for")}: ${esc(j.title)}</h3>
      <div class="card-x">${rows ? `<div class="table-responsive"><table class="table align-middle"><thead><tr><th>${t("name")}</th><th>${t("university")}</th><th>${t("match")}</th><th>${t("status")}</th><th>${t("action")} / ${t("cv")}</th></tr></thead><tbody>${rows}</tbody></table></div>` : `<p class="text-muted mb-0">${t("no_applicants")}</p>`}</div>`);
  },
  async setStatus(id, s) {
    if (await this.act(() => DB.api("PUT", "/api/applications/" + id + "/status", { status: s }), "ok_saved")) {
      const a = DB.load().applications.find(x => x.id === id); if (a) a.status = s;
    } else this.render();
  },
  vCompany() {
    const e = DB.employerOf(this.me.id);
    return this.shell("company", `<h3 class="page-h"><i class="bi bi-building text-primary"></i> ${t("company_profile")}</h3><div class="card-x" style="max-width:600px"><div class="row g-3">
      <div class="col-12"><label class="form-label">${t("company_name")}</label><input id="c_name" class="form-control" value="${esc(e.company_name)}"></div>
      <div class="col-12"><label class="form-label">${t("location")}</label><input id="c_loc" class="form-control" value="${esc(e.location)}"></div></div>
      <button class="btn btn-grad mt-3" onclick="App.saveCompany()"><i class="bi bi-save"></i> ${t("save")}</button></div>`);
  },
  async saveCompany() {
    const body = { company_name: $("c_name").value.trim(), location: $("c_loc").value.trim() };
    if (await this.act(() => DB.api("PUT", "/api/employer/profile", body), "ok_saved")) this.render();
  }
};

window.addEventListener("hashchange", () => App.render());
window.addEventListener("DOMContentLoaded", () => { document.documentElement.lang = LANG; App.render(); });
