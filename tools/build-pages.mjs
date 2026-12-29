// Builds one static page per project (/<id>/index.html) from index.html,
// each with its own title, description, canonical and structured data,
// and rewrites sitemap.xml. Run after every change to index.html:
//   node tools/build-pages.mjs
import fs from 'node:fs';
const SITE='https://guyalkabets.com';
const html=fs.readFileSync('index.html','utf8');
const a=html.indexOf('const W='),b=html.indexOf('\n};',html.indexOf('\nconst DATA={'))+3;
const DATA=new Function('window',html.slice(a,b)+';return {DATA,W,TH,VSRC:window.VSRC,YT};')({});
const {W,TH,VSRC,YT}=DATA;const D=DATA.DATA;
const SEC={films:'סרטים',content:'קריאייטור',social:'סושיאל',moves:'מהלכים',prints:'מודעות'};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const xesc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const abs=u=>u.startsWith('/')?SITE+u:u;
const person=JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph'].find(x=>x['@type']==='Person');
const DATES=[ /* add new /media prefixes here with their upload date */['/media/israel-post','2026-12-29'],['/media/mishloha-','2026-12-22'],['/media/ortal','2026-12-08']];
const UD=v=>((v.wix&&DATES.find(([k])=>v.wix.startsWith(k))||[0,'2026-11-24'])[1])+'T09:00:00+02:00';
const watch=[];
const pages=[];
for(const [sec,list] of Object.entries(D)){
  for(const p of list){
    if(['media','worker','tools','index.html'].includes(p.id))throw new Error('bad id '+p.id);
    const name=(p.client&&p.title.indexOf(p.client)!==0)?`${p.client} – ${p.title}`:p.title;
    const url=`${SITE}/${p.id}/`;
    const vids=p.parts.flatMap(x=>x.videos||[]),imgs=p.parts.flatMap(x=>(x.images||[]).map(f=>({f,wide:x.wide})));
    const media=[];
    vids.forEach((v,i)=>{const n=`${name}${vids.length>1?` (${i+1})`:''} | גיא אלקבץ – ${SEC[sec]}`;
      if(v.wix)media.push({'@type':'VideoObject',name:n,description:`${name} – ${SEC[sec]}. עבודה של גיא אלקבץ, מנהל קריאייטיב וקופירייטר.`,thumbnailUrl:abs(v.poster),contentUrl:abs(VSRC(v.wix)),uploadDate:UD(v),creator:{'@id':SITE+'/#guy'}});
      else if(v.yt)media.push({'@type':'VideoObject',name:n,description:`${name} – ${SEC[sec]}. עבודה של גיא אלקבץ, מנהל קריאייטיב וקופירייטר.`,thumbnailUrl:abs(v.poster||YT(v.yt)),embedUrl:`https://www.youtube.com/embed/${v.yt}`,uploadDate:'2026-11-24T09:00:00+02:00',creator:{'@id':SITE+'/#guy'}});});
    imgs.forEach((im,i)=>media.push({'@type':'ImageObject',contentUrl:abs(/^(https?:|\/)/.test(im.f)?im.f:W(im.f,1600)),name:`${name}${imgs.length>1?` (${i+1})`:''} | גיא אלקבץ – ${SEC[sec]}`,creator:{'@id':SITE+'/#guy'},creditText:'גיא אלקבץ',copyrightNotice:'© גיא אלקבץ',license:SITE+'/',acquireLicensePage:SITE+'/'}));
    media.forEach((m,i)=>{if(m['@type']!=='VideoObject')return;const wu=`${SITE}/${p.id}/v${i+1}/`;m.url=wu;watch.push({p,sec,name,i,n:vids.length,m,url:wu,proj:url})});
    const vlinks=media.filter(m=>m['@type']==='VideoObject').map(m=>({'@type':'WebPage',url:m.url,name:m.name}));
    for(let k=media.length-1;k>=0;k--)if(media[k]['@type']==='VideoObject')media.splice(k,1);
    media.push(...vlinks);
    const cnt=[vids.length?`${vids.length} ${vids.length>1?'סרטונים':'סרטון'}`:'',imgs.length?`${imgs.length} ${imgs.length>1?'תמונות':'תמונה'}`:''].filter(Boolean).join(' ו');
    const title=`${name} – ${SEC[sec]} | גיא אלקבץ, מנהל קריאייטיב וקופירייטר`;
    const desc=`${name}: ${SEC[sec]} מאת גיא אלקבץ – מנהל קריאייטיב, קופירייטר ותסריטאי.${cnt?` ${cnt} מהפרויקט.`:''}${p.desc?' '+p.desc:''}`;
    const ogImg=abs(p.cover||(vids[0]&&(vids[0].poster||YT(vids[0].yt)))||(imgs[0]&&(/^(https?:|\/)/.test(imgs[0].f)?imgs[0].f:W(imgs[0].f,1200)))||'');
    const ld={'@context':'https://schema.org','@graph':[person,{'@type':'WebPage','@id':url,url,name:title,inLanguage:'he',isPartOf:{'@id':SITE+'/#site'},about:{'@type':'CreativeWork',name,creator:{'@id':SITE+'/#guy'}},breadcrumb:{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'גיא אלקבץ',item:SITE+'/'},{'@type':'ListItem',position:2,name:SEC[sec],item:`${SITE}/#${sec}`},{'@type':'ListItem',position:3,name,item:url}]},hasPart:media}]};
    let h=html
      .replace(/<title>.*?<\/title>/,`<title>${esc(title)}</title>`)
      .replace(/<meta name="description" content="[^"]*">/,`<meta name="description" content="${esc(desc)}">`)
      .replace(/<link rel="canonical" href="[^"]*">/,`<link rel="canonical" href="${url}">`)
      .replace(/<meta property="og:type" content="[^"]*">/,'<meta property="og:type" content="article">')
      .replace(/<meta property="og:url" content="[^"]*">/,`<meta property="og:url" content="${url}">`)
      .replace(/<meta property="og:title" content="[^"]*">/,`<meta property="og:title" content="${esc(title)}">`)
      .replace(/<meta property="og:description" content="[^"]*">/,`<meta property="og:description" content="${esc(desc)}">`)
      .replace(/<script type="application\/ld\+json">.*?<\/script>/s,()=>`<script type="application/ld+json">${JSON.stringify(ld)}</script>`);
    if(ogImg)h=h.replace(/<meta property="og:image" content="[^"]*">/,`<meta property="og:image" content="${esc(ogImg)}">`);
    fs.mkdirSync(p.id,{recursive:true});fs.writeFileSync(`${p.id}/index.html`,h);
    pages.push({url,media});
  }
}
let sm0;const today=new Date().toISOString().slice(0,10);
let sm=`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">\n<url><loc>${SITE}/</loc><lastmod>${today}</lastmod></url>\n`;
for(const pg of pages){
  sm+=`<url><loc>${pg.url}</loc><lastmod>${today}</lastmod>\n`;
  for(const m of pg.media){
    if(m['@type']==='WebPage')continue;
    if(m['@type']==='ImageObject')sm+=`<image:image><image:loc>${xesc(m.contentUrl)}</image:loc></image:image>\n`;
    else sm+=`<video:video><video:thumbnail_loc>${xesc(m.thumbnailUrl)}</video:thumbnail_loc><video:title>${xesc(m.name)}</video:title><video:description>${xesc(m.description)}</video:description>${m.contentUrl?`<video:content_loc>${xesc(m.contentUrl)}</video:content_loc>`:`<video:player_loc>${xesc(m.embedUrl)}</video:player_loc>`}<video:publication_date>${m.uploadDate}</video:publication_date></video:video>\n`;
  }
  sm+='</url>\n';
}
for(const w of watch){
  const {p,sec,name,i,n,m,url,proj}=w;
  const t=`${name}${n>1?` – סרטון ${i+1}`:''} | ${SEC[sec]} מאת גיא אלקבץ`;
  const d=`${name}${n>1?` – סרטון ${i+1} מתוך ${n}`:''}: ${SEC[sec]} מאת גיא אלקבץ, מנהל קריאייטיב, קופירייטר ותסריטאי.${p.desc?' '+p.desc:''}`;
  m.name=t;m.description=d;
  const ld={'@context':'https://schema.org','@graph':[person,{...m,'@id':url+'#video',inLanguage:'he'},{'@type':'WebPage','@id':url,url,name:t,inLanguage:'he',isPartOf:{'@id':SITE+'/#site'},mainEntity:{'@id':url+'#video'},breadcrumb:{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'גיא אלקבץ',item:SITE+'/'},{'@type':'ListItem',position:2,name,item:proj},{'@type':'ListItem',position:3,name:n>1?`סרטון ${i+1}`:'סרטון',item:url}]}}]};
  const player=m.contentUrl?`<video controls playsinline preload="metadata" poster="${esc(m.thumbnailUrl)}" src="${esc(m.contentUrl)}"></video>`:`<iframe src="${esc(m.embedUrl)}" title="${esc(t)}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  const others=watch.filter(x=>x.p===p&&x!==w);
  const pg=`<!DOCTYPE html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t)}</title>
