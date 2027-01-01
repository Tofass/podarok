// Подарочная коробка, а в ней лента из десяти букетов вокруг сердца. Каждый букет — трёхмерная сцена, которую видеокарта
// переводит в буквы: клетка сетки = одна буква и два цвета.
const cv=document.getElementById('c');
const gl=cv.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:true});
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const N=BOUQUETS.length,HEART=N; // номер N — сердце

/* ---------- из каких слов что собрано ---------- */
// Номер материала = номер строки. С пятой строки — цветы: у соседних цветов разные языки.
const LEAF=0,RIBBON=1,PAPER=2,SPRAY=3,BLOOM=4;
const LOVE=['mən səni sevirəm ♥','seni seviyorum ♥','я тебя люблю ♥','i love you ♥'];
// везде только признание на четырёх языках: листья, ленты, бумага, мелкие цветочки и четыре вида цветов
const WORDS=[LOVE[3],LOVE[2],LOVE.join(' ')+' ','*',...LOVE];
const EDGES='/\\|-_=()<>^v~LJTYr7',FALL=TEXT.love; // знаки для контуров; надпись на летящих лепестках
const glyphs=[...FALL,...new Set([...WORDS.join(''),...EDGES,'♥'])],codeOf=new Map(glyphs.map((c,i)=>[c,i]));
// строка = материал, в клетке номер буквы и длина фразы
const ROWS=WORDS.length,phrases=new Uint8Array(64*ROWS*4);
WORDS.forEach((w,j)=>[...w].forEach((c,i,a)=>phrases.set([codeOf.get(c),a.length,0,255],(j*64+i)*4)));
const SX=3,SY=5; // проб сцены на одну букву
function drawAtlas(){
  // 16×16 ячеек по 64 пикселя, сама буква занимает 36×60
  const c=document.createElement('canvas');c.width=c.height=1024;
  const g=c.getContext('2d',{willReadFrequently:true});
  g.fillStyle='#000';g.fillRect(0,0,1024,1024);
  g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';
  g.font='800 56px Consolas,Menlo,"DejaVu Sans Mono",ui-monospace,monospace';
  glyphs.forEach((ch,i)=>{
    g.save();g.translate(i%16*64+32,floor(i/16)*64+33);g.scale(min(1,37/max(1,g.measureText(ch).width)),1);
    g.fillText(ch==='♥'?'♥\uFE0E':ch,0,0);g.restore(); // FE0E: сердце буквой, а не эмодзи
  });
  // очертания знаков: по ним подбирается «/», «(», «_» вдоль края
  const shapes=[...EDGES].map(ch=>{
    const i=codeOf.get(ch),d=g.getImageData(i%16*64+14,floor(i/16)*64+2,36,60).data,s=new Float32Array(SX*SY);
    for(let y=0;y<60;y++)for(let x=0;x<36;x++)s[floor(y/12)*SX+floor(x/12)]+=d[(y*36+x)*4]/255/144;
    const m=s.reduce((a,b)=>a+b)/s.length;let l=0;for(let k=0;k<s.length;k++){s[k]-=m;l+=s[k]*s[k]}
    l=sqrt(l)||1;return {i,s:s.map(v=>v/l)};
  });
  return {c,shapes};
}

/* ---------- падающие лепестки ---------- */
// Каждый — изогнутый лоскут со своим размером, скоростью и осью вращения.
// Сначала те, что летят за букетами, потом те, что перед ними.
const BEHIND=130,AHEAD=34,EACH=4*6*6,loose=[];
(()=>{
  const kinds=['pinkTulip','redRose','pinkPeony','pinkMum','whiteRose','violetTulip'].map(k=>paint(C_[k])),nu=4,nv=6;seed=11;
  for(let q=0;q<BEHIND+AHEAD;q++){
    const [edge,body,deep]=kinds[floor(rnd()*kinds.length)],twist=.5*(rnd()-.5),cup=.2+.14*rnd(),axis=norm([rnd()-.5,rnd()-.5,rnd()-.5]);
    const a=[(q*.7549+.05*rnd())%1,(q*.5698+.05*rnd())%1,.03+.046*pow(rnd(),1.7),.75+.6*rnd()],b=[...axis.map(x=>x*(1.3+1.3*rnd())*(rnd()<.5?-1:1)),rnd()*2*PI];
    const f=(u,v)=>{const w=.43*pow(sin(PI*(.07+.85*pow(v,.85))),.8),t=twist*(v-.5);
      return [w*u,(v-.5)*(1-.1*u*u),cup*u*u-.5*cup*pow(2*v-1,2)+t*u]};
    const put=(u,v)=>{
      const e=.02,n=norm(cross(f(u+e,v).map((x,k)=>x-f(u-e,v)[k]),f(u,min(1,v+e)).map((x,k)=>x-f(u,max(0,v-e))[k])));
      const c=mix(mix(deep,body,smooth(0,.4,v)),edge,.75*max(u*u*smooth(.2,.6,v),smooth(.8,1,v)));
      loose.push(...f(u,v),...n,...c,...a,...b);
    };
    for(let y=0;y<nv;y++)for(let x=0;x<nu;x++)for(const [i,j] of [[0,0],[1,0],[0,1],[1,0],[1,1],[0,1]])put((x+i)/nu*2-1,(y+j)/nv);
  }
})();

/* ---------- WebGL ---------- */
let sharp=null;
function program(vs,fs){
  const p=gl.createProgram();
  const head=(sharp?'#extension GL_EXT_shader_texture_lod:enable\n#define PICK(t,u,l) texture2DLodEXT(t,u,l)\n':'#define PICK(t,u,l) texture2D(t,u)\n')+'precision highp float;';
  for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,head+fs]]){
    const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);
    if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)&&!gl.isContextLost())console.error(gl.getShaderInfoLog(o));
    gl.attachShader(p,o);
  }
  ['q','p','n','w','m'].forEach((n,i)=>gl.bindAttribLocation(p,i,n));
  gl.linkProgram(p);
  const u={};for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name;u[n.replace('[0]','')]=gl.getUniformLocation(p,n)}
  return {p,u,a:n=>gl.getAttribLocation(p,n)};
}
// буква gi в клетке: q — место внутри клетки, cell — высота клетки в пикселях
const LETTER=`
    uniform sampler2D atlas;uniform float cell,asp;
    vec3 letter(vec3 f,vec3 b,float gi,vec2 q){
      q.y=1.-q.y;
      float k=PICK(atlas,(vec2(mod(gi,16.),floor(gi/16.))*64.+vec2(14.,2.)+q*vec2(36.,60.))/1024.,max(0.,log2(60./cell))).r;
      // пока клетка мельче буквы, видна просто цветная плитка
      float near=smoothstep(2.,4.6,cell*asp),seam=smoothstep(0.,.11,min(min(q.x,1.-q.x)*asp,min(q.y,1.-q.y)));
      float big=smoothstep(5.,11.,cell*asp);b*=1.-.28*big;f*=1.+.2*big; // вблизи буквы контрастнее
      return min(mix(b,f,mix(.62,k,near))*mix(.97,mix(.68,1.,seam),near),1.);
    }`;
