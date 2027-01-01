// Подарок → строка → подарок. И отправленный раньше подарок должен читаться так же, что бы ни меняли в коде.
const {Card,QUESTIONS,demo,check,finish}=require('./lib'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
for(const l of ['ru','tr','en']){
  const g=demo(l),q=g.quiz,all=[g,{...g,to:'him'},{...g,quiz:[]},{...g,set:Card.parseSet(['9-3-12-13','1','2','3-29-0','4','5','6','7','8','0-1-2-3'])},{...g,quiz:[q[5],q[2],{ask:'Своё 😀 Ә?',right:'~5',wrong:['нет','хз']}]},{...g,quiz:[{...q[0],wrong:[QUESTIONS[l][0][3],'x']}]},{...g,label:'Моей ♥ Аяне, с любовью!'}];
  all.forEach((x,i)=>check(`${l} туда и обратно ${i}`,same(Card.decode(Card.encode(x)),x)));
  check(l+' пустой неправильный не возвращается',same(Card.decode(Card.encode({...g,quiz:[{...q[0],wrong:['',q[0].wrong[1]]}]})).quiz[0].wrong,[q[0].wrong[1]]));
}
for(const s of ['','a','azz','zz','wzzz'])check('мусор «'+s+'»',Card.decode(s)===null);
const SENT={"ru":"aEaGYopO2EBEuw-3rRedY6x_RRo78IYvhRnvsCAVuBSwEqxq_r17edSzzB","tr":"cmLHEt1H6x04wRCpvM55g4qlWp60y1OXGrK","en":"e39SmKFt8i21xxJAHWTIbE75aZ3aZZhkOOrwApQSlIelcJ"};
for(const l in SENT)check('старый подарок '+l,same(Card.decode(SENT[l]),demo(l)),'формат или готовые вопросы изменились, отправленные подарки сломаются');
finish();
