// Меню: node tests/menu.js ru|tr|en ширина высота [адрес]. Без адреса проверяет файлы из public/ без базы.
const {serve,browser,demo,QUESTIONS,RIGHT,check,finish}=require('./lib'),[,,l='ru',w=390,h=780,site]=process.argv,tag=`${l} ${w}`;
(async()=>{
  const base=site||await serve(),b=await browser(base),x=await b.newContext({viewport:{width:+w,height:+h}}),p=await x.newPage();
  p.on('pageerror',e=>check(tag+' ошибка в коде',false,e.message));
  await p.goto(base+'/#'+l);await p.waitForTimeout(700);
  await p.click('#copy');check(tag+' без надписи ссылки нет',await p.isHidden('#link')&&await p.evaluate('document.activeElement.id')==='label');
  await p.fill('#label',demo(l).label);for(let i=0;i<10;i++)await p.locator('.right').nth(i).fill(RIGHT[l][i]);
  check(tag+' по букету на вопрос',await p.locator('.slot').count()===10);
  await p.locator('.right').nth(0).fill(QUESTIONS[l][0][1].toUpperCase());await p.locator('.right').nth(0).blur();check(tag+' совпавший ответ заменён запасным',await p.locator('.wrong').nth(0).inputValue()===QUESTIONS[l][0][3]);await p.locator('.right').nth(0).fill(RIGHT[l][0]);
  await p.locator('.slot').nth(0).click();await p.locator('#forms .pick').nth(2).click();await p.locator('#flowers .pick').nth(15).click();
  await p.waitForFunction(()=>looks['2-15'],null,{timeout:45000});await p.click('#done');check(tag+' букет поменялся',(await p.locator('.slot img').nth(0).getAttribute('src')).startsWith('data:'));
  await p.fill('#letter','я'.repeat(700));check(tag+' письмо не длиннее 600',(await p.textContent('#room')).match(/\d+/g)+''==='600,600');await p.fill('#letter','');
  const tab=x.waitForEvent('page',{timeout:8000}).catch(()=>null);await p.click('#look');const n=await tab;check(tag+' «Проверить самому» открывает подарок',!!n);
  if(n){await n.waitForFunction('typeof Card!=="undefined"');check(tag+' в нём все вопросы',await n.evaluate('Card.gift.quiz.length')===10);await n.close()}
  check(tag+' ничего не вылезает вбок',await p.evaluate('document.documentElement.scrollWidth<=innerWidth'));
  const to=l==='tr'?'en':'tr';await p.click(`[name=lang][value=${to}]`);check(tag+' язык меняется, свои ответы остаются',await p.locator('.sel i').nth(1).textContent()===QUESTIONS[to][1][0]&&await p.locator('.right').nth(0).inputValue()===RIGHT[l][0]);
  await p.evaluate(()=>{const d=JSON.parse(localStorage.podarok);d.gift.to='him';delete d.gift.letter;localStorage.podarok=JSON.stringify(d)});await p.reload();await p.waitForTimeout(700);
  check(tag+' выбора «Парню» нет, старый черновик сброшен',await p.locator('[name=to]').count()===0&&await p.evaluate('gift.to')==='her'&&await p.locator('.right').nth(1).inputValue()===RIGHT[l][1]);
  await b.close();finish();
})().catch(e=>{console.log(tag,e.message);process.exit(1)});
