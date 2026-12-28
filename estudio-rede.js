/* Falcon · Estúdio, a sala com convidados (fase 2), 04/12/2026.
   Adaptador fino do Cloudflare RealtimeKit (SDK Core 2.2.0, Apache-2.0, vendor/realtimekit-2.2.0.js, carregado só quando
   o estúdio vira sala). Entra na sala com o token que a função estudio-ingresso devolve e entrega ao estúdio, já
   traduzido: quem está na sala (pelo id da conta da Falcon), a câmera, o microfone e a tela de cada um, quem espera para
   entrar e as mensagens do estúdio (o quadro, a rolagem da unidade, os traços). O estúdio (estudio.js) só fala com este
   arquivo; nada dele conhece o RealtimeKit.
   Mensagens: o RealtimeKit aceita valores simples e umas 5 por segundo; aqui cada mensagem vira { j: JSON } e passa por
   uma fila de no máximo 4 por segundo, em que as do mesmo assunto (a rolagem, o apontador, o quadro) ficam só com a
   última.
   Quem entrou pelo link (SQL 214: o id dele na sala começa com "v-") não monta a unidade: vê o quadro como VÍDEO, que o
   computador de quem dirige manda por uma segunda entrada na sala, o "Quadro da sala" (id "q-...", estudio-quadro.html).
   Por isso o que é do quadro (a unidade, os slides, os traços, a rolagem) vai só para a equipe ({ so: 'equipe' }), o
   palco vai à parte para quem entrou pelo link ({ so: 'visitas' }) e o Quadro da sala não aparece como pessoa: sai de
   pessoas() e vem por quadro(). Quem recebe cada mensagem é decidido na hora de mandar, não na hora de entrar na fila.
   Legendas (08/12): a transcrição da sala (meeting.ai, evento "transcript") sai como o evento 'fala'.
   Saída de propósito (08/12): a entrada que o estúdio fechou (sair(), para entrar de novo quando as legendas ligam ou
   desligam) não avisa mais nada. Antes, o "áudio desligado" que a própria saída dispara virava 'calado' ("quem dirige
   desligou o seu microfone") e a pessoa voltava com o microfone desligado (teste real de 08/12).
   A PLATEIA DE UMA TRANSMISSÃO (28/12, SQL 269): quem só assiste (preset "...-plateia") entra na sala, mas não é
   "pessoa": sai de pessoas(), vem por plateia() e avisa pelo evento 'plateia' (juntando as chegadas de cada segundo), para
   uma sala com cem pessoas assistindo não redesenhar o estúdio cem vezes. Na transmissão, conectar recebe
   { escolher: 'todos' | 'plateia' }: o RealtimeKit, sozinho, só entrega os 9 primeiros que entraram (4 no celular), e
   quem dirige poderia ficar de fora; no modo MANUAL dele, cada tela diz o que quer: o estúdio e quem vai falar, todos
   os que têm câmera ou microfone; a plateia, o vídeo do quadro e, com o quadro no ar, o som de quem fala. */