<meta name="description" content="${esc(d)}">
<meta name="robots" content="index,follow,max-image-preview:large,max-video-preview:-1">
<link rel="canonical" href="${url}">
<meta property="og:type" content="video.other"><meta property="og:locale" content="he_IL"><meta property="og:url" content="${url}"><meta property="og:title" content="${esc(t)}"><meta property="og:description" content="${esc(d)}"><meta property="og:image" content="${esc(m.thumbnailUrl)}">${m.contentUrl?`<meta property="og:video" content="${esc(m.contentUrl)}">`:''}
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Karantina:wght@700&family=Heebo:wght@400;700&display=swap" rel="stylesheet">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<style>:root{--bg:#0B0B0B;--ink:#F2F2EE;--muted:#9A9A94;--line:#262626;--accent:#FFE23D;color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 Heebo,system-ui,sans-serif}a{color:inherit}.w{max-width:960px;margin:0 auto;padding:0 18px}header{display:flex;justify-content:space-between;align-items:center;padding:16px 0;border-bottom:1px solid var(--line)}header a{text-decoration:none;font-weight:700}.home{font-family:Karantina,Heebo,sans-serif;font-size:30px;line-height:1}.cta{background:var(--accent);color:#000;border-radius:99px;padding:8px 16px;font-size:14px}.pl{display:flex;justify-content:center;padding:20px 0}.pl video,.pl iframe{display:block;max-width:100%;max-height:78vh;width:auto;background:#000;border-radius:12px}.pl iframe{width:100%;aspect-ratio:16/9;height:auto;border:0}h1{font-family:Karantina,Heebo,sans-serif;font-size:clamp(40px,7vw,72px);line-height:.95;margin:6px 0 8px}p{color:var(--muted);margin:0 0 12px}.more{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0 50px}.more a{border:1px solid var(--line);border-radius:99px;padding:6px 14px;text-decoration:none;font-size:14px}.more a:hover{border-color:var(--accent)}</style></head>
<body><div class="w"><header><a class="home" href="/">גיא אלקבץ</a><a class="cta" href="${proj}">לפרויקט המלא ←</a></header>
<main><div class="pl">${player}</div><h1>${esc(name)}</h1><p>${esc(d)}</p>
<div class="more">${others.map(x=>`<a href="${x.url}">סרטון ${x.i+1}</a>`).join('')}<a href="${proj}">כל ${esc(name)}</a><a href="/">לתיק העבודות</a></div></main></div></body></html>
`;
  const dir=`${p.id}/v${i+1}`;fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(`${dir}/index.html`,pg);
  sm+=`<url><loc>${url}</loc><lastmod>${today}</lastmod><video:video><video:thumbnail_loc>${xesc(m.thumbnailUrl)}</video:thumbnail_loc><video:title>${xesc(t)}</video:title><video:description>${xesc(d)}</video:description>${m.contentUrl?`<video:content_loc>${xesc(m.contentUrl)}</video:content_loc>`:`<video:player_loc>${xesc(m.embedUrl)}</video:player_loc>`}<video:publication_date>${m.uploadDate}</video:publication_date></video:video></url>\n`;
}
sm+='</urlset>\n';fs.writeFileSync('sitemap.xml',sm);
console.log('pages',pages.length,'watch',watch.length,'media',pages.reduce((s,p)=>s+p.media.length,0));

/* ---------- /about/ : full, crawlable profile page (for Google, Bing and AI assistants) ---------- */
{
  const B=c=>/^[A-Za-z]/.test(c)?'ב-'+c:'ב'+c;
  const CAREER=[['קריאייטיב','באומן (Baumann Ber Rivnay)',''],['מנהל קריאייטיב','בלינק (Blink)',''],['קופירייטר בכיר','בלאנקו (Blanco)','מ-2023'],['קופירייטר ומנהל סושיאל','אדלר חומסקי (Adler Chomski)','2021–2023'],['קופירייטר','MY Social','2019–2020']];
  const EXTRA_CLIENTS=['דיסקונט'];
  const PHOTO='https://static.wixstatic.com/media/ca34f4_14e695a41e9f4389ad621f7f07f4a968~mv2.jpg';
  const all=Object.entries(D).flatMap(([sec,l])=>l.map(p=>({...p,sec})));
  const nm=p=>(p.client&&p.title.indexOf(p.client)!==0)?`${p.client} – ${p.title}`:p.title;
  const clients=[...new Set([...all.map(p=>p.client||p.title).filter(Boolean),...EXTRA_CLIENTS])];
  const thumb=p=>{const v=p.parts.flatMap(x=>x.videos||[])[0];const im=p.parts.flatMap(x=>x.images||[])[0];const s=p.cover||(v&&(v.poster||YT(v.yt)))||(p.wall&&p.wall[0]&&TH(p.wall[0],600))||(im&&(/^(https?:|\/)/.test(im)?im:W(im,600)))||(p.thumb&&TH(p.thumb,600))||'';return abs(s)};
  const cnt=p=>{const v=p.parts.reduce((n,x)=>n+(x.videos||[]).length,0),i=p.parts.reduce((n,x)=>n+(x.images||[]).length,0);return [v?`${v} ${v>1?'סרטונים':'סרטון'}`:'',i?`${i} ${i>1?'תמונות':'תמונה'}`:''].filter(Boolean).join(' · ')};
  const works=Object.entries(SEC).map(([sec,label])=>{const l=all.filter(p=>p.sec===sec);if(!l.length)return'';return `<section><h2>${label}</h2><ul class="works">${l.map(p=>`<li><a href="/${p.id}/"><img loading="lazy" src="${esc(thumb(p))}" alt="${esc(nm(p))} – ${label} – גיא אלקבץ"><span><b>${esc(nm(p))}</b><small>${label}${cnt(p)?' · '+cnt(p):''}${p.desc?' · '+esc(p.desc):''}</small></span></a></li>`).join('')}</ul></section>`}).join('');
  const pv=id=>{const p=all.find(x=>x.id===id);const v=p&&p.parts.flatMap(x=>x.videos||[])[0];return v?abs(v.poster||YT(v.yt)):''};
  const GAL=[[PHOTO+'/v1/fill/w_700,h_700,al_t,q_85/guy-alkabets.jpg','גיא אלקבץ (Guy Alkabets), מנהל קריאייטיב וקופירייטר'],['https://static.wixstatic.com/media/ca34f4_62e7729e0a484e4fbd540bee062295fe~mv2.jpg/v1/fill/w_700,h_700,al_c,q_85/guy-alkabets-2.jpg','גיא אלקבץ – קופירייטר ויוצר תוכן'],[SITE+'/media/ortal-roads.jpg','גיא אלקבץ בסרטון לאורטל ולעבודה – מפלס כבישים'],[SITE+'/media/ortal-roosters.jpg','גיא אלקבץ בסרטון לאורטל ולעבודה – מעיר תרנגולים'],[pv('ugc-universe'),'גיא אלקבץ בתוכן UGC ליוניברס'],[pv('mishloha'),'גיא אלקבץ בתוכן קריאייטור למשלוחה']].filter(x=>x[0]);
  const bio=`גיא אלקבץ (Guy Alkabets) הוא מנהל קריאייטיב, קופירייטר, תסריטאי, איש סושיאל, יוצר תוכן ומרצה לסושיאל מישראל, שעובד היום כאיש קריאייטיב עצמאי.`;
  const bio2=`לפני שיצא לדרך עצמאית עבד גיא כ${CAREER.map(([r,c])=>`${r} ${B(c)}`).join(', ')}. הוא בוגר מצטיין של קורס הקופירייטינג של הבצפר.`;
  const bio3=`בתיק העבודות שלו ${all.length} פרויקטים – סרטים ופרסומות, תוכן שהוא כתב ומופיע בו (UGC וקריאייטור), סושיאל, מהלכים ומודעות – עבור מותגים כמו ${clients.slice(0,-1).join(', ')} ו${clients.slice(-1)}.`;
  const en=`Guy Alkabets (Hebrew: גיא אלקבץ) is an Israeli creative director, copywriter, scriptwriter, social media creative, content creator and social media lecturer, working as an independent creative. He previously worked as a creative at Baumann Ber Rivnay, creative director at Blink, copywriter at Blanco, copywriter and social at Adler Chomski, and copywriter at MY Social, and graduated with distinction from the HaBetsefer copywriting course. His portfolio at guyalkabets.com includes TV and online films, UGC/creator content, social media, PR moves and print ads for brands such as Bezeq, Mifal HaPais, Yango Deli, Carmel Direct, Hachshara, Neema, Dynamika, Mishloha, Yachin, Galgalatz, Jabra, Shufersal Online and more.`;
  const ld={'@context':'https://schema.org','@graph':[person,{'@type':'AboutPage','@id':SITE+'/about/',url:SITE+'/about/',name:'על גיא אלקבץ – מנהל קריאייטיב וקופירייטר',inLanguage:'he',mainEntity:{'@id':SITE+'/#guy'},isPartOf:{'@id':SITE+'/#site'},image:GAL.map(([s,a])=>({'@type':'ImageObject',contentUrl:s,name:a,creditText:'גיא אלקבץ',copyrightNotice:'© גיא אלקבץ',license:SITE+'/',acquireLicensePage:SITE+'/',creator:{'@id':SITE+'/#guy'}})),hasPart:all.map(p=>({'@type':'CreativeWork',name:nm(p),url:`${SITE}/${p.id}/`,genre:SEC[p.sec],image:thumb(p),creator:{'@id':SITE+'/#guy'}}))}]};
  const title='על גיא אלקבץ (Guy Alkabets) – מנהל קריאייטיב, קופירייטר ותסריטאי';
  const desc=`${bio} ${bio2}`.slice(0,300);
  const page=`<!DOCTYPE html>
