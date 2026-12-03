/* Illustrative scoring film. Five GM-controlled shots, one persistent machine.
   No session scores, game inputs, audio sources or hardware are accessed. */
(() => {
  const coin=new URL('../images/shared/gameplay/points-medallion.svg',document.currentScript.src).href;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
  const durations=[4.6,6,4.6,8.6,7.2];
  let current=null,frame=0;
  const icon={
    clock:'<circle cx="60" cy="65" r="43"/><path d="M60 22V10m-12 0h24M60 36v29l22 13M91 28l9-10"/>',
    error:'<path d="M22 22l76 76M98 22L22 98"/>',
    correct:'<path d="M17 63l29 28 58-67"/>'
  };
  const symbol=type=>`<svg viewBox="0 0 120 120" aria-hidden="true">${icon[type]}</svg>`;
  function markup(c,lang){
    const t=c.scoringGuide[lang];
    const bolts=Array.from({length:12},(_,i)=>{const a=i*Math.PI/6,x=300+270*Math.cos(a),y=300+270*Math.sin(a);return `<g transform="translate(${x} ${y}) rotate(${i*30})"><circle r="10" fill="url(#sg-steel)" stroke="#070d11" stroke-width="3"/><path d="M-5 0h10" stroke="#0a1016" stroke-width="3"/></g>`;}).join('');
    return `<section class="sg-cinema" data-shot="1" aria-label="${c.copy[lang].name}">
      <div class="sg-haze" aria-hidden="true"></div>
      <header class="sg-heading"><p class="sg-kicker">${c.copy[lang].name}</p><h1>${t.titles[0]}</h1></header>
      <div class="sg-installation" aria-hidden="true">
        <svg class="sg-pipes" viewBox="0 0 1920 1080"><defs><linearGradient id="sg-pipe" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#120b08"/><stop offset=".28" stop-color="#c38159"/><stop offset=".48" stop-color="#ffe4b9"/><stop offset=".62" stop-color="#a66540"/><stop offset="1" stop-color="#321d16"/></linearGradient></defs>
          <g class="sg-pipe-base" fill="none" stroke-linejoin="round"><path d="M130 590H1780M1540 350v80l-160 160M1540 840v-90l-160-160"/></g>
          <g class="sg-pipe-copper" fill="none" stroke-linejoin="round"><path d="M130 590H1780M1540 350v80l-160 160M1540 840v-90l-160-160"/></g>
          <g class="sg-current" fill="none" stroke-linecap="round"><path d="M130 590H1780M1540 350v80l-160 160M1540 840v-90l-160-160"/></g>
          ${[[130,590],[1780,590],[1540,350],[1540,840]].map(([x,y])=>`<g transform="translate(${x} ${y})"><circle r="24" fill="#14232c" stroke="#7c8e97" stroke-width="3"/><circle r="13" fill="#09131b" stroke="#d5a179" stroke-width="4"/><circle r="5" fill="#a2e3fa"/></g>`).join('')}
          ${[170,700,1450,1740].map(x=>`<g transform="translate(${x} 590)"><rect x="-15" y="-29" width="30" height="58" rx="4" fill="#25353e" stroke="#83939a" stroke-width="2"/><path d="M-10-23v46M10-23v46" stroke="#0b1014" stroke-width="3"/></g>`).join('')}
        </svg>
        <div class="sg-hero"><img src="${coin}" alt=""><div class="sg-hero-shadow"></div></div>
        <div class="sg-hub">
          <div class="sg-chamber"><div class="sg-liquid"></div><div class="sg-glass"></div></div>
          <svg class="sg-housing" viewBox="0 0 600 600"><defs><linearGradient id="sg-steel" x2=".8" y2="1"><stop stop-color="#809098"/><stop offset=".22" stop-color="#25363f"/><stop offset=".5" stop-color="#11191f"/><stop offset=".78" stop-color="#617079"/><stop offset="1" stop-color="#1c2931"/></linearGradient><linearGradient id="sg-copper" x2=".7" y2="1"><stop stop-color="#ffe1b2"/><stop offset=".3" stop-color="#b77652"/><stop offset=".6" stop-color="#563522"/><stop offset="1" stop-color="#f1b386"/></linearGradient></defs>
            <circle cx="300" cy="300" r="286" fill="none" stroke="#03070a" stroke-width="24"/>
            <circle cx="300" cy="300" r="270" fill="none" stroke="url(#sg-steel)" stroke-width="38"/>
            <circle cx="300" cy="300" r="291" fill="none" stroke="#b3c2c7" stroke-opacity=".4" stroke-width="2"/>
            <circle cx="300" cy="300" r="246" fill="none" stroke="#050a0d" stroke-width="16"/>
            <circle cx="300" cy="300" r="245" fill="none" stroke="url(#sg-copper)" stroke-width="8"/>
            <circle class="sg-energy-ring" cx="300" cy="300" r="235" fill="none" stroke="#79ccfb" stroke-width="4"/>
            ${bolts}</svg>
          <div class="sg-readout"><span class="sg-example"></span><span class="sg-unit">${t.labels[0]}</span><strong class="sg-value">100</strong><img class="sg-team-mark" src="${coin}" alt=""><span class="sg-delta"></span></div>
        </div>
        <div class="sg-context"><div class="sg-instrument"><i></i><i></i><i></i><i></i><div class="sg-context-icon"></div></div><strong></strong><span class="sg-context-value"></span></div>
        <p class="sg-source-label">${t.source}</p>
        <div class="sg-history"></div>
        <div class="sg-particles">${Array.from({length:18},()=>`<img src="${coin}" alt="">`).join('')}</div>
      </div>
      <footer class="sg-caption"><p>${t.captions[0]}</p></footer>
      <div class="sg-chapters" aria-hidden="true">${t.titles.map((_,i)=>`<i data-chapter="${i+1}"></i>`).join('')}</div>
      <p class="p-sr-only sg-description">${t.notes[0]}</p>
    </section>`;
  }
  function state(shot,time,reduced=false){
    let value=100,delta='',mode='available',context='',gain=0;
    if(shot===2){mode='time';value=time<1.6?100:time<3.4?95:90;delta=time>=1.6&&time<2.8?'−5':time>=3.4&&time<4.6?'−5':'';context=mode;}
    if(shot===3){mode='error';value=time<1.8?100:90;delta=time>=1.8&&time<3.2?'−10':'';context=mode;}
    if(shot===4){mode=time>=5.2?'gold':'quiz';value=time<1.8?0:time<3.6?10:time<6.4?20:40;context=mode;gain=mode==='gold'?20:10;delta=time>=1.8&&time<2.9?'+10':time>=3.6&&time<4.7?'+10':time>=6.4&&time<7.7?'+20':'';}
    if(shot===5){mode='team';value=null;}
    return {value,delta,mode,context,gain};
  }

  function paint(time){
    if(!current)return;
    const {root,shot,t,reduced}=current,s=state(shot,time,reduced),entry=reduced?1:ease(time/.9);
    root.dataset.mode=s.mode;root.dataset.settled=String(time>=durations[shot-1]);root.dataset.elapsed=time.toFixed(2);
    const $=sel=>root.querySelector(sel);
    const set=(sel,value)=>{const e=$(sel);if(e.textContent!==String(value))e.textContent=value;};
    set('.sg-value',s.value??'');set('.sg-delta',s.delta);set('.sg-unit',t.labels[shot-1]);
    const view=shot===5?{x:-160,scale:1.04}:shot===1?{x:0,scale:1}:shot===2?{x:30,scale:1.04}:{x:0,scale:1};
    const cam=current.from;
    $('.sg-hub').style.transform=`translateX(${cam.x+(view.x-cam.x)*entry}px) scale(${cam.scale+(view.scale-cam.scale)*entry})`;
    current.camera={x:cam.x+(view.x-cam.x)*entry,scale:cam.scale+(view.scale-cam.scale)*entry};
    $('.sg-heading').style.opacity=entry;
    $('.sg-haze').style.opacity=shot===5?(.25+.55*ease(time/6)):.25;
    $('.sg-energy-ring').style.strokeDasharray=`${(shot===5?.95:shot===4?.8:(s.value??100)/100)*1476} 1476`;
    $('.sg-energy-ring').style.opacity=shot===5?1:.6;
    $('.sg-liquid').style.height=`${shot===5?22+65*ease(time/6):shot===4?30+24*ease(time/7):18+(s.value??100)*.36}%`;
    $('.sg-current').style.strokeDashoffset=String(-time*90);
    $('.sg-hero').style.transform=`translateY(${reduced?0:Math.sin(time*1.1)*12}px) rotateY(${reduced?0:Math.sin(time*.7)*18}deg) scale(${shot===5?.6:1})`;
    $('.sg-hero').style.opacity=shot===5?1-ease(time/1.1):[2,3,4].includes(shot)?0:1;
    $('.sg-hero').classList.toggle('sg-gold',s.mode==='gold');
    const context=$('.sg-context'),contextType=s.context;
    if(context.dataset.type!==contextType){context.dataset.type=contextType;
      $('.sg-context-icon').innerHTML=contextType==='time'?symbol('clock'):contextType==='error'?symbol('error'):contextType==='quiz'?symbol('correct'):contextType==='gold'?'<span>★</span>':'';
    }
    set('.sg-context strong',s.context==='time'?t.time:s.context==='error'?t.error:s.context==='gold'?t.gold:s.context==='quiz'?t.correct:'');
    set('.sg-context-value',s.gain?'+'+s.gain:'');
    context.style.opacity=s.context?1:0;
    set('.sg-history',shot===2?(s.value===100?'100':s.value===95?'100 → 95':'100 → 95 → 90'):shot===3?(s.value===100?'100':'100 → 90'):shot===4?(time>=7.9||reduced?'✓ +10   /   ★ +20':''):'');
    // One finite stream per example; deterministic paths make replay and pause exact.
    const events=shot===1?[.15,.42,.69]:shot===2?[1.6,3.4]:shot===3?[1.8]:shot===4?[1.8,3.6,6.4]:[.4,1.1,1.8,2.5,3.2,3.9];
    [...root.querySelectorAll('.sg-particles img')].forEach((el,i)=>{
      const event=events[Math.floor(i/3)%events.length],p=(time-event-(i%3)*.14)/1.6;
      const visible=!reduced&&p>=0&&p<=1;
      el.style.opacity=visible?String(Math.min(1,p*8,(1-p)*6)):0;
      if(!visible)return;
      const q=ease(p),side=i%2?-1:1,band=i%3;
      let x,y;
      if(shot===2||shot===3){x=1120+side*q*(450+band*80);y=550+q*230-Math.sin(p*Math.PI)*180;}
      else if(shot===5){const angle=i/18*Math.PI*2;const sx=960+Math.cos(angle)*790,sy=590+Math.sin(angle)*280;x=sx+(960-sx)*q;y=sy+(590-sy)*q-Math.sin(p*Math.PI)*70;}
      else{const source=470;x=source+(1120-source)*q;y=565-Math.sin(p*Math.PI)*(140+band*50);}
      el.style.transform=`translate(${x-45}px,${y-45}px) rotate(${side*p*120}deg) scale(${1.1-.5*q})`;
      el.classList.toggle('sg-gold',shot===4&&event===6.4);
    });
    $('.sg-delta').style.transform=`translateY(${s.delta?-8:0}px)`;
    $('.sg-readout').style.transform=`translateY(${!reduced&&s.delta?Math.sin(time*8)*2:0}px)`;
  }
  function stop(){cancelAnimationFrame(frame);frame=0;current=null;}
  function play(root,c,lang,shot){
    const prior=current?.root===root?current.camera:null;stop();
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,t=c.scoringGuide[lang];
    current={root,shot,t,reduced,elapsed:0,last:performance.now(),paused:false,from:prior||{x:shot===5?-160:0,scale:1},camera:prior||{x:0,scale:1}};
    root.dataset.shot=shot;root.dataset.reduced=String(reduced);
    root.querySelector('h1').textContent=t.titles[shot-1];
    root.querySelector('.sg-caption p').textContent=t.captions[shot-1];
    root.querySelector('.sg-example').textContent=[2,3,4].includes(shot)?t.example:'';
    root.querySelector('.sg-description').textContent=t.notes[shot-1];
    root.querySelectorAll('[data-chapter]').forEach(e=>e.classList.toggle('active',Number(e.dataset.chapter)===shot));
    if(reduced){current.elapsed=durations[shot-1];paint(current.elapsed);return;}
    function tick(now){if(!current||current.root!==root)return;
      if(!current.paused)current.elapsed=Math.min(durations[shot-1],current.elapsed+(now-current.last)/1000);
      current.last=now;paint(current.elapsed);
      if(current.elapsed<durations[shot-1])frame=requestAnimationFrame(tick);
    }
    paint(0);frame=requestAnimationFrame(tick);
  }
  function pause(paused){if(current)current.paused=paused;}
  window.PyramidScoringGuide={markup,play,pause,stop,state,durations};
})();
