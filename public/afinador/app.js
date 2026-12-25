import {detect} from './pitch.js';
import {instruments,parse,hzOf,midiOf,match} from './tunings.js';
const $=id=>document.getElementById(id),app=$('app');
const IN_TUNE=4,OUT_OF_TUNE=6,HOLD_MS=450;
const load=(key,fallback)=>{try{return localStorage.getItem('sistom.'+key)??fallback;}catch{return fallback;}};
const save=(key,value)=>{try{localStorage.setItem('sistom.'+key,value);}catch{}};
const standalone=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
const touchDevice=/iPhone|iPad|iPod|Android/.test(navigator.userAgent);
let instrument=instruments.find(i=>i.id===load('instrument'))||instruments[0];
let tuning=instrument.tunings.find(t=>t.name===load('tuning'))||instrument.tunings[0];
let a4=Math.min(450,Math.max(430,Number(load('a4',440))||440));
let strings=[],done=new Set(),locked=-1,active=-1,shown=null,good=false,goodSince=0,lastHeard=0,history=[],trail=[],needle=0,glow=0;
let context,stream,source,analyser,buffer,starting=false,toneUntil=0,lastDetect=0,wake;

const letter=(note)=>note.letter+(note.accidental?`<sup>${note.accidental}</sup>`:'');
function applyTuning(){
 strings=tuning.notes.map(parse);done.clear();locked=-1;clearReading();
 $('instrument-name').textContent=instrument.name;$('tuning-name').textContent=tuning.name;
 $('strings').innerHTML=strings.length?strings.map((note,i)=>`<button class="string" type="button" data-string="${i}">${`<span>${letter(note)}</span>`}</button>`).join(''):'<p class="chromatic">Toque qualquer nota: o SISTOM mostra a mais próxima.</p>';
 $('auto').disabled=!strings.length;paintStrings();
}
function clearReading(){history=[];shown=null;active=-1;good=false;goodSince=0;trail=[];}
function paintStrings(){
 document.querySelectorAll('.string').forEach((element,i)=>{
  element.classList.toggle('active',i===(locked>=0?locked:active));element.classList.toggle('done',done.has(i));element.classList.toggle('locked',i===locked);
  element.setAttribute('aria-pressed',i===locked);element.setAttribute('aria-label',`${strings.length-i}ª corda, ${strings[i].spoken}${done.has(i)?', afinada':''}`);
 });
 $('auto').setAttribute('aria-pressed',locked<0&&strings.length>0);
 $('listen').disabled=!target();
}
const target=()=>locked>=0?strings[locked]:shown?.note||strings[active]||strings[0]||null;
function setText(id,value){const element=$(id);if(element.textContent!==value)element.textContent=value;}
function render(now){
 const quiet=!shown||now-lastHeard>1600;
 const note=shown?.note||(locked>=0?strings[locked]:null);
 setText('note-letter',note?note.letter:'–');setText('note-accidental',note?.accidental||'');
 const index=shown?shown.index:locked;
 setText('note-detail',note?(index>=0?`${note.spoken} · ${strings.length-index}ª corda`:`${note.spoken} · oitava ${note.octave}`):'');
 const pitch=quiet?'idle':good?'good':shown.cents<0?'low':'high';if(app.dataset.pitch!==pitch)app.dataset.pitch=pitch;
 let advice;
 if(now<toneUntil)advice='Tocando a nota';
 else if(quiet)advice=strings.length&&done.size===strings.length?'Tudo afinado':locked>=0?`Toque a ${strings.length-locked}ª corda`:strings.length?'Toque uma corda':'Toque uma nota';
 else if(good)advice='Afinada';
 else{const c=Math.round(Math.abs(shown.cents));const amount=c>=100?`${(c/100).toFixed(1).replace('.',',')} semitons`:`${c} cents`;advice=shown.cents<0?`Grave: aperte (${amount})`:`Aguda: afrouxe (${amount})`;}
 setText('advice',advice);
}
function listenFrame(now){
 if(!analyser||context.state!=='running'||now<toneUntil||now-lastDetect<32)return;
 lastDetect=now;analyser.getFloatTimeDomainData(buffer);
 const found=detect(buffer,context.sampleRate);
 if(!found){if(now-lastHeard>250)history=[];if(now-lastHeard>180)goodSince=0;return;}
 const midi=midiOf(found.hz,a4);
 // Mudança brusca é nota nova: recomeça a média em vez de arrastar o ponteiro.
 if(history.length&&Math.abs(midi-history.at(-1))>.6)history=[];
 history.push(midi);if(history.length>9)history.shift();
 if(history.length<3)return;
 const middle=[...history].sort((a,b)=>a-b)[history.length>>1];
 const result=match(hzOf(middle,a4),strings,a4,locked);
 const fresh=!shown||shown.index!==result.index||shown.note.midi!==result.note.midi||now-lastHeard>600;
 if(fresh){good=false;goodSince=0;trail=[];needle=Math.max(-50,Math.min(50,result.cents));}
 shown=result;active=result.index;lastHeard=now;
 good=Math.abs(result.cents)<=(good?OUT_OF_TUNE:IN_TUNE);
 if(good){goodSince||=now;if(now-goodSince>HOLD_MS&&result.index>=0)done.add(result.index);}
 else{goodSince=0;if(Math.abs(result.cents)>12&&result.index>=0)done.delete(result.index);}
 paintStrings();
}

