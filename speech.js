// Vorlesen, Spracherkennung und Antwortvergleich.
{
const synth = window.speechSynthesis, N = window.AzulejoNative?.ios ? window.AzulejoNative : null; // N nur in der iPhone-App
let voice = null, tts = null, run = 0, keep = null, audio = null;
const blobs = {}; // geladene Hörgeschichten: Adresse -> Blob-Adresse
const pick = () => {
  const v = (synth?.getVoices?.() || []).filter(x => /^es/i.test(x.lang));
  voice = v.find(x => /premium|enhanced|siri/i.test(x.name) && /ES$/i.test(x.lang)) || v.find(x => /ES$/i.test(x.lang)) || v[0] || null;
};
pick(); synth?.addEventListener?.("voiceschanged", pick);
window.claude?.use?.("tts").then(t => tts = t).catch(() => {});

const plain = s => s.split("|")[0].replace(/[*«»]/g, "");
const Speech = window.Speech = {
  plain,
  stop() { run++; if (N) N.stop(); else try { synth?.cancel(); } catch {} try { tts?.stop(); } catch {} audio?.pause(); },
  // Vertonte Geschichte vorab laden, damit sie beim Tippen sofort startet
  load(url) { return blobs[url] ? Promise.resolve() : fetch(url).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => { for (const k in blobs) if (!audio || audio.src !== blobs[k]) { URL.revokeObjectURL(blobs[k]); delete blobs[k]; } blobs[url] = URL.createObjectURL(b.type.startsWith("audio") ? b : new Blob([b], { type: "audio/mpeg" })); }).catch(() => {}); },
  tempo(rate) { if (audio) audio.playbackRate = audio.defaultPlaybackRate = rate; },
  // Spielt den Ausschnitt from bis to (Sekunden). Löst mit true auf, wenn er zu Ende ist; false, wenn abgebrochen oder nicht möglich.
  play(url, from, to, rate, tick) {
    Speech.stop(); const id = run, a = audio ||= new Audio(), src = blobs[url] || new URL(url, document.baseURI).href;
    if (a.src !== src) { a.src = src; a.preload = "auto"; }
    a.preservesPitch = a.webkitPreservesPitch = true; Speech.tempo(rate);
    return new Promise(res => {
      let sought = false, last = -1, moved = Date.now();
      const end = ok => { clearInterval(t); a.onerror = a.onloadedmetadata = null; if (id === run) a.pause(); res(ok && id === run); };
      const seek = () => { if (sought || a.readyState < 1) return; sought = true; a.currentTime = from; a.muted = false; Speech.tempo(rate); };
      const t = setInterval(() => {
        if (id !== run) return end(false);
        seek(); const c = a.currentTime;
        if (c !== last) { last = c; moved = Date.now(); } else if (Date.now() - moved > 8000) return end(false);
        if (sought && !a.seeking && c >= from - .3) { if (c >= to || a.ended) return end(true); tick?.(c); }
      }, 60);
      a.onerror = () => end(false); a.onloadedmetadata = seek; a.muted = true; seek();
      a.play()?.catch(() => end(false));
    });
  },
  // Löst mit true auf, wenn fertig gesprochen; false, wenn abgebrochen oder nicht möglich.
  say(text, rate = .9, pitch = 1) {
    Speech.stop(); const id = run; text = plain(text);
    if (N) return N.speak(text, rate, pitch).then(ok => ok && id === run);
    if (!voice) pick();
    if (!voice && tts) return tts.speak(text, { rate: Math.max(.7, rate), language: "es" }).then(() => id === run, () => false);
    if (!synth) return Promise.resolve(false);
    return new Promise(res => {
      const u = keep = new SpeechSynthesisUtterance(text);
      u.lang = voice?.lang || "es-ES"; if (voice) u.voice = voice; u.rate = rate; u.pitch = pitch;
      const end = ok => { clearTimeout(t); res(ok && id === run); };
      const t = setTimeout(() => end(true), 3000 + text.length * 130 / rate);
      u.onend = () => end(true); u.onerror = () => end(false);
      setTimeout(() => id === run ? synth.speak(u) : end(false), 40);
    });
  },
  canListen: N ? !!N.listen : !!(window.SpeechRecognition || window.webkitSpeechRecognition),
  // cb({text}) mit bis zu 3 Varianten | cb({err})
  listen(cb) {
    Speech.stop();
    if (N) return N.listen(r => { if (r.err === "not-allowed") Speech.canListen = false; cb(r); });
    const R = window.SpeechRecognition || window.webkitSpeechRecognition, r = new R();
    r.lang = "es-ES"; r.maxAlternatives = 3; r.interimResults = false;
    let done = false; const fin = x => { if (!done) { done = true; clearTimeout(t); cb(x); } };
    const t = setTimeout(() => { try { r.stop(); } catch {} setTimeout(() => fin({ err: "no-speech" }), 1500); }, 9000);
    r.onresult = e => fin({ text: Array.from(e.results[0], a => a.transcript) });
    r.onerror = e => { if (/not-allowed|audio-capture|service/.test(e.error)) Speech.canListen = false; fin({ err: e.error }); };
    r.onend = () => setTimeout(() => fin({ err: "no-speech" }), 300);
    try { r.start(); } catch { fin({ err: "no-speech" }); }
    return () => { try { r.stop(); } catch {} };
  }
};
const NUM = { 1: "uno", 2: "dos", 3: "tres", 5: "cinco", 7: "siete", 8: "ocho", 9: "nueve", 10: "diez", 20: "veinte" };
const clean = s => s.toLowerCase().replace(/\([^)]*\)/g, "").replace(/[¿?¡!.,:;«»"„“'’…*-]/g, " ").replace(/\s+/g, " ").trim();
const bare = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const lev = (a, b) => { let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q; } return p[b.length]; };
// 2 = richtig, 1 = richtig bis auf Akzente, 0 = falsch
window.compare = (input, target) => {
  let best = 0;
  for (const t of target.split("|")) { const a = clean(input), b = clean(t); if (a === b) return 2; if (a && bare(a) === bare(b)) best = 1; }
  return best;
};
// Welche Wörter des Zielsatzes wurden gehört?
window.heard = (variants, target) => {
  const want = clean(plain(target)).split(" ");
  let best = null;
  for (const v of variants) {
    const got = clean(v.replace(/\d+/g, n => NUM[n] || n)).split(" ").map(bare), hit = []; let from = 0;
    for (const w of want) {
      const b = bare(w), i = got.findIndex((g, k) => k >= from && (g === b || (b.length > 3 && lev(g, b) <= 1)));
      hit.push(i >= 0); if (i >= 0) from = i + 1;
    }
    const n = hit.filter(Boolean).length; if (!best || n > best.n) best = { n, hit, rate: n / want.length };
  }
  return best;
};
}
