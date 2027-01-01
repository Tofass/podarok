// Подарок целиком превращается в одну строку: надпись, для кого, язык и вопросы. Она хранится в базе под коротким номером,
// а если база недоступна, строка идёт прямо в ссылку после знака #.
const Card=(()=>{
  const W=132,H=84,LABEL=32,ASK=80,ANSWER=40,MOST=10,LETTER=600;
  const tidy=(s,n,ok)=>[...String(s||'').normalize('NFC').replace(/[\p{C}\p{Z}]+/gu,' ').replace(ok,'').trimStart()].slice(0,n).join('');
  const cleanLabel=s=>tidy(s,LABEL,/[^\p{L}\p{M}\p{N}\p{P} +♥]/gu),clean=(s,n)=>tidy(s,n,/(?!)/g);

  // письмо: строки сохраняем, пустых подряд не больше одной
  const cleanLetter=s=>[...String(s||'').normalize('NFC').replace(/\r\n?/g,'\n').split('\n').map(l=>l.replace(/(?:(?!\u200d)[\p{C}\p{Z}])+/gu,' ').trim()).join('\n').replace(/\n{3,}/g,'\n\n').trim()].slice(0,LETTER).join('').trim();

  // Букет — «форма» или «форма-цветок-цветок», до трёх цветов: 0, 3-4-9. Не сказано — десять готовых по порядку
  const parseSet=a=>a.map(s=>{
    const [form,...mine]=String(s).split('-').map(Number);
    return Number.isInteger(form)&&form>=0&&form<FORMS.length&&mine.length<4&&mine.every(f=>FLOWERS[f])?{form,mine}:null;
  }).filter(Boolean);
  const USUAL=FORMS.map((_,i)=>({form:i,mine:[]})),token=b=>[b.form,...b.mine].join('-');
  // {label, to:'her'|'him', lang, set:[10 букетов], quiz:[{ask,right,wrong:[a,b]}], letter} ⇄ строка.
  // Первая буква — язык и кому, дальше сжатый текст: надпись (за ней через табуляцию строки письма, если оно есть), букеты и по строке на вопрос.
  // Всё, что совпало с готовым (номер вопроса по порядку, неправильные ответы, букеты), не пишем вовсе.
  const KINDS='abcdef',GONE='~',bare=a=>{while(a.length&&a[a.length-1]==='')a.pop();return a};
  const encode=g=>{
    const letter=cleanLetter(g.letter),pool=QUESTIONS[g.lang],set=bare(g.set.map((b,i)=>token(b)===''+i?'':[b.form,...b.mine].map(v=>v.toString(36)).join(''))).join();
    const rows=g.quiz.map((q,i)=>{
      const k=pool.findIndex(p=>p[0]===q.ask),p=pool[k];
      return bare([q.right,k<0?q.ask:k===i?'':'~'+k,...[0,1].map(j=>q.wrong[j]?p&&p[j+1]===q.wrong[j]?'':q.wrong[j]:GONE)]).join('\t');
    });
    return KINDS[LANGS.indexOf(g.lang)*2+(g.to==='him')]+Short.squeeze([[cleanLabel(g.label).trim(),...letter?letter.split('\n'):[]].join('\t'),set,...rows].join('\n'),g.lang);
  };
  const good=quiz=>quiz.filter(q=>q.ask&&q.right&&q.wrong.length);
  function decode(s){
    const kind=KINDS.indexOf(s[0]);if(kind<0||s.length>16000)return null;
    try{
      const lang=LANGS[kind>>1],pool=QUESTIONS[lang],text=Short.grow(s.slice(1),lang);if(text===null)return null;
      const [head,set,...rows]=text.split('\n'),[label,...lines]=head.split('\t'),own=set.split(',').map(t=>t&&parseSet([[...t].map(c=>parseInt(c,36)).join('-')])[0]);
      const quiz=rows.slice(0,MOST).map((r,i)=>{
        const [right,a='',...w]=r.split('\t'),p=a===''?pool[i]:/^~\d+$/.test(a)?pool[+a.slice(1)]:null;if(!p&&/^~?\d*$/.test(a))return {};
        return {ask:clean(p?p[0]:a,ASK),right:clean(right,ANSWER),wrong:[0,1].map(j=>w[j]===GONE?'':clean(w[j]||(p?p[j+1]:''),ANSWER)).filter(Boolean)};
      });
      return {label:cleanLabel(label).trim()||WORDS_OF[lang].nobody,to:kind%2?'him':'her',lang,set:USUAL.map((b,i)=>own[i]||b),quiz:good(quiz),letter:cleanLetter(lines.join('\n'))};
    }catch{return null}
  }
  const hash=window.GIFT||location.hash.slice(1),bareLang=LANGS.includes(hash)?hash:LANGS[0]; // #tr без подарка — пустой подарок на этом языке
  const gift=(!LANGS.includes(hash)&&decode(hash))||{label:WORDS_OF[bareLang].nobody,to:'her',lang:bareLang,set:USUAL,quiz:[],letter:''};

  // надпись рукописным шрифтом в одну, две или три строки → сетка точек 132×84
  const font=t=>Promise.race([document.fonts.load('40px Pacifico',t),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});
  const PLACES=[[[37,58,112]],[[29,32,52],[37,69,112]],[[20,27,52],[23,50,112],[23,73,112]]]; // размер, низ строки, ширина: сверху по бокам сердечки
  function dots(label){
    const c=document.createElement('canvas');c.width=W*4;c.height=H*4;
    const g=c.getContext('2d',{willReadFrequently:true});g.scale(4,4);g.textAlign='center';
    const put=s=>g.font=s+'px Pacifico,cursive',words=label.split(' '),wide=t=>{put(40);return g.measureText(t).width/40};
    let best=null,top=0;
    const weigh=lines=>{ // берём разбивку, где самая мелкая строка крупнее всего
      const fit=lines.map((t,i)=>{const [size,y,room]=PLACES[lines.length-1][i],s=Math.min(size,room/wide(t));return [t,s,y-(1-s/size)*(lines.length>2?5:10)]}),low=Math.min(...fit.map(f=>f[1]));
      if(low>top){top=low;best=fit}
    };
    const n=words.length;weigh([label]);
    for(let i=1;i<n;i++){weigh([words.slice(0,i).join(' '),words.slice(i).join(' ')]);for(let j=i+1;j<n;j++)weigh([words.slice(0,i),words.slice(i,j),words.slice(j)].map(w=>w.join(' ')))}
    for(const [t,s,y] of best||[]){put(s);g.fillText(t,W/2,y)}
    const d=g.getImageData(0,0,W*4,H*4).data,out=new Uint8Array(W*H);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){let s=0;for(let j=0;j<4;j++)for(let i=0;i<4;i++)s+=d[((y*4+j)*W*4+x*4+i)*4+3];out[y*W+x]=s/16>127?1:0}
    return out;
  }
  let now=null;
  const ready=font(gift.label).then(()=>{now=dots(gift.label)});
  return {parseSet,token,USUAL,W,H,LABEL,ASK,ANSWER,MOST,LETTER,gift,cleanLabel,cleanLetter,clean,encode,decode,dots,font,ready,inked:(x,y)=>now&&now[y*W+x]};
})();
