// Detecção de altura: autocorrelação normalizada (método de McLeod) em sinal reduzido,
// refinada na taxa original sobre vários períodos para chegar a frações de cent.
const RATE=12000,MIN_HZ=26,MAX_HZ=1400;
let cache={};
function lowpass(factor){
 if(cache.factor===factor)return cache.taps;
 const half=factor*5,taps=new Float32Array(half*2+1),cut=.36/factor;let sum=0;
 for(let i=-half;i<=half;i++){const s=i?Math.sin(2*Math.PI*cut*i)/(Math.PI*i):2*cut;const w=.54+.46*Math.cos(Math.PI*i/half);taps[i+half]=s*w;sum+=s*w;}
 for(let i=0;i<taps.length;i++)taps[i]/=sum;
 cache={factor,taps};return taps;
}
function nsdf(x,lag){let r=0,m=0;const n=x.length-lag;for(let i=0;i<n;i++){const a=x[i],b=x[i+lag];r+=a*b;m+=a*a+b*b;}return m?2*r/m:0;}
function vertex(a,b,c){const d=a-2*b+c;return d?Math.max(-1,Math.min(1,(a-c)/(2*d))):0;}
export function level(x){let s=0;for(let i=0;i<x.length;i++)s+=x[i]*x[i];return Math.sqrt(s/x.length);}
export function detect(input,sampleRate,{gate=.0008,clarity:minClarity=.82}={}){
 const n=input.length,x=new Float32Array(n);let mean=0;
 for(let i=0;i<n;i++)mean+=input[i];mean/=n;for(let i=0;i<n;i++)x[i]=input[i]-mean;
 const rms=level(x);if(rms<gate)return null;
 const factor=Math.max(1,Math.round(sampleRate/RATE)),taps=lowpass(factor),half=(taps.length-1)/2;
 const d=new Float32Array(Math.floor((n-2*half)/factor));
 for(let i=0;i<d.length;i++){let s=0;const o=i*factor;for(let k=0;k<taps.length;k++)s+=x[o+k]*taps[k];d[i]=s;}
 const rate=sampleRate/factor,maxLag=Math.min(Math.ceil(rate/MIN_HZ),Math.floor(d.length*.7)),minLag=Math.max(2,Math.floor(rate/MAX_HZ));
 const curve=new Float32Array(maxLag+1);for(let lag=1;lag<=maxLag;lag++)curve[lag]=nsdf(d,lag);
 // Um pico por trecho positivo, ignorando o trecho inicial em torno do atraso zero.
 let lag=1;while(lag<maxLag&&curve[lag]>0)lag++;
 const peaks=[];let best=0;
 while(lag<maxLag){
  while(lag<maxLag&&curve[lag]<=0)lag++;
  let top=-1;while(lag<maxLag&&curve[lag]>0){if(curve[lag]>=curve[lag-1]&&curve[lag]>=curve[lag+1]&&(top<0||curve[lag]>curve[top]))top=lag;lag++;}
  if(top>=minLag){const shift=vertex(curve[top-1],curve[top],curve[top+1]);const value=curve[top]-.25*(curve[top-1]-curve[top+1])*shift;peaks.push([top+shift,value]);best=Math.max(best,value);}
 }
 if(best<minClarity)return null;
 const chosen=peaks.find(p=>p[1]>=best*.9);
 let period=chosen[0]*factor;
 for(let k=1;k===1||k*period<=Math.min(2600,n*.35);k*=2){
  const center=Math.round(k*period),span=k===1?factor+1:3,values=[];let top=0;
  for(let j=-span-1;j<=span+1;j++)values.push(nsdf(x,Math.max(1,center+j)));
  for(let j=1;j<values.length-1;j++)if(!top||values[j]>values[top])top=j;
  if(k>1&&values[top]<.75)break;
  period=(center-span-1+top+vertex(values[top-1],values[top],values[top+1]))/k;
 }
 return {hz:sampleRate/period,clarity:Math.min(1,chosen[1]),rms};
}
