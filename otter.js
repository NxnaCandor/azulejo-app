// NinOtto, der Otter: gratuliert nach jedem geschafften Training. Angelehnt an Nina, die Erfinderin der App.
// Baukasten: Kopf um (0,0), Körper ab Hals (0,0) nach unten. Jede der 15 Haltungen füllt ein Feld von 240 x 240.
{
const C={fur:"#96623d",fd:"#744729",cream:"#f1dcbd",nose:"#2b1a12",suit:"#111a33",suit2:"#2a3a63",seam:"#7f93c4",white:"#fff",msh:"#ccd8ee",lens:"#3c3a78",lens2:"#6c69b8",tank:"#c3cddd",tankd:"#93a1ba",sun:"#ffc42e",red:"#d9534a",hair:"#c08a52",hair2:"#8a5a34",blue:"#1b4fc0"};
const g=(t,s)=>`<g transform="${t}">${s}</g>`;
const line=(d,c,w,x="")=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`;
const eye=(x,k,lens)=>{const w=lens?"#fff":C.nose;
 if(k==="happy")return line(`M${x-9} -12Q${x} -24 ${x+9} -12`,w,4.5);
 if(k==="star")return `<path transform="translate(${x} -15) scale(1.15)" d="M0-10L2.9-3.6 9.8-2.9 4.6 1.8 6.1 8.6 0 5 -6.1 8.6 -4.6 1.8 -9.8-2.9 -2.9-3.6Z" fill="${C.sun}"/>`;
 return lens?`<ellipse cx="${x}" cy="-15" rx="8.500" ry="9.500" fill="#fff"/><circle cx="${x+1}" cy="-14" r="5.500" fill="${C.nose}"/><circle cx="${x+3}" cy="-16.500" r="1.900" fill="#fff"/>`
 :`<ellipse cx="${x}" cy="-13" rx="6.500" ry="7.500" fill="${C.nose}"/><circle cx="${x+2.200}" cy="-16" r="2.200" fill="#fff"/>`};
const hair=(k="wind")=>k==="none"?"":`<path d="M-22-43C-14-58 8-62 26-58C40-55 52-60 62-68C60-56 50-47 40-45C50-44 58-46 66-51C60-38 44-34 30-37C12-42-6-44-22-43Z" fill="${C.hair}"/>${line("M-8-49C8-55 26-52 42-52M4-46C18-48 34-43 50-45",C.hair2,2.2)}`;
const maskShape="M-39-37Q0-43 39-37Q51-34 50-17C49 3 37 13 24 11Q15 9 11-1Q7-9 0-9T-11-1Q-15 9-24 11C-37 13-49 3-50-17Q-51-34-39-37Z";
const lens="M-37-31Q0-36 37-31Q45-29 44-17C43-1 34 6 25 5Q19 4 15-5Q10-15 0-15T-15-5Q-19 4-25 5C-34 6-43-1-44-17Q-45-29-37-31Z";
const mask=(eyes,wink)=>`<path d="${maskShape}" fill="#fff"/><path d="M-11-1Q-7-9 0-9T11-1L15 10Q8 17 0 17T-15 10Z" fill="#fff"/><path d="M-9 9Q0 14 9 9" fill="none" stroke="${C.msh}" stroke-width="3" stroke-linecap="round"/><path d="${lens}" fill="${C.lens}"/><path d="M-34-28L-22-31L-36-4Q-42-10-41-18Q-41-26-34-28Z" fill="${C.lens2}"/><path d="M20-31L28-30L16-12L13-16Z" fill="${C.lens2}"/>${eye(-23,wink?"happy":eyes,1)}${eye(23,eyes,1)}`;
const head=({eyes="open",mouth="smile",m="on",reg=0,wink=0,hairk="wind",ring=1,cheeks=1}={})=>`
<circle cx="-46" cy="-24" r="12" fill="${C.fd}"/><circle cx="46" cy="-24" r="12" fill="${C.fd}"/><circle cx="-46" cy="-23" r="6" fill="#c98e63"/><circle cx="46" cy="-23" r="6" fill="#c98e63"/>
${ring?`<circle cx="-54" cy="-10" r="5" fill="none" stroke="#e6ecf7" stroke-width="2.500"/>`:""}
<path d="M-54 4C-56-32-30-48 0-48S56-32 54 4C53 32 30 46 0 46S-53 32-54 4Z" fill="${C.fur}"/>
${m==="on"?line("M-53-20H53",C.suit,9):""}
<path d="M-41 16C-43-1-22-4 0-4S43-1 41 16C39 36 20 43 0 43S-39 36-41 16Z" fill="${C.cream}"/>
${cheeks&&m!=="on"?`<circle cx="-39" cy="8" r="7" fill="#ef8d6b" opacity=".55"/><circle cx="39" cy="8" r="7" fill="#ef8d6b" opacity=".55"/>`:""}
${hair(hairk)}
${line("M-30 20L-60 15M-30 26L-59 29M30 20L60 15M30 26L59 29","#fff",2,'opacity=".85"')}
${mouth==="open"?`<path d="M-17 20Q0 25 17 20Q16 39 0 39T-17 20Z" fill="#7d2420"/><path d="M-10 32Q0 26 10 32Q7 39 0 39T-10 32Z" fill="${C.red}"/>`:mouth==="smile"?line("M-15 22Q-8 31 0 23Q8 31 15 22",C.nose,3.5):""}
${m==="on"?mask(eyes,wink):`${eye(-22,wink?"happy":eyes)}${eye(22,eyes)}<path d="M-13 1Q0-7 13 1Q12 14 0 17Q-12 14-13 1Z" fill="${C.nose}"/><ellipse cx="-4" cy="2" rx="4" ry="2" fill="#fff" opacity=".45"/>${line("M0 16V22",C.nose,3)}`}
${m==="up"?`${line("M-50-34Q0-44 50-34",C.suit,8)}${g("translate(0 -44) scale(.8 .7)",mask0())}`:""}
${reg?regulator():""}`;
const mask0=()=>`<path d="${maskShape}" fill="#fff"/><path d="${lens}" fill="${C.lens}"/><path d="M-34-28L-22-31L-36-4Q-42-10-41-18Q-41-26-34-28Z" fill="${C.lens2}"/><path d="M20-31L28-30L16-12L13-16Z" fill="${C.lens2}"/>`;
const regulator=()=>`<rect x="-21" y="16" width="42" height="27" rx="11" fill="${C.suit}"/><rect x="-14" y="21" width="28" height="17" rx="7" fill="${C.suit2}"/>${line("M-7 26H7M-7 31H7",C.seam,2)}`;
const tank=(x=16,y=-16,r=12)=>g(`translate(${x} ${y}) rotate(${r})`,`<rect x="0" y="0" width="38" height="96" rx="18" fill="${C.tank}"/><path d="M24 2Q38 6 38 20V78Q38 92 24 95Z" fill="${C.tankd}"/><rect x="12" y="-12" width="14" height="15" rx="3" fill="${C.suit2}"/><rect x="6" y="-19" width="26" height="10" rx="5" fill="${C.suit}"/>`);
const torso=(h=92)=>`<path d="M-26-6C-44 14-46 ${h*.6}-36 ${h}Q0 ${h+14} 36 ${h}C46 ${h*.6} 44 14 26-6Z" fill="${C.suit}"/>${line(`M0 6V${h-4}`,C.suit2,3)}${line(`M-27 2C-24 30-25 ${h*.6}-33 ${h-14}M27 2C24 30 25 ${h*.6} 33 ${h-14}`,C.suit2,9)}${line(`M-27 2C-24 30-25 ${h*.6}-33 ${h-14}M27 2C24 30 25 ${h*.6} 33 ${h-14}`,C.seam,1.6,'stroke-dasharray="3 5"')}<path d="M-33 30h14v7a7 7 0 0 1-14 0Z" fill="none" stroke="#e6ecf7" stroke-width="3" stroke-linejoin="round"/>${line(`M-36 ${h-12}Q0 ${h+2} 36 ${h-12}`,C.suit2,10)}<rect x="-9" y="${h-13}" width="18" height="13" rx="3" fill="${C.tank}"/>`;
const badge=(x=0,y=42)=>g(`translate(${x} ${y}) scale(.9)`,`<rect x="-7" y="-7" width="14" height="14" fill="${C.sun}"/><rect x="-7" y="-7" width="14" height="14" fill="${C.sun}" transform="rotate(45)"/><circle r="4" fill="${C.blue}"/>`);
const arm=(d,px,py,{w=19,paw=11,r=0,ok=0}={})=>`${line(d,C.suit,w)}${line(d,C.suit2,2,'stroke-dasharray="3 5"')}${g(`translate(${px} ${py}) rotate(${r})`,`<circle r="${paw}" fill="${C.fur}"/>${ok?"":`<circle cx="${-paw*.55}" cy="${-paw*.75}" r="${paw*.38}" fill="${C.fur}"/><circle cy="${-paw}" r="${paw*.38}" fill="${C.fur}"/><circle cx="${paw*.55}" cy="${-paw*.75}" r="${paw*.38}" fill="${C.fur}"/>`}<circle r="${paw*.45}" fill="#c98e63"/>`)}`;
const fin=(x,y,r,s=1)=>g(`translate(${x} ${y}) rotate(${r}) scale(${s})`,`<path d="M-9 0H9L21 38Q0 47-21 38Z" fill="${C.sun}"/>${line("M-4 10L-10 36M4 10L10 36","#d99a12",2.5)}<rect x="-11" y="-6" width="22" height="16" rx="7" fill="${C.suit2}"/>`);
const legs=(a=0)=>`${line(`M-20 84L${-24-a} 106M20 84L${24+a} 106`,C.suit,24)}${fin(-26-a,112,14+a)}${fin(26+a,112,-14-a)}`;
const tail=(d="M-20 76C-56 92-74 70-84 44")=>`${line(d,C.fd,17)}${line(d,C.fur,9)}`;
const bub=(...b)=>b.map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity=".28"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#fff" stroke-width="2" opacity=".85"/><circle cx="${x-r*.35}" cy="${y-r*.35}" r="${r*.2}" fill="#fff"/>`).join("");
const conf=(n,seed=3)=>{let s="",a=seed;const R=()=>(a=(a*16807)%2147483647)/2147483647;for(let i=0;i<n;i++){const x=R()*230+5,y=R()*150+5,c=[C.sun,"#ff7a5c","#fff","#6ddba9","#ffb3d1"][i%5];s+=`<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="8" height="5" rx="1.500" fill="${c}" transform="rotate(${(R()*180).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`}return s};
const hose=(d)=>line(d,"#0a1022",8)+line(d,C.suit2,2);
// 8-zackige Kachel wie im Fliesenbild
const kachel=(x,y,s,r=0)=>g(`translate(${x} ${y}) rotate(${r}) scale(${s})`,`<rect x="-30" y="-30" width="60" height="60" rx="4" fill="#fff"/><rect x="-27" y="-27" width="54" height="54" rx="2" fill="${C.blue}"/>${[[-27,-27],[27,-27],[-27,27],[27,27]].map(([a,b])=>`<path d="M${a} ${b}L${a-Math.sign(a)*15} ${b}A15 15 0 0 ${a*b>0?1:0} ${a} ${b-Math.sign(b)*15}Z" fill="${C.sun}"/>`).join("")}<rect x="-14" y="-14" width="28" height="28" fill="#fff"/><rect x="-14" y="-14" width="28" height="28" fill="#fff" transform="rotate(45)"/><circle r="10" fill="${C.blue}"/><circle r="5.500" fill="${C.sun}"/>`);
const at=(x,y,s,c,r=0)=>g(`translate(${x} ${y}) rotate(${r}) scale(${s})`,c);
const V=[
["Das Selfie", () => `${bub([188,40,9],[204,66,6],[182,82,4],[30,60,6])}
<path d="M0 214Q40 196 80 210T170 204T240 212V240H0Z" fill="#123a93"/>
${at(116,140,1.05,tank(20,-30,24)+torso(110))}${line("M88 152Q50 150 -8 160",C.suit,28)}${line("M88 152Q50 150 -8 160",C.suit2,2,'stroke-dasharray="3 5"')}
${hose("M124 138C160 150 184 120 164 84")}${at(110,92,1.12,head({m:"on",mouth:"none",reg:1,eyes:"happy"}),-5)}
<path d="M140 150C176 146 206 176 246 214V250H156C158 210 152 180 140 150Z" fill="${C.suit}"/>${line("M156 206Q186 184 222 192",C.seam,2.5,'stroke-dasharray="4 5"')}`],
["Das OK-Zeichen", () => `${bub([40,40,8],[28,66,5],[206,150,6])}
${at(114,136,.94,tail()+tank()+legs()+torso()+badge()+arm("M-28 14Q-54 34-42 66",-42,70))}
${hose("M126 130C168 128 172 96 128 98")}${at(114,84,.94,head({m:"on",mouth:"none",reg:1}))}
${line("M144 150Q180 150 190 122",C.suit,18)}<circle cx="192" cy="106" r="12" fill="${C.fur}"/><circle cx="185" cy="90" r="10" fill="none" stroke="${C.fur}" stroke-width="6.500"/>${line("M196 100L206 80M200 104L214 88M202 110L218 100",C.fur,7)}`],
["Der Freudensprung", () => `${conf(26,11)}<ellipse cx="120" cy="226" rx="40" ry="5" fill="#0c1f4d" opacity=".35"/>
${at(120,106,.72,tail("M-18 76C-50 100-80 92-88 66")+tank(14,-14,12)+legs(16)+torso()+badge()+arm("M-28 12Q-62-6-70-46",-71,-54,{r:-18})+arm("M28 12Q62-6 70-46",71,-54,{r:18}))}
${at(120,66,.74,head({m:"up",mouth:"open",eyes:"happy"}))}`],
["Der Rückenschwimmer", () => `<circle cx="42" cy="46" r="20" fill="${C.sun}"/><g transform="translate(-8 0)">
${line("M34 158C14 150 8 134 14 120",C.fd,15)}
<path d="M40 142C70 118 130 116 160 132Q186 142 200 176H44Q30 158 40 142Z" fill="${C.suit}"/>${line("M52 146C84 130 120 128 146 138",C.suit2,8)}
${fin(38,146,-62,.95)}${fin(54,136,-34,.95)}
${kachel(100,112,.8,-6)}${line("M144 134Q134 108 122 116",C.suit,16)}<circle cx="121" cy="118" r="9" fill="${C.fur}"/>${line("M70 132Q70 116 78 120",C.suit,15)}<circle cx="79" cy="121" r="9" fill="${C.fur}"/>
${at(174,122,.76,head({m:"up",mouth:"smile",eyes:"happy"}),14)}</g>
<path d="M0 162Q20 152 40 162T80 162T120 162T160 162T200 162T240 162V240H0Z" fill="#5fa8f5"/><path d="M0 190Q20 180 40 190T80 190T120 190T160 190T200 190T240 190" fill="none" stroke="#fff" stroke-width="3" opacity=".6"/><path d="M20 214Q40 204 60 214T100 214T140 214T180 214T220 214" fill="none" stroke="#fff" stroke-width="3" opacity=".4"/>`],
["Der Kachel-Held", () => `${line("M36 34L46 46M204 34L194 46M120 8V22M22 76H38M218 76H202",C.sun,5)}
${at(120,150,.8,tail()+tank()+legs()+torso()+arm("M-28 12Q-62-10-44-64",-40,-74,{r:10})+arm("M28 12Q62-10 44-64",40,-74,{r:-10}))}
${at(120,122,.76,head({m:"on",mouth:"open",eyes:"happy"}))}${kachel(120,56,.95)}<circle cx="90" cy="80" r="8" fill="${C.fur}"/><circle cx="150" cy="80" r="8" fill="${C.fur}"/>`],
["Das Bullauge", () => `<circle cx="120" cy="120" r="106" fill="#fff"/><circle cx="120" cy="120" r="98" fill="${C.sun}"/><circle cx="120" cy="120" r="84" fill="#2f86ea"/>${[0,45,90,135,180,225,270,315].map(a=>`<circle cx="${120+91*Math.cos(a*Math.PI/180)}" cy="${120+91*Math.sin(a*Math.PI/180)}" r="4" fill="#d99a12"/>`).join("")}
<clipPath id="nin-rund"><circle cx="120" cy="120" r="84"/></clipPath><g clip-path="url(#nin-rund)">${bub([62,72,7],[180,64,8],[190,88,4])}${at(120,180,1.1,tank(26,-30,14)+torso())}${at(120,128,1.18,head({m:"on",mouth:"open",eyes:"open"}))}</g>`],
["Der Taucher", () => `${bub([206,42,8],[190,24,5],[222,64,5],[40,60,5])}<g transform="translate(26 14) scale(.86)">${g("translate(150 118) rotate(66)",tail("M-6 88C-8 118-26 132-40 134")+g("translate(-2 0)",tank(-40,-6,4))+line("M-14 84L-18 116M14 84L16 118",C.suit,22)+fin(-19,122,8,1.1)+fin(17,124,-8,1.1)+torso(88))}
${line("M150 132Q178 160 206 156",C.suit,18)}<circle cx="210" cy="155" r="11" fill="${C.fur}"/>
${hose("M118 88C140 60 190 128 176 128")}${at(164,98,.9,head({m:"on",mouth:"none",reg:1}),10)}</g>`],
["Der Winker", () => `${bub([34,46,7],[24,70,4])}
${at(112,136,.94,tail()+tank()+legs()+torso()+badge()+arm("M-28 14Q-56 30-34 58",-30,60)+arm("M28 14Q66 10 74-28",76,-38,{r:16,paw:13}))}
${line("M204 76Q212 88 208 100M170 76Q164 84 166 94","#fff",4,'opacity=".8"')}${at(112,84,.94,head({m:"up",mouth:"smile",wink:1}))}`],
["¡Olé!", () => `<g transform="translate(-8 12) scale(.95)">${at(116,138,.94,tail("M-20 76C-56 92-80 76-84 40")+legs()+torso()+arm("M-28 14Q-60 24-40 62",-38,64)+line("M28 14Q58 20 66-2",C.suit,19))}
${g("translate(182 128) rotate(28)",Array.from({length:7},(_,i)=>`<path d="M0 0L-9-58Q0-64 9-58Z" fill="${i%2?"#fff":"#d23a2a"}" transform="rotate(${-66+i*18})"/>`).join("")+`<path d="M-56-24A60 60 0 0 1 40-46" fill="none" stroke="${C.sun}" stroke-width="4"/><circle r="6" fill="${C.sun}"/>`)}<circle cx="180" cy="132" r="11" fill="${C.fur}"/>
${at(116,86,.94,head({m:"up",mouth:"open",eyes:"happy"}))}${g("translate(58 58)",`<circle r="13" fill="#d23a2a"/><path d="M-7 0A7 7 0 0 1 7 0A5 5 0 0 1-3 2" fill="none" stroke="#8f1f16" stroke-width="3" stroke-linecap="round"/><path d="M-10 8Q-22 8-24 18Q-12 20-8 10Z" fill="#4d8b3a"/>`)}</g>`],
["Der Trompeter", () => `${conf(16,29)}${at(98,140,.92,tail()+tank(8,-16,-4)+legs()+torso()+badge(0,46)+arm("M-28 14Q-54 34-36 62",-34,64))}
${at(98,88,.92,head({m:"up",mouth:"none",eyes:"happy"}))}
${g("translate(104 116) rotate(-16)",`<rect x="0" y="-4" width="70" height="8" rx="4" fill="${C.sun}"/><path d="M66-5Q92-8 104-28V28Q92 8 66 5Z" fill="${C.sun}"/><ellipse cx="104" cy="0" rx="6" ry="28" fill="#d99a12"/><rect x="22" y="2" width="34" height="18" rx="9" fill="none" stroke="#d99a12" stroke-width="5"/><rect x="-4" y="-7" width="8" height="14" rx="3" fill="#d99a12"/>`)}
${line("M124 154Q150 156 146 124",C.suit,17)}<circle cx="145" cy="116" r="10" fill="${C.fur}"/>`],
["Mit Lisa im Arm", () => `${at(98,138,.92,tail()+tank(6,-16,-8)+legs()+torso()+arm("M-28 14Q-60 6-66-30",-67,-38,{r:-14}))}${at(98,86,.92,head({m:"up",mouth:"open",eyes:"happy"}))}
${line("M118 154Q160 150 218 176",C.suit,18)}<circle cx="221" cy="178" r="10" fill="${C.fur}"/>${g("translate(134 104) scale(.62)",window.lisa().replace(/<\/?svg[^>]*>/g, ""))}`],
["Der Mini-Otter", () => `${bub([200,52,9],[214,80,5],[32,150,6])}
${at(120,160,.72,tail("M-20 60C-60 80-90 66-96 34")+tank(20,-10,12)+line("M-18 66L-20 78M18 66L20 78",C.suit,26)+fin(-22,84,12)+fin(22,84,-12)+torso(70)+arm("M-28 12Q-58 0-60-24",-60,-30,{r:-10})+arm("M28 12Q58 0 60-24",60,-30,{r:10}))}
${at(116,100,1.32,head({m:"on",mouth:"smile",eyes:"open"}))}`],
["Der Sticker", () => { // Rand als eigene Ebene darunter: Safari zeichnet gefilterte Flächen unscharf
const s=at(120,138,.8,tail()+tank()+torso()+arm("M-28 14Q-58 20-50 54",-48,58)+arm("M28 14Q62 12 58-28",58,-36,{r:8}))+at(120,94,.92,head({m:"on",mouth:"open",eyes:"star"}));return `<filter id="nin-rand" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur in="SourceAlpha" stdDeviation="5"/><feComponentTransfer result="d"><feFuncA type="linear" slope="30" intercept="-1.2"/></feComponentTransfer><feFlood flood-color="#fff"/><feComposite in2="d" operator="in"/></filter><g filter="url(#nin-rand)" aria-hidden="true">${s}</g>${s}`}],
["Der Schlanke", () => `<path d="M0 230Q120 204 240 230V240H0Z" fill="#123a93"/>
${line("M104 200C60 222 34 206 24 176",C.fd,15)}${line("M104 200C60 222 34 206 24 176",C.fur,8)}
${at(150,86,.8,tank(-6,0,8))}<path d="M94 78C80 120 78 180 90 212H152C164 180 160 120 146 78Z" fill="${C.suit}"/>${line("M120 92V204",C.suit2,3)}${line("M98 90C94 130 94 160 92 186M142 90C146 130 146 160 148 186",C.suit2,8)}${line("M88 178Q120 190 154 178",C.suit2,9)}<rect x="112" y="178" width="17" height="12" rx="3" fill="${C.tank}"/>
<path d="M88 112h12v7a6 6 0 0 1-12 0Z" fill="none" stroke="#e6ecf7" stroke-width="3"/><ellipse cx="100" cy="216" rx="20" ry="9" fill="${C.fur}"/><ellipse cx="142" cy="216" rx="20" ry="9" fill="${C.fur}"/>
${line("M92 106Q86 142 112 147M148 106Q154 142 130 147",C.suit2,18)}${line("M92 106Q86 142 112 147M148 106Q154 142 130 147",C.suit,14)}${line("M92 106Q86 142 112 147M148 106Q154 142 130 147",C.seam,1.6,'stroke-dasharray="3 5"')}<circle cx="114" cy="146" r="9" fill="${C.fur}"/><circle cx="128" cy="146" r="9" fill="${C.fur}"/>
${at(120,58,.78,head({m:"none",mouth:"smile",eyes:"open"}))}${g("translate(120 104) scale(.52)",mask0())}`],
["Der Raketen-Otter", () => `${line("M60 196L36 222M84 206L66 234M44 174L18 196","#fff",5,'opacity=".7"')}
${g("translate(140 104) rotate(38)",`<path d="M-30 98Q-24 148-14 158Q-2 140-2 98Z" fill="#ff7a5c"/><path d="M-24 98Q-20 128-14 138Q-8 126-8 98Z" fill="${C.sun}"/><path d="M4 98Q6 148 16 158Q28 140 30 98Z" fill="#ff7a5c"/><path d="M10 98Q10 128 16 138Q24 126 24 98Z" fill="${C.sun}"/>`+tank(-36,4,0)+tank(-2,4,0)+line("M-14 82L-16 104M14 82L16 104",C.suit,20)+torso(80)+badge(0,40)+arm("M-26 12Q-52 20-50 46",-50,50)+line("M26 12Q40-20 38-62",C.suit,18)+`<circle cx="38" cy="-68" r="12" fill="${C.fur}"/>`)}
${at(142,78,.84,head({m:"on",mouth:"open",eyes:"star"}),16)}`],
];
window.NINOTTO = V.map(v => v[0]);
window.ninotto = i => `<svg viewBox="0 0 240 240" role="img" aria-label="NinOtto, der Otter: ${V[i][0]}">${V[i][1]()}</svg>`;
}
