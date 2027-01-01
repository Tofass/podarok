// Страница, где собирают подарок. Черновик хранится только в этом браузере.
const $=id=>document.getElementById(id),el=(t,p)=>Object.assign(document.createElement(t),p),KEY='podarok-1';
const fresh=k=>({ask:QUESTIONS[k][0],right:'',wrong:QUESTIONS[k].slice(1)});
let gift={name:'',to:'her',set:Card.USUAL.map(b=>({...b})),quiz:[0,1,2,3,4].map(fresh)},looks={},checked=false;
try{
  const d=JSON.parse(localStorage.getItem(KEY));
  if(d&&d.gift&&d.gift.set.length===10&&Array.isArray(d.gift.quiz)&&Card.parseSet(d.gift.set.map(Card.token)).length===10){gift=d.gift;looks=d.looks||{}}
}catch{}
const save=()=>{
  const used=new Set(gift.set.map(Card.token));for(const k in looks)if(!used.has(k))delete looks[k]; // картинки ненужных букетов не копим
  try{localStorage.setItem(KEY,JSON.stringify({gift,looks}))}catch{}
};

/* ---------- имя на коробке ---------- */
const QUAD=[[61,325],[387,356],[399,569],[82,534]]; // углы открытки на картинке коробки
(()=>{ // матрица, которая кладёт прямоугольник 132×84 на четыре точки
  const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=QUAD,w=Card.W,h=Card.H,a=x1-x2,b=x3-x2,c=x0-x1+x2-x3,d=y1-y2,e=y3-y2,f=y0-y1+y2-y3,q=a*e-b*d,g=(c*e-b*f)/q,k=(a*f-c*d)/q;
  $('card').style.transform=`matrix3d(${[(x1-x0+g*x1)/w,(y1-y0+g*y1)/w,0,g/w,(x3-x0+k*x3)/h,(y3-y0+k*y3)/h,0,k/h,0,0,1,0,x0,y0,0,1]})`;
})();
const fitBox=()=>{$('stage').style.transform=`scale(${$('stage').parentNode.clientWidth/625})`};
fitBox();addEventListener('resize',fitBox);
let turn=0;
async function write(){
  const n=++turn,who=Card.cleanName(gift.name).trim()||Card.NOBODY;await Card.font(who);if(n!==turn)return;
  const g=$('card').getContext('2d'),p=g.createImageData(Card.W,Card.H),ink=[92,10,37]; // = --ink
  Card.dots(who).forEach((v,i)=>{if(v)p.data.set([...ink,255],i*4)});g.putImageData(p,0,0);
}

/* ---------- вопросы ---------- */
const share=(i,n)=>gift.set.map((_,k)=>k).slice(Math.round(10*i/n),Math.round(10*(i+1)/n)); // какие букеты за какой вопрос
const title=b=>FORMS[b.form]+(b.mine.length?': '+b.mine.map(f=>FLOWERS[f][2].toLowerCase()).join(', '):'');
function slots(box,ids){
  box.replaceChildren(...ids.map(k=>{
    const b=gift.set[k],t=el('button',{type:'button',className:'slot',title:title(b),onclick:()=>open(k)});t.setAttribute('aria-label','Поменять букет. '+title(b));t.dataset.k=k;
    t.append(el('img',{src:looks[Card.token(b)]||`img/form${b.form}.webp`,alt:'',width:72,height:104}));return t;
  }));
}
const wrongOf=q=>{
  const t=s=>s.trim().toLowerCase(),w=q.wrong.filter(x=>x.trim());
  if(!q.ask.trim())return ['.ask','Впиши вопрос'];
  if(!q.right.trim())return ['.right','Впиши правильный ответ'];
  if(!w.length)return ['.wrong','Нужен хотя бы один неправильный ответ'];
  if(w.some(x=>t(x)===t(q.right))||w.length>1&&t(w[0])===t(w[1]))return ['.wrong','Ответы не должны повторяться'];
};
function mark(li,q){
  const bad=checked&&wrongOf(q),p=li.querySelector('.bad');li.querySelectorAll('input').forEach(i=>i.removeAttribute('aria-invalid'));
  p.hidden=!bad;if(bad){p.textContent=bad[1];li.querySelector(bad[0]).setAttribute('aria-invalid','true')}
}
function draw(){
  const n=gift.quiz.length,used=gift.quiz.map(q=>q.ask);
  $('list').replaceChildren(...gift.quiz.map((q,i)=>{
    const li=$('q').content.firstElementChild.cloneNode(true),s=x=>li.querySelector(x),sel=s('select'),known=QUESTIONS.findIndex(p=>p[0]===q.ask);
    s('h3').textContent='Вопрос '+(i+1);s('.drop').setAttribute('aria-label','Убрать вопрос '+(i+1));
    QUESTIONS.forEach((p,k)=>{if(k===known||!used.includes(p[0]))sel.append(new Option(p[0],k))});sel.append(new Option('Свой вопрос','own'));
    sel.value=known<0?'own':known;s('.sel i').textContent=known<0?'Свой вопрос':q.ask;s('.own').hidden=known>=0;
    sel.onchange=()=>{gift.quiz[i]=sel.value==='own'?{ask:'',right:'',wrong:['','']}:fresh(+sel.value);edited();draw();$('list').children[i].querySelector(sel.value==='own'?'.ask':'.right').focus()};
    const bind=(inp,max,get,set)=>{inp.maxLength=max;inp.value=get();inp.oninput=()=>{set(Card.clean(inp.value,max));mark(li,q);edited()}};
    bind(s('.ask'),Card.ASK,()=>known<0?q.ask:'',v=>q.ask=v);bind(s('.right'),Card.ANSWER,()=>q.right,v=>q.right=v);
    li.querySelectorAll('.wrong').forEach((w,k)=>bind(w,Card.ANSWER,()=>q.wrong[k]||'',v=>q.wrong[k]=v));
    s('.drop').onclick=()=>{gift.quiz.splice(i,1);edited();draw();($('list').children[Math.min(i,n-2)]?.querySelector('.drop')||$('add')).focus()};
    slots(s('.slots'),share(i,n));mark(li,q);return li;
  }));
  $('plain').hidden=n>0;if(!n)slots($('plain').querySelector('.slots'),share(0,1));
  $('add').hidden=n>=Card.MOST;
}
$('add').onclick=()=>{
  const k=QUESTIONS.findIndex(p=>!gift.quiz.some(q=>q.ask===p[0]));gift.quiz.push(fresh(k));edited();draw();$('list').lastElementChild.querySelector('select').focus();
};