const canvas=$('meter'),g=canvas.getContext('2d');let width=0,height=0;
function resize(){const ratio=Math.min(3,devicePixelRatio||1);width=canvas.clientWidth;height=canvas.clientHeight;canvas.width=width*ratio;canvas.height=height*ratio;g.setTransform(ratio,0,0,ratio,0,0);}
new ResizeObserver(resize).observe(canvas);
function diamond(x,y,r){g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r*.78,y);g.lineTo(x,y+r);g.lineTo(x-r*.78,y);g.closePath();}
function facets(x,y,r){g.beginPath();g.moveTo(x-r*.78,y);g.lineTo(x-r*.26,y-r*.16);g.lineTo(x+r*.26,y-r*.16);g.lineTo(x+r*.78,y);g.moveTo(x,y-r);g.lineTo(x-r*.26,y-r*.16);g.lineTo(x,y+r);g.lineTo(x+r*.26,y-r*.16);g.lineTo(x,y-r);g.stroke();}
function draw(now,dt){
 g.clearRect(0,0,width,height);if(!width||height<40)return;
 const cx=width/2,r=Math.min(38,height*.17),y=r+22,unit=(width/2-r*.78-14)/50,idle=!shown||now-lastHeard>1600;
 if(!idle)needle+=(Math.max(-50,Math.min(50,shown.cents))-needle)*(1-Math.exp(-dt/70));
 glow+=((good&&!idle?1:0)-glow)*(1-Math.exp(-dt/120));
 const x=cx+needle*unit;
 g.lineCap='round';g.lineJoin='round';
 for(let c=-50;c<=50;c+=10){const tall=c%50===0;g.strokeStyle=c?'#37536a':'#62d6ed';g.lineWidth=1.5;g.beginPath();g.moveTo(cx+c*unit,0);g.lineTo(cx+c*unit,c===0?14:tall?12:7);g.stroke();}
 // A corda: linha central por onde a nota afinada passa.
 g.strokeStyle=glow>.5?'#62d6ed88':'#28465b';g.lineWidth=1.5;g.beginPath();g.moveTo(cx,y+r+8);g.lineTo(cx,height);g.stroke();
 // Rastro da nota em pinceladas, como os traços da capa.
 if(!idle)trail.push([now,needle,good]);trail=trail.filter(p=>now-p[0]<2600);
 const speed=(height-y)/2600;g.lineCap='butt';
 for(const [offset,color,size] of [[-3.5,'#1d5f93',5],[3,'#2a86c4',3.5],[0,'#8be6f6',1.8]]){
  g.strokeStyle=color;g.lineWidth=size;let previous=null;
  for(let i=trail.length-1;i>=0;i-=2){const [t,c]=trail[i],py=y+(now-t)*speed,px=cx+c*unit+offset*(1+Math.sin(t/170+offset)*.5);if(previous&&previous[2]-t<220){g.globalAlpha=Math.max(0,1-(now-t)/2600)*(idle?.35:1);g.beginPath();g.moveTo(previous[0],previous[1]);g.lineTo(px,py);g.stroke();}previous=[px,py,t];}
 }
 g.globalAlpha=1;g.lineCap='round';
 g.setLineDash([4,5]);g.strokeStyle='#5f8299';g.lineWidth=1.5;diamond(cx,y,r+5);g.stroke();g.setLineDash([]);
 if(idle)return;
 g.save();if(glow>.02){g.shadowColor='#41cdff';g.shadowBlur=34*glow;}
 diamond(x,y,r);g.fillStyle=glow>.5?'#62d6ed':'#1b6ba3';g.fill();g.restore();
 g.strokeStyle=glow>.5?'#eafbff':'#8be6f6';g.lineWidth=1.6;diamond(x,y,r);g.stroke();g.globalAlpha=.75;g.lineWidth=1.1;facets(x,y,r);g.globalAlpha=1;
}
let previousFrame=0;
function frame(now){listenFrame(now);const dt=Math.min(100,now-previousFrame);previousFrame=now;if(app.dataset.state==='listening'&&!document.hidden){render(now);draw(now,dt);}requestAnimationFrame(frame);}