const BOX=`attribute vec2 q;uniform vec4 box;uniform vec3 view;varying vec2 U;void main(){U=q;gl_Position=vec4((box.xy+q*box.zw)*view.x+view.yz,0.,1.);}`;
let scene,show,petals,fall,halo,nearest,average,ink,bright,smear,words3,loop,glow;
let storeV,storeI,sentN=0,sentM=0,looseBuf,quadBuf,wordBuf,wordIdx,loopBuf,atlasTex,wordTex,fallTex,fallFbo,heartTex,atlas;
function texture(f=gl.LINEAR){
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,f],[gl.TEXTURE_MAG_FILTER,f],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  return t;
}
const smoothTex=()=>{gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)};
const buffer=(data,type=gl.ARRAY_BUFFER)=>{const b=gl.createBuffer();gl.bindBuffer(type,b);gl.bufferData(type,data,gl.STATIC_DRAW);return b};
// картинка, в которую можно рисовать
function shot(w,h,filter,depth){
  const t=texture(filter),f=gl.createFramebuffer();let z=null;
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
  if(depth){z=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,z);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,z)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);return {t,f,z,w,h};
}
const drop=o=>{if(o&&o.t){gl.deleteTexture(o.t);gl.deleteFramebuffer(o.f);o.z&&gl.deleteRenderbuffer(o.z)}};
function setup(){
  gl.getExtension('OES_element_index_uint');sharp=gl.getExtension('EXT_shader_texture_lod');
  scene=program(`
    attribute vec3 p;attribute vec4 n,w,m;
    uniform mat3 basis;uniform vec3 at,pal[4],leaf[4],fit;uniform vec4 rot,hull;uniform vec2 view;uniform float T,air,id,born,top;
    varying vec3 N,C,E,O;varying vec2 M;varying float Z;
    vec3 R(vec3 v){float x=v.x*rot.x+v.z*rot.y,z=v.z*rot.x-v.x*rot.y;return vec3(x,v.y*rot.z-z*rot.w,v.y*rot.w+z*rot.z);}
    // всё, что ниже края бумаги, прижато внутрь неё; выше края цветы свободно свешиваются
    vec3 tuck(vec3 q){
      float h=max(0.,q.y+.95);vec2 r=vec2(hull.x+hull.y*h,hull.x+(q.z>0.?hull.z:hull.w)*h);
      float k=length(q.xz/r);if(k<.6)return q;
      float c=q.x/r.x/k,a=abs(c),g=1.-a*a,t=top;
      if(top<-5.)t=q.z>0.?-.52+.49*a/(1.-.677*a)+max(.14*c*g,.075-.1*c*g):1.075-.24*g;
      t+=.03;float lim=1.-.05/r.y,soft=lim*.75,to=k<soft?k:soft+(lim-soft)*(1.-exp(-(k-soft)/(lim-soft)));
      q.xz*=1.+(to/k-1.)*(1.-smoothstep(t,t+.1,q.y));return q;
    }
    void main(){
      vec3 a=at+basis*p;bool tape=id==${RIBBON}.,paper=id==${PAPER}.;
      if(!tape&&!paper)a=tuck(a);
      O=a;
      // букет распускается из узла: бумага, зелень, цветы, веточки, лента
      float e=clamp((T-born-m.w)/1.2,0.,1.)-1.;e=1.+e*e*(2.2*e+1.2);
      a=mix(tape?vec3(0.,a.y,a.z*.6):vec3(0.,-.95,0.),a,e);
      float up=max(0.,a.y+.95),h=up*up;
      if(tape){float d=max(0.,-1.-p.y);a.xz+=d*vec2(.05*sin(air*1.7+p.y*4.),.08*sin(air*1.3+p.y*5.+p.x*3.));}
      else if(!paper)a.xz+=.006*up*vec2(sin(air*1.9+at.x*7.+at.y*3.),cos(air*1.6+at.z*9.));
      // лёгкий ветер качает верх букета
      a.x+=.0045*h*sin(air*1.1+a.x*1.3);a.z+=.004*h*sin(air*.9+a.x*1.7+1.);
      a.y-=fit.x;a*=fit.y;
      vec3 q=R(a);N=R(basis*n.xyz);M=m.xy;Z=q.z;E=vec3(0.,0.,7.)-q;
      vec4 k=w*1.5;C=m.z>.5?leaf[0]*k.x+leaf[1]*k.y+leaf[2]*k.z:pal[0]*k.x+pal[1]*k.y+pal[2]*k.z+pal[3]*k.w;
      float d=7.-q.z;
      gl_Position=vec4(q.x*view.x*7.,q.y*view.y*7.,(d-7.)/3.*d,d);
    }`,`
    varying vec3 N,C,E,O;varying vec2 M;varying float Z;uniform float pass,mark,pattern;uniform vec3 pal[4];
    void main(){
      if(pass>.5){ // второй проход: номер материала и глубина в двух байтах
        float d=clamp((Z+2.)/4.,0.,.9999)*255.;
        gl_FragColor=vec4((mark+1.)/255.,floor(d)/255.,fract(d),1.);return;
      }
      vec3 n=normalize(N),e=normalize(E),c=C;bool paper=mark==${PAPER}.,inner=dot(n,e)>0.;if(!inner)n=-n;
      if(paper&&pattern>.5&&!inner){ // узор на бумаге: полоски, горошек, клетка, строчки
        float a=atan(O.z,O.x)/6.2832,y=O.y,k=0.;
        if(pattern<1.5)k=smoothstep(.1,.3,sin(a*6.2832*26.));
        else if(pattern<2.5){vec2 g=vec2(a*22.,y*5.2);g.x+=.5*mod(floor(g.y),2.);k=1.-smoothstep(.2,.27,length(fract(g)-.5));}
        else if(pattern<3.5)k=.5*(step(.5,fract(a*20.))+step(.5,fract(y*5.)));
        else if(pattern<4.5)k=step(.45,fract(y*13.))*step(.18,fract(a*17.+floor(y*13.)*.37));
        else k=1.-smoothstep(.03,.06,abs(abs(y+.72+.09*sin(a*6.2832*7.))-.13)); // роспись по вазе
        c=mix(c,pal[3]*max(c.r,max(c.g,c.b)),k*.72);
      }
      vec3 l=normalize(vec3(-.56,.6,.56));
      float k=dot(n,l),d=max(0.,(k+.22)/1.22);
      // солнце ложится косыми полосами, тонкие лепестки чуть просвечивают
      vec3 P=vec3(0.,0.,7.)-E;
      float sun=smoothstep(-.5,.45,sin((P.x*1.5+P.y*1.15-P.z*.5)*2.3+.4)+.5);
      float s=pow(max(0.,dot(n,normalize(l+e))),28.);
      c*=vec3(.29,.285,.31)+vec3(1.,.98,.94)*d+vec3(.75,.55,.42)*max(0.,-k)*(paper?0.:M.y)+vec3(.1,.09,.09)*n.z;
      c*=mix(vec3(.86,.81,.82),vec3(1.05,1.02,.99),sun);
      c+=vec3(1.,.95,.88)*s*M.x*(.35+.65*sun);
      if(paper&&inner)c*=M.y;
      gl_FragColor=vec4(c*.66,1.); // запас по яркости, вернём при выборе букв
    }`);
  // лепесток: падает ровно, качается из стороны в сторону и кувыркается
  petals=program(`
    attribute vec3 p,n,c;attribute vec4 a,b;
    uniform vec4 toClip;uniform vec2 area,shift;uniform vec3 burst;uniform float time,s,born,past,dusk;varying vec3 N,C;
    vec3 turn(vec3 v,vec3 k,float t){return v*cos(t)+cross(k,v)*sin(t)+k*dot(k,v)*(1.-cos(t));}
    void main(){
      // место в своём слое; ушедший за край возвращается с другой стороны
      vec2 o=(fract(a.xy+shift-vec2(0.,time*.075*a.w/area.y))-.5)*2.*area*s;
      o.x+=1.1*a.z*s*sin(time*(.8+.6*fract(a.y*7.3))+b.w);o*=1.+4.*past*past;
      // сначала все лепестки в коробке, потом разлетаются по местам
      float go=clamp(burst.z*1.5-.5*fract(a.y*5.3),0.,1.);go=1.-pow(1.-go,3.);o=mix(burst.xy,o,go);
      float t=length(b.xyz);vec3 k=b.xyz/t;
      N=turn(n,k,t*time+b.w);C=c*dusk;
      gl_Position=vec4((o+turn(p,k,t*time+b.w).xy*a.z*s*born*go)*toClip.xy+toClip.zw,0.,1.);
    }`,`
    varying vec3 N,C;
    void main(){
      vec3 n=normalize(N);if(n.z<0.)n=-n;
      float k=dot(n,normalize(vec3(-.56,.6,.56))),d=max(0.,(k+.25)/1.25);
      vec3 c=C*(vec3(.5,.44,.44)+vec3(.86,.83,.79)*d+vec3(.5,.38,.32)*max(0.,-k));
      gl_FragColor=vec4(min(c*vec3(1.,.93,.88),1.),1.);
    }`);
  fall=program(BOX,`varying vec2 U;uniform sampler2D img;uniform vec2 grid,texel;uniform float side,alpha;${LETTER}
    void main(){
      vec2 g=U*grid,c=floor(g);vec4 k=texture2D(img,(c+.5)*texel+vec2(side,0.));
      if(k.a<.45)discard;
      vec3 f=k.rgb/k.a;gl_FragColor=vec4(letter(f*1.12,f*.68,mod(c.x+(grid.y-c.y)*5.,${FALL.length}.),fract(g)),1.)*alpha;
    }`);
  show=program(BOX,`varying vec2 U;uniform sampler2D fgs,bgs;uniform vec2 grid;uniform float time,alpha,light,melt;${LETTER}
    float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){
      vec2 g=U*grid,c=floor(g),uv=(c+.5)/grid;float a=h(c);vec4 b=texture2D(bgs,uv);if(b.a<.5||a<melt)discard;
      vec4 f=texture2D(fgs,uv);float live=step(.001,time);
      // пробегающий блик и редкие искры
      float sheen=.24*exp(-pow(fract(time*.12)*3.2-.9-uv.x*.7-(1.-uv.y)*.7+(a-.5)*.1,2.)*90.)*live;
      float tw=pow(max(0.,sin(time*(1.+h(c+3.1)*1.6)+a*40.)),60.)*step(.972,h(c+7.3))*live;
      gl_FragColor=vec4(letter(f.rgb*(1.+sheen)+tw*.6,b.rgb*(1.+sheen)+tw*.35,floor(f.a*255.+.5),fract(g))*light,1.)*alpha;
    }`);
  // --- буквы выбираются на видеокарте, по одной точке на клетку ---
  const FLAT='attribute vec2 q;void main(){gl_Position=vec4(q*2.-1.,0.,1.);}';
  // ближайшая к зрителю точка клетки: материал и глубина
  nearest=program(FLAT,`uniform sampler2D t0;uniform vec2 grid;
    void main(){
      vec2 c=floor(gl_FragCoord.xy);float best=-1.,n=0.;vec3 k=vec3(0.);
      for(int j=0;j<${SY};j++)for(int i=0;i<${SX};i++){
        vec4 v=texture2D(t0,(c+(vec2(float(i),float(j))+.5)/vec2(${SX}.,${SY}.))/grid);
        float d=v.g*255.+v.b;if(v.a>.5){n+=1.;if(d>best){best=d;k=v.rgb;}}
      }
      gl_FragColor=n<6.?vec4(0.):vec4(k,1.);
    }`);
  // средний цвет клетки
  average=program(FLAT,`uniform sampler2D t0;uniform vec2 grid;
    void main(){
      vec2 c=floor(gl_FragCoord.xy);vec4 k=vec4(0.);
      for(int j=0;j<${SY};j++)for(int i=0;i<${SX};i++)k+=texture2D(t0,(c+(vec2(float(i),float(j))+.5)/vec2(${SX}.,${SY}.))/grid);
      gl_FragColor=k.a<6.?vec4(0.):vec4(k.rgb/k.a,1.);
    }`);
  atlas=atlas||drawAtlas();
  const f=v=>v.toFixed(4),four=(a,i)=>'vec4('+[0,1,2,3].map(k=>f(a[i+k]||0)).join()+')';
  // буква и два её цвета: side=0 — сама буква, side=1 — фон под ней
  ink=program(FLAT,`uniform sampler2D t0,t1,t2,t3;uniform vec2 grid;uniform float R,side;
    float deep(vec4 k){return k.r<.002?-1.2:(k.g*255.+k.b)/255.*4.-2.;}
    float Z(vec2 o){return deep(texture2D(t1,(gl_FragCoord.xy+o)/grid));}
    float lum(vec3 c){return dot(c,vec3(.3,.59,.11));}
    vec3 warm;
    vec3 tint(vec3 v){float l=lum(v);return max(vec3(0.),l+(v-l)*1.22)*warm;} // тени теплеют, а не сереют
    vec3 show(vec3 v,float m){ // мягкое ограничение яркости, чтобы белое не выгорало
      v*=m;float p=max(max(v.r,v.g),max(v.b,1e-4));return v*1.05*(1.-exp(-1.5*p))/p;
    }
    void main(){
      vec4 me=texture2D(t1,gl_FragCoord.xy/grid);
      if(me.a<.5){gl_FragColor=vec4(0.);return;}
      vec2 cell=floor(gl_FragCoord.xy);
      float id=floor(me.r*255.+.5)-1.,z=deep(me);
      // мягкая тень в углублениях, тёмный контур у края и резкость
      float over=max(max(Z(vec2(1.,0.)),Z(vec2(-1.,0.))),max(Z(vec2(0.,1.)),Z(vec2(0.,-1.))));
      float line=abs(id-${SPRAY}.)<.5?0.:smoothstep(.03,.17,over-z);
      float f1=0.,f2=0.,wide=0.,sum=0.,round=0.;
      for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
        vec2 o=vec2(float(i),float(j));f1+=Z(o)/9.;f2+=Z(o*2.)/9.;round+=lum(texture2D(t2,(gl_FragCoord.xy+o)/grid).rgb)*.1687;
      }
      for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
        vec2 o=vec2(float(i),float(j));float w=(1.-abs(o.x)*.33)*(1.-abs(o.y)*.33);
        wide+=w*Z(floor(o*.65*R+.5));sum+=w;
      }
      vec3 base=texture2D(t2,gl_FragCoord.xy/grid).rgb*1.518;
      float k=(1.-.5*smoothstep(.015,.4,wide/sum-z))*(1.-.42*smoothstep(.002,.035,f1-z))*(1.-.38*smoothstep(.004,.09,f2-z))
        *(1.-.6*line)*clamp(1.+.85*(1.-round/max(lum(base),.02)),.62,1.45);
      warm=vec3(pow(k,.72),k,pow(k,.9));
      // буква из фразы этого цветка
      float len=floor(texture2D(t3,vec2(.5,id+.5)/vec2(64.,${ROWS}.)).g*255.+.5),x=mod(cell.x+(grid.y-1.-cell.y)*(mod(len,5.)<.5?3.:5.),len);
      float gi=floor(texture2D(t3,vec2(x+.5,id+.5)/vec2(64.,${ROWS}.)).r*255.+.5);
      vec3 fg=show(tint(base),1.6),bg=fg*(gi==${codeOf.get(' ')}.?.78:.64);
      // если внутри клетки проходит край, ставим знак по форме этого края
      vec3 c[15];float s[15];float lo=9.,hi=-1.;
      for(int j=0;j<5;j++)for(int i=0;i<3;i++){
        c[j*3+i]=texture2D(t0,(cell+(vec2(float(i),float(4-j))+.5)/vec2(3.,5.))/grid).rgb*1.518;
        s[j*3+i]=lum(c[j*3+i]);lo=min(lo,s[j*3+i]);hi=max(hi,s[j*3+i]);
      }
      if(hi-lo>max(.2,.52*hi)){
        vec3 A=vec3(0.),B=vec3(0.);float a=0.,b=0.,m=0.;
        for(int q=0;q<15;q++){
          float e=(s[q]-lo)/(hi-lo);A+=c[q]*e*e;B+=c[q]*(1.-e)*(1.-e);a+=e*e;b+=(1.-e)*(1.-e);m+=e/15.;s[q]=e;
        }
        vec4 s0=vec4(s[0],s[1],s[2],s[3])-m,s1=vec4(s[4],s[5],s[6],s[7])-m,s2=vec4(s[8],s[9],s[10],s[11])-m,s3=vec4(s[12],s[13],s[14],m)-m;
        float win=-9.,v;
        ${atlas.shapes.map(q=>`v=dot(s0,${four(q.s,0)})+dot(s1,${four(q.s,4)})+dot(s2,${four(q.s,8)})+dot(s3,${four(q.s,12)});if(v>win){win=v;gi=${q.i}.;}`).join('\n        ')}
        fg=show(tint(A/a),1.52);bg=show(tint(.6*B/b+.4*base),1.1);
      }
      gl_FragColor=side<.5?vec4(fg,gi/255.):vec4(bg,1.);
    }`);
  // свечение: яркие места, размытые в половинном размере
  bright=program(FLAT,`uniform sampler2D t0,t1;uniform vec2 grid;
    void main(){vec2 u=gl_FragCoord.xy/grid;vec3 c=texture2D(t0,u).rgb;gl_FragColor=vec4(c*max(0.,(max(c.r,max(c.g,c.b))-.86)/.14)*texture2D(t1,u).a,1.);}`);
  smear=program(FLAT,`uniform sampler2D t0;uniform vec2 grid,step;
    void main(){vec3 k=vec3(0.);float w=0.;for(int i=-7;i<=7;i++){float x=float(i),g=exp(-x*x/18.);k+=g*texture2D(t0,(gl_FragCoord.xy+step*x)/grid).rgb;w+=g;}gl_FragColor=vec4(k/w,1.);}`);
  halo=program(BOX,`varying vec2 U;uniform sampler2D img;uniform float alpha;
    void main(){vec2 e=smoothstep(0.,.08,U)*smoothstep(0.,.08,1.-U);gl_FragColor=vec4(texture2D(img,U).rgb*vec3(.25,.2,.18)*alpha*e.x*e.y,0.);}`);
  glow=program(BOX,`varying vec2 U;uniform vec3 tint;void main(){float k=max(0.,1.-length(U*2.-1.));gl_FragColor=vec4(tint*k*k,0.);}`);
  // --- сердце: полоски слов на поверхности и тёмное тело под ними ---
  const TURN=`uniform vec4 rot,put;uniform float tilt;
    vec3 R(vec3 v){float x=v.x*rot.x+v.z*rot.y,z=v.z*rot.x-v.x*rot.y,y=v.y*rot.z-z*rot.w;return vec3(x*cos(tilt)-y*sin(tilt),x*sin(tilt)+y*cos(tilt),v.y*rot.w+z*rot.z);}
    vec4 lens(vec3 q){float d=(4.6-q.z)/4.6;return vec4(put.xy*d+q.xy*put.zw,-q.z*.3*d,d);}`;
  words3=program(`
    attribute vec3 p,n,d,off,c,k;uniform float T,side;varying vec4 S;varying vec2 V;${TURN}
    void main(){
      float e=1.-pow(1.-clamp((T-k.z)/2.,0.,1.),4.);
      vec3 q=R(p+d+off*(1.-e)),m=R(n),o=R(p);
      float face=dot(m,normalize(vec3(-o.xy,4.6-o.z)))*side;
      float light=max(0.,dot(m,vec3(-.3,.42,.86)));
      S=vec4(side>0.?c*1.08:c*.62,(side>0.?min(1.,.66+.6*light):.24)*clamp(face*6.,0.,1.)*min(1.,e*1.6));V=k.xy;
      gl_Position=face<.02?vec4(9.,9.,9.,1.):lens(q);
    }`,`varying vec4 S;varying vec2 V;uniform sampler2D img;uniform float alpha;
    void main(){float a=texture2D(img,V).a*S.a*alpha;if(a<.01)discard;gl_FragColor=vec4(S.rgb*a,a);}`);
  // --- гирлянда, на которой держатся букеты: две нити из букв обвивают друг друга, между ними огоньки ---
  // m: место на круге, вид (−1 и 1 — нити, 2 — огонёк, 3 — пылинка), буква спереди, буква сзади
  // n: сдвиг поперёк и вдоль, размер, своя фаза
  loop=program(`attribute vec2 q;attribute vec4 m,n;uniform vec4 oval;uniform vec3 view;uniform vec2 px;uniform float spin,time,size,arc[33];varying vec2 V;varying vec4 S;varying float K;
    vec2 line(float a,float side){
      float u=cos(a),s=1./(1.+.45*(1.-u)),z=pow(s,.7)*size;
      vec2 t=normalize(vec2(oval.z*(u*sqrt(s)-.225*sin(a)*sin(a)*s*sqrt(s)),-oval.w*sin(a)));
      return vec2(oval.z*sin(a)*sqrt(s),oval.w*u)+vec2(t.y,-t.x)*z*side*.17*sin((a-spin)*10.);
    }
    void main(){
      float f=fract(m.x+spin/6.28318),g=(f<.5?f:1.-f)*64.,i=min(floor(g),31.);int j=int(i);
      float b=mix(arc[j],arc[j+1],g-i),a=f<.5?b:-b,u=cos(a),s=1./(1.+.45*(1.-u)),z=pow(s,.7)*size;
      float lamp=step(1.5,m.y),side=lamp>.5?(m.y>2.5?0.:sign(n.x)):m.y;
      vec2 p=line(a,side),t=normalize(line(a+.004,side)-p)*(u<0.?-1.:1.),o=vec2(t.y,-t.x);
      // вокруг нитей медленно кружит золотая пыль
      if(m.y>2.5)p+=z*(o*n.x+t*n.y)+z*.05*vec2(sin(time*.7+n.w),cos(time*.6+n.w*1.7));
      vec2 c=(q-.5)*n.z*z;p+=lamp>.5?c*2.:t*c.x*.6-o*c.y;
      float over=.5+.5*side*cos((a-spin)*10.),far=mix(.4,1.,.5+.5*u);
      float beat=.55+.45*sin(time*(.8+.5*fract(n.w*3.7))+n.w);
      K=m.y;S=vec4(mix(vec3(1.,.66,.3),vec3(1.,.9,.68),lamp>.5?fract(n.w*1.3):over),far*(lamp>.5?beat:mix(.62,1.,over)));
      float gi=u>0.?m.z:m.w;if(lamp<.5&&gi==HEARTS)S.rgb=vec3(1.,.3,.26);
      V=lamp>.5?q*2.-1.:(vec2(mod(gi,16.),floor(gi/16.))*64.+vec2(14.,2.)+q*vec2(36.,60.))/1024.;
      gl_Position=vec4(((oval.xy+p)*px*vec2(1.,-1.)+vec2(-1.,1.))*view.x+view.yz,0.,1.);
    }`.replace('HEARTS',codeOf.get('♥')+'.'),`varying vec2 V;varying vec4 S;varying float K;uniform sampler2D img;uniform float alpha;
    void main(){
      if(K>1.5){ // огонёк: яркая середина, мягкое сияние и тонкие лучики
        float d=length(V),k=max(0.,1.-d);vec2 w=abs(V);
        float g=K>2.5?k*k:exp(-d*d*90.)+.2*k*k*k+.4*k*(exp(-w.x*34.)*exp(-w.y*5.)+exp(-w.y*34.)*exp(-w.x*5.));
        gl_FragColor=vec4(mix(S.rgb,vec3(1.,.97,.9),exp(-d*d*60.))*g*S.a*alpha,0.);return;
      }
      float a=texture2D(img,V).r*S.a*alpha;gl_FragColor=vec4(S.rgb*a,a);
    }`);
  storeV=storeI=null;sentN=sentM=0;
  looseBuf=buffer(new Float32Array(loose));quadBuf=buffer(new Float32Array([0,0,1,0,0,1,1,1]));
  loopBuf=gl.createBuffer();
  atlasTex=texture();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas.c);sharp&&smoothTex();
  wordTex=texture(gl.NEAREST);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,64,ROWS,0,gl.RGBA,gl.UNSIGNED_BYTE,phrases);
  fallTex=texture();fallFbo=gl.createFramebuffer();
  if(heart)heartToGpu();
}
// новые детали дописываются на видеокарту по мере постройки
function upload(){
  if(sentN===store.n&&sentM===store.m)return;
  if(!storeV||storeV.size!==store.v.byteLength||storeI.size!==store.i.length){
    storeV&&gl.deleteBuffer(storeV.b);storeI&&gl.deleteBuffer(storeI.b);
    storeV={b:buffer(U8),size:store.v.byteLength};storeI={b:buffer(store.i,gl.ELEMENT_ARRAY_BUFFER),size:store.i.length};
  }else{
    gl.bindBuffer(gl.ARRAY_BUFFER,storeV.b);gl.bufferSubData(gl.ARRAY_BUFFER,sentN*SIZE_V,U8.subarray(sentN*SIZE_V,store.n*SIZE_V));
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,storeI.b);gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,sentM*4,store.i.subarray(sentM,store.m));
  }
  sentN=store.n;sentM=store.m;
}
function attrs(pr,buf,stride,list){
  for(let i=0;i<8;i++)gl.disableVertexAttribArray(i);
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  for(const [n,size,off,type] of list){const l=pr.a(n);if(l<0)continue;gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,size,type||gl.FLOAT,!!type,stride,off)}
}
const quad=pr=>{attrs(pr,quadBuf,8,[['q',2,0]]);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
const bind=(pr,name,t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(pr.u[name],i)};

/* ---------- сердце ---------- */
let heart=null; // слова, вершины и картинка с фразами
function makeHeart(){
  const {PHRASES,COLORS,SIZE}=Heart,big=gl.getParameter(gl.MAX_TEXTURE_SIZE)>=4096?2:1,SH=56*big,wide=2048*big,c=document.createElement('canvas'),g=c.getContext('2d');
  const font=`800 ${37*big}px Nunito,system-ui,"Noto Sans",sans-serif`;g.font=font;
  let x=0,y=0;const spots=PHRASES.map(([t])=>{const w=Math.ceil(g.measureText(t).width)+6*big;if(x+w>wide){x=0;y+=SH}const o={x,y,w,len:w/SH*SIZE};x+=w;return o});
  c.width=wide;c.height=(y+SH>1024*big?2048:1024)*big;g.font=font;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';
  PHRASES.forEach(([t],i)=>g.fillText(t,spots[i].x+spots[i].w/2,spots[i].y+SH/2+1));
  const words=Heart.lay(spots.map(s=>s.len)),v=[],idx=[],colors=COLORS.map(hex);
  words.forEach(w=>{const s=spots[w.id];for(const t of w.strips){
    const b=v.length/18,h=s.len/t.of/2*1.02;
    for(const [a,e] of [[-1,-1],[1,-1],[-1,1],[1,1]])
      v.push(...t.p,...t.n,...[0,1,2].map(i=>t.r[i]*a*h+t.up[i]*e*SIZE/2),...w.off,...colors[w.id%5],(s.x+s.w*(t.i+(a+1)/2)/t.of)/wide,(s.y+SH*(1-(e+1)/2))/c.height,w.delay);
    idx.push(b,b+1,b+2,b+1,b+3,b+2);
  }});
  heart={v:new Float32Array(v),idx:new Uint32Array(idx),c,T:0,yaw:-.5,pitch:.08,vy:0,rest:0,held:false};
  heartToGpu();
}
function heartToGpu(){
  wordBuf=buffer(heart.v);wordIdx=buffer(heart.idx,gl.ELEMENT_ARRAY_BUFFER);
  heartTex=texture();gl.texImage2D(gl.TEXTURE_2D,0,gl.ALPHA,gl.ALPHA,gl.UNSIGNED_BYTE,heart.c);smoothTex();
}
const LEAN=-.12; // сердце чуть наклонено набок
function drawHeart(x,y,s,alpha){
  const h=heart,pr=words3;gl.useProgram(pr.p);
  gl.uniform4f(pr.u.rot,cos(h.yaw),sin(h.yaw),cos(h.pitch),sin(h.pitch));gl.uniform1f(pr.u.tilt,LEAN);
  gl.uniform4f(pr.u.put,(x/W*2-1)*zoom.k+zoom.x,(1-y/H*2)*zoom.k+zoom.y,s/W*2*zoom.k,s/H*2*zoom.k);
  gl.uniform1f(pr.u.T,h.T);gl.uniform1f(pr.u.alpha,alpha);bind(pr,'img',heartTex,0);
  attrs(pr,wordBuf,72,[['p',3,0],['n',3,12],['d',3,24],['off',3,36],['c',3,48],['k',3,60]]);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,wordIdx);
  for(const side of [-1,1]){gl.uniform1f(pr.u.side,side);gl.drawElements(gl.TRIANGLES,h.idx.length,gl.UNSIGNED_INT,0)} // сначала дальняя стенка
}

