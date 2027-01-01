// Страница, где собирают подарок. Черновик хранится только в этом браузере.
const $=id=>document.getElementById(id),el=(t,p)=>Object.assign(document.createElement(t),p),KEY='podarok';
let T,pool; // надписи и готовые вопросы на выбранном языке
const fresh=k=>({ask:pool[k][0],right:'',wrong:pool[k].slice(1,3)}),same=(a,b)=>a.trim().toLocaleLowerCase(gift.lang)===b.trim().toLocaleLowerCase(gift.lang);
const speak=l=>{T=WORDS_OF[l];pool=QUESTIONS[l]};
const inHash=()=>LANGS.find(l=>'#'+l===location.hash),guess=()=>{const l=(navigator.language||'').slice(0,2);return ['tr','az'].includes(l)?'tr':['ru','uk','be','kk','ky','uz','tg','hy','ka'].includes(l)?'ru':'en'};
let gift={label:'',to:'her',lang:inHash()||guess(),set:Card.USUAL.map(b=>({...b})),quiz:[]},looks={},checked=false;speak(gift.lang);
const topUp=()=>{for(let k=0;k<pool.length&&gift.quiz.length<Card.MOST;k++)if(!gift.quiz.some(q=>q.ask===pool[k][0]))gift.quiz.push(fresh(k))};
try{
  const d=JSON.parse(localStorage.getItem(KEY));
  if(d&&LANGS.includes(d.gift.lang)&&Array.isArray(d.gift.quiz)&&Card.parseSet(d.gift.set.map(Card.token)).length===10){gift={...d.gift,to:'her'};looks=d.looks||{}} // «Парню» пока убрано, в старых черновиках оно могло остаться
}catch{}
speak(gift.lang);if(!gift.quiz.length&&!gift.label)topUp();if(!gift.label)gift.label=T.start;
const named=()=>{const s=Card.cleanLabel(gift.label).trim();return s===T.start.trim()?'':s}; // одно «Для» без продолжения надписью не считаем
const save=()=>{
  const used=new Set(gift.set.map(Card.token));for(const k in looks)if(!used.has(k))delete looks[k]; // картинки ненужных букетов не копим
  try{localStorage.setItem(KEY,JSON.stringify({gift,looks}))}catch{}
};

/* ---------- надпись на коробке ---------- */
const QUAD=[[61,325],[387,356],[399,569],[82,534]]; // углы открытки на картинке коробки
(()=>{ // матрица, которая кладёт прямоугольник 132×84 на четыре точки
  const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=QUAD,w=Card.W,h=Card.H,a=x1-x2,b=x3-x2,c=x0-x1+x2-x3,d=y1-y2,e=y3-y2,f=y0-y1+y2-y3,q=a*e-b*d,g=(c*e-b*f)/q,k=(a*f-c*d)/q;
  $('card').style.transform=`matrix3d(${[(x1-x0+g*x1)/w,(y1-y0+g*y1)/w,0,g/w,(x3-x0+k*x3)/h,(y3-y0+k*y3)/h,0,k/h,0,0,1,0,x0,y0,0,1]})`;
})();
const fitBox=()=>{$('stage').style.transform=`scale(${$('stage').parentNode.clientWidth/625})`};
fitBox();addEventListener('resize',fitBox);
let turn=0;
async function write(){
  const n=++turn,who=named()||T.nobody;await Card.font(who);if(n!==turn)return;
  const g=$('card').getContext('2d'),p=g.createImageData(Card.W,Card.H),ink=[92,10,37]; // = --ink
  Card.dots(who).forEach((v,i)=>{if(v)p.data.set([...ink,255],i*4)});g.putImageData(p,0,0);
}

