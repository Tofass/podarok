// Подарок → строка → подарок. И отправленный раньше подарок должен читаться так же, что бы ни меняли в коде.
const {Card,QUESTIONS,demo,check,finish}=require('./lib'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
for(const l of ['ru','tr','en']){
  const g=demo(l),q=g.quiz,all=[g,{...g,to:'him'},{...g,quiz:[]},{...g,set:Card.parseSet(['9-3-12-13','1','2','3-29-0','4','5','6','7','8','0-1-2-3'])},{...g,quiz:[q[5],q[2],{ask:'Своё 😀 Ә?',right:'~5',wrong:['нет','хз']}]},{...g,quiz:[{...q[0],wrong:[QUESTIONS[l][0][3],'x']}]},{...g,label:'Моей ♥ Аяне, с любовью!'},{...g,letter:'Привет!\n\nЯ ~люблю тебя 👨‍👩‍👧 ❤️\n3\nქართული'},{...g,quiz:[],letter:'1'}];
  all.forEach((x,i)=>check(`${l} туда и обратно ${i}`,same(Card.decode(Card.encode(x)),x)));
  check(l+' пустой неправильный не возвращается',same(Card.decode(Card.encode({...g,quiz:[{...q[0],wrong:['',q[0].wrong[1]]}]})).quiz[0].wrong,[q[0].wrong[1]]));
}
for(const s of ['','a','azz','zz','wzzz'])check('мусор «'+s+'»',Card.decode(s)===null);
const wide='ქ'.repeat(600),full={...demo('en'),label:'ქ'.repeat(32),letter:wide,quiz:Array.from({length:10},(_,i)=>({ask:i+'ქ'.repeat(79),right:'ა'.repeat(40),wrong:['ბ'.repeat(40),'გ'.repeat(40)]}))},long=Card.encode(full);
check('самый длинный подарок читается и проходит на сервер',same(Card.decode(long),full)&&long.length<16000,long.length);
check('письмо чистится',Card.cleanLetter('  a \r\n\n\n\n b\tc  ')==='a\n\nb c'&&Card.cleanLetter('я'.repeat(900)).length===600&&Card.cleanLetter(' \n ')==='');
const SENT={"ru":"aEaGYopO2EBEuw-3rRedY6x_RRo78IYvhRnvsCAVuBSwEqxq_r17edSzzB","tr":"cmLHEt1H6x04wRCpvM55g4qlWp60y1OXGrK","en":"e39SmKFt8i21xxJAHWTIbE75aZ3aZZhkOOrwApQSlIelcJ"};
for(const l in SENT)check('старый подарок '+l,same(Card.decode(SENT[l]),demo(l)),'формат или готовые вопросы изменились, отправленные подарки сломаются');
finish();