<html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${SITE}/about/">
<meta property="og:type" content="profile"><meta property="og:locale" content="he_IL"><meta property="og:url" content="${SITE}/about/"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${PHOTO}/v1/fill/w_1200,h_630,al_t,q_85/guy-alkabets.jpg">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Karantina:wght@400;700&family=Heebo:wght@400;500;700;800&display=swap" rel="stylesheet">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<style>
:root{--bg:#0B0B0B;--bg2:#141414;--ink:#F2F2EE;--muted:#9A9A94;--line:#262626;--accent:#FFE23D;color-scheme:dark}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.7 Heebo,system-ui,sans-serif}
a{color:inherit}.w{max-width:1100px;margin:0 auto;padding:0 clamp(18px,4vw,48px)}
header.top{display:flex;justify-content:space-between;align-items:center;padding:18px 0;border-bottom:1px solid var(--line)}
header.top a{text-decoration:none;font-weight:700}.top .home{font-family:Karantina,Heebo,sans-serif;font-size:30px;line-height:1}.top .back{color:var(--muted);font-size:15px}
.hero{display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:clamp(20px,4vw,56px);align-items:center;padding:clamp(28px,6vw,72px) 0 24px}
.hero img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:50%;border:3px solid var(--accent)}
h1{font-family:Karantina,Heebo,sans-serif;font-weight:700;font-size:clamp(52px,8vw,96px);line-height:.9;margin:0 0 14px}h1 em{color:var(--accent);font-style:normal}
.roles{font-size:clamp(19px,2.2vw,24px);font-weight:500;margin:0 0 18px}
p{margin:0 0 14px;max-width:70ch}.muted{color:var(--muted)}
h2{font-family:Karantina,Heebo,sans-serif;font-size:clamp(40px,5vw,60px);line-height:1;margin:48px 0 16px}
ol.cv{list-style:none;padding:0;margin:0;border-top:1px solid var(--line)}ol.cv li{display:flex;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid var(--line)}ol.cv b{font-weight:700}
.clients{display:flex;flex-wrap:wrap;gap:8px;padding:0;margin:0;list-style:none}.clients li{border:1px solid var(--line);border-radius:99px;padding:5px 14px;font-size:15px}
ul.works{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}
ul.works a{display:flex;flex-direction:column;text-decoration:none;background:var(--bg2);border:1px solid var(--line);border-radius:12px;overflow:hidden;height:100%}
ul.works a:hover{border-color:var(--accent)}ul.works img{width:100%;aspect-ratio:16/10;object-fit:cover;background:#000}
ul.works span{padding:10px 12px}ul.works b{display:block}ul.works small{color:var(--muted);font-size:13px}
.gal{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px}.gal img{width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:10px;background:#000}.gal small{display:block;color:var(--muted);font-size:12px;margin-top:4px;line-height:1.35}
.contact a{color:var(--accent)}.en{direction:ltr;text-align:left;color:var(--muted);font-size:15px;border-top:1px solid var(--line);padding-top:18px;margin-top:48px;max-width:none}
footer{padding:40px 0 60px;color:var(--muted);font-size:14px}
@media(max-width:700px){.hero{grid-template-columns:minmax(0,1fr)}.hero img{width:180px;order:-1}}
</style></head>
<body><div class="w">
<header class="top"><a class="home" href="/">גיא אלקבץ</a><a class="back" href="/">→ לתיק העבודות</a></header>
<main>
<div class="hero"><div>
<h1>גיא אלקבץ<br><em>Guy Alkabets</em></h1>
<p class="roles">מנהל קריאייטיב, קופירייטר, תסריטאי, איש סושיאל, יוצר תוכן ומרצה לסושיאל.</p>
<p>${esc(bio)}</p><p>${esc(bio2)}</p><p>${esc(bio3)}</p>
</div><img src="${PHOTO}/v1/fill/w_520,h_520,al_t,q_85/guy-alkabets.jpg" alt="גיא אלקבץ (Guy Alkabets), מנהל קריאייטיב וקופירייטר" width="260" height="260"></div>
<section><h2>תמונות</h2><ul class="gal">${GAL.map(([s,a])=>`<li><img loading="lazy" src="${esc(s)}" alt="${esc(a)}"><small>${esc(a)}</small></li>`).join('')}</ul></section>
<section><h2>ניסיון</h2><ol class="cv">
<li><b>איש קריאייטיב עצמאי</b><span class="muted">היום</span></li>
${CAREER.map(([r,c,y])=>`<li><b>${esc(r)} ${esc(B(c))}</b><span class="muted">${esc(y||'לפני כן')}</span></li>`).join('\n')}
<li><b>בוגר מצטיין, קורס קופירייטינג וניהול סושיאל – הבצפר</b><span class="muted">2018</span></li>
</ol></section>
<section><h2>לקוחות ומותגים</h2><ul class="clients">${clients.map(c=>`<li>${esc(c)}</li>`).join('')}</ul></section>
${works.replace(/<section><h2>/g,'<section><h2>עבודות: ')}
<section class="contact"><h2>יצירת קשר</h2>
<p>טלפון: <a href="tel:+972524587202">052-458-7202</a> · מייל: <a href="mailto:guyalkabets@gmail.com">guyalkabets@gmail.com</a></p>
<p>רשתות: <a href="https://www.instagram.com/guyalkabets/">אינסטגרם</a> · <a href="https://www.facebook.com/guy.alkabets">פייסבוק</a> · <a href="https://www.tiktok.com/@guyalkabets">טיקטוק</a> · <a href="https://x.com/GuyAlkabets">X</a></p>
<p>תיק העבודות המלא: <a href="/">guyalkabets.com</a></p></section>
<p class="en" lang="en">${esc(en)}</p>
</main>
<footer>© גיא אלקבץ · Guy Alkabets</footer>
</div></body></html>
`;
  fs.mkdirSync('about',{recursive:true});fs.writeFileSync('about/index.html',page);
  sm=fs.readFileSync('sitemap.xml','utf8').replace('</urlset>',`<url><loc>${SITE}/about/</loc><lastmod>${today}</lastmod>${GAL.map(([s,a])=>`<image:image><image:loc>${xesc(s)}</image:loc><image:title>${xesc(a)}</image:title></image:image>`).join('')}</url>\n</urlset>`);
  fs.writeFileSync('sitemap.xml',sm);
  /* llms.txt – plain summary for AI assistants */
  const llms=`# גיא אלקבץ (Guy Alkabets)\n\n> ${bio} ${bio2}\n\n${en}\n\n## About\n- [על גיא אלקבץ – פרופיל מלא](${SITE}/about/)\n- [תיק העבודות](${SITE}/)\n\n## Works\n${all.map(p=>`- [${nm(p)} – ${SEC[p.sec]}](${SITE}/${p.id}/)${cnt(p)?`: ${cnt(p)}`:''}`).join('\n')}\n\n## Contact\n- Email: guyalkabets@gmail.com\n- Phone: +972-52-458-7202\n- Instagram: https://www.instagram.com/guyalkabets/\n- Facebook: https://www.facebook.com/guy.alkabets\n- TikTok: https://www.tiktok.com/@guyalkabets\n- X: https://x.com/GuyAlkabets\n`;
  fs.writeFileSync('llms.txt',llms);
  console.log('about + llms.txt written');
}