/* ---------- вопросы ---------- */
const share=(i,n)=>gift.set.map((_,k)=>k).slice(Math.round(10*i/n),Math.round(10*(i+1)/n)); // какие букеты за какой вопрос
const formOf=i=>FORMS[i][LANGS.indexOf(gift.lang)],flowerOf=i=>FLOWERS[i][2+LANGS.indexOf(gift.lang)];
const title=b=>formOf(b.form)+(b.mine.length?': '+b.mine.map(f=>flowerOf(f).toLocaleLowerCase(gift.lang)).join(', '):'');
function slots(box,ids){
  box.replaceChildren(...ids.map(k=>{
    const b=gift.set[k],t=el('button',{type:'button',className:'slot',title:title(b),onclick:()=>editor(k)});t.setAttribute('aria-label',T.change+title(b));t.dataset.k=k;
    t.append(el('img',{src:looks[Card.token(b)]||`img/form${b.form}.webp`,alt:'',width:72,height:104}));return t;
  }));
}
const wrongOf=q=>{
  const w=q.wrong.filter(x=>x.trim());
  if(!q.ask.trim())return ['.ask',T.noask];
  if(!q.right.trim())return ['.right',T.noright];
  if(!w.length)return ['.wrong',T.nowrong];
  if(w.some(x=>same(x,q.right))||w.length>1&&same(w[0],w[1]))return ['.wrong',T.same];
};
function mark(li,q){
  const bad=checked&&wrongOf(q),p=li.querySelector('.bad');li.querySelectorAll('input').forEach(i=>i.removeAttribute('aria-invalid'));
  p.hidden=!bad;if(bad){p.textContent=bad[1];li.querySelector(bad[0]).setAttribute('aria-invalid','true')}
}
function swap(q,li){ // правильный совпал с готовым неправильным — ставим запасной
  const p=pool.find(p=>p[0]===q.ask);if(!p||!q.right.trim())return;
  q.wrong.forEach((w,j)=>{if(same(w,q.right)&&p.includes(w,1)){const spare=p.slice(1).find(s=>!same(s,q.right)&&!q.wrong.some(x=>same(x,s)));if(spare){q.wrong[j]=spare;li.querySelectorAll('.wrong')[j].value=spare}}});
}
const say=root=>{root.querySelectorAll('[data-t]').forEach(e=>{e.textContent=T[e.dataset.t]});root.querySelectorAll('[data-a]').forEach(e=>e.setAttribute('aria-label',T[e.dataset.a]))};
function draw(){
  const n=gift.quiz.length,used=gift.quiz.map(q=>q.ask);
  $('list').replaceChildren(...gift.quiz.map((q,i)=>{
    const li=$('q').content.firstElementChild.cloneNode(true),s=x=>li.querySelector(x),sel=s('select'),known=pool.findIndex(p=>p[0]===q.ask);say(li);
    s('h3').textContent=T.n(i+1);s('.drop').setAttribute('aria-label',T.dropn(i+1));
    pool.forEach((p,k)=>{if(k===known||!used.includes(p[0]))sel.append(new Option(p[0],k))});sel.append(new Option(T.own,'own'));
    sel.value=known<0?'own':known;s('.sel i').textContent=known<0?T.own:q.ask;s('.own').hidden=known>=0;
    sel.onchange=()=>{gift.quiz[i]=sel.value==='own'?{ask:'',right:'',wrong:['','']}:fresh(+sel.value);edited();draw();$('list').children[i].querySelector(sel.value==='own'?'.ask':'.right').focus()};
    const bind=(inp,max,get,set)=>{inp.maxLength=max;inp.value=get();inp.oninput=()=>{set(Card.clean(inp.value,max));mark(li,q);edited()}};
    bind(s('.ask'),Card.ASK,()=>known<0?q.ask:'',v=>q.ask=v);bind(s('.right'),Card.ANSWER,()=>q.right,v=>q.right=v);
    s('.right').onchange=()=>{swap(q,li);mark(li,q);save()};
    li.querySelectorAll('.wrong').forEach((w,k)=>bind(w,Card.ANSWER,()=>q.wrong[k]||'',v=>q.wrong[k]=v));
    s('.drop').onclick=()=>{gift.quiz.splice(i,1);edited();draw();($('list').children[Math.min(i,n-2)]?.querySelector('.drop')||$('add')).focus()};
    slots(s('.slots'),share(i,n));mark(li,q);return li;
  }));
  $('plain').hidden=n>0;if(!n)slots($('plain').querySelector('.slots'),share(0,1));
  $('add').hidden=n>=Card.MOST;
}
$('add').onclick=()=>{
  const k=pool.findIndex(p=>!gift.quiz.some(q=>q.ask===p[0]));gift.quiz.push(fresh(k));edited();draw();$('list').lastElementChild.querySelector('select').focus();
};

