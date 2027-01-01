// Счётчики на настоящем worker.js с временной базой: node tests/count.js [папка для снимков]. Графику (ring.js) почти везде не грузим: она долгая, а весь путь до сердца проверяет gift.js. Нужен wrangler (WRANGLER=путь или npx).
const {browser,demo,QUESTIONS,RIGHT,check,finish}=require('./lib'),{spawn,execFileSync}=require('child_process'),fs=require('fs'),os=require('os'),path=require('path');
const dir=process.argv[2],root=path.join(__dirname,'..'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'podarok-')),W=process.env.WRANGLER?[process.env.WRANGLER]:['npx','wrangler'],port=8791,base='http://localhost:'+port,PASS='vydumannyi-parol';
const env={...process.env,CI:'1',CLOUDFLARE_CF_FETCH_ENABLED:'false',WRANGLER_SEND_METRICS:'false'},run=(...a)=>execFileSync(W[0],[...W.slice(1),...a],{cwd:root,env,encoding:'utf8'});
let db;const sql=q=>{ // читаем временную базу напрямую: запуск wrangler на каждый запрос занимал секунды
  if(!db){const d=path.join(tmp,'v3/d1/miniflare-D1DatabaseObject'),{DatabaseSync}=require('node:sqlite');db=new DatabaseSync(path.join(d,fs.readdirSync(d).find(f=>/^[0-9a-f]{64}\.sqlite$/.test(f))));db.exec('PRAGMA busy_timeout=3000')}
  return db.prepare(q).all()};
