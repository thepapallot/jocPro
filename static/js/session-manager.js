/* Agenda and editor UI. Server sessions are authoritative; cached drafts are labelled. */
(() => {
  const $=id=>document.getElementById(id);
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const localDay=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
  const time=value=>value?Date.parse(value.includes('T')?value:value.replace(' ','T')+'Z'):NaN;
  const duration=(start,end)=>{const ms=time(end)-time(start);if(!Number.isFinite(ms)||ms<0)return '—';const sec=Math.round(ms/1000);return `${Math.floor(sec/60)} min ${sec%60} s`;};
  let records=[],activeId=null,selected=null,view='pending',dirty=false,callbacks={},detailRequest=0;
  let agendaReady=null,competitionDraft=false,competitionNotice=null,competitionBusy=false;
  const status=s=>s.ended_at?'Finalizada':s.started_at||s.puzzle_count?'En curso':s.session_id===activeId?'Preparada':'Pendiente';
  const competitionLabel=(s,count=s?.competition_team_count)=>s?.competition_id?`Competición #${s.competition_id} · Equipo ${s.team_number}${count?` de ${count}`:''}`:'Sin competición';
  const discardChanges=()=>!dirty||window.confirm('Hay cambios sin guardar. ¿Descartarlos y abrir otra sesión?');
  function setView(next){
    view=next;
    document.querySelectorAll('[data-session-view]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.sessionView===view)));
  }
  function renderCompetition(){
    const groups=new Map();
    for(const row of records){
      if(!row.competition_id)continue;
      const group=groups.get(row.competition_id)||{latest:row,archived:0};
      if(row.team_number>group.latest.team_number)group.latest=row;
      if(row.ended_at)group.archived++;
      groups.set(row.competition_id,group);
    }
    const picker=$('gm-competition-select'),previous=picker.value;
    const open=[...groups.values()].filter(({latest,archived})=>archived<latest.competition_team_count).sort((a,b)=>b.latest.competition_id-a.latest.competition_id);
    picker.replaceChildren(...open.map(({latest:s})=>new Option(`Competición #${s.competition_id} · ${s.company||s.name||'Sin nombre'}`,s.competition_id)));
    const chosen=open.find(({latest})=>String(latest.competition_id)===previous)||open[0];
    const team=chosen?.latest,count=team?.competition_team_count;
    if(team)picker.value=String(team.competition_id);
    $('gm-competition-picker').hidden=!team;
    picker.disabled=competitionBusy;
    $('gm-competition-retry').hidden=agendaReady!==false;
    $('gm-competition-retry').disabled=competitionBusy;
    const progress=$('gm-competition-progress'),button=$('gm-competition-next');
    button.hidden=!team||!agendaReady;
    button.disabled=competitionBusy;
    if(!agendaReady){
      progress.textContent=agendaReady===null?'Consultando competiciones…':'No se ha podido actualizar la lista. Consulta el servidor antes de continuar.';
      return;
    }
    if(!team){progress.textContent='No hay competiciones pendientes.';return;}
    const summary=`${chosen.archived} de ${count} equipos archivados.`;
    if(!team.ended_at){
      const needsArchive=team.team_number<count&&status(team)!=='Pendiente';
      progress.textContent=`${summary} Partida #${team.session_id} · ${status(team)}.${needsArchive?' Archívala antes de crear el siguiente equipo.':''}`;
      button.textContent=`Abrir partida del equipo ${team.team_number} de ${count}`;
      return {team,create:false};
    }
    if(team.team_number>=count){progress.textContent=summary;button.hidden=true;return;}
    if(activeId){progress.textContent=`${summary} Archiva la partida activa #${activeId} antes de crear otro equipo.`;button.hidden=true;return;}
    progress.textContent=`${summary} Equipo ${team.team_number+1} sin partida.`;
    button.textContent=`Crear partida del equipo ${team.team_number+1} de ${count}`;
    return {team,create:true};
  }
  function typeRange(){
    const kind=$('gm-session-type').value;
    $('gm-session-players').min=kind==='test'?'1':'10';
    $('gm-session-players').max='20';
    const badge=$('gm-session-editor-state');
    badge.textContent=(kind==='test'?'Prueba · ':'')+(selected?status(selected):'Borrador');
    badge.classList.toggle('session-test',kind==='test');
  }
  function editorState(message){
    typeRange();
    $('gm-competition-field').hidden=$('gm-competition-help').hidden=Boolean(selected)||!competitionDraft;
    $('gm-session-editor-title').textContent=selected?`Partida #${selected.session_id} · ${selected.name||'Sin nombre'}`:competitionDraft?'Nueva competición · Equipo 1':'Nueva partida · sin ID todavía';
    $('gm-session-type').disabled=Boolean(selected?.started_at||selected?.puzzle_count);
    $('gm-confirm-session-btn').disabled=Boolean(selected?.ended_at);
    $('gm-reopen-session-btn').disabled=!selected?.ended_at||Boolean(callbacks.busy?.());
    actionLabels();
    $('gm-delete-session-btn').disabled=!selected?.session_id||selected.session_id===activeId;
    $('gm-session-save-state').textContent=message||(selected?(competitionNotice===selected.session_id?competitionSavedLabel(selected):'Guardada en el servidor.'):'Completa los datos de la partida nueva.');
    $('gm-session-form-error').hidden=true;
  }
  function actionLabels(){
    const newCompetition=!selected&&competitionDraft;
    $('gm-competition-status').textContent=newCompetition?`Nueva competición · Equipo 1 de ${$('gm-competition-count').value}`:competitionLabel(selected);
    const current=Boolean(selected?.session_id&&selected.session_id===activeId);
    const recorded=Boolean(selected?.started_at||selected?.puzzle_count);
    $('gm-confirm-session-btn').textContent=selected?.ended_at?'Partida finalizada':current&&recorded?`${dirty?'Guardar y volver a':'Volver a'} la partida #${selected.session_id} →`:recorded?`Retomar la partida #${selected.session_id} →`:selected?`Iniciar la partida #${selected.session_id} →`:newCompetition?'Crear competición e iniciar equipo 1 →':'Crear e iniciar partida →';
    $('gm-reopen-session-btn').textContent=selected?.ended_at?`Reabrir la partida #${selected.session_id} y continuar`:'Reabrir la partida finalizada';
    $('gm-reopen-session-btn').hidden=!selected?.ended_at;
    $('gm-save-session-btn').textContent=selected?'Guardar cambios':newCompetition?'Crear competición sin iniciar equipo 1':'Crear para más adelante';
    const canClose=Boolean(selected?.session_id&&!selected.ended_at&&(recorded||current));
    $('gm-close-session-btn').textContent=selected?`Finalizar y archivar #${selected.session_id}`:'Finalizar y archivar partida';
    $('gm-close-session-btn').disabled=!canClose||Boolean(callbacks.busy?.());
    $('gm-close-session-btn').hidden=!canClose;
    $('gm-close-session-help').hidden=!canClose;
    $('gm-delete-session-btn').hidden=!selected?.session_id;
    $('gm-close-session-btn').title=canClose?'Finalizar esta partida conservando sus resultados':'Selecciona una partida en curso para finalizarla';
    const other=activeId&&selected?.session_id!==activeId?` La partida activa sigue siendo la #${activeId}.`:'';
    $('gm-session-target').textContent=selected?`Estás editando la partida #${selected.session_id}. Guardar cambios no crea otra partida.${other}`:newCompetition?`Crearás una competición nueva y la partida de su primer equipo.${other}`:`Crearás una partida independiente, con un ID nuevo y sin resultados anteriores.${other}`;
    $('gm-session-next-step').textContent=selected?.ended_at?'Esta partida está archivada. Puedes reabrirla para continuar o copiar sus datos a una partida nueva.':recorded?'Retomar añade los nuevos resultados a esta misma partida; no crea un ID nuevo.':'Iniciar registra el comienzo de la partida; los puzzles se inician desde el control.';
  }
  function render(){
    renderCompetition();
    const query=$('gm-session-search').value.trim().toLocaleLowerCase();
    const kind=$('gm-session-filter-type').value,day=$('gm-session-filter-date').value;
    const list=records.filter(s=>Boolean(s.ended_at)===(view==='history')&&(kind==='all'||(s.session_type||'real')===kind)&&(!day||s.expected_day===day)&&[s.name,s.company,s.place].join(' ').toLocaleLowerCase().includes(query));
    list.sort((a,b)=>{const aa=[a.expected_day,a.expected_time].join(' '),bb=[b.expected_day,b.expected_time].join(' ');return view==='pending'?aa.localeCompare(bb):bb.localeCompare(aa);});
    $('gm-session-list').innerHTML=list.map(s=>`<button type="button" class="gm-session-item${selected?.session_id===s.session_id?' is-selected':''}${s.session_id===activeId?' is-current':''}" data-agenda-id="${s.session_id}"><span class="session-item-top"><strong>#${s.session_id} · ${esc(s.name||'Partida sin nombre')}</strong><span class="session-badge${s.session_type==='test'?' session-test':''}">${s.session_type==='test'?'Prueba · ':''}${status(s)}</span></span><span>${esc([s.company,s.expected_day,s.expected_time].filter(Boolean).join(' · '))}</span><span>${esc([s.place,`${s.players_num??'—'} jugadores`,window.PyramidLanguage.label(s.language)].filter(Boolean).join(' · '))}</span>${s.session_id===activeId?'<span>Partida activa</span>':''}</button>`).join('')||'<div class="gm-empty">No hay sesiones con estos filtros.</div>';
    $('gm-session-list-state').textContent=`${list.length} ${view==='history'?'sesiones finalizadas':'sesiones pendientes o en curso'}`;
    $('gm-session-list').querySelectorAll('[data-agenda-id]').forEach((button,index)=>{
      const session=list[index];
      const membership=document.createElement('span');
      membership.className='session-membership';
      membership.textContent=competitionLabel(session);
      button.append(membership);
      button.addEventListener('click',()=>{
        if(callbacks.busy?.()||!discardChanges())return;
        dirty=false;selected=session;callbacks.select(session);editorState();render();
        $('gm-session-detail-prompt').hidden=true;$('gm-edit-session-btn').hidden=false;
        detail(session.session_id);
      });
    });
  }
  function openCompetitionTeam(team){
    dirty=false;
    selected=team;
    callbacks.select(team);
    setView('pending');
    $('gm-session-search').value='';$('gm-session-filter-date').value='';$('gm-session-filter-type').value='all';
    $('gm-session-detail-prompt').hidden=true;$('gm-edit-session-btn').hidden=false;
    editorState();render();callbacks.edit();
    $('gm-session-editor-title').focus();
    detail(team.session_id);
  }
  const competitionSavedLabel=team=>`Partida #${team.session_id} guardada · ${competitionLabel(team)} · ${status(team)==='Pendiente'?'Pendiente de iniciar':status(team)}.`;
  async function continueCompetition({team,create}){
    const feedback=$('gm-competition-feedback');
    if(!create){feedback.textContent='';openCompetitionTeam(team);return;}
    competitionBusy=true;
    renderCompetition();
    feedback.textContent='Comprobando la competición…';
    let id;
    try{
      await callbacks.refresh();
      const current=renderCompetition();
      if(!agendaReady){feedback.textContent='No se ha podido comprobar la competición. No se ha solicitado ninguna partida.';return;}
      if(!current?.create||current.team.session_id!==team.session_id){
        feedback.textContent='La competición ha cambiado. Revisa la acción que aparece ahora.';
        return;
      }
      feedback.textContent=`Guardando la partida del equipo ${team.team_number+1}…`;
      const response=await fetch(`/test/competition/${team.competition_id}/next`,{method:'POST'});
      const result=await response.json();
      if(!response.ok){feedback.textContent=result.error||'El servidor no ha aceptado la solicitud.';await callbacks.refresh();return;}
      id=result.session_id;
      if(!Number.isInteger(id))throw Error('Missing session ID');
      competitionNotice=id;
      feedback.textContent=`Partida #${id} guardada en la competición #${team.competition_id}.`;
      await callbacks.refresh();
      let next=records.find(row=>row.session_id===id);
      if(!next){
        const detailResponse=await fetch(`/test/session/${id}`,{cache:'no-store'});
        if(!detailResponse.ok)throw Error('Session detail unavailable');
        const {session}=await detailResponse.json();
        next={...session,competition_team_count:team.competition_team_count};
        records.push(next);
      }
      feedback.textContent=competitionSavedLabel(next);
      openCompetitionTeam(next);
    }catch(error){
      feedback.textContent=Number.isInteger(id)?`Partida #${id} guardada en la competición #${team.competition_id}. Actualiza competiciones para abrirla.`:'No se ha podido confirmar si se guardó la partida. Actualiza competiciones antes de volver a intentarlo.';
      agendaReady=false;
    }finally{competitionBusy=false;renderCompetition();}
  }
  async function detail(id){
    const request=++detailRequest;
    const pane=$('gm-session-results');pane.hidden=true;
    try{
      const response=await fetch(`/test/session/${id}`,{cache:'no-store'});
      if(!response.ok)throw Error('No se ha podido cargar el resultado.');
      const result=await response.json();
      if(request!==detailRequest)return;
      const s=result.session,puzzles=result.puzzles;
      const total=window.PyramidScore.totalFor(result,id,window.TEST_PUZZLE_TUTORIAL);
      pane.innerHTML=`<h3>Resultado de ${esc(s.name||'la sesión')}${s.session_type==='test'?' · Prueba':''}</h3><div class="session-result-summary"><span><strong>Estado:</strong> ${status(s)}</span><span><strong>Duración de juego:</strong> ${duration(s.started_at,s.game_completed_at||s.ended_at)}</span><span><strong>Game Master:</strong> ${esc(s.game_master||'Sin indicar')}</span>${puzzles.length?`<span><strong>Total registrado:</strong> ${total} puntos</span>`:''}</div>${puzzles.length?`<div class="session-results-table"><table><thead><tr><th>Reto</th><th>Ronda</th><th>Duración</th><th>Puntos registrados</th><th>Registro</th></tr></thead><tbody>${puzzles.map(p=>`<tr><td>${esc(window.PyramidPuzzleNames.name(p.puzzle_num,s.language||'es'))}</td><td>${esc(p.round_num??'—')}</td><td>${duration(p.started_at,p.ended_at)}</td><td>${p.puzzle_num===window.TEST_PUZZLE_TUTORIAL?'No puntúa':p.total_points===null?'—':p.total_points}</td><td>${p.ended_at?'Cerrado':'Sin cierre registrado'}</td></tr>`).join('')}</tbody></table></div>`:'<p>No hay retos registrados.</p>'}<p class="gm-action-note">El total suma los puntos registrados de todas las rondas, excepto el simulacro. Un registro sin cierre puede conservar el valor inicial de 0 puntos.</p>`;
      const membership=document.createElement('p');
      membership.className='session-membership';
      membership.textContent=competitionLabel(s,records.find(row=>row.session_id===id)?.competition_team_count);
      pane.querySelector('h3').after(membership);
      pane.hidden=false;
    }catch(error){if(request!==detailRequest)return;console.error('[session-results]',error);pane.innerHTML='<p role="alert">No se ha podido cargar el resultado. Selecciona la sesión para volver a intentarlo.</p>';pane.hidden=false;}
  }
  window.PyramidSessions={
    init(options){
      callbacks=options;
      $('gm-new-test-session-btn').addEventListener('click',()=>callbacks.create('test'));
      $('gm-new-competition-btn').addEventListener('click',()=>{if(!callbacks.busy?.()&&discardChanges())callbacks.create('competition');});
      $('gm-refresh-sessions').addEventListener('click',()=>callbacks.refresh());
      $('gm-edit-session-btn').addEventListener('click',()=>callbacks.edit());
      $('gm-competition-select').addEventListener('change',()=>{$('gm-competition-feedback').textContent='';renderCompetition();});
      $('gm-competition-retry').addEventListener('click',()=>callbacks.refresh());
      $('gm-competition-next').addEventListener('click',()=>{
        if(callbacks.busy?.()||competitionBusy)return;
        const action=renderCompetition();
        if(action&&discardChanges())callbacks.run(()=>continueCompetition(action));
      });
      for(const id of ['gm-session-search','gm-session-filter-type','gm-session-filter-date'])$(id).addEventListener('input',render);
      document.querySelectorAll('[data-session-view]').forEach(button=>button.addEventListener('click',()=>{
        setView(button.dataset.sessionView);
        if(selected&&Boolean(selected.ended_at)!==(view==='history')){
          detailRequest++;$('gm-session-results').hidden=true;$('gm-edit-session-btn').hidden=true;$('gm-session-detail-prompt').hidden=false;
        }
        render();
      }));
      $('gm-session-form').addEventListener('submit',e=>{e.preventDefault();if(!selected?.ended_at)callbacks.start();});
      $('gm-session-form').addEventListener('input',()=>{dirty=true;typeRange();actionLabels();$('gm-session-save-state').textContent='Cambios sin guardar.';});
      this.fresh('real');
    },
    agenda(payload){
      records=payload.sessions;activeId=payload.active_session_id;agendaReady=true;
      const loaded=records.find(s=>s.session_id===callbacks.selectedId?.());
      if(loaded){selected=loaded;if(!dirty)editorState();}
      render();
    },
    refreshEditor(){
      const errorVisible=!$('gm-session-form-error').hidden;
      if(!dirty)editorState();
      if(errorVisible)$('gm-session-form-error').hidden=false;
    },
    fresh(kind='real'){
      dirty=false;selected=null;detailRequest++;$('gm-session-results').hidden=true;$('gm-edit-session-btn').hidden=true;$('gm-session-detail-prompt').hidden=false;
      competitionDraft=kind==='competition';
      $('gm-competition-feedback').textContent='';
      setView('pending');$('gm-session-search').value='';$('gm-session-filter-date').value='';
      const form=$('gm-session-form');form.elements.sessionType.value=kind==='test'?'test':'real';form.elements.date.value=localDay();
      $('gm-competition-count').value='2';
      form.elements.players.value='10';$('gm-session-options').open=false;
      if(kind==='test'){form.elements.sessionName.value=`Prueba · ${localDay()}`;form.elements.company.value='Pruebas';form.elements.players.value='10';}
      editorState(kind==='test'?'Nueva prueba prellenada. Revisa los datos antes de crearla.':'Completa los datos de la partida nueva.');render();
    },
    validate(){
      typeRange();
      const fields=[...$('gm-session-form').querySelectorAll('input,select,textarea')];
      const disabled=fields.map(field=>field.disabled);
      fields.forEach(field=>field.disabled=false);
      const valid=$('gm-session-form').reportValidity();
      fields.forEach((field,i)=>field.disabled=disabled[i]);
      return valid;
    },
    error(message){$('gm-session-form-error').textContent=message;$('gm-session-form-error').hidden=false;},
    saved(id){
      dirty=false;selected=records.find(s=>s.session_id===id)||selected;editorState();
      if(selected?.competition_id)$('gm-competition-select').value=String(selected.competition_id);
      render();if(id)detail(id);
    },
    closed(id){
      setView('history');
      $('gm-competition-feedback').textContent='';
      this.saved(id);
    },
    offline(){ agendaReady=false;renderCompetition();$('gm-session-list-state').textContent='Sin conexión con el servidor. Se muestran copias de este navegador.';},
    active(session){
      activeId=session?.dbSessionId??null;$('gm-test-mode').hidden=session?.sessionType!=='test';
      document.body.classList.toggle('session-mode-test',session?.sessionType==='test');
      const row=records.find(s=>s.session_id===activeId);if(row&&session?.startedAt)row.started_at=session.startedAt;
      typeRange();actionLabels();render();
    },
    confirmDelete(name){
      const dialog=$('gm-session-delete-dialog');$('gm-session-delete-copy').textContent=`¿Quieres eliminar «${name||'esta sesión'}»?`;
      dialog.returnValue='cancel';return new Promise(resolve=>{dialog.addEventListener('close',()=>resolve(dialog.returnValue==='delete'),{once:true});dialog.showModal();});
    }
  };
})();
