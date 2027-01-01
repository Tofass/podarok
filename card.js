// Подарок целиком лежит в ссылке после знака #: имя, для кого и вопросы. Сервера и базы нет,
// а часть адреса после # браузер на сайт не отправляет.
const Card=(()=>{
  const W=132,H=84,NAME=16,ASK=80,ANSWER=40,MOST=10,NOBODY='тебя';
  const tidy=(s,n,ok)=>[...String(s||'').normalize('NFC').replace(/[\p{C}\p{Z}]+/gu,' ').replace(ok,'').trimStart()].slice(0,n).join('');
  const cleanName=s=>tidy(s,NAME,/[^\p{L}\p{M}\p{N} .,'’!&+-]/gu),clean=(s,n)=>tidy(s,n,/(?!)/g);

  // Русские буквы занимают один байт вместо двух, и ссылка вдвое короче. Чего нет в этой таблице, пишем в UTF-8.
  const cp=new TextDecoder('windows-1251').decode(Uint8Array.from({length:256},(_,i)=>i)),byte=new Map([...cp].map((c,i)=>[c,i]));
  const pack=s=>{
    const all=[...s],own=all.every(c=>byte.has(c)),b=own?all.map(c=>byte.get(c)):[...new TextEncoder().encode(s)];
    return (own?'w':'u')+btoa(b.map(v=>String.fromCharCode(v)).join('')).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  };
  const unpack=s=>new TextDecoder(s[0]==='w'?'windows-1251':'utf-8').decode(Uint8Array.from(atob(s.slice(1).replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)));

  // Букет — «форма» или «форма-цветок-цветок», до трёх цветов: 0, 3-4-9. Не сказано — десять готовых по порядку
  const parseSet=a=>a.map(s=>{
    const [form,...mine]=String(s).split('-').map(Number);
    return Number.isInteger(form)&&form>=0&&form<FORMS.length&&mine.length<4&&mine.every(f=>FLOWERS[f])?{form,mine}:null;
  }).filter(Boolean);
  const USUAL=FORMS.map((_,i)=>({form:i,mine:[]})),token=b=>[b.form,...b.mine].join('-');
  // {name, to:'her'|'him', set:[10 букетов], quiz:[{ask,right,wrong:[a,b]}]} ⇄ строка
  const encode=g=>pack([(g.to==='him'?'1m':'1f')+(g.set.every((b,i)=>token(b)===''+i)?'':g.set.map(token).join()),cleanName(g.name).trim(),...g.quiz.map(q=>{
    const k=QUESTIONS.findIndex(p=>p[0]===q.ask),p=QUESTIONS[k];
    return [p?'~'+k:q.ask,q.right,...q.wrong.map((w,i)=>p&&p[i+1]===w?'':w)].join('\t');
  })].join('\n'));
  const decode=s=>{
    try{
      const [kind,name,...rows]=unpack(s).split('\n');if(!/^1[fm][\d,-]*$/.test(kind))return null;
      const own=parseSet(kind.slice(2).split(',').filter(Boolean)),set=USUAL.map((b,i)=>own[i]||b);
      const quiz=rows.slice(0,MOST).map(r=>{
        const [a,right,...w]=r.split('\t'),p=/^~\d+$/.test(a)?QUESTIONS[+a.slice(1)]:null;
        return {ask:clean(p?p[0]:a,ASK),right:clean(right,ANSWER),wrong:[0,1].map(i=>clean(w[i]||(p?p[i+1]:''),ANSWER)).filter(Boolean)};
      }).filter(q=>q.ask&&q.right&&q.wrong.length&&!/^~\d+$/.test(q.ask));
      return {name:cleanName(name).trim()||NOBODY,to:kind[1]==='m'?'him':'her',set,quiz};
    }catch{return null}
  };
  const gift=decode(location.hash.slice(1))||{name:NOBODY,to:'her',set:USUAL,quiz:[]};

  // две строки рукописным шрифтом → сетка точек 132×84
  const font=t=>Promise.race([document.fonts.load('40px Pacifico','Для '+t),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});
  function dots(who){
    const c=document.createElement('canvas');c.width=W*4;c.height=H*4;
    const g=c.getContext('2d',{willReadFrequently:true});g.scale(4,4);g.textAlign='center';
    for(const [t,size,y,room] of [['Для',29,32,62],[who,37,69,112]]){
      const f=s=>g.font=s+'px Pacifico,cursive';f(size);
      const k=Math.min(1,room/g.measureText(t).width);f(size*k);g.fillText(t,W/2,y-(1-k)*10);
    }
    const d=g.getImageData(0,0,W*4,H*4).data,out=new Uint8Array(W*H);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){let s=0;for(let j=0;j<4;j++)for(let i=0;i<4;i++)s+=d[((y*4+j)*W*4+x*4+i)*4+3];out[y*W+x]=s/16>127?1:0}
    return out;
  }
  let now=null;
  const ready=font(gift.name).then(()=>{now=dots(gift.name)});
  return {parseSet,token,USUAL,W,H,NAME,ASK,ANSWER,MOST,NOBODY,gift,cleanName,clean,encode,decode,dots,font,ready,inked:(x,y)=>now&&now[y*W+x]};
})();
