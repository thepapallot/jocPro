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
    assets: Object.freeze({token: asset('shared/piramide/token-principal.webp'), symbol: asset('shared/piramide/simbol.svg'), terminal: asset('redesign-v2/objects/terminal_box.png'), buttonsPanel: asset('redesign-v2/objects/buttons_panel_front.png')}),
    copy: {
      ca: {
        name: window.PyramidPuzzleNames.name(1,'ca'), nextChallenge: 'La següent prova', brand: 'La Piràmide',
        coverTitle: 'CÀLCUL<br>EXTREM', slogan: 'El repte és de tots.', coverLead: 'Combineu els vostres valors.<br>Completeu el repte junts.',
        objectiveTitle: 'UN OBJECTIU<br>COMPARTIT.', objectiveLead: 'Completeu tots els resultats<br>que apareixen a la pantalla.', targetLabel: 'Resultats de mostra',
        exampleTitle: 'COM FUNCIONA?', exampleLead: 'El valor del token + el valor del terminal.', exampleLabel: 'Exemple', token: 'El vostre token', terminal: 'Un terminal', result: 'Un resultat objectiu',
        coordinateTitle: 'COORDINEU-VOS.', coordinateLead: 'Cada resultat, una sola vegada.', solved: 'Ja completat', pending: 'Pendent', warning: 'Una suma incorrecta o repetida reinicia els objectius.',
        readyTitle: 'TOTHOM<br>PREPARAT?', readyLead: 'Deu terminals. Un únic equip.', readyFooter: 'El GM dona el senyal de sortida.',
        countdownLabel: 'Comencem tots alhora', go: 'JA!',
        footers: ['Escolteu el Game Master.', 'Busqueu les combinacions que necessiteu.', 'Relacioneu el token amb el terminal.', 'Parleu-vos. Compartiu les combinacions.', 'El GM dona el senyal de sortida.'],
        stepLabels: ['Presentació', 'Objectiu', 'Exemple', 'Coordinació', 'Preparats'],
        notes: [
          'Presenta el nom de la prova i el repte compartit. Aquesta pantalla es manté fins que decideixis avançar.',
          'Explica que cal completar tots els resultats de la pantalla. Els quatre números són només una mostra visual; no són la partida.',
          'Mostra el token 13 i el terminal 5. Prem «Mostrar resultat» per descobrir el 18 i repeteix l’exemple si cal.',
          'Explica la coordinació i les condicions actuals de Sumes: una suma incorrecta o repetida reinicia els objectius.',
          'Comprova que els jugadors estan preparats. Només «Començar» o Enter activa el compte enrere i l’entrada al joc.'
        ]
      },
      es: {
        name: window.PyramidPuzzleNames.name(1,'es'), nextChallenge: 'La siguiente prueba', brand: 'La Pirámide',
        coverTitle: 'CÁLCULO<br>EXTREMO', slogan: 'El reto es de todos.', coverLead: 'Combinad vuestros valores.<br>Completad el reto juntos.',
        objectiveTitle: 'UN OBJETIVO<br>COMPARTIDO.', objectiveLead: 'Completad todos los resultados<br>que aparecen en la pantalla.', targetLabel: 'Resultados de ejemplo',
        exampleTitle: '¿CÓMO FUNCIONA?', exampleLead: 'El valor del token + el valor del terminal.', exampleLabel: 'Ejemplo', token: 'Vuestro token', terminal: 'Un terminal', result: 'Un resultado objetivo',
        coordinateTitle: 'COORDINAOS.', coordinateLead: 'Cada resultado, una sola vez.', solved: 'Ya completado', pending: 'Pendiente', warning: 'Una suma incorrecta o repetida reinicia los objetivos.',
        readyTitle: '¿TODOS<br>PREPARADOS?', readyLead: 'Diez terminales. Un único equipo.', readyFooter: 'El GM da la señal de salida.',
        countdownLabel: 'Empezamos todos a la vez', go: '¡YA!',
        footers: ['Escuchad al Game Master.', 'Buscad las combinaciones que necesitáis.', 'Relacionad el token con el terminal.', 'Hablad. Compartid las combinaciones.', 'El GM da la señal de salida.'],
        stepLabels: ['Presentación', 'Objetivo', 'Ejemplo', 'Coordinación', 'Preparados'],
        notes: [
          'Presenta el nombre de la prueba y el reto compartido. Esta pantalla espera hasta que decidas avanzar.',
          'Explica que hay que completar todos los resultados de la pantalla. Los cuatro números son una muestra visual; no son la partida.',
          'Muestra el token 13 y el terminal 5. Pulsa «Mostrar resultat» para descubrir el 18 y repite el ejemplo si hace falta.',
          'Explica la coordinación y las condiciones actuales de Sumes: una suma incorrecta o repetida reinicia los objetivos.',
          'Comprueba que los jugadores están preparados. El control «Comenzar partida real» del GM activa la cuenta atrás y la entrada al juego.'
        ]
      },
      eng: {
        name: window.PyramidPuzzleNames.name(1,'eng'), nextChallenge: 'The next challenge', brand: 'La Piràmide',
        coverTitle: 'EXTREME<br>CALCULATION', slogan: 'One team. One shared challenge.', coverLead: 'Combine your values.<br>Complete the challenge together.',
        objectiveTitle: 'ONE SHARED<br>OBJECTIVE.', objectiveLead: 'Complete every target number<br>shown on the screen.', targetLabel: 'Example targets',
        exampleTitle: 'HOW DOES IT WORK?', exampleLead: 'The token value + the terminal value.', exampleLabel: 'Example', token: 'Your token', terminal: 'A terminal', result: 'A target number',
        coordinateTitle: 'WORK TOGETHER.', coordinateLead: 'Complete each target only once.', solved: 'Completed', pending: 'Pending', warning: 'An incorrect or repeated sum resets the targets.',
        readyTitle: 'EVERYONE<br>READY?', readyLead: 'Ten terminals. One team.', readyFooter: 'The GM gives the starting signal.',
        countdownLabel: 'We start together', go: 'GO!',
        footers: ['Listen to the Game Master.', 'Find the combinations you need.', 'Match a token with a terminal.', 'Talk. Share your combinations.', 'The GM gives the starting signal.'],
        stepLabels: ['Introduction', 'Objective', 'Example', 'Coordination', 'Ready'],
        notes: [
          'Introduce the challenge and the shared goal. This screen waits until you advance.',
          'Explain that every target on the screen must be completed. These four numbers are an illustration, not the live game.',
          'Show token 13 and terminal 5. Use «Mostrar resultat» to reveal 18 and repeat the example if needed.',
          'Explain the current Sumes rules: an incorrect or repeated sum resets the targets.',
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
    {id:8,key:'memory',title:local('RECORDEU<br>JUNTS','RECORDAD<br>JUNTOS','REMEMBER<br>TOGETHER'),goal:local('MEMORITZEU<br>LES DUES FORMES.','MEMORIZAD<br>LAS DOS FORMAS.','REMEMBER<br>BOTH SHAPES.'),lead:local('Localitzeu el vostre token i recordeu les dues formes amb els seus colors.','Localizad vuestro token y recordad las dos formas con sus colores.','Find your token and remember both shapes and their colours.'),demo:local('Token → dues formes i colors → dos terminals','Token → dos formas y colores → dos terminales','Token → two shapes and colours → two terminals'),team:local('OBSERVEU.<br>RECORDEU.','OBSERVAD.<br>RECORDAD.','WATCH.<br>REMEMBER.'),rule:local('Quan desapareguin, passeu el vostre token pels dos terminals corresponents, en qualsevol ordre.','Cuando desaparezcan, pasad vuestro token por los dos terminales correspondientes, en cualquier orden.','Once they disappear, scan your token at the two matching terminals, in either order.')},
    {id:10,key:'segments',title:local('COLORS<br>EN EQUIP','COLORES<br>EN EQUIPO','COLOURS<br>AS A TEAM'),goal:local('COMPLETEU<br>ELS COLORS.','COMPLETAD<br>LOS COLORES.','COMPLETE<br>THE COLOURS.'),lead:local('Cada terminal té una combinació objectiu.','Cada terminal tiene una combinación objetivo.','Each terminal has a target combination.'),demo:local('Descobriu els vostres colors i aporteu-los on calgui.','Descubrid vuestros colores y aportadlos donde hagan falta.','Discover your colours and use them where they are needed.'),team:local('COMBINEU<br>ELS TOKENS.','COMBINAD<br>LOS TOKENS.','COMBINE<br>YOUR TOKENS.'),rule:local('Un mateix terminal pot necessitar l’aportació de diferents tokens.','Un mismo terminal puede necesitar la aportación de distintos tokens.','One terminal may need contributions from several tokens.')},
    {id:5,key:'time',title:local('EL TEMPS<br>A LES MANS','EL TIEMPO<br>EN LAS MANOS','TIME<br>IN YOUR HANDS'),goal:local('COMPTEU<br>AMB PRECISIÓ.','CONTAD<br>CON PRECISIÓN.','COUNT<br>PRECISELY.'),lead:local('Mesureu mentalment el temps indicat a la pantalla.','Medid mentalmente el tiempo indicado en la pantalla.','Count the time shown on screen in your head.'),demo:local('Llum encesa → compteu → passeu el token','Luz encendida → contad → pasad el token','Light on → count → scan your token'),team:local('CADA TERMINAL.<br>EL SEU SENYAL.','CADA TERMINAL.<br>SU SEÑAL.','EACH TERMINAL.<br>ITS OWN SIGNAL.'),rule:local('Comenceu quan s’encengui la vostra llum. L’error se suma al de l’equip.','Empezad cuando se encienda vuestra luz. El error se suma al del equipo.','Start when your light turns on. Your error adds to the team total.')},
    {id:12,key:'buttons',title:local('PREMEU<br>JUNTS','PULSAD<br>JUNTOS','PRESS<br>TOGETHER'),goal:local('REPRODUÏU<br>EL PATRÓ.','REPRODUCID<br>EL PATRÓN.','MATCH<br>THE PATTERN.'),lead:local('Cada bola representa un botó premut del mateix color.','Cada bola representa un botón pulsado del mismo color.','Each ball represents a pressed button of the same colour.'),demo:local('Dues boles blaves → dos botons blaus premuts','Dos bolas azules → dos botones azules pulsados','Two blue balls → two blue buttons held'),team:local('REPARTIU.<br>MANTENIU.','REPARTID.<br>MANTENED.','DISTRIBUTE.<br>HOLD.'),rule:local('Repartiu els botons i manteniu el patró fins que es validi.','Repartid los botones y mantened el patrón hasta que se valide.','Distribute the buttons and hold the pattern until it is validated.')},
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
  flow[1].autoAdvanceMs=flow[1].story.map(b=>b.seconds*1000);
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
    8:{objective:'Recordar las formas y sus colores.',tools:'Tokens y botones de colores.',action:'Buscad vuestro token → memorizad las formas y sus colores → buscad las formas → introducid los colores.',attention:['Las formas se pueden introducir en cualquier orden.','Para superar el reto, todos debéis acertar las formas y sus colores.']},
    1:{objective:'Resolver las sumas antes de que la cuenta atrás llegue a 0.',tools:'Tokens y números de los terminales.',action:'Identificad el número de vuestro token → buscad el número que completa la suma → acercad el token al terminal.',attention:['Si resolvéis una suma incorrectamente, la ronda se reiniciará.','Si resolvéis una suma que ya ha sido completada, la ronda se reiniciará.']},
    5:{objective:'Contar el tiempo exacto que aparece en pantalla.',tools:'Token y terminal.',action:'Memorizad el tiempo → esperad a que se encienda vuestro terminal → contad el tiempo → acercad el token al terminal.',attention:['Los segundos de más o de menos se sumarán al error común. Si se supera el margen de error permitido, la ronda se reiniciará.']},
    12:{objective:'Pulsar tantos botones como aparezcan en pantalla antes de que se acabe el tiempo.',tools:'Botones de los terminales.',action:'Contad las bolas → coordinad al equipo → pulsad el número exacto de botones → mantenedlos pulsados durante 3 segundos.',attention:['Si la cuenta atrás llega a 0, los botones indicados en pantalla cambiarán.']},
    4:{objective:'Reconstruir y ordenar los fragmentos de la canción.',tools:'Tokens y terminales.',action:'Escuchad la canción → identificad el fragmento → marcadlo → buscad el siguiente.',attention:[]},
    6:{objective:'Mantener las luces encendidas hasta que la cuenta atrás llegue a 0.',tools:'Tokens y luces de los terminales.',action:'Identificad el color de vuestro token → buscad la luz del mismo color → acercad el token → continuad con el siguiente color.'}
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
    "action": "Identifiqueu la vostra serp → busqueu els símbols en l’ordre indicat → passeu el token per cada terminal.",
    "attention": [
      "Quan soni l’alarma, les serps es tornaran vermelles. Els símbols de la pantalla no canvien: busqueu als terminals el mateix símbol amb els colors invertits."
    ]
  },
  "3": {
    "objective": "Sumar punts durant 5 minuts.",
    "tools": "Botons dels terminals.",
    "action": "Llegiu la pregunta → identifiqueu les respostes correctes → marqueu cada resposta al seu terminal.",
    "attention": [
      "Els 10 terminals correctes sumen 10 punts: 4 respostes amb el verd i 6 amb el vermell. Amb errors no se sumen punts; els errors no resten punts.",
      "Podeu canviar amb l’altre botó fins que tots els terminals hagin respost. Continueu amb noves preguntes fins que acabin els 5 minuts."
    ]
  },
  "8": {
    "objective": "Recordar les formes i els seus colors.",
    "tools": "Tokens i botons de colors.",
    "action": "Busqueu el vostre token → memoritzeu les formes i els seus colors → busqueu les formes → introduïu els colors.",
    "attention": [
      "Les formes es poden introduir en qualsevol ordre.",
      "Per superar el repte, tots heu d’encertar les formes i els colors."
    ]
  },
  "1": {
    "objective": "Resoldre les sumes abans que el compte enrere arribi a 0.",
    "tools": "Tokens i números dels terminals.",
    "action": "Identifiqueu el número del vostre token → busqueu el número que completa la suma → acosteu el token al terminal.",
    "attention": [
      "Si resoleu una suma incorrectament, la ronda es reiniciarà.",
      "Si resoleu una suma que ja s’ha completat, la ronda es reiniciarà."
    ]
  },
  "5": {
    "objective": "Comptar el temps exacte que apareix a la pantalla.",
    "tools": "Token i terminal.",
    "action": "Memoritzeu el temps → espereu que s’encengui el vostre terminal → compteu el temps → acosteu el token al terminal.",
    "attention": [
      "Els segons de més o de menys se sumaran a l’error comú. Si se supera el marge d’error permès, la ronda es reiniciarà."
    ]
  },
  "12": {
    "objective": "Prémer tants botons com apareguin a la pantalla abans que s’acabi el temps.",
    "tools": "Botons dels terminals.",
    "action": "Compteu les boles → coordineu l’equip → premeu el nombre exacte de botons → manteniu-los premuts durant 3 segons.",
    "attention": [
      "Si el compte enrere arriba a 0, els botons indicats a la pantalla canviaran."
    ]
  },
  "4": {
    "objective": "Reconstruir i ordenar els fragments de la cançó.",
    "tools": "Tokens i terminals.",
    "action": "Escolteu la cançó → identifiqueu el fragment → marqueu-lo → busqueu el següent.",
    "attention": []
  },
  "6": {
    "objective": "Mantenir els llums encesos fins que el compte enrere arribi a 0.",
    "tools": "Tokens i llums dels terminals.",
    "action": "Identifiqueu el color del vostre token → busqueu el llum del mateix color → acosteu-hi el token → continueu amb el color següent."
  }
};
  // Player copy and GM notes share the same scoring rules.
  const timedScore=local(
    '100 punts. Des de 3:00 de joc, −10 cada minut.',
    '100 puntos. Desde 3:00 de juego, −10 cada minuto.',
    '100 points. From 3:00 elapsed, −10 each minute.');
  const attemptScore=local(
    '100 punts al primer intent. −10 per intent fallit.',
    '100 puntos al primer intento. −10 por intento fallido.',
    '100 points on the first attempt. −10 per failed attempt.');
  const scoringRules={
    1:local('100 punts. −3 per resposta incorrecta, repetida o fora de temps.', '100 puntos. −3 por respuesta incorrecta, repetida o fuera de tiempo.', '100 points. −3 per wrong, repeated or timed-out answer.'),
    2:timedScore,4:timedScore,5:attemptScore,8:attemptScore,
    3:local('Sumem punts: +10 per pregunta encertada; +20 si és daurada (cada 6a). Els errors no resten.', 'Sumamos puntos: +10 por pregunta acertada; +20 si es dorada (cada 6.ª). Los errores no restan.', 'Earn points: +10 per correct question; +20 for a golden question (every 6th). No points lost for errors.'),
    6:local('100 punts. −10 cada cop que s’apaguen els llums i es reinicia la càrrega.', '100 puntos. −10 cada vez que se apagan las luces y se reinicia la carga.', '100 points. −10 whenever the lights go out and charging restarts.'),
    12:local('100 punts. −10 cada cop que s’esgota el compte enrere.', '100 puntos. −10 cada vez que se agota la cuenta atrás.', '100 points. −10 whenever the countdown runs out.')
  };
  const scoringGuide={
    ca:{title:'ELS PUNTS SÓN DE TOT L’EQUIP',lead:'La pràctica no puntua. A partir d’ara, cada prova suma al resultat final.',available:'PUNTS EN JOC',availableText:'Els punts que podeu guanyar si supereu la prova. Poden baixar amb el temps o els errors.',earned:'PUNTS GUANYATS',earnedText:'Els punts que ja heu aconseguit. Al QUIZ, s’acumulen amb cada pregunta encertada.',end:'Abans de cada prova veureu la seva regla. Al final, els punts aconseguits.'},
    es:{title:'LOS PUNTOS SON DE TODO EL EQUIPO',lead:'La práctica no puntúa. A partir de ahora, cada prueba suma al resultado final.',available:'PUNTOS EN JUEGO',availableText:'Los puntos que podéis ganar si superáis la prueba. Pueden bajar con el tiempo o los errores.',earned:'PUNTOS GANADOS',earnedText:'Los puntos que ya habéis conseguido. En el QUIZ, se acumulan con cada pregunta acertada.',end:'Antes de cada prueba veréis su regla. Al final, los puntos conseguidos.'},
    eng:{title:'THE POINTS BELONG TO THE WHOLE TEAM',lead:'Practice earns no points. From now on, each challenge contributes to your final score.',available:'POINTS AT STAKE',availableText:'The points you can earn by completing the challenge. Time or errors may reduce them.',earned:'POINTS EARNED',earnedText:'The points you have already earned. In the QUIZ, they add up with each correct question.',end:'Each briefing explains its scoring rule. At the end, you will see the points earned.'}
  };
  const timedExample={
    rule:local('Quan arribeu als 3 minuts de joc…','Cuando lleguéis a los 3 minutos de juego…','When you reach 3 minutes of play…'),
    penalty:local('Perdreu 10 punts cada minut.','Perderéis 10 puntos cada minuto.','You lose 10 points each minute.')
  };
  const loseTen=local('Perdreu 10 punts.','Perderéis 10 puntos.','You lose 10 points.');
  const scoringExamples={
    1:{delta:3,rule:local('Resposta incorrecta, repetida o fora de temps…','Respuesta incorrecta, repetida o fuera de tiempo…','A wrong, repeated or timed-out answer…'),penalty:local('Perdreu 3 punts.','Perderéis 3 puntos.','You lose 3 points.')},
    2:timedExample,4:timedExample,
    3:{kind:'gain',rule:local('Cada pregunta encertada suma 10 punts.','Cada pregunta acertada suma 10 puntos.','Each correct question earns 10 points.'),penalty:local('Cada 6a pregunta és daurada: val 20 punts.','Cada 6.ª pregunta es dorada: vale 20 puntos.','Every 6th question is golden: worth 20 points.'),detail:local('Cal encertar els 10 terminals. Els errors no resten.','Hay que acertar los 10 terminales. Los errores no restan.','All 10 terminals must be correct. Errors never deduct points.')},
    5:{rule:local('Si supereu el marge d’error, repetireu la ronda.','Si superáis el margen de error, repetiréis la ronda.','If you exceed the error margin, you repeat the round.'),penalty:loseTen},
    6:{rule:local('Si s’apaguen els llums i es reinicia la càrrega…','Si se apagan las luces y se reinicia la carga…','If the lights go out and charging restarts…'),penalty:loseTen},
    8:{rule:local('Si cometeu un error, la ronda es reiniciarà.','Si cometéis un error, la ronda se reiniciará.','If you make a mistake, the round restarts.'),penalty:loseTen},
    12:{rule:local('Cada cop que s’esgota el compte enrere…','Cada vez que se agota la cuenta atrás…','Whenever the countdown runs out…'),penalty:loseTen}
  };
  for(const id of [tutorialId,...order,finalId]) {
    const intro=byId.get(id);intro.completed=completed;intro.total=total;
    intro.act=actFor(id);intro.isFinal=id===finalId;
    intro.steps=id===tutorialId?['elements','objective','tools','interaction']:id===journey.trivialId?['journey','objective','tools','interaction']:['objective','tools','interaction'];
    if(id===tutorialId)intro.elementsCopy={es:{title:'LA MISIÓN ESTÁ EN VUESTRAS MANOS',tokenTitle:'VUESTRO TOKEN ES PERSONAL',tokenLead:'Conservad el vuestro durante toda la partida.',terminalTitle:'LOS TERMINALES',terminalLead:'Botones, luces y símbolos para resolver los retos.',action:'Acercad vuestro token al lector del terminal para interactuar.',team:'Un único equipo: compartid información y coordinaos.',notes:'El token es personal: cada persona o pareja conserva el suyo durante toda la partida. Mostrad el lector de un terminal y cómo acercar el token para interactuar. Los terminales contienen botones, luces y símbolos. El nivel requiere trabajar en equipo: compartid lo que encontréis y coordinaos. Después explicad el Simulacro Inicial; esta pantalla no inicia la práctica.'}};
    if(id===2){
      intro.attentionCopy={es:{text:'Cuando suene la alarma, las serpientes se pondrán rojas. Los símbolos de la pantalla no cambian: buscad en los terminales el mismo símbolo con los colores invertidos.',before:4,after:5}};
      intro.steps.push('attention');
      Object.assign(intro.copy.es,{objectiveTitle:'Completar la serpiente correspondiente a cada token.',objectiveLead:'Completar la serpiente correspondiente a cada token.',exampleLead:'Tokens y símbolos de los terminales.',warning:'Identificad vuestra serpiente → buscad los símbolos en el orden indicado → pasad el token por cada terminal.',coordinateLead:'Identificad vuestra serpiente → buscad los símbolos en el orden indicado → pasad el token por cada terminal.'});
    }
    if(id===3){
      const paragraphs=['Los 10 terminales correctos suman 10 puntos: 4 respuestas con el verde y 6 con el rojo. Con errores no se suman puntos; los errores no restan puntos.','Podéis cambiar con el otro botón hasta que todos los terminales hayan respondido. Continuad con nuevas preguntas hasta que terminen los 5 minutos.'];
      const englishParagraphs=['All 10 terminals correct earn 10 points: 4 green answers and 6 red. Wrong answers earn no points, but do not deduct any either.','You can change with the other button until all terminals have answered. Keep answering new questions until the 5 minutes are up.'];
      intro.attentionCopy={es:{text:paragraphs.join(' '),paragraphs},eng:{text:englishParagraphs.join(' '),paragraphs:englishParagraphs}};
      intro.steps.push('attention');
      Object.assign(intro.copy.es,{objectiveTitle:'Sumar puntos durante 5 minutos.',objectiveLead:'Sumar puntos durante 5 minutos.',exampleLead:'Botones de los terminales.',warning:'Leed la pregunta → identificad las respuestas correctas → marcad cada respuesta en su terminal.',coordinateLead:'Leed la pregunta → identificad las respuestas correctas → marcad cada respuesta en su terminal.'});
      Object.assign(intro.copy.eng,{objectiveTitle:'Score points over 5 minutes.',objectiveLead:'Score points over 5 minutes.'});
    }
    if(reviewedCopy[id]){
      const approved=reviewedCopy[id];
      intro.reviewedBriefing=true;
      Object.assign(intro.copy.es,{objectiveTitle:approved.objective,objectiveLead:approved.objective,exampleLead:approved.tools,warning:approved.action,coordinateLead:approved.action});
      if(approved.attention){
        intro.attentionCopy={es:{text:approved.attention.join(' '),paragraphs:approved.attention}};
        intro.steps.push('attention');
      }
    }
    const catalan = reviewedCatalan[id];
    if(catalan){
      Object.assign(intro.copy.ca,{objectiveTitle:catalan.objective,objectiveLead:catalan.objective,exampleLead:catalan.tools,warning:catalan.action,coordinateLead:catalan.action});
      if(catalan.attention)intro.attentionCopy.ca={text:catalan.attention.join(' '),paragraphs:catalan.attention,...(id===2?{before:4,after:5}:{})};
    }
    if(id===tutorialId)intro.elementsCopy.ca={title:'LA MISSIÓ ÉS A LES VOSTRES MANS',tokenTitle:'EL VOSTRE TOKEN ÉS PERSONAL',tokenLead:'Conserveu el vostre durant tota la partida.',terminalTitle:'ELS TERMINALS',terminalLead:'Botons, llums i símbols per resoldre els reptes.',action:'Acosteu el vostre token al lector del terminal per interactuar.',team:'Un únic equip: compartiu informació i coordineu-vos.',notes:'El token és personal: cada persona o parella conserva el seu durant tota la partida. Mostra el lector, els botons, els llums i els símbols del terminal. Per interactuar, cal acostar el token al lector.'};
    if(id===3)for(const lang of ['ca','es','eng']){
      const golden=local('Cada 6a pregunta és daurada: val el doble (20 punts). El temps es pausa durant l’avís i els resultats.',
        'Cada 6.ª pregunta es dorada: vale el doble (20 puntos). El tiempo se pausa durante el aviso y los resultados.',
        'Every 6th question is golden: double points (20). Time pauses for the announcement and results.')[lang];
      const attention=intro.attentionCopy[lang];
      attention.paragraphs.push(golden);
      attention.text=attention.paragraphs.join(' ');
    }
    if(id===tutorialId){
      Object.assign(intro.elementsCopy.es,{screenTitle:'LA PANTALLA COMPARTIDA',screenLead:'Aquí veréis los juegos, las pistas y las instrucciones.',screenItems:['JUEGOS','PISTAS','INSTRUCCIONES'],parts:['LECTOR DEL TOKEN','BOTONES','LUCES','SÍMBOLOS'],notes:'Explicad primero la pantalla compartida: muestra los juegos, las pistas y las instrucciones. Cada persona o pareja conserva su token durante toda la partida. Mostrad en un terminal real el lector del token, los botones, las luces y los símbolos; explicad que su uso cambia según el reto. Acercad un token al lector para mostrar cómo se interactúa. Todo el grupo es un único equipo: compartid información y coordinaos. Después avanzad al título del Simulacro Inicial y explicad la práctica.'});
      Object.assign(intro.elementsCopy.ca,{screenTitle:'LA PANTALLA COMPARTIDA',screenLead:'Aquí veureu els jocs, les pistes i les instruccions.',screenItems:['JOCS','PISTES','INSTRUCCIONS'],parts:['LECTOR DEL TOKEN','BOTONS','LLUMS','SÍMBOLS'],notes:'Explica primer la pantalla compartida: mostra els jocs, les pistes i les instruccions. Cada persona o parella conserva el seu token durant tota la partida. Mostra en un terminal real el lector del token, els botons, els llums i els símbols; explica que el seu ús canvia segons el repte. Acosta un token al lector per mostrar com s’interactua. Tot el grup és un únic equip: compartiu informació i coordineu-vos. Després avança al títol del Simulacre Inicial i explica la pràctica.'});
      intro.elementsCopy.eng={title:'THE MISSION IS IN YOUR HANDS',screenTitle:'THE SHARED SCREEN',screenLead:'Here you will see the games, clues and instructions.',screenItems:['GAMES','CLUES','INSTRUCTIONS'],tokenTitle:'YOUR TOKEN IS PERSONAL',tokenLead:'Keep yours throughout the game.',terminalTitle:'THE TERMINALS',terminalLead:'Buttons, lights and symbols to solve the challenges.',parts:['TOKEN READER','BUTTONS','LIGHTS','SYMBOLS'],action:'Scan your token at the terminal reader to interact.',team:'One team: share information and coordinate your actions.',notes:'Explain the shared screen first: it shows the games, clues and instructions. Each person or pair keeps their token throughout the game. Point out the token reader, buttons, lights and symbols on a real terminal; their use changes with each challenge. Show how to scan a token at the reader. Everyone is on one team: share information and coordinate your actions. Then advance to the Initial Simulation title and explain the practice.'};
    }
    intro.journey=journey;
    if(id===3)intro.accent='#dc68a7';
    if(scoringExamples[id]){
      const example=scoringExamples[id],gain=example.kind==='gain',delta=example.delta||10;
      intro.puzzleScore={kind:gain?'gain':'loss',from:gain?10:100,to:gain?20:100-delta,delta:gain?20:delta,copy:{}};
      for(const lang of ['ca','es','eng']){
        const label=local('Puntuació','Puntuación','Scoring')[lang];
        const rule=example.rule[lang],penalty=example.penalty[lang],detail=example.detail?.[lang]||'';
        intro.puzzleScore.copy[lang]={label,eyebrow:label.toUpperCase(),
          stake:(gain?local('PUNTS PER PREGUNTA','PUNTOS POR PREGUNTA','POINTS PER QUESTION'):local('PUNTS EN JOC','PUNTOS EN JUEGO','POINTS AT STAKE'))[lang],
          rule,penalty,detail,
          note:scoringRules[id][lang]+' '+rule+' '+penalty+' '+detail+' '+local('Exemple il·lustratiu, no són punts de la partida. El GM decideix quan començar.','Ejemplo ilustrativo, no son puntos de la partida. El GM decide cuándo comenzar.','Illustrative example, not the game score. The GM decides when to start.')[lang]};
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
        const exampleNote=local(' La lletra alfa vermella és un exemple de les formes i els colors que cal recordar.',' La letra alfa roja es un ejemplo de las formas y los colores que hay que recordar.',' The red alpha is an example of the shapes and colours to remember.')[lang];
        t.notes[1]+=exampleNote;
        t.guidance.hints[1]+=exampleNote;
      }
      if(id===4){
        const registrationNote=local('Per registrar cada fragment, primer premeu el botó verd i després passeu el token pel terminal del fragment escollit. Cal tornar a prémer el botó verd abans de registrar el fragment següent. Passar el token sense activar el registre només reprodueix el fragment.','Para registrar cada fragmento, pulsad primero el botón verde y después pasad el token por el terminal del fragmento elegido. Hay que volver a pulsar el botón verde antes de registrar el siguiente fragmento. Pasar el token sin activar el registro solo reproduce el fragmento.','To register each fragment, first press the green button, then scan the token at the terminal for the chosen fragment. Press the green button again before registering the next fragment. Scanning the token without enabling recording only plays the fragment.')[lang];
        t.notes[2]+=' '+registrationNote;
        t.guidance.hints[2]+=' '+registrationNote;
      }
      if(['es','ca'].includes(lang)&&intro.reviewedBriefing)t.stepLabels=lang==='ca'?['Objectiu','Eines','Acció']:['Objetivo','Herramientas','Acción'];
      if(intro.attentionCopy){
        if(['es','ca'].includes(lang))t.stepLabels=lang==='ca'?['Objectiu','Eines','Acció']:['Objetivo','Herramientas','Acción'];
        t.stepLabels.push(local('Atenció','Atención','Attention')[lang]);
        t.notes.push((intro.attentionCopy[lang]||intro.attentionCopy.es).text);
        t.footers.push('');
      }
      if(id===3){
        const timingNote=local(' Les preguntes 6, 12, 18… són daurades, comptant tots els intents, també els fallits. Abans de mostrar-les, hi ha un avís de 4 segons amb el rellotge pausat i sense acceptar respostes. El rellotge també es pausa durant els 7 segons de resultats, tant si la resposta és correcta com incorrecta. Es reprèn amb la pregunta següent, després de l’avís si és daurada. No hi ha un límit de preguntes ni un objectiu de ratxa. Quan el temps arriba a zero, la prova acaba amb els punts acumulats i segueix la transició habitual de nivell completat.',
          ' Las preguntas 6, 12, 18… son doradas, contando todos los intentos, también los fallidos. Antes de mostrarlas, hay un aviso de 4 segundos con el reloj pausado y sin aceptar respuestas. El reloj también se pausa durante los 7 segundos de resultados, tanto si la respuesta es correcta como incorrecta. Se reanuda con la siguiente pregunta, después del aviso si es dorada. No hay límite de preguntas ni objetivo de racha. Cuando el tiempo llega a cero, la prueba termina con los puntos acumulados y sigue la transición habitual de nivel completado.',
          ' Questions 6, 12, 18… are golden, counting every attempt, including wrong answers. Before they appear, a 4-second announcement pauses the clock and answers are not accepted. The clock also pauses during the 7-second results, whether the answer is correct or incorrect. It resumes with the next question, after the announcement if it is golden. There is no question limit or streak goal. At zero, the challenge ends with the accumulated points and follows the normal level-completed transition.')[lang];
        t.notes[t.notes.length-1]+=timingNote;
        t.guidance.rhythm+=' '+intro.attentionCopy[lang].text+timingNote;
      }
      if(id===5) {
        t.notes[t.notes.length-1]+=local(' En iniciar, s’obre la preparació: memoritzeu el temps objectiu durant el compte enrere i comenceu a comptar quan s’encengui el vostre terminal.',' Al iniciar se abre la preparación: memorizad el tiempo objetivo durante la cuenta atrás y empezad a contar cuando se encienda vuestro terminal.',' Starting opens preparation: memorise the target time during the countdown and start counting when your terminal lights up.')[lang];
        const scoreNote=local(' Una única ronda de 30 segons, amb 5 segons de preparació inicial i 9 en cada reintent. El marge inicial és de 10 segons d’error absolut acumulat i augmenta 4 segons després de cada intent fallit. El primer intent dona 100 punts; cada reintent resta 10 punts. Si fallen els 10 intents, es mostren els resultats durant 5 segons i després «INTENTS ESGOTATS» durant 5 segons. Es passa automàticament a la següent presentació, sense marcar el repte com a superat.',
          ' Una única ronda de 30 segundos, con 5 segundos de preparación inicial y 9 en cada reintento. El margen inicial es de 10 segundos de error absoluto acumulado y aumenta 4 segundos tras cada intento fallido. El primer intento da 100 puntos; cada reintento resta 10 puntos. Si fallan los 10 intentos, se muestran los resultados durante 5 segundos y después «INTENTOS AGOTADOS» durante 5 segundos. Se pasa automáticamente a la siguiente presentación, sin marcar el reto como superado.',
          ' One 30-second round, with 5 seconds of initial preparation and 9 before each retry. The initial margin is 10 seconds of accumulated absolute error and increases by 4 seconds after each failed attempt. The first attempt awards 100 points; each retry subtracts 10 points. If all 10 attempts fail, results remain visible for 5 seconds, then «NO ATTEMPTS LEFT» appears for 5 seconds. The next briefing opens automatically, without awarding completion.')[lang];
        const warning=local(' Els dos últims segons de preparació de l’últim intent mostren «ÚLTIM INTENT».',' Los dos últimos segundos de preparación del último intento muestran «ÚLTIMO INTENTO».',' The final two seconds of preparation for the last attempt show “LAST ATTEMPT”.')[lang];
        t.notes[t.notes.length-1]+=scoreNote+warning;
        t.guidance.rhythm+=scoreNote+warning;
      }
      if(id===8) {
        const scoreNote=local(' Els contenidors amb les dues formes i colors correctes es conserven. El primer intent dona 100 punts; cada nou intent resta 10 punts. Hi ha un màxim de 10 intents. Si fallen tots, es mostra «INTENTS ESGOTATS» durant 5 segons i es passa automàticament a la següent presentació, sense marcar el repte com a superat.',
          ' Los contenedores con las dos formas y colores correctos se conservan. El primer intento da 100 puntos; cada nuevo intento resta 10 puntos. Hay un máximo de 10 intentos. Si fallan todos, se muestra «INTENTOS AGOTADOS» durante 5 segundos y se pasa automáticamente a la siguiente presentación, sin marcar el reto como superado.',
          ' Containers with both correct shapes and colours stay confirmed. The first attempt awards 100 points; each new attempt subtracts 10 points. There are at most 10 attempts. If all attempts fail, «NO ATTEMPTS LEFT» appears for 5 seconds before automatically opening the next briefing, without awarding completion.')[lang];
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
        t.notes.unshift(local('Ara arriba el QUIZ: compartiu el que sabeu i decidiu junts. Després vindrà el segon bloc de reptes i el final. El mapa presenta el primer bloc com a superat en arribar a aquesta etapa; no modifica la puntuació ni els assoliments de la piràmide.','Ahora llega el QUIZ: compartid lo que sabéis y decidid juntos. Después vendrá el segundo bloque de retos y el final. El mapa presenta el primer bloque como superado al llegar a esta etapa; no modifica la puntuación ni los logros de la pirámide.','Now comes the QUIZ: share what you know and decide together. The second block of challenges and the final come next. The map presents the first block as completed at this stage; it does not change the score or earned pyramid progress.')[lang]);
        t.footers.unshift(local('Compartiu el que sabeu. Decidiu junts.','Compartid lo que sabéis. Decidid juntos.','Share what you know. Decide together.')[lang]);
      }
    }
    for(const lang of ['ca','es','eng']){
      intro.copy[lang].stepLabels.splice(id===tutorialId?1:0,0,local('Presentació de la prova','Presentación de la prueba','Challenge introduction')[lang]);
      intro.copy[lang].notes.splice(id===tutorialId?1:0,0,local('Entrada automàtica del nom de la prova, de 4,2 segons. Després apareix l’explicació; els passos següents i l’inici del joc continuen al teu control.','Entrada automática del nombre de la prueba, de 4,2 segundos. Después aparece la explicación; los pasos siguientes y el inicio del juego siguen bajo tu control.','Automatic 4.2-second challenge title. The briefing follows; you still control its remaining steps and the game start.')[lang]);
      intro.copy[lang].footers.splice(id===tutorialId?1:0,0,'');
      if(id===tutorialId){
        intro.copy[lang].stepLabels.unshift(local('Com funciona el joc','Cómo funciona el juego','How the game works')[lang]);
        intro.copy[lang].notes.unshift(local('Entrada de 4,2 segons per presentar el funcionament del joc. Després apareix el diagrama de pantalla, token i terminal i es manté fins que avancis.','Entrada de 4,2 segundos para presentar el funcionamiento del juego. Después aparece el diagrama de pantalla, token y terminal y permanece hasta que avances.','A 4.2-second introduction to how the game works. The screen, token and terminal diagram follows and waits for your command.')[lang]);
        intro.copy[lang].footers.unshift('');
      }
    }
    if(id===(order[0]||finalId)){
      intro.scoringGuide=scoringGuide;
      intro.steps.unshift('scoring-guide');
      intro.autoAdvanceMs.unshift(0);
      for(const lang of ['ca','es','eng']){
        const guide=scoringGuide[lang],t=intro.copy[lang];
        t.stepLabels.unshift(local('Els punts de l’equip','Los puntos del equipo','Team points')[lang]);
        t.notes.unshift([guide.lead,guide.available+': '+guide.availableText,guide.earned+': '+guide.earnedText,guide.end].join(' '));
        t.footers.unshift('');
      }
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
  const closing=scene('closing','closing',local('LA PIRÀMIDE<br>ÉS VOSTRA.','LA PIRÁMIDE<br>ES VUESTRA.','THE PYRAMID<br>IS YOURS.'),local('Ho heu aconseguit junts.','Lo habéis conseguido juntos.','You achieved it together.'),['cover','thanks']);
  closing.completed=total;closing.previous=total-1;closing.total=total;closing.act=acts[2];closing.autoAdvanceMs=[11000,0];
  closing.puzzleOrder=[...order,finalId];
  for(const lang of ['ca','es','eng'])closing.copy[lang].notes=[local('Celebreu-ho amb el grup. El tancament passa sol a la puntuació final.','Celebradlo con el grupo. El cierre pasa solo a la puntuación final.','Celebrate with the group. The finale continues automatically to the final score.')[lang],local('Pantalla de foto. Pregunteu: què heu aconseguit perquè heu treballat junts?','Pantalla de foto. Preguntad: ¿qué habéis conseguido porque habéis trabajado juntos?','Photo screen. Ask: what did working together make possible?')[lang]];
  if(window.PyramidClosing){
    closing.copy.ca.name='Tancament · La Piràmide';
    closing.copy.ca.stepLabels=['Aquest moment és vostre','Foto d’equip'];
    closing.copy.ca.notes=[
      'Tancament automàtic: 10 s de càrrega i 50,4 s de locució catalana. La veu governa els subtítols i el pas a la puntuació final. Música orquestral de victòria, més baixa sota la veu i amb més presència després. Deixa gaudir el grup; pots pausar, repetir o avançar al recompte. Guió: '+PyramidClosing.recording('ca').cues.map(c=>c.text.replaceAll('\n',' ')).join(' '),
      'Composició estable per a la foto. Recull l’aplaudiment: «Missió complerta, equip! Acosteu-vos, que aquesta foto és vostra». Repetir torna a iniciar el tancament sense sumar progrés.'
    ];
    closing.copy.es.name='Cierre · La Pirámide';
    closing.copy.es.stepLabels=['Este momento es vuestro','Foto de equipo'];
    closing.copy.es.notes=[
      'Cierre automático en castellano · 78 s provisionales: 10 s de carga y 68 s de mensaje, con música orquestal de victoria y subtítulos. Después aparece el recuento final y la música continúa. Locución pendiente de ElevenLabs. Deja que el grupo disfrute del final; puedes pausar, repetir o avanzar al recuento. Guion: '+PyramidClosing.narration,
      'Composición estable para la foto. Recoge el aplauso: «¡Misión cumplida, equipo! Acercaos, que esta foto es vuestra». Repetir vuelve a iniciar el cierre sin sumar progreso.'
    ];
  }
  closing.steps.splice(1,0,'score');
  closing.autoAdvanceMs.splice(1,0,0);
  for(const lang of ['ca','es','eng']){
    closing.copy[lang].stepLabels.splice(1,0,local('Resum de la partida','Resumen de la partida','Game summary')[lang]);
    closing.copy[lang].notes.splice(1,0,local(
      'Comenta el total, el desglossament i la prova amb més punts. Si hi ha un empat, es destaquen totes les proves empatades. Avança a la foto quan el grup estigui a punt.',
      'Comenta el total, el desglose y la prueba con más puntos. Si hay empate, se destacan todas las pruebas empatadas. Avanza a la foto cuando el grupo esté listo.',
      'Talk through the total, the breakdown and the highest-scoring challenge. Tied challenges are all highlighted. Move on to the photo when the group is ready.')[lang]);
    closing.copy[lang].footers.splice(1,0,closing.copy[lang].slogan);
  }
  flow.push(closing);
  for(const lang of ['ca','es','eng']) {
    const t=flow[1].copy[lang];
    t.stepLabels=flow[1].story.map(b=>b.label[lang]);
    t.notes=flow[1].story.map(b=>!b.seconds?b.voice[lang]:window.PyramidOpeningStory.recording(lang)?'Locució: '+b.voice[lang]:local('Guió de veu (gravació pendent): ','Guion de voz (grabación pendiente): ','Voice script (recording pending): ')[lang]+b.voice[lang]);
    t.nextLabels={
      hold:local('Tokens repartits · triar el nom →','Tokens repartidos · elegir el nombre →','Tokens handed out · choose a name →')[lang],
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
    8:['Look and remember','The shapes disappear','Scan at both terminals'],
    3:['Your option','Decide together','Each terminal answers'],
    5:['Your light turns on','Count in your head','Scan your token'],
    12:['Count by colour','Share the presses','Hold them together'],
    4:['LISTEN · Scan your token','REGISTER · Green → token → next fragment'],
    6:['Your colour lights up','Reach the terminal','Scan your token']
  };
  for(const intro of flow.filter(c=>c.kind==='puzzle')){
    const originalSteps=intro.steps.slice();
    intro.localizedSteps={};
    for(const lang of ['ca','es','eng']){
      const t=intro.copy[lang],old={labels:t.stepLabels,notes:t.notes,footers:t.footers};
      t.cardActions=lang==='eng'?englishCardActions[intro.puzzleId]:t.coordinateLead.split(' → ').map(s=>s.replace(/\.$/,''));
      const steps=[],labels=[],notes=[],footers=[];
      const add=(key,label,note,footer='')=>{steps.push(key);labels.push(label);notes.push(note);footers.push(footer);};
      originalSteps.forEach((key,i)=>{
        if(key==='interaction')return;
        if(key==='tools'){
          t.cardActions.forEach((action,n)=>{
            const extra=n===0?old.notes[i]:n===t.cardActions.length-1?old.notes[originalSteps.indexOf('interaction')]:'';
            add('card-'+(n+1),`${local('Targeta','Tarjeta','Card')[lang]} ${n+1} · ${action}`,action+(extra?' '+extra:''));
          });
        }else if(key==='elements'){
          const e=intro.elementsCopy[lang];
          [e.screenTitle,e.tokenTitle,e.terminalTitle].forEach((label,n)=>add('elements-'+(n+1),label,
            [e.screenLead,e.tokenLead,e.parts.join(' · ')+' '+e.action][n]+' '+old.notes[i]));
        }else if(key==='scoring-guide'){
          const g=intro.scoringGuide[lang];
          [g.available,g.earned].forEach((label,n)=>add('scoring-guide-'+(n+1),label,
            n===0?g.lead+' '+g.availableText:g.earnedText+' '+g.end));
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
  window.PyramidActs=acts;
  window.PyramidFlow=flow;
})();
