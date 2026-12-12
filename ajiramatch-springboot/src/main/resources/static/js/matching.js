/* ============ AI Matching Engine (skill-based algorithm) ============
   Match Score = (Matched Skills / Required Skills) * 100
   Includes alias handling (MySQL ~ SQL, JS ~ JavaScript, etc.)            */
const Matching = (() => {
  const ALIAS = { mysql: "sql", postgresql: "sql", postgres: "sql", "sql server": "sql", mssql: "sql", oracle: "sql",
    js: "javascript", "node.js": "javascript", nodejs: "javascript", springboot: "spring boot", spring: "spring boot",
    "ms excel": "excel", html: "html/css", css: "html/css", "html5": "html/css", networks: "networking", network: "networking",
    "problem-solving": "problem solving", "team work": "teamwork", "ui design": "ui/ux", "ux": "ui/ux", ui: "ui/ux" };
  const norm = s => { s = String(s).trim().toLowerCase(); return ALIAS[s] || s; };

  function compute(job, grad) {
    const have = new Set((grad.skills || []).map(norm));
    const matched = [], missing = [];
    job.requirements.forEach(r => (have.has(norm(r)) ? matched : missing).push(r));
    const total = job.requirements.length || 1;
    const score = Math.round((matched.length / total) * 100);
    const reqNorm = new Set(job.requirements.map(norm));
    const extra = (grad.skills || []).filter(s => !reqNorm.has(norm(s)));
    let level = "low", key = "s_low";
    if (score >= 80) { level = "high"; key = "s_high"; }
    else if (score >= 60) { level = "rec"; key = "s_rec"; }
    else if (score >= 40) { level = "fair"; key = "s_fair"; }
    return { score, matched, missing, extra, level, statusKey: key, total, expOk: (grad.experience || 0) >= (job.experience || 0) };
  }

  function recommend(grad, jobs) {
    return jobs.map(j => ({ job: j, m: compute(j, grad) })).sort((a, b) => b.m.score - a.m.score);
  }
  return { compute, recommend, norm };
})();
