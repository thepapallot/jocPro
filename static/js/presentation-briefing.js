/* One persistent diagram per puzzle. The GM reveals its layers; no game input is sent. */
(() => {
  const scriptURL=globalThis.document?.currentScript?.src;
  const L=(lang,ca,es,en)=>lang==='ca'?ca:lang==='es'?es:en;
  const colours={green:'#44d87b',red:'#f15c68',blue:'#469dff',yellow:'#efd865',white:'#edf3f5',black:'#17191e'};
  const arrow='<span class="b-arrow" aria-hidden="true">→</span>';
  const dot=(colour)=>`<i class="b-dot" data-colour="${colour}" style="--ink:${colours[colour]}"></i>`;
  const sym=id=>`<img class="b-symbol" src="/static/images/redesign-v2/snakes/symbol_${id}.svg" alt="${id}">`;
  const greek=(name,colour)=>`<img class="b-greek" src="/static/images/redesign-v2/memory-3d/${name}-${colour}.png" alt="${name} ${colour}">`;
  const device=(c,type,value='',src=c.assets[type])=>{
    const terminalFive=type==='terminal'&&c.puzzleId===1&&value==='5';
    const art=terminalFive?`<img src="${c.assets.terminalFive}" alt="Terminal 5">`
      : (type==='token'&&window.PyramidVisuals.numberedToken(c,value))||`<img src="${src}" alt="${type==='token'?'Token':'Terminal'}">${value?`<b>${value}</b>`:''}`;
    return `<div class="b-device b-${type}">${art}</div>`;
  };
  const litTerminal=(c,src=c.assets.terminalLit)=>`<div class="b-terminal-light">${device(c,'terminal','',src)}</div>`;
  const terminalButtons=(c,lang)=>`<img class="b-buttons-panel" src="${c.assets.buttonsPanel}" alt="${L(lang,'Panell frontal de sis botons de colors','Panel frontal de seis botones de colores','Front panel with six coloured buttons')}">`;
  const button=(colour,label)=>`<span class="b-press" data-colour="${colour}" style="--ink:${colours[colour]}">${label}</span>`;
  const wave=()=>`<div class="b-wave" aria-hidden="true">${[25,55,90,40,70,110,65,35,85,50,100,45].map((h,i)=>`<i style="--h:${h}px;--i:${i}"></i>`).join('')}</div>`;
  function graphics(c,lang){
    const text=(ca,es,en)=>L(lang,ca,es,en);
    const label=txt=>`<span class="b-art-label">${txt}</span>`;
    const row=content=>`<div class="b-art-row">${content}</div>`;
    const route=content=>`<div class="b-action-route">${content}</div>`;
    const action=(icon,txt)=>`<span class="b-action"><b>${icon}</b><span>${txt}</span></span>`;
    switch(c.puzzleId){
      case 11:return {
        screen:`<div class="b-instruction"><span class="b-instruction-number">01</span><div>${text('SEGUIU<br>LA INSTRUCCIÓ','SEGUID<br>LA INSTRUCCIÓN','FOLLOW<br>THE INSTRUCTION')}</div><span class="b-instruction-check">✓</span></div>`,
        tools:row(device(c,'token')+arrow+device(c,'terminal'))+(lang==='es'?'':label(text('Token · lector · botons','','Token · reader · buttons'))),
        interaction:route(action('◉',text('Mireu la pantalla','Mirad la pantalla','Read the screen'))+arrow+action('◎',text('Feu l’acció indicada','Realizad la acción indicada','Perform the action'))+arrow+action(text('✓','…','✓'),text('Següent instrucció','Esperad la siguiente instrucción','Next instruction'))),
        rule:text('Les accions poden combinar token i botons. Seguiu l’ordre indicat.','','Actions may combine a token and buttons. Follow the order shown.')};
      case 2:return {
        screen:`<div class="b-snake"><b>5</b>${[5,0,9,6,2].map(sym).join('')}</div>`+label(text('Busqueu la serp del vostre token','Buscad la serpiente de vuestro token','Find your token’s snake')),
        tools:row(device(c,'token','5')+arrow+`<div class="b-terminal-symbol">${device(c,'terminal')}${sym(5)}</div>`)+label(text('Busqueu el terminal del símbol','Buscad el terminal del símbolo','Find the terminal matching the symbol')),
        interaction:route(action('5',text('Localitzeu la vostra serp','Localizad vuestra serpiente','Find your snake'))+arrow+action(sym(5),text('Busqueu la forma al terminal','Buscad la forma en el terminal','Find the shape at a terminal'))+arrow+action('◎',text('Passeu el token i seguiu l’ordre','Pasad el token y seguid el orden','Scan your token and follow the order'))),
        rule:''};
      case 3:return {
        screen:`<div class="b-question">${text('COMPLEIX LA CONDICIÓ?','¿CUMPLE LA CONDICIÓN?','DOES IT MATCH?')}</div><div class="b-options">${Array.from({length:10},(_,i)=>`<div><b>${i+1}</b><span></span><i>?</i></div>`).join('')}</div>`,
        tools:row(terminalButtons(c,lang)),
        interaction:route(action('3',text('La vostra opció','Vuestra opción','Your option'))+arrow+action('?',text('Decidiu en equip','Decidid en equipo','Decide together'))+arrow+action('✓ / ×',text('Respon cada terminal','Responde cada terminal','Each terminal answers'))),
        rule:text('Número de l’opció = número del terminal. Verd: sí. Vermell: no.','Número de la opción = número del terminal. Verde: sí. Rojo: no.','Option number = terminal number. Green: yes. Red: no.')};
      case 8:return {
        screen:`<div class="b-memory-card"><span>TOKEN <b>5</b></span><div>${greek('alpha','red')}${greek('beta','blue')}</div></div>${label(text('Recordeu les dues formes i els colors','Recordad las dos formas y los colores','Remember both shapes and their colours'))}`,
        tools:row(device(c,'token')+terminalButtons(c,lang)+`<span class="b-memory-example">${greek('alpha','red')}</span>`),
        interaction:route(action('α β',text('Mireu i memoritzeu','Mirad y memorizad','Look and remember'))+arrow+action('? ?',text('Les formes desapareixen','Las formas desaparecen','The shapes disappear'))+arrow+action('◎ ◎',text('Token als dos terminals','Token en los dos terminales','Scan at both terminals'))),
        rule:text('Busqueu cada forma i el seu color.','Buscad cada forma y su color.','Match each shape and its colour.')};
      case 1:return {
        screen:`<div class="b-sum-targets">${[18,23,31,40].map((n,i)=>`<div class="${i===0?'b-target-linked':''}"><b>${n}</b><span>${text('PENDENT','PENDIENTE','PENDING')}</span></div>`).join('')}</div>`,
        tools:row(device(c,'token','13')+`<span class="b-plus">+</span>`+device(c,'terminal','5'))+label(text('Valor del token + valor del terminal','Valor del token + valor del terminal','Token value + terminal value')),
        interaction:`<div class="b-sum-link"><b>13 <span>+</span> 5 <span>=</span> <strong>18</strong></b><span>${text('Una combinació → un resultat pendent','Una combinación → un resultado pendiente','One combination → one pending target')}</span></div>`,
        rule:text('Cada resultat, una sola vegada.','Cada resultado, una sola vez.','Each target once.')};
      case 5:return {
        screen:`<div class="b-clock"><svg viewBox="0 0 240 240" aria-hidden="true" focusable="false">
          <path d="M120 43V26M177 57l10-12" fill="none" stroke="#82929d" stroke-width="8" stroke-linecap="round"/>
          <rect x="101" y="12" width="38" height="16" rx="5" fill="#4a505b" stroke="#aab5bf" stroke-width="2"/>
          <circle cx="120" cy="132" r="93" fill="#282b35" stroke="#758494" stroke-width="3"/>
          <circle cx="120" cy="132" r="81" fill="#171c26" stroke="#3b4657" stroke-width="2"/>
          <path d="M120 51a81 81 0 0 1 77 57" fill="none" stroke="#edb970" stroke-width="4" stroke-linecap="round"/>
          ${Array.from({length:12},(_,i)=>`<path d="M120 61v${i%3===0?12:6}" stroke="${i%3===0?'#d7e1ea':'#7f91a4'}" stroke-width="${i%3===0?3:2}" stroke-linecap="round" transform="rotate(${i*30} 120 132)"/>`).join('')}
          <path d="M120 132l-32 19" stroke="#d7e1ea" stroke-width="6" stroke-linecap="round"/>
          <path d="M120 132l35-43" stroke="#edb970" stroke-width="5" stroke-linecap="round"/>
          <circle cx="120" cy="132" r="6" fill="#edb970" stroke="#171c26" stroke-width="2"/>
        </svg><span>${text('TEMPS OBJECTIU','TIEMPO OBJETIVO','TARGET TIME')}</span></div>`,
        tools:row(litTerminal(c)+device(c,'token'))+label(text('La llum dona el vostre senyal','La luz da vuestra señal','Your light gives the starting signal')),
        interaction:route(action('●',text('S’encén la vostra llum','Se enciende vuestra luz','Your light turns on'))+arrow+action('…',text('Compteu mentalment','Contad mentalmente','Count in your head'))+arrow+action('◎',text('Passeu el token','Pasad el token','Scan your token'))),
        rule:text('Comenceu amb el vostre senyal.','Empezad con vuestra señal.','Start on your own signal.')};
      case 12:return {
        screen:`<div class="b-ball-pattern">${['green','red','yellow','blue','white','black'].map((co,i)=>`<div>${dot(co)}${i%2===0?dot(co):''}</div>`).join('')}</div>${label(text('Cada bola és un botó del seu color','Cada bola es un botón de su color','Each ball is one button of that colour'))}`,
        tools:row(terminalButtons(c,lang)),
        interaction:route(action('● ●',text('Compteu per colors','Contad por colores','Count by colour'))+arrow+action('↓ ↓',text('Repartiu les pulsacions','Repartid las pulsaciones','Share the presses'))+arrow+action('━',text('Manteniu-les alhora','Mantenedlas a la vez','Hold them together'))),
        rule:text('La suma de tots els terminals ha de coincidir amb el patró complet.','La suma de todos los terminales debe coincidir con el patrón completo.','All terminals together must match the complete pattern.')};
      case 4:return {
        screen:wave()+`<div class="b-song-slots">${[1,2,3].map(n=>`<span>${n}<i>♪</i></span>`).join('')}<b>…</b></div>`,
        tools:row(device(c,'token')+arrow+device(c,'terminal'))+label(text('Cada terminal conté un fragment','Cada terminal contiene un fragmento','Each terminal contains a fragment')),
        interaction:`<div class="b-music-actions"><div><strong>♪</strong><span>${text('ESCOLTAR','ESCUCHAR','LISTEN')}</span><p>${text('Passeu el token','Pasad el token','Scan your token')}</p></div>${arrow}<div>${button('green','✓')}<span>${text('REGISTRAR','REGISTRAR','REGISTER')}</span><p>${text('Verd del terminal','Verde del terminal','Green on the terminal')}</p></div></div>`,
        rule:text('Exploreu els fragments abans de registrar-los en l’ordre de la cançó.','Explorad los fragmentos antes de registrarlos en el orden de la canción.','Explore the fragments before recording them in song order.')};
      case 6:return {
        screen:`<div class="b-energy-screen"><div class="b-energy-bars">${Array.from({length:7},(_,i)=>`<i style="--i:${i}"></i>`).join('')}</div><strong>${text('FINS<br>AL FINAL','HASTA<br>EL FINAL','UNTIL<br>THE END')}</strong></div>`,
        tools:row(`<div class="b-colour-token">${device(c,'token')}${dot('blue')}</div>`+arrow+litTerminal(c))+label(text('Cada token té un color assignat','Cada token tiene un color asignado','Each token has an assigned colour')),
        interaction:route(action(dot('blue'),text('S’encén el vostre color','Se enciende vuestro color','Your colour lights up'))+arrow+action('↗',text('Aneu al terminal','Id al terminal','Reach the terminal'))+arrow+action('◎',text('Passeu el token','Pasad el token','Scan your token'))),
        rule:text('Moveu-vos i coordineu-vos per evitar que s’apagui cap terminal.','Moveos y coordinaos para evitar que se apague ningún terminal.','Move and coordinate to keep every terminal lit.')};
      default:return {screen:'<div class="b-question">● ● ●</div>',tools:row(device(c,'token')+arrow+device(c,'terminal')),interaction:route(action('◎',text('Combineu els tokens','Combinad los tokens','Combine your tokens'))),rule:c.copy[lang].warning};
    }
  }
  // The approved card composition reuses the current copy and the GM's three layers.
  // English retains its existing instructions until the editorial translation is reviewed.
  function cardContent(c,t,lang,g){
    const token=value=>device(c,'token',value);
    const terminal=value=>device(c,'terminal',value);
    const snakeTerminal=()=>`<div class="b-device b-terminal"><img src="/static/images/redesign-v2/objects/terminal_box_snake_symbol_4.webp" alt="${L(lang,'Terminal amb el símbol cian i lila','Terminal con el símbolo cian y lila','Terminal with the cyan and purple symbol')}"></div>`;
    const pair=()=>`<div class="c-device-pair">${token()}${terminal()}</div>`;
    const panel=()=>terminalButtons(c,lang);
    const pedestal=`<img class="c-pedestal" src="/static/images/redesign-v2/memory-3d/alpha-red-pedestal.png" alt="">`;
    const findShape=`<div class="b-device b-terminal"><img src="${c.assets.terminalAlpha}" alt="${L(lang,'Terminal amb una alfa de color blau cel','Terminal con una alfa de color azul cielo','Terminal with a sky-blue alpha')}"></div>`;
    const lit=litTerminal(c);
    const finalTokenColour=`<div class="c-final-token-colour"><b>5</b>${token()}</div>`;
    const finalLit=litTerminal(c,'/static/images/redesign-v2/objects/terminal_box_red_light.webp');
    const clock=g.screen;
    const sampleBalls=`<div class="c-sample-balls">${['red','green','blue','yellow','green','red','black','white','green'].map(dot).join('')}</div>`;
    const speaker=buttons=>`<div class="c-team-speaker">
      <div class="c-team-bubble">${buttons.map(colour=>button(colour,'')).join('')}</div>
      <svg viewBox="0 0 96 100" focusable="false" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round">
        <circle cx="48" cy="27" r="18"/><path d="M12 89v-7a29 29 0 0 1 29-29h14a29 29 0 0 1 29 29v7"/>
      </svg>
    </div>`;
    const coordination=`<div class="c-team-talk">${speaker(['green','blue'])}${speaker(['red','black','blue'])}</div>`;
    const holdTimer=`<svg class="c-hold" viewBox="0 0 220 234" focusable="false">
      <path d="M92 12h36m-18 0v18m69 15 13-13" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round"/>
      <circle cx="110" cy="128" r="95" fill="#24232b" stroke="currentColor" stroke-width="5"/>
      <circle cx="110" cy="128" r="82" fill="none" stroke="currentColor" stroke-opacity=".38" stroke-width="2"/>
      <text x="110" y="130" dominant-baseline="central" text-anchor="middle" fill="currentColor">3&#8239;s</text>
    </svg>`;
    const musicButton=(colour,icon)=>`<div class="c-decisions">${button(colour,icon)}</div>`;
    const screen=content=>`<div class="c-screen-art">${content}</div>`;
    if(c.puzzleId===3){
      const q=t.quizBriefing;
      return {actions:t.cardActions,rule:q.closing,arts:[
        `<div class="c-quiz-question"><span>?</span><div>${Array.from({length:10},(_,i)=>`<b>${i+1}</b>`).join('')}</div></div>`,
        `<div class="c-quiz-counts"><div><b>4</b><span>✓ ${q.yes}</span></div><div><b>6</b><span>× ${q.no}</span></div></div>`,
        `<div class="c-quiz-controls">${panel()}<div><span>${button('green','✓')}<b>${q.yes}</b></span><span>${button('red','×')}<b>${q.no}</b></span></div></div>`
      ]};
    }
    const arts={
      11:[screen(g.screen),pair(),screen('<span class="c-wait-dots">…</span>')],
      2:[`<div class="c-snake-example">${token('5')}<div class="b-snake"><b>5</b>${[4,0,9,6,2].map(sym).join('')}</div></div>`,snakeTerminal(),pair()],
      1:[token('13'),terminal('5'),`<div class="c-sum-scan"><span class="c-sum-equation">13 + 5</span>${pair()}</div>`],
      8:[token('5'),pedestal,findShape,panel()],
      5:[clock,lit,clock,pair()],
      12:[sampleBalls,coordination,panel(),holdTimer],
      4:[musicButton('blue','♪'),pair(),musicButton('green','✓'),musicButton('red','↶')],
      6:[token('5'),finalTokenColour,finalLit,`<div class="c-device-pair c-final-scan">${token('5')}${arrow}${finalLit}</div>`]
    };
    if(lang!=='eng')return {actions:t.cardActions,arts:arts[c.puzzleId],rule:''};
    const englishArts={
      1:[`<div class="c-device-pair">${token('13')}${terminal('5')}</div>`,screen('<span class="c-example-number">18</span>')],
      8:[`<div class="c-memory-recall">${token('5')}${pedestal}</div>`,screen('<span class="c-wait-dots">? ?</span>'),`<div class="c-device-pair">${token()}${findShape}</div>`],
      5:[lit,clock,pair()]
    };
    return {actions:t.cardActions,arts:englishArts[c.puzzleId]||arts[c.puzzleId],rule:[4,6].includes(c.puzzleId)?'':g.rule};
  }
  function cards(c,t,lang,g){
    const content=cardContent(c,t,lang,g);
    const instruction=(txt,i)=>{
      if(c.puzzleId===3)return `<h2><strong>${t.quizBriefing.titles[i]}</strong></h2><p class="c-card-detail">${txt}</p>`;
      const words=txt.charAt(0).toUpperCase()+txt.slice(1);
      if(c.puzzleId===6&&i===2){
        const heading=L(lang,'Els llums','Las luces','The terminal lights');
        return `<h2><strong>${heading}</strong><br> ${words.slice(heading.length+1)}</h2>`;
      }
      if(c.puzzleId===1&&i===1&&lang!=='eng'){
        const heading=L(lang,'Busqueu als terminals','Buscad en los terminales');
        if(words.startsWith(heading+' ')){
          return `<h2><strong>${heading}</strong></h2> <p class="c-card-detail">${words.slice(heading.length+1)}</p>`;
        }
      }
      return `<h2>${words.replace(/^(\S+)\s+/, '<strong>$1</strong><br> ')}</h2>`;
    };
    const actionCards=content.actions.map((txt,i)=>`<article class="c-card" data-card="${i+1}" aria-hidden="true" inert>
      <div class="c-card-number"><b>${String(i+1).padStart(2,'0')}</b><span>${L(lang,'PAS','PASO','STEP')}</span></div>
      <div class="c-card-art"${c.puzzleId===1&&i===2?'':' aria-hidden="true"'}>${content.arts[i]}</div>
      <div class="c-card-copy">${instruction(txt,i)}</div>
    </article>`).join('');
    return `<div class="j-blueprint c-briefing${content.rule?' c-with-rule':''}" data-reveal="0" data-puzzle="${c.puzzleId}" data-sequence="cards">
      <div class="b-heading c-heading"><h1>${t.name}</h1><div class="c-brand">${PyramidLogo.markup({progress:100*(c.completed||0)/(c.total||1),bloom:.18})}<span>${t.brand}</span></div></div>
      <div class="b-map c-body">
        <section class="c-objective b-layer" data-layer="0"><h2>${L(lang,'OBJECTIU','OBJETIVO','GOAL')}</h2><p>${t.objectiveTitle.replaceAll('<br>',' ')}</p></section>
        <section class="c-cards" aria-label="${L(lang,'Com es juga','Cómo se juega','How to play')}" style="--card-count:${content.actions.length}">${actionCards}</section>
        ${content.rule?`<p class="c-action-rule" data-card="${content.actions.length}" aria-hidden="true" inert>${content.rule}</p>`:''}
        ${t.scoringRule&&!c.puzzleScore?`<div class="c-score b-layer" data-layer="0"><img src="/static/images/redesign-v2/objects/points-medallion.svg" alt="${L(lang,'Puntuació','Puntuación','Scoring')}"><p>${t.scoringRule}</p></div>`:''}
      </div>${attention(c,lang)}</div>`;
  }
  function markup(c,t,lang){
    const g=graphics(c,lang);
    if([11,2,1,8,3,5,12,4,6].includes(c.puzzleId))return cards(c,t,lang,g);
    const reviewedBriefing=([11,2,3].includes(c.puzzleId)||c.reviewedBriefing)&&['es','ca'].includes(lang);
    if(reviewedBriefing){
      g.screen=`<p class="b-practice-objective">${t.objectiveTitle}</p>`;
      if([3,12].includes(c.puzzleId))g.tools=terminalButtons(c,lang);
      else if(c.puzzleId===8)g.tools=`<div class="b-art-row">${device(c,'token')}${terminalButtons(c,lang)}<span class="b-memory-example">${greek('alpha','red')}</span></div>`;
      else if(c.puzzleId===1)g.tools=`<div class="b-art-row">${device(c,'token','13')}${device(c,'terminal','5')}</div>`;
      else if(c.puzzleId===6)g.tools=`<div class="b-art-row"><div class="b-colour-token">${device(c,'token')}${dot('blue')}</div>${litTerminal(c)}</div>`;
      else g.tools=`<div class="b-art-row">${device(c,'token')}${device(c,'terminal')}${c.puzzleId===2?sym(4):''}</div>`;
      const actions=t.coordinateLead.split(' → ');
      g.interaction=`<div class="b-action-route${actions.length===4?' b-action-four':''}">${actions.map(txt=>`<span class="b-action"><span>${txt.replace(/\.$/,'')}</span></span>`).join(arrow)}</div>`;
      g.rule='';
    }
    if(t.scoringRule)g.screen=`<p class="b-practice-objective">${t.objectiveTitle}</p><p class="b-score-rule"><strong>${L(lang,'PUNTUACIÓ','PUNTUACIÓN','SCORING')}</strong>${t.scoringRule}</p>`;
    return `<div class="j-blueprint${reviewedBriefing?' b-practice-layout':''}" data-reveal="0" data-puzzle="${c.puzzleId}"><div class="b-heading"><div><h1>${t.name}</h1>${reviewedBriefing?'':`<p>${t.objectiveTitle.replaceAll('<br>',' ')}</p>`}</div>${reviewedBriefing?`<div class="p-brand b-practice-brand">${PyramidLogo.markup({progress:100*(c.completed||0)/(c.total||1),bloom:.28})}<span>${t.brand}</span></div>`:''}<div class="b-reveal-track" aria-hidden="true">${[L(lang,'Objectiu','Objetivo','Goal'),L(lang,'Eines','Herramientas','Tools'),L(lang,'Acció','Acción','Action'),...(c.attentionCopy?[L(lang,'Atenció','Atención','Attention')]:[])].map((label,i)=>`<span data-track="${i}"><b>0${i+1}</b>${label}</span>`).join('')}</div></div><div class="b-map"><div class="b-intro-mark" aria-hidden="true">${PyramidLogo.markup({className:'b-brand-pyramid',progress:100*(c.completed||0)/(c.total||8),bloom:.25})}</div><section class="b-screen-zone b-layer" data-layer="0"><h2><b>01</b>${reviewedBriefing?L(lang,'OBJECTIU','OBJETIVO','GOAL'):L(lang,'A LA PANTALLA','EN LA PANTALLA','ON THE SCREEN')}</h2><div class="b-monitor">${reviewedBriefing?'':'<div class="b-monitor-top"><i></i><i></i><i></i><span>LA PIRÀMIDE</span></div>'}<div class="b-monitor-art">${g.screen}</div></div></section><section class="b-tools-zone b-layer" data-layer="1" aria-hidden="true"><h2><b>02</b>${L(lang,'EINES','HERRAMIENTAS','IN YOUR HANDS')}</h2><div class="b-tools-art">${g.tools}</div></section><section class="b-interaction-zone b-layer" data-layer="2" aria-hidden="true"><h2><b>03</b>${reviewedBriefing?L(lang,'ACCIÓ','ACCIÓN','ACTION'):L(lang,'COM ACTUEU JUNTS','CÓMO ACTUÁIS JUNTOS','HOW YOU ACT TOGETHER')}</h2>${g.interaction}${g.rule?`<p class="b-rule">${g.rule}</p>`:''}</section></div>${attention(c,lang)}</div>`;
  }
  function attention(c,lang){
    const t=c.attentionCopy?.[lang];
    if(!t?.paragraphs.length)return '';
    const example=Number.isInteger(t.before)&&Number.isInteger(t.after)?`<div class="b-attention-example"><div>${sym(t.before)}<span>${L(lang,'SÍMBOL A LA PANTALLA','SÍMBOLO EN PANTALLA','SYMBOL ON THE SCREEN')}</span></div>${arrow}<div>${sym(t.after)}<span>${L(lang,'SÍMBOL QUE HEU DE BUSCAR','SÍMBOLO QUE DEBÉIS BUSCAR','SYMBOL TO FIND')}</span></div></div>`:'';
    return `<div class="b-attention" hidden><section class="b-attention-card" role="dialog" aria-modal="true" aria-labelledby="b-attention-title"><h2 id="b-attention-title">${L(lang,'ATENCIÓ','ATENCIÓN','ATTENTION')}</h2>${t.paragraphs.map(txt=>`<p>${txt}</p>`).join('')}${example}</section></div>`;
  }
  function elements(c,lang){
    const t=c.elementsCopy[lang]||c.elementsCopy.es;
    const number=(n,label)=>`<div class="b-equipment-number"><b>0${n}</b><span>${label}</span></div>`;
    const copy=(verb,lead)=>`<div class="b-equipment-copy"><h2>${verb}</h2><p>${lead}</p></div>`;
    const tiles=Array.from({length:10},(_,i)=>{const x=90+(i%5)*290,y=355+Math.floor(i/5)*225;return `<g class="ed-tile" style="--tile:${i}" transform="translate(${x} ${y})"><rect width="260" height="195" rx="12" fill="#142a35" stroke="#5d7886" stroke-width="2"/><text x="22" y="42" class="ed-tile-number">${i+1}</text><g class="ed-shape">${i%2?'<path d="M130 68l42 45-42 45-42-45z" fill="#bc9cef"/>':'<circle cx="130" cy="113" r="37" fill="#79ccfb"/>'}</g></g>`;}).join('');
    const monitor=`<div class="b-equipment-monitor ed-monitor" role="img" aria-label="${t.screenTitle}: ${t.demoLabel}"><svg viewBox="0 0 1600 900" aria-hidden="true"><rect x="5" y="5" width="1590" height="890" rx="25" fill="#35454e" stroke="#90a1a8" stroke-width="10"/><rect x="30" y="30" width="1540" height="840" rx="12" fill="#09131b"/><path d="M55 150H1545" stroke="#4b636f" stroke-width="3"/><text x="85" y="98" class="ed-demo-title">${t.demoLabel}</text><text x="1070" y="78" class="ed-hud-label">${t.screenItems[0]}</text><text x="1070" y="122" class="ed-hud-value">00:45</text><text x="1350" y="78" class="ed-hud-label">${t.screenItems[1]}</text><text x="1350" y="122" class="ed-hud-value">100</text><g class="ed-demo-instruction"><text x="85" y="240" class="ed-demo-title">${t.demoTitle}</text><path d="M85 285H1515" stroke="#79ccfb" stroke-width="5"/></g>${tiles}</svg></div>`;
    const callouts=[
      {i:0,x:619,y:218,d:'M619 218L455 260H255',tx:235,ty:269,anchor:'end'},
      {i:1,x:787,y:125,d:'M787 125L970 100H1100',tx:1120,ty:109,anchor:'start'},
      {i:2,x:706,y:162,d:'M706 162L530 90H255',tx:235,ty:99,anchor:'end'},
      {i:3,x:762,y:354,d:'M762 354L970 400H1100',tx:1120,ty:409,anchor:'start'}
    ];
    const terminal=`<div class="b-equipment-art ed-terminal-map"><img class="ed-terminal-thumbnail" src="${c.assets.terminal}" alt=""><svg viewBox="0 0 1400 540" role="img" aria-label="${t.parts.join(', ')}"><image href="${c.assets.terminal}" x="390" y="-30" width="620" height="620"/>${callouts.map(p=>`<g class="ed-callout" style="--part:${p.i}"><circle class="ed-target-halo" cx="${p.x}" cy="${p.y}" r="26"/><path d="${p.d}" pathLength="1"/><circle cx="${p.x}" cy="${p.y}" r="7"/><text x="${p.tx}" y="${p.ty}" text-anchor="${p.anchor}">${t.parts[p.i]}</text></g>`).join('')}</svg></div>`;
    const reader=`<div class="b-equipment-scan ed-scan" role="img" aria-label="${t.baseLabel} ${t.scanLabel}"><svg viewBox="0 0 1400 560" aria-hidden="true"><image href="${c.assets.terminal}" x="440" y="-40" width="650" height="650"/><path class="ed-reader-target" d="M578 193l111-56 79 58-112 61z"/><path class="ed-scan-route" d="M300 160Q440 80 620 180" pathLength="1"/><g class="ed-token-actor"><image class="ed-token-front" href="${c.assets.token}" width="270" height="270"/><image class="ed-token-bottom" href="${c.assets.tokenFiveStill}" x="25" y="25" width="220" height="220"/></g><g class="ed-base-detail"><image href="${c.assets.tokenFiveStill}" x="90" y="280" width="165" height="165"/><path d="M250 360H345"/><text x="80" y="490">${t.baseLabel}</text></g><text class="ed-scan-label" x="1120" y="100">${t.readerLabel}</text><path class="ed-reader-label" d="M1100 114H1040L660 218"/></svg></div>`;
    return `<div class="b-elements b-equipment b-equipment-focus b-equipment-visual" data-sequence="elements"><h1>${t.title}</h1><div class="b-elements-items"><section class="b-elements-screen" data-card="1" aria-hidden="true" inert>${number(1,t.screenTitle)}<div class="b-equipment-art">${monitor}</div>${copy(t.screenCue,t.screenLead)}</section><section class="b-elements-terminal" data-card="2" aria-hidden="true" inert>${number(2,t.terminalTitle)}${terminal}</section><section class="b-elements-token" data-card="3" aria-hidden="true" inert>${number(3,t.tokenTitle)}<div class="b-equipment-art b-equipment-token"><img src="${c.assets.token}" alt="${L(lang,'Token personal','Token personal','Personal token')}"></div>${reader}<p class="b-equipment-action">${t.scanLabel}</p><div class="b-equipment-handout" aria-hidden="true"><h2>${t.handoutTitle}</h2><p>${t.handoutLead}</p></div></section></div></div>`;
  }

  function revealIndex(c,screen,lang){
    if(screen==='objective')return 0;
    if(screen==='attention')return c.copy[lang].cardActions.length+1;
    const match=/^(?:card|elements|scoring-guide)-(\d+)$/.exec(screen);
    return match?Number(match[1]):-1;
  }
  function reveal(root,index){
    if(root.dataset.sequence){
      root.dataset.reveal=index;
      const cards=[...root.querySelectorAll('[data-card]')];
      const count=Math.max(...cards.map(el=>Number(el.dataset.card)));
      const equipment=root.classList.contains('b-equipment-focus'), handout=equipment&&index===4;
      if(equipment){
        root.querySelector('.b-equipment-handout').setAttribute('aria-hidden',String(!handout));
        root.querySelector('.b-equipment-handout').inert=!handout;
      }
      const attention=index>count;
      cards.forEach(el=>{
        const n=Number(el.dataset.card);
        const visible=n<=index&&(!handout||n===3);
        el.classList.toggle('is-past',equipment&&n<Math.min(index,3));
        el.classList.toggle('is-visible',visible);
        el.classList.toggle('is-current',Number(el.dataset.card)===(handout?3:index));
        el.setAttribute('aria-hidden',String(!visible));el.inert=!visible;
      });
      const overlay=root.querySelector('.b-attention');
      if(overlay){
        overlay.hidden=!attention;
        root.querySelectorAll('.b-heading,.b-map').forEach(el=>{el.inert=attention;el.setAttribute('aria-hidden',String(attention));});
      }
      return;
    }
    root.dataset.reveal=Math.min(index,2);
    const overlay=root.querySelector('.b-attention');
    if(overlay){
      overlay.hidden=index!==3;
      for(const el of root.querySelectorAll('.b-heading,.b-map')){el.inert=index===3;el.setAttribute('aria-hidden',String(index===3));}
    }
    root.querySelectorAll('[data-layer]').forEach(layer=>layer.setAttribute('aria-hidden',String(Number(layer.dataset.layer)>index)));
    root.querySelectorAll('[data-track]').forEach(item=>item.classList.toggle('is-active',Number(item.dataset.track)<=index));
  }
  function title(c,t,lang,equipment=false){
    const quiz=!equipment&&c.puzzleId===3;
    const heading=equipment?L(lang,'Coneixeu<br>els controls.','Conoced<br>los controles.','Learn<br>the controls.'):t.name;
    const role={11:['FAMILIARITZACIÓ','FAMILIARIZACIÓN','GETTING FAMILIAR'],2:['SEGUIR SENYALS','SEGUIR SEÑALES','FOLLOWING SIGNALS'],1:['COMBINAR INFORMACIÓ','COMBINAR INFORMACIÓN','COMBINING INFORMATION'],8:['RECONÈIXER SENYALS','RECONOCER SEÑALES','RECOGNISING SIGNALS'],3:['DECIDIR JUNTS','DECIDIR JUNTOS','DECIDING TOGETHER'],5:['PRECISIÓ','PRECISIÓN','PRECISION'],12:['COORDINACIÓ','COORDINACIÓN','COORDINATION'],4:['ESCOLTA','ESCUCHA','LISTENING'],6:['POSADA EN MARXA','PUESTA EN MARCHA','STARTING THE PROTOTYPE']}[c.puzzleId];
    const label=equipment?L(lang,'ABANS DE COMENÇAR','ANTES DE EMPEZAR','BEFORE WE BEGIN'):role?L(lang,...role):L(lang,'EL VOSTRE ASSAIG','VUESTRO ENSAYO','YOUR TEST');
    const name=quiz?`<h1 aria-label="${t.name}">${[...t.name].map((letter,i)=>`<span aria-hidden="true" style="--letter:${i}">${letter}</span>`).join('')}</h1><div class="b-quiz-tagline">${L(lang,'Compartiu el que sabeu. Decidiu junts.','Compartid lo que sabéis. Decidid juntos.','Share what you know. Decide together.')}</div>`:`<h1>${heading}</h1><div class="b-title-line" aria-hidden="true"></div>`;
    const artwork={11:'redesign-v2/objects/terminal_box.png',2:'redesign-v2/snakes/symbol_4.svg',1:'shared/piramide/token-principal.webp',8:'redesign-v2/memory-3d/alpha-red-pedestal.png',5:'shared/piramide/token-principal.webp',12:'redesign-v2/objects/buttons_panel_front.png',4:'redesign-v2/objects/terminal_box.png',6:'narrativa-electricidad/bombilla-apagada.png'};
    const art=quiz?'':`<img class="e-entry-art" src="${new URL('../images/'+(equipment?artwork[11]:artwork[c.puzzleId]||artwork[11]),scriptURL).href}" alt="">`;
    const lead=equipment?'':c.puzzleId===11?L(lang,'Una primera pràctica, sense puntuació.','Una primera práctica, sin puntuación.','A first practice, with no score.'):window.PyramidScore?.actions[c.puzzleId]?.[lang]||'';
    return `<div class="b-title-card ${quiz?'b-title-quiz':'e-entry'} ${c.puzzleId===6?'e-entry-final':''}"><div class="b-title-glow" aria-hidden="true"></div>${art}${c.puzzleId===6?'<div class="e-shade"></div>':''}${quiz?'<div class="b-quiz-beams" aria-hidden="true"><i></i><i></i></div>':''}<div class="b-title-brand">${PyramidLogo.markup({progress:100*(c.completed||0)/(c.total||1)})}<span>${L(lang,'La Piràmide','La Pirámide','The Pyramid')}</span></div><div class="b-title-copy"><p>${label}</p>${name}${lead&&!quiz?`<div class="e-entry-lead">${lead}</div>`:''}</div></div>`;
  }
  function scoringGuide(c,lang){
    return window.PyramidScoringGuide.markup(c,lang);
  }
  window.PyramidBriefing={markup,reveal,revealIndex,elements,title,scoringGuide};
})();
