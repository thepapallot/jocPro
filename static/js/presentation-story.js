/* Electricity field-test story. New voice recordings are pending; old recordings
   belong to the previous narrative and must not run against these subtitles. */
(() => {
  const beats=[
  {
    "id": "need",
    "seconds": 14,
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
    "seconds": 14,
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
    "seconds": 12,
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
    "seconds": 16,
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
    "seconds": 7,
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
    "seconds": 8,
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
    "seconds": 8,
    "label": {
      "es": "Avisad.",
      "ca": "Aviseu.",
      "eng": "Let others know."
    },
    "voice": {
      "es": "O que descubráis dónde hace falta un token y tengáis que avisar a quien lo lleva.",
      "ca": "O descobrireu on cal un token i haureu d’avisar qui el porta.",
      "eng": "or discover where a token is needed and alert its owner."
    }
  },
  {
    "id": "tokens",
    "seconds": 12,
    "label": {
      "es": "Un token por persona",
      "ca": "Un token per persona",
      "eng": "One token per person"
    },
    "voice": {
      "es": "Para llevar a cabo vuestra misión disponéis de diez terminales. Cada uno de vosotros recibirá un token, que deberá conservar durante toda la experiencia.",
      "ca": "Per dur a terme la missió disposeu de deu terminals. Cadascun de vosaltres rebrà un token, que haurà de conservar durant tota l’experiència.",
      "eng": "You have ten terminals to carry out your mission. Each of you will receive a token to keep throughout the experience."
    }
  },
  {
    "id": "tools",
    "seconds": 14,
    "label": {
      "es": "Un único equipo",
      "ca": "Un únic equip",
      "eng": "One team"
    },
    "voice": {
      "es": "La pantalla compartida os indicará qué necesita cada ensayo. Compartid lo que encontréis, repartid las tareas y coordinad vuestras acciones. Formáis un único equipo y todas vuestras aportaciones cuentan para el mismo resultado.",
      "ca": "La pantalla compartida us indicarà què necessita cada assaig. Compartiu el que trobeu, repartiu les tasques i coordineu les accions. Formeu un únic equip i totes les aportacions compten per al mateix resultat.",
      "eng": "The shared screen will show what each test needs. Share what you find, divide the tasks and coordinate your actions. You are one team, and every contribution counts towards the same result."
    }
  },
  {
    "id": "journey",
    "seconds": 11,
    "label": {
      "es": "Primero, los controles",
      "ca": "Primer, els controls",
      "eng": "First, the controls"
    },
    "voice": {
      "es": "Comenzaréis con un Simulacro Inicial para familiarizaros con los controles. Esta primera práctica no tendrá puntuación.",
      "ca": "Començareu amb un Simulacre Inicial per familiaritzar-vos amb els controls. Aquesta primera pràctica no tindrà puntuació.",
      "eng": "You will begin with Initial Simulation to get familiar with the controls. This first practice has no score."
    }
  },
  {
    "id": "points",
    "seconds": 12,
    "label": {
      "es": "Un único marcador",
      "ca": "Un únic marcador",
      "eng": "One shared score"
    },
    "voice": {
      "es": "Después empezarán los ensayos. Los puntos que consigáis se sumarán a un único marcador: el resultado de todo el equipo. Cada ensayo superado iluminará una nueva parte de La Pirámide.",
      "ca": "Després començaran els assaigs. Els punts que aconseguiu se sumaran en un únic marcador: el resultat de tot l’equip. Cada assaig superat il·luminarà una nova part de La Piràmide.",
      "eng": "Then the tests begin. Your points will add up on one shared scoreboard: the whole team’s result. Each completed test will light up another part of the Pyramid."
    }
  },
  {
    "id": "finale",
    "seconds": 13,
    "label": {
      "es": "Un minuto. Diez terminales.",
      "ca": "Un minut. Deu terminals.",
      "eng": "One minute. Ten terminals."
    },
    "voice": {
      "es": "La última prueba será la Carga Final. Tendréis que mantener los diez terminales activos durante un minuto completo para poner en marcha el prototipo.",
      "ca": "L’última prova serà la Càrrega Final. Haureu de mantenir els deu terminals actius durant un minut complet per posar en marxa el prototip.",
      "eng": "The last test is Final Charge. You will need to keep all ten terminals active for a full minute to start the prototype."
    }
  },
  {
    "id": "call",
    "seconds": 12,
    "label": {
      "es": "Ahora os toca a vosotros",
      "ca": "Ara us toca a vosaltres",
      "eng": "Now it is your turn"
    },
    "voice": {
      "es": "Al terminar, conoceréis vuestro resultado conjunto. Hasta aquí llegan las comprobaciones del laboratorio. Ahora os toca a vosotros.",
      "ca": "En acabar, coneixereu el vostre resultat conjunt. Fins aquí arriben les comprovacions del laboratori. Ara us toca a vosaltres.",
      "eng": "At the end, you will see your shared result. This is as far as the laboratory checks can take us. Now it is your turn."
    }
  },
  {
    "id": "hold",
    "seconds": 0,
    "label": {
      "es": "Reparto de tokens",
      "ca": "Repartiment de tokens",
      "eng": "Token handout"
    },
    "voice": {
      "es": "Reparte un token por persona. Cada cual lo conserva hasta el final. Cuando todos lo tengan, abre la elección del nombre del equipo.",
      "ca": "Reparteix un token per persona. Cadascú el conserva fins al final. Quan tothom en tingui, obre la tria del nom de l’equip.",
      "eng": "Hand out one token per person to keep until the end. Once everyone has one, open the team name screen."
    }
  },
  {
    "id": "team-name",
    "seconds": 0,
    "label": {
      "es": "Elegir el nombre",
      "ca": "Triar el nom",
      "eng": "Choose a name"
    },
    "voice": {
      "es": "Guarda el nombre elegido por el equipo para mostrarlo en pantalla.",
      "ca": "Desa el nom triat per l’equip per mostrar-lo a la pantalla.",
      "eng": "Save the team’s chosen name to show it on screen."
    }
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
  // Timings are provisional, weighted by reading length inside each visual beat.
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
  for(const b of beats){
    b.subtitles={};
    for(const lang of ['es','ca','eng']){
      const groups=b.seconds?splitSubtitle(b.voice[lang]):[];
      const weights=groups.map(t=>Math.max(32,t.length)),total=weights.reduce((n,w)=>n+w,0);
      let elapsed=0;
      b.subtitles[lang]=groups.map((text,i)=>{
        const startMs=Math.round(elapsed);elapsed+=b.seconds*1000*weights[i]/total;
        return {startMs,endMs:i===groups.length-1?b.seconds*1000:Math.round(elapsed),text};
      });
    }
  }
  const recording=()=>null;
  window.PyramidOpeningStory={beats,recording,
    duration:beat=>beat.seconds*1000,
    subtitleAt(beat,language,elapsedMs){return beat?.subtitles?.[language==='en'?'eng':language]?.find(c=>elapsedMs>=c.startMs&&elapsedMs<c.endMs)?.text||'';},
    forJourney:()=>beats.map(b=>({...b}))
  };
})();
