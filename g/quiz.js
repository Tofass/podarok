// Вопросы внутри подарка. Верный ответ выпускает букеты (give), после последнего зажигается вся лента (finale).
const Quiz=(()=>{
  const list=Card.gift.quiz,on=list.length>0,$=id=>document.getElementById(id);
  const YES=['Верно!','Именно так!','В точку!','Ну конечно!','Так и есть!'],NO=['Почти! Попробуй ещё раз','Не-а, но ты уже близко','Хорошая шутка. А если честно?'];
  const mixed=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  let at=0,hooks=null;
  function ask(){
    const q=list[at],box=$('ask'),said=$('said');
    $('count').textContent=`Вопрос ${at+1} из ${list.length}`;$('what').textContent=q.ask;said.textContent='';said.className='';
    $('picks').replaceChildren(...mixed([q.right,...q.wrong]).map(t=>{
      const b=document.createElement('button');b.type='button';b.textContent=t;
      b.onclick=()=>{
        if(box.dataset.done)return;
        if(t!==q.right){b.disabled=true;b.className='no';said.textContent=NO[Math.floor(Math.random()*NO.length)];return}
        box.dataset.done=1;b.className='yes';said.textContent=YES[at%YES.length];said.className='yes';
        // букеты делятся поровну: к последнему вопросу розданы все
        const all=hooks.all,n=Math.round(all*(at+1)/list.length)-Math.round(all*at/list.length);hooks.give(n);at++;
        setTimeout(()=>{box.classList.remove('in');setTimeout(()=>{if(at<list.length)ask();else{box.hidden=true;hooks.finale()}},350)},at<list.length?1500:2000);
      };
      return b;
    }));
    delete box.dataset.done;box.hidden=false;box.offsetWidth;box.classList.add('in');$('what').focus({preventScroll:true});
  }
  return {on,start(h){hooks=h;ask()},over(){const m=$('more');m.hidden=false;m.offsetWidth;m.classList.add('in')}};
})();
