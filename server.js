// The hub: one website that holds several projects. No packages needed. Start with: npm start
// Add a project in projects.json: "folder" for a set of web files in this repo, or "url" for a site that runs somewhere else.
const http=require('http'),fs=require('fs'),path=require('path'),zlib=require('zlib'),crypto=require('crypto');
const PROJECTS=require('./projects.json');
const TYPE={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon','.txt':'text/plain; charset=utf-8'};
const pack=(raw,type)=>({raw,gz:zlib.gzipSync(raw,{level:9}),type,tag:'"'+crypto.createHash('sha1').update(raw).digest('hex')+'"'});
// every file is read once at start, so only these exact files can ever be requested
const files=new Map(),moves=new Map();
for(const p of PROJECTS){ if(!/^[a-z0-9-]+$/.test(p.id)) throw Error('Bad project id '+p.id);
  if(p.url){ if(!p.url.startsWith('https://')) throw Error('Project links must use https'); moves.set('/'+p.id,p.url); moves.set('/'+p.id+'/',p.url); continue; }
  const root=path.join(__dirname,p.folder); for(const f of fs.readdirSync(root,{recursive:true})){ const full=path.join(root,f); if(fs.statSync(full).isFile()) files.set('/'+p.id+'/'+f.split(path.sep).join('/'),pack(fs.readFileSync(full),TYPE[path.extname(f).toLowerCase()]||'application/octet-stream')); }
  files.set('/'+p.id+'/',files.get('/'+p.id+'/index.html')); moves.set('/'+p.id,'/'+p.id+'/'); }

// short addresses, such as /earth
for(const p of PROJECTS) if(p.short){ if(!/^[a-z0-9-]+$/.test(p.short)||moves.has('/'+p.short)) throw Error('Bad short address '+p.short); for(const end of ['','/']) moves.set('/'+p.short+end,p.url||'/'+p.id+'/'); }

/* ---- is each outside site answering? Checked at most once a minute, and only when somebody opens the hub ---- */
const state=new Map(); let checked=0;
async function check(){ if(Date.now()-checked<60000) return; checked=Date.now();
  await Promise.all(PROJECTS.filter(p=>p.url).map(async p=>{ let up=false,why; try{ const r=await fetch(new URL(p.check||'/',p.url),{signal:AbortSignal.timeout(12000)}); up=r.ok; why='HTTP '+r.status; await r.body?.cancel(); }catch(e){ why=e.cause?.code||e.name; }
    if(state.get(p.id)!==up) console.log(`${p.id}: ${up?'online':'not answering'} (${why})`); state.set(p.id,up); })); }

const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const hub=()=>pack(Buffer.from(`<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Projects</title>
<style>:root{color-scheme:light dark;--bg:light-dark(#fbfaf6,#14181b);--ink:light-dark(#14222b,#eef1ee);--line:light-dark(#d9d6cb,#3a4247)}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:18px/1.55 system-ui,sans-serif}main{max-width:960px;margin:0 auto;padding:clamp(28px,7vw,72px) 20px}
h1{font-size:clamp(34px,7vw,52px);line-height:1.1;margin:0 0 32px}ul{list-style:none;margin:0;padding:0;display:grid;gap:20px;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))}
li{border-radius:12px;padding:26px;background:var(--c);color:#14222b;display:flex;flex-direction:column;align-items:flex-start}h2{margin:0 0 8px;font-size:27px;line-height:1.2}p{margin:0 0 22px}
a{margin-top:auto;background:#14222b;color:#fff;text-decoration:none;font-weight:600;padding:12px 18px;border-radius:8px}a:hover{background:#2b4250}a:focus-visible{outline:3px solid #0b5c8a;outline-offset:3px}.off{font-size:16px;margin:0 0 12px;font-weight:600}</style></head>
<body><main><h1>Projects</h1><ul>${PROJECTS.map(p=>`<li style="--c:${esc(p.colour)}"><h2>${esc(p.name)}</h2><p>${esc(p.about)}</p>${p.url&&state.get(p.id)===false?'<p class="off">Not answering right now.</p>':''}<a href="/${p.id}/">${esc(p.action)}</a></li>`).join('')}</ul></main></body></html>`),TYPE['.html']);

const server=http.createServer(async(q,r)=>{ try{ let [url,query]=q.url.split('?'); if(moves.has(url.toLowerCase())) url=url.toLowerCase(); // phones like to capitalise
  if(q.method!=='GET'&&q.method!=='HEAD'){ r.writeHead(405,{Allow:'GET, HEAD'}); return r.end(); }
  if(url==='/health'){ r.writeHead(200,{'Content-Type':'text/plain'}); return r.end('ok'); }
  if(moves.has(url)){ r.writeHead(302,{Location:moves.get(url)+(query&&moves.get(url)[0]==='/'?'?'+query:''),'Cache-Control':'no-store'}); return r.end(); }
  if(url==='/') await Promise.race([check(),new Promise(ok=>setTimeout(ok,1500))]); // a slow site must not hold up the hub
  const f=url==='/'?hub():files.get(url); if(!f){ r.writeHead(404,{'Content-Type':'text/html; charset=utf-8'}); return r.end('<p>Page not found. <a href="/">All projects</a></p>'); }
  const h={'Content-Type':f.type,'Cache-Control':'no-cache',ETag:f.tag,Vary:'Accept-Encoding','X-Content-Type-Options':'nosniff'}; // no-cache: browsers check for a new version each visit
  if((q.headers['if-none-match']||'').replace('W/','')===f.tag){ r.writeHead(304,h); return r.end(); }
  const gz=/\bgzip\b/.test(q.headers['accept-encoding']||''),body=gz?f.gz:f.raw; if(gz)h['Content-Encoding']='gzip'; h['Content-Length']=body.length; r.writeHead(200,h); r.end(q.method==='HEAD'?undefined:body);
 }catch(e){ console.error(e); if(!r.headersSent) r.writeHead(500); r.end(); } });
server.listen(process.env.PORT||8000,()=>{ console.log(`Hub on port ${server.address().port}: ${PROJECTS.map(p=>p.name).join(', ')}`); check(); });
process.on('SIGTERM',()=>{ server.close(()=>process.exit(0)); server.closeIdleConnections(); });
