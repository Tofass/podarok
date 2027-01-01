// Сжимает текст подарка в короткую строку. Буквы кодируются тем короче, чем вероятнее они после предыдущих:
// модель учится на примерах ниже и на самом тексте. Всё считается в целых числах, поэтому во всех браузерах одинаково.
// Ничего в этом файле не меняй: от любой буквы здесь перестанут открываться уже отправленные ссылки.
const Short=(()=>{
  const SEEN={
    ru:`Для Алины\n\nВ кафе\nЯ\nТы\nВ парк\nВ кино\nТвоя улыбка\nТвои глаза\nЛюбимая\nПицца\nСуши\nФильмы\nСериалы\nАниме\nВ Турцию\nВ Париж\nВ Стамбул\nНа море\nВ первый день\nНа первом свидании\nДля Кати\nДля моей любимой\nДля Марии\nС днём рождения\nВ школе\nВ университете\nНа работе\nВ интернете\nВ инстаграме\nВ телеграме\nУ друзей\nЧерез неделю\nЧерез месяц\nЛетом\nЗимой\nОсенью\nВесной\nВ ресторан\nГулять\nМалыш\nКотёнок\nЗайка\nМоя девочка\nШаурма\nРоллы\nБургеры\nДля тебя, солнышко\nХарактер\nДоброта\nТвой смех\nВсё\nНа улице\nВместе\nВ Италию\nВ Грузию\nНа концерте\nДома\nОба\nДля Насти\nДля Ани\nДля Дианы\nМоей жене\nЛюбимому\nДля Саши`,
    tr:`Elif için\n\nKafede\nBen\nSen\nParka\nSinemaya\nGülüşün\nGözlerin\nAşkım\nPizza\nDöner\nFilm\nDizi\nAnime\nParis’e\nİstanbul’a\nDenize\nİlk gün\nİlk buluşmada\nAyşe için\nBir tanem\nCanım sevgilim\nDoğum günün kutlu olsun\nOkulda\nÜniversitede\nİşte\nİnternette\nInstagram’da\nArkadaşlarda\nBir hafta sonra\nBir ay sonra\nYazın\nKışın\nSonbaharda\nİlkbaharda\nRestorana\nBebeğim\nHayatım\nGüzelim\nHamburger\nSuşi\nKalbin\nHer şeyin\nSokakta\nBirlikte\nİtalya’ya\nKonserde\nEvde\nİkimiz\nZeynep’e\nSenin için\nSeni seviyorum`,
    en:`For Emma\n\nAt a cafe\nMe\nYou\nTo the park\nTo the cinema\nYour smile\nYour eyes\nBaby\nPizza\nSushi\nMovies\nSeries\nAnime\nTo Paris\nTo Istanbul\nTo the sea\nOn the first day\nOn the first date\nFor Anna\nFor my love\nHappy birthday\nAt school\nAt university\nAt work\nOnline\nOn Instagram\nAt a party\nAfter a week\nAfter a month\nIn summer\nIn winter\nIn autumn\nIn spring\nTo a restaurant\nDarling\nMy girl\nBurgers\nYour kindness\nEverything\nYour laugh\nTogether\nTo Italy\nAt a concert\nAt home\nBoth\nFor Sophie\nFor you\nI love you\nIn the street`,
  };
  const ABC=[...'\0\x01\n\t ~,-.!?’\'«»()0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZçğıöşüÇĞİÖŞÜабвгдежзийклмнопрстуфхцчшщъыьэюяёАБВГДЕЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯЁ'];
  const index=new Map(ABC.map((c,i)=>[c,i])),END=0,ESC=1,SET='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
  const WEIGHT=[800,2000,4000,4000],DOUBT=[20,10,5,3];
  function model(lang){
    const seen=new Map();let past='\n';
    const keys=()=>WEIGHT.map((_,o)=>o+past.slice(past.length-o));
    const learn=c=>{for(const k of keys()){let m=seen.get(k);if(!m)seen.set(k,m={all:0,of:new Map()});m.all++;m.of.set(c,(m.of.get(c)||0)+1)}past=(past+(ABC[c]||'')).slice(-3)};
    const odds=()=>{
      const f=new Array(ABC.length).fill(1);
      keys().forEach((k,o)=>{const m=seen.get(k);if(m)for(const [c,n] of m.of)f[c]+=Math.floor(WEIGHT[o]*n/(m.all+DOUBT[o]))});
      return f;
    };
    for(const c of SEEN[lang])learn(index.get(c));
    return {learn,odds};
  }
  const sum=a=>a.reduce((s,v)=>s+v,0);
  function squeeze(text,lang){
    const m=model(lang),steps=[];
    for(const ch of [...text,'\0']){
      const known=index.has(ch),c=known?index.get(ch):ESC,f=m.odds();
      steps.push([f[c],sum(f.slice(0,c)),sum(f)]);m.learn(c);if(!known)steps.push([1,ch.codePointAt(0),0x110000]);
    }
    let x=1n;for(const [f,c,t] of steps.reverse()){const F=BigInt(f);x=x/F*BigInt(t)+BigInt(c)+x%F}
    let s='';for(;x;x/=64n)s=SET[Number(x%64n)]+s;return s;
  }
  function grow(s,lang){ // null, если ссылка обрезана или испорчена
    let x=0n,text='';for(const ch of s){const v=SET.indexOf(ch);if(v<0)return null;x=x*64n+BigInt(v)}
    const m=model(lang);
    for(let i=0;i<3000;i++){
      const f=m.odds(),t=BigInt(sum(f)),r=Number(x%t);let c=0,low=0;while(low+f[c]<=r)low+=f[c++];
      x=BigInt(f[c])*(x/t)+BigInt(r-low);m.learn(c);
      if(c===END)return x===1n?text:null;
      if(c===ESC){const v=Number(x%0x110000n);x/=0x110000n;text+=String.fromCodePoint(v)}else text+=ABC[c];
      if(x<1n)return null;
    }
    return null;
  }
  return {squeeze,grow};
})();