/* ---------- надпись, кому, язык ---------- */
$('label').maxLength=Card.LABEL;$('label').value=gift.label;
$('label').oninput=()=>{gift.label=Card.cleanLabel($('label').value);$('label-bad').hidden=true;$('label').removeAttribute('aria-invalid');write();edited()};
document.querySelectorAll('[name=lang]').forEach(r=>r.onchange=()=>translate(r.value));
function translate(l){ // готовые вопросы и ответы переводим, своё оставляем как есть
  const from=pool,blank=!named();speak(l);if(blank)$('label').value=gift.label=T.start; // «Для» меняем на начало на новом языке
  gift.quiz.forEach(q=>{const k=from.findIndex(p=>p[0]===q.ask);if(k<0)return;q.ask=pool[k][0];q.wrong=q.wrong.map(w=>{const j=from[k].indexOf(w,1);return j>0?pool[k][j]:w})});
  gift.lang=l;dress();edited();
}
function dress(){ // вся страница на языке подарка
  const l=gift.lang;document.documentElement.lang=l;document.title=T.title;history.replaceState(null,'','#'+l);
  document.querySelectorAll('[name=lang]').forEach(r=>r.checked=r.value===l);
  say(document);$('label').placeholder=T.sample;$('stage').firstElementChild.alt=T.box;$('peek').title=T.peek;
  [...$('forms').children].forEach((b,i)=>{b.title=formOf(i);b.setAttribute('aria-label',b.title)});[...$('flowers').children].forEach((b,i)=>{b.title=flowerOf(i);b.setAttribute('aria-label',b.title)});
  draw();write();tiles();room();
}
addEventListener('hashchange',()=>{const l=inHash();if(l&&l!==gift.lang)translate(l)});

/* ---------- письмо ---------- */
const room=()=>{$('room').textContent=T.room([...Card.cleanLetter(gift.letter)].length,Card.LETTER)};
$('letter').maxLength=Card.LETTER;$('letter').value=gift.letter=gift.letter||'';
$('letter').oninput=()=>{gift.letter=$('letter').value;room();edited()};

