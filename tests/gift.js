// Весь путь: собрать, скопировать ссылку, ответить на всё, вернуться в меню. node tests/gift.js ru|tr|en ширина высота [адрес] [папка для снимков]
// На живом сайте создаёт в базе настоящий подарок: его номер печатается, потом удали его.
const {serve,browser,demo,QUESTIONS,RIGHT,check,finish}=require('./lib'),[,,l='ru',w=390,h=780,site,dir]=process.argv,tag=`${l} ${w}`;
(async()=>{
  const base=site&&site!=='-'?site:await serve(),b=await browser(base),x=await b.newContext({viewport:{width:+w,height:+h},reducedMotion:'reduce',deviceScaleFactor:dir?2:1});await x.grantPermissions(['clipboard-read','clipboard-write']);const p=await x.newPage();
  const snap=n=>dir&&p.screenshot({path:`${dir}/${l}-${w}-${n}.png`});p.on('pageerror',e=>check(tag+' ошибка в коде',false,e.message));
  await p.goto(base+'/#'+l);await p.waitForTimeout(700);await p.fill('#label',demo(l).label);for(let i=0;i<10;i++)await p.locator('.right').nth(i).fill(RIGHT[l][i]);
  const letter={ru:'Привет!\n\nСпасибо, что ты есть. С тобой даже обычный вечер становится праздником, и я хочу, чтобы таких вечеров было много.\n\nОбнимаю ♥',en:'Hi!\n\nThank you for being you.'}[l]||'';await p.fill('#letter',letter); // по-турецки проверяем подарок без письма
  await p.click('#copy');await p.waitForSelector('#link',{state:'visible'});await p.waitForTimeout(300);const u=await p.inputValue('#link');console.log('    ',u);
  check(tag+' ссылка в буфере',await p.evaluate('navigator.clipboard.readText()')===u);if(site&&site!=='-')check(tag+' ссылка короткая',/\/g\/[a-z0-9]{6}$/.test(u));
  await p.goto(u);await p.waitForFunction('gift.drawn',null,{timeout:50000});await p.waitForTimeout(800);check(tag+' надпись',await p.title()===demo(l).label);await snap(1);
  await p.mouse.click(w/2,h/2);await p.waitForSelector('#ask.in',{timeout:40000});await p.click(`#picks button:text-is("${QUESTIONS[l][0][1]}")`);await snap(2);const got=[];
  for(let i=0;i<10;i++){await p.waitForFunction(q=>{const a=document.getElementById('ask');return document.getElementById('what').textContent===q&&!a.dataset.done&&a.classList.contains('in')},QUESTIONS[l][i][0]);await p.click(`#picks button:text-is("${RIGHT[l][i]}")`);got.push(await p.evaluate('items.filter(o=>o.due).length'))}
  check(tag+' за каждый ответ один букет',got+''==='1,2,3,4,5,6,7,8,9,10',got+'');
  if(letter){
    await p.waitForSelector('#mail.in',{timeout:60000});await p.waitForTimeout(800);await snap('mail');check(tag+' сначала конверт, потом «Сделать свой»',await p.isHidden('#more'));
    await p.click('#mail');await p.waitForSelector('#letter[open]');await p.waitForTimeout(600);await snap('letter');check(tag+' письмо дошло',await p.textContent('#letter-text')===letter);await p.click('#letter-close');
  }
  await p.waitForSelector('#more.in',{timeout:60000});if(!letter)check(tag+' без письма нет конверта',await p.isHidden('#mail'));await p.waitForTimeout(800);await snap(3);check(tag+' графика без ошибок',await p.evaluate('gl.getError()')===0);
  if(w<600){ // на широком экране без видеокарты это слишком долго, а код тот же
    await p.evaluate(()=>{navigator.canShare=()=>true;navigator.share=async d=>{window.shared=d}});const spot='[cv.width,cv.height,W,H,zoom.k,target]+""',was=await p.evaluate(spot);
    await p.click('#to-story');await p.waitForSelector('#story[open]',{timeout:40000});await p.waitForTimeout(500);await snap('story');await p.click('#story-go');
    check(tag+' картинка для сторис уходит в «Поделиться»',await p.evaluate(async()=>{const f=shared.files[0],b=await createImageBitmap(f);return Object.keys(shared)+f.type+b.width+b.height})==='filesimage/jpeg10801920');
    await p.click('#story-close');check(tag+' после картинки экран прежний',await p.evaluate(spot)===was&&await p.evaluate('gl.getError()')===0);
  }
  await p.click('#more');await p.waitForSelector('#list li');check(tag+' возврат в меню на том же языке',p.url().endsWith('/#'+l));
  await b.close();finish();
})().catch(e=>{console.log(tag,e.message);process.exit(1)});