/* ---------- букет → буквы ---------- */
const VW=2.8,VH=4,NONE=[1,0,0,0,1,0,0,0,1]; // окно вокруг букета в единицах сцены
const items=BOUQUETS.map((b,i)=>({b,i,pos:i,T:calm?9:0,out:-1,due:false,ready:false,shown:false,fg:null,bg:null}));
let slot=null,stage=null; // мелкая сетка для ленты и подробная для раскрытого букета
function grid(cols,rows){
  const o={cols,rows};for(const n of ['color','info'])o[n]=shot(cols*SX,rows*SY,gl.NEAREST,true);
  for(const n of ['deep','mean'])o[n]=shot(cols,rows,gl.NEAREST);return o;
}
// один проход: из картинок src получается картинка o
function run(pr,o,src,set={}){
  gl.bindFramebuffer(gl.FRAMEBUFFER,o.f);gl.viewport(0,0,o.w,o.h);gl.useProgram(pr.p);src.forEach((t,i)=>bind(pr,'t'+i,t,i));
  gl.uniform2f(pr.u.grid,o.w,o.h);
  for(const k in set)Array.isArray(set[k])?gl.uniform2f(pr.u[k],...set[k]):gl.uniform1f(pr.u[k],set[k]);
  quad(pr);
}
const tapeFit=new Float32Array(9);
// Снимает букет под нужным углом и превращает каждую клетку в букву с двумя цветами
function pose(b,fine,g,out,rowUnit,colUnit,T,yaw,pitch,air){
  const s=b.shape,u=scene.u,green=foliage(b,fine),draw=(m,id)=>{gl.uniform1f(u.id,id);gl.uniform1f(u.mark,id);gl.drawElements(gl.TRIANGLES,m.count,gl.UNSIGNED_INT,m.first*4)};
  const sheets=[s.outer,s.inner].map((fn,i)=>fn&&part(b.wrap+i,fine,fn)),tie=s.bow&&part('bow',fine,bow);
  const belt=s.belt&&part('belt'+s.belt,fine,()=>band(...s.belt));
  const seen=b.heads.map(h=>flower(h.kind,fine));
  stand3(s,g,rowUnit,colUnit,T,yaw,pitch,air);gl.uniform3fv(u.leaf,b.leaf);
  [g.color,g.info].forEach((o,pass)=>{
    gl.bindFramebuffer(gl.FRAMEBUFFER,o.f);gl.viewport(0,0,o.w,o.h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(u.pass,pass);
    b.heads.forEach((h,i)=>{gl.uniformMatrix3fv(u.basis,false,h.basis);gl.uniform3f(u.at,...h.c);gl.uniform3fv(u.pal,h.paint);gl.uniform1f(u.born,h.born);draw(seen[i],BLOOM+h.word)});
    gl.uniformMatrix3fv(u.basis,false,NONE);gl.uniform3f(u.at,0,0,0);
    for(const o of green){gl.uniform3fv(u.pal,o.paint);gl.uniform1f(u.born,o.born);draw(o,o.spray?SPRAY:LEAF)}
    gl.uniform1f(u.born,0);gl.uniform1f(u.pattern,b.pattern||0);sheets.forEach((m,i)=>{if(m){gl.uniform3fv(u.pal,b.sheets[i]);draw(m,PAPER)}});gl.uniform1f(u.pattern,0);
    gl.uniform3fv(u.pal,b.tape);gl.uniform1f(u.born,2.6);if(belt)draw(belt,RIBBON);
    if(!tie)return;const [k,x,y,z]=s.bow;tapeFit.fill(0);tapeFit[0]=tapeFit[4]=tapeFit[8]=k;gl.uniformMatrix3fv(u.basis,false,tapeFit);gl.uniform3f(u.at,x,y,z);draw(tie,RIBBON);
  });
  toLetters(g,out,colUnit);
}
// сцена готова к рисованию: поворот, размер, окно
function stand3(s,g,rowUnit,colUnit,T,yaw,pitch,air){
  const u=scene.u,B=gl.BYTE,U=gl.UNSIGNED_BYTE;upload();
  gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);gl.useProgram(scene.p);
  gl.uniform4f(u.rot,cos(yaw),sin(yaw),cos(pitch),sin(pitch));gl.uniform4f(u.hull,...s.hull);gl.uniform1f(u.top,s.top);gl.uniform3f(u.fit,s.mid,s.size,0);
  gl.uniform2f(u.view,2/(g.cols*colUnit),2/(g.rows*rowUnit));gl.uniform1f(u.T,T);gl.uniform1f(u.air,air);
  attrs(scene,storeV.b,SIZE_V,[['p',3,0],['n',4,12,B],['w',4,16,U],['m',4,20,U]]);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,storeI.b);
}
// снимок сцены → буквы
function toLetters(g,out,colUnit){
  gl.disable(gl.DEPTH_TEST);
  const R=max(1.6,.085/colUnit);
  run(nearest,g.deep,[g.info.t]);run(average,g.mean,[g.color.t]);
  run(ink,out.fg,[g.color.t,g.deep.t,g.mean.t,wordTex],{R,side:0});run(ink,out.bg,[g.color.t,g.deep.t,g.mean.t,wordTex],{R,side:1});
  if(out.glow){run(bright,out.glow,[out.fg.t,out.bg.t]);run(smear,out.haze,[out.glow.t],{step:[R*.27,0]});run(smear,out.glow,[out.haze.t],{step:[0,R*.27]})}
  gl.activeTexture(gl.TEXTURE0);
}

