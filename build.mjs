// visbimash site builder. Run: node build.mjs  (Cloudflare runs this automatically on every upload)
// Every *.html file in this folder is a tool. Home page, categories, search and sitemap are generated.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
const ROOT=process.cwd(),OUT=path.join(ROOT,'dist');
const SITE=(process.env.SITE_URL||'https://visbimash.xyz').replace(/\/$/,'');
const PAGE_SIZE=50,HOME_CATS=30,HOME_NEW=12;
const NOW=new Date().toISOString().slice(0,10);
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const faN=n=>Number(n).toLocaleString('fa-IR');
const slugify=(s)=>{const a=String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');return a&&/^[a-z0-9-]+$/.test(String(s).toLowerCase().trim().replace(/\s+/g,'-'))?a:'c'+crypto.createHash('md5').update(String(s)).digest('hex').slice(0,6)};
// ---------- 1. find tools
const RESERVED=new Set(['index.html','404.html']);
const files=fs.readdirSync(ROOT).filter(f=>f.endsWith('.html')&&!RESERVED.has(f)&&!f.startsWith('_'));
const tools=[],warn=[];
for(const f of files){
  const html=fs.readFileSync(path.join(ROOT,f),'utf8'),slug=f.replace(/\.html$/,'');
  let m={};const b=html.match(/<script type="application\/json" id="vm-tool">([\s\S]*?)<\/script>/);
  if(b){try{m=JSON.parse(b[1])}catch(e){warn.push(f+': invalid vm-tool JSON, using defaults')}}
  const h1=(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)||[])[1],tt=(html.match(/<title>([\s\S]*?)<\/title>/)||[])[1];
  const title=m.title||(h1&&h1.replace(/<[^>]+>/g,'').trim())||(tt&&tt.trim())||slug;
  const lang=m.lang||(html.match(/<html[^>]*lang="([a-z-]+)"/)||[])[1]||'fa';
  const tag=m.tag||'سایر',cat=m.cat||(m.tag?slugify(m.tag):'other');
  tools.push({file:f,href:'/'+slug,title,lang,label:m.label||lang,tag,cat,group:m.group||slug,groupTitle:m.groupTitle||title,added:m.added||NOW});
}
// ---------- 2. group by tool (languages of one tool collapse into one entry), then categories
const rank=l=>l==='fa'?0:l==='en'?1:2;
const groups=new Map();
for(const t of tools){let g=groups.get(t.group);if(!g){g={key:t.group,items:[],added:t.added,cat:t.cat,tag:t.tag};groups.set(t.group,g)}g.items.push(t);if(t.added<g.added)g.added=t.added}
for(const g of groups.values()){g.items.sort((a,b)=>rank(a.lang)-rank(b.lang)||a.lang.localeCompare(b.lang));const p=g.items[0];g.title=p.groupTitle;g.cat=p.cat;g.tag=p.tag;g.href=p.href}
const cats=new Map();
for(const g of groups.values()){let c=cats.get(g.cat);if(!c){c={id:g.cat,name:g.tag,groups:[]};cats.set(g.cat,c)}c.groups.push(g)}
for(const c of cats.values())c.groups.sort((a,b)=>a.title.localeCompare(b.title,'fa'));
const catList=[...cats.values()].sort((a,b)=>b.groups.length-a.groups.length||a.name.localeCompare(b.name,'fa'));
const newest=[...groups.values()].sort((a,b)=>b.added.localeCompare(a.added)||a.title.localeCompare(b.title,'fa')).slice(0,HOME_NEW);
// ---------- 3. templates
const css=`@font-face{font-family:Vazirmatn;font-weight:100 900;font-display:swap;src:url(/vazirmatn.woff2) format("woff2")}
:root{color-scheme:dark;--bg:#000;--fg:#f5f5f5;--mute:#8a8a8a;--line:#1b1b1b;--line2:#333}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--bg);color:var(--fg);font:300 16px/1.85 Vazirmatn,"Noto Sans Arabic UI","Noto Sans Arabic","Segoe UI",system-ui,Tahoma,sans-serif;word-spacing:-.05em;-webkit-font-smoothing:antialiased}
a{color:inherit}.w{max-width:760px;margin:0 auto;padding:0 24px}
header{height:64px;display:flex;align-items:center;justify-content:space-between}
.brand{font:500 14px/1 system-ui,sans-serif;direction:ltr;text-decoration:none}
header nav a{color:var(--mute);font-size:14px;text-decoration:none}
h1{margin:0;font-weight:500;font-size:clamp(30px,6.4vw,52px);line-height:1.4;word-spacing:-.08em}
h2{font-size:15px;font-weight:400;color:var(--mute);margin:0 0 6px}
.hero{padding:clamp(70px,16vh,170px) 0 clamp(36px,7vh,70px)}
.hero p{margin:16px 0 0;color:var(--mute);max-width:26em}
.search{margin-top:clamp(34px,6vh,60px)}
.search input{width:100%;font:300 clamp(22px,5vw,30px)/1.5 inherit;font-family:inherit;color:var(--fg);background:transparent;border:0;border-bottom:1px solid var(--line2);border-radius:0;padding:4px 0 10px;outline:0;appearance:none}
.search input::placeholder{color:#444}
.search input:focus{border-bottom-color:var(--fg);box-shadow:0 1px 0 0 var(--fg)}
#sr{margin-top:6px}
.list{border-top:1px solid var(--line)}
.row{display:flex;justify-content:space-between;align-items:baseline;gap:16px;padding:20px 0;border-bottom:1px solid var(--line);color:var(--fg);text-decoration:none;transition:opacity .2s}
.row b{font-weight:500;font-size:clamp(17px,3.4vw,21px);line-height:1.6}
.row span{color:var(--mute);font-size:14px;white-space:nowrap}
.list:hover .row{opacity:.3}.list .row:hover{opacity:1}
.sec{margin-top:clamp(50px,9vh,90px)}
.langs{display:flex;flex-wrap:wrap;gap:2px 14px;font-size:13px;margin:-8px 0 14px}.langs a{color:var(--mute);text-decoration:none}.langs a:hover{color:var(--fg)}
.pager{display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:30px;font-size:15px;color:var(--mute)}.pager a{text-decoration:none}.pager b{color:var(--fg);font-weight:400}
.empty{color:var(--mute);padding:18px 0}
.crumb{font-size:14px;color:var(--mute);padding-top:10px}.crumb a{color:var(--mute);text-decoration:none}
footer{margin:100px 0 36px;color:var(--mute);font-size:13px;direction:ltr;text-align:right}
[hidden]{display:none!important}
@media(max-width:560px){.row{flex-direction:column;gap:0}}`.replace(/\n/g,'');
const ld=o=>`<script type="application/ld+json">${JSON.stringify(o)}</script>`;
const shell=({title,desc,url,body,extra=''})=>`<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="color-scheme" content="dark">
<meta name="theme-color" content="#000000">
<meta property="og:type" content="website"><meta property="og:locale" content="fa_IR"><meta property="og:site_name" content="visbimash">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}">
<meta name="twitter:card" content="summary">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%23000'/%3E%3Ccircle cx='16' cy='16' r='5' fill='%23fff'/%3E%3C/svg%3E">
${extra}
<style>${css}</style>
</head>
<body><div class="w">
${body}
<footer>visbimash.xyz</footer>
</div>
`;
const groupRow=g=>`<div class="grp"><a class="row" href="${g.href}"><b>${esc(g.title)}</b><span>${esc(g.tag)}</span></a>${g.items.length>1?`<nav class="langs" aria-label="${esc(g.title)}">${g.items.slice(1).map(i=>`<a href="${i.href}" hreflang="${i.lang}" lang="${i.lang}">${esc(i.label)}</a>`).join('')}</nav>`:''}</div>`;
const catRow=c=>`<a class="row" href="/c/${c.id}"><b>${esc(c.name)}</b><span>${faN(c.groups.length)} ابزار</span></a>`;
// ---------- 4. write output
fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(path.join(OUT,'c'),{recursive:true});
for(const t of tools)fs.copyFileSync(path.join(ROOT,t.file),path.join(OUT,t.file));
if(fs.existsSync(path.join(ROOT,'404.html')))fs.copyFileSync(path.join(ROOT,'404.html'),path.join(OUT,'404.html'));
const SKIP=new Set(['build.mjs','package.json','package-lock.json','wrangler.jsonc','wrangler.toml','README.md','TEMPLATE.txt','.gitignore']);
for(const f of fs.readdirSync(ROOT)){const p=path.join(ROOT,f);if(fs.statSync(p).isFile()&&!f.endsWith('.html')&&!SKIP.has(f)&&!f.startsWith('.'))fs.copyFileSync(p,path.join(OUT,f))}
// search index
const sidx={c:Object.fromEntries(catList.map(c=>[c.id,c.name])),i:tools.map(t=>[t.title,t.href,t.cat,t.lang,t.label,groups.get(t.group).title])};
fs.writeFileSync(path.join(OUT,'search.json'),JSON.stringify(sidx));
// home
const T='visbimash | ابزارهای آنلاین رایگان',D=`ابزارهای آنلاین رایگان، سریع و دقیق. ${faN(groups.size)} ابزار در ${faN(cats.size)} دسته، بدون ثبت‌نام و بدون تبلیغ مزاحم.`;
const homeJs=`(function(){
var q=document.getElementById('q'),sr=document.getElementById('sr'),main=document.getElementById('browse'),data=null,busy=false,cn={};
function norm(s){return String(s).toLowerCase().replace(/[۰-۹]/g,function(c){return c.charCodeAt(0)-1776}).replace(/[٠-٩]/g,function(c){return c.charCodeAt(0)-1632}).replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\\u200c\\u0640]/g,' ').normalize('NFD').replace(/[\\u0300-\\u036f\\u064b-\\u065f]/g,'').replace(/ı/g,'i').replace(/ß/g,'ss')}
function e(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function load(cb){if(data)return cb();if(busy)return;busy=true;fetch('/search.json').then(function(r){return r.json()}).then(function(d){cn=d.c;data=d.i.map(function(x){return{t:x[0],h:x[1],c:x[2],l:x[3],lb:x[4],n:norm(x[0]+' '+x[5]+' '+x[4])}});cb()}).catch(function(){busy=false})}
function run(){var v=norm(q.value).trim();if(!v){sr.innerHTML='';main.hidden=false;return}main.hidden=true;
load(function(){var tk=v.split(/\\s+/),r=[];for(var i=0;i<data.length&&r.length<400;i++){var x=data[i],ok=true;for(var k=0;k<tk.length;k++)if(x.n.indexOf(tk[k])<0){ok=false;break}if(ok){var sc=x.n.indexOf(tk[0])===0?0:x.n.indexOf(' '+tk[0])>=0?1:2;r.push([sc,x])}}
r.sort(function(a,b){return a[0]-b[0]||a[1].t.length-b[1].t.length});r=r.slice(0,12);
sr.innerHTML=r.length?'<div class="list">'+r.map(function(p){var x=p[1];return '<a class="row" href="'+e(x.h)+'"><b>'+e(x.t)+'</b><span>'+e(cn[x.c]||'')+(x.l?' · '+e(x.lb):'')+'</span></a>'}).join('')+'</div>':'<p class="empty">نتیجه‌ای پیدا نشد.</p>'})}
q.addEventListener('focus',function(){load(function(){})});
q.addEventListener('input',run);
q.addEventListener('keydown',function(ev){if(ev.key==='Enter'){var a=sr.querySelector('a');if(a)location.href=a.getAttribute('href')}if(ev.key==='Escape'){q.value='';run()}});
})();`;
const homeBody=`<header><a class="brand" href="/">visbimash</a></header>
<main>
<section class="hero">
<h1>ابزارهای ساده.<br>جواب دقیق.</h1>
<p>هر ابزار یک کار را انجام می‌دهد و آن را خوب انجام می‌دهد. بدون ثبت‌نام و بدون تبلیغ مزاحم.</p>
<div class="search"><label for="q" hidden>جستجوی ابزار</label><input id="q" type="search" placeholder="جستجوی ابزار" autocomplete="off" enterkeyhint="search" aria-controls="sr"><div id="sr" aria-live="polite"></div></div>
</section>
<div id="browse">
<section class="sec" aria-labelledby="hc"><h2 id="hc">دسته‌ها</h2><div class="list">${catList.slice(0,HOME_CATS).map(catRow).join('\n')}</div>${catList.length>HOME_CATS?`<div class="pager"><a href="/categories">همه ${faN(catList.length)} دسته</a></div>`:''}</section>
<section class="sec" aria-labelledby="hn"><h2 id="hn">تازه‌ترین ابزارها</h2><div class="list">${newest.map(groupRow).join('\n')}</div></section>
</div>
</main>`;
const homeLD=[{"@context":"https://schema.org","@type":"WebSite",name:'visbimash',url:SITE+'/',inLanguage:'fa',potentialAction:{"@type":'SearchAction',target:{"@type":'EntryPoint',urlTemplate:SITE+'/?q={search_term_string}'},'query-input':'required name=search_term_string'}},{"@context":"https://schema.org","@type":"ItemList",itemListElement:newest.map((g,i)=>({"@type":'ListItem',position:i+1,name:g.title,url:SITE+g.href}))}].map(ld).join('\n');
const homeJsFull=homeJs+`\n(function(){var p=new URLSearchParams(location.search).get('q');if(p){var q=document.getElementById('q');q.value=p;q.dispatchEvent(new Event('input'))}})();`;
fs.writeFileSync(path.join(OUT,'index.html'),shell({title:T,desc:D,url:SITE+'/',extra:homeLD,body:homeBody})+`<script>${homeJsFull}</script>\n</body></html>`);
// categories index (if many)
const urls=[{u:'/',m:NOW}];
if(catList.length>HOME_CATS){fs.writeFileSync(path.join(OUT,'categories.html'),shell({title:'همه دسته‌ها | visbimash',desc:'فهرست همه دسته‌های ابزار visbimash.',url:SITE+'/categories',body:`<header><a class="brand" href="/">visbimash</a></header><main><section class="hero" style="padding-bottom:30px"><h1>همه دسته‌ها</h1></section><div class="list">${catList.map(catRow).join('\n')}</div></main>`})+`</body></html>`);urls.push({u:'/categories',m:NOW})}
// category pages (paginated)
for(const c of catList){
  const pages=Math.max(1,Math.ceil(c.groups.length/PAGE_SIZE));
  for(let p=1;p<=pages;p++){
    const slug=p===1?c.id:`${c.id}-${p}`,url=`${SITE}/c/${slug}`,part=c.groups.slice((p-1)*PAGE_SIZE,p*PAGE_SIZE);
    const nav=pages>1?`<nav class="pager" aria-label="صفحه‌ها">${Array.from({length:pages},(_,i)=>i+1).map(i=>i===p?`<b>${faN(i)}</b>`:`<a href="/c/${i===1?c.id:c.id+'-'+i}">${faN(i)}</a>`).join('')}</nav>`:'';
    const t=`${c.name}${p>1?` (صفحه ${faN(p)})`:''} | ابزارهای ${c.name} | visbimash`;
    const body=`<header><a class="brand" href="/">visbimash</a></header><main><nav class="crumb" aria-label="مسیر"><a href="/">خانه</a> ‹ ${esc(c.name)}</nav><section class="hero" style="padding:30px 0 34px"><h1>${esc(c.name)}</h1><p>${faN(c.groups.length)} ابزار</p></section><div class="list">${part.map(groupRow).join('\n')}</div>${nav}</main>`;
    const L=[{"@context":"https://schema.org","@type":"CollectionPage",name:c.name,url,inLanguage:'fa'},{"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:[{"@type":'ListItem',position:1,name:'خانه',item:SITE+'/'},{"@type":'ListItem',position:2,name:c.name,item:url}]}].map(ld).join('\n');
    fs.writeFileSync(path.join(OUT,'c',slug+'.html'),shell({title:t,desc:`ابزارهای آنلاین رایگان ${c.name}: ${part.slice(0,4).map(g=>g.title).join('، ')} و بیشتر.`,url,extra:L,body})+`</body></html>`);
    urls.push({u:`/c/${slug}`,m:NOW});
  }
}
// sitemap(s)
const alt=new Map();for(const g of groups.values())for(const i of g.items)alt.set(i.href,g);
for(const t of tools)urls.push({u:t.href,m:t.added,g:groups.get(t.group)});
const entry=x=>{let a='';if(x.g&&x.g.items.length>1){const xd=x.g.items.find(i=>i.lang==='en')||x.g.items[0];a=x.g.items.map(i=>`<xhtml:link rel="alternate" hreflang="${i.lang}" href="${SITE}${i.href}"/>`).join('')+`<xhtml:link rel="alternate" hreflang="x-default" href="${SITE}${xd.href}"/>`}return `<url><loc>${SITE}${x.u}</loc><lastmod>${x.m}</lastmod>${a}</url>`};
const head='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n',LIM=20000;
if(urls.length<=LIM)fs.writeFileSync(path.join(OUT,'sitemap.xml'),head+urls.map(entry).join('\n')+'\n</urlset>\n');
else{const n=Math.ceil(urls.length/LIM);for(let i=0;i<n;i++)fs.writeFileSync(path.join(OUT,`sitemap-${i+1}.xml`),head+urls.slice(i*LIM,(i+1)*LIM).map(entry).join('\n')+'\n</urlset>\n');
  fs.writeFileSync(path.join(OUT,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Array.from({length:n},(_,i)=>`<sitemap><loc>${SITE}/sitemap-${i+1}.xml</loc><lastmod>${NOW}</lastmod></sitemap>`).join('\n')}\n</sitemapindex>\n`)}
fs.writeFileSync(path.join(OUT,'robots.txt'),`User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`built: ${tools.length} pages | ${groups.size} tools | ${cats.size} categories | ${urls.length} urls`+(warn.length?'\nwarnings:\n'+warn.join('\n'):''));
if(tools.length>19000)console.log('NOTE: Cloudflare free plan allows about 20,000 files per site.');
