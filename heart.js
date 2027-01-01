// Сердце из слов: фразы, форма и раскладка. Нужно и главной странице, и странице с букетами.
const Heart=(()=>{
// Где язык различает род, говорит мужчина, а обращается к девушке. В подарке для него эти языки пропускаем.
const HERS='арабский|иврит|амхарский|тигринья|абхазский|кабильский|хауса|хинди|урду|панджаби|вьетнамский|тайский|кхмерский|бирманский'.split('|');
const PHRASES=`Я тебя люблю|русский
I love you|английский
Seni seviyorum|турецкий
Мен сені сүйемін|казахский
Мен сени сүйөм|киргизский
Men seni sevaman|узбекский
Mən səni sevirəm|азербайджанский
Мин сине яратам|татарский
Мин һине яратам|башкирский
Men seni söýýärin|туркменский
مەن سېنى سۆيىمەن|уйгурский
Эпӗ сана юрататӑп|чувашский
Men seni sevem|крымскотатарский
Мин эйигин таптыыбын|якутский
Мен сеңээ ынак мен|тувинский
Мен сени сюеме|карачаево-балкарский
Я тебе кохаю|украинский
Я цябе кахаю|белорусский
Kocham cię|польский
Miluji tě|чешский
Milujem ťa|словацкий
Ljubim te|словенский
Volim te|хорватский
Волим те|сербский
Те сакам|македонский
Обичам те|болгарский
Ja će lubuju|верхнелужицкий
Aš tave myliu|литовский
Es tevi mīlu|латышский
Ma armastan sind|эстонский
Minä rakastan sinua|финский
Mun ráhkistan du|северносаамский
Szeretlek|венгерский
Мон тонь вечкан|эрзянский
Мон тонэ яратӥсько|удмуртский
Ме тэнӧ радейта|коми
Мый тыйым йӧратем|марийский
Ich liebe dich|немецкий
Ik heff di leev|нижненемецкий
Ik hou van je|нидерландский
Ek is lief vir jou|африкаанс
Ik hâld fan dy|фризский
Ech hunn dech gär|люксембургский
איך האָב דיך ליב|идиш
Jag älskar dig|шведский
Jeg elsker deg|норвежский
Eg elskar deg|нюнорск
Jeg elsker dig|датский
Ég elska þig|исландский
Eg elski teg|фарерский
Je t’aime|французский
Te quiero|испанский
Ti amo|итальянский
Eu te amo|португальский
Te iubesc|румынский
T’estimo|каталанский
Quérote|галисийский
T’aimi|окситанский
Ti tengu caru|корсиканский
Ti vogghiu beni|сицилийский
Te amo|латынь
Mi amas vin|эсперанто
Maite zaitut|баскский
Da garout a ran|бретонский
Rwy’n dy garu di|валлийский
Gráim thú|ирландский
Tha gaol agam ort|шотландский гэльский
Ta graih aym ort|мэнский
Inħobbok|мальтийский
Të dua|албанский
Σ’ αγαπώ|греческий
Ես քեզ սիրում եմ|армянский
მიყვარხარ|грузинский
Æз дæ уарзын|осетинский
Суна хьо еза|чеченский
Бара бзиа бызбоит|абхазский
Сэ уэ фӏыуэ узолъагъу|кабардинский
Дие мун йокьула|аварский
Заз вун кӏанда|лезгинский
Би чамд хайртай|монгольский
Би шамда дуратайб|бурятский
Би чамд дуртав|калмыцкий
Ман туро дӯст медорам|таджикский
دوستت دارم|персидский
Ez ji te hez dikim|курдский, курманджи
خۆشم دەوێیت|курдский, сорани
زه له تا سره مینه لرم|пушту
میں تم سے پیار کرتا ہوں|урду
أحبكِ|арабский
אני אוהב אותך|иврит
እወድሻለሁ|амхарский
የፍቅረኪ እየ|тигринья
Waan ku jeclahay|сомалийский
Sin jaalladha|оромо
Nakupenda|суахили
Ngiyakuthanda|зулу
Ndiyakuthanda|коса
Kea u rata|сесото
Ke a go rata|тсвана
Ndinokuda|шона
Ndimakukonda|чичева
Ndagukunda|киньяруанда
Nkwagala|луганда
Nalingi yo|лингала
A hụrụ m gị n’anya|игбо
Mo nífẹ̀ẹ́ rẹ|йоруба
Ina son ki|хауса
Dama la nob|волоф
Me dɔ wo|тви
Melɔ̃ wò|эве
Tiako ianao|малагасийский
Ḥemmleɣ-kem|кабильский
मैं तुमसे प्यार करता हूँ|хинди
माझं तुझ्यावर प्रेम आहे|маратхи
म तिमीलाई माया गर्छु|непальский
त्वयि स्निह्यामि|санскрит
আমি তোমাকে ভালোবাসি|бенгальский
মই তোমাক ভাল পাওঁ|ассамский
હું તને પ્રેમ કરું છું|гуджарати
ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ|панджаби
ମୁଁ ତୁମକୁ ଭଲପାଏ|одиа
நான் உன்னை காதலிக்கிறேன்|тамильский
నేను నిన్ను ప్రేమిస్తున్నాను|телугу
ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ|каннада
ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു|малаялам
මම ඔයාට ආදරෙයි|сингальский
ང་ཁྱེད་ལ་དགའ་པོ་ཡོད།|тибетский
我爱你|китайский
我愛你|кантонский
愛してる|японский
사랑해|корейский
Anh yêu em|вьетнамский
ผมรักคุณ|тайский
ຂ້ອຍຮັກເຈົ້າ|лаосский
បងស្រលាញ់អូន|кхмерский
ကိုယ် မင်းကို ချစ်တယ်|бирманский
Aku cinta kamu|индонезийский
Saya cintakan awak|малайский
Aku tresna kowe|яванский
Abdi bogoh ka anjeun|сунданский
Mahal kita|тагальский
Gihigugma ko ikaw|себуанский
Ay-ayaten ka|илоканский
Kuv hlub koj|хмонг
Aroha ana ahau ki a koe|маори
Aloha au iā ʻoe|гавайский
Ou te alofa ia te oe|самоанский
ʻOku ou ʻofa ʻiate koe|тонганский
Au domoni iko|фиджийский
Ua here vau ia ʻoe|таитянский
Rohayhu|гуарани
Kuyayki|кечуа
Munsmawa|аймара
Nimitztlazohtla|науатль
Ayóóʼánííníshʼní|навахо
ᓇᒡᓕᒋᕙᒋᑦ|инуктитут
Asavakkit|гренландский
Mwen renmen ou|гаитянский креольский
Mi stimabo|папьяменто
Kamaw tut|цыганский`.split('\n').map(s=>s.split('|')).filter(p=>Card.gift.to!=='him'||!HERS.includes(p[1]));

const COLORS=['#ff5c86','#ff8fa3','#ffd9cf','#ff7061','#ffb199'];
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;

const SIZE=.12,ROW=.095,STEP=.04; // высота строки, шаг рядов, ширина полоски слова


// Поверхность сердца: (x²+2.9·z²+y²−1)³ − 1.25·x²y³ − 9/80·z²y³ = 0, вытянутая по вертикали
const TALL=1.1;
const F=(x,Y,z)=>{const y=Y/TALL,a=x*x+2.9*z*z+y*y-1;return a*a*a-1.25*x*x*y*y*y-.1125*z*z*y*y*y};
function normal(x,y,z){
  const e=1e-3,n=[F(x+e,y,z)-F(x-e,y,z),F(x,y+e,z)-F(x,y-e,z),F(x,y,z+e)-F(x,y,z-e)],l=Math.hypot(...n)||1;
  return n.map(v=>v/l);
}
// Горизонтальный срез: замкнутая кривая вокруг точки (x0, 0), слева направо для зрителя
function ring(y,x0){
  // каждая доля остаётся на своей половине
  const G=(x,z)=>x*x0<0?1:F(x,y,z);
  const N=360,pts=[];let L=0,flat=[];
  for(let i=0;i<=N;i++){
    const a=-Math.PI/2-2*Math.PI*i/N,c=Math.cos(a),s=Math.sin(a);
    let lo=0,hi=1.7;
    // первая граница от центра среза
    for(let r=.02;r<1.7;r+=.02)if(G(x0+c*r,s*r)>0){hi=r;lo=r-.02;break}
    for(let k=0;k<16;k++){const m=(lo+hi)/2;G(x0+c*m,s*m)<0?lo=m:hi=m}
    const p=[x0+c*lo,y,s*lo];
    if(i)L+=Math.hypot(p[0]-pts[i-1].p[0],p[2]-pts[i-1].p[2]);
    pts.push({p,l:L});
    const n=normal(...p);flat.push(Math.hypot(n[0],n[2]));
  }
  flat.sort((a,b)=>a-b);
  return {pts,L,half:x0!==0,steep:flat[N-4]};
}
function at(r,l){
  let a=0,b=r.pts.length-1;
  while(b-a>1){const m=(a+b)>>1;r.pts[m].l<l?a=m:b=m}
  const A=r.pts[a],B=r.pts[b],t=(l-A.l)/((B.l-A.l)||1);
  const p=A.p.map((v,i)=>v+(B.p[i]-v)*t),n=normal(...p);
  const h=Math.hypot(n[0],n[2])||1,q=[n[2]/h,0,-n[0]/h];
  return {p,n,r:q,up:[n[1]*q[2],n[2]*q[0]-n[0]*q[2],-n[1]*q[0]]};
}

// Раскладывает слова по поверхности; lens — длина каждого слова в единицах сердца
function lay(lens){
  seed=7;const words=[];
  const queue=[];
  const refill=()=>{
    const o=PHRASES.map((_,i)=>i);
    for(let i=o.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[o[i],o[j]]=[o[j],o[i]]}
    queue.push(...o);
  };
  const fill=r=>{
    const gap=.035,row=[];let used=0;
    for(;;){
      if(queue.length<40)refill();
      const room=r.L-used-gap,k=queue.findIndex(id=>lens[id]<=room);
      if(k<0)break;
      const id=queue.splice(k,1)[0];row.push(id);used+=lens[id]+gap;
    }
    if(!row.length)return;
    const space=gap+(r.L-used)/row.length;
    let l=rnd()*r.L; // начало ряда в случайном месте, чтобы не было шва
    for(const id of row){
      const len=lens[id],n=Math.max(2,Math.round(len/STEP)),w={id,delay:rnd()*1.3,lift:0,strips:[]};
      // лёгкая неровность: слово чуть утоплено или приподнято, сдвинуто и наклонено
      const deep=(rnd()-.5)*.06,shift=(rnd()-.5)*.014,tilt=(rnd()-.5)*Math.min(.07,.025/len);
      for(let i=0;i<n;i++){
        const o=at(r,(l+(i+.5)/n*len)%r.L);
        if(r.half&&Math.abs(o.p[0])<.008)continue;
        const a=((i+.5)/n-.5)*len*tilt+shift;
        o.p=o.p.map((v,j)=>v+o.n[j]*deep+o.up[j]*a);
        o.r=o.r.map((v,j)=>v+o.up[j]*tilt);
        w.strips.push({...o,w,i,of:n}); // i-я из of полосок слова
      }
      if(!w.strips.length){l+=len+space;continue}
      w.mid=w.strips[w.strips.length>>1];
      const f=2+rnd()*3;w.off=w.mid.p.map(v=>v*f+(rnd()-.5)*3);
      words.push(w);l+=len+space;
    }
  };
  // ряды идут снизу вверх; выше ложбинки срез распадается на две доли
  for(let y=-TALL+.02;y<1.5;){
    let steep=0;
    if(F(0,y,0)<0){const r=ring(y,0);steep=r.steep;fill(r)}
    else{
      let a=0,b=0;
      for(let x=.01;x<1.4;x+=.005)if(F(x,y,0)<0){if(!a)a=x;b=x}
      if(!a){if(y>0)break;y+=.01;continue}
      for(const m of [(a+b)/2,-(a+b)/2]){const r=ring(y,m);steep=r.steep;fill(r)}
    }
    y+=ROW*Math.max(.3,steep);
  }
  return words;
}
return {PHRASES,COLORS,SIZE,F,lay};
})();