const problems={NotAllowedError:'O microfone está bloqueado. Libere em Ajustes do iPhone, na parte do Safari ou deste app, e tente de novo.',NotFoundError:'Nenhum microfone encontrado neste aparelho.',NotReadableError:'Outro app está usando o microfone. Feche-o e tente de novo.'};
const intro=$('start-text').textContent;
function showStart(text){app.dataset.state='start';$('start-text').textContent=text||intro;$('start-button').textContent=text?'Tentar de novo':'Começar a afinar';$('start-button').disabled=false;}
function release(){stream?.getTracks().forEach(track=>{track.onended=null;track.stop();});source?.disconnect();stream=source=null;}
async function start(automatic=false){
 if(starting)return;starting=true;$('start-button').disabled=true;
 try{
  if(!navigator.mediaDevices?.getUserMedia)throw Object.assign(Error(),{name:'Unsupported'});
  if(navigator.audioSession)try{navigator.audioSession.type='play-and-record';}catch{}
  context||=new (window.AudioContext||window.webkitAudioContext)();
  const resumed=context.resume().catch(()=>{});
  release();
  stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
  await Promise.race([resumed,new Promise(done=>setTimeout(done,900))]);
  if(context.state!=='running')await Promise.race([context.resume().catch(()=>{}),new Promise(done=>setTimeout(done,600))]);
  if(context.state!=='running')throw Object.assign(Error(),{name:'NeedsTap'});
  source=context.createMediaStreamSource(stream);analyser=context.createAnalyser();analyser.fftSize=8192;analyser.smoothingTimeConstant=0;buffer=new Float32Array(analyser.fftSize);source.connect(analyser);
  stream.getAudioTracks()[0].onended=()=>{release();if(document.hidden)return;showStart('O microfone foi interrompido.');};
  save('mic','1');app.dataset.state='listening';clearReading();paintStrings();keepAwake();
 }catch(error){release();showStart(automatic||error.name==='NeedsTap'?'':problems[error.name]||'Não consegui abrir o microfone. Abra esta página no Safari e tente de novo.');}
 finally{starting=false;$('start-button').disabled=false;}
}
async function keepAwake(){try{wake=await navigator.wakeLock?.request('screen');}catch{}}
document.addEventListener('visibilitychange',()=>{
 if(app.dataset.state!=='listening')return;
 if(document.hidden){release();context?.suspend().catch(()=>{});wake?.release().catch(()=>{});return;}
 app.dataset.state='start';start(true);
});

