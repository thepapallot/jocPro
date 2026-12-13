(() => {
  const copy={
    ca:{podium:'PODI',ranking:'CLASSIFICACIÓ',loading:'Carregant resultats…',error:'No es poden carregar els resultats. Torneu a obrir aquesta pantalla.',points:'punts',live:'Provisional',final:'Resultat final'},
    es:{podium:'PODIO',ranking:'CLASIFICACIÓN',loading:'Cargando resultados…',error:'No se pueden cargar los resultados. Volved a abrir esta pantalla.',points:'puntos',live:'Provisional',final:'Resultado final'},
    eng:{podium:'PODIUM',ranking:'LEADERBOARD',loading:'Loading results…',error:'Results could not be loaded. Reopen this screen to retry.',points:'points',live:'Provisional',final:'Final result'}
  };
  function markup(language){
    return `<div class="competition">
      <canvas width="1920" height="860" aria-hidden="true"></canvas>
      <div class="competition-heading">
        <img src="/static/images/shared/piramide/token-principal.webp" alt="">
        <div><p class="competition-status" role="status">${copy[language].loading}</p><h1></h1></div>
      </div>
      <div class="competition-list"></div></div>`;
  }
  function celebrate(canvas,delay){
    const effects=window.PyramidFinaleEffects.create(canvas);
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start=performance.now()+delay;
    function frame(now){
      if(!canvas.isConnected||canvas.closest('.j-leaving'))return;
      const ms=Math.max(0,now-start);
      effects.render({shot:now<start?'result':'found',ms,localMs:ms,reduced});
      if(!reduced&&ms<3800)requestAnimationFrame(frame);
    }
    frame(performance.now());
  }
  async function mount(root,id,language){
    const t=copy[language],status=root.querySelector('.competition-status');
    try{
      const response=await fetch(`/test/competition/${id}`,{cache:'no-store'});
      if(!response.ok)throw Error(`HTTP ${response.status}`);
      const result=await response.json();
      if(!root.isConnected)return;
      const podium=result.team_count<=3;
      root.classList.toggle('competition-podium',podium);
      root.querySelector('h1').textContent=podium?t.podium:t.ranking;
      const entries=[...result.ranking,...Array(result.team_count-result.ranking.length).fill(null)];
      const list=root.querySelector('.competition-list');
      const complete=result.ranking.length===entries.length;
      const interval=podium?550:130;
      if(!podium&&entries.length<=5)list.className+=' competition-single';
      entries.forEach((team,index)=>{
        const row=document.createElement('div'),rank=document.createElement('strong'),name=document.createElement('span'),score=document.createElement('b');
        row.className='competition-entry';
        if(!team)row.className+=' is-unknown';
        else if(team.rank===1)row.className+=' is-first';
        else if(team.rank===2)row.className+=' is-second';
        if(podium)row.style.order=String(index===0?2:index===1?1:3);
        row.style.animationDelay=`${(entries.length-(team?.rank??entries.length))*interval}ms`;
        rank.textContent=team?String(team.rank):'';
        name.textContent=team?.team_name||'?';
        name.title=name.textContent;
        if(team&&name.textContent.length>16)name.className='long-name';
        score.textContent=team?`${new Intl.NumberFormat(language==='eng'?'en-GB':language).format(team.points)} ${t.points}`:'';
        row.append(rank,name,score);list.append(row);
      });
      status.textContent=complete?t.final:`${t.live} · ${result.ranking.length}/${entries.length}`;
      if(result.ranking.length)celebrate(root.querySelector('canvas'),(entries.length-1)*interval+340);
    }catch(error){console.error('[competition]',error);status.textContent=t.error;}
  }
  window.PyramidCompetition={markup,mount};
})();
