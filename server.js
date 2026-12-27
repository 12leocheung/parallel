// Serves the site/ folder on the web (Railway sets PORT). No packages needed. Start with: npm start
const http=require('http'),fs=require('fs'),path=require('path'),zlib=require('zlib'),crypto=require('crypto');
const TYPE={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8'},root=path.join(__dirname,'site');
// every file is read once at start, so only these exact files can ever be requested
const files=new Map(); for(const f of fs.readdirSync(root,{recursive:true})){ const p=path.join(root,f); if(!fs.statSync(p).isFile())continue; const raw=fs.readFileSync(p);
  files.set('/'+f.split(path.sep).join('/'),{raw,gz:zlib.gzipSync(raw,{level:9}),type:TYPE[path.extname(f)]||'application/octet-stream',tag:'"'+crypto.createHash('sha1').update(raw).digest('hex')+'"'}); }
files.set('/',files.get('/index.html'));
const server=http.createServer((q,r)=>{ const url=q.url.split('?')[0];
  if(q.method!=='GET'&&q.method!=='HEAD'){ r.writeHead(405,{Allow:'GET, HEAD'}); return r.end(); }
  if(url==='/health'){ r.writeHead(200,{'Content-Type':'text/plain'}); return r.end('ok'); }
  const f=files.get(url); if(!f){ r.writeHead(404,{'Content-Type':'text/plain'}); return r.end('Not found'); }
  const h={'Content-Type':f.type,'Cache-Control':'no-cache',ETag:f.tag,Vary:'Accept-Encoding','X-Content-Type-Options':'nosniff'}; // no-cache: browsers check for a new version each visit
  if((q.headers['if-none-match']||'').replace('W/','')===f.tag){ r.writeHead(304,h); return r.end(); }
  const gz=/\bgzip\b/.test(q.headers['accept-encoding']||''),body=gz?f.gz:f.raw; if(gz)h['Content-Encoding']='gzip'; h['Content-Length']=body.length; r.writeHead(200,h); r.end(q.method==='HEAD'?undefined:body); });
server.listen(process.env.PORT||8000,()=>console.log(`Parallel Earth on port ${server.address().port}, ${files.size-1} files`));
process.on('SIGTERM',()=>{ server.close(()=>process.exit(0)); server.closeIdleConnections(); });
