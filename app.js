{
const LV = ES.levels, $ = s => document.querySelector(s), app = $("#app"), tabs = $("#tabs");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const shuf = a => { a = [...a]; for (let i = a.length; i > 1;) { const j = Math.random() * i-- | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const num = v => Math.max(0, Math.round(Number(v) || 0)), fmt = v => num(v).toLocaleString("de-DE");
const plain = Speech.plain, st = Store, N = window.AzulejoNative; // N in der iPhone-App und der installierbaren Web-App
const IC = {
  spk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16.5 8.5a5 5 0 010 7M19 6a9 9 0 010 12"/></svg>',
  mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5 11a7 7 0 0014 0M12 18v3"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4l13 8-13 8z"/></svg>', stop: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>'
};
const TABS = [["heute", "Heute", '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M12 3.5v17M3.5 12h17"/>'], ["level", "Level", '<path d="M4 20h5v-5h5v-5h6V4"/>'], ["hoeren", "Hören", '<path d="M4 15v-3a8 8 0 0116 0v3M4 14h3v6H5a1 1 0 01-1-1zM20 14h-3v6h2a1 1 0 001-1z"/>'], ["freunde", "Freunde", '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M16 5a3.5 3.5 0 010 6.5M18 14.5c2.3.8 3.5 2.700 3.5 5.5"/>']];

let tab = TABS.some(t => t[0] === location.hash.slice(1)) ? location.hash.slice(1) : "heute";
let ses = null, choosing = false, show = null, step = 0, replay = false, friendMsg = "", confirming = "", open = null, settings = false, pairSel = null, lastTouch = Date.now(), speaking = 0, waitOver = false, stopRec = null, draft = { nick: "", goal: 15, share: true };

/* ---------- Lernlogik ---------- */
// Ein Niveau (A1 … C2) besteht aus einem oder zwei Teilen (Einträge in LV). Lektions-IDs sind "Teil.Lektion".
const CEFR = [...new Set(LV.map(l => l.c))], partsOf = c => LV.flatMap((l, i) => l.c === c ? [i + 1] : []);
const lab = id => { const [l, i] = String(id).split(".").map(Number), c = LV[l - 1].c; return `${c}.${(l - partsOf(c)[0]) * 6 + i}`; };
const partName = l => { const p = partsOf(LV[l - 1].c); return LV[l - 1].c + (p.length > 1 ? `, Teil ${p.indexOf(l) + 1}` : ""); };
const unitDone = l => LV[l - 1].lessons.every((_, i) => st.S.done[`${l}.${i + 1}`] !== undefined);
const B2 = LV.findIndex(l => l.c === "B2") + 1;
const pending = () => !st.S.seen.b2 && unitDone(B2) ? "foto" : !st.S.seen.ende && LV.every((_, i) => unitDone(i + 1)) ? "pokal" : null;
const needTour = () => !st.S.seen.tour && (st.mode !== "wait" || waitOver); // jeder sieht die Tour genau einmal
const word = k => { const [l, i, w] = k.split(".").map(Number); return LV[l - 1].lessons[i - 1].w[w]; };
const lvOpen = l => l <= st.S.unlock || unitDone(l - 1);
const isDone = id => st.S.done[id] !== undefined;
const allIds = LV.flatMap((l, a) => l.lessons.map((_, b) => `${a + 1}.${b + 1}`));
const startLv = () => st.S.start || st.S.unlock;
const nextId = () => allIds.find(id => +id[0] >= startLv() && !isDone(id)) || allIds.find(id => !isDone(id)) || null;
const canLesson = id => { const [l, i] = id.split(".").map(Number); return lvOpen(l) && (l < st.S.unlock || i === 1 || isDone(id) || isDone(`${l}.${i - 1}`)); };
const canStory = id => { const [l, i] = id.split(".").map(Number); return l < st.S.unlock || isDone(`${l}.${i * 2}`); };
const storyIds = LV.flatMap((l, a) => l.stories.map((_, b) => `${a + 1}.${b + 1}`));
const newStory = () => { // erst Geschichten ab dem Einstiegslevel, dann die nächstleichteren
  const free = storyIds.filter(id => canStory(id) && st.S.stories[id] === undefined), l = startLv();
  return free.find(id => +id[0] >= l) || free.filter(id => +id[0] < l).sort((a, b) => b[0] - a[0] || a[2] - b[2])[0];
};
const needLevel = () => st.S.nick && !st.S.start && st.S.unlock === 1 && !Object.keys(st.S.done).length;
const PLACE = 4; // Fragen pro Niveau im Einstufungstest (je 2 pro Teil); ab 3 richtigen geht es ein Niveau höher
const placeBlock = n => { const p = partsOf(CEFR[n]), [l, m] = [p[0], p.at(-1)], [a, b, c, d] = shuf(LV[0].lessons.map((_, i) => i)), k = (u, i) => `${u}.${i + 1}.${Math.random() * 8 | 0}`; return [EX.mc(k(l, a)), EX.write(k(l, b)), EX.rev(k(m, c)), EX.gap(shuf(LV[m - 1].lessons[d].s)[0])]; };
const now = () => st.dayNum(st.today());
const due = () => Object.keys(st.S.srs).filter(k => st.S.srs[k][1] <= now()).sort((a, b) => st.S.srs[a][1] - st.S.srs[b][1]);
const BOX = [1, 1, 2, 4, 8, 16, 32];
const grade = (k, ok) => { const b = ok ? Math.min(6, (st.S.srs[k]?.[0] || 0) + 1) : 1; st.S.srs[k] = [b, now() + BOX[b], Date.now()]; };
const minutes = () => Math.floor((st.day().s || 0) / 60);
const capped = () => st.day().b && minutes() >= 20; // nach Tagesplan und 20 Minuten gibt es keine Punkte mehr
const award = n => { if (n && !capped()) { st.addDay("p", n); if (ses) ses.pts += n; } };
const plan = () => {
  const d = st.day(), n = due().length, s = newStory(), any = Object.keys(st.S.done).length || Object.keys(st.S.srs).length;
  const nx = nextId();
  return [
    { k: "r", ok: !!d.r || !n, t: "Wiederholen", x: d.r ? "Erledigt" : n ? `${Math.min(n, st.S.goal === 20 ? 16 : 10)} Wörter, etwa ${st.S.goal === 20 ? 4 : 3} Minuten` : "Heute ist nichts fällig", go: "review" },
    { k: "l", ok: !!d.n, t: d.n ? "Neue Lektion" : nx ? LV[nx[0] - 1].lessons[nx[2] - 1].t : "Lieblingslektion auffrischen", x: d.n ? "Erledigt" : nx ? `Lektion ${lab(nx)}, etwa 8 Minuten` : "Etwa 8 Minuten", go: "lesson" },
    { k: "h", ok: !!d.h, t: d.h === 1 ? "Geschichte hören" : d.h ? "Nachsprechen" : s ? `Geschichte: ${LV[s[0] - 1].stories[s[2] - 1].t}` : "Nachsprechen", x: d.h ? "Erledigt" : !any ? "Nach deiner ersten Lektion" : s ? "Hörverständnis, etwa 4 Minuten" : "6 Sätze laut sprechen, etwa 4 Minuten", go: s ? "story" : "speak", off: !any && !d.h }
  ];
};
function checkPlan() {
  if (st.day().b || !plan().every(p => p.ok) || !st.day().n) return 0;
  st.addDay("b", 1);
  const b = 30 + Math.min(10, st.streakOf(st.S.days)) * 2; st.addDay("p", b); return b;
}
const others = (k, side) => { const [l, i] = k.split("."), me = plain(word(k)[side]), of = x => shuf(x.w.map(w => plain(w[side]))), L = LV[l - 1].lessons; return shuf([...new Set([me, ...of(L[i - 1]).filter(x => x !== me).slice(0, 2), ...shuf(L.flatMap(of))])].slice(0, 4)); };
const EX = {
  mc: k => ({ k: "mc", key: k, opts: others(k, 1), a: word(k)[1] }), rev: k => ({ k: "rev", key: k, opts: others(k, 0), a: plain(word(k)[0]) }),
  lis: k => ({ k: "lis", key: k, opts: others(k, 1), a: word(k)[1] }), write: k => ({ k: "write", key: k }),
  sayw: k => ({ k: "say", key: k, es: word(k)[0], de: word(k)[1] }), say: s => ({ k: "say", es: s[0], de: s[1] }),
  build: (s, pool) => { const w = plain(s[0]).replace(/[¿?¡!.,]/g, "").split(" "); const x = shuf(pool.flatMap(p => plain(p[0]).replace(/[¿?¡!.,]/g, "").toLowerCase().split(" ")).filter(y => !w.some(z => z.toLowerCase() === y))).slice(0, 2); return { k: "build", es: s[0], de: s[1], tiles: shuf([...w.map((y, i) => i ? y : y.toLowerCase()), ...new Set(x)]) }; },
  gap: s => ({ k: "gap", es: s[0], de: s[1], a: s[0].match(/\*(.+?)\*/)[1] }), dict: s => ({ k: "dict", es: s[0], de: s[1] })
};
const PT = { mc: 5, rev: 5, lis: 5, match: 5, q: 10, build: 8, gap: 8, write: 10, dict: 10, say: 10 };
function start(kind, id) {
  Speech.stop(); let q = [];
  if (kind === "lesson") {
    id ||= nextId() || allIds.reduce((a, b) => st.S.done[b] < st.S.done[a] ? b : a);
    const [l, i] = id.split("."), L = LV[l - 1].lessons[i - 1], K = L.w.map((_, w) => `${id}.${w}`), s = L.s;
    const part = (a, first) => [{ k: "new", keys: a, tip: first ? L.tip : "" }, EX.mc(a[0]), EX.lis(a[1]), EX.rev(a[2]), EX.lis(a[3]), { k: "match", keys: a, l: shuf(a), r: shuf(a) }, EX.write(a[0]), EX.sayw(a[1]), EX.write(a[2]), EX.write(a[3])];
    q = [...part(K.slice(0, 4), 1), ...part(K.slice(4), 0), EX.build(s[0], s), EX.say(s[0]), EX.gap(s[1]), EX.dict(s[2]), EX.build(s[3], s), EX.say(s[3])];
  } else if (kind === "review") {
    q = due().slice(0, st.S.goal === 20 ? 16 : 10).map(k => { const b = st.S.srs[k][0]; return (b < 2 ? EX[shuf(["rev", "lis", "write"])[0]] : b < 4 ? EX.write : EX[shuf(["write", "sayw"])[0]])(k); });
  } else if (kind === "speak") {
    const done = allIds.filter(isDone).slice(-3), pool = done.flatMap(d => LV[d[0] - 1].lessons[d[2] - 1].s);
    q = shuf(pool.length ? pool : LV[0].lessons[0].s).slice(0, 6).map(EX.say);
  } else if (kind === "test") {
    const L = LV[id - 2].lessons, K = L.flatMap((x, i) => x.w.map((_, w) => `${id - 1}.${i + 1}.${w}`));
    q = [...shuf(K).slice(0, 8).map((k, i) => i % 2 ? EX.write(k) : EX.lis(k)), ...shuf(L.flatMap(x => x.s)).slice(0, 4).map(EX.gap)];
  } else if (kind === "place") {
    q = placeBlock(0);
  } else if (kind === "story") {
    q = LV[id[0] - 1].stories[id[2] - 1].q.map(([t, o]) => ({ k: "q", t, opts: shuf(o), a: o[0] }));
  }
  ses = { kind, id, q, i: 0, right: 0, n: 0, pts: 0, total: q.length, phase: kind === "story" ? "hear" : "q", text: false, trans: false, slow: false, cur: -1, u: {} };
  if (kind === "story" && ton()) Speech.load(ton().f);
  scrollTo(0, 0); draw(); auto();
}
const cur = () => ses?.q[ses.i];
const rate = () => { const l = ses?.id ? +String(ses.id)[0] : 1; return LV[Math.min(LV.length, Math.max(1, l)) - 1].rate; };
const say = (t, r, p) => { speaking = Date.now(); return Speech.say(t, r ?? rate(), p).then(x => { speaking = 0; return x; }); };
function auto() { const e = cur(); if (ses?.phase !== "q" || !e) return; if (e.k === "lis") say(word(e.key)[0]); if (e.k === "dict" || e.k === "say") say(e.es); const f = $("[data-focus]"); f?.focus({ preventScroll: true }); }

function result(ok, info = {}) { // ok: true | false | "half" (Selbsteinschätzung)
  const e = cur(), u = ses.u; if (u.done) return;
  if (ses.kind === "place") { ses.n++; if (ok) { ses.right++; (ses.blk ||= []).push(ses.i % PLACE); } return next(); }
  u.done = true; u.ok = !!ok; Object.assign(u, info);
  if (!e.re) { ses.n++; if (ok) ses.right++; }
  award(ok ? e.re ? 3 : ok === "half" ? 5 : PT[e.k] : 0);
  if (e.key && ses.kind === "review" && !e.re) { grade(e.key, !!ok); }
  if (!ok && !e.re && ses.kind !== "test") ses.q.push({ ...e, re: 1, ...(e.opts ? { opts: shuf(e.opts) } : {}) });
  st.save(); draw();
  if (["mc", "rev", "write", "build", "gap"].includes(e.k)) say(e.key ? word(e.key)[0] : e.es);
}
function next() {
  Speech.stop(); stopRec?.(); stopRec = null; ses.i++; ses.u = {}; pairSel = null;
  if (ses.kind === "place" && ses.i >= ses.q.length) {
    const n = ses.q.length / PLACE - 1, hit = ses.blk || [], up = hit.length >= 3; ses.blk = [];
    if (up && n < CEFR.length - 2) ses.q.push(...placeBlock(n + 1));
    else { const p = partsOf(CEFR[up ? n + 1 : n]); ses.place = !up && hit.includes(0) && hit.includes(1) ? p.at(-1) : p[0]; ses.phase = "end"; } // erster Teil sitzt: im zweiten einsteigen
  } else if (ses.i >= ses.q.length) finish();
  scrollTo(0, 0); draw(); auto();
}
function setLevel(l) { Object.assign(st.S, { start: l, unlock: Math.max(st.S.unlock, l), set: Date.now() }); st.save(); }
// NinOtto: zufällig unter den Bildern, die bisher am seltensten kamen. So taucht jedes gleich oft auf, bevor eines wiederkommt.
// Zähler n0 bis n14 und nz (Anzahl mal 15 plus letztes Bild) liegen in "seen" und wachsen nur, das verträgt der Abgleich zwischen Geräten.
const LOB = [["¡Bravo!", "Ich freu mich mit dir."], ["¡Muy bien!", "Ich wusste, dass du das kannst."], ["¡Genial!", "Dranbleiben lohnt sich, das merkst du gerade."], ["¡Así se hace!", "Genau so macht man das."], ["¡Olé!", "Du wirst jedes Mal ein bisschen sicherer."], ["¡Sigue así!", "Mach genau so weiter."], ["¡Enhorabuena!", "Heute hast du etwas nur für dich getan."], ["¡Vamos!", "Schritt für Schritt kommst du ans Ziel."], ["¡Buen trabajo!", "Fehler gehören dazu, du bleibst dran."], ["¡Fantástico!", "Beim nächsten Mal tauchen wir wieder zusammen ab."], ["¡Qué crack!", "Ich klatsche mit beiden Pfoten."], ["¡Chócala!", "Das heißt: Schlag ein!"], ["¡Estupendo!", "Das nimmt dir keiner mehr."], ["¡Qué bien!", "Auf dich ist Verlass."], ["¡Dale!", "Ich bin beim nächsten Training wieder dabei."]];
function otter() {
  const s = st.S.seen, N = NINOTTO.length, cnt = i => s["n" + i] || 0, last = s.nz ? s.nz % N : -1;
  const min = Math.min(...NINOTTO.map((_, i) => cnt(i))), pool = NINOTTO.map((_, i) => i).filter(i => cnt(i) === min && i !== last);
  const all = pool.length ? pool : NINOTTO.map((_, i) => i).filter(i => i !== last), i = all[Math.floor(Math.random() * all.length)];
  ses.nin = i; ses.lob = Math.floor(Math.random() * LOB.length); ses.neu = !s.nz;
  s["n" + i] = cnt(i) + 1; s.nz = (Math.floor((s.nz || 0) / N) + 1) * N + i;
}
function finish() {
  const acc = ses.n ? Math.round(ses.right / ses.n * 100) : 100; ses.phase = "end"; ses.acc = acc; ses.bonus = 0;
  if (ses.kind === "lesson") {
    ses.fresh = !isDone(ses.id);
    st.S.done[ses.id] = Math.max(st.S.done[ses.id] || 0, acc);
    LV[ses.id[0] - 1].lessons[ses.id[2] - 1].w.forEach((_, w) => { const k = `${ses.id}.${w}`; st.S.srs[k] ||= [1, now() + 1, Date.now()]; });
    award(20 + (acc === 100 ? 15 : 0)); st.addDay("n", 1);
  }
  if (ses.kind === "review") { award(10); st.day().r || st.addDay("r", 1); }
  if (ses.kind === "speak" && !st.day().h) st.addDay("h", 2);
  if (ses.kind === "story") { if (st.S.stories[ses.id] === undefined) award(15); st.S.stories[ses.id] = Math.max(st.S.stories[ses.id] || 0, acc); if (!st.day().h) st.addDay("h", 1); }
  if (ses.kind === "test") { ses.pass = acc >= 75; if (ses.pass) setLevel(Math.max(startLv(), +ses.id)); }
  if (ses.kind !== "test") otter();
  ses.bonus = checkPlan(); st.save();
}

/* ---------- Ansichten ---------- */
const mural = (done, mark) => `<div class="cefr" aria-hidden="true">${CEFR.map(c => `<span style="grid-column:span ${partsOf(c).length}">${c}</span>`).join("")}</div><div class="mural" role="img" aria-label="Dein Fliesenbild: ${done.size} von ${allIds.length} Kacheln bemalt">${allIds.map((id, n) => { const l = id[0] - 1, i = id[2] - 1, on = done.has(id); return `<div class="${!on && id === mark ? "next" : ""}">${tile(l, i, on)}${!on && id === mark ? `<b>${id[2]}</b>` : ""}</div>`; }).join("")}</div>`;
const nameOf = f => String(f.nick || "").slice(0, 24) || "Ohne Namen";
function vHeute() {
  const S = st.S, p = plan(), d = st.day(), go = p.find(x => !x.ok && !x.off), all = !!d.b || (p.every(x => x.ok) && d.n);
  const h = new Date().getHours(), hi = h < 12 ? "Buenos días" : h < 20 ? "Buenas tardes" : "Buenas noches";
  const ch = st.cheers.filter(c => { const n = now() - st.dayNum(/^\d{4}-\d\d-\d\d$/.test(c.d) ? c.d : "2000-01-01"); return n >= 0 && n < 2; }).map(c => st.friends.find(f => f.id === c.id)).filter(Boolean);
  return `<section class="wall"><div class="col"><div><h1>${hi}, ${esc(S.nick)}</h1><p class="sm" style="margin-top:6px">${Object.keys(S.done).length} von ${allIds.length} Kacheln bemalt</p></div></div>${mural(new Set(Object.keys(S.done)), nextId())}${go && !all ? `<div class="col cta"><button class="btn sun" data-a="go:${go.go}">${go.go === "lesson" ? nextId() ? `Lektion ${lab(nextId())} starten` : "Lektion auffrischen" : go.go === "review" ? "Wörter wiederholen" : go.go === "story" ? "Geschichte hören" : "Nachsprechen"}</button></div>` : ""}</section>
  <div class="col"><div class="stats"><div><b>${st.streakOf(S.days)}</b><span>Tage in Folge</span></div><div><b>${fmt(d.p)}</b><span>Punkte heute</span></div><div><b>${minutes()}<small style="font-size:16px"> / ${S.goal}</small></b><span>Minuten</span></div></div>
  <div class="stack">${ch.length ? `<p class="note sun"><b>¡Ánimo!</b> ${ch.map(f => esc(nameOf(f))).join(" und ")} ${ch.length > 1 ? "feuern" : "feuert"} dich an.</p>` : ""}
  <h2>${all ? "Für heute geschafft" : "Dein Plan für heute"}</h2>
  <ol class="plan">${p.map((x, i) => `<li class="${x.ok ? "ok" : x === go ? "now" : ""}"><i>${x.ok ? "✓" : i + 1}</i><span><b>${esc(x.t)}</b><span class="sm mut">${x.x}</span></span>${x.ok || x === go || x.off ? "" : `<button class="link" data-a="go:${x.go}">Starten</button>`}</li>`).join("")}</ol>
  ${go && !all ? "" : `<div class="note who">${lisa()}<p><b>Lisa:</b> Mehr brauchst du heute nicht. Morgen wartet die nächste Kachel.${capped() ? " Weiterüben kannst du trotzdem, nur ohne Punkte." : ""}</p></div>`}
  ${modeNote()}</div></div>`;
}
const modeNote = () => st.mode === "readonly" ? `<p class="note sm">Du kannst hier nur zuschauen: Dein Lernstand bleibt auf diesem Gerät. Bitte die Person, die dir den Link geschickt hat, dir Bearbeitungsrechte zu geben.</p>` : st.mode === "local" ? N ? `<p class="note sm">${N.configured ? "Gerade keine Verbindung. Dein Lernstand ist auf diesem Gerät gesichert, Freunde siehst du, sobald du wieder online bist." : "Dein Lernstand ist auf diesem Gerät gespeichert."}</p>` : `<p class="note sm">Dein Lernstand liegt nur auf diesem Gerät. Melde dich bei Claude an, um ihn zu sichern und Freunde zu sehen.</p>` : st.mode === "offline" ? `<p class="note sm">Gerade keine Verbindung. Dein Lernstand ist auf dem Gerät gesichert und wird später übertragen.</p>` : "";
function vLevel() {
  return `<div class="col"><header class="head"><h1>Von A1 bis C2</h1></header><div class="note start"><span>Dein Einstieg: <b>${partName(startLv())}</b></span><button class="link" data-a="choose">Niveau ändern</button></div>${LV.map((L, a) => { const l = a + 1, o = lvOpen(l); return `<section class="lvl ${o ? "" : "shut"}"><header>${tile(a, 0, o)}<div><h2>${partName(l)}: ${L.de}</h2><p class="mut sm">${L.n}, ${L.place}</p></div></header>${L.lessons.map((x, b) => { const id = `${l}.${b + 1}`, d = isDone(id), c = canLesson(id); return `<button class="row" ${c ? `data-a="lesson:${id}"` : "disabled"}>${tile(a, b, d)}<span><b>${esc(x.t)}</b><span class="sm mut">${lab(id)}, ${d ? "nochmal üben" : c ? "bereit" : "noch gesperrt"}</span></span>${d ? `<span class="pct">${num(st.S.done[id])} %</span>` : ""}</button>`; }).join("")}${o ? "" : `<button class="btn line" style="margin-top:14px" data-a="test:${l}">Test: ${partName(l)} freischalten</button>`}${l === B2 && st.S.seen.b2 ? `<button class="btn sun" style="margin-top:14px" data-a="show:foto">Überraschung ansehen</button>` : ""}</section>`; }).join("")}${st.S.seen.ende ? `<button class="btn sun" style="margin-bottom:28px" data-a="show:pokal">Pokal ansehen</button>` : ""}</div>`;
}
function vHoeren() {
  return `<div class="col"><header class="head"><h1>Geschichten zum Hören</h1><p class="mut" style="margin-top:8px">Jede Geschichte benutzt Wörter aus deinen Lektionen.</p></header>${LV.map((L, a) => `<section class="lvl"><header>${tile(a, 1)}<h2>${partName(a + 1)}: ${L.de}</h2></header>${L.stories.map((x, b) => { const id = `${a + 1}.${b + 1}`, c = canStory(id), h = st.S.stories[id]; return `<button class="row" ${c ? `data-a="story:${id}"` : "disabled"}>${tile(a, b + 2, h !== undefined)}<span><b>${esc(x.t)}</b><span class="sm mut">${c ? esc(x.de) : `Nach Lektion ${lab(`${a + 1}.${(b + 1) * 2}`)}`}</span></span>${h !== undefined ? `<span class="pct">${num(h)} %</span>` : ""}</button>`; }).join("")}</section>`).join("")}</div>`;
}
const weekDays = () => { const n = now(), w = (n + 3) % 7; return Array.from({ length: 7 }, (_, i) => st.isoOf(n - w + i)); };
function vFreunde() {
  const wk = weekDays(), S = st.S;
  const mine = { id: st.uid || "ich", nick: S.nick, total: st.total(), mins: Object.values(S.days).reduce((a, d) => a + (d.s || 0), 0) / 60, words: Object.keys(S.srs).length, streak: st.streakOf(S.days), stories: Object.keys(S.stories).length, done: Object.keys(S.done).join(" "), days: Object.fromEntries(Object.entries(S.days).map(([k, d]) => [k, { p: d.p || 0, m: (d.s || 0) / 60 }])), me: 1 };
  const L = [mine, ...st.friends.filter(f => f.id !== st.uid)].map(f => { const days = f.days && typeof f.days === "object" ? f.days : {}; return { ...f, days, wp: wk.reduce((a, d) => a + num(days[d]?.p), 0), wm: wk.reduce((a, d) => a + num(days[d]?.m), 0), streak: f.me ? f.streak : (now() - Math.max(0, ...Object.keys(days).filter(k => /^\d{4}-\d\d-\d\d$/.test(k)).map(st.dayNum)) > 2 ? 0 : num(f.streak)) }; }).sort((a, b) => b.wp - a.wp || num(b.total) - num(a.total));
  const goal = L.length * 75, sum = L.reduce((a, f) => a + f.wm, 0);
  return `<div class="col"><header class="head"><h1>Freunde</h1></header><div class="stack">
  <section class="team"><h3>Gemeinsames Wochenziel</h3><div class="meter"><i style="width:${Math.min(100, sum / goal * 100)}%"></i></div><p class="sm">${fmt(sum)} von ${goal} Minuten, zusammen gelernt</p></section>
  <h2>Punkte diese Woche</h2><div>${L.map((f, i) => { const on = open === f.id, max = Math.max(1, ...wk.map(d => num(f.days[d]?.p))), sent = st.myCheers[f.id] === st.today(), ids = new Set(String(f.done || "").split(" ").filter(x => allIds.includes(x))); return `<section class="fr"><button data-a="open:${esc(f.id)}" aria-expanded="${on}"><span class="rank">${i + 1}</span><span class="av" style="background:${COL[[...String(f.id)].reduce((a, c) => a + c.charCodeAt(0), 0) % 5]}">${esc([...nameOf(f)][0].toUpperCase())}</span><span><b>${esc(nameOf(f))}${f.me ? " (du)" : ""}</b><br><span class="sm mut">${fmt(f.wm)} Min. gelernt, ${fmt(f.streak)} ${num(f.streak) === 1 ? "Tag" : "Tage"} in Folge</span></span><span class="pts">${fmt(f.wp)}<small>Punkte</small></span></button>
  ${on ? `<div class="more"><div class="days">${wk.map((d, j) => { const p = num(f.days[d]?.p); return `<span class="${p ? "" : "z"}"><div><i style="height:${p / max * 100}%"></i></div>${["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"][j]}</span>`; }).join("")}</div><div class="kv"><span><b>${fmt(f.total)}</b>Punkte gesamt</span><span><b>${ids.size}</b>Lektionen</span><span><b>${fmt(f.words)}</b>Wörter</span><span><b>${fmt(f.mins)}</b>Minuten</span></div>${f.me ? "" : `<button class="btn sun" data-a="cheer:${esc(f.id)}" ${sent ? "disabled" : ""}>${sent ? "Heute schon angefeuert" : "¡Ánimo! schicken"}</button>${N ? `<button class="link" style="width:100%;margin-top:6px" data-a="unfriend:${esc(f.id)}">${confirming === f.id ? "Wirklich entfernen?" : "Aus Freundesliste entfernen"}</button>` : ""}`}</div>` : ""}</section>`; }).join("")}</div>
  ${L.length < 2 ? `<p class="mut">${N ? "Noch bist du allein hier. Tausche mit deinen Freunden Codes aus, dann seht ihr euch gegenseitig." : "Noch bist du allein hier. Sobald Freunde die App öffnen und sich anmelden, erscheinen sie in dieser Liste."}</p>` : ""}
  ${N ? invite() : '<claude-share><button class="btn">Freunde einladen</button></claude-share>'}
  ${st.owner ? `<p class="note sm">Lade Freunde per E-Mail ein und gib ihnen Bearbeitungsrechte, sonst können ihre Punkte nicht gespeichert werden. Sie brauchen ein Claude-Konto. Wer bearbeiten darf, kann auch die App selbst ändern: lade nur Leute ein, denen du vertraust.</p>` : ""}
  ${!S.share ? `<p class="note sm">Deine Punkte sind für andere ausgeblendet. Du kannst das unten ändern.</p>` : ""}${modeNote()}
  <details><summary>So gibt es Punkte</summary><table>${[["Auswählen, Zuordnen", 5], ["Satz bauen, Lücke füllen", 8], ["Schreiben, Diktat, Sprechen", 10], ["Lektion geschafft", 20], ["Lektion ohne Fehler", "+15"], ["Neue Geschichte gehört", 15], ["Tagesplan komplett", "30 bis 50"]].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join("")}</table><p class="sm mut" style="margin-top:10px">Ist dein Plan fertig und du hast 20 Minuten gelernt, gibt es an dem Tag keine weiteren Punkte. So bleibt es für alle fair. Ein einzelner Pausentag pro Woche unterbricht deine Serie nicht.</p></details>
  <details id="set" ${settings ? "open" : ""}><summary>Einstellungen</summary><div class="stack">${form(S)}<button class="btn line" data-a="saveset">Speichern</button><button class="link" data-a="show:tour">Martin erklärt die App noch einmal</button><p class="sm mut">Die Stimmen der Geschichten sind am Computer erzeugt: Piper (Sharvard, CC BY 3.0; davefx, CC0; Daniela, CC BY-SA 4.0), Kokoro (Apache 2.0) und Supertonic 2 (OpenRAIL-M).</p>${st.owner ? `<p class="sm mut">Nur für dich als Besitzerkonto: Vorschau der Überraschungen</p><div class="seg"><button class="btn line" data-a="show:foto">Nach B2</button><button class="btn line" data-a="show:pokal">Am Ende</button></div>` : ""}${N ? `${N.privacyUrl ? `<a class="link" href="${esc(N.privacyUrl)}" target="_blank">Datenschutz</a>` : ""}<button class="link" style="color:var(--red)" data-a="wipe">${confirming === "wipe" ? "Alles endgültig löschen? Noch einmal tippen" : "Alle meine Daten löschen"}</button><p class="sm" role="status">${confirming === "wipefail" ? "Das hat nicht geklappt. Prüfe deine Internetverbindung." : ""}</p>` : ""}</div></details></div></div>`;
}
const invite = () => !N.configured ? "" : `<section class="note stack"><div><h3>Dein Freundescode</h3><p class="code">${esc(N.code() || "…")}</p></div><button class="btn" data-a="sharecode" ${N.code() ? "" : "disabled"}>Code teilen</button><label class="f">Code von Freunden eingeben<input type="text" id="code" maxlength="12" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="ABCD-2345"></label><button class="btn line" data-a="addfriend">Hinzufügen</button><p class="sm" role="status">${friendMsg}</p></section>`;
const form = v => `<label class="f">Dein Name in der Freundesliste<input type="text" id="nick" maxlength="24" autocomplete="given-name" value="${esc(v.nick)}"></label><div class="stack" style="gap:6px"><b>Zeit pro Tag</b><div class="seg">${[15, 20].map(g => `<button class="opt ${v.goal === g ? "sel" : ""}" data-a="goal:${g}" aria-pressed="${v.goal === g}">${g} Minuten</button>`).join("")}</div></div><label class="c"><input type="checkbox" id="share" ${v.share ? "checked" : ""}><span>Freunde dürfen meine Punkte, Lernminuten und Serie sehen</span></label>`;
const vInstall = () => `<section class="wall"><div class="col"><h1>Hol dir Azulejo auf dein iPhone</h1></div></section><div class="col stack" style="padding-top:22px;padding-bottom:40px"><p>So startet die App wie jede andere, und dein Lernstand bleibt sicher gespeichert. Mach das am besten, bevor du loslegst.</p><ol class="steps"><li><span>Öffne diese Seite in <b>Safari</b>.</span></li><li><span>Tippe auf <b>Teilen</b>, das Quadrat mit dem Pfeil nach oben. Falls du es nicht siehst, tippe zuerst auf die drei Punkte.</span></li><li><span>Wähle <b>Zum Home-Bildschirm</b> und dann <b>Hinzufügen</b>.</span></li><li><span>Öffne Azulejo über das neue Symbol.</span></li></ol><button class="btn line" data-a="skipinstall">Erst im Browser ausprobieren</button></div>`;
const vStart = () => `<section class="wall"><div class="col"><h1>Spanisch lernen, Kachel für Kachel</h1></div>${mural(new Set(allIds.filter((_, i) => ![15, 22, 28, 33, 35, 39, 41, 44, 46, 47].includes(i))), "")}</section><div class="col stack" style="padding-top:22px;padding-bottom:40px"><p>Jede Lektion bemalt eine Kachel in deinem Bild. Du schreibst, sprichst und hörst kurze Geschichten.</p>${form(draft)}<button class="btn" data-a="begin">Los geht's</button></div>`;

const CAN = ["Ich fange neu an oder kenne erst ein paar Wörter", "Ich kann mich vorstellen und über meinen Alltag sprechen", "Ich komme auf Reisen zurecht und kann von gestern erzählen", "Ich kann meine Meinung sagen und Ratschläge geben", "Ich kann diskutieren und Zusammenhänge erklären", "Ich spreche fließend und will den letzten Schliff"];
const vNiveau = () => `<div class="col stack" style="padding-bottom:40px"><header class="head" style="padding-bottom:0"><h1>Wie gut ist dein Spanisch?</h1></header>
  <section class="team stack"><div><h2>Kurzer Test</h2><p style="margin-top:6px">4 bis 20 Fragen, je nachdem, wie weit du kommst. Danach schlägt dir die App ein Niveau vor.</p></div><button class="btn sun" data-a="place">Test starten</button></section>
  <h2 style="margin-top:10px">Oder selbst einstellen</h2>
  <div>${CEFR.map((c, i) => { const p = partsOf(c), on = choosing && p.includes(startLv()); return `<button class="row" data-a="level:${p[0]}" ${on ? 'aria-current="true"' : ""}>${tile(p[0] - 1, 0)}<span><b>${c}</b><span class="sm mut">${CAN[i]}</span></span>${on ? '<span class="pct">Jetzt</span>' : ""}</button>`; }).join("")}</div>
  <p class="mut sm">${choosing ? "Schon freigeschaltete Level und deine Punkte bleiben erhalten." : "Nicht sicher? Du kannst dein Niveau später unter „Level“ jederzeit ändern."}</p>
  ${choosing ? `<button class="btn line" data-a="nochoose">Abbrechen</button>` : ""}</div>`;

/* ---------- Übungen ---------- */
const TOUR = [
  () => [martin(), "¡Hola, che! Ich bin Martin", "Ich komme aus Buenos Aires in Argentinien und begleite dich beim Spanischlernen. Hier lernst du das Spanisch aus Spanien, das versteht man überall. Wie wir in Argentinien reden, zeige ich dir später."],
  () => [`<div class="duo">${martin()}${lisa()}</div>`, "Das ist meine Freundin Lisa", "Lisa ist eine deutsche Kartoffel. Sie passt auf, dass du es nicht übertreibst, und findet Fehler völlig in Ordnung."],
  () => [martin(), "15 bis 20 Minuten am Tag", "Dein Tagesplan hat drei Teile. Mehr brauchst du nicht.", `<ol class="plan">${[["Wiederholen", "Wörter, die du sonst vergisst"], ["Neue Lektion", "Lesen, hören, schreiben und sprechen"], ["Geschichte oder Nachsprechen", "Zum Zuhören und lauten Mitreden"]].map((x, i) => `<li><i>${i + 1}</i><span><b>${x[0]}</b><span class="sm mut">${x[1]}</span></span></li>`).join("")}</ol>`],
  () => [ninotto(7), "Und das ist NinOtto", "NinOtto ist angelehnt an Nina, die Erfinderin dieser App. Im wahren Leben unterstützt sie ihre Freunde, und das macht er hier auch: Nach jeder geschafften Lektion, Wiederholung, Geschichte oder Sprechübung taucht der Otter auf, gratuliert dir und motiviert dich ein bisschen."],
  () => [`<div class="demo">${LV.map((_, i) => tile(i, 0)).join("")}</div>`, "Jede Lektion bemalt eine Kachel", "Du startest bei deinem Niveau und arbeitest dich bis C2 vor. Mit jeder Lektion wird dein Fliesenbild bunter."],
  () => [lisa(), "Zusammen macht es mehr Spaß", "Für jede richtige Antwort gibt es Punkte. Unter „Freunde“ siehst du, wie fleißig die anderen sind, und kannst sie anfeuern. ¡Dale, vamos!"]
];
const vTour = () => { const [pic, h, p, more = ""] = TOUR[step](), last = step === TOUR.length - 1; return `<div class="ses tour ${more ? "low" : ""}"><div class="stage"><button class="link" data-a="tourend">Überspringen</button>${pic}</div><div class="col ex"><h1>${h}</h1><p>${p}</p>${more}</div><div class="foot"><div class="col stack"><div class="dots" role="img" aria-label="Schritt ${step + 1} von ${TOUR.length}">${TOUR.map((_, i) => `<i class="${i === step ? "on" : ""}"></i>`).join("")}</div><div class="seg">${step ? `<button class="btn line" data-a="tour:-1">Zurück</button>` : ""}<button class="btn" ${step ? "" : 'style="grid-column:span 2"'} data-a="${last ? "tourend" : "tour:1"}">${last ? "Los geht's" : "Weiter"}</button></div></div></div></div>`; };
const rain = () => `<div class="rain" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:${(i % 7) * .25}s">${tile(i % LV.length, i)}</i>`).join("")}</div>`;
const vFoto = () => `<div class="ses party">${rain()}<div class="col ex"><h1>B2 geschafft!</h1><figure><img src="foto.jpg" width="960" height="1280" alt="Selfie mit Kussmund und Dutt"><figcaption>Ich bin stolz auf dich, weiter so!</figcaption></figure></div><div class="foot"><div class="col"><button class="btn sun" data-a="hide">Weiter so</button></div></div></div>`;
const vPokal = () => `<div class="ses party">${rain()}<div class="col ex res" style="justify-content:center"><h1>Du hast alle Level durchgespielt!</h1><div class="cup pop">${pokal()}</div><p><b>Lisa:</b> ${allIds.length} Lektionen, und jetzt gehörst du zur Familie. Die goldene deutsche Kartoffel ist deine.</p><p><b>Martin:</b> ¡Sos un crack!</p></div><div class="foot"><div class="col"><button class="btn sun" data-a="hide">Pokal annehmen</button></div></div></div>`;
const spk = (s = "", t = "") => `<button class="play ${s}" data-a="say${t ? ":" + t : ""}" aria-label="Anhören">${IC.spk}</button>`;
const KEYS = `<div class="keys" aria-label="Sonderzeichen">${[..."áéíóúñü"].map(c => `<button data-a="key:${c}" tabindex="-1">${c}</button>`).join("")}</div>`;
const inp = (u, ph) => `<input type="text" id="ans" data-focus lang="es" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="${ph}" aria-label="${ph}" value="${esc(u.val)}" ${u.done ? "disabled" : ""}>`;
const opts = (e, u) => `<div class="opts">${e.opts.map((o, i) => `<button class="opt ${u.done ? o === e.a ? "good" : u.sel === i ? "bad" : "" : ""}" data-a="opt:${i}" ${u.done ? "disabled" : ""}>${esc(o)}</button>`).join("")}</div>`;
function vEx(e, u) {
  switch (e.k) {
    case "new": return `${e.tip ? `<div class="note who">${martin()}<div><h3 style="margin-bottom:6px">Martins Tipp</h3>${esc(e.tip)}</div></div>` : ""}<h2>Neue Wörter</h2><p class="mut">Tippe zum Anhören und sprich laut mit.</p><div>${e.keys.map(k => `<button class="new" data-a="say:${k}"><span class="play s">${IC.spk}</span><span><b lang="es">${esc(plain(word(k)[0]))}</b><span class="mut">${esc(word(k)[1])}</span></span></button>`).join("")}</div>`;
    case "mc": return `<p class="ask">Was bedeutet das?</p><div class="line">${spk("s")}<span class="word" lang="es">${esc(plain(word(e.key)[0]))}</span></div>${opts(e, u)}`;
    case "rev": return `<p class="ask">Wie heißt das auf Spanisch?</p><p class="word">${esc(word(e.key)[1])}</p>${opts(e, u)}`;
    case "lis": return `<p class="ask">Was hörst du?</p><div class="mid">${spk()}</div>${opts(e, u)}`;
    case "q": return `<p class="ask">Hast du gut zugehört?</p><p class="word" style="font-size:26px">${esc(e.t)}</p>${opts(e, u)}`;
    case "match": return `<p class="ask">Finde die Paare</p><div class="pairs">${[0, 1, 2, 3].map(i => [["l", 0], ["r", 1]].map(([s, side]) => { const k = e[s][i], gone = u.got?.includes(k); return `<button class="opt ${gone ? "gone" : pairSel === s + k ? "sel" : ""} ${u.miss?.includes(s + k) ? "bad" : ""}" data-a="pair:${s}${k}" ${gone ? "disabled" : ""}>${esc(plain(word(k)[side]))}</button>`; }).join("")).join("")}</div>`;
    case "write": return `<p class="ask">Schreibe auf Spanisch</p><p class="word">${esc(word(e.key)[1])}</p>${inp(u, "Auf Spanisch")}${u.done ? "" : KEYS}`;
    case "gap": { const [a, b] = e.es.split(/\*.+?\*/); return `<p class="ask">Welches Wort fehlt?</p><p>${esc(e.de)}</p><p class="gap" lang="es">${esc(a)}${inp(u, "Wort")}${esc(b)}</p>${u.done ? "" : KEYS}`; }
    case "dict": return `<p class="ask">Schreibe, was du hörst</p><div class="mid">${spk()}<button class="btn line" style="width:auto" data-a="slow">Langsam</button></div>${inp(u, "Ganzer Satz")}${u.done ? "" : KEYS}`;
    case "build": u.pick ||= []; return `<p class="ask">Baue den Satz</p><p class="word" style="font-size:24px">${esc(e.de)}</p><div class="slot">${u.pick.map((t, i) => `<button class="chip" data-a="unpick:${i}" ${u.done ? "disabled" : ""}>${esc(e.tiles[t])}</button>`).join("")}</div><div class="bank">${e.tiles.map((t, i) => `<button class="chip ${u.pick.includes(i) ? "used" : ""}" data-a="pick:${i}" ${u.pick.includes(i) || u.done ? "disabled" : ""}>${esc(t)}</button>`).join("")}</div>`;
    case "say": {
      const ws = plain(e.es).split(" "), txt = u.hit ? ws.map((w, i) => `<span class="${u.hit[i] ? "hit" : "miss"}">${esc(w)}</span>`).join(" ") : esc(plain(e.es));
      return `<p class="ask">Sprich laut nach</p><div class="line">${spk("s")}<span class="word" lang="es" style="font-size:28px">${txt}</span></div><p class="mut">${esc(e.de)}</p>${u.done ? "" : Speech.canListen && !u.typed ? `<div class="mid" style="padding:14px 0"><button class="play ${u.rec ? "rec" : ""}" data-a="rec" aria-label="${u.rec ? "Aufnahme beenden" : "Sprechen"}">${IC.mic}</button></div><p class="mut" style="text-align:center" role="status">${u.rec ? "Ich höre zu …" : u.hint || "Tippe auf das Mikrofon und sprich."}</p><button class="link" data-a="typed">Mikrofon klappt nicht</button>` : `${N?.ios ? '<p class="note sm">Damit die App dich hört, erlaube Mikrofon und Spracherkennung in den iPhone-Einstellungen unter „Azulejo“.</p>' : ""}<p>Tippe ins Feld und dann auf das Mikrofon deiner iPhone-Tastatur. Stelle die Tastatur vorher auf Spanisch (Weltkugel).</p>${inp(u, "Hierhin sprechen")}<div class="seg"><button class="btn line" data-a="self:0">Noch unsicher</button><button class="btn line" data-a="self:1">Klang gut</button></div><p class="sm mut">Ohne Mikrofon: anhören, laut nachsprechen und selbst einschätzen.</p>`}`;
    }
  }
}
function vFoot(e, u) {
  if (ses.kind === "place") return `<div class="foot"><div class="col stack" style="gap:6px">${e.opts ? "" : `<button class="btn" data-a="check">Weiter</button>`}<button class="link" data-a="dunno">Weiß ich nicht</button></div></div>`;
  if (u.done) {
    const sol = e.k === "gap" ? plain(e.es) : e.key ? plain(word(e.key)[0]) : e.es ? plain(e.es) : e.a, trans = e.k === "q" ? "" : e.key ? word(e.key)[1] : e.de;
    return `<div class="foot ${u.ok ? "good" : "bad"}"><div class="col"><div class="msg" role="status"><h3>${u.ok ? u.note ? "Fast perfekt" : ["¡Muy bien!", "¡Perfecto!", "¡Eso es!", "¡Genial!"][ses.i % 4] : e.k === "say" ? "Das üben wir nochmal" : "Nicht ganz"}</h3>${u.note ? `<p>${esc(u.note)}</p>` : ""}${!u.ok || u.note || e.k !== "q" && e.k !== "match" ? e.k === "match" ? "" : `<p><b lang="es">${esc(sol)}</b>${trans ? `, ${esc(trans)}` : ""}</p>` : ""}</div><button class="btn" data-a="next" id="nx">Weiter</button></div></div>`;
  }
  if (e.k === "new") return `<div class="foot"><div class="col"><button class="btn" data-a="skip">Weiter</button></div></div>`;
  const chk = ["write", "gap", "dict", "build"].includes(e.k) || (e.k === "say" && (u.typed || !Speech.canListen));
  const not = ["lis", "dict", "say"].includes(e.k) && !["test", "speak"].includes(ses.kind);
  return chk || not ? `<div class="foot"><div class="col stack" style="gap:6px">${chk ? `<button class="btn" data-a="check">Prüfen</button>` : ""}${not ? `<button class="link" data-a="skip">${e.k === "say" ? "Kann gerade nicht sprechen" : "Kann gerade nicht hören"}</button>` : ""}</div></div>` : "";
}
function vStory() {
  const L = LV[ses.id[0] - 1], s = L.stories[ses.id[2] - 1], a = ses.id[0] - 1, on = ses.playing;
  return `<div class="col ex"><section class="cover" style="--c:${COL[a]}"><div class="strip">${[0, 1, 2, 3, 4, 5].map(i => tile(a, i)).join("")}</div><div class="line"><button class="play" style="background:#fff;color:${COL[a]}" data-a="hear" aria-label="${on ? "Stopp" : "Abspielen"}">${on ? IC.stop : IC.play}</button><div><h2 lang="es">${esc(s.t)}</h2><p>${esc(s.de)}</p></div></div></section>
  <div class="prog" role="progressbar" aria-label="Fortschritt der Geschichte" aria-valuenow="${ses.cur + 1}" aria-valuemax="${s.l.length}"><i style="width:${(ses.cur + 1) / s.l.length * 100}%"></i></div>
  <div class="tog">${[["text", "Text"], ["trans", "Übersetzung"], ["slow", "Langsam"]].map(([k, t]) => `<button data-a="tog:${k}" aria-pressed="${ses[k]}">${t}</button>`).join("")}</div>
  <p class="sm mut">Es sprechen: ${s.v.map(x => esc(x[2])).join(", ")} und eine Erzählstimme.</p>
  ${ses.text || ses.trans ? `<div class="tx">${s.l.map((x, i) => `<button class="${ses.cur === i ? "cur" : ""}" data-a="line:${i}">${ses.text ? `<span lang="es">${esc(x[0])}</span>` : ""}${ses.trans ? `<small>${esc(x[1])}</small>` : ""}</button>`).join("")}</div>` : `<p class="mut">Hör erst ohne Text zu. Wenn du nicht mitkommst, blende Text oder Übersetzung ein und tippe eine Zeile an, um sie zu wiederholen.</p>`}</div>
  <div class="foot"><div class="col"><button class="btn" data-a="questions">Zu den Fragen</button></div></div>`;
}
const vPlaced = () => `<div class="ses"><div class="col ex res" style="justify-content:center;align-items:center"><div class="t pop">${tile(ses.place - 1, 0)}</div><h1>${partName(ses.place)} passt zu dir</h1><p>Dein Thema: ${LV[ses.place - 1].de}.<br>Du hattest ${ses.right} von ${ses.n} Fragen richtig.</p></div><div class="foot"><div class="col stack" style="gap:6px"><button class="btn" data-a="level:${ses.place}">Mit ${LV[ses.place - 1].c} starten</button><button class="link" data-a="close">Anderes Niveau wählen</button></div></div></div>`;
function vEnd() {
  if (ses.kind === "place") return vPlaced();
  const k = ses.kind, l = +String(ses.id || 1)[0] - 1;
  const t = k === "lesson" ? ses.fresh ? "Neue Kachel bemalt" : "Lektion aufgefrischt" : k === "story" ? "Geschichte gehört" : k === "test" ? ses.pass ? `${partName(ses.id)} ist frei` : "Noch nicht ganz" : k === "review" ? "Alles wiederholt" : "Schön gesprochen";
  return `<div class="ses"><div class="col ex res" style="justify-content:center;align-items:center">${ses.nin >= 0 ? `<div class="nin pop"><div>${ninotto(ses.nin)}</div>${k === "lesson" ? `<i>${tile(l, ses.id[2] - 1)}</i>` : ""}</div>` : `<div class="t ${k === "test" && !ses.pass ? "" : "pop"}">${tile(k === "test" ? ses.id - 1 : l, k === "lesson" ? ses.id[2] - 1 : 0)}</div>`}<h1>${t}</h1>${ses.nin >= 0 ? `<p><b>NinOtto:</b> ${LOB[ses.lob][0]} Wieder ein Training geschafft. ${LOB[ses.lob][1]}</p>${ses.neu ? `<p class="sm mut">NinOtto ist angelehnt an Nina, die Erfinderin der App. Nach jedem Training motiviert er dich ein bisschen.</p>` : ""}` : ""}${k === "test" ? `<p>${ses.right} von ${ses.n} richtig. ${ses.pass ? "Du kannst direkt dort einsteigen." : "Ab 9 richtigen Antworten wird das Level frei. Versuch es gern noch einmal."}</p>` : ""}<div class="stats" style="width:100%;margin:0;border-top:1px solid var(--line)"><div><b>${fmt(ses.pts)}</b><span>Punkte</span></div><div><b>${ses.acc} %</b><span>richtig</span></div><div><b>${st.streakOf(st.S.days)}</b><span>Tage in Folge</span></div></div>${ses.bonus ? `<p class="note sun" style="width:100%"><b>Tagesplan komplett.</b> ${ses.bonus} Bonuspunkte für dich.</p>` : ""}</div><div class="foot"><div class="col"><button class="btn" data-a="close">Fertig</button></div></div></div>`;
}
function vSes() {
  if (ses.phase === "end") return vEnd();
  const place = ses.kind === "place", e = cur(), done = ses.phase === "hear" ? 0 : ses.i / (place ? PLACE * (CEFR.length - 1) : ses.q.length);
  return `<div class="ses"><div class="col bar"><button data-a="quit" aria-label="Übung beenden">×</button><div class="prog"><i style="width:${done * 100}%"></i></div><b>${place ? `Frage ${ses.i + 1}` : `${fmt(ses.pts)} P`}</b></div>${ses.quit ? `<div class="col ex" style="justify-content:center"><h2>Wirklich aufhören?</h2><p>${place ? "Du kannst dein Niveau dann selbst einstellen." : "Deine Punkte bleiben, aber diese Übung zählt noch nicht als geschafft."}</p><button class="btn" data-a="stay">Weiter üben</button><button class="btn line" data-a="close">Beenden</button></div>` : ses.phase === "hear" ? vStory() : `<div class="col ex">${vEx(e, ses.u)}</div>${vFoot(e, ses.u)}`}</div>`;
}
function draw() {
  try { ses ? sessionStorage.setItem("azulejo-ses", JSON.stringify({ t: Date.now(), ses: { ...ses, playing: false } })) : sessionStorage.removeItem("azulejo-ses"); } catch {}
  const S = st.S, a = document.activeElement, keep = a && app.contains(a) && a.id && a.matches("input[type=text]") ? [a.id, a.value, a.selectionStart] : null;
  const loading = !S.nick && st.mode === "wait" && !waitOver;
  if (N?.install && !S.nick && !loading) { tabs.hidden = true; app.innerHTML = vInstall(); return; }
  if (!ses && !show && !loading && needTour()) { show = "tour"; step = 0; }
  tabs.hidden = !!ses || !!show || !S.nick || choosing || needLevel();
  N?.bar(!!show || (!ses && tab === "heute" && !!S.nick && !choosing && !needLevel()));
  if (ses) app.innerHTML = vSes();
  else if (show) app.innerHTML = { tour: vTour, foto: vFoto, pokal: vPokal }[show]();
  else if (!S.nick) app.innerHTML = loading ? `<div class="col head"><h2>Lernstand wird geladen …</h2></div>` : vStart();
  else if (choosing || needLevel()) app.innerHTML = vNiveau();
  else app.innerHTML = `<div class="view">${{ heute: vHeute, level: vLevel, hoeren: vHoeren, freunde: vFreunde }[tab]()}</div>`;
  if (!tabs.hidden) tabs.innerHTML = `<div>${TABS.map(([k, t, p]) => `<button data-a="tab:${k}" ${k === tab ? 'aria-current="page"' : ""}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>${t}</button>`).join("")}</div>`;
  if (keep) { const n = document.getElementById(keep[0]); if (n && !n.disabled) { n.value = keep[1]; n.focus({ preventScroll: true }); try { n.setSelectionRange(keep[2], keep[2]); } catch {} } }
}

/* ---------- Bedienung ---------- */
function party() { const p = pending(); if (p) { show = p; st.S.seen[p === "foto" ? "b2" : "ende"] = 1; st.save(); } }
// Geschichten sind vertont (audio/, Zeitmarken in audio.js). Ohne Ton, etwa offline, liest das Gerät vor: gleiche Rollen, andere Tonhöhe.
const HOCH = { no: 1.5, na: 1.7, li: 1.4, f1: 1.28, f2: 1.12, k: 1.12, aw: .85, m1: .7, m2: .6, m3: .8, am: .55, s7: .65, s8: .75, s9: .55 };
const story = () => LV[ses.id[0] - 1].stories[ses.id[2] - 1], ton = () => window.TON?.[ses.id];
function rollen(s, l) { // Zeile in Stücke [Text, Tonhöhe] teilen, wörtliche Rede steht in «»
  const k = (l[2] || "n").split(" "), v = { n: s.n, ...Object.fromEntries(s.v) }; let q = 0;
  return l[0].split(/«(.*?)»/).map((t, i) => [t.replace(/^[\s,.;]+/, ""), HOCH[v[i % 2 ? k.length > 1 ? k[q++] : k[0] : "n"]] || 1]).filter(x => /[\p{L}\d]/u.test(x[0]));
}
async function vorlesen(s, i, ok) { for (const [t, p] of rollen(s, s.l[i])) { if (!await say(t, rate() * (ses.slow ? .75 : 1), p) || !ok()) return false; } return true; }
async function hear(from = 0) {
  const me = ses, s = story(), T = ton(), tok = ses.tok = Math.random(), mine = () => ses === me && me.tok === tok; ses.playing = true;
  const zeig = i => { if (ses.cur === i && i !== from) return; ses.cur = i; draw(); $(".tx .cur")?.scrollIntoView({ block: "center", behavior: "smooth" }); };
  zeig(from);
  if (T) {
    const ok = await Speech.play(T.f, T.c[from][0], T.c.at(-1)[1], ses.slow ? .75 : 1, t => { let i = ses.cur; while (i + 1 < T.c.length && t >= T.c[i + 1][0] - .05) i++; if (mine() && i !== ses.cur) zeig(i); });
    if (!mine()) return;
    if (ok) { ses.playing = false; return draw(); }
  }
  for (let i = Math.max(from, ses.cur); i < s.l.length; i++) {
    zeig(i); const ok = await vorlesen(s, i, mine);
    if (!mine()) return;
    if (!ok) { me.playing = false; return draw(); }
    await new Promise(r => setTimeout(r, 350));
    if (!mine()) return;
  }
  ses.playing = false; draw();
}
async function zeile(i) { // eine angetippte Zeile
  const me = ses, s = story(), T = ton(), tok = ses.tok = Math.random(), mine = () => ses === me && me.tok === tok; ses.playing = false; ses.cur = i; draw();
  if (!(T && await Speech.play(T.f, T.c[i][0], T.c[i][1] + .1, ses.slow ? .75 : 1)) && mine()) vorlesen(s, i, mine);
}
function check() {
  const e = cur(), u = ses.u; u.val = $("#ans")?.value ?? "";
  if (e.k === "build") { const got = (u.pick || []).map(i => e.tiles[i]).join(" "); return got ? result(compare(got, e.es) > 0) : 0; }
  if (!u.val.trim()) return $("#ans")?.focus();
  if (e.k === "say") return judge([u.val]);
  const t = e.k === "write" ? word(e.key)[0] : e.k === "gap" ? e.a : e.es, r = compare(u.val, t);
  result(r > 0, r === 1 ? { note: "Achte auf Akzente und das ñ." } : {});
}
function judge(v) {
  const e = cur(), h = heard(v, e.es), u = ses.u;
  if (h.rate >= .7) return result(true, { hit: h.hit });
  u.try = (u.try || 0) + 1; u.hit = h.hit; u.hint = "Fast. Hör noch einmal hin und versuche es erneut.";
  u.try >= 3 ? result(false) : draw();
}
const A = {
  tab(v) { tab = v; open = null; friendMsg = confirming = ""; try { history.replaceState(null, "", "#" + v); } catch { location.hash = v; } scrollTo(0, 0); draw(); },
  go(v) { start(v, v === "story" ? newStory() : undefined); }, lesson: v => start("lesson", v), test: v => start("test", +v), story: v => start("story", v),
  goal(v) { const n = $("#nick")?.value ?? "", sh = $("#share")?.checked, o = st.S.nick ? st.S : draft; if (o === draft) { draft.nick = n; draft.share = sh; } else settings = true; o.goal = +v; if (o === st.S) { st.S.set = Date.now(); st.save(); } draw(); if ($("#nick")) { $("#nick").value = n; $("#share").checked = sh; } },
  begin() { const n = $("#nick").value.trim(); if (!n) return $("#nick").focus(); Object.assign(st.S, { nick: n, goal: draft.goal, share: $("#share").checked, set: Date.now() }); st.save(); scrollTo(0, 0); draw(); },
  saveset() { const n = $("#nick").value.trim(); if (!n) return $("#nick").focus(); Object.assign(st.S, { nick: n, share: $("#share").checked, set: Date.now() }); settings = false; st.save(); draw(); },
  tour(v) { step = Math.max(0, Math.min(TOUR.length - 1, step + +v)); scrollTo(0, 0); draw(); },
  tourend() { show = null; replay = false; st.S.seen.tour = 1; st.save(); scrollTo(0, 0); draw(); },
  show(v) { show = v; step = 0; replay = true; scrollTo(0, 0); draw(); },
  hide() { show = null; replay = false; party(); scrollTo(0, 0); draw(); },
  place: () => start("place"), dunno: () => result(false),
  level(v) { setLevel(+v); ses = null; if (!choosing) tab = "heute"; choosing = false; scrollTo(0, 0); draw(); },
  choose() { choosing = true; scrollTo(0, 0); draw(); }, nochoose() { choosing = false; scrollTo(0, 0); draw(); },
  async sharecode() { const r = await N.share(); friendMsg = { kopiert: "Der Text mit deinem Code ist kopiert.", fehler: "Teilen geht hier nicht. Schick deinen Freunden einfach deinen Code." }[r] || ""; if (friendMsg) draw(); },
  skipinstall() { N.install = false; draw(); },
  async addfriend() {
    const c = $("#code").value.trim(); if (!c) return $("#code").focus();
    friendMsg = "Einen Moment …"; draw();
    const r = await N.add(c); friendMsg = { ok: "Ihr seid jetzt befreundet.", unbekannt: "Diesen Code gibt es nicht. Prüfe ihn noch einmal.", selbst: "Das ist dein eigener Code.", voll: "Mehr als 100 Freunde gehen leider nicht." }[r] || "Das hat nicht geklappt. Prüfe deine Internetverbindung.";
    if (r === "ok" && $("#code")) $("#code").value = ""; if (!ses && tab === "freunde") draw();
  },
  async unfriend(v) { if (confirming !== v) { confirming = v; return draw(); } confirming = ""; open = null; await N.remove(v); draw(); },
  async wipe() { settings = true; if (confirming !== "wipe") { confirming = "wipe"; return draw(); } 
    const keep = [st.local, st.save]; st.local = st.save = () => {}; // sonst schreibt das Speichern beim Neuladen alles wieder zurück
    if (await N.wipe()) { try { history.replaceState(null, "", "#heute"); } catch {} location.reload(); } else { [st.local, st.save] = keep; confirming = "wipefail"; draw(); }
  },
  open(v) { confirming = ""; open = open === v ? null : v; draw(); }, cheer: v => st.cheer(v),
  say(v) { const e = cur(); say(v ? word(v)[0] : e.key ? word(e.key)[0] : e.es); }, slow() { say(cur().es, .55); },
  opt(v) { const e = cur(), u = ses.u; if (u.done) return; u.sel = +v; result(e.opts[v] === e.a); },
  pick(v) { ses.u.pick.push(+v); draw(); }, unpick(v) { ses.u.pick.splice(+v, 1); draw(); },
  pair(v) {
    const e = cur(), u = ses.u, k = v.slice(1); u.got ||= []; u.miss = [];
    if (v[0] === "l") say(word(k)[0]);
    if (!pairSel || pairSel[0] === v[0]) pairSel = v;
    else { if (pairSel.slice(1) === k) u.got.push(k); else { u.miss = [pairSel, v]; u.err = (u.err || 0) + 1; } pairSel = null; }
    if (u.got.length === 4) result(true); else draw();
  },
  key(v) { const i = $("#ans"); if (!i) return; const p = i.selectionStart ?? i.value.length; i.setRangeText(v, p, i.selectionEnd ?? p, "end"); i.focus(); ses.u.val = i.value; },
  check, next, skip() { const e = cur(); if (e.k !== "new") { const k = e.k === "say" ? ["say"] : ["lis", "dict"]; ses.q = ses.q.filter((x, i) => i <= ses.i || !k.includes(x.k)); } next(); },
  typed() { stopRec?.(); ses.u.typed = true; ses.u.rec = false; draw(); $("#ans")?.focus(); }, self: v => result(+v ? "half" : false),
  rec() {
    const u = ses.u; if (u.rec) return stopRec?.(); u.rec = true; u.hint = ""; draw();
    stopRec = Speech.listen(r => { if (ses?.u !== u || u.done) return; u.rec = false; if (r.text) return judge(r.text); u.hint = r.err === "no-speech" ? "Ich habe nichts gehört. Versuch es noch einmal." : "Das Mikrofon hat nicht reagiert. Versuch es noch einmal."; draw(); });
  },
  hear() { if (ses.playing) { ses.tok = 0; ses.playing = false; Speech.stop(); draw(); } else hear(ses.cur + 1 >= LV[ses.id[0] - 1].stories[ses.id[2] - 1].l.length || ses.cur < 0 ? 0 : ses.cur); },
  line(v) { zeile(+v); },
  tog(v) { ses[v] = !ses[v]; if (v === "slow") Speech.tempo(ses.slow ? .75 : 1); draw(); }, questions() { Speech.stop(); ses.tok = 0; ses.playing = false; ses.phase = "q"; scrollTo(0, 0); draw(); },
  quit() { Speech.stop(); ses.tok = 0; ses.playing = false; if (ses.i || ses.u.done) { ses.quit = true; draw(); } else A.close(); }, stay() { ses.quit = false; draw(); },
  close() { Speech.stop(); stopRec?.(); ses = null; party(); st.save(); scrollTo(0, 0); draw(); }
};
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-a]"); if (!b || b.disabled) return;
  const s = b.dataset.a, i = s.indexOf(":"); A[i < 0 ? s : s.slice(0, i)]?.(i < 0 ? undefined : s.slice(i + 1));
});
document.addEventListener("pointerdown", ev => { if (ev.target.closest(".keys")) ev.preventDefault(); });
document.addEventListener("input", ev => { if (ev.target.id === "ans") ses.u.val = ev.target.value; if (ev.target.id === "nick" && !st.S.nick) draft.nick = ev.target.value; if (ev.target.id === "share" && !st.S.nick) draft.share = ev.target.checked; });
document.addEventListener("keydown", ev => { if (ev.key !== "Enter" || !ses || ev.target.tagName === "BUTTON" || ses.quit) return; ev.preventDefault(); ses.u.done ? next() : ses.phase === "q" && $("[data-a=check]") && check(); });
for (const t of ["pointerdown", "keydown"]) addEventListener(t, () => lastTouch = Date.now(), true);
addEventListener("hashchange", () => { const h = location.hash.slice(1); if (TABS.some(t => t[0] === h) && h !== tab) { tab = h; if (!ses) draw(); } });
setInterval(() => { if (ses && ses.kind !== "place" && ses.phase !== "end" && !document.hidden && (Date.now() - lastTouch < 45000 || speaking || ses.playing)) st.addDay("s", 5); }, 5000);
addEventListener("visibilitychange", () => { if (document.hidden) st.save(); else if (!ses) draw(); });

let drawT = 0;
st.onchange = () => { if (ses) return; clearTimeout(drawT); drawT = setTimeout(() => { if (!ses && !(st.S.nick && document.activeElement?.id === "nick")) { settings = !!$("#set")?.open; const start = !st.S.nick && $("#nick"); if (!start && !(show && show !== "tour")) { if (show === "tour" && st.S.seen.tour && !replay) show = null; draw(); } } }, 60); };
function boot(d) {
  try { const r = JSON.parse(sessionStorage.getItem("azulejo-ses")); if (r && Date.now() - r.t < 18e5 && st.S.nick) ses = r.ses; } catch {}
  if (ses?.kind === "story" && ses.phase === "hear" && ton()) Speech.load(ton().f);
  if (d?.ses && st.S.nick) ses = d.ses; if (d?.tab) tab = d.tab; if (d?.draft) draft = d.draft;
  if (ses?.u) { ses.u.rec = false; ses.playing = false; }
  draw(); st.boot(); setTimeout(() => { waitOver = true; if (!st.S.nick && !ses && !$("#nick")) draw(); }, 8000);
}
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ tab, ses: ses && { ...ses, playing: false }, draft }));
hot?.ready ? hot.ready(boot) : boot(hot?.data);
}
