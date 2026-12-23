/* Full player journey. Each puzzle owns its copy and visual example.
   Default order mirrors config.py; /test passes its configured order in the URL. */
(() => {
  const params = new URLSearchParams(location.search);
  const page=window.PYRAMID_PAGE;
  const scriptURL = document.currentScript.src;
  const asset = path => new URL('../images/' + path, scriptURL).href;
  const sums = {
    id: 'sumas',
    puzzleId: 1,
    gamePath: '/puzzle/1',
    steps: ['cover', 'objective', 'example', 'coordination', 'ready'],
    example: Object.freeze({token: 13, terminal: 5, result: 18, targets: [18, 23, 31, 40]}),
    assets: Object.freeze({token: asset('shared/piramide/token-principal.webp'), tokenFive: asset('shared/piramide/token-base-05.gif'), tokenFiveStill: asset('shared/piramide/token-base-05.webp'), tokenThirteen: asset('shared/piramide/token-base-13.gif'), tokenThirteenStill: asset('shared/piramide/token-base-13.webp'), symbol: asset('shared/piramide/simbol.svg'), terminal: asset('redesign-v2/objects/terminal_box.png'), terminalFive: asset('redesign-v2/objects/terminal_box_05_sky_blue.png'), terminalLit: asset('redesign-v2/objects/terminal_box_sky_blue.png'), terminalAlpha: asset('redesign-v2/objects/terminal_box_alpha_sky_blue.png'), terminalBeta: asset('redesign-v2/objects/terminal_box_beta_sky_blue.png'), buttonsPanel: asset('redesign-v2/objects/buttons_panel_front.png')}),
    copy: {
      ca: {
        name: window.PyramidPuzzleNames.name(1,'ca'), nextChallenge: 'La següent prova', brand: 'La Piràmide',
        coverTitle: 'CÀLCUL<br>EXTREM', slogan: 'El repte és de tots.', coverLead: 'Combineu els vostres valors.<br>Completeu el repte junts.',
        objectiveTitle: 'UN OBJECTIU<br>COMPARTIT.', objectiveLead: 'Completeu tots els resultats<br>que apareixen a la pantalla.', targetLabel: 'Resultats de mostra',
        exampleTitle: 'COM FUNCIONA?', exampleLead: 'El valor del token + el valor del terminal.', exampleLabel: 'Exemple', token: 'El vostre token', terminal: 'Un terminal', result: 'Un resultat objectiu',
        coordinateTitle: 'COORDINEU-VOS.', coordinateLead: 'Cada resultat, una sola vegada.', solved: 'Ja completat', pending: 'Pendent', warning: 'Després de deu reinicis, les sumes repetides s’ignoren.',
        readyTitle: 'TOTHOM<br>PREPARAT?', readyLead: 'Deu terminals. Un únic equip.', readyFooter: 'El GM dona el senyal de sortida.',
        countdownLabel: 'Comencem tots alhora', go: 'JA!',
        footers: ['Escolteu el Game Master.', 'Busqueu les combinacions que necessiteu.', 'Relacioneu el token amb el terminal.', 'Parleu-vos. Compartiu les combinacions.', 'El GM dona el senyal de sortida.'],
        stepLabels: ['Presentació', 'Objectiu', 'Exemple', 'Coordinació', 'Preparats'],
        notes: [
          'Presenta el nom de la prova i el repte compartit. Aquesta pantalla es manté fins que decideixis avançar.',
          'Explica que cal completar tots els resultats de la pantalla. Els quatre números són només una mostra visual; no són la partida.',
          'Mostra el token 13 i el terminal 5. Prem «Mostrar resultat» per descobrir el 18 i repeteix l’exemple si cal.',
          'Explica que, després de deu reinicis, repetir una suma resolta no té cap efecte. Una suma inexistent o el temps esgotat encara reinicien la ronda.',
          'Comprova que els jugadors estan preparats. Només «Començar» o Enter activa el compte enrere i l’entrada al joc.'
        ]
      },
      es: {
        name: window.PyramidPuzzleNames.name(1,'es'), nextChallenge: 'La siguiente prueba', brand: 'La Pirámide',
        coverTitle: 'CÁLCULO<br>EXTREMO', slogan: 'El reto es de todos.', coverLead: 'Combinad vuestros valores.<br>Completad el reto juntos.',
        objectiveTitle: 'UN OBJETIVO<br>COMPARTIDO.', objectiveLead: 'Completad todos los resultados<br>que aparecen en la pantalla.', targetLabel: 'Resultados de ejemplo',
        exampleTitle: '¿CÓMO FUNCIONA?', exampleLead: 'El valor del token + el valor del terminal.', exampleLabel: 'Ejemplo', token: 'Vuestro token', terminal: 'Un terminal', result: 'Un resultado objetivo',
        coordinateTitle: 'COORDINAOS.', coordinateLead: 'Cada resultado, una sola vez.', solved: 'Ya completado', pending: 'Pendiente', warning: 'Tras diez reinicios, las sumas repetidas se ignoran.',
        readyTitle: '¿TODOS<br>PREPARADOS?', readyLead: 'Diez terminales. Un único equipo.', readyFooter: 'El GM da la señal de salida.',
        countdownLabel: 'Empezamos todos a la vez', go: '¡YA!',
        footers: ['Escuchad al Game Master.', 'Buscad las combinaciones que necesitáis.', 'Relacionad el token con el terminal.', 'Hablad. Compartid las combinaciones.', 'El GM da la señal de salida.'],
        stepLabels: ['Presentación', 'Objetivo', 'Ejemplo', 'Coordinación', 'Preparados'],
        notes: [
          'Presenta el nombre de la prueba y el reto compartido. Esta pantalla espera hasta que decidas avanzar.',
          'Explica que hay que completar todos los resultados de la pantalla. Los cuatro números son una muestra visual; no son la partida.',
          'Muestra el token 13 y el terminal 5. Pulsa «Mostrar resultat» para descubrir el 18 y repite el ejemplo si hace falta.',
          'Explica que, tras diez reinicios, repetir una suma resuelta no tiene efecto. Una suma inexistente o el tiempo agotado siguen reiniciando la ronda.',
          'Comprueba que los jugadores están preparados. El control «Comenzar partida real» del GM activa la cuenta atrás y la entrada al juego.'
        ]
      },
      eng: {
        name: window.PyramidPuzzleNames.name(1,'eng'), nextChallenge: 'The next challenge', brand: 'La Piràmide',
        coverTitle: 'EXTREME<br>CALCULATION', slogan: 'One team. One shared challenge.', coverLead: 'Combine your values.<br>Complete the challenge together.',
        objectiveTitle: 'ONE SHARED<br>OBJECTIVE.', objectiveLead: 'Complete every target number<br>shown on the screen.', targetLabel: 'Example targets',
        exampleTitle: 'HOW DOES IT WORK?', exampleLead: 'The token value + the terminal value.', exampleLabel: 'Example', token: 'Your token', terminal: 'A terminal', result: 'A target number',
        coordinateTitle: 'WORK TOGETHER.', coordinateLead: 'Complete each target only once.', solved: 'Completed', pending: 'Pending', warning: 'After ten restarts, repeated sums are ignored.',
        readyTitle: 'EVERYONE<br>READY?', readyLead: 'Ten terminals. One team.', readyFooter: 'The GM gives the starting signal.',
        countdownLabel: 'We start together', go: 'GO!',
        footers: ['Listen to the Game Master.', 'Find the combinations you need.', 'Match a token with a terminal.', 'Talk. Share your combinations.', 'The GM gives the starting signal.'],
        stepLabels: ['Introduction', 'Objective', 'Example', 'Coordination', 'Ready'],
        notes: [
          'Introduce the challenge and the shared goal. This screen waits until you advance.',
          'Explain that every target on the screen must be completed. These four numbers are an illustration, not the live game.',
          'Show token 13 and terminal 5. Use «Mostrar resultat» to reveal 18 and repeat the example if needed.',
          'Explain that after ten restarts, repeating a completed sum has no effect. A sum not on the board or a timeout still restarts the round.',
          'Check that everyone is ready. Only «Començar» or Enter starts the countdown and enters the game.'
        ]
      }
    }
  };
  const local = (ca,es,eng) => ({ca,es,eng});
  const common = {
    ca: {nextChallenge:'La següent prova',brand:'La Piràmide',slogan:'El repte és de tots.',readyTitle:'TOTHOM<br>PREPARAT?',readyLead:'Deu terminals. Un únic equip.',countdownLabel:'Comencem tots alhora',go:'JA!',stepLabels:['Presentació','Objectiu','Exemple','Coordinació','Preparats'],footers:['Escolteu el Game Master.','Un objectiu compartit.','Exemple: no és la partida.','Parleu-vos. Organitzeu-vos.','El GM dona el senyal de sortida.'],solved:'Ja completat',pending:'Pendent',exampleLabel:'Exemple'},
    es: {nextChallenge:'La siguiente prueba',brand:'La Pirámide',slogan:'El reto es de todos.',readyTitle:'¿TODOS<br>PREPARADOS?',readyLead:'Diez terminales. Un único equipo.',countdownLabel:'Empezamos todos a la vez',go:'¡YA!',stepLabels:['Presentación','Objetivo','Ejemplo','Coordinación','Preparados'],footers:['Escuchad al Game Master.','Un objetivo compartido.','Ejemplo: no es la partida.','Hablad. Organizaos.','El GM da la señal de salida.'],solved:'Completado',pending:'Pendiente',exampleLabel:'Ejemplo'},
    eng: {nextChallenge:'The next challenge',brand:'La Piràmide',slogan:'One team. One shared challenge.',readyTitle:'EVERYONE<br>READY?',readyLead:'Ten terminals. One team.',countdownLabel:'We start together',go:'GO!',stepLabels:['Introduction','Objective','Example','Coordination','Ready'],footers:['Listen to the Game Master.','One shared goal.','Example: not the live game.','Talk. Organise yourselves.','The GM gives the starting signal.'],solved:'Completed',pending:'Pending',exampleLabel:'Example'}
  };
  // No fixed round counts, time limits or penalties copied from obsolete voiceovers.
  const puzzles = [
    {id:11,key:'practice',title:local('PRIMER<br>CONTACTE','PRIMER<br>CONTACTO','FIRST<br>CONTACT'),goal:local('CONEIXEU<br>EL SISTEMA.','Familiarizarse con el sistema siguiendo las instrucciones de la pantalla.','LEARN<br>THE SYSTEM.'),lead:local('Seguiu les accions de la pantalla, pas a pas.','Familiarizarse con el sistema siguiendo las instrucciones de la pantalla.','Follow the actions on screen, step by step.'),demo:local('Token → terminal → botó indicat','Tokens y terminales.','Token → terminal → indicated button'),team:local('OBSERVEU.<br>APRENEU.','OBSERVAD.<br>APRENDED.','WATCH.<br>LEARN.'),rule:local('Mentre una persona actua, les altres segueixen la seqüència.','Mirad la pantalla → realizad la acción indicada → esperad la siguiente instrucción.','While one person acts, everyone else follows the sequence.')},
    {id:2,key:'maze',title:local('UN CAMÍ<br>COMPARTIT','UN CAMINO<br>COMPARTIDO','A SHARED<br>PATH'),goal:local('COMPLETEU<br>LA SERP.','COMPLETAD<br>LA SERPIENTE.','COMPLETE<br>THE SNAKE.'),lead:local('Busqueu la serp del vostre token i trobeu les seves formes als terminals, en ordre.','Buscad la serpiente de vuestro token y encontrad sus formas en los terminales, en orden.','Find your token’s snake and match its shapes at the terminals, in order.'),demo:local('Normal: mateix símbol. Alarma: símbol contrari.','Normal: mismo símbolo. Alarma: símbolo contrario.','Normal: matching symbol. Alarm: opposite symbol.'),team:local('ADAPTEU<br>EL CAMÍ.','ADAPTAD<br>EL CAMINO.','ADAPT<br>YOUR PATH.'),rule:local('Quan s’activa l’alarma, canvia la correspondència dels símbols.','Cuando se activa la alarma, cambia la correspondencia de los símbolos.','When the alarm starts, the symbol mapping changes.')},
    {id:3,key:'quiz',title:local('DECIDIU<br>JUNTS','DECIDID<br>JUNTOS','DECIDE<br>TOGETHER'),goal:local('CLASSIFIQUEU<br>LES OPCIONS.','CLASIFICAD<br>LAS OPCIONES.','CLASSIFY<br>THE OPTIONS.'),lead:local('Cada número correspon a un terminal. Decidiu si la seva opció compleix la pregunta.','Cada número corresponde a un terminal. Decidid si su opción cumple la pregunta.','Each number corresponds to a terminal. Decide whether its option matches the question.'),demo:local('Terminal 3: verd si l’opció encaixa; vermell si no.','Terminal 3: verde si la opción encaja; rojo si no.','Terminal 3: green if the option matches; red if it does not.'),team:local('COMPARTIU<br>EL QUE SABEU.','COMPARTID<br>LO QUE SABÉIS.','SHARE<br>WHAT YOU KNOW.'),rule:local('Cada terminal respon la seva opció. Ajudeu-vos abans de prémer.','Cada terminal responde su opción. Ayudaos antes de pulsar.','Each terminal answers its own option. Help each other before pressing.')},
    {id:8,key:'memory',title:local('RECORDEU<br>JUNTS','RECORDAD<br>JUNTOS','REMEMBER<br>TOGETHER'),goal:local('MEMORITZEU<br>LES DUES LLETRES GREGUES.','MEMORIZAD<br>LAS DOS LETRAS GRIEGAS.','REMEMBER<br>BOTH GREEK LETTERS.'),lead:local('Busqueu el número del vostre token a la pantalla i recordeu les dues lletres gregues amb els seus colors.','Buscad el número de vuestro token en la pantalla y recordad las dos letras griegas con sus colores.','Find your token number on the screen and remember both Greek letters and their colours.'),demo:local('Token → dues lletres gregues i colors → dos terminals','Token → dos letras griegas y colores → dos terminales','Token → two Greek letters and colours → two terminals'),team:local('OBSERVEU.<br>RECORDEU.','OBSERVAD.<br>RECORDAD.','WATCH.<br>REMEMBER.'),rule:local('Quan desapareguin, passeu el vostre token pels dos terminals corresponents, en qualsevol ordre.','Cuando desaparezcan, pasad vuestro token por los dos terminales correspondientes, en cualquier orden.','Once they disappear, scan your token at the two matching terminals, in either order.')},
    {id:10,key:'segments',title:local('COLORS<br>EN EQUIP','COLORES<br>EN EQUIPO','COLOURS<br>AS A TEAM'),goal:local('COMPLETEU<br>ELS COLORS.','COMPLETAD<br>LOS COLORES.','COMPLETE<br>THE COLOURS.'),lead:local('Cada terminal té una combinació objectiu.','Cada terminal tiene una combinación objetivo.','Each terminal has a target combination.'),demo:local('Descobriu els vostres colors i aporteu-los on calgui.','Descubrid vuestros colores y aportadlos donde hagan falta.','Discover your colours and use them where they are needed.'),team:local('COMBINEU<br>ELS TOKENS.','COMBINAD<br>LOS TOKENS.','COMBINE<br>YOUR TOKENS.'),rule:local('Un mateix terminal pot necessitar l’aportació de diferents tokens.','Un mismo terminal puede necesitar la aportación de distintos tokens.','One terminal may need contributions from several tokens.')},
    {id:5,key:'time',title:local('EL TEMPS<br>A LES MANS','EL TIEMPO<br>EN LAS MANOS','TIME<br>IN YOUR HANDS'),goal:local('COMPTEU<br>AMB PRECISIÓ.','CONTAD<br>CON PRECISIÓN.','COUNT<br>PRECISELY.'),lead:local('Mesureu mentalment el temps indicat a la pantalla.','Medid mentalmente el tiempo indicado en la pantalla.','Count the time shown on screen in your head.'),demo:local('Llum encesa → compteu → passeu el token','Luz encendida → contad → pasad el token','Light on → count → scan your token'),team:local('CADA TERMINAL.<br>EL SEU SENYAL.','CADA TERMINAL.<br>SU SEÑAL.','EACH TERMINAL.<br>ITS OWN SIGNAL.'),rule:local('Comenceu quan s’encengui la vostra llum.','Empezad cuando se encienda vuestra luz.','Start when your light turns on.')},
    {id:12,key:'buttons',title:local('PREMEU<br>JUNTS','PULSAD<br>JUNTOS','PRESS<br>TOGETHER'),goal:local('REPRODUÏU<br>EL PATRÓ.','REPRODUCID<br>EL PATRÓN.','MATCH<br>THE PATTERN.'),lead:local('Cada bola pendent indica un botó del mateix color que cal prémer.','Cada bola pendiente indica un botón del mismo color que hay que pulsar.','Each remaining ball indicates a button of the same colour to press.'),demo:local('Dues boles blaves → dos botons blaus premuts','Dos bolas azules → dos botones azules pulsados','Two blue balls → two blue buttons held'),team:local('REPARTIU.<br>PREMEU.','REPARTID.<br>PULSAD.','DISTRIBUTE.<br>PRESS.'),rule:local('La prova se supera quan no falta ni sobra cap botó de cap color.','La prueba se supera cuando no falta ni sobra ningún botón de ningún color.','The challenge is complete when no colour has missing or extra buttons.')},
    {id:4,key:'music',title:local('UN SOL<br>RITME','UN SOLO<br>RITMO','ONE SHARED<br>RHYTHM'),goal:local('RECONSTRUÏU<br>LA CANÇÓ.','RECONSTRUID<br>LA CANCIÓN.','REBUILD<br>THE SONG.'),lead:local('Escolteu, localitzeu els fragments i ordeneu-los.','Escuchad, localizad los fragmentos y ordenadlos.','Listen, find the fragments and put them in order.'),demo:local('Per registrar: botó verd → token → següent fragment','Para registrar: botón verde → token → siguiente fragmento','To register: green button → token → next fragment'),team:local('ESCOLTEU.<br>ORDENEU.','ESCUCHAD.<br>ORDENAD.','LISTEN.<br>ORDER.'),rule:local('Diferencieu escoltar un fragment de registrar-lo en la seqüència.','Diferenciad escuchar un fragmento de registrarlo en la secuencia.','Distinguish listening to a fragment from registering it in the sequence.')},
    {id:6,key:'energy',title:local('L’ÚLTIM<br>IMPULS','EL ÚLTIMO<br>IMPULSO','THE FINAL<br>PUSH'),goal:local('MANTENIU<br>L’ENERGIA.','MANTENED<br>LA ENERGÍA.','KEEP<br>THE ENERGY.'),lead:local('Eviteu que s’apaguin les llums dels terminals.','Evitad que se apaguen las luces de los terminales.','Keep the terminal lights from going out.'),demo:local('El vostre color s’encén → aneu al terminal → passeu el token','Se enciende vuestro color → id al terminal → pasad el token','Your colour lights up → reach the terminal → scan your token'),team:local('ATENCIÓ.<br>MOVIMENT.','ATENCIÓN.<br>MOVIMIENTO.','ATTENTION.<br>MOVEMENT.'),rule:local('Cada token té un color assignat. Estigueu pendents dels terminals.','Cada token tiene un color asignado. Estad pendientes de los terminales.','Each token has an assigned colour. Watch the terminals.')}
  ];
  const notes = local('El GM explica aquesta pantalla. L’exemple és il·lustratiu. Confirmeu les regles abans de la sessió si s’ha modificat el joc.','El GM explica esta pantalla. El ejemplo es ilustrativo. Confirmad las reglas antes de la sesión si se ha modificado el juego.','The GM explains this screen. The example is illustrative. Confirm the rules before the session if the game has changed.');
  const readyNotes=local('Comprova que tothom està preparat abans de començar la prova.','Comprueba que todos estén preparados antes de comenzar la prueba.','Check everyone is ready before starting the challenge.');
  function puzzle(data) {
    const copy={};
    for(const lang of ['ca','es','eng']) copy[lang]={...common[lang],name:window.PyramidPuzzleNames.name(data.id,lang),coverTitle:data.title[lang],coverLead:data.lead[lang],objectiveTitle:data.goal[lang],objectiveLead:data.lead[lang],exampleTitle:lang==='ca'?'COM FUNCIONA?':lang==='es'?'¿CÓMO FUNCIONA?':'HOW DOES IT WORK?',exampleLead:data.demo[lang],coordinateTitle:data.team[lang],coordinateLead:data.rule[lang],warning:data.rule[lang],notes:[notes[lang],data.lead[lang],data.demo[lang],data.rule[lang],readyNotes[lang]]};
    return {id:data.key,puzzleId:data.id,kind:'puzzle',gamePath:'/puzzle/'+data.id,steps:['cover','objective','example','coordination','ready'],copy,assets:sums.assets,visual:data.key,example:sums.example};
  }
  const byId=new Map(puzzles.map(p=>[p.id,puzzle(p)])); byId.set(1,{...sums,kind:'puzzle',visual:'sumas'});
  function scene(id,kind,title,lead,steps=['cover']) {
    const copy={};for(const lang of ['ca','es','eng']) copy[lang]={...common[lang],name:common[lang].brand,coverTitle:title[lang],coverLead:lead[lang],stepLabels:steps.map((s,i)=>kind==='opening'?(lang==='ca'?['Un únic equip','Tokens i terminals'][i]:lang==='es'?['Un único equipo','Tokens y terminales'][i]:['One team','Tokens and terminals'][i]):kind==='closing'?(lang==='ca'?['Repte completat','Tancament'][i]:lang==='es'?['Reto completado','Cierre'][i]:['Challenge completed','Closing'][i]):title[lang].replaceAll('<br>',' ')),notes:steps.map(()=>lead[lang]),footers:steps.map(()=>common[lang].slogan)};
    const autoAdvanceMs=null;
    return {id,kind,steps,copy,assets:sums.assets,example:sums.example,autoAdvanceMs};
  }
  const requested=(page?.order?.join(',')??params.get('order')??'2,1,8,3,5,12,4').split(',').map(Number);
  const tutorialId=page?.tutorialId||11,finalId=page?.finalId||6;
  const order=[...new Set(requested.filter(id=>byId.has(id)&&id!==finalId&&id!==tutorialId))];
  // The configured full order is shared with MQTT. Split it for presentation only.
  const trivialIndex=order.indexOf(3);
  const journey={tutorialId,finalId,trivialId:trivialIndex<0?null:3,
    pre:trivialIndex<0?order:order.slice(0,trivialIndex),
    post:trivialIndex<0?[]:order.slice(trivialIndex+1)};
  const flow=[scene('welcome','welcome',local('LA<br>PIRÀMIDE','LA<br>PIRÁMIDE','LA<br>PIRÀMIDE'),local('Deu terminals. Un únic equip.','Diez terminales. Un único equipo.','Ten terminals. One team.')),
    scene('opening','opening',local('EL REPTE<br>ÉS DE TOTS.','EL RETO<br>ES DE TODOS.','ONE TEAM.<br>ONE CHALLENGE.'),local('Compartiu informació. Combineu les vostres habilitats.','Compartid información. Combinad vuestras habilidades.','Share information. Combine your skills.'),window.PyramidOpeningStory.forJourney(journey).map(b=>b.id))];
  flow[1].journey=journey;
  flow[1].story=window.PyramidOpeningStory.forJourney(journey);
  flow[1].autoAdvanceMs=flow[1].story.map(b=>Math.round(b.seconds*1000));
  const acts=[
    {id:1,colour:'#39d6e5',name:local('Descobrir','Descubrir','Discover'),role:local('Repartiu qui observa, qui comunica i qui actua.','Repartid quién observa, quién comunica y quién actúa.','Share observing, communicating and acting.')},
    {id:2,colour:'#dc68a7',name:local('Organitzar-se','Organizarse','Organise'),role:local('Canvieu els papers perquè tothom tingui una aportació.','Cambiad los papeles para que todos tengan una aportación.','Switch roles so everyone has a part to play.')},
    {id:3,colour:'#edb970',name:local('Actuar junts','Actuar juntos','Act together'),role:local('Confirmeu el pla junts abans d’actuar.','Confirmad el plan juntos antes de actuar.','Agree on the plan before acting.')}
  ];
  const actFor=id=>acts[[tutorialId,2,3].includes(id)?0:[8,1,5].includes(id)?1:2];
  let completed=0;
  const total=order.length+1; // The final challenge earns the summit; practice earns confidence.
  // Approved Spanish briefings and their complete Catalan equivalents.
  const reviewedCopy={
    8:{objective:'Recordar las letras griegas y sus colores.',tools:'Tokens y botones de colores.',action:'Buscad el número de vuestro token en la pantalla → memorizad las letras griegas y sus colores → buscad las letras griegas en los terminales → introducid los colores.'},
    1:{objective:'Resolver las sumas antes de que la cuenta atrás llegue a 0.',tools:'Tokens y números de los terminales.',action:'Identificad el número de vuestro token → buscad en los terminales el número que complete una de las sumas de la pantalla. → acercad el token al terminal.'},
    5:{objective:'Contar el tiempo exacto que aparece en pantalla.',tools:'Token y terminal.',action:'Memorizad el tiempo → esperad a que se encienda vuestro terminal → acercad el token al terminal cuando creáis que ha pasado ese tiempo → cada segundo de más o de menos suma al error común.'},
    12:{objective:'Pulsad los botones que indica la pantalla antes de que la cuenta atrás llegue a cero.',tools:'Botones de los terminales.',action:'Contad las bolas de cada color → repartíos los colores → mantened pulsados los botones indicados para que las bolas correspondientes desaparezcan de la pantalla → si no falta ni sobra ningún botón, superáis la prueba al instante.'},
    4:{objective:'Reconstruir y ordenar los fragmentos de la canción.',tools:'Tokens y terminales.',action:'Escuchad la canción completa → acercad los tokens a los terminales para descubrir qué fragmento esconden → pulsad el botón verde para registrar el fragmento en su posición correcta.'},
    6:{objective:'Mantener las luces encendidas hasta que la cuenta atrás llegue a 0.',tools:'Tokens y luces de los terminales.',action:'Identificad el número de vuestro token → buscad en la pantalla el color asociado → las luces de los terminales se irán apagando poco a poco → acercad el token al terminal con la luz encendida de vuestro color para recargarlo.'}
  };
  const reviewedCatalan={
  "11": {
    "objective": "Familiaritzar-se amb el sistema seguint les instruccions de la pantalla.",
    "tools": "Tokens i terminals.",
    "action": "Mireu la pantalla → feu l’acció indicada → espereu la instrucció següent."
  },
  "2": {
    "objective": "Completar la serp corresponent a cada token.",
    "tools": "Tokens i símbols dels terminals.",
    "action": "Identifiqueu la vostra serp → busqueu els símbols en l’ordre indicat → passeu el token per cada terminal."
  },
  "3": {
    "objective": "Respondre tantes preguntes com sigui possible abans que s’acabi el temps.",
    "tools": "Botons dels terminals.",
    "action": "Llegiu la pregunta → identifiqueu les 4 respostes correctes i les 6 incorrectes → marqueu cada resposta al seu terminal."
  },
  "8": {
    "objective": "Recordar les lletres gregues i els seus colors.",
    "tools": "Tokens i botons de colors.",
    "action": "Busqueu el número del vostre token a la pantalla → memoritzeu les lletres gregues i els seus colors → busqueu les lletres gregues als terminals → introduïu els colors."
  },
  "1": {
    "objective": "Resoldre les sumes abans que el compte enrere arribi a 0.",
    "tools": "Tokens i números dels terminals.",
    "action": "Identifiqueu el número del vostre token → busqueu als terminals el número que completi una de les sumes de la pantalla. → acosteu el token al terminal."
  },
  "5": {
    "objective": "Comptar el temps exacte que apareix a la pantalla.",
    "tools": "Token i terminal.",
    "action": "Memoritzeu el temps → espereu que s’encengui el vostre terminal → acosteu el token al terminal quan cregueu que ha passat aquest temps → cada segon de més o de menys se suma a l’error comú."
  },
  "12": {
    "objective": "Premeu els botons que indica la pantalla abans que el compte enrere arribi a zero.",
    "tools": "Botons dels terminals.",
    "action": "Compteu les boles de cada color → repartiu-vos els colors → manteniu premuts els botons indicats perquè les boles corresponents desapareguin de la pantalla → si no falta ni sobra cap botó, supereu la prova al moment."
  },
  "4": {
    "objective": "Reconstruir i ordenar els fragments de la cançó.",
    "tools": "Tokens i terminals.",
    "action": "Escolteu la cançó sencera → acosteu els tokens als terminals per descobrir quin fragment amaguen → premeu el botó verd per registrar el fragment en la seva posició correcta."
  },
  "6": {
    "objective": "Mantenir els llums encesos fins que el compte enrere arribi a 0.",
    "tools": "Tokens i llums dels terminals.",
    "action": "Identifiqueu el número del vostre token → busqueu a la pantalla el color associat → els llums dels terminals s’aniran apagant de mica en mica → acosteu el token al terminal amb el llum encès del vostre color per recarregar-lo."
  }
};
  // Player copy and GM notes share the same scoring rules.
  const attentionByPuzzle={
    2:{before:4,after:5,copy:local(
      ['En algun moment sonarà una alarma i la pantalla es tornarà vermella.', 'Quan això passi, busqueu el mateix símbol, però amb els colors invertits.'],
      ['En algún momento sonará una alarma y la pantalla se volverá roja.', 'Cuando eso pase, buscad el mismo símbolo, pero con los colores invertidos.'],
      ['At some point, an alarm will sound and the screen will turn red.', 'When that happens, find the same symbol, but with its colours reversed.'])},
    3:{copy:local(
      ['Podeu canviar la resposta fins que hagin respost tots els terminals.', 'Els errors no resten punts.'],
      ['Podéis cambiar la respuesta hasta que respondan todos los terminales.', 'Los errores no restan puntos.'],
      ['You can change your answer until every terminal has answered.', 'Wrong answers don’t deduct points.'])},
    5:{copy:local(
      ['Manteniu el token allunyat del terminal fins que decidiu aturar el vostre temps.'],
      ['Mantened el token alejado del terminal hasta que decidáis parar vuestro tiempo.'],
      ['Keep your token away from the terminal until you decide to stop your timer.'])},
    6:{copy:local(
      ['Els llums s’aniran apagant de mica en mica.', 'Afanyeu-vos a mantenir-los encesos!'],
      ['Las luces se irán apagando poco a poco.', '¡Daos prisa para mantenerlas encendidas!'],
      ['The lights will go out little by little.', 'Act quickly to keep them lit!'])},
    8:{copy:local(
      ['Podeu introduir les lletres gregues en qualsevol ordre.'],
      ['Podéis introducir las letras griegas en cualquier orden.'],
      ['You can enter the Greek letters in either order.'])},
    12:{copy:local(
      ['Per superar la prova, tots els botons indicats han d’estar premuts alhora.', 'Si manteniu premut un botó de més durant un segon, perdreu tres segons del compte enrere.'],
      ['Para superar la prueba, todos los botones indicados deben estar pulsados a la vez.', 'Si mantenéis pulsado un botón de más durante un segundo, perderéis tres segundos de la cuenta atrás.'],
      ['To pass the challenge, hold down all the indicated buttons at the same time.', 'If you hold an extra button for one second, you will lose three seconds from the countdown.'])}
  };
  const timedScore=local(
    '100 punts. Després d’1 minut, perdreu 5 punts cada 20 segons. Els descomptes s’aturen quan queden 10 punts. Si no acabeu abans dels 8 minuts, 0 punts.',
    '100 puntos. Después de 1 minuto, perderéis 5 puntos cada 20 segundos. Los descuentos se detienen cuando quedan 10 puntos. Si no termináis antes de los 8 minutos, 0 puntos.',
    '100 points. After 1 minute, you lose 5 points every 20 seconds. At least 10 remain. If you haven’t finished by 8 minutes, you get 0 points.');
  const attemptScore=local(
    '100 punts al primer intent. −10 per intent fallit.',
    '100 puntos al primer intento. −10 por intento fallido.',
    '100 points on the first attempt. −10 per failed attempt.');
  const scoringRules={
    1:local('100 punts. −3 per error que reinicia la ronda.', '100 puntos. −3 por cada fallo que reinicia la ronda.', '100 points. −3 for each error that restarts the round.'),
    2:timedScore,4:timedScore,5:attemptScore,8:attemptScore,
    3:local('Sumem punts: +10 per pregunta encertada; +20 si és daurada.', 'Sumamos puntos: +10 por pregunta acertada; +20 si es dorada.', 'Earn points: +10 per correct question; +20 for a golden question.'),
    6:local('100 punts. −10 cada cop que s’apaguen els llums i es reinicia la càrrega.', '100 puntos. −10 cada vez que se apagan las luces y se reinicia la carga.', '100 points. −10 whenever the lights go out and charging restarts.'),
    12:local('100 punts. −10 cada cop que s’esgota el compte enrere.', '100 puntos. −10 cada vez que se agota la cuenta atrás.', '100 points. −10 whenever the countdown runs out.')
  };
  const scoringGuide={
    es:{titles:['100 puntos disponibles.','El tiempo puede restar.','Los errores pueden restar.','En el QUIZ, sumáis.','Un único equipo.'],
      labels:['PUNTOS DISPONIBLES','PUNTOS DISPONIBLES','PUNTOS DISPONIBLES','PUNTOS GANADOS','RESULTADO DEL EQUIPO'],
      source:'Por ensayo · excepto el QUIZ',time:'Más tiempo',error:'Un error',correct:'Pregunta resuelta',gold:'Pregunta dorada',example:'EJEMPLO',
      notes:['El Simulacro no puntúa. Los demás ensayos, salvo el QUIZ, empiezan con 100 puntos disponibles. Todavía no son puntos ganados: se obtienen al superar el ensayo.',
        'Después de 1 minuto, perderéis 5 puntos cada 20 segundos. Esta regla se aplica a Tras la Serpiente y Código Sonoro. Este ejemplo muestra 100 → 95 → 90. No es una regla universal: la penalización concreta se explica antes de cada ensayo. Al superarlo ganáis los puntos que quedan.',
        'En otros ensayos, los errores o los intentos fallidos reducen los puntos disponibles. Este ejemplo independiente muestra 100 → 90. No todos los errores restan diez puntos: la regla concreta se explica antes de cada ensayo.',
        'El QUIZ suma cuando los diez terminales responden correctamente: 10 puntos por pregunta resuelta, o 20 si es dorada. Los errores no descuentan. El contador ilustra 0 → 10 → 20 → 40; no es el resultado real ni un máximo de puntos.',
        'Los puntos ganados en los distintos ensayos se suman a un único resultado del equipo. Las monedas son ilustrativas. El total real se revela al final.']},
    ca:{titles:['100 punts disponibles.','El temps pot restar.','Els errors poden restar.','Al QUIZ, sumeu.','Un únic equip.'],
      labels:['PUNTS DISPONIBLES','PUNTS DISPONIBLES','PUNTS DISPONIBLES','PUNTS GUANYATS','RESULTAT DE L’EQUIP'],
      source:'Per assaig · excepte el QUIZ',time:'Més temps',error:'Un error',correct:'Pregunta resolta',gold:'Pregunta daurada',example:'EXEMPLE',
      notes:['El Simulacre no puntua. Els altres assaigs, excepte el QUIZ, comencen amb 100 punts disponibles. Encara no són punts guanyats: s’obtenen en superar l’assaig.',
        'Després d’1 minut, perdreu 5 punts cada 20 segons. Aquesta regla és per a Rere la Serp i Codi Sonor. Aquest exemple mostra 100 → 95 → 90. No és una regla universal: la penalització concreta s’explica abans de cada assaig. En superar-lo guanyeu els punts que queden.',
        'En altres assaigs, els errors o els intents fallits redueixen els punts disponibles. Aquest exemple independent mostra 100 → 90. No tots els errors resten deu punts: la regla concreta s’explica abans de cada assaig.',
        'El QUIZ suma quan els deu terminals responen correctament: 10 punts per pregunta resolta, o 20 si és daurada. Els errors no resten. El comptador il·lustra 0 → 10 → 20 → 40; no és el resultat real ni un màxim de punts.',
        'Els punts guanyats als diferents assaigs se sumen a un únic resultat de l’equip. Les monedes són il·lustratives. El total real es revela al final.']},
    eng:{titles:['100 available points.','Time can cost points.','Errors can cost points.','In the QUIZ, you add.','One team.'],
      labels:['AVAILABLE POINTS','AVAILABLE POINTS','AVAILABLE POINTS','POINTS EARNED','TEAM RESULT'],
      source:'Per test · except the QUIZ',time:'More time',error:'One error',correct:'Question solved',gold:'Golden question',example:'EXAMPLE',
      notes:['Practice earns no points. All other tests except the QUIZ start with 100 available points. They are not yet earned: you earn them by completing the test.',
        'After 1 minute, you lose 5 points every 20 seconds. This applies to Follow the Snake and Sound Code. This example shows 100 → 95 → 90. This is not a universal rule: each test’s penalty is explained before starting. Complete it to earn the remaining points.',
        'In other tests, errors or failed attempts reduce the available points. This separate example shows 100 → 90. Not every error costs ten points: each test’s rule is explained before starting.',
        'The QUIZ adds points when all ten terminals answer correctly: 10 points per question solved, or 20 for a golden question. Errors do not deduct points. The counter illustrates 0 → 10 → 20 → 40; this is neither the real result nor a maximum score.',
        'Points earned in the different tests add to one team result. These coins are illustrative. The real total is revealed at the end.']}
  };
  const timedExample={
    delta:5,
    rule:local('Després d’1 minut, perdreu 5 punts cada 20 segons.','Después de 1 minuto, perderéis 5 puntos cada 20 segundos.','After 1 minute, you lose 5 points every 20 seconds.'),
    penalty:local('Quan quedin 10 punts, els conservareu fins que s’acabi el temps.','Cuando queden 10 puntos, los conservaréis hasta que se acabe el tiempo.','Once 10 points remain, you keep them until time runs out.')
  };
  const loseTen=local('Perdreu 10 punts.','Perderéis 10 puntos.','You lose 10 points.');
  const scoringExamples={
    1:{delta:3,rule:local('Si un error obliga a reiniciar…','Si un fallo obliga a reiniciar…','If an error forces a restart…'),penalty:local('Perdreu 3 punts i la ronda es reiniciarà.','Perderéis 3 puntos y la ronda se reiniciará.','You lose 3 points, and the round will restart.')},
    2:timedExample,4:timedExample,
    3:{kind:'gain',rule:local('Cada pregunta encertada suma 10 punts.','Cada pregunta acertada suma 10 puntos.','Each correct question earns 10 points.'),cue:local('Si apareix una pregunta daurada…','Si aparece una pregunta dorada…','If a golden question appears…'),penalty:local('Podreu guanyar el doble de punts','Podréis ganar el doble de puntos','You can earn double the points')},
    5:{rule:local('Si supereu el marge d’error, repetireu la ronda.','Si superáis el margen de error, repetiréis la ronda.','If you exceed the error margin, you repeat the round.'),penalty:loseTen,
      detail:local('Els segons de més i de menys se sumen a l’error de l’equip.','Los segundos de más y de menos se suman al error del equipo.','Seconds over and under the target both add to the team’s error.')},
    6:{rule:local('Si s’apaguen els llums i es reinicia la càrrega…','Si se apagan las luces y se reinicia la carga…','If the lights go out and charging restarts…'),penalty:loseTen},
    8:{rule:local('Si cometeu un error, la ronda es reiniciarà.','Si cometéis un error, la ronda se reiniciará.','If you make a mistake, the round restarts.'),penalty:loseTen},
    12:{rule:local('Cada cop que s’esgota el compte enrere…','Cada vez que se agota la cuenta atrás…','Whenever the countdown runs out…'),penalty:loseTen}
  };
  for(const id of [tutorialId,...order,finalId]) {
    const intro=byId.get(id);intro.completed=completed;intro.total=total;
    intro.act=actFor(id);intro.isFinal=id===finalId;
    intro.steps=id===tutorialId?['elements','objective','tools','interaction']:id===journey.trivialId?['journey','objective','tools','interaction']:['objective','tools','interaction'];
    const attention=attentionByPuzzle[id];
    if(attention){
      intro.attentionCopy={};
      for(const lang of ['ca','es','eng']){
        const paragraphs=attention.copy[lang].map(text=>text.trim()).filter(Boolean);
        if(paragraphs.length)intro.attentionCopy[lang]={paragraphs,text:paragraphs.join(' '),before:attention.before,after:attention.after};
      }
      if(Object.keys(intro.attentionCopy).length)intro.steps.push('attention');
    }
    if(id===2){
      Object.assign(intro.copy.es,{objectiveTitle:'Completar la serpiente correspondiente a cada token.',objectiveLead:'Completar la serpiente correspondiente a cada token.',exampleLead:'Tokens y símbolos de los terminales.',warning:'Identificad vuestra serpiente → buscad los símbolos en el orden indicado → pasad el token por cada terminal.',coordinateLead:'Identificad vuestra serpiente → buscad los símbolos en el orden indicado → pasad el token por cada terminal.'});
    }
    if(id===3){
      intro.copy.es.exampleLead='Botones de los terminales.';
      const briefing=local(
        {titles:['Llegiu la pregunta','Decidiu junts','Responeu a cada terminal'],details:['Deu opcions. Cada número correspon a un terminal.','Trobeu les 4 opcions correctes i les 6 incorrectes.','Verd si la seva opció és correcta. Vermell si és incorrecta.'],goal:'Responeu tantes preguntes com pugueu abans que s’acabi el temps.',closing:'Per encertar la pregunta, els 10 terminals han de ser correctes.',yes:'SÍ',no:'NO'},
        {titles:['Leed la pregunta','Decidid juntos','Responded en cada terminal'],details:['Diez opciones. Cada número corresponde a un terminal.','Encontrad las 4 opciones correctas y las 6 incorrectas.','Verde si su opción es correcta. Rojo si es incorrecta.'],goal:'Responded tantas preguntas como podáis antes de que termine el tiempo.',closing:'Para acertar la pregunta, los 10 terminales deben estar correctos.',yes:'SÍ',no:'NO'},
        {titles:['Read the question','Decide together','Answer at each terminal'],details:['Ten options. Each number corresponds to a terminal.','Find the 4 correct options and the 6 incorrect ones.','Green if its option is correct. Red if it is incorrect.'],goal:'Answer as many questions as you can before time runs out.',closing:'To get the question right, all 10 terminals must be correct.',yes:'YES',no:'NO'}
      );
      for(const lang of ['ca','es','eng'])intro.copy[lang].quizBriefing=briefing[lang];
    }
    if(reviewedCopy[id]){
      const approved=reviewedCopy[id];
      intro.reviewedBriefing=true;
      Object.assign(intro.copy.es,{objectiveTitle:approved.objective,objectiveLead:approved.objective,exampleLead:approved.tools,warning:approved.action,coordinateLead:approved.action});
    }
    if(id===12){
      const objective='Press the buttons shown on screen before the countdown reaches zero.';
      Object.assign(intro.copy.eng,{objectiveTitle:objective,objectiveLead:objective});
    }
    const catalan = reviewedCatalan[id];
    if(catalan){
      Object.assign(intro.copy.ca,{objectiveTitle:catalan.objective,objectiveLead:catalan.objective,exampleLead:catalan.tools,warning:catalan.action,coordinateLead:catalan.action});
    }
    if(id===3)for(const lang of ['ca','es','eng']){
      const t=intro.copy[lang];
      t.objectiveTitle=t.objectiveLead=t.quizBriefing.goal;
      t.warning=t.coordinateLead=t.quizBriefing.details.join(' → ');
    }
    if(id===tutorialId){
      intro.elementsCopy={
        es:{
          title:'LA MISIÓN ESTÁ EN VUESTRAS MANOS',
          screenTitle:'LA PANTALLA COMPARTIDA',screenVerb:'Observad la pantalla.',
          screenLead:'Aquí encontraréis las instrucciones y las pistas de cada ensayo.',
          screenItems:['TIEMPO','MARCADOR','INSTRUCCIONES Y PISTAS'],
          terminalTitle:'LOS DIEZ TERMINALES',terminalVerb:'Explorad los terminales.',
          terminalLead:'Sus componentes os servirán para resolver los retos.',
          parts:['LECTOR DEL TOKEN','BOTONES','LUZ LED','SÍMBOLOS'],
          demoLabel:'EJEMPLO',demoTitle:'OBSERVAD LA SECUENCIA',screenCue:'Instrucciones y pistas.',baseLabel:'El número está en la base.',scanLabel:'Apoyadlo en el lector cuando se indique.',
          tokenTitle:'VUESTRO TOKEN',tokenVerb:'Uno por persona.',
          tokenLead:'Conservad el vuestro hasta el final.',
          handoutTitle:'REPARTIENDO TOKENS…',handoutLead:'Uno por persona. Conservadlo hasta el final.',handoutLabel:'Repartir los tokens',handoutNext:'Todos tienen token → Presentar el simulacro',
          action:'Acercadlo al lector cuando se indique.',readerLabel:'LECTOR',
          team:'Un único equipo: compartid información y coordinaos.',
          notes:'Explicad pantalla → terminales → tokens. Después presentad el Simulacro Inicial; la práctica solo empieza cuando lo ordenéis.',
          stepNotes:[
            'Señalad la pantalla real. Señalad las instrucciones y pistas, el tiempo y el marcador en la demostración 16:9. Es un ejemplo ilustrativo, no una partida ni pistas de un ensayo real; su disposición puede cambiar. El Simulacro no puntúa. Todo el grupo comparte un único resultado.',
            'Mostrad un terminal físico e identificad el lector del token, los botones, las luces y los símbolos. Su uso cambia según el reto. Compartid la información que encontréis y coordinaos como un único equipo.',
            'Explicad que el token es personal: cada participante conserva el suyo hasta el final. Mostrad el número de la base y cómo se apoya el token en el lector cuando se indique. El 5 es un ejemplo; cada participante debe mirar el número de su propio token. Avanzad al paso de reparto cuando terminéis la explicación.',
            'Repartid un token por persona. Esta pantalla espera sin límite de tiempo. Comprobad que todos tienen el suyo y pulsad «Todos tienen token → Presentar el simulacro». Abre la presentación del Simulacro Inicial, sin iniciar la práctica.'
          ]
        },
        ca:{
          title:'LA MISSIÓ ÉS A LES VOSTRES MANS',
          screenTitle:'LA PANTALLA COMPARTIDA',screenVerb:'Observeu la pantalla.',
          screenLead:'Aquí trobareu les instruccions i les pistes de cada assaig.',
          screenItems:['TEMPS','MARCADOR','INSTRUCCIONS I PISTES'],
          terminalTitle:'ELS DEU TERMINALS',terminalVerb:'Exploreu els terminals.',
          terminalLead:'Els seus components us serviran per resoldre els reptes.',
          parts:['LECTOR DEL TOKEN','BOTONS','LLUM LED','SÍMBOLS'],
          demoLabel:'EXEMPLE',demoTitle:'OBSERVEU LA SEQÜÈNCIA',screenCue:'Instruccions i pistes.',baseLabel:'El número és a la base.',scanLabel:'Recolzeu-lo al lector quan s’indiqui.',
          tokenTitle:'EL VOSTRE TOKEN',tokenVerb:'Un per persona.',
          tokenLead:'Conserveu el vostre fins al final.',
          handoutTitle:'REPARTINT TOKENS…',handoutLead:'Un per persona. Conserveu-lo fins al final.',handoutLabel:'Repartir els tokens',handoutNext:'Tothom té token → Presentar el simulacre',
          action:'Acosteu-lo al lector quan s’indiqui.',readerLabel:'LECTOR',
          team:'Un únic equip: compartiu informació i coordineu-vos.',
          notes:'Explica pantalla → terminals → tokens. Després presenta el Simulacre Inicial; la pràctica només comença quan ho ordenis.',
          stepNotes:[
            'Assenyala la pantalla real. Assenyala les instruccions i pistes, el temps i el marcador a la demostració 16:9. És un exemple il·lustratiu, no una partida ni pistes d’un assaig real; la distribució pot canviar. El Simulacre no puntua. Tot el grup comparteix un únic resultat.',
            'Mostra un terminal físic i identifica el lector del token, els botons, els llums i els símbols. L’ús canvia segons el repte. Compartiu la informació que trobeu i coordineu-vos com un únic equip.',
            'Explica que el token és personal: cada participant conserva el seu fins al final. Mostra el número de la base i com es recolza el token al lector quan s’indiqui. El 5 és un exemple; cada participant ha de mirar el número del seu token. Avança al repartiment quan acabis l’explicació.',
            'Reparteix un token per persona. Aquesta pantalla espera sense límit de temps. Comprova que tothom té el seu i prem «Tothom té token → Presentar el simulacre». Obre la presentació del Simulacre Inicial, sense iniciar la pràctica.'
          ]
        },
        eng:{
          title:'THE MISSION IS IN YOUR HANDS',
          screenTitle:'THE SHARED SCREEN',screenVerb:'Watch the screen.',
          screenLead:'Find the instructions and clues for each test here.',
          screenItems:['TIME','SCORE','INSTRUCTIONS AND CLUES'],
          terminalTitle:'THE TEN TERMINALS',terminalVerb:'Explore the terminals.',
          terminalLead:'Use their components to solve the challenges.',
          parts:['TOKEN READER','BUTTONS','LED LIGHT','SYMBOLS'],
          demoLabel:'EXAMPLE',demoTitle:'WATCH THE SEQUENCE',screenCue:'Instructions and clues.',baseLabel:'The number is on the base.',scanLabel:'Place it on the reader when instructed.',
          tokenTitle:'YOUR TOKEN',tokenVerb:'One per person.',
          tokenLead:'Keep yours until the end.',
          handoutTitle:'HANDING OUT TOKENS…',handoutLead:'One per person. Keep it until the end.',handoutLabel:'Hand out the tokens',handoutNext:'Everyone has a token → Introduce the simulation',
          action:'Hold it near the reader when instructed.',readerLabel:'READER',
          team:'One team: share information and coordinate your actions.',
          notes:'Explain the screen → terminals → tokens. Then introduce the Initial Simulation; practice only starts on your command.',
          stepNotes:[
            'Point to the real screen. Point out instructions and clues, time and score in the 16:9 demonstration. This is an illustration, not a game or clues for a real test; the layout may change. The Initial Simulation does not award points. Everyone shares one result.',
            'Show a physical terminal and identify the token reader, buttons, lights and symbols. Their use changes with each challenge. Share information and coordinate your actions as one team.',
            'Explain that the token is personal and everyone keeps their own until the end. Show the number on the base and how to place the token on the reader when instructed. The 5 is an example; everyone should check their own token number. Advance to distribution when you finish explaining.',
            'Hand out one token per person. This screen waits indefinitely. Check everyone has theirs, then press “Everyone has a token → Introduce the simulation”. This opens the Initial Simulation presentation without starting practice.'
          ]
        }
      };
    }
    intro.journey=journey;
    if(id===3)intro.accent='#dc68a7';
    if(scoringExamples[id]){
      const example=scoringExamples[id],gain=example.kind==='gain',delta=example.delta||10;
      intro.puzzleScore={kind:gain?'gain':'loss',from:gain?10:100,to:gain?20:100-delta,delta:gain?20:delta,copy:{}};
      for(const lang of ['ca','es','eng']){
        const label=local('Puntuació','Puntuación','Scoring')[lang];
        const rule=example.rule[lang],penalty=example.penalty[lang],detail=example.detail?.[lang]||'',cue=example.cue?.[lang]||'';
        intro.puzzleScore.copy[lang]={label,eyebrow:label.toUpperCase(),
          stake:(gain?local('PUNTS PER PREGUNTA','PUNTOS POR PREGUNTA','POINTS PER QUESTION'):local('PUNTS DISPONIBLES','PUNTOS DISPONIBLES','AVAILABLE POINTS'))[lang],
          rule,penalty,detail,cue,
          note:[scoringRules[id][lang],rule,cue,penalty,detail,local('Exemple il·lustratiu, no són punts de la partida. El GM decideix quan començar.','Ejemplo ilustrativo, no son puntos de la partida. El GM decide cuándo comenzar.','Illustrative example, not the game score. The GM decides when to start.')[lang]].filter(Boolean).join(' ')};
      }
    }
    intro.incremental=true;
    intro.steps.splice(id===tutorialId?1:0,0,'title');
    if(id===tutorialId)intro.steps.unshift('equipment-title');
    intro.autoAdvanceMs=intro.steps.map(screen=>['title','equipment-title'].includes(screen)?4200:0);
    for(const lang of ['ca','es','eng']) {
      const t=intro.copy[lang];

      const rule=t.warning||t.coordinateLead;
      t.stepLabels=[local('Objectiu','Objetivo','Goal')[lang],local('Terminals i tokens','Herramientas','Terminals and tokens')[lang],local('Interacció','Interacción','Interaction')[lang]];
      t.scoringRule=scoringRules[id]?.[lang];
      t.notes=[t.objectiveLead+(t.scoringRule?" "+t.scoringRule:""),t.exampleLead,rule];
      t.footers=[local('Observeu el repte.','Observad el reto.','Look at the challenge.')[lang],local('Aquestes són les vostres eines.','Estas son vuestras herramientas.','These are your tools.')[lang],intro.act.role[lang]];
      t.guidance={role:intro.act.role[lang],hints:[t.objectiveLead,t.exampleLead,rule],rhythm:local('Doneu temps per pensar. Si el grup no sap què fer, oferiu una ajuda; si està provant un pla, deixeu-lo jugar.','Dad tiempo para pensar. Si el grupo no sabe qué hacer, ofreced una ayuda; si está probando un plan, dejadlo jugar.','Allow thinking time. Offer a hint if the group does not know what to do; let them play if they are testing a plan.')[lang]};
      if(id===8){
        const exampleNote=local(' La lletra alfa vermella és un exemple de les lletres gregues i els colors que cal recordar.',' La letra alfa roja es un ejemplo de las letras griegas y los colores que hay que recordar.',' The red alpha is an example of the Greek letters and colours to remember.')[lang];
        t.notes[1]+=exampleNote;
        t.guidance.hints[1]+=exampleNote;
      }
      if(id===4){
        const registrationNote=local('El token només reprodueix el fragment. El verd registra directament el fragment d’aquell terminal. El blau i el vermell funcionen des de qualsevol terminal.','El token solo reproduce el fragmento. El verde registra directamente el fragmento de ese terminal. El azul y el rojo funcionan desde cualquier terminal.','A token scan only previews the fragment. Green records the fragment at that terminal. Blue and red work from any terminal.')[lang];
        t.notes[2]+=' '+registrationNote;
        t.guidance.hints[2]+=' '+registrationNote;
      }
      if(['es','ca'].includes(lang)&&intro.reviewedBriefing)t.stepLabels=lang==='ca'?['Objectiu','Eines','Acció']:['Objetivo','Herramientas','Acción'];
      if(intro.steps.includes('attention')){
        if(['es','ca'].includes(lang))t.stepLabels=lang==='ca'?['Objectiu','Eines','Acció']:['Objetivo','Herramientas','Acción'];
        t.stepLabels.push(local('Atenció','Atención','Attention')[lang]);
        t.notes.push(intro.attentionCopy[lang]?.text||'');
        t.footers.push('');
      }
      if(id===3){
        const timingNote=local(' Les preguntes 6, 12, 18… són daurades, comptant tots els intents, també els fallits. Abans de mostrar-les, hi ha un avís de 4 segons amb el rellotge pausat i sense acceptar respostes. El rellotge també es pausa durant els 7 segons de resultats, tant si la resposta és correcta com incorrecta. Es reprèn amb la pregunta següent, després de l’avís si és daurada. No hi ha un límit de preguntes ni un objectiu de ratxa. Quan el temps arriba a zero, la prova acaba amb els punts acumulats i segueix la transició habitual de nivell completat.',
          ' Las preguntas 6, 12, 18… son doradas, contando todos los intentos, también los fallidos. Antes de mostrarlas, hay un aviso de 4 segundos con el reloj pausado y sin aceptar respuestas. El reloj también se pausa durante los 7 segundos de resultados, tanto si la respuesta es correcta como incorrecta. Se reanuda con la siguiente pregunta, después del aviso si es dorada. No hay límite de preguntas ni objetivo de racha. Cuando el tiempo llega a cero, la prueba termina con los puntos acumulados y sigue la transición habitual de nivel completado.',
          ' Questions 6, 12, 18… are golden, counting every attempt, including wrong answers. Before they appear, a 4-second announcement pauses the clock and answers are not accepted. The clock also pauses during the 7-second results, whether the answer is correct or incorrect. It resumes with the next question, after the announcement if it is golden. There is no question limit or streak goal. At zero, the challenge ends with the accumulated points and follows the normal level-completed transition.')[lang];
        const allCorrectNote=local(' Cal encertar els 10 terminals.',' Hay que acertar los 10 terminales.',' All 10 terminals must be correct.')[lang];
        t.notes[t.notes.length-1]+=allCorrectNote+timingNote;
        t.guidance.rhythm+=' '+intro.attentionCopy[lang].text+allCorrectNote+timingNote;
      }
      if(id===5) {
        t.notes[t.notes.length-1]+=local(' En iniciar, s’obre la preparació: memoritzeu el temps objectiu durant el compte enrere i comenceu a comptar quan s’encengui el vostre terminal.',' Al iniciar se abre la preparación: memorizad el tiempo objetivo durante la cuenta atrás y empezad a contar cuando se encienda vuestro terminal.',' Starting opens preparation: memorise the target time during the countdown and start counting when your terminal lights up.')[lang];
        const scoreNote=local(' Una única ronda de 30 segons, amb 5 segons de preparació inicial i 9 en cada reintent. Després, un avís de 5 segons indica que mireu els terminals. El marge comú és de 14 segons d’error absolut acumulat al primer intent i augmenta 3 segons a cada reintent. El primer intent dona 100 punts; cada reintent resta 10 punts. Si fallen els 10 intents, es mostren els resultats durant 5 segons i després «INTENTS ESGOTATS» durant 5 segons. S’encén el tram de la piràmide sense marcar el repte com a superat. El GM dona pas a la presentació següent.',
          ' Una única ronda de 30 segundos, con 5 segundos de preparación inicial y 9 en cada reintento. Después, un aviso de 5 segundos os indica que miréis los terminales. El margen común es de 14 segundos de error absoluto acumulado en el primer intento y aumenta 3 segundos en cada reintento. El primer intento da 100 puntos; cada reintento resta 10 puntos. Si fallan los 10 intentos, se muestran los resultados durante 5 segundos y después «INTENTOS AGOTADOS» durante 5 segundos. Se ilumina el tramo de la pirámide sin marcar el reto como superado. El GM da paso a la siguiente presentación.',
          ' One 30-second round, with 5 seconds of initial preparation and 9 before each retry. A five-second prompt then directs everyone to their terminals. The shared margin starts at 14 seconds of accumulated absolute error and increases by 3 seconds with each retry. The first attempt awards 100 points; each retry subtracts 10 points. If all 10 attempts fail, results remain visible for 5 seconds, then «NO ATTEMPTS LEFT» appears for 5 seconds. The pyramid segment lights up without awarding completion. The GM opens the next briefing.')[lang];
        const warning=local(' Els dos últims segons de preparació de l’últim intent mostren «ÚLTIM INTENT».',' Los dos últimos segundos de preparación del último intento muestran «ÚLTIMO INTENTO».',' The final two seconds of preparation for the last attempt show “LAST ATTEMPT”.')[lang];
        intro.puzzleScore.copy[lang].note+=scoreNote;
        t.notes[t.notes.length-1]+=warning;
        t.guidance.rhythm+=scoreNote+warning;
      }
      if(id===8) {
        const scoreNote=local(' Els contenidors amb les dues lletres gregues i colors correctes es conserven. El primer intent dona 100 punts; cada nou intent resta 10 punts. Hi ha un màxim de 10 intents. Si fallen tots, es mostra «INTENTS ESGOTATS» durant 5 segons. S’encén el tram de la piràmide sense marcar el repte com a superat. El GM dona pas a la presentació següent.',
          ' Los contenedores con las dos letras griegas y colores correctos se conservan. El primer intento da 100 puntos; cada nuevo intento resta 10 puntos. Hay un máximo de 10 intentos. Si fallan todos, se muestra «INTENTOS AGOTADOS» durante 5 segundos. Se ilumina el tramo de la pirámide sin marcar el reto como superado. El GM da paso a la siguiente presentación.',
          ' Containers with both correct Greek letters and colours stay confirmed. The first attempt awards 100 points; each new attempt subtracts 10 points. There are at most 10 attempts. If all attempts fail, «NO ATTEMPTS LEFT» appears for 5 seconds. The pyramid segment lights up without awarding completion. The GM opens the next briefing.')[lang];
        const warning=local(' Els dos últims segons de la pausa abans de l’últim intent mostren «ÚLTIM INTENT».',' Los dos últimos segundos de la pausa antes del último intento muestran «ÚLTIMO INTENTO».',' The final two seconds of the pause before the last attempt show “LAST ATTEMPT”.')[lang];
        t.notes[t.notes.length-1]+=scoreNote+warning;
        t.guidance.rhythm+=scoreNote+warning;
      }
      if(id===tutorialId){
        if(['es','ca'].includes(lang))t.stepLabels=lang==='ca'?['Objectiu','Eines','Acció']:['Objetivo','Herramientas','Acción'];
        // Explain the shared equipment before introducing the practice.
        const elements=intro.elementsCopy[lang]||intro.elementsCopy.es;
        t.stepLabels.unshift(local('La missió és a les vostres mans','La misión está en vuestras manos','The mission is in your hands')[lang]);
        t.notes.unshift(elements.notes);
        t.footers.unshift(elements.team);
      }
      if(id===journey.trivialId){
        t.stepLabels.unshift(local('El recorregut','El recorrido','The journey')[lang]);
        t.notes.unshift(local('Ara arriba el QUIZ: compartiu el que sabeu i decidiu junts. La mateixa cronologia de l’obertura marca «Sou aquí» al QUIZ i mostra les etapes que queden fins al resultat. Les etapes anteriors indiquen l’ordre del recorregut, no reptes superats. Avança manualment per explicar el QUIZ.','Ahora llega el QUIZ: compartid lo que sabéis y decidid juntos. La misma cronología de la apertura marca «Estáis aquí» en el QUIZ y muestra las etapas que quedan hasta el resultado. Las etapas anteriores indican el orden del recorrido, no retos superados. Avanza manualmente para explicar el QUIZ.','Now comes the QUIZ: share what you know and decide together. The opening timeline marks “You are here” at the QUIZ and shows the remaining stages through to the result. Earlier stages indicate the route order, not completed challenges. Continue manually to explain the QUIZ.')[lang]);
        t.footers.unshift(local('Compartiu el que sabeu. Decidiu junts.','Compartid lo que sabéis. Decidid juntos.','Share what you know. Decide together.')[lang]);
      }
    }
    for(const lang of ['ca','es','eng']){
      intro.copy[lang].stepLabels.splice(id===tutorialId?1:0,0,local('Presentació de la prova','Presentación de la prueba','Challenge introduction')[lang]);
      intro.copy[lang].notes.splice(id===tutorialId?1:0,0,local('Entrada automàtica del nom de la prova, de 4,2 segons. Després apareix l’explicació; els passos següents i l’inici del joc continuen al teu control.','Entrada automática del nombre de la prueba, de 4,2 segundos. Después aparece la explicación; los pasos siguientes y el inicio del juego siguen bajo tu control.','Automatic 4.2-second challenge title. The briefing follows; you still control its remaining steps and the game start.')[lang]);
      intro.copy[lang].footers.splice(id===tutorialId?1:0,0,'');
      if(id===tutorialId){
        intro.copy[lang].stepLabels.unshift(local('Com funciona el joc','Cómo funciona el juego','How the game works')[lang]);
        intro.copy[lang].notes.unshift(local('Entrada de 4,2 segons per presentar el funcionament del joc. Després apareix la pantalla compartida; explica els terminals i reparteix els tokens amb els següents avanços manuals.','Entrada de 4,2 segundos para presentar el funcionamiento del juego. Después aparece la pantalla compartida; explicad los terminales y repartid los tokens con los siguientes avances manuales.','A 4.2-second introduction to how the game works. The shared screen card follows; explain the terminals and hand out tokens with the next manual advances.')[lang]);
        intro.copy[lang].footers.unshift('');
      }
    }
    if(id===(order[0]||finalId)){
      const guideScene=scene('scoring-guide','scoring',
        local('Com funciona la puntuació','Cómo funciona la puntuación','How scoring works'),
        local('Els punts són de tot l’equip.','Los puntos son de todo el equipo.','The points belong to the whole team.'),
        ['scoring-guide-1','scoring-guide-2','scoring-guide-3','scoring-guide-4','scoring-guide-5']);
      guideScene.scoringGuide=scoringGuide;
      guideScene.incremental=true;
      guideScene.autoAdvanceMs=[0,0,0,0,0];
      guideScene.completed=completed;guideScene.total=total;
      for(const lang of ['ca','es','eng']){
        const guide=scoringGuide[lang],t=guideScene.copy[lang];
        t.name=t.coverTitle;
        t.stepLabels=guide.titles;
        t.notes=guide.notes;
        t.footers=guide.titles.map(()=>'');
        t.nextLabels={'scoring-guide-5':local('Presentar ','Presentar ','Introduce ')[lang]+intro.copy[lang].name+' →'};
      }
      flow.push(guideScene);
    }
    flow.push(intro);
    if(id===finalId)break;
    const previous=completed;
    if(id!==tutorialId)completed++;
    const following=[...order,finalId][id===tutorialId?0:order.indexOf(id)+1];
    const beforeFinal=following===finalId;
    const success=scene('success-'+id,'success',id===tutorialId?local('JA SOU<br>UN EQUIP.','YA SOIS<br>UN EQUIPO.','YOU ARE<br>A TEAM.'):beforeFinal?local('EL CIM<br>US ESPERA.','LA CIMA<br>OS ESPERA.','THE SUMMIT<br>IS WAITING.'):local('UN PAS<br>MÉS AMUNT.','UN PASO<br>MÁS ARRIBA.','ONE STEP<br>HIGHER.'),local('Cada aportació compta.','Cada aportación cuenta.','Every contribution counts.'));
    success.completed=completed;success.previous=previous;success.total=total;success.afterPuzzle=id;success.nextPuzzleId=following;success.act=actFor(following);success.beforeFinal=beforeFinal;
    for(const lang of ['ca','es','eng']){
      const t=success.copy[lang];t.name=local('Assoliment','Logro','Achievement')[lang]+' · '+intro.copy[lang].name;
      t.nextName=byId.get(following).copy[lang].name;t.footers=[success.act.role[lang]];
      t.notes=[id===tutorialId?local('Primera victòria. Celebreu l’aprenentatge; la piràmide s’omple amb els reptes següents.','Primera victoria. Celebrad el aprendizaje; la pirámide se llena con los siguientes retos.','First win. Celebrate learning; the following challenges fill the pyramid.')[lang]:local('Celebreu-ho amb el grup. El progrés es manté fins que obriu la presentació següent.','Celebradlo con el grupo. El progreso se mantiene hasta que abráis la siguiente presentación.','Celebrate with the team. Progress remains on screen until you open the next briefing.')[lang]];
    }
    flow.push(success);
  }
  const closing=scene('closing','closing',local('LA PIRÀMIDE<br>ESTÀ EN MARXA.','LA PIRÁMIDE<br>ESTÁ EN MARCHA.','THE PYRAMID<br>IS RUNNING.'),local('Deu terminals. Un únic equip.','Diez terminales. Un único equipo.','Ten terminals. One team.'),['cover','score','thanks']);
  closing.completed=total;closing.previous=total-1;closing.total=total;closing.act=acts[2];closing.journey=journey;closing.puzzleOrder=[...order,finalId];
  closing.autoAdvanceMs=[window.PyramidClosing?.durationFor('es',closing)||50000,0,0];
  for(const lang of ['ca','es','eng']){
    const t=closing.copy[lang];
    t.stepLabels=local(['La posada en marxa','Puntuació final','Foto d’equip'],['La puesta en marcha','Puntuación final','Foto de equipo'],['Starting the prototype','Final score','Team photo'])[lang];
    t.notes=[
      (window.PyramidClosing?.recording(lang,closing)?'Cierre sincronizado con la locución castellana aportada por el equipo. Diez segundos de carga antes de la voz. Guion: ':local('Tancament amb música i subtítols. No hi ha una locució disponible per a aquest idioma i recorregut. Guió: ','Cierre con música y subtítulos. No hay una locución disponible para este idioma y recorrido. Guion: ','Finale with music and subtitles. No voice recording is available for this language and route. Script: ')[lang])+(window.PyramidClosing?.narrationFor(lang,closing)||''),
      local('Recompte automàtic prova a prova. Repetir no suma punts. Després del total, avança per mostrar la foto.','Recuento automático prueba a prueba. Repetir no suma puntos. Tras el total, avanza para mostrar la foto.','Automatic count by challenge. Replaying does not add points. After the total, advance to the photo.')[lang],
      local('Composició estable per al record de l’equip. Sense classificació.','Composición estable para el recuerdo del equipo. Sin clasificación.','A steady screen for the team photo. No ranking.')[lang]
    ];
    t.footers=closing.steps.map(()=>t.slogan);
  }
  flow.push(closing);
  for(const lang of ['ca','es','eng']) {
    const t=flow[1].copy[lang];
    t.stepLabels=flow[1].story.map(b=>b.label[lang]);
    t.notes=flow[1].story.map(b=>(!b.seconds?'':window.PyramidOpeningStory.recording(lang,journey)?local('Locució: ','Locución: ','Narration: ')[lang]:local('Guió de veu (gravació pendent): ','Guion de voz (grabación pendiente): ','Voice script (recording pending): ')[lang])+b.voice[lang]+(b.holdAfter?local(' En acabar la veu, espera el nom del grup. Desa’l per mostrar-lo; després avança a l’explicació. Reparteix un token per persona abans del Simulacre.',' Al terminar la voz, espera el nombre del grupo. Guárdalo para mostrarlo; después avanza a la explicación. Reparte un token por persona antes del Simulacro.','After the narration, wait for the team name. Save it to show it, then continue to the briefing. Hand out one token per person before the Initial Simulation.')[lang]:''));
    t.nextLabels={
      'team-name':local('Mostrar el nom →','Mostrar el nombre →','Show the name →')[lang],
      'team-name-shown':local('Explicar el funcionament →','Explicar el funcionamiento →','Explain the equipment →')[lang]
    };
    t.footers=t.stepLabels.map(()=>t.slogan);
  }
  // One manual step per complete card. Keep language-specific card counts and
  // GM notes together so the player, controller and file preview use one order.
  const englishCardActions={
    11:['Read the screen','Perform the action','Next instruction'],
    2:['Find your snake','Find the shape at a terminal','Scan your token and follow the order'],
    1:['13 + 5 = 18','One combination → one pending target'],
    8:['Find your token number on the screen and remember the Greek letters and colours','The Greek letters disappear','Find the Greek letters at the terminals and scan your token'],
    3:['Your option','Identify the 4 correct answers and the 6 incorrect ones','Each terminal answers'],
    5:['Remember the target time','Wait for your terminal to light up','Scan your token when you think that time has passed','Every second early or late counts towards the team’s error'],
    12:['Count the balls of each colour','Share out the colours','Hold down the indicated buttons to make the matching balls disappear from the screen','No missing or extra buttons? You pass immediately'],
    4:['Listen to the complete song','Hold your tokens near the terminals to discover the fragment each one contains','Press the green button to record the fragment in its correct position'],
    6:['Identify your token number','Find its colour on the screen','The terminal lights will gradually go out','Hold your token near the terminal with a light in your colour to recharge it']
  };
  for(const intro of flow.filter(c=>c.kind==='puzzle')){
    const originalSteps=intro.steps.slice();
    intro.localizedSteps={};
    for(const lang of ['ca','es','eng']){
      const t=intro.copy[lang],old={labels:t.stepLabels,notes:t.notes,footers:t.footers};
      t.cardActions=t.quizBriefing?t.quizBriefing.details:lang==='eng'?englishCardActions[intro.puzzleId]:t.coordinateLead.replace(/\.$/,'').split(' → ');
      const steps=[],labels=[],notes=[],footers=[];
      const add=(key,label,note,footer='')=>{steps.push(key);labels.push(label);notes.push(note);footers.push(footer);};
      originalSteps.forEach((key,i)=>{
        if(key==='interaction')return;
        if(key==='attention'&&!intro.attentionCopy[lang])return;
        if(key==='tools'){
          t.cardActions.forEach((action,n)=>{
            const extra=n===0?old.notes[i]:n===t.cardActions.length-1?old.notes[originalSteps.indexOf('interaction')]:'';
            const quiz=t.quizBriefing;
            const note=quiz?action+(n===2?' '+quiz.closing:''):action+(extra?' '+extra:'');
            add('card-'+(n+1),quiz?quiz.titles[n]:`${local('Targeta','Tarjeta','Card')[lang]} ${n+1} · ${action}`,note);
          });
        }else if(key==='elements'){
          const e=intro.elementsCopy[lang];
          t.nextLabels={...t.nextLabels,'elements-3':e.handoutLabel+' →','elements-4':e.handoutNext};
          [e.screenTitle,e.terminalTitle,e.tokenTitle,e.handoutLabel].forEach((label,n)=>add('elements-'+(n+1),label,e.stepNotes[n]));

        }else add(key,old.labels[i],old.notes[i],old.footers[i]);
      });
      if(intro.puzzleScore){
        const s=intro.puzzleScore.copy[lang];
        add('score',s.label,s.note);
      }
      intro.localizedSteps[lang]=steps;
      t.stepLabels=labels;t.notes=notes;t.footers=footers;
    }
    intro.steps=intro.localizedSteps.ca;
    intro.autoAdvanceMs=intro.steps.map(s=>['title','equipment-title'].includes(s)?4200:0);
  }
  // Reuse a visual-only route; scoring is an independent scene, never a puzzle.
  if(page){
    const scoringRoute='/videoTutorial?section=scoring';
    (page.routes??={})['scoring-guide']=scoringRoute;
    if(page.sceneId==='puzzle'&&page.puzzleId===tutorialId&&params.get('section')==='scoring'){
      page.sceneId='scoring-guide';page.puzzleId=null;page.initialStep=0;
      page.nextUrl='/presentacio/'+(order[0]||finalId);
    }else if(page.sceneId==='success-'+tutorialId){
      page.nextUrl=scoringRoute;
    }
  }
  window.PyramidActs=acts;
  window.PyramidFlow=flow;
})();
