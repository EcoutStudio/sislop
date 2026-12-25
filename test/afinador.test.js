import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import worker from '../src/worker.js';
import {detect} from '../public/afinador/pitch.js';
import {instruments,parse,hzOf,match} from '../public/afinador/tunings.js';
const root=new URL('../public/afinador/',import.meta.url);
const cents=(a,b)=>1200*Math.log2(a/b);
// Corda dedilhada sintética: harmônicos com decaimento, leve inarmonicidade, fundamental fraca e ruído de sala.
function pluck(hz,rate,{fundamental=1,noise=.002,stiff=.00002,size=8192}={}){let seed=7;const random=()=>(seed=(seed*16807)%2147483647)/2147483647-.5;const x=new Float32Array(size);for(let i=0;i<size;i++){const t=i/rate+.15;let s=random()*noise*2;for(let k=1;k<=10;k++)s+=(k===1?fundamental:1)*.1/k*Math.exp(-t*k*.8)*Math.sin(2*Math.PI*hz*k*Math.sqrt(1+stiff*k*k)*t+k);x[i]=s;}return x;}
test('acha todas as cordas de todas as afinações com erro menor que 2 cents',()=>{
 for(const rate of [44100,48000])for(const name of new Set(instruments.flatMap(i=>i.tunings.flatMap(t=>t.notes)))){
  const midi=parse(name).midi;for(const off of [-35,-4,0,18])for(const fundamental of [1,.08]){const hz=hzOf(midi+off/100);const found=detect(pluck(hz,rate,{fundamental}),rate);assert.ok(found,`${name} não detectada`);assert.ok(Math.abs(cents(found.hz,hz))<2,`${name} ${off} f${fundamental} ${rate}: ${cents(found.hz,hz).toFixed(2)} cents`);}
 }
});
test('silêncio e ruído não viram nota',()=>{
 assert.equal(detect(new Float32Array(8192),48000),null);
 let seed=3;for(let n=0;n<40;n++)assert.equal(detect(Float32Array.from({length:8192},()=>((seed=(seed*16807)%2147483647)/2147483647-.5)*.2),48000),null);
});
test('escolhe a corda certa, respeita corda fixa e pares oitavados',()=>{
 const guitar=instruments[0].tunings[0].notes.map(parse);assert.deepEqual(guitar.map(n=>Math.round(hzOf(n.midi)*10)/10),[82.4,110,146.8,196,246.9,329.6]);
 assert.equal(match(112,guitar).index,1);assert.ok(match(112,guitar).cents>0);assert.equal(match(112,guitar,440,0).index,0);
 const viola=instruments.find(i=>i.id==='viola').tunings[0].notes.map(parse);const high=match(hzOf(viola[2].midi+12),viola);assert.equal(high.index,2);assert.ok(Math.abs(high.cents)<.01);
 assert.equal(match(442,[]).note.letter,'A');assert.ok(Math.abs(match(432,[],432).cents)<.01);
});
test('subdomínio serve só o afinador',async()=>{
 const asked=[],env={ASSETS:{fetch:async r=>{asked.push(new URL(r.url).pathname);return new Response('ok');}}};
 for(const [input,path] of [['https://afinador.sislop.com.br/','/afinador/index.html'],['https://afinador.sislop.com.br/app.js','/afinador/app.js'],['https://afinador.sislop.com.br/portal','/afinador/portal'],['https://afinador.sislop.com.br/api/public','/afinador/api/public'],['http://127.0.0.1:8787/afinador/','/afinador/index.html']]){const r=await worker.fetch(new Request(input),env);assert.equal(r.status,200);assert.equal(asked.pop(),path);assert.match(r.headers.get('Content-Security-Policy'),/script-src 'self'/);}
 const http=await worker.fetch(new Request('http://afinador.sislop.com.br/'),env);assert.equal(http.headers.get('Location'),'https://afinador.sislop.com.br/');
 const main=await worker.fetch(new Request('https://sislop.com.br/afinador'),env);assert.equal(main.headers.get('Location'),'https://afinador.sislop.com.br/');
});
test('a versão do cache acompanha os arquivos',()=>{
 const sw=readFileSync(new URL('sw.js',root),'utf8'),files=[...sw.match(/FILES=\[(.*?)\]/)[1].matchAll(/'(.*?)'/g)].map(m=>m[1]);
 const hash=createHash('sha256');for(const file of files)hash.update(readFileSync(new URL(file==='./'?'index.html':file,root)));
 const expected='sistom-'+hash.digest('hex').slice(0,10);assert.ok(sw.includes(`VERSION='${expected}'`),`Atualize VERSION em public/afinador/sw.js para ${expected}`);
});
