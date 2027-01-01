// Картинка для сторис, 1080×1920: букеты, сердце и адрес сайта. Надписи, письма, ответов и ссылки на подарок на ней нет.
const Story=(()=>{
  const $=id=>document.getElementById(id),W=1080,H=1920,ink=n=>getComputedStyle(document.documentElement).getPropertyValue('--'+n).trim();
  const canvas=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c};
  function rays(g){ // тот же свет, что .rays в theme.css; там фон на 20% шире экрана с каждой стороны
    const w=W*1.4,h=H*1.4,x=-W*.2,y=-H*.2,fade=(a,b)=>{const f=g.createLinearGradient(0,y,0,y+h);f.addColorStop(.45,a);f.addColorStop(.85,b);return f};
    const spot=g.createRadialGradient(W/2,y+h*.42,0,W/2,y+h*.42,Math.hypot(w/2,h*.58));spot.addColorStop(0,ink('glow'));spot.addColorStop(.38,ink('wood'));spot.addColorStop(.66,ink('night'));
    g.fillStyle=spot;g.fillRect(0,0,W,H);
    if(g.createConicGradient){ // старый Safari обойдётся без лучей
      const c=g.createConicGradient((118-90)*Math.PI/180,x+w*.12,y+h*.04);
      for(const [a,k] of [[0],[7,'ray'],[13],[19,'ray-soft'],[24],[32,'ray'],[41],[47,'ray-soft'],[54]])c.addColorStop(a/360,k?ink(k):ink('ray').slice(0,7)+'00');
      g.fillStyle=c;g.fillRect(0,0,W,H);
    }
    g.globalCompositeOperation='destination-in';g.fillStyle=fade('#000','#0000');g.fillRect(0,0,W,H);
    g.globalCompositeOperation='destination-over';g.fillStyle=ink('night');g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over';
  }
  function title(g,text,y){ // заголовок из плиток, как в меню
    const el=document.createElement('p'),D=Math.min(devicePixelRatio||1,3);el.style.cssText='position:fixed;visibility:hidden;color:'+ink('gold');document.body.append(el);
    mosaic(el,text,{tile:8.01/D,room:900/D});const c=el.firstChild;el.remove();g.drawImage(c,Math.round((W-c.width)/2),y);
  }
  async function draw(){
    await Promise.all([document.fonts.load('64px "Press Start 2P"',TEXT.gotten),document.fonts.load('48px "Fusion Pixel"',TEXT.yours+location.host)]).catch(()=>{});
    const c=canvas(),g=c.getContext('2d');rays(g);g.drawImage(still(W/3,H/3,3),0,12);
    // сверху и снизу Instagram кладёт свои кнопки, поэтому крайние 250 точек пустые
    title(g,TEXT.gotten,246);
    g.textAlign='center';g.textBaseline='alphabetic';g.font='48px "Fusion Pixel",sans-serif';g.fillStyle=ink('cream');g.fillText(TEXT.yours,W/2,1568);
    g.font='60px "Fusion Pixel",sans-serif';g.fillStyle=ink('gold-hot');g.fillText(location.host,W/2,1638,W-120);
    return new Promise((ok,no)=>c.toBlob(b=>b?ok(new File([b],'podarok.jpg',{type:'image/jpeg'})):no(new Error('картинка не получилась')),'image/jpeg',.93));
  }
  const b=$('to-story'),d=$('story'),pic=$('story-pic'),go=$('story-go'),say=$('story-say');let file=null;
  b.textContent=TEXT.story;pic.alt=TEXT.pic;say.textContent=TEXT.hold;$('story-close').textContent=TEXT.close;
  const save=()=>{const a=document.createElement('a');a.href=pic.src;a.download=file.name;a.click();say.hidden=false}; // во встроенных браузерах скачивание молчит, поэтому подсказка
  const can=f=>{try{return !!navigator.canShare&&navigator.canShare({files:[f]})}catch{return false}};
  // Сначала показываем картинку: меню «Поделиться» Safari открывает только сразу после нажатия, а рисовать её небыстро
  b.onclick=()=>{
    b.disabled=true;setTimeout(async()=>{
      try{file=await draw();URL.revokeObjectURL(pic.src);pic.src=URL.createObjectURL(file);await pic.decode();go.textContent=can(file)?TEXT.share:TEXT.save;say.hidden=true;d.showModal()}
      catch(e){console.error(e)}
      b.disabled=false;
    },30);
  };
  go.onclick=async()=>{if(!can(file))return save();try{await navigator.share({files:[file]})}catch(e){if(e.name!=='AbortError')save()}};
  $('story-close').onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()};
})();
