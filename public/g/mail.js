// Письмо в финале: пиксельный конверт под сердцем, по нажатию он открывается, и поверх праздника ложится лист.
const Mail=(()=>{
  const text=Card.gift.letter,$=id=>document.getElementById(id),W=26,H=30,TOP=12,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const ink=n=>getComputedStyle(document.documentElement).getPropertyValue('--'+n),HEART=['.##.##.','#######','#######','.#####.','..###..','...#...'];
  function paint(open){
    const g=$('envelope').getContext('2d'),dot=(x,y,c,w=1,h=1)=>{g.fillStyle=ink(c);g.fillRect(x,y,w,h)},fold=x=>Math.floor(Math.min(x,W-1-x)*.8);
    g.clearRect(0,0,W,H);
    if(open){ // клапан поднят, из кармана выглядывает лист
      for(let x=0;x<W;x++){const y=TOP-fold(x);dot(x,y,'edge',1,TOP+10-y);dot(x,y,'ink')}
      dot(4,4,'paper',W-8,20);for(const y of [7,10,13])dot(7,y,'rule',y===13?6:12);
    }
    for(let x=0;x<W;x++){
      const f=fold(x),y=TOP+(open?f:0);dot(x,y,'paper',1,H-y);dot(x,H-1-f,'edge');
      if(!open)dot(x,TOP,'paper-deep',1,f+1);dot(x,TOP+f,'ink');
    }
    if(!open)dot(0,TOP,'ink',W);
    dot(0,H-1,'ink',W);dot(0,TOP,'ink',1,H-TOP);dot(W-1,TOP,'ink',1,H-TOP);
    if(!open)HEART.forEach((r,j)=>[...r].forEach((c,i)=>{if(c==='#'){dot(W/2-4+i,TOP+6+j,'rule');dot(W/2-3+i,TOP+6+j,'rule')}}));
  }
  return {on:!!text,show(after){
    const b=$('mail'),d=$('letter');let told=false;const tell=()=>{if(!told){told=true;after()}};
    $('mail-say').textContent=TEXT.mail;$('letter-h').textContent=Card.gift.label;$('letter-text').textContent=text;$('letter-close').textContent=TEXT.close;
    paint(false);b.hidden=false;b.offsetWidth;b.classList.add('in');
    b.onclick=()=>{paint(true);b.classList.add('open');setTimeout(()=>{d.showModal();$('sheet').scrollTop=0},calm?0:450)};
    $('letter-close').onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()};
    d.onclose=()=>{paint(false);b.classList.remove('open');tell()};
    setTimeout(()=>{if(!d.open)tell()},15000); // письмо не открыли — «Сделать свой подарок» всё равно появится
  }};
})();
