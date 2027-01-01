// Общее для проверок: раздача public/, браузер и Card без браузера. Playwright должен быть установлен (в облачной среде Claude Code он есть).
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),ROOT=path.join(__dirname,'../public');
const TYPE={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
exports.serve=()=>new Promise(r=>{const s=http.createServer((q,a)=>{let p=decodeURIComponent(new URL(q.url,'http://x').pathname);if(p.endsWith('/'))p+='index.html';fs.readFile(path.join(ROOT,p),(e,d)=>{a.writeHead(e?404:200,{'Content-Type':TYPE[path.extname(p)]||'text/plain'});a.end(d)})}).listen(0,()=>r('http://localhost:'+s.address().port))});
exports.browser=base=>chromium.launch({...(base.startsWith('https')&&process.env.HTTPS_PROXY?{proxy:{server:process.env.HTTPS_PROXY}}:{}),args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const src=['words','questions','flowers','short','card'].map(f=>fs.readFileSync(path.join(ROOT,f+'.js'))).join('\n');
const doc={fonts:{load:async()=>{}},createElement:()=>({getContext:()=>({scale(){},measureText:()=>({width:1}),fillText(){},getImageData:()=>({data:[]})})})};
const {Card,QUESTIONS}=new Function('location','document','window',src+';return {Card,QUESTIONS}')({hash:''},doc,{});
const RIGHT={ru:['В кафе у метро','Ты','В парк','Мы сами её придумали','Улыбка','Малыш','Пиццу','Сериалы','В Японию','Летом'],tr:['Kafede','Sen','Parka','Aşkın Olayım','Gülüşün','Bebeğim','Pizza','Dizi','İtalya’ya','Yazın'],en:['At a cafe','You','To the park','Perfect','Your smile','Baby','Pizza','Series','To Japan','In summer']};
const LABEL={ru:'Для Алины',tr:'Canım Zeynep’e',en:'To my dear Olivia'};
exports.demo=l=>({label:LABEL[l],to:'her',lang:l,set:Card.USUAL,quiz:RIGHT[l].map((r,i)=>({ask:QUESTIONS[l][i][0],right:r,wrong:QUESTIONS[l][i].slice(1,3)})),letter:''});
Object.assign(exports,{Card,QUESTIONS,RIGHT});
let bad=0;exports.check=(name,ok,more='')=>{console.log(ok?'ok  ':'FAIL',name,ok?'':more);if(!ok)bad=1};
exports.finish=()=>process.exit(bad);