// Nota de referência com harmônicos, para o grave aparecer no alto-falante do celular.
async function playTone(){
 const note=target();if(!note)return;
 if(navigator.audioSession&&!stream)try{navigator.audioSession.type='playback';}catch{}
 context||=new (window.AudioContext||window.webkitAudioContext)();await context.resume();
 const at=context.currentTime+.02,length=2.6,out=context.createGain();out.gain.setValueAtTime(0,at);out.gain.linearRampToValueAtTime(.5,at+.012);out.gain.exponentialRampToValueAtTime(.001,at+length);out.connect(context.destination);
 const hz=hzOf(note.midi,a4);
 for(let k=1;k<=8&&hz*k<6000;k++){const osc=context.createOscillator(),gain=context.createGain();osc.frequency.value=hz*k;gain.gain.setValueAtTime(.55/k,at);gain.gain.exponentialRampToValueAtTime(.0005,at+length/(1+k*.12));osc.connect(gain).connect(out);osc.start(at);osc.stop(at+length);}
 toneUntil=performance.now()+length*1000;shown=null;history=[];good=false;trail=[];if(locked<0&&strings.length)active=strings.indexOf(note);paintStrings();
}

function buildTunings(){
 const compact=t=>t.notes.map(n=>{const p=parse(n);return p.letter+p.accidental;}).join(' ');
 $('tuning-list').innerHTML=instruments.map(i=>`<div class="group"><button type="button" data-instrument="${i.id}" aria-expanded="${i===instrument}">${i.name}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><div class="options" ${i===instrument?'':'hidden'}>${i.tunings.map((t,k)=>`<button class="option" type="button" data-pick="${i.id}:${k}" aria-pressed="${t===tuning}">${t.name}<span>${compact(t)}</span></button>`).join('')}</div></div>`).join('');
}
$('tuning-list').addEventListener('click',event=>{
 const head=event.target.closest('[data-instrument]'),pick=event.target.closest('[data-pick]');
 if(head){const next=instruments.find(i=>i.id===head.dataset.instrument);if(next.tunings.length===1)return choose(next,next.tunings[0]);const open=head.getAttribute('aria-expanded')==='true';document.querySelectorAll('[data-instrument]').forEach(b=>{const on=b===head&&!open;b.setAttribute('aria-expanded',on);b.nextElementSibling.hidden=!on;});}
 if(pick){const [id,k]=pick.dataset.pick.split(':');const next=instruments.find(i=>i.id===id);choose(next,next.tunings[k]);}
});
function choose(nextInstrument,nextTuning){instrument=nextInstrument;tuning=nextTuning;save('instrument',instrument.id);save('tuning',tuning.name);applyTuning();$('tunings').close();}
$('strings').addEventListener('click',event=>{const b=event.target.closest('[data-string]');if(!b)return;const i=Number(b.dataset.string);locked=locked===i?-1:i;clearReading();paintStrings();});
$('auto').onclick=()=>{locked=locked<0?Math.max(0,active):-1;clearReading();paintStrings();};
$('listen').onclick=()=>playTone().catch(()=>{});
$('start-button').onclick=()=>start();
$('open-tunings').onclick=()=>{buildTunings();$('tunings').showModal();};
$('open-settings').onclick=()=>$('settings').showModal();
$('open-install').onclick=()=>{$('settings').close();$('install').showModal();};
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d||e.target.closest('[data-close]'))d.close();}));
const setA4=value=>{a4=Math.min(450,Math.max(430,value));save('a4',a4);$('a4').textContent=a4+' Hz';done.clear();clearReading();paintStrings();};
$('a4-down').onclick=()=>setA4(a4-1);$('a4-up').onclick=()=>setA4(a4+1);

applyTuning();setA4(a4);requestAnimationFrame(frame);
if(standalone)$('open-install').hidden=true;
if(standalone&&load('mic')==='1')start(true);
if(!standalone&&touchDevice&&!load('install-seen',''))setTimeout(()=>{if(app.dataset.state==='start'&&!starting&&!document.querySelector('dialog[open]')){save('install-seen','1');$('install').showModal();}},1200);
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