/* ---------- имя, кому ---------- */
$('name').maxLength=Card.NAME;$('name').value=gift.name;
$('name').oninput=()=>{gift.name=Card.cleanName($('name').value);$('name-bad').hidden=true;$('name').removeAttribute('aria-invalid');write();edited()};
document.querySelectorAll('[name=to]').forEach(r=>{r.checked=r.value===gift.to;r.onchange=()=>{gift.to=r.value;edited()}});

/* ---------- ссылка ---------- */
function edited(){save();$('state').textContent='';$('link').hidden=true}
function link(){ // null, если чего-то не хватает: показываем, чего именно
  checked=true;const lis=[...$('list').children];gift.quiz.forEach((q,i)=>mark(lis[i],q));
  const noName=!gift.name.trim(),left=gift.quiz.filter(wrongOf).length;
  $('name-bad').hidden=!noName;if(noName){$('name-bad').textContent='Впиши имя';$('name').setAttribute('aria-invalid','true')}
  if(noName||left){
    $('state').textContent=noName?'Сначала впиши имя.':`Осталось заполнить вопросов: ${left}. Лишние можно убрать.`;
    (noName?$('name'):lis[gift.quiz.findIndex(wrongOf)].querySelector('[aria-invalid]')).focus();return null;
  }
  const trim=s=>s.trim(),clean={...gift,quiz:gift.quiz.map(q=>({ask:trim(q.ask),right:trim(q.right),wrong:q.wrong.map(trim).filter(Boolean)}))};
  return new URL(location.protocol==='file:'?'g/index.html':'g/',location.href.split(/[?#]/)[0]).href+'#'+Card.encode(clean);
}
$('copy').onclick=async()=>{
  const url=link();if(!url)return;const f=$('link');f.hidden=false;f.value=url;
  let ok=false;try{await navigator.clipboard.writeText(url);ok=true}catch{f.select();try{ok=document.execCommand('copy')}catch{}}
  $('state').textContent=ok?'Ссылка скопирована. Осталось отправить.':'Скопируй ссылку из поля ниже.';
};
$('look').onclick=()=>{const url=link();if(url)window.open(url,'_blank')};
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
const pick=(src,name,act)=>{const b=el('button',{type:'button',className:'pick',title:name,onclick:act});b.setAttribute('aria-label',name);b.append(el('img',{src,alt:'',loading:'lazy'}));return b};
$('forms').append(...FORMS.map((n,i)=>pick(`img/form${i}.webp`,n,()=>change({...gift.set[at],form:i}))));
$('flowers').append(...FLOWERS.map((f,i)=>pick(`img/f${i}.webp`,f[2],()=>{
  const m=gift.set[at].mine;change({...gift.set[at],mine:m.includes(i)?m.filter(x=>x!==i):[...m,i].slice(-3)}); // четвёртый вытесняет первый
})));
$('usual').onclick=()=>change({...gift.set[at],mine:[]});
function open(k){at=k;press();$('edit').showModal();if($('peek').src)show();else $('peek').src=(location.protocol==='file:'?'g/index.html':'g/')+'#peek'}
$('done').onclick=()=>$('edit').close();
$('edit').onclick=e=>{if(e.target===$('edit'))$('edit').close()};
$('edit').onclose=()=>{const k=at;draw();document.querySelector(`.slot[data-k="${k}"]`)?.focus()};

draw();write();

/* ---------- заголовки из плиток ---------- */
const heads=[...document.querySelectorAll('main h1,main h2')].map(h=>({h,text:h.textContent,tile:h.tagName==='H1'?5:3}));
const tiles=()=>heads.forEach(({h,text,tile})=>{h.classList.add('tiles');mosaic(h,text,{tile,left:true,room:h.parentNode.clientWidth})});
document.fonts.load('64px "Press Start 2P"','Яa').then(f=>{if(f.length){tiles();let w=innerWidth;addEventListener('resize',()=>{if(w!==innerWidth){w=innerWidth;tiles()}})}}).catch(()=>{});
