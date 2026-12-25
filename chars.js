// Figuren: Martin aus Buenos Aires, seine Freundin Lisa und der Pokal.
{
const curl = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#2b1a12"/>`;
window.martin = (label = "Martin") => `<svg viewBox="0 0 200 210" role="img" aria-label="${label}">
<path d="M22 210C22 168 52 154 100 154S178 168 178 210Z" fill="#fff"/>
<path d="M44 164L60 157V210H40V166ZM88 154H112V210H88ZM140 157L156 163L160 210H140Z" fill="#6cb8e6"/>
<path d="M22 210C22 184 32 170 50 162L42 210ZM178 210C178 184 168 170 150 162L158 210Z" fill="#6cb8e6"/>
<path d="M80 130H120V156C116 170 84 170 80 156Z" fill="#cf9065"/>
<path d="M76 154Q100 176 124 154L130 158Q100 188 70 158Z" fill="#1b4fc0"/>
<ellipse cx="54" cy="94" rx="9" ry="13" fill="#cf9065"/><ellipse cx="146" cy="94" rx="9" ry="13" fill="#cf9065"/>
<path d="M56 78C56 44 144 44 144 78V102C144 132 122 148 100 148S56 132 56 102Z" fill="#e3a87c"/>
<path d="M56 96C60 104 66 108 76 107Q100 98 124 107C134 108 140 104 144 96V104C144 134 122 150 100 150S56 134 56 104Z" fill="#3a241a"/>
<path d="M80 117Q100 110 120 117Q116 136 100 136T80 117Z" fill="#fff"/><path d="M84 126Q100 134 116 126Q110 136 100 136T84 126Z" fill="#d9534a"/>
${curl(60, 64, 15)}${curl(74, 48, 17)}${curl(94, 40, 18)}${curl(116, 42, 18)}${curl(134, 54, 16)}${curl(142, 68, 12)}${curl(56, 78, 9)}${curl(104, 54, 13)}${curl(84, 58, 12)}${curl(124, 60, 11)}
<path d="M70 79Q79 73 88 78M112 78Q121 73 130 79" stroke="#2b1a12" stroke-width="5" stroke-linecap="round" fill="none"/>
<ellipse cx="80" cy="89" rx="5" ry="6" fill="#2b1a12"/><ellipse cx="120" cy="89" rx="5" ry="6" fill="#2b1a12"/><circle cx="82" cy="87" r="1.8" fill="#fff"/><circle cx="122" cy="87" r="1.8" fill="#fff"/>
<path d="M100 90Q107 101 98 103" stroke="#b87449" stroke-width="3.500" fill="none" stroke-linecap="round"/>
<path d="M163 176L178 138L185 136" stroke="#aeb9cc" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M142 178Q138 206 158 208T178 178Z" fill="#8a4b22"/><rect x="139" y="172" width="42" height="9" rx="4.500" fill="#c3cddd"/><ellipse cx="156" cy="173" rx="13" ry="4" fill="#4d8b3a"/>
<path d="M134 196Q144 186 156 191Q162 195 154 199L160 201Q160 207 150 210H132Z" fill="#e3a87c"/></svg>`.replace(/(\d)\.500/g, "$1.5");

const potato = (skin, dark, extra = "") => `<path d="M80 34C112 28 134 56 133 92S116 158 80 159S28 136 27 96S46 40 80 34Z" fill="${skin}"/>
<path d="M80 159C116 158 133 128 133 92C133 80 131 69 126 60C126 112 104 142 50 147C58 155 68 159 80 159Z" fill="${dark}" opacity=".45"/>
${extra}<g fill="${dark}"><ellipse cx="54" cy="62" rx="4" ry="2.5"/><ellipse cx="108" cy="58" rx="3.5" ry="2.200"/><ellipse cx="46" cy="124" rx="3.5" ry="2.200"/><ellipse cx="112" cy="126" rx="4.500" ry="2.8"/><ellipse cx="84" cy="146" rx="3" ry="2"/></g>`;
const face = `<ellipse cx="62" cy="86" rx="10" ry="12" fill="#fff"/><ellipse cx="98" cy="86" rx="10" ry="12" fill="#fff"/><circle cx="64" cy="88" r="5.500" fill="#2b1a12"/><circle cx="96" cy="88" r="5.500" fill="#2b1a12"/><circle cx="66" cy="86" r="1.8" fill="#fff"/><circle cx="98" cy="86" r="1.8" fill="#fff"/>
<path d="M51 74L46 69M55 71L52 65M109 74L114 69M105 71L108 65" stroke="#2b1a12" stroke-width="3" stroke-linecap="round"/><path d="M64 109Q80 126 96 109Q92 122 80 122T64 109Z" fill="#a3322a"/>`;
const bow = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0L-11-7V7ZM0 0L11-7V7Z" fill="#d23a2a"/><circle r="3.500" fill="#ffc42e"/></g>`;
const fix = s => s.replace(/(\d)\.(\d)00/g, "$1.$2");
window.lisa = (label = "Lisa, eine Kartoffel") => fix(`<svg viewBox="0 0 160 200" role="img" aria-label="${label}">
<path d="M64 154V184M96 154V184" stroke="#b9803f" stroke-width="8" stroke-linecap="round"/><path d="M52 190Q52 180 66 180H70V192H52ZM108 190Q108 180 94 180H90V192H108Z" fill="#d23a2a"/>
<path d="M30 104Q12 108 10 90M130 104Q150 98 150 78" stroke="#b9803f" stroke-width="8" stroke-linecap="round" fill="none"/>
<path d="M54 44Q40 34 32 18M58 40Q54 26 58 12M106 44Q120 34 128 18M102 40Q106 26 102 12" stroke="#7aa84a" stroke-width="7" stroke-linecap="round" fill="none"/>
<g fill="#5d9140"><ellipse cx="29" cy="14" rx="9" ry="5.500" transform="rotate(50 29 14)"/><ellipse cx="59" cy="9" rx="9" ry="5" transform="rotate(-70 59 9)"/><ellipse cx="131" cy="14" rx="9" ry="5.500" transform="rotate(-50 131 14)"/><ellipse cx="101" cy="9" rx="9" ry="5" transform="rotate(70 101 9)"/></g>
${potato("#e2b065", "#a8702f")}<circle cx="48" cy="104" r="8" fill="#ef8d6b" opacity=".7"/><circle cx="112" cy="104" r="8" fill="#ef8d6b" opacity=".7"/>${face}${bow(52, 42, -28)}${bow(108, 42, 28)}</svg>`);
window.pokal = () => fix(`<svg viewBox="0 0 220 290" role="img" aria-label="Goldener Pokal in Form einer Kartoffel">
<g fill="none" stroke="#e0a010" stroke-width="13"><path d="M62 92C18 78 14 146 62 146"/><path d="M158 92C202 78 206 146 158 146"/></g>
<g transform="translate(30 6)">${potato("#ffcf45", "#c98a08", '<path d="M50 66Q58 50 74 47" stroke="#fff3c4" stroke-width="8" stroke-linecap="round" fill="none"/>')}${face}</g>
<path d="M94 163H126L132 196H88Z" fill="#e0a010"/><rect x="70" y="194" width="80" height="16" rx="6" fill="#ffcf45"/>
<path d="M54 210H166L174 280H46Z" fill="#12368c"/><rect x="66" y="226" width="88" height="38" rx="5" fill="#ffcf45"/>
<text x="110" y="242" text-anchor="middle" font-family="Gabarito,sans-serif" font-weight="800" font-size="13" fill="#0c1f4d">Deutsche</text><text x="110" y="257" text-anchor="middle" font-family="Gabarito,sans-serif" font-weight="800" font-size="13" fill="#0c1f4d">Kartoffel</text></svg>`);
}