/* ---------- коробка ---------- */
// party — сколько секунд коробка открыта; к READY всё собралось и лентой можно управлять
const READY=3.1,ID={PAPER,RIBBON,BLOOM},gift={open:false,yaw:-.42,v:0,fg:null,bg:null,built:false,drawn:false},BOXED={hull:FREE,top:9,mid:-.12,size:1};
// Если в подарке есть вопросы, букеты вылетают за ответы, а сердце и гирлянда появляются в самом конце.
// grand — секунды праздника; без вопросов он идёт вместе с коробкой
// PEEK — страница-создатель показывает в рамке один букет, который сейчас собирают
const PEEK=location.hash==='#peek';
let asked=PEEK,grand=-1,told=false,snap=false;
const festive=()=>Quiz.on?grand:party,locked=()=>party<READY||Quiz.on&&grand<2.5;
function give(n){ // букеты идут по порядку, а садятся на свободные места, которые сейчас спереди
  const wait=items.filter(o=>!o.due),front=q=>cos(belt.a+q*2*PI/N);
  for(let i=0;i<n&&i<wait.length;i++){
    const o=wait[i],best=wait.slice(i).sort((a,b)=>front(b.pos)-front(a.pos))[0];[o.pos,best.pos]=[best.pos,o.pos];
    o.out=calm?99:-.001-.35*i;o.due=true;
  }
}
function camera(){ // пока идут вопросы, лента уступает место открытке
  if(PEEK)return whole(0);
  const tall=H>W;Object.assign(zoom,Quiz.on&&asked&&grand<0?(tall?{K:.86,X:0,Y:.4}:{K:1,X:0,Y:0}):{K:1,X:0,Y:0});
}
let party=0,yard=null; // yard — сетка букв во весь экран, нужна только пока есть коробка
function poseBox(time){
  const u=scene.u,unit=L.gift,[cw,ch]=L.cell,col=cw/(unit*D),list=Gift.parts(party,time);
  stand3(BOXED,yard,ch/(unit*D),col,99,gift.yaw+(calm?0:.16*sin(time*.7)),.34,0);gl.uniform1f(u.born,0);gl.uniform1f(u.pattern,0);
  [yard.color,yard.info].forEach((o,pass)=>{
    gl.bindFramebuffer(gl.FRAMEBUFFER,o.f);gl.viewport(0,0,o.w,o.h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform1f(u.pass,pass);
    for(const q of list){
      gl.uniformMatrix3fv(u.basis,false,q.basis);gl.uniform3f(u.at,...q.at);gl.uniform3fv(u.pal,q.ink);gl.uniform1f(u.id,ID[q.id]);gl.uniform1f(u.mark,ID[q.id]);
      gl.drawElements(gl.TRIANGLES,q.m.count,gl.UNSIGNED_INT,q.m.first*4);
    }
  });
  toLetters(yard,gift,col);gift.drawn=true;
}
const dropYard=()=>{if(yard){Object.values(yard).forEach(drop);drop(gift.fg);drop(gift.bg);yard=null;gift.drawn=false}};
function unwrap(){ // открыть коробку
  if(gift.open)return;gift.open=true;if(calm)party=99;
  cv.style.cursor='';cv.setAttribute('aria-label',TEXT.ring);
}

/* ---------- гирлянда ---------- */
const chain={n:0,arc:new Float32Array(33)};
function string(){ // расставить буквы ровно по длине круга; число букв кратно длине надписи
  const {A,B}=L,M=1024,sum=[0],scale=a=>1/(1+.45*(1-cos(a))),at=a=>[A*sin(a)*sqrt(scale(a)),B*cos(a)];
  for(let i=1;i<=M;i++){const a=i*PI/M,p=at(a),q=at(a-PI/M);sum.push(sum[i-1]+hypot(p[0]-q[0],p[1]-q[1])/pow(scale(a),.7))}
  for(let j=0,i=0;j<=32;j++){while(i<M&&sum[i]<sum[M]*j/32)i++;chain.arc[j]=i*PI/M}
  const high=L.string=max(L.u,68),tall=.155,around=2*sum[M]/high,v=[];
  const add=(...a)=>{for(const [x,y] of [[0,0],[1,0],[0,1],[1,0],[1,1],[0,1]])v.push(x,y,...a)};
  let keep=seed;seed=77;
  [LOVE,[2,0,3,1].map(i=>LOVE[i])].forEach((set,k)=>{
    const text=[...set.join(' ')+' '].map(c=>codeOf.get(c)),len=text.length,n=max(1,round(around/(tall*.64)/len))*len;
    for(let i=0;i<n;i++)add((i+.5)/n,k*2-1,text[i%len],text[(n-1-i)%len],0,0,tall,0);
  });
  const lamps=round(around/.62);for(let i=0;i<lamps;i++)add((i+.3+.4*rnd())/lamps,2,0,0,i%2*2-1,0,.34+.3*rnd(),rnd()*6.28);
  const dust=round(around*26);for(let i=0;i<dust;i++)add(rnd(),3,0,0,.62*(rnd()+rnd()+rnd()-1.5),0,.022+.05*pow(rnd(),3),rnd()*6.28);
  seed=keep;chain.n=v.length/10;gl.bindBuffer(gl.ARRAY_BUFFER,loopBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(v),gl.STATIC_DRAW);
}

/* ---------- раскладка на экране ---------- */
let W,H,D,L={}; // L — где лента и сердце; fu и big — размер, при котором букет или сердце занимают весь экран
const beside=1/1.45,behind=1/1.9; // размер букета сбоку и сзади
function resize(w=innerWidth,h=innerHeight,d=clamp(devicePixelRatio||1,2,3)){
  D=d;W=w;H=h;
  cv.width=round(W*D);cv.height=round(H*D);
  // спереди букеты крупнее, сзади мельче и выше; между ними остаётся место сердцу
  // на узком экране круг не вытягивается вверх, а остаётся круглым
  const u=min(W/8,H/8.7),room=(H-20-1.8*u*(1+behind))/2,A=min((W/2-.84*u)/sqrt(beside),room*3.1),B=min(room,A*.87);
  const y=H/2-.9*u*(1-behind),gap=2*B-1.8*u*(1+behind);
  L={u,A,B,x:W/2,y,hs:min((A*sqrt(beside)-.62*u-2)/1.17,gap/2.3,W/3),fu:min(W/2.5,H/4),big:min(W/2.6,H/2.9)};
  // в круглой раскладке передний ряд поднят: букеты чуть прикрывают низ сердца
  const lift=.64*u*smooth(.8,1,B/(A*.87));L.B-=lift;
  L.hy=y-.9*u*(1-behind)+.13*L.hs+lift;string();
  // подробная сетка: в полный рост буква занимает целое число пикселей экрана
  const px=L.fu*D,ch=max(5,round(px*VH/250)),cw=max(3,round(ch*.62)),fall=max(5,round(px*2.4/165),Math.ceil(cv.width/620));
  L.fall=[max(3,round(fall*.62)),fall];
  for(const o of [slot,stage])if(o)Object.values(o).forEach(drop);
  for(const o of items){drop(o.fg);drop(o.bg);o.shown=o.staged=false}
  stage=grid(Math.ceil(VW*px/cw),Math.ceil(VH*px/ch));stage.row=ch/px;stage.col=cw/px;
  for(const n of ['fg','bg'])stage[n]=shot(stage.cols,stage.rows,gl.NEAREST);
  for(const n of ['glow','haze'])stage[n]=shot(Math.ceil(stage.cols/2),Math.ceil(stage.rows/2),gl.LINEAR);
  const rows=round(clamp(VH*u/1.9,96,150)),row=VH/rows,col=row*.62;
  slot=grid(Math.ceil(VW/col),rows);slot.row=row;slot.col=col;
  for(const o of items){o.fg=shot(slot.cols,rows,gl.NEAREST);o.bg=shot(slot.cols,rows,gl.NEAREST)}
  // коробка: сетка букв во весь экран, чтобы стенкам и крышке было куда лететь
  dropYard();L.cell=[cw,ch];L.gift=min(W/3.1,H/4.1);L.gx=W/2;L.gy=H*.52;
  if(party<READY){
    yard=grid(Math.ceil(cv.width/cw),Math.ceil(2*max(L.gy,H-L.gy)*D/ch));
    for(const n of ['fg','bg'])gift[n]=shot(yard.cols,yard.rows,gl.NEAREST);
  }
  L.gc=Math.ceil(cv.width/L.fall[0]);L.gr=Math.ceil(cv.height/L.fall[1]);
  gl.bindTexture(gl.TEXTURE_2D,fallTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,L.gc*4,L.gr*2,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fallFbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,fallTex,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
}

/* ---------- кадр ---------- */
const TILT=.2,SWAY=.4,BASE=calm?0:.1; // BASE — скорость ленты
const zoom={k:1,x:0,y:0,K:1,X:0,Y:0}; // большие буквы — куда стремимся
const view3={yaw:0,pitch:TILT,vy:0,vp:0,held:false}; // как повёрнут букет, который рассматривают вблизи
const belt={a:0,v:BASE,held:false}; // поворот ленты
let target=-1; // что рассматривают вблизи: номер букета, HEART или −1
let away=0,last=0,t0=0,air=0,phase=0,alive=calm?0:1,lag=16,odd=0,turn=0; // away — насколько растаяло всё остальное
const jobs=Gift.build().concat(()=>{gift.built=true}); // что ещё построить: по одной детали за кадр, чтобы лента не дёргалась
const ready=o=>()=>{new Set(o.b.heads.map(h=>h.kind)).forEach(k=>flower(k));foliage(o.b);o.ready=true};
if(PEEK)jobs.length=0;
else for(const o of items)jobs.push(ready(o));
const fineOf=b=>[...new Set(b.heads.map(h=>h.kind))].map(k=>()=>flower(k,true)).concat(()=>{foliage(b,true);b.fine=true});
if(!PEEK)for(const o of items)jobs.push(...fineOf(o.b));
const whirl=()=>party<READY?-2.4*pow(1-clamp((party-.6)/2.4),3):0; // вылетая из коробки, букеты делают виток
const spotOf=i=>{ // где букет на ленте
  const a=belt.a+whirl()+items[i].pos*2*PI/N,u=cos(a),s=1/(1+.45*(1-u));
  return {x:L.x+L.A*sin(a)*sqrt(s),y:L.y+L.B*u,u:L.u*s,z:u,a};
};
function frame(now){requestAnimationFrame(frame);render(now)}
function render(now,all){ // all — перерисовать все букеты сразу, а не по несколько за кадр
  if(PEEK&&!items[0].due)return;
  if(!t0)t0=last=now;
  const real=(now-last)/1000,dt=min(real,.05),bloom=min(real,.4),time=(now-t0)/1000;last=now;
  lag+=(min(real,.1)*1000-lag)*.05;odd++;
  const begin=performance.now();while(jobs.length&&performance.now()-begin<(target>=0?5:9))jobs.shift()();
  if(gift.open&&party<99)party+=min(real,.1);
  if(yard&&party>=READY)dropYard();
  if(Quiz.on&&!asked&&party>2.1){asked=true;camera();Quiz.start({all:N,give,finale(){grand=calm?99:.8;camera()}})}
  if(grand>=0&&grand<99)grand+=min(real,.1);
  if(!told&&festive()>6.5){told=true;Quiz.over()}
  const stage3=(a,b)=>smooth(a,b,party);
  const step=k=>calm?1:1-exp(-dt*k),close=target>=0&&target<N,v=view3;

  // пока рассматривают букет, лента ждёт, а сам он продолжает поворачиваться
  if(!belt.held){
    const from=close?spotOf(target):null;
    belt.v+=((close?0:BASE)-belt.v)*step(close?7:1.1);belt.a+=belt.v*dt;
    if(from){ // букет не уезжает из-под мышки
      const to=spotOf(target),dx=(to.x-from.x)/W*2,dy=(from.y-to.y)/H*2;
      zoom.X-=dx*zoom.K;zoom.x-=dx*zoom.k;zoom.Y-=dy*zoom.K;zoom.y-=dy*zoom.k;
    }
  }
  for(const a of ['k','x','y'])zoom[a]+=(zoom[a.toUpperCase()]-zoom[a])*step(11);
  const full=target<0?2:(target===HEART?L.big/L.hs:L.fu/spotOf(target).u)-1;away=target<0?0:smooth(1+.12*full,1+.7*full,zoom.k); // к полному росту вокруг уже пусто
  alive+=((calm||v.held?0:1)-alive)*min(1,dt*3);phase+=dt*alive*.6;air+=dt*(calm?0:1);
  if(!v.held){v.yaw+=v.vy*dt;v.pitch=clamp(v.pitch+v.vp*dt,-.2,.9);v.vy*=exp(-dt*2.8);v.vp*=exp(-dt*4)}
  if(target>=0&&zoom.K<1.1){ // отдалили — букет встаёт на своё место в ленте
    v.yaw-=2*PI*round(v.yaw/2/PI);v.yaw-=v.yaw*step(7);v.pitch+=(TILT-v.pitch)*step(7);v.vy=v.vp=0;
    if(zoom.k<1.01&&abs(v.yaw)<.02)leave();
  }

  // где каждый букет и что из них пора перерисовать
  const main=close&&target>=0?items[target]:null;
  for(const o of items){
    const wake=.75+.09*((o.i*7)%N),fly=clamp(Quiz.on?o.out/1.2:(party-wake)/1.2),f=1-pow(1-fly,3);
    if(o.due&&o.ready)o.out+=min(real,.1);
    if(o.ready&&!calm&&(Quiz.on?o.out>.3:party>wake+.3))o.T+=bloom;
    Object.assign(o,spotOf(o.i));o.alpha=o===main?1:1-away;
    if(fly<1){ // летит из коробки на своё место
      o.x=L.gx+(o.x-L.gx)*f;o.y=L.gy+(o.y-L.gy)*f-H*.1*sin(PI*f);o.u*=.12+.88*f;o.alpha=min(1,fly*5);
    }
    o.yaw=.5*sin(o.a)+(calm?0:.3*sin(time*.55+o.i*1.7));
  }
  if(main&&main.ready&&(lag<26||odd%2||!main.staged)){
    pose(main.b,!!main.b.fine,stage,stage,stage.row,stage.col,main.T,v.yaw+main.yaw*(1-away)+(calm?0:SWAY*sin(phase)*away),v.pitch+.03*sin(phase*1.7)*away,air+main.i);main.staged=true;
  }
  let left=all?N-1:lag<20?4:lag<28?3:2;
  const redraw=o=>{left--;pose(o.b,false,slot,o,slot.row,slot.col,o.T,o.yaw,TILT,air+o.i);o.shown=true;o.still=belt.a};
  const wait=items.filter(o=>o!==main&&o.ready&&o.alpha>.01);
  for(const o of wait)if(!o.shown&&left>-2)redraw(o);
  for(let i=0;i<N&&left>0;i++){const o=items[turn=(turn+1)%N];if(wait.includes(o)&&!(calm&&o.still===belt.a))redraw(o)}

  const clip=(x,y,w,h)=>[x/cv.width*2-1,1-(y+h)/cv.height*2,w/cv.width*2,h/cv.height*2];
  // Лепестки — часть сцены. Слои отличаются по размеру вдвое: приближаешься — ближний слой пролетает мимо,
  // а из глубины вырастает следующий; отдаляешься — всё идёт обратно. Слева в картинке дальние, справа ближние.
  const near=target<0?1:clamp(zoom.k*(target===HEART?L.hs/L.big:items[target].u/L.fu),1,2.6),deep=pow(near,.6);
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.clearColor(0,0,0,0);
  const [cw,ch]=L.fall.map(v=>v*near),gc=min(L.gc,Math.ceil(cv.width/cw)),gr=min(L.gr,Math.ceil(cv.height/ch)),unit=L.fu,area=[W/2/unit+.2,H/2/unit+.2];
  gl.bindTexture(gl.TEXTURE_2D,null);gl.bindFramebuffer(gl.FRAMEBUFFER,fallFbo);gl.viewport(0,0,L.gc*4,L.gr*2);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(petals.p);gl.uniform2f(petals.u.area,...area);gl.uniform1f(petals.u.time,calm?20:time+20);gl.uniform3f(petals.u.burst,(L.gx-W/2)/unit,(H/2-L.gy)/unit,clamp((party-.45)/1.7));
  gl.uniform4f(petals.u.toClip,2*unit*D/(gc*cw),2*unit*D/(gr*ch),W*D/(gc*cw)-1,1-H*D/(gr*ch));
  attrs(petals,looseBuf,68,[['p',3,0],['n',3,12],['c',3,24],['a',4,36],['b',4,52]]);
  const crowd=clamp(W*H/unit/unit/27,.5,1);
  for(const [x,first,n,depth,most] of [[0,0,BEHIND,.85,8],[L.gc*2,BEHIND,AHEAD,1.15,4.5]]){
    const k=pow(zoom.k,depth),slide=zoom.k>1.001?(k-1)/(zoom.k-1):depth,size=1.5*k;gl.viewport(x,0,gc*2,gr*2);
    for(let j=floor(Math.log2(size/deep));size/pow(2,j)<most*deep;j--){
      const s=size/pow(2,j),q=s/deep,chance=v=>{const h=sin(j*127.1+v*311.7+first)*43758.5453;return h-floor(h)};
      gl.uniform2f(petals.u.shift,chance(1)+zoom.x*slide*W/2/unit/(2*area[0]*s),chance(2)+zoom.y*slide*H/2/unit/(2*area[1]*s));
      gl.uniform1f(petals.u.s,s);gl.uniform1f(petals.u.born,smooth(.92,1.16,q));gl.uniform1f(petals.u.past,smooth(most*.68,most,q));
      gl.uniform1f(petals.u.dusk,first?1:.6+.4*smooth(1,4,q));gl.drawArrays(gl.TRIANGLES,first*EACH,round(n*crowd)*EACH);
    }
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);

  gl.viewport(0,0,cv.width,cv.height);gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const view=[zoom.k,zoom.x,zoom.y];
  const rain=side=>{
    gl.useProgram(fall.p);bind(fall,'img',fallTex,1);bind(fall,'atlas',atlasTex,0);
    gl.uniform4f(fall.u.box,...clip(0,0,gc*cw,gr*ch));gl.uniform3f(fall.u.view,1,0,0);gl.uniform2f(fall.u.grid,gc,gr);gl.uniform2f(fall.u.texel,.5/L.gc,1/L.gr);
    gl.uniform1f(fall.u.cell,ch);gl.uniform1f(fall.u.asp,cw/ch);gl.uniform1f(fall.u.side,side);gl.uniform1f(fall.u.alpha,1);quad(fall);
  };
  const garland=()=>{
    const e=1-pow(1-clamp((festive()-.9)/1.5),3);if(away>.98||!e)return;
    gl.useProgram(loop.p);bind(loop,'img',atlasTex,0);gl.uniform3f(loop.u.view,...view);gl.uniform2f(loop.u.px,2/W,2/H);
    gl.uniform4f(loop.u.oval,L.gx+(L.x-L.gx)*e,L.gy+(L.y-L.gy)*e,L.A*e,L.B*e);gl.uniform1f(loop.u.size,L.string*(.3+.7*e));gl.uniform1fv(loop.u.arc,chain.arc);
    gl.uniform1f(loop.u.spin,(belt.a+whirl())%(2*PI));gl.uniform1f(loop.u.time,calm?0:time);gl.uniform1f(loop.u.alpha,(1-away)*smooth(.9,1.6,festive()));
    attrs(loop,loopBuf,40,[['q',2,0],['m',4,8],['n',4,24]]);gl.drawArrays(gl.TRIANGLES,0,chain.n);
  };
  const put=o=>{
    const near=o===main&&o.staged,f=near?stage:o,g=near?stage:slot;if(!o.ready||o.alpha<.01||!(near||o.shown))return;
    const w=g.cols*g.col*o.u*D,h=g.rows*g.row*o.u*D,box=clip(o.x*D-w/2,o.y*D-h/2,w,h);
    gl.useProgram(show.p);bind(show,'fgs',f.fg.t,1);bind(show,'bgs',f.bg.t,2);bind(show,'atlas',atlasTex,0);
    gl.uniform4f(show.u.box,...box);gl.uniform3f(show.u.view,...view);gl.uniform2f(show.u.grid,g.cols,g.rows);
    gl.uniform1f(show.u.cell,g.row*o.u*D*zoom.k);gl.uniform1f(show.u.asp,g.col/g.row);gl.uniform1f(show.u.time,calm?0:time+o.i*3);
    gl.uniform1f(show.u.melt,0);gl.uniform1f(show.u.alpha,o.alpha);gl.uniform1f(show.u.light,.62+.38*max(near?away:0,smooth(-1,.5,o.z)));quad(show);
    if(near&&away>0){
      gl.blendFunc(gl.ONE,gl.ONE);gl.useProgram(halo.p);bind(halo,'img',stage.glow.t,0);gl.uniform4f(halo.u.box,...box);gl.uniform3f(halo.u.view,...view);
      gl.uniform1f(halo.u.alpha,away*(calm?1:.88+.12*sin(time*1.1))/max(1,zoom.k*o.u/L.fu*.8));quad(halo);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    }
  };
  const order=[...items].sort((a,b)=>a.z-b.z);
  const shine=(x,y,w,h,k)=>{if(k<.01)return;gl.useProgram(glow.p);gl.blendFunc(gl.ONE,gl.ONE);gl.uniform4f(glow.u.box,...clip((x-w)*D,(y-h)*D,2*w*D,2*h*D));gl.uniform3f(glow.u.view,1,0,0);
    gl.uniform3f(glow.u.tint,k,k*.62,k*.38);quad(glow);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)};
  if(yard&&gift.built){
    const g=L.gift,floor=L.gy+g*.86;
    shine(L.gx,floor,g*2.1,g*.75,.3*(1-stage3(1.2,2.2)));
    if(lag<26||odd%2||!gift.drawn)poseBox(time);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,cv.width,cv.height);gl.enable(gl.BLEND);
    const w=yard.cols*L.cell[0],h=yard.rows*L.cell[1];gl.useProgram(show.p);bind(show,'fgs',gift.fg.t,1);bind(show,'bgs',gift.bg.t,2);bind(show,'atlas',atlasTex,0);
    gl.uniform4f(show.u.box,...clip(L.gx*D-w/2,L.gy*D-h/2,w,h));gl.uniform3f(show.u.view,1,0,0);gl.uniform2f(show.u.grid,yard.cols,yard.rows);
    gl.uniform1f(show.u.cell,L.cell[1]);gl.uniform1f(show.u.asp,L.cell[0]/L.cell[1]);gl.uniform1f(show.u.time,calm?0:time);
    gl.uniform1f(show.u.melt,stage3(1.3,2.4)*1.01);gl.uniform1f(show.u.alpha,smooth(0,.7,calm?9:time));gl.uniform1f(show.u.light,1);quad(show);
    shine(L.gx,L.gy,g*2.6,g*2.6,.95*stage3(.3,.85)*(1-stage3(1.1,2.6)));
  }
  if(!PEEK)rain(0);garland(); // букеты висят перед гирляндой
  for(const o of order)if(o.z<0)put(o);
  if(heart&&festive()>1)beat(dt,time,bloom);
  for(const o of order)if(o.z>=0)put(o);
  if(!PEEK)rain(.5);
  if(snap&&items[0].b.fine&&items[0].staged&&!jobs.length&&zoom.k>zoom.K*.995){snap=false;parent.postMessage({look:portrait(),of:items[0].key},'*')}
}
function portrait(){ // снимок букета без пустых полей
  const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true}),k=min(1,500/cv.height);c.width=cv.width*k;c.height=cv.height*k;g.drawImage(cv,0,0,c.width,c.height);
  const d=g.getImageData(0,0,c.width,c.height).data;let a=c.width,b=c.height,r=0,t=0;
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>90){a=min(a,x);r=max(r,x);b=min(b,y);t=max(t,y)}
  if(r<=a)return c.toDataURL('image/webp',.85);
  const o=document.createElement('canvas'),s=min(1,210/(t-b));o.width=(r-a)*s;o.height=(t-b)*s;o.getContext('2d').drawImage(c,a,b,r-a,t-b,0,0,o.width,o.height);return o.toDataURL('image/webp',.85);
}
// Вся лента с сердцем на прозрачном холсте w×h точек: её кладут на картинку для сторис. На экране при этом ничего не меняется
function still(w,h,d){
  const was=[{...zoom},{...belt},{...view3},target,away,lag,heart.yaw,heart.pitch],c=document.createElement('canvas'),turn=2*PI/N;c.width=w*d;c.height=h*d;
  Object.assign(zoom,{k:1,x:0,y:0,K:1,X:0,Y:0});target=-1;belt.a=round(belt.a/turn)*turn;heart.yaw=.2;heart.pitch=.08; // один букет ровно спереди, сердце лицом
  try{resize(w,h,d);render(last,true);c.getContext('2d').drawImage(cv,0,0)}
  finally{Object.assign(zoom,was[0]);Object.assign(belt,was[1]);Object.assign(view3,was[2]);[,,,target,away,lag,heart.yaw,heart.pitch]=was;resize();render(last,true)}
  return c;
}
function beat(dt,time,bloom){
  const h=heart;h.T+=calm?9:bloom;
  if(!h.held){ // отпустили — докручивается и снова покачивается лицом к зрителю
    h.yaw+=h.vy*dt;h.vy*=exp(-dt*2.2);h.rest+=dt;h.pitch+=(.08-h.pitch)*min(1,dt*.8);
    if(h.rest>1.2&&abs(h.vy)<.3){h.yaw-=2*PI*round(h.yaw/2/PI);h.yaw+=((calm?0:.6*sin(time*.6))-h.yaw)*min(1,dt*1.6)}
  }
  const alpha=target===HEART?1:1-away,e=1-pow(1-clamp((festive()-1)/1.5),3); // вырастает из коробки
  if(alpha>.01)drawHeart(L.x,L.gy+(L.hy-L.gy)*e,L.hs*(.1+.9*e)*(1+(calm?0:.018*pow(max(0,sin(time*2.2)),8))),alpha);
}

