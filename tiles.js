// Zeichnet die Kacheln: ein Muster pro Level, je Lektion leicht anders gefärbt und gedreht.
{
const COL = ["#1b4fc0", "#e08600", "#c93a22", "#1c8257", "#7b3473", "#0f7f8c", "#c02a63", "#34408f"];
const SUN = "#ffc42e";
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i * 360 / n)).join("");
const rot = (a, s) => `<g transform="rotate(${a} 50 50)">${s}</g>`;
const corners = (r, c) => [[0, 0], [100, 0], [0, 100], [100, 100]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join("");
const MOTIF = [
  (a, b) => corners(26, a) + corners(15, b) + `<rect x="25" y="25" width="50" height="50" fill="${a}"/><rect x="25" y="25" width="50" height="50" fill="${a}" transform="rotate(45 50 50)"/><circle cx="50" cy="50" r="17" fill="#fff"/><circle cx="50" cy="50" r="9" fill="${b}"/>`,
  (a, b) => corners(20, "#1c8257") + rep(4, d => rot(d + 45, `<path d="M50 24C38 14 40 4 50-4C60 4 62 14 50 24Z" fill="#1c8257"/>`)) + `<circle cx="50" cy="50" r="27" fill="${a}"/>` + rep(8, d => rot(d, `<path d="M50 46L45 28Q50 24 55 28Z" fill="${b}"/>`)) + `<circle cx="50" cy="50" r="3" fill="#fff"/>`,
  (a, b) => corners(30, b) + corners(18, a) + rep(4, d => rot(d, `<path d="M50 50C30 34 36 10 50 5C64 10 70 34 50 50Z" fill="${a}"/><path d="M50 38C44 30 46 20 50 16C54 20 56 30 50 38Z" fill="#fff"/>`)) + `<circle cx="50" cy="50" r="8" fill="${b}"/>`,
  (a, b) => rep(4, d => rot(d, `<path d="M0 0H34L0 34Z" fill="${a}"/><path d="M50 0L62 14L50 28L38 14Z" fill="${b}"/>`)) + rep(8, d => rot(d, `<path d="M50 50L41 30L50 17L59 30Z" fill="${a}"/>`)) + `<circle cx="50" cy="50" r="10" fill="#fff"/><circle cx="50" cy="50" r="5" fill="${b}"/>`,
  (a, b) => [[0, 0], [100, 100]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="62" fill="${a}"/><circle cx="${x}" cy="${y}" r="47" fill="#fff"/><circle cx="${x}" cy="${y}" r="35" fill="${b}"/><circle cx="${x}" cy="${y}" r="19" fill="${a}"/>`).join("") + `<circle cx="86" cy="14" r="8" fill="${b}"/><circle cx="14" cy="86" r="8" fill="${b}"/>`,
  (a, b) => corners(24, a) + corners(11, "#fff") + `<circle cx="50" cy="50" r="38" fill="${a}"/><circle cx="50" cy="50" r="30" fill="#fff"/>` + rep(6, d => rot(d, `<circle cx="50" cy="32" r="9" fill="${b}"/>`)) + `<circle cx="50" cy="50" r="12" fill="${a}"/>`,
  (a, b) => corners(17, b) + rep(16, d => rot(d, `<path d="M46 26L50 4L54 26Z" fill="${d % 45 ? b : a}"/>`)) + `<circle cx="50" cy="50" r="25" fill="${a}"/><circle cx="50" cy="50" r="17" fill="#fff"/><circle cx="50" cy="50" r="10" fill="${b}"/>`,
  (a, b) => corners(34, a) + corners(25, "#fff") + corners(14, b) + rep(4, d => rot(d + 45, `<path d="M50 50Q30 38 50 6Q70 38 50 50Z" fill="${a}"/>`)) + rep(4, d => rot(d, `<path d="M50 50L42 32L50 14L58 32Z" fill="${b}"/>`)) + `<circle cx="50" cy="50" r="7" fill="#fff"/>`
];
window.COL = COL;
window.tile = (lv, i, on = true) => {
  const flip = i % 2, a = on ? COL[lv] : "#ffffff", b = on ? (flip ? "#58b7d6" : SUN) : "#ffffff";
  const turn = lv === 4 && flip ? 90 : 0;
  let m = MOTIF[lv](a, b);
  if (!on) m = m.replace(/fill="#[0-9a-f]+"/g, 'fill="none" stroke="currentColor" stroke-width="1.6"');
  return `<svg viewBox="0 0 100 100" aria-hidden="true">${on ? '<rect width="100" height="100" fill="#fff"/>' : ""}<g transform="rotate(${turn} 50 50)">${m}</g></svg>`;
};
}
