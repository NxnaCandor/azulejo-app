// Lernstand: sofort im Gerät (localStorage), dazu dauerhaft in der Datenbank der Seite.
// Alle Stände werden zusammengeführt (merge), nie blind überschrieben.
{
const LS = "azulejo-v1";
const blank = () => ({ nick: "", goal: 15, share: true, set: 0, start: 0, unlock: 1, done: {}, srs: {}, stories: {}, days: {}, seen: {} });
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const dayNum = s => { const [y, m, d] = s.split("-").map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
const isoOf = n => new Date(n * 864e5).toISOString().slice(0, 10); // n stammt aus dayNum, daher UTC
const canon = v => v && typeof v === "object" ? (Array.isArray(v) ? "[" + v.map(canon) + "]" : "{" + Object.keys(v).sort().map(k => k + ":" + canon(v[k])) + "}") : JSON.stringify(v);
const maxMap = (a = {}, b = {}) => { const o = { ...a }; for (const k in b) o[k] = Math.max(o[k] || 0, b[k] || 0); return o; };
function merge(a, b) {
  const s = (b.set || 0) > (a.set || 0) ? b : a, o = blank();
  Object.assign(o, { nick: s.nick || a.nick || b.nick || "", goal: s.goal || 15, share: s.share !== false, set: s.set || 0 });
  o.start = s.start || a.start || b.start || 0; // gewähltes Einstiegslevel, 0 = noch nicht gewählt
  o.unlock = Math.max(a.unlock || 1, b.unlock || 1);
  o.done = maxMap(a.done, b.done);
  o.stories = maxMap(a.stories, b.stories);
  o.seen = maxMap(a.seen, b.seen); // tour, b2, ende, n0 bis n14 und nz (NinOtto)
  for (const d of new Set([...Object.keys(a.days || {}), ...Object.keys(b.days || {})])) o.days[d] = maxMap(a.days?.[d], b.days?.[d]);
  o.srs = { ...(a.srs || {}) };
  for (const k in b.srs || {}) if (!o.srs[k] || b.srs[k][2] > o.srs[k][2]) o.srs[k] = b.srs[k];
  return o;
}
const Store = window.Store = {
  S: blank(), uid: null, mode: "wait", friends: [], cheers: [], myCheers: {}, onchange() {},
  iso, dayNum, isoOf, today: () => iso(new Date()),
  day(d = Store.today()) { return Store.S.days[d] || {}; },
  addDay(k, n) { const t = Store.today(), o = Store.S.days[t] ||= {}; o[k] = (o[k] || 0) + n; Store.local(); },
  local() { const j = JSON.stringify(Store.S); try { localStorage.setItem(LS, j); } catch {} window.AzulejoNative?.keep(j); },
  save() { Store.local(); clearTimeout(timer); timer = setTimeout(push, 1500); },
  streakOf(days) { // eine ausgelassene Tagesration in 7 Tagen („Siesta“) bricht die Serie nicht
    let n = dayNum(Store.today()), c = 0, lastGap = Infinity;
    const has = x => (days[isoOf(x)]?.p || 0) > 0;
    if (!has(n)) n--;
    for (;;) {
      if (has(n)) { c++; n--; }
      else if (has(n - 1) && lastGap - n >= 7) { lastGap = n; n--; }
      else return c;
    }
  },
  total: () => Object.values(Store.S.days).reduce((a, d) => a + (d.p || 0), 0),
  async cheer(id) {
    Store.myCheers = { ...Store.myCheers, [id]: Store.today() };
    Store.onchange();
    try { await db.doc("cheers/" + Store.uid).set({ to: Store.myCheers }); return true; } catch { return false; }
  }
};
let db = null, timer, busy = false, again = false, seen = null, seenScore = null, serverRead = false;
try { const r = localStorage.getItem(LS); if (r) Store.S = merge(blank(), JSON.parse(r)); } catch {}

function score() {
  const S = Store.S, days = {}, from = dayNum(Store.today()) - 13;
  for (const d in S.days) if (dayNum(d) >= from && S.days[d].p) days[d] = { p: S.days[d].p, m: Math.round((S.days[d].s || 0) / 60) };
  const mins = Math.round(Object.values(S.days).reduce((a, d) => a + (d.s || 0), 0) / 60);
  return { nick: S.nick, total: Store.total(), mins, words: Object.keys(S.srs).length, streak: Store.streakOf(S.days), stories: Object.keys(S.stories).length, done: Object.keys(S.done).sort().join(" "), days };
}
async function push() {
  if (!db || !Store.uid || !serverRead || Store.mode === "readonly") return;
  if (busy) { again = true; return; }
  busy = true;
  try {
    const c = canon(Store.S);
    if (c !== seen) { await db.doc(`data/users/${Store.uid}/state`).set(JSON.parse(JSON.stringify(Store.S))); seen = c; }
    if (Store.S.nick) {
      if (Store.S.share) { const sc = score(), k = canon(sc); if (k !== seenScore) { await db.doc("scores/" + Store.uid).set(sc); seenScore = k; } }
      else if (seenScore !== "off") { await db.doc("scores/" + Store.uid).delete(); seenScore = "off"; }
    }
    if (Store.mode !== "ok") { Store.mode = "ok"; Store.onchange(); }
  } catch (e) {
    Store.mode = e?.code === "invalid_argument" ? "readonly" : "offline";
    if (Store.mode === "offline") setTimeout(() => { again = false; push(); }, 20000);
    Store.onchange();
  }
  busy = false;
  if (again) { again = false; push(); }
}
Store.boot = async () => {
  if (window.AzulejoNative) try { const r = await AzulejoNative.load(); if (r) Store.S = merge(Store.S, JSON.parse(r)); } catch {}
  if (!window.claude?.use) { Store.mode = "local"; return Store.onchange(); }
  const [d, u] = await Promise.all([claude.use("db"), claude.use("user")]).catch(() => [null, null]);
  Store.owner = (await u?.isOwner?.()) ?? false;
  Store.uid = (await u?.id?.()) ?? null;
  if (!d || !Store.uid) { Store.mode = "local"; return Store.onchange(); }
  db = d;
  const dead = () => { Store.mode = "offline"; Store.onchange(); };
  db.doc(`data/users/${Store.uid}/state`).onSnapshot(s => {
    const r = s.exists ? s.data() : null;
    if (r) Store.S = merge(Store.S, r);
    if (s.metadata.fromCache) return Store.onchange();
    serverRead = true; if (r) seen = canon(r);
    if (Store.mode === "wait") Store.mode = "ok";
    Store.local(); Store.onchange();
    if (!s.metadata.hasPendingWrites && (Store.S.nick || r) && canon(Store.S) !== seen) Store.save();
  }, dead);
  db.collection("scores").onSnapshot(s => {
    Store.friends = s.docs.map(x => ({ ...x.data(), id: x.id }));
    Store.onchange();
  }, () => {});
  db.collection("cheers").onSnapshot(s => {
    Store.cheers = s.docs.filter(x => x.id !== Store.uid && x.data().to?.[Store.uid]).map(x => ({ id: x.id, d: String(x.data().to[Store.uid]) }));
    const mine = s.docs.find(x => x.id === Store.uid); if (mine) Store.myCheers = { ...mine.data().to, ...Store.myCheers };
    Store.onchange();
  }, () => {});
};
}
