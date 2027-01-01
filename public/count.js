// Общие счётчики по дням. На сервер уходит только название счётчика: menu, made, open, end, more. Числа видны на /stats.
// Пометки «уже посчитано» лежат в браузере и никуда не отправляются. Не ответил сервер — страница работает как обычно.
const Count=(()=>{
  const read=k=>{try{return localStorage.getItem(k)||''}catch{return ''}},write=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
  const send=what=>{
    if(!location.protocol.startsWith('http')||navigator.webdriver)return; // роботы и наши проверки живого сайта не в счёт
    try{fetch('/api/count',{method:'POST',headers:{'content-type':'text/plain'},body:what,keepalive:true}).catch(()=>{})}catch{}
  };
  const key=id=>'podarok-g-'+id,idOf=url=>(/\/g\/([a-z0-9]{6})$/.exec(url)||[])[1];
  let made=false;
  return {
    menu(){const day=new Date().toDateString();if(read('podarok-menu')!==day){write('podarok-menu',day);send('menu')}}, // раз в день с одного браузера
    made(url){const id=idOf(url);if(id)write(key(id),'mine');if(!made){made=true;send('made')}}, // поправили и скопировали ещё раз — это тот же подарок
    gift(what){ // только короткая ссылка: в #peek и «Проверить самому» нет window.GIFT
      const id=window.GIFT&&idOf(location.pathname);if(!id)return;
      const was=read(key(id));if(was==='mine'||was.split(' ').includes(what))return;
      write(key(id),(was+' '+what).trim());send(what);
    },
  };
})();
