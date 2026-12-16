/* Original, non-melodic effects for the shared victory (v4).
 * node docs/audio/render-victory-calcul.cjs
 * The existing background track supplies ALL music; no added beat or chord.
 */
const fs=require('node:fs'),path=require('node:path');
const rate=48000,duration=7.56,length=Math.round(rate*duration);
const left=new Float64Array(length),right=new Float64Array(length);
let seed=73129;
const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1;};
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
function add(start,seconds,voice,gain=1,pan=0){
  const from=Math.round(start*rate),count=Math.min(Math.round(seconds*rate),length-from);
  for(let i=0;i<count;i++){
    const t=i/rate,p=i/count,s=voice(t,p)*gain;
    const position=typeof pan==='function'?pan(p):pan;
    left[from+i]+=s*Math.sqrt((1-position)/2);right[from+i]+=s*Math.sqrt((1+position)/2);
  }
}
const tau=2*Math.PI;
function impact(start,gain,pan=0){
  let metal=0;
  add(start,1.2,(time,phase)=>{
    metal+=.36*(noise()-metal);
    const body=Math.sin(tau*(67*time+4.5*(1-Math.exp(-time*32))));
    const rim=Math.sin(tau*347*time)+.45*Math.sin(tau*823*time);
    return smooth(time/.004)*(1-phase)*(body*Math.exp(-6*time)+.23*rim*Math.exp(-10*time)+metal*Math.exp(-35*time));
  },gain,pan);
}
function sweep(start,seconds,gain,pan){
  let low=0,high=0;
  add(start,seconds,(time,phase)=>{
    low+=(noise()-low)*(.045+.4*phase*phase);
    high+=(low-high)*(.01+.04*phase);
    return (low-high)*Math.sin(Math.PI*phase)**1.5;
  },gain,pan);
}
function shimmer(start,frequency,gain,pan){
  add(start,2.2,(time,phase)=>{
    const angle=tau*frequency*time;
    return (Math.sin(angle)+.35*Math.sin(angle*2.71)+.13*Math.sin(angle*4.38))*smooth(time/.01)*Math.exp(-3*time)*(1-phase);
  },gain,pan);
}
sweep(0,.42,.6,phase=>phase-.5);
impact(.34,.76);
shimmer(.37,612,.15,.12);
sweep(.48,1.03,.38,phase=>.65-phase*1.3);
for(const side of [-1,1]){
  sweep(1.45,1.03,.65,phase=>side*phase*.8);
  impact(2.28,.21,side*.75);
  sweep(2.32,1.31,.52,phase=>side*(1-phase)*.75);
}
impact(3.51,.55);
sweep(3.46,1.47,.87,0);
impact(4.68,1);
shimmer(4.7,462,.13,-.32);
shimmer(5.1,936,.19,.2);
shimmer(5.19,1486,.09,-.25);
sweep(4.72,1.94,.22,phase=>phase-.5);
const dryL=left.slice(),dryR=right.slice();
// Irregular short reflections make space without establishing a tempo.
for(const [delay,gain] of [[.067,.15],[.109,.12],[.173,.10],[.257,.075],[.397,.05]]){
  const offset=Math.round(delay*rate);
  for(let i=offset;i<length;i++){left[i]+=dryR[i-offset]*gain;right[i]+=dryL[i-offset]*gain;}
}
let peak=0;
for(let i=0;i<length;i++){
  const fade=Math.min(1,i/(rate*.005),(length-1-i)/(rate*.18));
  left[i]*=fade;right[i]*=fade;peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
}
const buffer=Buffer.alloc(44+length*4);buffer.write('RIFF',0);buffer.writeUInt32LE(buffer.length-8,4);buffer.write('WAVEfmt ',8);buffer.writeUInt32LE(16,16);buffer.writeUInt16LE(1,20);buffer.writeUInt16LE(2,22);buffer.writeUInt32LE(rate,24);buffer.writeUInt32LE(rate*4,28);buffer.writeUInt16LE(4,32);buffer.writeUInt16LE(16,34);buffer.write('data',36);buffer.writeUInt32LE(length*4,40);
const normal=10**(-6/20)/peak;let sum=0;
for(let i=0;i<length;i++){const l=left[i]*normal,r=right[i]*normal;buffer.writeInt16LE(Math.round(l*32767),44+i*4);buffer.writeInt16LE(Math.round(r*32767),46+i*4);sum+=l*l+r*r;}
const output=path.resolve(__dirname,'../../output/victoria-calcul/repte-superat.wav');
fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,buffer);
console.log(JSON.stringify({output,seconds:duration,sampleRate:rate,channels:2,peakDb:-6,rmsDb:20*Math.log10(Math.sqrt(sum/(length*2))),climax:4.68,music:'Existing background track only'},null,2));
