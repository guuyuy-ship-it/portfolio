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
const pages=[];
for(const [sec,list] of Object.entries(D)){
  for(const p of list){
    if(['media','worker','tools','index.html'].includes(p.id))throw new Error('bad id '+p.id);
    const name=(p.client&&p.title.indexOf(p.client)!==0)?`${p.client} – ${p.title}`:p.title;
    const url=`${SITE}/${p.id}/`;
    const vids=p.parts.flatMap(x=>x.videos||[]),imgs=p.parts.flatMap(x=>(x.images||[]).map(f=>({f,wide:x.wide})));
    const media=[];
    vids.forEach((v,i)=>{const n=`${name}${vids.length>1?` (${i+1})`:''} | גיא אלקבץ – ${SEC[sec]}`;
      if(v.wix)media.push({'@type':'VideoObject',name:n,description:`${name} – ${SEC[sec]}. עבודה של גיא אלקבץ, מנהל קריאייטיב וקופירייטר.`,thumbnailUrl:abs(v.poster),contentUrl:abs(VSRC(v.wix)),uploadDate:(v.wix.startsWith('/media/ortal')?'2026-12-08':'2026-11-24')+'T09:00:00+02:00',creator:{'@id':SITE+'/#guy'}});
      else if(v.yt)media.push({'@type':'VideoObject',name:n,description:`${name} – ${SEC[sec]}. עבודה של גיא אלקבץ, מנהל קריאייטיב וקופירייטר.`,thumbnailUrl:abs(v.poster||YT(v.yt)),embedUrl:`https://www.youtube.com/embed/${v.yt}`,uploadDate:'2026-11-24T09:00:00+02:00',creator:{'@id':SITE+'/#guy'}});});
    imgs.forEach((im,i)=>media.push({'@type':'ImageObject',contentUrl:abs(/^(https?:|\/)/.test(im.f)?im.f:W(im.f,1600)),name:`${name}${imgs.length>1?` (${i+1})`:''} | גיא אלקבץ – ${SEC[sec]}`,creator:{'@id':SITE+'/#guy'},creditText:'גיא אלקבץ',copyrightNotice:'© גיא אלקבץ',license:SITE+'/',acquireLicensePage:SITE+'/'}));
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
const today=new Date().toISOString().slice(0,10);
let sm=`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">\n<url><loc>${SITE}/</loc><lastmod>${today}</lastmod></url>\n`;
for(const pg of pages){
  sm+=`<url><loc>${pg.url}</loc><lastmod>${today}</lastmod>\n`;
  for(const m of pg.media){
    if(m['@type']==='ImageObject')sm+=`<image:image><image:loc>${xesc(m.contentUrl)}</image:loc></image:image>\n`;
    else sm+=`<video:video><video:thumbnail_loc>${xesc(m.thumbnailUrl)}</video:thumbnail_loc><video:title>${xesc(m.name)}</video:title><video:description>${xesc(m.description)}</video:description>${m.contentUrl?`<video:content_loc>${xesc(m.contentUrl)}</video:content_loc>`:`<video:player_loc>${xesc(m.embedUrl)}</video:player_loc>`}<video:publication_date>${m.uploadDate}</video:publication_date></video:video>\n`;
  }
  sm+='</url>\n';
}
sm+='</urlset>\n';fs.writeFileSync('sitemap.xml',sm);
console.log('pages',pages.length,'media',pages.reduce((s,p)=>s+p.media.length,0));