process.on('SIGTERM',()=>{stop();process.exit(1)});let dev;const stop=()=>{try{process.kill(-dev.pid)}catch{}fs.rmSync(tmp,{recursive:true,force:true})};
(async()=>{
  run('d1','execute','podarok-db','--local','--persist-to',tmp,'--file','schema.sql');
  dev=spawn(W[0],[...W.slice(1),'dev','--port',''+port,'--persist-to',tmp,'--var','STATS_PASSWORD:'+PASS],{cwd:root,env,detached:true,stdio:'ignore'});
  for(let i=0;;i++){try{if((await fetch(base+'/')).ok)break}catch{}if(i>60)throw Error('wrangler dev не запустился');await new Promise(r=>setTimeout(r,500))}
  const b=await browser(base),person=async({robot=false,full=false}={})=>{const x=await b.newContext({viewport:{width:390,height:780},reducedMotion:'reduce',deviceScaleFactor:dir?2:1});if(!robot)await x.addInitScript(()=>Object.defineProperty(Navigator.prototype,'webdriver',{get:()=>false}));if(!full)await x.route('**/g/ring.js*',r=>r.abort());return x};
  const want=async(name,w)=>{await new Promise(r=>setTimeout(r,700));const got=Object.fromEntries(sql('SELECT what,n FROM counts').map(r=>[r.what,r.n]));check(name,JSON.stringify(Object.entries(got).sort())===JSON.stringify(Object.entries(w).sort()),JSON.stringify(got))};
  const giver=await person(),p=await giver.newPage();p.on('pageerror',e=>check('ошибка в коде',false,e.message));
  await p.goto(base+'/#ru');await p.waitForTimeout(700);await p.reload();await p.waitForTimeout(700);await want('меню: перезагрузка не в счёт',{menu:1});
  await p.fill('#label',demo('ru').label);for(let i=0;i<10;i++)await p.locator('.right').nth(i).fill(RIGHT.ru[i]);
  await p.locator('.slot').nth(0).click();await p.waitForTimeout(1500);await p.click('#done');const tab=giver.waitForEvent('page');await p.click('#look');const n=await tab;await n.waitForFunction('typeof Count!=="undefined"&&typeof Quiz!=="undefined"');await n.waitForTimeout(500);await n.close();await want('#peek и «Проверить самому» не в счёт',{menu:1});
  const link=async()=>{await p.click('#copy');await p.waitForFunction(()=>/\/g\/[a-z0-9]{6}$/.test(document.getElementById('link').value));return p.inputValue('#link')};
  const u=await link();await p.fill('#label','Для Веры');await p.click('#copy');await p.waitForFunction(o=>document.getElementById('link').value!==o,u);await want('поправленный подарок посчитан один раз',{menu:1,made:1});
  const own=await giver.newPage();await own.goto(u);await own.waitForTimeout(800);await want('свой подарок в своём браузере не в счёт',{menu:1,made:1});await own.close();
  const robot=await person({robot:true}),r=await robot.newPage();await r.goto(u);await r.waitForTimeout(800);await want('робот не в счёт',{menu:1,made:1});await robot.close();
  const love=await person(),q=await love.newPage();q.on('pageerror',e=>check('ошибка в коде',false,e.message));const sent=[];q.on('request',x=>{if(x.url().endsWith('/api/count'))sent.push(x.postData())});
  await q.goto(u);await q.waitForTimeout(500);await q.reload();await want('открыли: один раз',{menu:1,made:1,open:1});
  await q.evaluate('Quiz.over()');await want('до конца',{menu:1,made:1,open:1,end:1});
  await q.waitForSelector('#more.in');await q.click('#more');await q.waitForSelector('#list li');await want('«Сделать свой» и меню',{menu:2,made:1,open:1,end:1,more:1});check('уходит только название',sent.join()==='open,end,more,menu',sent.join());
  const post=(url,body,h={})=>fetch(base+url,{method:'POST',body,headers:h}).then(r=>r.status);
  check('чужой сайт не накрутит',await post('/api/count','menu',{origin:'https://example.com'})===403);check('чужое название не пишется',await post('/api/count','abc',{origin:base})===400);
  check('без пароля чисел нет',await post('/api/stats','')===403&&await post('/api/stats','ne-tot-parol-1')===403);
  for(const day of [1,2,3,5,8])for(const [i,k] of ['menu','made','open','end','more'].entries())sql(`INSERT INTO counts VALUES (date('now','+3 hours','-${day} day'),'${k}',${[240,96,81,64,23][i]-day*7%19})`);
  const s=await (await person()).newPage();await s.goto(base+'/stats');if(dir)await s.screenshot({path:dir+'/stats-1.png'});
  await s.fill('#pass','ne-tot-parol-1');await s.click('#enter .btn');await s.waitForFunction(()=>document.getElementById('say').textContent.includes('не подошёл'));check('чужой пароль: таблицы нет',await s.isHidden('#numbers'));
  await s.fill('#pass',PASS);await s.click('#enter .btn');await s.waitForSelector('#sum td');check('сегодня на странице',(await s.locator('#sum tbody tr td:nth-child(2)').allTextContents()).join()==='2,1,1,1,1');
  await s.reload();await s.waitForSelector('#sum td');check('пароль запомнился',await s.isHidden('#enter'));check('ничего не вылезает вбок',await s.evaluate("[...document.querySelectorAll('.paper')].every(e=>e.getBoundingClientRect().right<=innerWidth-20)"));if(dir)await s.screenshot({path:dir+'/stats-2.png',fullPage:true});
  if(dir){await s.setViewportSize({width:1280,height:800});await s.screenshot({path:dir+'/stats-3.png'})}
  await s.setViewportSize({width:390,height:780});await s.click('#leave');await s.waitForSelector('#enter',{state:'visible'});check('после «Выйти» нужен пароль',await s.isHidden('#numbers'));
  sql('DROP TABLE counts');const late=await (await person({full:true})).newPage();const errs=[];late.on('pageerror',e=>errs.push(e.message));await late.goto(u);await late.waitForFunction('gift.drawn',null,{timeout:50000});check('счётчик сломан, подарок открывается',!errs.length,errs+'');
  await b.close();stop();finish();
})().catch(e=>{console.log('счётчики',e.message);stop();process.exit(1)});