/* ---------- управление ---------- */
// Всё — одна картина, которую приближают туда, где мышка или пальцы. Отдалил до конца — снова лента.
function hit(x,y){ // что нарисовано в точке экрана
  x=((x/W*2-1-zoom.x)/zoom.k+1)*W/2;y=(1-(1-y/H*2-zoom.y)/zoom.k)*H/2;
  const near=o=>abs(x-o.x)<1.05*o.u&&abs(y-o.y)<1.8*o.u,by=items.filter(o=>o.ready&&o.x).sort((a,b)=>b.z-a.z);
  const front=by.find(o=>o.z>=0&&near(o));if(front)return front.i;
  if(heart&&hypot(x-L.x,y-L.hy)<L.hs*1.15)return HEART;
  const rear=by.find(near);return rear?rear.i:-1;
}
function aim(i){ // теперь рассматриваем i
  if(i===target)return;
  if(target>=0&&target<N)items[target].shown=items[target].staged=false;
  target=i;Object.assign(view3,{yaw:0,pitch:TILT,vy:0,vp:0,held:false});phase=0;
  if(i>=0&&i<N&&!items[i].b.fine)jobs.unshift(...fineOf(items[i].b));
}
const deepest=()=>target<0?4:target===HEART?L.big*4/L.hs:L.fu*7/items[target].u; // предел приближения
function zoomTo(k,x,y){ // точка под мышкой остаётся на месте
  if(k>zoom.K&&away<.3){const i=hit(x,y);if(i>=0||zoom.K<1.1)aim(i)}
  k=clamp(k,1,deepest());const a=x/W*2-1,b=1-y/H*2,q=k/zoom.K;
  zoom.X=a-(a-zoom.X)*q;zoom.Y=b-(b-zoom.Y)*q;zoom.K=k;pan(0,0);
}
function pan(dx,dy){
  const m=zoom.K-1,lim=m+.6*min(1,m);zoom.X=clamp(zoom.X+dx/W*2,-lim,lim);zoom.Y=clamp(zoom.Y-dy/H*2,-lim,lim);
}
function whole(i){ // показать букет или сердце целиком
  aim(i);const o=i===HEART?{x:L.x,y:L.hy-.13*L.hs,u:L.hs}:spotOf(i);
  zoom.K=max(1.2,(i===HEART?L.big:L.fu)/o.u);zoom.X=-(o.x/W*2-1)*zoom.K;zoom.Y=-(1-o.y/H*2)*zoom.K;pan(0,0);
}
// на телефоне кнопка «назад» тоже отдаляет
function leave(){
  aim(-1);if(history.state&&history.state.inside)history.back();
}
addEventListener('popstate',()=>{if(!locked())zoomTo(1,W/2,H/2)});
function tap(x,y){
  if(zoom.K>1.05)return zoomTo(1,x,y);
  const i=hit(x,y);if(i<0)return;
  if(!(history.state&&history.state.inside))history.pushState({inside:true},''); // адрес не меняем: в нём подарок
  whole(i);
}
function spin(dx,dy,ms){ // пиксели пальца → угол, плюс скорость для разгона
  const k=1000/max(8,ms);
  if(target===HEART){const h=heart,g=pow(zoom.K*L.hs/L.big,-.7),a=dx*.008*g;h.yaw+=a;h.pitch=clamp(h.pitch+dy*.006*g,-.9,.9);h.vy+=(clamp(a*k,-7,7)-h.vy)*.4;h.rest=0;return}
  const v=view3,g=pow(max(1,zoom.K*items[target].u/L.fu),-.7),a=dx*.0085*g,b=dy*.006*g;
  v.yaw+=a;v.pitch=clamp(v.pitch+b,-.2,.9);v.vy+=(clamp(a*k,-4.5,4.5)-v.vy)*.4;v.vp+=(clamp(b*k,-3,3)-v.vp)*.4;
}
function roll(x,y,dx,dy,ms){ // лента едет за пальцем в любой точке круга
  const rx=(x-L.x)/L.A,ry=(y-L.y)/L.B,r=rx*rx+ry*ry;
  const a=r>.12?(ry*dx/L.A-rx*dy/L.B)/max(r,.45):dx/L.A;
  belt.a+=a;belt.v+=(clamp(a*1000/max(8,ms),-5,5)-belt.v)*.4;
}
const fingers=new Map();let down=null,span=0,moved=0;
const spread=()=>{const [a,b]=[...fingers.values()];return {d:hypot(a.x-b.x,a.y-b.y),x:(a.x+b.x)/2,y:(a.y+b.y)/2}};
const release=()=>{down=null;view3.held=belt.held=false;if(heart)heart.held=false};
cv.addEventListener('pointerdown',e=>{
  cv.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=e.timeStamp;
  if(fingers.size===1)down={x:e.clientX,y:e.clientY,tap:true};
  else{down&&(down.tap=false);span=spread().d}
});
cv.addEventListener('pointermove',e=>{
  const f=fingers.get(e.pointerId);if(!f)return;
  if(party<READY){ // коробку можно повертеть
    if(down&&hypot(e.clientX-down.x,e.clientY-down.y)>8)down.tap=false;
    if(!gift.open)gift.yaw+=(e.clientX-f.x)*.009;f.x=e.clientX;f.y=e.clientY;return;
  }
  if(fingers.size>=2){
    if(locked()){f.x=e.clientX;f.y=e.clientY;return}
    view3.held=belt.held=false;if(heart)heart.held=false;const o=spread();f.x=e.clientX;f.y=e.clientY;const n=spread();
    pan(n.x-o.x,n.y-o.y);zoomTo(zoom.K*n.d/max(20,span),n.x,n.y);span=max(20,n.d);return;
  }
  if(down&&hypot(e.clientX-down.x,e.clientY-down.y)>8)down.tap=false;
  if(down&&!down.tap){
    const dx=e.clientX-f.x,dy=e.clientY-f.y,ms=e.timeStamp-moved;
    if(zoom.K<1.1){if(!belt.held){aim(-1);belt.held=true;belt.v=0}roll(e.clientX,e.clientY,dx,dy,ms)}
    else if(target<0)pan(dx,dy);
    else{const o=target===HEART?heart:view3;if(!o.held){o.held=true;o.vy=0;view3.vp=0}spin(dx,dy,ms)}
  }
  f.x=e.clientX;f.y=e.clientY;moved=e.timeStamp;
});
cv.addEventListener('pointerup',e=>{
  fingers.delete(e.pointerId);if(fingers.size)return;
  if(e.timeStamp-moved>90){ // палец остановился — без разгона
    if(view3.held)view3.vy=view3.vp=0;if(belt.held)belt.v=0;if(heart&&heart.held)heart.vy=0;
  }
  const t=down&&down.tap;release();if(t){if(party<READY)unwrap();else if(!locked())tap(e.clientX,e.clientY)}
});
for(const n of ['pointercancel','pointerleave'])cv.addEventListener(n,e=>{fingers.delete(e.pointerId);if(!fingers.size)release()});
cv.addEventListener('wheel',e=>{
  e.preventDefault();if(locked())return;const line=e.deltaMode?30:1,dx=e.deltaX*line,dy=e.deltaY*line;
  if(abs(dx)>abs(dy)){if(zoom.K<1.1)belt.v=clamp(belt.v+dx*.006,-4,4);return} // вбок — крутить ленту
  zoomTo(zoom.K*exp(-clamp(dy,-120,120)*(e.ctrlKey?.012:.0035)),e.clientX,e.clientY); // ctrl — щипок на тачпаде
},{passive:false});
cv.addEventListener('keydown',e=>{
  if(party<READY){if(e.key==='Enter'||e.key===' '){e.preventDefault();unwrap()}return}
  if(locked())return;
  const far=zoom.K<1.1,centre=target<0?[W/2,H/2]:(o=>[((o.x/W*2-1)*zoom.K+zoom.X+1)*W/2,(1-(1-o.y/H*2)*zoom.K-zoom.Y)*H/2])(target===HEART?{x:L.x,y:L.hy}:spotOf(target));
  const front=()=>[...items].sort((a,b)=>b.z-a.z)[0].i;
  if(e.key==='Escape')zoomTo(1,...centre);
  else if(e.key==='Enter'||e.key===' ')far?whole(front()):zoomTo(1,...centre);
  else if(e.key==='+'||e.key==='=')far?whole(front()):zoomTo(zoom.K*1.4,...centre);
  else if(e.key==='-')zoomTo(zoom.K/1.4,...centre);
  else if(/^Arrow/.test(e.key)){
    const [x,y]={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(far)belt.v=clamp(belt.v+1.1*(x||y),-3,3);else if(target===HEART)heart.vy+=2.5*x;else{view3.vy+=1.6*x;view3.vp+=1.6*y}
  }else return;
  e.preventDefault();
});

/* ---------- примерка букета для страницы-создателя ---------- */
if(PEEK){
  party=99;Quiz.on=true;
  addEventListener('message',e=>{
    if(e.source!==parent||!e.data||!e.data.set)return;
    const [pick]=Card.parseSet([e.data.set]),o=items[0];if(!pick)return;
    o.b=BOUQUETS[0]=dress(compose(pick),pick.form);o.key=e.data.set;o.ready=o.shown=o.staged=false;o.T=9;o.out=99;o.due=true;
    jobs.length=0;jobs.push(ready(o),...fineOf(o.b));snap=true;
  });
  parent.postMessage({hello:true},'*');
}

/* ---------- начало ---------- */
if(gl){
  setup();
  cv.addEventListener('webglcontextlost',e=>e.preventDefault());
  cv.addEventListener('webglcontextrestored',()=>{slot=stage=yard=null;gift.fg=gift.bg=null;for(const o of items)o.fg=o.bg=null;setup();resize()});
  let size='';cv.style.cursor='pointer';
  const fit=()=>{const s=innerWidth+'x'+innerHeight;if(s===size)return;size=s;resize();camera();if(target>=0)whole(target)};
  fit();addEventListener('resize',fit);
  Card.ready.then(()=>requestAnimationFrame(frame)); // сначала имя на открытке, потом коробка
  // сердцу нужен шрифт; ждём его не дольше двух секунд
  const text=Heart.PHRASES.map(p=>p[0]).join('');
  Promise.race([document.fonts.load('800 37px Nunito',text),new Promise(r=>setTimeout(r,2000))]).catch(()=>{}).then(()=>setTimeout(makeHeart,60));
}else document.body.insertAdjacentHTML('beforeend','<p class="sorry">Этот браузер не показывает 3D. Открой страницу в Chrome или Safari.</p>');
