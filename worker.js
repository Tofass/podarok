// Короткие ссылки: подарок лежит в базе D1 строкой, которую собирает и читает public/card.js. Всё остальное — статические файлы.
const LETTERS='abcdefghjkmnpqrstuvwxyz23456789'; // без похожих друг на друга 0/o, 1/l/i
const TALK={tr:['Senin için','Kutuyu aç.'],en:['For you','Open the box.']};
const newId=()=>{let s='';while(s.length<6)for(const v of crypto.getRandomValues(new Uint8Array(12)))if(v<248&&s.length<6)s+=LETTERS[v%31];return s}; // 248 = 31·8, чтобы буквы выпадали поровну
const json=(body,status=200)=>Response.json(body,{status,headers:{'cache-control':'no-store'}});

async function keep(req,env){
  if(req.method!=='POST')return json({error:'method'},405);
  if(req.headers.get('origin')!==new URL(req.url).origin)return json({error:'origin'},403);
  if(!(await env.LIMIT.limit({key:req.headers.get('cf-connecting-ip')||'?'})).success)return json({error:'slow down'},429);
  if(+req.headers.get('content-length')>16000)return json({error:'size'},413);
  const code=await req.text();if(!/^[a-f][\w-]{1,15999}$/.test(code))return json({error:'format'},400);
  for(let i=0;i<4;i++){
    const id=newId(),r=await env.DB.prepare('INSERT INTO gifts (id,code,made) VALUES (?,?,?) ON CONFLICT DO NOTHING').bind(id,code,Math.floor(Date.now()/1000)).run();
    if(r.meta.changes)return json({id});
  }
  return json({error:'busy'},503);
}

async function show(id,req,env){
  const {origin}=new URL(req.url),row=await env.DB.prepare('SELECT code FROM gifts WHERE id=?').bind(id).first();
  if(!row)return missing();
  const page=await env.ASSETS.fetch(new Request(origin+'/g/')),lang={a:'ru',b:'ru',c:'tr',d:'tr'}[row.code[0]]||'en',talk=TALK[lang];
  const put=text=>({element(e){e.setAttribute('content',text)}});
  let r=new HTMLRewriter().on('head',{element(e){e.append(`<script>window.GIFT=${JSON.stringify(row.code)}</script>`,{html:true})}});
  if(talk)r=r.on('html',{element(e){e.setAttribute('lang',lang)}}).on('title',{element(e){e.setInnerContent(talk[0])}})
    .on('meta[property="og:title"]',put(talk[0])).on('meta[property="og:description"]',put(talk[1])).on('meta[name="description"]',put(talk[1])).on('meta[property="og:image"]',put(`${origin}/g/preview-${lang}.png`));
  return r.transform(new Response(page.body,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'private, no-cache','referrer-policy':'no-referrer','x-content-type-options':'nosniff'}}));
}

const missing=()=>new Response(`<!DOCTYPE html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>404</title>
<link rel="stylesheet" href="/fonts.css?v=5"><link rel="stylesheet" href="/theme.css?v=5"><style>html{background:var(--night);color:var(--cream);font:24px/1.3 var(--body)}body{min-height:90vh;margin:0;padding:24px;display:grid;place-content:center;justify-items:center;gap:20px;text-align:center}p{margin:0}</style>
<p>Такого подарка нет. Проверь ссылку.</p><p lang="tr">Böyle bir hediye yok. Bağlantıyı kontrol et.</p><p lang="en">No such gift. Check the link.</p><a class="btn" href="/">Podarok</a>`,{status:404,headers:{'content-type':'text/html; charset=utf-8'}});

export default{
  async fetch(req,env){
    const {pathname}=new URL(req.url),m=/^\/g\/([a-z0-9]{6})$/.exec(pathname);
    try{
      if(pathname==='/api/gift')return await keep(req,env);
      if(m&&(req.method==='GET'||req.method==='HEAD'))return await show(m[1],req,env);
    }catch(e){console.error(e);return json({error:'server'},500)}
    return missing();
  },
};