/* ---------- ссылка ---------- */
function edited(){save();$('state').textContent='';$('link').hidden=true}
function code(){ // null, если чего-то не хватает: показываем, чего именно
  checked=true;const lis=[...$('list').children];gift.quiz.forEach((q,i)=>mark(lis[i],q));
  const noName=!named(),left=gift.quiz.filter(wrongOf).length;
  $('label-bad').hidden=!noName;if(noName)$('label').setAttribute('aria-invalid','true');
  if(noName||left){
    $('state').textContent=noName?T.first:T.left(left);
    (noName?$('label'):lis[gift.quiz.findIndex(wrongOf)].querySelector('[aria-invalid]')).focus();return null;
  }
  const trim=s=>s.trim(),clean={...gift,quiz:gift.quiz.map(q=>({ask:trim(q.ask),right:trim(q.right),wrong:q.wrong.map(trim)}))};
  return Card.encode(clean);
}
const full=c=>new URL(location.protocol==='file:'?'g/index.html':'g/',location.href.split(/[?#]/)[0]).href+'#'+c;
let sent={};
async function short(c){ // кладём подарок в базу и получаем короткую ссылку; не вышло — отдаём длинную, она работает без базы
  if(sent.code===c)return sent.url;
  try{
    const r=await fetch('api/gift',{method:'POST',headers:{'content-type':'text/plain'},body:c,signal:AbortSignal.timeout(8000)});if(!r.ok)throw 0;
    const url=new URL('g/'+(await r.json()).id,location.href.split(/[?#]/)[0]).href;sent={code:c,url};Count.made(url);return url;
  }catch{return full(c)}
}
$('copy').onclick=async()=>{
  const c=code();if(!c)return;const f=$('link'),url=short(c);$('state').textContent=T.wait;
  // Safari разрешает копировать только сразу после нажатия, поэтому отдаём ему обещание, а не готовый текст
  let ok=false;try{await navigator.clipboard.write([new ClipboardItem({'text/plain':url.then(u=>new Blob([u],{type:'text/plain'}))})]);ok=true}catch{}
  f.value=await url;f.hidden=false;
  if(!ok)try{await navigator.clipboard.writeText(f.value);ok=true}catch{f.select();try{ok=document.execCommand('copy')}catch{}}
  $('state').textContent=ok?T.copied:T.byhand;
};
$('look').onclick=()=>{const c=code();if(!c)return;const url=full(c);if(!window.open(url,'_blank'))location.href=url};
$('link').onfocus=()=>$('link').select();

/* ---------- сборка букета ---------- */
let at=0,awake=false;
const show=()=>{if(awake)$('peek').contentWindow.postMessage({set:Card.token(gift.set[at])},'*')};
addEventListener('message',e=>{
  if(e.source!==$('peek').contentWindow||!e.data)return;
  if(e.data.hello){awake=true;show()}
  else if(typeof e.data.look==='string'&&e.data.look.startsWith('data:image/')&&e.data.of){ // снимок готового букета
    looks[e.data.of]=e.data.look;save();document.querySelectorAll('.slot').forEach(s=>{if(Card.token(gift.set[s.dataset.k])===e.data.of)s.firstChild.src=e.data.look});
  }
});
function press(){
  const b=gift.set[at];[...$('forms').children].forEach((x,i)=>x.setAttribute('aria-pressed',i===b.form));[...$('flowers').children].forEach((x,i)=>x.setAttribute('aria-pressed',b.mine.includes(i)));
  $('usual').hidden=!b.mine.length;
}
function change(b){gift.set[at]=b;press();show();edited()}
const pick=(src,act)=>{const b=el('button',{type:'button',className:'pick',onclick:act});b.append(el('img',{src,alt:'',loading:'lazy'}));return b};
$('forms').append(...FORMS.map((_,i)=>pick(`img/form${i}.webp`,()=>change({...gift.set[at],form:i}))));
$('flowers').append(...FLOWERS.map((_,i)=>pick(`img/f${i}.webp`,()=>{
  const m=gift.set[at].mine;change({...gift.set[at],mine:m.includes(i)?m.filter(x=>x!==i):[...m,i].slice(-3)}); // четвёртый вытесняет первый
})));
$('usual').onclick=()=>change({...gift.set[at],mine:[]});
function editor(k){at=k;press();$('edit').showModal();if($('peek').src)show();else $('peek').src=(location.protocol==='file:'?'g/index.html':'g/')+'#peek'}
$('done').onclick=()=>$('edit').close();
$('edit').onclick=e=>{if(e.target===$('edit'))$('edit').close()};
$('edit').onclose=()=>{const k=at;draw();document.querySelector(`.slot[data-k="${k}"]`)?.focus()};

/* ---------- заголовки из плиток ---------- */
let pixel=false;
function tiles(){if(pixel)document.querySelectorAll('main h1,main h2').forEach(h=>{h.classList.add('tiles');mosaic(h,T[h.dataset.t],{tile:h.tagName==='H1'?5:3,left:true,room:h.parentNode.clientWidth})})}
Count.menu();dress();if(named()||gift.letter||gift.quiz.some(q=>q.right))save();
document.fonts.load('64px "Press Start 2P"','Яağ').then(f=>{if(f.length){pixel=true;tiles();let w=innerWidth;addEventListener('resize',()=>{if(w!==innerWidth){w=innerWidth;tiles()}})}}).catch(()=>{});
