// Рисует надпись плитками-стразами. Сам текст остаётся доступным для программ чтения с экрана.
function mosaic(el,text,{lines=2,tile=4,left=false,room=Math.min(innerWidth-32,900)}={}){
  // шрифт с пиксельным рисунком знает только латиницу, турецкие и русские буквы
  const own=/^[\x20-\x7eА-Яа-яЁёçÇğĞıİöÖşŞüÜ’]*$/.test(text);
  const rows=own?8:17,size=own?tile:tile*.65; // у пиксельного шрифта одна плитка — ровно один пиксель буквы
  const font=own?'64px "Press Start 2P",monospace':'800 16px Nunito,system-ui,"Noto Sans",sans-serif';
  const z=own?8:1; // буквы рисуем крупно и берём центр каждого пикселя
  const t=document.createElement('canvas'),g=t.getContext('2d',{willReadFrequently:true});
  g.font=font;
  const wide=s=>Math.ceil(g.measureText(s).width/z)+(left?0:4);
  let parts=[text];
  if(lines>1&&wide(text)*size>room&&text.includes(' ')){
    // делим на две строки как можно ровнее
    const w=text.split(' ');let best=1e9;
    for(let i=1;i<w.length;i++){const p=[w.slice(0,i).join(' '),w.slice(i).join(' ')],m=Math.max(...p.map(wide));if(m<best){best=m;parts=p}}
  }
  const line=Math.round(rows*1.4),cols=Math.max(...parts.map(wide)),high=line*parts.length;
  t.width=cols*z;t.height=high*z;
  g.font=font;g.textAlign='left';g.textBaseline=own?'alphabetic':'middle';g.fillStyle='#fff';
  parts.forEach((p,i)=>g.fillText(p,(left?0:Math.round((cols-g.measureText(p).width/z)/2)*z),own?(line*i+9)*z:Math.round(line*(i+.5))));
  const px=g.getImageData(0,0,cols*z,high*z).data;
  const D=Math.min(devicePixelRatio||1,3),k=Math.max(1,Math.floor(Math.min(size,room/cols)*D));
  const c=document.createElement('canvas'),x=c.getContext('2d');
  c.width=cols*k;c.height=high*k;c.style.cssText=`width:${c.width/D}px;height:${c.height/D}px;display:block`;
  c.setAttribute('aria-hidden','true');
  const [r,gg,b]=getComputedStyle(el).color.match(/[\d.]+/g).map(Number),gap=k>3?Math.max(1,Math.round(k*.12)):0,q=k-gap;
  for(let j=0;j<high;j++)for(let i=0;i<cols;i++){
    const a=px[((j*z+(z>>1))*cols*z+i*z+(z>>1))*4+3]/255;if(a<.42)continue;
    const n=Math.abs(Math.sin(i*12.9898+j*78.233)*43758.5453)%1,m=.8+.2*n;
    x.fillStyle=`rgb(${r*m|0},${gg*m*(.93+.07*n)|0},${b*m|0})`;x.fillRect(i*k,j*k,q,q);
    if(q>3){
      const e=Math.max(1,q>>2);
      x.fillStyle='rgba(255,255,255,.45)';x.fillRect(i*k,j*k,q,e);
      x.fillStyle='rgba(70,0,30,.32)';x.fillRect(i*k,j*k+q-e,q,e);
    }
  }
  el.setAttribute('aria-label',text);el.replaceChildren(c);
}
