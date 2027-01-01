// Заливка файлов из public/ на Cloudflare без wrangler и без ключа в среде. Как пользоваться, написано в CLAUDE.md.
//   node tools/assets.js list            — список файлов «имя:размер:отпечаток», по нему создают сессию загрузки
//   node tools/assets.js send <jwt> all  — отправить файлы; вместо all можно перечислить только изменившиеся
const fs=require('fs'),path=require('path'),os=require('os'),{createHash}=require('crypto'),{execFileSync}=require('child_process');
const ROOT=path.join(__dirname,'../public'),sha=d=>createHash('sha256').update(d).digest('hex'),ACCOUNT=process.env.CF_ACCOUNT;
const TYPE={'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.txt':'text/plain'};
const files=fs.readdirSync(ROOT,{recursive:true}).map(f=>f.split(path.sep).join('/')).filter(f=>fs.statSync(path.join(ROOT,f)).isFile()).sort();
const entry=f=>{const d=fs.readFileSync(path.join(ROOT,f));return `${f}:${d.length}:${sha(d).slice(0,6)}`},hash=e=>sha(e).slice(0,32);
const [,,what,jwt,...names]=process.argv;
if(what==='list'){
  const by={};for(const f of files){const d=path.posix.dirname(f);(by[d==='.'?'':d+'/']??=[]).push(entry(f).slice(d==='.'?0:d.length+1))}
  console.log(JSON.stringify(Object.fromEntries(Object.entries(by).map(([d,a])=>[d,a.join(' ')]))));
}else if(what==='send'&&jwt&&ACCOUNT){
  const list=names[0]==='all'?files:names,B='podarok'+Date.now();
  for(let i=0;i<list.length;i+=28){
    const body=list.slice(i,i+28).map(f=>{const h=hash(entry(f));return `--${B}\r\nContent-Disposition: form-data; name="${h}"; filename="${h}"\r\nContent-Type: ${TYPE[path.extname(f)]}\r\n\r\n${fs.readFileSync(path.join(ROOT,f),'base64')}\r\n`}).join('')+`--${B}--\r\n`;
    const tmp=path.join(os.tmpdir(),B);fs.writeFileSync(tmp,body);
    try{const r=JSON.parse(execFileSync('curl',['-sS','-m','60','-X','POST',`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/workers/assets/upload?base64=true`,'-H','Authorization: Bearer '+jwt,'-H','Content-Type: multipart/form-data; boundary='+B,'--data-binary','@'+tmp],{encoding:'utf8'}));console.log(r.success?'ok':JSON.stringify(r.errors));if(r.result?.jwt)console.log('ГОТОВО',r.result.jwt)}finally{fs.unlinkSync(tmp)}
  }
}else{console.log('list | CF_ACCOUNT=… send <jwt> all|файлы');process.exit(1)}