(function(){
  'use strict';
  const SDK = 'vendor/realtimekit-2.2.0.js';
  const POR_SEGUNDO = 4;
  let _carga = null;
  function carregar(){
    if(window.RealtimeKitClient) return Promise.resolve();
    if(_carga) return _carga;
    _carga = new Promise(function(ok, falha){
      const s = document.createElement('script');
      s.src = SDK; s.async = true;
      s.onload = function(){ if(window.RealtimeKitClient) ok(); else { _carga = null; falha(new Error('O programa da sala não abriu.')); } };
      s.onerror = function(){ _carga = null; s.remove(); falha(new Error('O programa da sala não baixou. Confira a internet e tente de novo.')); };
      document.head.appendChild(s);
    });
    return _carga;
  }

  // quem entrou pelo link sem conta (o id na sala vem do servidor: "v-" e o número da entrada)
  const ehVisita = function(p){ return /^v-/.test(String(p.customParticipantId || '')); };
  // o Quadro da sala (o vídeo do quadro para quem entrou pelo link): não é pessoa
  const ehQuadro = function(p){ return /^q-/.test(String(p.customParticipantId || '')); };

  // a plateia de uma transmissão: só vê e ouve
  const ehPlateia = function(p){ return /-plateia$/.test(String(p.presetName || '')); };
  const MUITOS = 20;   // daqui para cima, a mensagem "para as visitas" vai para todos: quem não é visita não usa

  // uma pessoa da sala, como o estúdio enxerga
  function pessoaDe(p){
    const tela = p.screenShareTracks || {};
    return {
      peer: p.id, uid: p.customParticipantId || p.userId || p.id, nome: p.name || '', foto: p.picture || '', preset: p.presetName || '',
      video: p.videoEnabled && p.videoTrack ? p.videoTrack : null,
      audio: p.audioEnabled && p.audioTrack ? p.audioTrack : null,
      telaVideo: p.screenShareEnabled && tela.video ? tela.video : null,
      telaAudio: p.screenShareEnabled && tela.audio ? tela.audio : null,
    };
  }

  async function conectar(token, opcoes){
    const escolher = opcoes && (opcoes.escolher === 'todos' || opcoes.escolher === 'plateia') ? opcoes.escolher : '';
    await carregar();
    const ouvintes = {};
    // depois de sair() (saída de propósito), esta entrada fica calada: nada do que a saída dispara chega ao estúdio
    const emitir = function(ev){ if(saiu) return; const a = Array.prototype.slice.call(arguments, 1); (ouvintes[ev] || []).slice().forEach(function(f){ try{ f.apply(null, a); }catch(e){ console.error('[sala]', ev, e); } }); };
    const meeting = await window.RealtimeKitClient.init({
      authToken: token,
      defaults: { audio: false, video: false, viewMode: escolher ? 'MANUAL' : 'ACTIVE_GRID', mediaConfiguration: { screenshare: { frameRate: { ideal: 30, max: 30 }, selfBrowserSurface: 'exclude' } } },
    });
    const eu = meeting.self, P = meeting.participants;
    let saiu = false, enviados = [];   // a hora das últimas mensagens (o limite por segundo)
    let camAtual = null, micAtual = null, mexendoMic = false;   // o que eu mando agora (e se estou trocando o microfone)

    // ── quem está ──
    const avisarPessoas = function(){ emitir('pessoas'); };
    let platT = null;
    const avisarPlateia = function(){ if(!platT) platT = setTimeout(function(){ platT = null; emitir('plateia'); }, 1000); };
    // o que esta tela quer receber de cada um (só na transmissão; na aula, quem escolhe é o RealtimeKit, como sempre).
    // O que já foi pedido se lê nas listas dele (videoSubscribed, audioSubscribed), nunca em manualProducerConfig: essa
    // ficha já nasce toda marcada, mesmo sem pedido nenhum (teste real de 28/12: o quadro não chegava a ninguém)
    const quadroNoAr = function(){ return Array.from(P.joined.values()).some(function(p){ return ehQuadro(p) && p.videoEnabled; }); };
    function pedirFaixas(){
      if(!escolher || saiu) return;
      const ar = escolher === 'todos' || quadroNoAr(), grupos = {};
      P.joined.forEach(function(p){
        if(ehPlateia(p)) return;
        const quer = ehQuadro(p) ? ['video'] : escolher === 'todos' ? ['audio', 'video', 'screenshareAudio', 'screenshareVideo'] : ar ? ['audio', 'screenshareAudio'] : [];
        const temV = P.videoSubscribed.has(p.id), temA = P.audioSubscribed.has(p.id);
        const falta = quer.filter(function(k){ return /video/i.test(k) ? !temV : !temA; });
        if(falta.length) (grupos[falta.join()] = grupos[falta.join()] || []).push(p.id);
      });
      Object.keys(grupos).forEach(function(k){ P.subscribe(grupos[k], k.split(',')).catch(function(e){ console.warn('[sala] faixas', e && e.message); }); });
    }
    P.joined.on('participantJoined', function(p){ if(p && ehPlateia(p)){ avisarPlateia(); return; } pedirFaixas(); avisarPessoas(); });
    P.joined.on('participantLeft', function(p){ if(p && ehPlateia(p)) avisarPlateia(); else avisarPessoas(); });
    if(escolher === 'plateia') P.joined.on('videoUpdate', pedirFaixas);   // o quadro entrou no ar: agora, o som também
    P.joined.on('videoUpdate', avisarPessoas);
    P.joined.on('audioUpdate', avisarPessoas);
    P.joined.on('screenShareUpdate', avisarPessoas);
    const avisarEspera = function(){ emitir('espera'); };
    P.waitlisted.on('participantJoined', avisarEspera);
    P.waitlisted.on('participantLeft', avisarEspera);

    // ── o estado da minha entrada: esperando, dentro, fora ──
    eu.on('waitlisted', function(){ emitir('estado', 'esperando'); });
    eu.on('roomJoined', function(){ pedirFaixas(); emitir('estado', 'dentro'); emitir('pessoas'); emitir('espera'); emitir('plateia'); });
    eu.on('roomLeft', function(x){
      const st = (x && x.state) || 'left';
      if(saiu) return;
      emitir('estado', st === 'kicked' ? 'expulso' : st === 'rejected' ? 'recusado' : st === 'ended' ? 'encerrada' : st === 'disconnected' || st === 'failed' ? 'caiu' : 'fora');
    });
    eu.on('screenShareUpdate', function(x){ emitir('minhaTela', !!(x && x.screenShareEnabled)); });
    // o som desligado por quem dirige (eu não pedi: o microfone ainda estava indo)
    eu.on('audioUpdate', function(x){ if(x && !x.audioEnabled && micAtual && !mexendoMic){ micAtual = null; emitir('calado'); } });

    // ── a transcrição da sala (08/12, legendas ao vivo): só existe quando o evento liga as legendas (presets "v2l", com
    // transcription_enabled); cada fala chega primeiro em pedaços (parcial) e depois inteira. O SDK junta os pedaços da
    // mesma pessoa no mesmo objeto (mesmo id) até a fala terminar
    if(meeting.ai && typeof meeting.ai.on === 'function'){
      meeting.ai.on('transcript', function(t){
        if(!t || typeof t.transcript !== 'string') return;
        const d = t.date instanceof Date ? t.date.getTime() : Number(t.timestamp) || Date.now();
        emitir('fala', { id: String(t.id || ''), uid: t.customParticipantId || t.userId || t.peerId || '', nome: t.name || '', texto: t.transcript, parcial: !!t.isPartialTranscript, inicio: d, chegou: Date.now() });
      });
    }

    // ── mensagens ──
    P.on('broadcastedMessage', function(m){
      if(!m || m.peerId === eu.id) return;
      let obj = null;
      try{ obj = JSON.parse((m.payload && m.payload.j) || 'null'); }catch(_){ return; }
      const de = P.joined.get(m.peerId);
      emitir('mensagem', m.type, obj, de ? (de.customParticipantId || de.id) : null, m.peerId);
    });
    // a fila: uma vaga por assunto (a mais nova fica); 'tr' e afins (sem assunto) entram em ordem
    const fila = [];
    let tique = null;
    function bombear(){
      tique = null;
      if(saiu || !fila.length) return;
      const agora = Date.now();
      enviados = enviados.filter(function(t){ return agora - t < 1000; });
      if(enviados.length >= POR_SEGUNDO){ tique = setTimeout(bombear, 1000 - (agora - enviados[0]) + 10); return; }
      const m = fila.shift();
      let para = m.para;
      if(m.so){
        // decidido agora: quem está na sala neste momento
        const todos = Array.from(P.joined.values());
        const quer = todos.filter(m.so === 'visitas' ? ehVisita : function(p){ return !ehVisita(p) && !ehQuadro(p); });
        // para todos (sem lista) só quando a mensagem é da equipe e só há equipe na sala
        para = (m.so === 'equipe' && quer.length === todos.length) || (m.so === 'visitas' && quer.length > MUITOS) ? null : quer.map(function(p){ return p.id; });
        if(para && !para.length){ tique = setTimeout(bombear, 0); return; }   // ninguém para receber: não gasta a vez
      }
      enviados.push(agora);
      const alvo = para && para.length ? { participantIds: para } : undefined;
      P.broadcastMessage(m.tipo, { j: JSON.stringify(m.obj) }, alvo).catch(function(e){ console.warn('[sala] mensagem não saiu', m.tipo, e && e.message); });
      if(fila.length) tique = setTimeout(bombear, 1000 / POR_SEGUNDO);
    }
    function enviar(tipo, obj, opcoes){
      if(saiu) return;
      const o = opcoes || {};
      const assunto = o.assunto === undefined ? null : o.assunto;
      const para = o.para ? o.para.map(function(uid){ const p = Array.from(P.joined.values()).find(function(x){ return (x.customParticipantId || x.id) === uid; }); return p ? p.id : null; }).filter(Boolean) : null;
      if(o.para && !para.length) return;
      const so = !o.para && (o.so === 'equipe' || o.so === 'visitas') ? o.so : null;
      const item = { tipo: tipo, obj: obj, assunto: assunto, para: para, so: so };
      if(assunto !== null){
        const i = fila.findIndex(function(m){ return m.assunto === assunto; });
        if(i >= 0){ fila[i] = item; return; }
      }
      fila.push(item);
      if(!tique) tique = setTimeout(bombear, 0);
    }

    // ── a minha câmera, o meu microfone e a minha tela ──
    // vai sempre uma cópia da faixa: o RealtimeKit desliga a faixa que recebe quando a câmera sai, e a do estúdio continua
    async function camera(track){
      if(saiu) return;
      if(camAtual === track) return;
      camAtual = track;
      try{
        if(track) await eu.enableVideo(track.clone());
        else if(eu.videoEnabled) eu.disableVideo();
      }catch(e){ console.warn('[sala] câmera', e && e.message); }
    }
    async function microfone(track){
      if(saiu) return;
      if(micAtual === track) return;
      micAtual = track; mexendoMic = true;
      try{
        if(track) await eu.enableAudio(track.clone());
        else if(eu.audioEnabled) await eu.disableAudio();
      }catch(e){ console.warn('[sala] microfone', e && e.message); }
      finally{ mexendoMic = false; }
    }
    // a tela: o próprio RealtimeKit pergunta ao Chrome o que compartilhar (aba, janela ou tela inteira)
    async function tela(tipo){
      if(!tipo){ if(eu.screenShareEnabled) await eu.disableScreenShare(); return null; }
      try{ await eu.updateScreenshareConstraints({ displaySurface: tipo === 'aba' ? 'browser' : tipo === 'janela' ? 'window' : 'monitor', selfBrowserSurface: 'exclude', frameRate: { ideal: 30, max: 30 } }); }catch(_){}
      await eu.enableScreenShare();
      const t = eu.screenShareTracks || {};
      if(!eu.screenShareEnabled || !t.video) return null;
      return new MediaStream([t.video].concat(t.audio ? [t.audio] : []));
    }

    const conn = {
      eu: function(){ return { peer: eu.id, uid: eu.customParticipantId || eu.userId || eu.id, preset: eu.presetName || '' }; },
      estado: function(){ const st = eu.roomState; return st === 'joined' ? 'dentro' : st === 'waitlisted' ? 'esperando' : st === 'init' ? 'entrando' : 'fora'; },
      pessoas: function(){ return Array.from(P.joined.values()).filter(function(p){ return !ehQuadro(p) && !ehPlateia(p); }).map(pessoaDe); },
      // quem só assiste (transmissão)
      plateia: function(){ return Array.from(P.joined.values()).filter(ehPlateia).map(function(p){ return { peer: p.id, uid: p.customParticipantId || p.id, nome: p.name || '', foto: p.picture || '' }; }); },
      ehPlateia: function(uid){ return Array.from(P.joined.values()).some(function(p){ return ehPlateia(p) && (p.customParticipantId || p.id) === uid; }); },
      // o vídeo do quadro (para quem entrou pelo link): o do Quadro da sala que estiver mandando imagem
      quadro: function(){ const q = Array.from(P.joined.values()).find(function(p){ return ehQuadro(p) && p.videoEnabled && p.videoTrack; }); return q ? q.videoTrack : null; },
      espera: function(){ return Array.from(P.waitlisted.values()).map(function(p){ return { peer: p.id, uid: p.customParticipantId || p.id, nome: p.name || '', foto: p.picture || '' }; }); },
      aceitar: function(peer){ try{ P.acceptWaitingRoomRequest(peer); }catch(e){ console.warn('[sala] aceitar', e && e.message); } },
      recusar: function(peer){ return P.rejectWaitingRoomRequest(peer).catch(function(e){ console.warn('[sala] recusar', e && e.message); }); },
      silenciar: function(peer){ const p = P.joined.get(peer); if(p) return Promise.resolve(p.disableAudio()).catch(function(e){ console.warn('[sala] silenciar', e && e.message); }); },
      expulsar: function(peer){ const p = P.joined.get(peer); if(p) return Promise.resolve(p.kick()).catch(function(e){ console.warn('[sala] tirar', e && e.message); }); },
      enviar: enviar, camera: camera, microfone: microfone, tela: tela,
      on: function(ev, fn){ (ouvintes[ev] = ouvintes[ev] || []).push(fn); },
      sair: async function(){
        if(saiu) return;
        saiu = true; clearTimeout(tique); clearTimeout(platT);
        try{ await meeting.leave(); }catch(_){}
      },
    };
    await meeting.join();
    return conn;
  }

  window.EstudioRede = { conectar: conectar };
})();
