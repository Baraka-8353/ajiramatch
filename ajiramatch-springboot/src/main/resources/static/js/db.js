/* ============ API client + in-memory snapshot (data comes from Spring Boot / MySQL) ============ */
const DB = (() => {
  let data = { me: null, users: [], graduates: [], employers: [], jobs: [], applications: [] };

  async function api(method, url, body) {
    const opt = { method, credentials: "same-origin", headers: {} };
    if (body instanceof FormData) opt.body = body;
    else if (body !== undefined) { opt.headers["Content-Type"] = "application/json"; opt.body = JSON.stringify(body); }
    let r;
    try { r = await fetch(url, opt); }
    catch (e) { const err = new Error("err_server"); err.network = true; throw err; }
    let j = null; try { j = await r.json(); } catch (e) { /* no body */ }
    if (!r.ok) { const err = new Error((j && j.error) || "err_server"); err.status = r.status; throw err; }
    return j;
  }

  return {
    api,
    async sync() { data = await api("GET", "/api/snapshot"); return data; },
    load() { return data; },
    currentUser() { return data.me; },
    graduateOf(userId) { return data.graduates.find(g => g.user_id === userId); },
    employerOf(userId) { return data.employers.find(e => e.user_id === userId); },
    graduate(id) { return data.graduates.find(g => g.id === id); },
    employer(id) { return data.employers.find(e => e.id === id); },
    user(id) { return data.users.find(u => u.id === id); },
    job(id) { return data.jobs.find(j => j.id === id); }
  };
})();
