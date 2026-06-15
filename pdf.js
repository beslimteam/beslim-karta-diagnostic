/* BeSlim PDF module - lazy loaded
 * Generates the diagnostic card PDF.
 * Depends on globals from the main page: $, $$, state, indexValue, recommendedTariff,
 * TARIFFS, BONUSES, F, SPHERES, EMOS, painLabels, painsCount, medCount, topNow,
 * priceOf, fmt, toast, html2pdf
 */
(function(){
// Version tag — bump to verify jsDelivr served fresh file
const PDF_MODULE_VERSION = "2026-06-15-v3";
console.log("[BeSlim PDF] module loaded, version:", PDF_MODULE_VERSION);

// Trusted Types — Tilda enforces CSP, html2pdf/html2canvas use innerHTML internally.
// Create a permissive policy so library calls don't get blocked.
if (window.trustedTypes && window.trustedTypes.createPolicy) {
  try {
    if (!window.trustedTypes.defaultPolicy) {
      window.trustedTypes.createPolicy("default", {
        createHTML: (s) => s,
        createScript: (s) => s,
        createScriptURL: (s) => s
      });
      console.log("[BeSlim PDF] Trusted Types default policy registered");
    }
  } catch(e) { console.warn("[BeSlim PDF] TT policy already exists or failed:", e.message); }
}

function pdfRadarSVG(size){
 size=size||340;
 const cx=size/2,cy=size/2,R=size*0.36,n=6;
 const ang=i=>(Math.PI*2*i/n)-Math.PI/2;
 const pt=(i,r)=>[+(cx+Math.cos(ang(i))*r).toFixed(2),+(cy+Math.sin(ang(i))*r).toFixed(2)];
 let h=`<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg" shape-rendering="geometricPrecision" style="display:block">`;
 // grid rings
 for(let ring=1;ring<=5;ring++){let p=[];for(let i=0;i<n;i++){const[x,y]=pt(i,R*ring/5);p.push(x+","+y);}
  h+=`<polygon points="${p.join(" ")}" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="1"/>`;}
 // spokes
 for(let i=0;i<n;i++){const[x,y]=pt(i,R);h+=`<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="rgba(255,255,255,.18)" stroke-width="1"/>`;}
 // potential (outer dashed)
 let pp=[];for(let i=0;i<n;i++){const[x,y]=pt(i,R);pp.push(x+","+y);}
 h+=`<polygon points="${pp.join(" ")}" fill="rgba(201,240,215,.10)" stroke="rgba(255,255,255,.45)" stroke-width="1.5" stroke-dasharray="6 4"/>`;
 // current values
 const vals=SPHERES.map(s=>state.spheres[s.k]);
 let cp=[];for(let i=0;i<n;i++){const[x,y]=pt(i,R*vals[i]/5);cp.push(x+","+y);}
 h+=`<polygon points="${cp.join(" ")}" fill="rgba(255,80,90,.32)" stroke="#FF5560" stroke-width="2.5" stroke-linejoin="round"/>`;
 // dots — same exact coords as polygon vertices
 for(let i=0;i<n;i++){const[x,y]=pt(i,R*vals[i]/5);
  h+=`<circle cx="${x}" cy="${y}" r="5" fill="#FF5560" stroke="#fff" stroke-width="2"/>`;}
 // labels
 const lab=["Харчування","Психоемоції","Енергія","Набряки","Рух","Мікробіом"];
 for(let i=0;i<n;i++){const[lx,ly]=pt(i,R+size*0.085);
  h+=`<text x="${lx}" y="${ly}" font-size="${Math.round(size*0.038)}" font-weight="700" fill="#FFFFFF" text-anchor="middle" dominant-baseline="middle" font-family="Manrope,sans-serif">${lab[i]}</text>`;}
 return h+`</svg>`;
}
function pdfProjectionSVG(){
 const W=640,H=240,padL=46,padR=58,padT=26,padB=42,years=5;
 const xp=y=>padL+(W-padL-padR)*y/years;
 const yv=v=>padT+(H-padT-padB)*(1-v/100);
 const i0=indexValue(),age=+state.age||50,decl=3+painsCount()*0.7+(age>=50?1.2:0);
 const wo=[],wi=[];
 for(let y=0;y<=years;y++){wo.push(Math.max(8,i0-decl*y));wi.push(Math.min(95,i0+(95-i0)*(1-Math.exp(-0.7*y))));}
 let h=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" shape-rendering="geometricPrecision" style="display:block">`;
 [0,25,50,75,100].forEach(v=>{h+=`<line x1="${padL}" y1="${yv(v)}" x2="${W-padR}" y2="${yv(v)}" stroke="#EFEAE0" stroke-width="1"/><text x="${padL-8}" y="${yv(v)+4}" font-size="10" fill="#A39B8C" text-anchor="end" font-family="Manrope,sans-serif">${v}</text>`;});
 for(let y=0;y<=years;y++)h+=`<text x="${xp(y)}" y="${H-padB+20}" font-size="10" fill="#52605E" text-anchor="middle" font-weight="600" font-family="Manrope,sans-serif">${y===0?"зараз":"+"+y+" р."}</text>`;
 const path=a=>a.map((v,y)=>(y?"L":"M")+xp(y)+" "+yv(v)).join(" ");
 const area=path(wi)+" "+[...wo].reverse().map((v,idx)=>"L"+xp(years-idx)+" "+yv(v)).join(" ")+" Z";
 h+=`<path d="${area}" fill="rgba(91,140,110,.10)"/>`;
 h+=`<path d="${path(wo)}" fill="none" stroke="#E63946" stroke-width="2.5" stroke-linecap="round"/>`;
 h+=`<path d="${path(wi)}" fill="none" stroke="#5B8C6E" stroke-width="2.5" stroke-linecap="round"/>`;
 wo.forEach((v,y)=>h+=`<circle cx="${xp(y)}" cy="${yv(v)}" r="3.2" fill="#E63946"/>`);
 wi.forEach((v,y)=>h+=`<circle cx="${xp(y)}" cy="${yv(v)}" r="3.2" fill="#5B8C6E"/>`);
 // end labels (inside chart, not cropped)
 h+=`<text x="${xp(years)+6}" y="${yv(wo[years])+4}" font-size="11" fill="#B5202E" font-weight="700" font-family="Manrope,sans-serif">${Math.round(wo[years])}%</text>`;
 h+=`<text x="${xp(years)+6}" y="${yv(wi[years])+4}" font-size="11" fill="#3F6B54" font-weight="700" font-family="Manrope,sans-serif">${Math.round(wi[years])}%</text>`;
 // legend
 h+=`<g font-family="Manrope,sans-serif" font-size="10">
  <rect x="${padL}" y="6" width="14" height="2" fill="#E63946"/><text x="${padL+20}" y="11" fill="#B5202E" font-weight="700">без змін</text>
  <rect x="${padL+90}" y="6" width="14" height="2" fill="#5B8C6E"/><text x="${padL+112}" y="11" fill="#3F6B54" font-weight="700">з BeSlim</text>
 </g>`;
 return h+`</svg>`;
}

// CSS helpers used by PDF only (page-break, no-break) - injected once
function pdfSec(num,title,color){
 return `<div class="pdf-h2" style="font-family:'Lora',serif;font-size:21px;font-weight:600;color:${color||'#3F6B54'};margin:0 0 14px;padding-bottom:9px;border-bottom:2px solid ${color?(color+'33'):'#CFE0D2'}"><span style="opacity:.45;margin-right:8px">${num}.</span>${title}</div>`;
}
function pdfChip(t,bg,col){return `<span style="display:inline-block;background:${bg};color:${col};font-size:11px;font-weight:600;padding:5px 12px;border-radius:20px;margin:0 6px 6px 0">${t}</span>`;}
function pdfList(a){return a.length?a.map(x=>`<li style="margin-bottom:6px;color:#52605E">${x}</li>`).join(""):`<li style="color:#A39B8C">—</li>`;}

function generatePDF(){
 const iv=indexValue();
 const idx=state.tariff!=null?state.tariff:recommendedTariff(),tf=TARIFFS[idx],pr=priceOf(tf);
 const now=topNow();
 const soon=Object.entries(state.tools).filter(([k,p])=>p===2).map(([k])=>k.split("|")[1]);
 const later=Object.entries(state.tools).filter(([k,p])=>p===3).map(([k])=>k.split("|")[1]);
 const emos=[...state.emos].map(k=>EMOS.find(e=>e.k===k).t);
 const pains=painLabels();
 const age=+state.age||50,kgY=1.2+(age>=50?0.5:0)+(painsCount()>=5?0.4:0);
 const pharmacy=Math.max(medCount()*350,painsCount()?200:0)*60;
 const date=new Date().toLocaleDateString("uk-UA");

 const sphereRows=SPHERES.map(s=>{
  const v=state.spheres[s.k],d=s.d[v-1];
  const colr=v<=2?'#E63946':v===3?'#D9942B':'#3F6B54';
  return `<tr><td style="padding:9px 13px;font-size:12px;font-weight:600;color:#1C2B2A;border-bottom:1px solid #F0EBE1">${s.t}</td><td style="padding:9px 13px;text-align:center;border-bottom:1px solid #F0EBE1"><span style="font-family:'Lora',serif;font-size:17px;font-weight:700;color:${colr}">${v}<span style="font-size:11px;color:#A39B8C">/5</span></span></td><td style="padding:9px 13px;font-size:11.5px;color:#52605E;border-bottom:1px solid #F0EBE1;line-height:1.45">${d}</td></tr>`;
 }).join("");

 const stageHTML=STAGES.map(s=>{
  const grad=s.cls==='s1'?'linear-gradient(135deg,#5B8C6E,#3F6B54)':s.cls==='s2'?'linear-gradient(135deg,#C98AAE,#9A5B7E)':'linear-gradient(135deg,#7B3038,#5A1F28)';
  return `<div class="pdf-no-break" style="margin-bottom:18px;border:1px solid #E4DDD1;border-radius:14px;overflow:hidden;background:#fff">
   <div style="background:${grad};color:#fff;padding:15px 22px">
    <span style="font-family:'Lora',serif;font-size:22px;font-weight:700;opacity:.55">${s.num}</span>
    <span style="font-family:'Lora',serif;font-size:17px;font-weight:700;margin-left:12px">${s.title}</span>
    ${s.sub?`<span style="font-size:12px;opacity:.85;margin-left:10px">· ${s.sub}</span>`:""}
   </div>
   <div style="padding:16px 22px">
    <div style="display:flex;gap:24px">
     ${s.cols.map(c=>`<div style="flex:1"><div style="font-size:10.5px;text-transform:uppercase;letter-spacing:1px;color:#3F6B54;font-weight:700;margin-bottom:8px">${c.h}</div><ul style="margin:0 0 0 16px;font-size:11.5px;color:#52605E;padding:0">${c.items.map(i=>`<li style="margin-bottom:4px">${i}</li>`).join("")}</ul></div>`).join("")}
    </div>
    ${s.substages?`<div style="display:flex;gap:10px;margin-top:14px">${s.substages.map(ss=>`<div style="flex:1;background:#FBFAF7;border:1px solid #E4DDD1;border-radius:10px;padding:11px"><div style="font-family:'Lora',serif;font-weight:700;color:#5A1F28;font-size:14px">${ss[0]}</div><div style="font-weight:700;font-size:11.5px;margin:4px 0">${ss[1]}</div><div style="font-size:10.5px;color:#52605E;line-height:1.4">${ss[2]}</div></div>`).join("")}</div>`:""}
    ${s.gift?`<div style="margin-top:13px;background:#FBF0DC;border:1px dashed #D9942B;border-radius:9px;padding:9px 13px;font-size:12px;color:#9A6710;font-weight:600">🎁 ${s.gift}</div>`:""}
    <div style="margin-top:14px;background:#E9F0EA;border:1px solid #CFE0D2;border-radius:10px;padding:13px 16px">
     <div style="font-size:10.5px;text-transform:uppercase;letter-spacing:1px;color:#3F6B54;font-weight:700;margin-bottom:9px">Результат після етапу</div>
     <table style="width:100%;border-collapse:collapse"><tr>${s.result.map(r=>`<td style="vertical-align:top;padding:0 8px;width:50%"><div style="display:flex;gap:8px"><span style="color:#5B8C6E;font-weight:800">✅</span><div><div style="font-size:11.5px;font-weight:700;color:#1C2B2A;margin-bottom:2px">${r[0]}</div><div style="font-size:10.5px;color:#52605E;line-height:1.35">${r[1]}</div></div></div></td>`).slice(0,2).join("")}</tr><tr>${s.result.slice(2).map(r=>`<td style="vertical-align:top;padding:8px 8px 0;width:50%"><div style="display:flex;gap:8px"><span style="color:#5B8C6E;font-weight:800">✅</span><div><div style="font-size:11.5px;font-weight:700;color:#1C2B2A;margin-bottom:2px">${r[0]}</div><div style="font-size:10.5px;color:#52605E;line-height:1.35">${r[1]}</div></div></div></td>`).join("")}</tr></table>
    </div>
   </div>
  </div>`;
 }).join("");

 const bonusHTML=BONUSES.map(b=>`
  <div class="pdf-no-break" style="margin-bottom:16px;background:#FBFAF7;border:1px solid #E4DDD1;border-radius:12px;padding:14px 18px">
   <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px">
    <span style="font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.5px">${b.title}</span>
    <span style="font-family:'Lora',serif;color:#3F6B54;font-weight:700;font-size:16px;white-space:nowrap">на ${b.total}</span>
   </div>
   <table style="width:100%;border-collapse:collapse;font-size:11px">${
    (()=>{let rows="";for(let i=0;i<b.items.length;i+=2){const a=b.items[i],c=b.items[i+1];
     rows+=`<tr><td style="padding:4px 12px 4px 0;color:#52605E;border-bottom:1px dotted #E4DDD1;width:35%">${a[0]}</td><td style="padding:4px 18px 4px 0;text-align:right;font-weight:600;color:#1C2B2A;border-bottom:1px dotted #E4DDD1;width:15%">${a[1]}</td>${c?`<td style="padding:4px 12px 4px 0;color:#52605E;border-bottom:1px dotted #E4DDD1;width:35%">${c[0]}</td><td style="padding:4px 0;text-align:right;font-weight:600;color:#1C2B2A;border-bottom:1px dotted #E4DDD1;width:15%">${c[1]}</td>`:'<td colspan="2"></td>'}</tr>`;}return rows;})()
   }</table>
  </div>`).join("");

 const reviewURLs=[
  "https://static.tildacdn.one/tild6235-3631-4531-a661-666333333037/photo.png",
  "https://static.tildacdn.one/tild6233-3865-4836-a538-363262613834/photo.png",
  "https://static.tildacdn.one/tild6239-6633-4231-a339-643139356135/photo.png",
  "https://static.tildacdn.one/tild3834-6433-4238-b337-656138336231/photo.png",
  "https://static.tildacdn.one/tild3333-6235-4137-b335-383038663138/photo.png",
  "https://static.tildacdn.one/tild3936-6337-4139-b133-653437643039/Screenshot_at_Jun_15.png",
  "https://static.tildacdn.one/tild3939-3433-4435-b364-613736383638/Screenshot_at_Jun_15.png",
  "https://static.tildacdn.one/tild3133-6537-4237-a337-363231376637/Screenshot_at_Jun_15.png",
  "https://static.tildacdn.one/tild6666-6137-4163-b463-653439303066/Screenshot_at_Jun_15.png"
 ];
 const reviewHTML=reviewURLs.map(u=>`<div class="pdf-no-break" style="margin-bottom:16px;background:#FBFAF7;border:1px solid #E4DDD1;border-radius:12px;padding:10px"><img src="${u}" crossorigin="anonymous" style="width:100%;height:auto;border-radius:8px;display:block"></div>`).join("");

 const instHTML=`<div style="display:flex;gap:12px;margin-top:14px">${[{l:"на 3 місяці",div:3},{l:"на 4 місяці",div:4},{l:"на 6 місяців",div:6}].map((pl,pi)=>{
  const clrs=["#FBE7E9","#E9F0EA","#FBF0DC"],hclrs=["#B5202E","#3F6B54","#9A6710"];
  const rows=TARIFFS.map((t,ti)=>{const p=Math.round(t.uah*(1-(state.discount||0)/100)/pl.div);return `<tr><td style="font-size:11px;color:#52605E;padding:4px 0;border-bottom:1px dotted #E4DDD1">${t.name}</td><td style="font-size:11px;font-weight:700;color:#1C2B2A;padding:4px 0;text-align:right;border-bottom:1px dotted #E4DDD1;white-space:nowrap">${fmt(p)} ₴/міс</td></tr>`;}).join("");
  return `<div style="flex:1;background:${clrs[pi]};border-radius:11px;padding:14px"><b style="color:${hclrs[pi]};font-size:12.5px;display:block;margin-bottom:10px">${pl.l}</b><table style="width:100%;border-collapse:collapse">${rows}</table></div>`;
 }).join("")}</div>`;

 const tariffGrad=idx===1?'linear-gradient(150deg,#4A8A6A,#2C5C42)':idx===2?'linear-gradient(150deg,#B8892A,#8A6010)':'linear-gradient(150deg,#7B3038,#5A1F28)';

 const html=`
 <style>
  .pdf-page{width:794px;padding:48px 50px;background:#fff;color:#1C2B2A;font-family:'Manrope',sans-serif;box-sizing:border-box;page-break-after:always;page-break-inside:avoid}
  .pdf-page:last-child{page-break-after:auto}
  .pdf-no-break{page-break-inside:avoid}
  .pdf-page table{border-collapse:collapse}
  .pdf-page p{margin:0}
  .pdf-foot{position:absolute;bottom:18px;left:50px;right:50px;display:flex;justify-content:space-between;font-size:9.5px;color:#A39B8C;letter-spacing:1px;text-transform:uppercase}
 </style>

 <!-- PAGE 1 — COVER -->
 <div class="pdf-page" style="padding:0;position:relative">
  <div style="background:linear-gradient(155deg,#234034 0%,#3F6B54 55%,#5B8C6E 100%);color:#fff;padding:60px 50px 50px;min-height:380px">
   <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:28px">
    <div>
     <div style="font-size:10px;letter-spacing:3.5px;text-transform:uppercase;color:#A9C6B5;margin-bottom:18px">BeSlim · Авторська методика відновлення</div>
     <div style="font-family:'Lora',serif;font-size:40px;font-weight:700;line-height:1.05;margin-bottom:14px">Карта відновлення тіла</div>
     <div style="font-size:17px;opacity:.92;margin-bottom:5px;font-weight:500">${state.name||"Клієнт"}${state.age?", "+state.age+" р.":""}</div>
     <div style="font-size:13px;opacity:.78">${[state.occupation,state.weight?state.weight+" кг":"",state.height?state.height+" см":""].filter(Boolean).join(" · ")||""}</div>
    </div>
    <div style="text-align:right;font-size:11px;opacity:.85;line-height:1.6">
     <div>${date}</div>
     ${state.coach?`<div style="margin-top:4px">Хелс-коуч: <b>${state.coach}</b></div>`:""}
    </div>
   </div>
   <div style="display:flex;align-items:center;gap:18px;margin-top:34px">
    <div style="text-align:center;padding:22px 30px;background:rgba(0,0,0,.22);border-radius:14px">
     <div style="font-family:'Lora',serif;font-size:60px;font-weight:700;line-height:1">${iv}</div>
     <div style="font-size:10px;letter-spacing:2px;text-transform:uppercase;opacity:.85;margin-top:8px">Індекс зараз</div>
    </div>
    <div style="font-size:32px;opacity:.5">→</div>
    <div style="text-align:center;padding:22px 30px;background:rgba(255,255,255,.13);border-radius:14px;border:1px solid rgba(255,255,255,.22)">
     <div style="font-family:'Lora',serif;font-size:60px;font-weight:700;line-height:1;color:#C9F0D7">90+</div>
     <div style="font-size:10px;letter-spacing:2px;text-transform:uppercase;opacity:.85;margin-top:8px">Ваш потенціал</div>
    </div>
    <div style="margin-left:auto">${pdfRadarSVG(280)}</div>
   </div>
  </div>
  <div style="padding:40px 50px">
   <div style="font-family:'Lora',serif;font-style:italic;font-size:18px;color:#3F6B54;line-height:1.55;text-align:center;max-width:600px;margin:0 auto">${state.name?state.name+", в":"В"}аше тіло вміє відновлюватись. Потрібно лише дати йому правильний маршрут — і пройти його не самотужки.</div>
   <div style="margin-top:34px;display:grid;grid-template-columns:1fr 1fr;gap:14px">
    ${state.pointA?`<div style="background:#FBFAF7;border:1px solid #E4DDD1;border-radius:12px;padding:16px"><div style="font-size:10.5px;letter-spacing:1.5px;text-transform:uppercase;color:#B5202E;font-weight:700;margin-bottom:7px">Точка А · де ви зараз</div><div style="font-size:12.5px;color:#52605E;line-height:1.5">${state.pointA}</div></div>`:""}
    ${state.pointB?`<div style="background:#F0F6F1;border:1px solid #CFE0D2;border-radius:12px;padding:16px"><div style="font-size:10.5px;letter-spacing:1.5px;text-transform:uppercase;color:#3F6B54;font-weight:700;margin-bottom:7px">Точка Б · куди йдемо</div><div style="font-size:12.5px;color:#52605E;line-height:1.5">${state.pointB}</div></div>`:""}
   </div>
   <div style="margin-top:36px;text-align:center;font-size:10px;color:#A39B8C;letter-spacing:2px;text-transform:uppercase">Зміст · 1. Стан · 2. Прогноз · 3. План · 4. Програма · 5. Спеціалісти · 6. Бонуси · 7. Інвестиція · 8. Результати</div>
  </div>
 </div>

 <!-- PAGE 2 — DIAGNOSIS -->
 <div class="pdf-page">
  ${pdfSec(1,"Ваш поточний стан")}
  ${pains.length?`<div style="margin-bottom:18px"><div style="font-size:10.5px;letter-spacing:1.5px;text-transform:uppercase;color:#52605E;font-weight:700;margin-bottom:10px">Що турбує</div>${pains.map(p=>pdfChip(p,"#FBE7E9","#B5202E")).join("")}</div>`:""}
  ${state.meals?`<div class="pdf-no-break" style="margin-bottom:18px;background:#FBFAF7;border:1px solid #E4DDD1;border-radius:11px;padding:14px 18px"><div style="font-size:10.5px;letter-spacing:1.5px;text-transform:uppercase;color:#52605E;font-weight:700;margin-bottom:7px">Учорашнє харчування</div><div style="font-size:12px;color:#52605E;line-height:1.55">${state.meals}</div></div>`:""}
  <div class="pdf-no-break" style="margin-bottom:18px">
   <div style="font-size:10.5px;letter-spacing:1.5px;text-transform:uppercase;color:#52605E;font-weight:700;margin-bottom:10px">Профіль за 6 сферами</div>
   <table style="width:100%;background:#FBFAF7;border-radius:13px;overflow:hidden;border:1px solid #E4DDD1">
    <thead><tr style="background:#F0EBE1"><th style="padding:9px 13px;font-size:10.5px;text-transform:uppercase;letter-spacing:1px;color:#52605E;text-align:left">Сфера</th><th style="padding:9px 13px;font-size:10.5px;text-transform:uppercase;letter-spacing:1px;color:#52605E;width:70px">Оцінка</th><th style="padding:9px 13px;font-size:10.5px;text-transform:uppercase;letter-spacing:1px;color:#52605E;text-align:left">Стан зараз</th></tr></thead>
    <tbody>${sphereRows}</tbody>
   </table>
  </div>
  ${state.extra?`<div class="pdf-no-break" style="padding:13px 17px;background:#FBF0DC;border-radius:11px;border:1px solid #EBD9AE;font-size:12px;color:#52605E;line-height:1.5"><b style="color:#9A6710">Додатково зі слів клієнтки:</b> ${state.extra}</div>`:""}
 </div>

 <!-- PAGE 3 — PROGNOSIS -->
 <div class="pdf-page">
  ${pdfSec(2,"Прогноз: дві траєкторії")}
  <p style="font-size:12.5px;color:#52605E;margin-bottom:14px;line-height:1.55">Як поводитиметься індекс відновлення протягом наступних 5 років. <b style="color:#B5202E">Червона</b> — якщо нічого не змінити. <b style="color:#3F6B54">Зелена</b> — на програмі.</p>
  <div class="pdf-no-break" style="background:#FBFAF7;border:1px solid #E4DDD1;border-radius:14px;padding:18px 22px;margin-bottom:18px">
   ${pdfProjectionSVG()}
  </div>
  <div class="pdf-no-break" style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px">
   <div style="background:#FBE7E9;border:1px solid #F2C7CB;border-radius:12px;padding:18px;text-align:center"><div style="font-size:22px">⚖️</div><div style="font-family:'Lora',serif;font-size:24px;font-weight:700;color:#B5202E;margin:6px 0">+${Math.round(kgY*5)} кг</div><div style="font-size:11px;color:#7C2A31;line-height:1.4">орієнтовний набір ваги за 5 років без змін</div></div>
   <div style="background:#FBE7E9;border:1px solid #F2C7CB;border-radius:12px;padding:18px;text-align:center"><div style="font-size:22px">💊</div><div style="font-family:'Lora',serif;font-size:24px;font-weight:700;color:#B5202E;margin:6px 0">${pharmacy>0?fmt(Math.round(pharmacy/1000)*1000)+" ₴":"— ₴"}</div><div style="font-size:11px;color:#7C2A31;line-height:1.4">витрати на аптеку за 5 років</div></div>
   <div style="background:#FBE7E9;border:1px solid #F2C7CB;border-radius:12px;padding:18px;text-align:center"><div style="font-size:22px">⏳</div><div style="font-family:'Lora',serif;font-size:24px;font-weight:700;color:#B5202E;margin:6px 0">5 років</div><div style="font-size:11px;color:#7C2A31;line-height:1.4">відкладеного життя «почну, коли...»</div></div>
  </div>
 </div>

 <!-- PAGE 4 — PLAN -->
 <div class="pdf-page">
  ${pdfSec(3,"Персональний план відновлення")}
  <p style="font-size:12.5px;color:#52605E;margin-bottom:16px;line-height:1.55">Інструменти, які ми обрали разом — згруповані за пріоритетом.</p>
  <div class="pdf-no-break" style="display:grid;grid-template-columns:repeat(3,1fr);gap:13px;margin-bottom:18px">
   <div style="background:#FBE7E9;border:1px solid #F2C7CB;border-radius:12px;padding:16px"><div style="font-size:10.5px;text-transform:uppercase;letter-spacing:1px;color:#B5202E;font-weight:800;margin-bottom:10px">🔴 Негайно</div><ul style="margin:0 0 0 16px;padding:0;font-size:11.5px">${pdfList(now)}</ul></div>
   <div style="background:#FBF0DC;border:1px solid #EBD9AE;border-radius:12px;padding:16px"><div style="font-size:10.5px;text-transform:uppercase;letter-spacing:1px;color:#9A6710;font-weight:800;margin-bottom:10px">🟡 Найближчим часом</div><ul style="margin:0 0 0 16px;padding:0;font-size:11.5px">${pdfList(soon)}</ul></div>
   <div style="background:#E9F0EA;border:1px solid #CFE0D2;border-radius:12px;padding:16px"><div style="font-size:10.5px;text-transform:uppercase;letter-spacing:1px;color:#3F6B54;font-weight:800;margin-bottom:10px">🟢 У майбутньому</div><ul style="margin:0 0 0 16px;padding:0;font-size:11.5px">${pdfList(later)}</ul></div>
  </div>
  ${emos.length?`<div class="pdf-no-break" style="padding:20px 22px;background:linear-gradient(135deg,#FFF8EC,#FDF3E0);border-radius:14px;border:1px solid #EBD9AE"><div style="font-family:'Lora',serif;font-size:16px;font-weight:600;color:#9A6710;margin-bottom:10px">Заради чого ви це робите</div><div style="font-size:13px;color:#5A1F28;line-height:1.75">${emos.join(" · ")}</div>${state.why?`<div style="font-size:12px;color:#52605E;margin-top:10px;font-style:italic;line-height:1.55">"${state.why}"</div>`:""}</div>`:""}
 </div>

 <!-- PAGE 5+ — PROGRAM -->
 <div class="pdf-page">
  ${pdfSec(4,"Програма «Перезавантаження життя: почни спочатку»")}
  <div style="background:#E9F0EA;border:1px solid #CFE0D2;border-radius:12px;padding:14px 20px;margin-bottom:18px;font-size:12.5px;color:#3F6B54;line-height:1.7">
   <b>Ваш шлях:</b> 01 Первинна консультація → 02 Етап «Тіло»: харчування + рух → 03 Етап «Психоемоції» → 04 Етап «Глибоке очищення» → 05 Фінальна консультація.<br>Протягом усього шляху вас супроводжує куратор в індивідуальному чаті.
  </div>
  ${stageHTML}
 </div>

 <!-- SPECIALISTS + BONUSES -->
 <div class="pdf-page">
  ${pdfSec(5,"Зустрічі зі спеціалістами")}
  <p style="font-size:12px;color:#52605E;margin-bottom:14px">Живий формат — безкоштовно у програмі (замість стандартної ціни).</p>
  <div class="pdf-no-break" style="display:grid;grid-template-columns:repeat(3,1fr);gap:13px;margin-bottom:24px">
   <div style="background:#FBFAF7;border:1px solid #E4DDD1;border-radius:12px;padding:15px">
    <div style="font-weight:700;font-size:13px;margin-bottom:6px">Зустрічі з Анастасією</div>
    <div style="font-size:11px;color:#3F6B54;font-weight:700;margin-bottom:8px">безкоштовно · <s style="color:#A39B8C;font-weight:400">2 000 ₴</s></div>
    <div style="font-size:11.5px;color:#52605E;line-height:1.5">Харчування, тренування, ЛФК. Розбір індивідуальних ситуацій, мотивація.</div>
   </div>
   <div style="background:#FBFAF7;border:1px solid #E4DDD1;border-radius:12px;padding:15px">
    <div style="font-weight:700;font-size:13px;margin-bottom:6px">Гастроентеролог${tf.inc.includes(16)?" (груп. + індивід.)":tf.inc.includes(13)?" (груп.)":""}</div>
    <div style="font-size:11px;color:#3F6B54;font-weight:700;margin-bottom:8px">безкоштовно · <s style="color:#A39B8C;font-weight:400">1 300 ₴</s></div>
    <div style="font-size:11.5px;color:#52605E;line-height:1.5">Здуття, важкість, закрепи, жовчовідтік, болі в животі.</div>
   </div>
   <div style="background:#FBFAF7;border:1px solid #E4DDD1;border-radius:12px;padding:15px">
    <div style="font-weight:700;font-size:13px;margin-bottom:6px">Психотерапевт${tf.inc.includes(17)?" (груп. + індивід.)":tf.inc.includes(14)?" (груп.)":""}</div>
    <div style="font-size:11px;color:#3F6B54;font-weight:700;margin-bottom:8px">безкоштовно · <s style="color:#A39B8C;font-weight:400">2 000 ₴</s></div>
    <div style="font-size:11.5px;color:#52605E;line-height:1.5">Емоції, стрес, установки, причини емоційного переїдання.</div>
   </div>
  </div>
  ${!tf.inc.includes(12)&&!tf.inc.includes(13)?`<p style="font-size:11px;color:#A39B8C;margin:-12px 0 18px;font-style:italic">* Зустрічі зі спеціалістами доступні у тарифах «Посилений» та «Тотальний».</p>`:""}

  ${pdfSec(6,"Бонуси у подарунок")}
  ${bonusHTML}
 </div>

 <!-- INVESTMENT -->
 <div class="pdf-page">
  ${pdfSec(7,"Ваш формат інвестиції","#5A1F28")}
  <div class="pdf-no-break" style="border:2px solid #C9A24B;border-radius:16px;overflow:hidden;margin-bottom:14px">
   <div style="background:${tariffGrad};color:#fff;padding:24px 28px">
    <div style="font-size:10px;letter-spacing:2px;text-transform:uppercase;opacity:.85;margin-bottom:10px">Тариф для вас</div>
    <div style="font-family:'Lora',serif;font-size:28px;font-weight:700;line-height:1.1">«${tf.name}»</div>
    <div style="font-size:13px;opacity:.85;margin-top:5px">${tf.dur}</div>
    <div style="font-family:'Lora',serif;font-size:32px;font-weight:700;margin-top:14px">${fmt(pr.uah)} ₴ · ${fmt(pr.eur)} €${state.discount>0?` <span style="font-size:14px;opacity:.78;font-weight:500">(знижка ${state.discount}%)</span>`:""}</div>
   </div>
   <div style="padding:20px 28px;background:#fff">
    <table style="width:100%;border-collapse:collapse"><tbody>${
     (()=>{let r="";for(let i=0;i<tf.inc.length;i+=2){const a=tf.inc[i],b=tf.inc[i+1];
      r+=`<tr><td style="padding:5px 14px 5px 0;font-size:11.5px;color:#52605E;vertical-align:top;width:50%"><span style="color:#5B8C6E;font-weight:800;margin-right:7px">✓</span>${F[a]}</td>${b!=null?`<td style="padding:5px 0;font-size:11.5px;color:#52605E;vertical-align:top;width:50%"><span style="color:#5B8C6E;font-weight:800;margin-right:7px">✓</span>${F[b]}</td>`:'<td></td>'}</tr>`;}return r;})()
    }</tbody></table>
    ${state.extras?`<div style="margin-top:12px;padding:10px 14px;background:#FBF0DC;border-radius:9px;font-size:12px;color:#9A6710"><b>Додатково:</b> ${state.extras}</div>`:""}
   </div>
  </div>
  <div class="pdf-no-break" style="background:#E9F0EA;border:1px solid #CFE0D2;border-radius:12px;padding:15px 20px;font-size:12.5px;color:#3F6B54;line-height:1.55;margin-bottom:18px">
   <b style="font-size:13.5px">🛡 Гарантія результату.</b> Ви проходите шлях не самотужки: вас супроводжує куратор і профільні спеціалісти на кожному етапі.
  </div>

  <div class="pdf-no-break">
   <p style="font-size:11.5px;color:#A39B8C;font-style:italic;margin-bottom:0">* Якщо потрібно — є можливість розбити оплату на частини без відсотків (за вас їх платимо ми):</p>
   ${instHTML}
  </div>
 </div>

 <!-- REVIEWS — last page(s), no fixed break -->
 <div class="pdf-page">
  ${pdfSec(8,"Реальні результати учасниць")}
  <p style="font-size:12px;color:#52605E;margin-bottom:18px">Живі кейси «до/після» — жінки, які пройшли програму.</p>
  ${reviewHTML}
  <div style="margin-top:24px;text-align:center;padding:22px;background:linear-gradient(135deg,#F7F4EE,#EDE8DF);border-radius:14px">
   <div style="font-family:'Lora',serif;font-style:italic;font-size:15px;color:#3F6B54;line-height:1.5">${state.name?state.name+", ваше":"Ваше"} тіло вміє відновлюватись.<br>Потрібно лише дати йому правильний маршрут — і пройти його не самотужки.</div>
   <div style="margin-top:14px;font-size:10px;color:#A39B8C;letter-spacing:1.5px;text-transform:uppercase">BeSlim · ${date}${state.coach?" · "+state.coach:""}</div>
  </div>
 </div>
 `;

 const root=$("#bs-report-root");root.innerHTML=html;
 const btn=$("#bs-pdf-btn");btn.disabled=true;btn.textContent="⏳ Формуємо PDF...";

 // Make root briefly visible (but pointer-events:none) so html2canvas can render it properly
 const prevVisibility=root.style.visibility;
 root.style.visibility="visible";

 // Preload images + wait for fonts to be ready
 const imgs=[...root.querySelectorAll("img")];
 const imgPromises=imgs.map(im=>im.complete&&im.naturalWidth>0?Promise.resolve():new Promise(res=>{im.onload=im.onerror=res;setTimeout(res,15000);}));
 const fontPromise=(document.fonts&&document.fonts.ready)||Promise.resolve();

 Promise.all([fontPromise,...imgPromises]).then(()=>new Promise(r=>setTimeout(r,200))).then(()=>{
  console.log("[BeSlim PDF] starting render, root size:",root.scrollHeight,"px");
  return html2pdf().set({
   margin:[0,0,0,0],
   filename:`Карта-${(state.name||"клієнт").replace(/\s+/g,"-")}.pdf`,
   image:{type:"jpeg",quality:.95},
   html2canvas:{scale:2,useCORS:true,allowTaint:false,letterRendering:true,backgroundColor:"#ffffff",imageTimeout:20000,logging:false,windowWidth:794},
   jsPDF:{unit:"px",format:[794,1123],orientation:"portrait",hotfixes:["px_scaling"]},
   pagebreak:{mode:["css","legacy"],avoid:".pdf-no-break"}
  }).from(root).save();
 }).then(()=>{
  root.style.visibility=prevVisibility;
  toast("✓ PDF сформовано");btn.disabled=false;btn.textContent="📄 Сформувати PDF для клієнта";
 }).catch(e=>{
  root.style.visibility=prevVisibility;
  console.error("[BeSlim PDF] ERROR:",e);
  toast("Помилка PDF: "+e.message,true);
  btn.disabled=false;btn.textContent="📄 Сформувати PDF для клієнта";
 });
}

// Expose to host page
window._generatePDF = generatePDF;
})();
