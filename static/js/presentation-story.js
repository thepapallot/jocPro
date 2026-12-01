/* Field-test opening. Spanish narration follows the supplied recording; other voices are pending. */
(() => {
  const beats=[
  {
    "id": "need",
    "seconds": 9.6,
    "label": {
      "es": "Allí donde hace falta",
      "ca": "Allà on cal",
      "eng": "Where it is needed"
    },
    "voice": {
      "es": "Hay lugares donde encender una luz todavía depende de que llegue combustible, de que vuelva la red… o de que alguien encuentre otra solución.",
      "ca": "Hi ha llocs on encendre un llum encara depèn que arribi combustible, que torni la xarxa… o que algú trobi una altra solució.",
      "eng": "In some places, switching on a light still depends on fuel arriving, the grid coming back… or someone finding another solution."
    }
  },
  {
    "id": "prototype",
    "seconds": 12.9,
    "label": {
      "es": "Un prototipo portátil",
      "ca": "Un prototip portàtil",
      "eng": "A portable prototype"
    },
    "voice": {
      "es": "La Pirámide se ha construido para eso: para llevar electricidad allí donde hace falta. Un prototipo diseñado para ser transportado, desplegado y puesto en marcha sobre el terreno.",
      "ca": "La Piràmide s’ha construït per a això: per portar electricitat allà on cal. Un prototip dissenyat per ser transportat, desplegat i posat en marxa sobre el terreny.",
      "eng": "That is why the Pyramid was built: to bring electricity where it is needed. A prototype designed to be transported, deployed and started in the field."
    }
  },
  {
    "id": "terminals",
    "seconds": 10.7,
    "label": {
      "es": "Diez terminales. Un sistema.",
      "ca": "Deu terminals. Un sistema.",
      "eng": "Ten terminals. One system."
    },
    "voice": {
      "es": "Hasta ahora, sus componentes se han probado por separado. Ha llegado el momento de comprobar cómo funciona el conjunto. Y vosotros vais a estar a los mandos.",
      "ca": "Fins ara, els components s’han provat per separat. Ha arribat el moment de comprovar com funciona el conjunt. I vosaltres sereu als comandaments.",
      "eng": "Until now, its components have been tested separately. It is time to find out how they work together. And you will be at the controls."
    }
  },
  {
    "id": "mission",
    "seconds": 11.15,
    "label": {
      "es": "Vuestra misión",
      "ca": "La vostra missió",
      "eng": "Your mission"
    },
    "voice": {
      "es": "Vuestra misión es poner en marcha La Pirámide. Antes, realizaréis una serie de ensayos para comprobar cómo responde el sistema cuando trabajáis con sus diez terminales.",
      "ca": "La vostra missió és posar en marxa La Piràmide. Abans, fareu una sèrie d’assaigs per comprovar com respon el sistema quan treballeu amb els deu terminals.",
      "eng": "Your mission is to start the Pyramid. First, you will carry out a series of tests to see how the system responds when you work with its ten terminals."
    }
  },
  {
    "id": "cooperation",
    "seconds": 8.29,
    "label": {
      "es": "Encontrad.",
      "ca": "Trobeu.",
      "eng": "Find."
    },
    "voice": {
      "es": "Necesitaréis ingenio, memoria, observación y precisión. Pero, sobre todo, tendréis que comunicaros.",
      "ca": "Necessitareu enginy, memòria, observació i precisió. Però, sobretot, us haureu de comunicar.",
      "eng": "You will need ingenuity, memory, observation and precision. Above all, you will need to communicate."
    }
  },
  {
    "id": "cooperation-share",
    "seconds": 6.24,
    "label": {
      "es": "Compartid.",
      "ca": "Compartiu.",
      "eng": "Share."
    },
    "voice": {
      "es": "La información estará repartida. Puede que encontréis la señal que otra persona lleva buscando.",
      "ca": "La informació estarà repartida. Potser trobareu el senyal que una altra persona busca.",
      "eng": "Information will be shared across the terminals. You might find the signal someone else is looking for,"
    }
  },
  {
    "id": "cooperation-alert",
    "seconds": 3.72,
    "label": {
      "ca": "Descobriu.",
      "es": "Descubrid.",
      "eng": "Discover."
    },
    "voice": {
      "ca": "O que descobriu informació clau per superar el repte.",
      "es": "O que descubráis información clave para superar el reto.",
      "eng": "Or discover key information to complete the challenge."
    }
  },
  {
    "id": "journey",
    "seconds": 4.75,
    "label": {
      "es": "Primero, los controles",
      "ca": "Primer, els controls",
      "eng": "First, the controls"
    },
    "voice": {
      "ca": "Començareu amb un Simulacre Inicial per familiaritzar-vos amb els controls.",
      "es": "Comenzaréis con un Simulacro Inicial para familiarizaros con los controles.",
      "eng": "You will begin with an Initial Simulation to get familiar with the controls."
    }
  },
  {
    "id": "points",
    "seconds": 17.07,
    "label": {
      "es": "Un único marcador",
      "ca": "Un únic marcador",
      "eng": "One shared score"
    },
    "voice": {
      "ca": "Després començaran les primeres proves. Quan les supereu, guanyareu punts que se sumaran en un únic marcador: el resultat de tot l’equip. A mig camí, arribarà el QUIZ: un canvi de ritme per compartir el que sabeu i decidir junts.",
      "es": "Después empezarán las primeras pruebas. Cuando las superéis, ganaréis puntos que se sumarán a un único marcador: el resultado de todo el equipo. A mitad de camino, llegará el QUIZ: un cambio de ritmo para compartir lo que sabéis y decidir juntos.",
      "eng": "Then the first tests begin. When you complete them, you will earn points that add up on one shared scoreboard: the whole team’s result. Halfway through comes the QUIZ: a change of pace to share what you know and decide together."
    },
    "quizAtMs": 10330,
    "quizVoice": {
      "ca": "A mig camí, arribarà el QUIZ: un canvi de ritme per compartir el que sabeu i decidir junts.",
      "es": "A mitad de camino, llegará el QUIZ: un cambio de ritmo para compartir lo que sabéis y decidir juntos.",
      "eng": "Halfway through comes the QUIZ: a change of pace to share what you know and decide together."
    }
  },
  {
    "id": "finale",
    "seconds": 8.28,
    "label": {
      "ca": "L’empenta final",
      "es": "El empujón final",
      "eng": "The final push"
    },
    "voice": {
      "ca": "Més endavant, us esperen nous reptes que us portaran fins a l’«empenta final», on tot l’equip ho haurà de donar tot.",
      "es": "Más adelante, os esperan nuevos retos que os llevarán hasta el «empujón final», donde todo el equipo tendrá que darlo todo.",
      "eng": "Further on, new challenges will take you to the “final push”, where the whole team will need to give it everything."
    }
  },
  {
    "id": "call",
    "seconds": 5.65,
    "label": {
      "ca": "Ara us toca actuar",
      "es": "Ahora os toca actuar",
      "eng": "Now it is time to act"
    },
    "voice": {
      "ca": "En acabar, coneixereu el vostre resultat. Ara us toca actuar!",
      "es": "Al terminar, conoceréis vuestro resultado. ¡Ahora os toca actuar!",
      "eng": "At the end, you will see your result. Now it is time to act!"
    }
  },
  {
    "id": "team-name",
    "seconds": 4.076,
    "label": {
      "es": "Elegir el nombre",
      "ca": "Triar el nom",
      "eng": "Choose a name"
    },
    "voice": {
      "ca": "Haureu de prendre la primera decisió en equip: escollir un nom.",
      "es": "Deberéis tomar vuestra primera decisión en equipo: Escoger un nombre.",
      "eng": "You must make your first decision as a team: choose a name."
    },
    "holdAfter": true
  },
  {
    "id": "team-name-shown",
    "seconds": 0,
    "label": {
      "es": "Nombre del equipo",
      "ca": "Nom de l’equip",
      "eng": "Team name"
    },
    "voice": {
      "es": "Avanza cuando el equipo esté listo para conocer los controles.",
      "ca": "Avança quan l’equip estigui a punt per conèixer els controls.",
      "eng": "Continue when the team is ready to learn the controls."
    }
  }
];
  // Editorial subtitle groups preserve every word of the approved voice script.
  // Other languages use provisional reading times; Spanish follows the supplied MP3.
  function splitSubtitle(text){
    const sentences=text.match(/[^.!?…]+(?:[.!?…]+|$)/g)||[];
    const chunks=[];
    for(const sentence of sentences){
      let rest=sentence.trim();
      while(rest.length>100){
        const candidate=rest.slice(0,101);
        const punctuation=[...candidate.matchAll(/[,;:]\s/g)].map(m=>m.index+1).filter(i=>i>=30);
        const cut=punctuation.at(-1)||candidate.lastIndexOf(' ');
        chunks.push(rest.slice(0,cut).trim());rest=rest.slice(cut).trim();
      }
      if(rest)chunks.push(rest);
    }
    return chunks.map(chunk=>{
      if(chunk.length<=50)return chunk;
      const breaks=[...chunk.matchAll(/ /g)].map(m=>m.index).filter(i=>i<=56&&chunk.length-i-1<=56);
      // Keep articles and short prepositions with the phrase they introduce.
      const score=i=>Math.abs(chunk.length/2-i)+(/\b(de|del|el|la|los|las|un|una|en|y|que|al|els|les|i|the|a|an|to|of|and)$/i.test(chunk.slice(0,i))?30:0);
      const cut=breaks.sort((a,b)=>score(a)-score(b))[0];
      return cut===undefined?chunk:chunk.slice(0,cut)+'\n'+chunk.slice(cut+1);
    });
  }
  function provisionalCues(text,durationMs){
      const groups=durationMs?splitSubtitle(text):[];
      const weights=groups.map(t=>Math.max(32,t.length)),total=weights.reduce((n,w)=>n+w,0);
      let elapsed=0;
      return groups.map((text,i)=>{
        const startMs=Math.round(elapsed);elapsed+=durationMs*weights[i]/total;
        return {startMs,endMs:i===groups.length-1?durationMs:Math.round(elapsed),text};
      });
  }
  for(const b of beats)b.subtitles=Object.fromEntries(['es','ca','eng'].map(lang=>{
    const timing=recording(lang)?.beats[b.id];
    return [lang,timing?timing.cues.map(c=>({...c,startMs:c.startMs-timing.startMs,endMs:c.endMs-timing.startMs})):provisionalCues(b.voice[lang],Math.round(b.seconds*1000))];
  }));
  const withoutQuiz=new WeakMap();
  function recording(language,journey){
    const profile=window.PyramidOpeningRecordings?.[language==='en'?'eng':language];
    if(profile?.story!=='electricity-2026-12-01')return null;
    if(!journey||journey.trivialId)return profile;
    if(!withoutQuiz.has(profile)){
      const points=profile.beats.points;
      withoutQuiz.set(profile,{...profile,beats:{...profile.beats,points:{...points,endMs:points.quizStartMs,cues:points.cues.filter(c=>c.startMs<points.quizStartMs)}}});
    }
    return withoutQuiz.get(profile);
  }
  function forJourney(journey){
    return beats.map(b=>{
      if(b.id!=='points'||!journey||journey.trivialId)return {...b};
      const voice=Object.fromEntries(Object.entries(b.voice).map(([lang,text])=>[lang,text.replace(' '+b.quizVoice[lang],'')]));
      return {...b,seconds:b.quizAtMs/1000,quizAtMs:null,voice,
        subtitles:Object.fromEntries(Object.entries(voice).map(([lang,text])=>[lang,recording(lang)?b.subtitles[lang].filter(c=>c.startMs<b.quizAtMs).map(c=>({...c,endMs:Math.min(c.endMs,b.quizAtMs)})):provisionalCues(text,b.quizAtMs)]))};
    });
  }
  window.PyramidOpeningStory={beats,recording,forJourney,
    duration:beat=>Math.round(beat.seconds*1000),
    subtitleAt(beat,language,elapsedMs){
      const lang=language==='en'?'eng':language,profile=recording(lang),timing=profile?.beats[beat?.id];
      const cues=timing?timing.cues.map(c=>({...c,startMs:c.startMs-timing.startMs,endMs:c.endMs-timing.startMs})):beat?.subtitles?.[lang];
      if(elapsedMs>=Math.round((beat?.seconds||0)*1000))return '';
      return cues?.find(c=>elapsedMs>=c.startMs&&elapsedMs<c.endMs)?.text||'';
    }
  };
})();
