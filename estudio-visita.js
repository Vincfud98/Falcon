/* Falcon · Estúdio: quem entra pelo LINK DA SALA (04/12/2026; v2 06/12/2026; SQL 214 + função estudio-ingresso v1.2).
   Um link só, para todo mundo (estudio.html?e=<evento>&v=<código>), que o dono do evento cria na janela Convidar.
   Quem abre o link:
   - sem conta: digita o nome (obrigatório) e o cargo (pode ficar vazio). Não precisa criar conta para entrar;
   - com conta: clica em "Tenho conta" e entra ali mesmo (e-mail e senha, ou Google); a página recarrega. Se a conta é
     da equipe e tem papel no evento, abre o estúdio completo (estudio.js); se não (um aluno, por exemplo), volta aqui,
     com o nome e a foto da conta (quem decide é a função, no servidor).
   Vê como aparece na câmera e pede para entrar; fica na sala de espera até o dono (ou quem gerencia) deixar.
   Lá dentro vê o QUADRO (o que está no ar: a unidade, os slides, a tela) como vídeo, ao lado das pessoas da sala. Esse
   vídeo sai do computador de quem dirige, por uma segunda entrada na sala, o "Quadro da sala" (estudio-quadro.js).
   Liga e desliga a câmera e o microfone, pede para subir ao palco (no palco, aparece na gravação) e sai. Não grava,
   não dirige, não compartilha a tela, não convida.
   O estúdio (estudio.js) chama EstudioVisita.abrir quando o link tem v= e não há conta, ou a conta não tem papel no
   evento.
   08/12 (legendas ao vivo, SQL 219): com as legendas do evento ligadas, a legenda aparece sobre o quadro (botão Legenda,
   só para esta pessoa) e o caderno da aula numa gaveta (botão Transcrição). A vista é a mesma do estúdio
   (estudio-legendas.js). Quando quem dirige liga ou desliga as legendas, a pessoa troca de ingresso SEM sair da sala:
   a função estudio-ingresso renova a MESMA entrada com o "segredo" que entregou na chegada (não volta à sala de espera).
   09/12 (enquete e sinais, SQL 221 + função estudio-aovivo v1.1): quando quem dirige lança uma enquete ou uma nuvem de
   palavras, ela aparece no alto da coluna das pessoas e a pessoa responde ali, sem código; com a plateia aberta, os
   sinais (aplauso, entendi, dúvida, mais devagar, repete, não estou ouvindo) ficam embaixo da coluna. O resultado ela vê no vídeo do
   quadro, quando quem dirige põe no quadro. A peça que responde é a mesma do convidado no estúdio
   (window.EstudioEnquete.Respondente, em estudio-enquete.js); ela entra na plateia com o "segredo" desta entrada.
   28/12 (a forma do evento, SQL 269 + função v1.6): quem vem pela PÁGINA DO EVENTO chega com p=1 no endereço. Numa
   TRANSMISSÃO, essa pessoa só assiste, como numa live (X.plateia): com conta, entra direto com ela; sem conta, só o nome.
   Não liga câmera nem microfone, não aparece para ninguém além de quem dirige (que vê quantos assistem), vê o quadro
   grande e participa pelo chat, pela enquete e pelos sinais. Só ouve quem está no palco, e só com o quadro no ar: a
   conversa de quem dirige antes de "Pôr no ar" não chega aqui. Numa AULA, p=1 entra como sempre (sala de espera). */
(function(){
  'use strict';
  const LIVRE = 25000;                              // sem notícia de quem grava há 25 s: a gravação acabou
  const GUARDA = 'falcon-estudio-visita';           // o nome e o cargo digitados, para a próxima vez neste navegador
  const $ = function(s, r){ return (r || document).querySelector(s); };
  const $$ = function(s, r){ return Array.from((r || document).querySelectorAll(s)); };
  const esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  const iniciais = function(n){ return String(n || '').split(/\s+/).filter(Boolean).slice(0, 2).map(function(x){ return x[0]; }).join('').toUpperCase(); };
  const limpo = function(v, max){ return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max); };
  const IC = {
    mic: '<svg class="ic" viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4"/></svg>',
    micOff: '<svg class="ic" viewBox="0 0 24 24"><path d="M1 1l22 22M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V5a3 3 0 0 0-5.94-.6M17 16.95A7 7 0 0 1 5 12v-1m14 0v1a7 7 0 0 1-.11 1.23M12 19v3"/></svg>',
    cam: '<svg class="ic" viewBox="0 0 24 24"><rect x="2" y="6" width="14" height="12" rx="2"/><path d="M16 10l6-4v12l-6-4z"/></svg>',
    camOff: '<svg class="ic" viewBox="0 0 24 24"><path d="M1 1l22 22M16 16v1a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2m4 0h4a2 2 0 0 1 2 2v3l6-4v12"/></svg>',
    tela: '<svg class="ic" viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>',
    erguer: '<svg class="ic" viewBox="0 0 24 24"><path d="M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-6-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg>',
    ajustes: '<svg class="ic" viewBox="0 0 24 24"><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/></svg>',
    som: '<svg class="ic" viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/></svg>',
    semSom: '<svg class="ic" viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M23 9l-6 6M17 9l6 6"/></svg>',
    cheia: '<svg class="ic" viewBox="0 0 24 24"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>',
    fechar: '<svg class="ic" viewBox="0 0 24 24"><path d="M18 6L6 18M6 6l12 12"/></svg>',
    sairCheia: '<svg class="ic" viewBox="0 0 24 24"><path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7"/></svg>',
    google: '<svg class="ic-g" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>',
  };
  const ERROS = {
    link_invalido: ['Este link não vale mais', '<p>Quem organiza a gravação trocou ou desligou o link. Peça o link novo a essa pessoa.</p>'],
    nao_configurado: ['A sala ainda não está ligada', '<p>A sala de vídeo da Falcon ainda não foi ligada, então a gravação ainda não abre. Avise quem chamou você; quando a sala estiver ligada, este mesmo link funciona.</p>'],
    so_com_conta: ['Só para quem tem conta', '<p>Quem organiza deixou esta aula só para quem tem conta na Falcon. A conta é gratuita: crie a sua, ou entre com ela, e volte a este mesmo endereço.</p>'],
    muitas_entradas: ['Muitas entradas por este link', '<p>Este link foi usado muitas vezes em poucos minutos. Espere uns 10 minutos e tente de novo.</p>'],
    cloudflare: ['A sala não respondeu', '<p>A sala de vídeo não respondeu agora. Tente de novo em instantes.</p>'],
    falha: ['Não deu para entrar', '<p>Não consegui abrir a sala agora. Confira a internet e tente de novo.</p>'],
  };

  let sb = null, X = null;

  function toast(t, erro){
    const d = document.createElement('div'); d.className = 'toast' + (erro ? ' erro' : ''); d.setAttribute('role', 'status'); d.textContent = t;
    $$('.toast').forEach(function(x){ x.remove(); });
    document.body.appendChild(d); setTimeout(function(){ d.remove(); }, erro ? 7000 : 4200);
  }
  async function funcao(corpo){
    const r = await sb.functions.invoke('estudio-ingresso', { body: corpo });
    let d = r.data;
    if(r.error){ try{ d = await r.error.context.json(); }catch(_){ d = null; } }
    return d || { ok: false, erro: 'falha' };
  }

  // ── a página: o cabeçalho fica; o corpo e a barra de baixo mudam com a fase ──
  function montar(){
    document.body.classList.add('modo-visita');
    let v = $('#visita');
    if(!v){ v = document.createElement('div'); v.id = 'visita'; v.className = 'visita'; document.body.insertBefore(v, $('#janelas')); }
    v.innerHTML = '<header class="topo"><span class="marca">Falcon <em>Estúdio</em></span><div class="sala-nome"><b id="vsTitulo">Estúdio</b><span id="vsSub"></span></div><div class="esp"></div><span class="rec-st parado" id="vsRec" hidden><i></i><span id="vsRecTxt"></span></span><span class="chip" id="vsEu" hidden></span><button class="btn btn-sm" type="button" data-va="sair" id="vsSair" hidden>Sair</button></header>'
      + '<main class="vs-corpo" id="vsCorpo"></main><footer class="ctrl vs-ctrl" id="vsCtrl" hidden></footer><div id="vsSom" hidden></div>';
    v.addEventListener('click', clique);
    $('#janelas').addEventListener('click', clique);
    document.addEventListener('change', mudou);
    document.addEventListener('focusout', saiuDoCampo);
    window.addEventListener('resize', function(){ medirGrade(); lugarDaLegenda(); });
    document.addEventListener('fullscreenchange', mudouTelaCheia);
    document.addEventListener('visibilitychange', chatVoltou);
    window.addEventListener('pagehide', function(){ if(X && X.conn){ const c = X.conn; X.conn = null; c.sair(); } });
    $('#carregando').hidden = true;
  }
  function cabecalho(){
    const i = X.info || {};
    document.title = (i.titulo || (X.plateia ? 'Transmissão' : 'Gravação')) + ' · Estúdio · Falcon';
    $('#vsTitulo').textContent = i.titulo || (X.plateia ? 'Transmissão' : 'Gravação');
    $('#vsSub').textContent = [(X.plateia ? 'Transmissão de ' : 'Gravação de ') + (i.dono_nome || 'um professor da Falcon'), i.materia || ''].filter(Boolean).join(' · ');
    const dentro = X.fase === 'dentro';
    const eu = $('#vsEu'); eu.hidden = !dentro;
    if(dentro) eu.textContent = 'Você: ' + X.nome + (X.cargo ? ' · ' + X.cargo : '') + (X.comConta ? '' : X.plateia ? ' · convidado' : ' · sem conta');
    $('#vsSair').hidden = !(dentro || X.fase === 'esperando');
    pintarGrava();
  }
  // um aviso no lugar do corpo (link vencido, saiu, recusado...)
  function aviso(titulo, texto, botoes){
    pararSala();
    X.fase = 'fim';
    $('#vsCtrl').hidden = true;
    $('#vsCorpo').innerHTML = '<div class="vs-aviso"><span class="lab">Estúdio · Falcon</span><h1>' + esc(titulo) + '</h1>' + texto + '<div class="vs-bts">' + (botoes || '') + '</div></div>';
    cabecalho();
  }
  const btNovo = '<button class="btn" type="button" data-va="recarregar">Entrar de novo</button>';

  // ── a câmera e o microfone deste computador ──
  async function ligarAparelhos(){
    pararAparelhos();
    if(!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)){ X.semAparelho = 'Este navegador não liga a câmera.'; pintarPrevia(); return; }
    const pedir = function(video, audio){ return navigator.mediaDevices.getUserMedia({
      video: video ? (X.camId ? { deviceId: { exact: X.camId }, width: { ideal: 1280 }, height: { ideal: 720 } } : { width: { ideal: 1280 }, height: { ideal: 720 } }) : false,
      audio: audio ? (X.micId ? { deviceId: { exact: X.micId }, echoCancellation: true, noiseSuppression: true, autoGainControl: true } : { echoCancellation: true, noiseSuppression: true, autoGainControl: true }) : false,
    }); };
    X.ligando = true; pintarPrevia();
    try{ X.cam = await pedir(true, true); X.semAparelho = ''; }
    catch(e){
      // sem câmera (ou sem microfone): tenta só um dos dois
      try{ X.cam = await pedir(false, true); X.semAparelho = 'A câmera não ligou: você entra só com o microfone.'; }
      catch(_){
        try{ X.cam = await pedir(true, false); X.semAparelho = 'O microfone não ligou: você entra só com a câmera.'; }
        catch(_x){ X.cam = null; X.semAparelho = e && e.name === 'NotAllowedError' ? 'O navegador não deixou usar a câmera e o microfone. Para liberar, clique no cadeado ao lado do endereço da página e permita.' : 'A câmera e o microfone não ligaram.'; }
      }
    }
    X.ligando = false;
    aplicarLigados();
    await listarAparelhos();
    pintarPrevia();
    if(X.fase === 'dentro') mandarMidia();
  }
  function pararAparelhos(){ if(X.cam){ X.cam.getTracks().forEach(function(t){ t.stop(); }); X.cam = null; } }
  // ligado ou desligado: a faixa continua (trocar de novo é instantâneo); só para de mandar
  function aplicarLigados(){
    if(!X.cam) return;
    X.cam.getVideoTracks().forEach(function(t){ t.enabled = X.camOn; });
    X.cam.getAudioTracks().forEach(function(t){ t.enabled = X.micOn; });
  }
  const temVideo = function(){ return !!(X.cam && X.cam.getVideoTracks().some(function(t){ return t.readyState === 'live'; })); };
  const temAudio = function(){ return !!(X.cam && X.cam.getAudioTracks().some(function(t){ return t.readyState === 'live'; })); };
  async function listarAparelhos(){
    try{
      const L = await navigator.mediaDevices.enumerateDevices();
      X.cams = L.filter(function(d){ return d.kind === 'videoinput'; });
      X.mics = L.filter(function(d){ return d.kind === 'audioinput'; });
      const v = X.cam && X.cam.getVideoTracks()[0], a = X.cam && X.cam.getAudioTracks()[0];
      if(v && v.getSettings) X.camId = v.getSettings().deviceId || X.camId;
      if(a && a.getSettings) X.micId = a.getSettings().deviceId || X.micId;
    }catch(_){ X.cams = []; X.mics = []; }
  }
  function opcoesAparelhos(){
    const sel = function(id, L, atual, rot){ return L.length > 1 ? '<div class="field"><label for="' + id + '">' + rot + '</label><select class="inp" id="' + id + '">' + L.map(function(d, i){ return '<option value="' + esc(d.deviceId) + '"' + (d.deviceId === atual ? ' selected' : '') + '>' + esc(d.label || (rot + ' ' + (i + 1))) + '</option>'; }).join('') + '</select></div>' : ''; };
    return sel('vsCamSel', X.cams || [], X.camId, 'Câmera') + sel('vsMicSel', X.mics || [], X.micId, 'Microfone');
  }
  // a prévia (no formulário e na sala de espera)
  function pintarPrevia(){
    const v = $('#vsPrevia'); if(!v) return;
    const tem = X.camOn && temVideo();
    if(tem && v.srcObject !== X.cam){ v.srcObject = X.cam; v.play().catch(function(){}); }
    v.hidden = !tem;
    v.classList.toggle('espelho', !!X.espelho);
    const ini = $('#vsPreviaIni'); if(ini) ini.textContent = iniciais(X.nome || ($('#vsNome') && $('#vsNome').value) || '') || '·';
    const d = $('#vsPreviaDica');
    if(d) d.textContent = X.ligando ? 'Ligando a câmera e o microfone… Se o navegador perguntar, clique em Permitir.' : X.semAparelho ? X.semAparelho : !X.camOn ? 'A câmera está desligada: ninguém vê você.' : 'É assim que você aparece.';
    const bts = $('#vsPreviaBts');
    if(bts) bts.innerHTML = botoesMidia();
    const ap = $('#vsAparelhos'); if(ap) ap.innerHTML = opcoesAparelhos();
  }
  function botoesMidia(){
    const micOk = temAudio(), camOk = temVideo();
    return '<button class="rbtn ' + (X.micOn && micOk ? '' : 'off') + '" type="button" data-va="mic" title="' + (X.micOn ? 'Desligar o microfone' : 'Ligar o microfone') + '" aria-label="' + (X.micOn ? 'Desligar o microfone' : 'Ligar o microfone') + '"' + (micOk ? '' : ' disabled') + '>' + (X.micOn && micOk ? IC.mic : IC.micOff) + '</button>'
      + '<button class="rbtn ' + (X.camOn && camOk ? '' : 'off') + '" type="button" data-va="cam" title="' + (X.camOn ? 'Desligar a câmera' : 'Ligar a câmera') + '" aria-label="' + (X.camOn ? 'Desligar a câmera' : 'Ligar a câmera') + '"' + (camOk ? '' : ' disabled') + '>' + (X.camOn && camOk ? IC.cam : IC.camOff) + '</button>';
  }

  // ── 1. o formulário: a câmera à esquerda; à direita, "Entrar sem conta" (nome e cargo) ou "Tenho conta" ──
  function formulario(){
    X.fase = 'form';
    $('#vsCtrl').hidden = true;
    if(X.plateia){ formularioPlateia(); return; }
    const i = X.info, conta = X.contaNome;
    $('#vsCorpo').innerHTML = '<div class="vs-entrada">'
      + '<div class="vs-col-cam"><div class="espera-cam vs-previa"><span class="cam-ini" id="vsPreviaIni"></span><video autoplay muted playsinline id="vsPrevia" hidden></video></div>'
      + '<div class="vs-previa-bts" id="vsPreviaBts"></div><p class="dica" id="vsPreviaDica"></p><div id="vsAparelhos"></div></div>'
      + '<form class="vs-col-form" id="vsForm" novalidate><span class="lab">' + (X.publico ? 'Aula ao vivo' : 'Convite para uma gravação') + '</span><h1>Entrar na sala</h1>'
      + '<p class="sub"><b>' + esc(i.dono_nome || 'Um professor da Falcon') + '</b> chamou você para <b>' + esc(i.titulo || (X.publico ? 'uma aula' : 'uma gravação')) + '</b>' + (i.quando ? ', ' + esc(quando(i.quando)) : '') + '. Lá dentro você vê o quadro (a aula, os slides, a tela) e as pessoas da sala; quem dirige decide quando você entra e quando aparece na gravação.</p>'
      + (X.sessao ? '' : '<div class="seg vs-modo" role="tablist" aria-label="Como entrar">'
        + '<button type="button" role="tab" data-va="modo" data-m="sem" aria-selected="' + (X.modo === 'sem') + '"' + (X.modo === 'sem' ? ' class="on"' : '') + '>Entrar sem conta</button>'
        + '<button type="button" role="tab" data-va="modo" data-m="conta" aria-selected="' + (X.modo === 'conta') + '"' + (X.modo === 'conta' ? ' class="on"' : '') + '>Tenho conta</button></div>')
      + '<div id="vsModo">' + (X.modo === 'conta' && !X.sessao ? camposConta() : camposSemConta(conta)) + '</div>'
      + '</form></div>';
    $('#vsForm').addEventListener('submit', function(e){ e.preventDefault(); if(X.modo === 'conta' && !X.sessao) entrarComConta(); else pedirParaEntrar(); });
    ligarCampos();
    cabecalho();
    pintarPrevia();
    if(!X.cam && !X.ligando) ligarAparelhos();
  }
  // a transmissão: sem câmera nem microfone. Quem está com a conta aberta entra direto; senão, a conta vem primeiro e o
  // convidado depois (pedido do dono, 28/12: quem tem conta usa a conta)
  function formularioPlateia(){
    const i = X.info;
    if(X.sessao && X.contaNome){
      $('#vsCorpo').innerHTML = '<div class="vs-aviso"><span class="lab">Transmissão ao vivo</span><p>Entrando como <b>' + esc(X.contaNome) + '</b>…</p></div>';
      cabecalho(); pedirParaEntrar(); return;
    }
    const soConta = i.quem_entra === 'contas';
    if(soConta) X.modo = 'conta';
    $('#vsCorpo').innerHTML = '<div class="vs-entrada vs-so"><form class="vs-col-form" id="vsForm" novalidate><span class="lab">Transmissão ao vivo</span><h1>' + esc(i.titulo || 'Transmissão') + '</h1>'
      + '<p class="sub">' + (i.dono_nome ? 'Com <b>' + esc(i.dono_nome) + '</b>' + (i.quando ? ', ' + esc(quandoBr(i.quando)) + ' (horário de Brasília)' : '') + '. ' : '') + 'Você assiste e participa pelo chat: ninguém vê nem ouve você.' + (soConta ? ' Esta transmissão é só para quem tem conta na Falcon.' : '') + '</p>'
      + (X.sessao || soConta ? '' : '<div class="seg vs-modo" role="tablist" aria-label="Como entrar">'
        + '<button type="button" role="tab" data-va="modo" data-m="conta" aria-selected="' + (X.modo === 'conta') + '"' + (X.modo === 'conta' ? ' class="on"' : '') + '>Tenho conta</button>'
        + '<button type="button" role="tab" data-va="modo" data-m="sem" aria-selected="' + (X.modo === 'sem') + '"' + (X.modo === 'sem' ? ' class="on"' : '') + '>Sou convidado</button></div>')
      + '<div id="vsModo">' + (X.modo === 'conta' && !X.sessao ? camposConta() : camposPlateia()) + '</div></form></div>';
    $('#vsForm').addEventListener('submit', function(e){ e.preventDefault(); if(X.modo === 'conta' && !X.sessao) entrarComConta(); else pedirParaEntrar(); });
    ligarCampos();
    cabecalho();
  }
  function camposPlateia(){
    return '<div class="field"><label for="vsNome">Seu nome</label><input class="inp" id="vsNome" maxlength="60" autocomplete="name" required value="' + esc(X.nome) + '" placeholder="Como aparece no chat"></div>'
      + '<p class="dica">O nome aparece no chat, para todos. O que você escrever fica guardado com a aula.</p>'
      + '<p class="vs-erro" id="vsErro" role="alert" hidden></p>'
      + '<div class="vs-bts"><button class="btn btn-primary" type="submit" id="vsEntrar">Assistir</button></div>';
  }
  // sem conta (ou já logado numa conta que não é da equipe): o nome e o cargo
  function camposSemConta(conta){
    return (conta
        ? '<div class="caixa"><p>Você entra com a sua conta da Falcon, como <b>' + esc(conta) + '</b>.</p></div>'
        : '<div class="field"><label for="vsNome">Seu nome</label><input class="inp" id="vsNome" maxlength="60" autocomplete="name" required value="' + esc(X.nome) + '" placeholder="Como deve aparecer na gravação"></div>')
      + '<div class="field"><label for="vsCargo">Cargo <span class="opc">pode ficar em branco</span></label><input class="inp" id="vsCargo" maxlength="80" autocomplete="organization-title" value="' + esc(X.cargo) + '" placeholder="Ex.: Diplomata, professora de Direito"></div>'
      + '<p class="dica">O nome e o cargo aparecem para quem está na sala e embaixo da sua câmera, na gravação.</p>'
      + '<p class="vs-erro" id="vsErro" role="alert" hidden></p>'
      + '<div class="vs-bts"><button class="btn btn-primary" type="submit" id="vsEntrar">Pedir para entrar</button></div>';
  }
  // tenho conta: entra na conta aqui mesmo e a página recarrega, no mesmo link
  function camposConta(){
    return '<div class="field"><label for="vsEmail">E-mail da conta</label><input class="inp" id="vsEmail" type="email" maxlength="120" autocomplete="username" inputmode="email"></div>'
      + '<div class="field"><label for="vsSenha">Senha</label><input class="inp" id="vsSenha" type="password" maxlength="200" autocomplete="current-password"></div>'
      + '<p class="vs-erro" id="vsErro" role="alert" hidden></p>'
      + '<div class="vs-bts"><button class="btn btn-primary" type="submit" id="vsEntrar">Entrar e continuar</button>'
      + '<button class="btn vs-google" type="button" data-va="google" id="vsGoogle">' + IC.google + 'Entrar com o Google</button></div>'
      + '<p class="dica vs-conta-dica">Depois de entrar, você volta para esta mesma sala. Esqueceu a senha? <a href="index.html" target="_blank" rel="noopener">Abra a Falcon em outra aba</a> e use "Esqueci minha senha".</p>';
  }
  function ligarCampos(){
    const n = $('#vsNome');
    if(n){
      n.addEventListener('input', function(){ $('#vsErro').hidden = true; const ini = $('#vsPreviaIni'); if(ini) ini.textContent = iniciais(n.value) || '·'; });
      if(!n.value) n.focus();
    }
    $$('#vsEmail, #vsSenha').forEach(function(c){ c.addEventListener('input', function(){ $('#vsErro').hidden = true; }); });
    const em = $('#vsEmail'); if(em) em.focus();
  }
  function trocarModo(m){
    if(X.entrando || X.modo === m) return;
    const n = $('#vsNome'), c = $('#vsCargo');
    if(n) X.nome = limpo(n.value, 60);
    if(c) X.cargo = limpo(c.value, 80);
    X.modo = m;
    $$('.vs-modo button').forEach(function(b){ const on = b.dataset.m === m; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    $('#vsModo').innerHTML = m === 'conta' ? camposConta() : X.plateia ? camposPlateia() : camposSemConta('');
    ligarCampos();
  }
  async function entrarComConta(){
    if(X.entrando) return;
    const email = String(($('#vsEmail') || {}).value || '').trim().toLowerCase(), senha = String(($('#vsSenha') || {}).value || '');
    if(!email || !senha){ erroForm('Escreva o e-mail e a senha da sua conta da Falcon.'); return; }
    X.entrando = true;
    const b = $('#vsEntrar'); if(b){ b.disabled = true; b.textContent = 'Entrando…'; }
    let r = null;
    try{ r = await sb.auth.signInWithPassword({ email: email, password: senha }); }catch(e){ r = { error: e }; }
    if(r && !r.error && r.data && r.data.session){ location.reload(); return; }
    X.entrando = false;
    if(b){ b.disabled = false; b.textContent = 'Entrar e continuar'; }
    const msg = String((r && r.error && r.error.message) || '');
    erroForm(/invalid login|credentials/i.test(msg) ? 'E-mail ou senha incorretos.'
      : /confirm/i.test(msg) ? 'Este e-mail ainda não foi confirmado. Abra o e-mail da Falcon, confirme e tente de novo.'
      : 'Não consegui entrar agora. Confira a internet e tente de novo.');
  }
  // o Google volta para este mesmo endereço (com o evento e o código), já com a conta
  async function entrarGoogle(b){
    if(X.entrando) return;
    X.entrando = true; b.disabled = true;
    let r = null;
    try{ r = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname + location.search } }); }catch(e){ r = { error: e }; }
    if(r && r.error){ X.entrando = false; b.disabled = false; erroForm('Não consegui abrir o login do Google. Tente de novo, ou entre com o e-mail e a senha.'); }
  }
  function quando(iso){
    const d = new Date(iso); if(isNaN(d)) return '';
    return 'em ' + d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' }) + ', às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }
  function erroForm(t){ const e = $('#vsErro'); if(e){ e.textContent = t; e.hidden = false; } }

  // ── 2. pedir para entrar: a função valida o link e o nome e devolve o ingresso; a sala de espera vem em seguida ──
  async function pedirParaEntrar(){
    if(X.entrando) return;
    const nome = X.contaNome ? X.contaNome : limpo($('#vsNome') && $('#vsNome').value, 60);
    const cargo = limpo($('#vsCargo') && $('#vsCargo').value, 80);
    if(!nome){ erroForm(X.plateia ? 'Escreva o seu nome: é como você aparece no chat.' : 'Escreva o seu nome: é como você aparece para a sala e na gravação.'); const n = $('#vsNome'); if(n) n.focus(); return; }
    X.entrando = true;
    const b = $('#vsEntrar'); if(b){ b.disabled = true; b.textContent = 'Entrando…'; }
    try{ localStorage.setItem(GUARDA, JSON.stringify({ nome: X.contaNome ? '' : nome, cargo: cargo })); }catch(_){}
    const d = await funcao({ acao: 'visitante', evento: X.evento, codigo: X.codigo, nome: nome, cargo: cargo, publico: X.publico });
    X.entrando = false;
    if(!d.ok){
      if(d.erro === 'sem_nome'){ if(b){ b.disabled = false; b.textContent = X.plateia ? 'Assistir' : 'Pedir para entrar'; } erroForm('Escreva o seu nome: é como você aparece para a sala e na gravação.'); return; }
      const e = ERROS[d.erro] || ERROS.falha;
      aviso(e[0], e[1], d.erro === 'link_invalido' ? '' : '<button class="btn" type="button" data-va="recarregar">Tentar de novo</button>');
      return;
    }
    X.uid = d.uid; X.nome = d.nome || nome; X.cargo = d.cargo != null ? d.cargo : cargo; X.foto = d.foto || ''; X.comConta = !!d.com_conta;
    X.dono = d.dono || ''; X.token = d.token;
    X.segredo = d.segredo || ''; X.legendas = !!d.legendas;
    if(d.dono_nome) X.info.dono_nome = d.dono_nome;
    await conectar();
  }
  async function conectar(){
    try{
      const c = await window.EstudioRede.conectar(X.token, { escolher: X.info.forma !== 'transmissao' ? '' : X.plateia ? 'plateia' : 'todos' });
      X.conn = c;
      c.on('estado', mudouEstado);
      c.on('pessoas', atualizarPessoas);
      c.on('mensagem', receber);
      c.on('fala', function(f){ if(X.legendas && X.vista) X.vista.fala(f); });
      c.on('minhaTela', function(on){ if(!on && X.minha) soltouTela('Você parou de apresentar a tela.'); });
      c.on('calado', function(){ X.micOn = false; aplicarLigados(); mandarMidia(); pintarBarra(); pintarGrade(); toast('Quem dirige a gravação desligou o seu microfone. Para falar de novo, ligue no botão do microfone, embaixo.'); });
      mudouEstado(c.estado());
    }catch(e){
      console.error('[visita]', e);
      aviso('Não deu para entrar', '<p>' + esc((e && e.message) || e) + '</p>', '<button class="btn" type="button" data-va="recarregar">Tentar de novo</button>');
    }
  }
  function mudouEstado(st){
    const antes = X.fase;
    if(st === 'esperando'){ esperando(); return; }
    if(st === 'dentro'){ dentro(antes); return; }
    if(st === 'entrando') return;
    if(st === 'expulso') aviso('Você saiu da sala', '<p>Quem dirige a ' + (X.plateia ? 'transmissão' : 'gravação') + ' tirou você da sala.</p>');
    else if(st === 'recusado') aviso('Não foi desta vez', '<p>Quem dirige a gravação não deixou entrar agora. Se foi engano, peça para abrirem a sala e entre de novo.</p>', btNovo);
    else if(st === 'encerrada' && X.plateia) fimDaTransmissao();
    else if(st === 'encerrada') aviso('A sala foi encerrada', '<p>Quem dirige a gravação encerrou a sala. Obrigado por participar.</p>');
    else if(X.fase === 'dentro' || X.fase === 'esperando'){
      // caiu: tenta de novo sozinho, com o mesmo ingresso (quem já entrou não volta para a sala de espera)
      const c = X.conn; X.conn = null; if(c) c.sair();
      if(X.minha){ X.minha = null; toast('A sua tela parou de ir para a sala. Quando a sala voltar, peça de novo.', true); }
      X.quedas = (X.quedas || 0) + 1;
      if(X.quedas > 5){ aviso('A conexão caiu', '<p>A conexão com a sala caiu várias vezes. Confira a internet e entre de novo.</p>', btNovo); return; }
      toast('A conexão com a sala caiu. Entrando de novo…', true);
      setTimeout(conectar, 2500);
    }
  }

  // ── 3. a sala de espera ──
  function esperando(){
    X.fase = 'esperando';
    $('#vsCtrl').hidden = true;
    $('#vsCorpo').innerHTML = '<div class="vs-espera"><span class="lab">Sala de espera</span><h1>Esperando para entrar</h1>'
      + '<p>Você está na sala de espera da gravação de <b>' + esc(X.info.dono_nome || 'um professor da Falcon') + '</b>. Assim que quem dirige deixar, você entra.</p>'
      + '<div class="espera-cam vs-previa"><span class="cam-ini" id="vsPreviaIni"></span><video autoplay muted playsinline id="vsPrevia" hidden></video></div>'
      + '<div class="vs-previa-bts" id="vsPreviaBts"></div><p class="dica" id="vsPreviaDica"></p>'
      + '<p class="dica">Se ninguém responder, quem dirige ainda não abriu o estúdio. Pode esperar com esta página aberta.</p></div>';
    cabecalho();
    pintarPrevia();
  }

  // ── 4. dentro: o quadro (em vídeo) e as pessoas ao lado ──
  function dentro(antes){
    X.fase = 'dentro';
    X.chegada = performance.now();
    if(X.plateia){ dentroPlateia(); return; }
    if(antes === 'esperando') toast('Você entrou na sala. Você começa fora do palco: a sala vê e ouve você; a gravação, não.');
    // sem o quadro no ar, as pessoas ocupam tudo; quando o quadro chega, ele fica grande e as pessoas vão para o lado
    $('#vsCorpo').innerHTML = '<div class="vs-sala" id="vsSala">'
      + '<div class="vs-quadro" id="vsQuadro"><video autoplay muted playsinline id="vsQuadroV"></video>'
      + '<button class="rbtn vs-cheia" type="button" data-va="cheia" id="vsCheia" title="Tela cheia" aria-label="Ver o quadro em tela cheia">' + IC.cheia + '</button></div>'
      + '<div class="vs-gente"><div class="vs-enq" id="vsEnq" hidden></div><p class="vs-sem-quadro">O quadro (a aula, os slides, a tela) aparece aqui quando quem dirige começar a mostrar.</p><div class="vs-grade" id="vsGrade"></div>'
      + '<div class="vs-sin" id="vsSin" hidden></div></div>'
      + '</div>';
    $('#vsCtrl').hidden = false;
    cabecalho();
    atualizarPessoas();
    mandarMidia();
    X.conn.enviar('oi', { v: 1 });
    ligarPecas();
    clearInterval(X.vigiaT); X.vigiaT = setInterval(vigiar, 2000);
    clearInterval(X.falaT); X.falaT = setInterval(medirFala, 250);
  }
  // a transmissão: o quadro grande (ou o cartão de espera, no lugar dele) e, ao lado, a enquete, o chat e os sinais
  function dentroPlateia(){
    $('#vsCorpo').innerHTML = '<div class="vs-sala vs-live com-quadro" id="vsSala">'
      + '<div class="vs-quadro" id="vsQuadro"><video autoplay muted playsinline id="vsQuadroV"></video><div class="vs-fora" id="vsFora" role="status"></div>'
      + '<button class="btn btn-primary vs-ligar-som" type="button" data-va="ouvir" id="vsLigarSom" hidden>' + IC.som + 'Ligar o som</button>'
      + '<button class="rbtn vs-cheia" type="button" data-va="cheia" id="vsCheia" title="Tela cheia" aria-label="Ver em tela cheia">' + IC.cheia + '</button></div>'
      + '<div class="vs-lado" id="vsLado"><div class="vs-enq" id="vsEnq" hidden></div><div class="vs-lado-chat" id="vsLadoChat"></div><div class="vs-sin" id="vsSin" hidden></div></div>'
      + '</div>';
    $('#vsCtrl').hidden = false;
    cabecalho();
    ligarPecas();
    atualizarPessoas();
    pintarFora();
    // muita gente entra ao mesmo tempo: cada um pede o estado num instante diferente, e só para quem é da equipe
    pedirEstado(Math.random() * 3000);
    clearInterval(X.vigiaT); X.vigiaT = setInterval(vigiar, 2000);
  }
  function pedirEstado(ms){
    clearTimeout(X.oiT);
    X.oiT = setTimeout(function(){ if(X.conn && X.fase === 'dentro'){ X.oiEm = Date.now(); X.conn.enviar('oi', { v: 1 }, { so: 'equipe', assunto: 'oi' }); } }, ms);
  }
  // o que aparece no lugar do quadro enquanto a transmissão não está no ar
  function pintarFora(){
    const f = $('#vsFora'); if(!f) return;
    const no = X.noAr, t = X.info && X.info.quando ? new Date(X.info.quando) : null, falta = t ? t - Date.now() : 0;
    f.hidden = no;
    if(no) return;
    const h = X.jaNoAr ? '<h2>A transmissão parou por um instante</h2><p>Quando ela voltar, a imagem volta sozinha.</p>'
      : falta > 0 ? '<span class="lab">Ainda não começou</span><h2>Começa ' + esc(quandoBr(X.info.quando)) + '</h2><p>Horário de Brasília. Pode deixar esta página aberta: a imagem entra sozinha.</p>'
      : '<span class="lab">Ainda não começou</span><h2>Já vai começar</h2><p>Pode deixar esta página aberta: a imagem entra sozinha.</p>';
    if(f._h !== h){ f._h = h; f.innerHTML = '<div>' + h + '</div>'; }
  }
  // a hora de Brasília, esteja a pessoa onde estiver: "hoje, às 19h" ou "em 17 de dezembro, às 19h30"
  function quandoBr(iso){
    const d = new Date(iso), tz = { timeZone: 'America/Sao_Paulo' };
    const dia = function(x){ return x.toLocaleDateString('pt-BR', Object.assign({ day: 'numeric', month: 'long' }, tz)); };
    const h = d.toLocaleTimeString('pt-BR', Object.assign({ hour: '2-digit', minute: '2-digit' }, tz)).split(':');
    return (dia(d) === dia(new Date()) ? 'hoje' : 'em ' + dia(d)) + ', às ' + Number(h[0]) + 'h' + (h[1] === '00' ? '' : h[1]);
  }
  function fimDaTransmissao(){ fimPara({ ab: true }); }
  // o fim para quem veio de fora. o: { ab: é uma aula aberta (Aula ao vivo ou Transmissão), e não uma gravação }.
  // Quem assistia SEM conta a uma aula aberta vê o convite da porta de entrada (SQL 270), e só aqui, no fim
  function fimPara(o){
    const live = X.info.forma === 'transmissao', aberta = X.plateia || (!live && !!o.ab);
    const convite = aberta && !X.sessao && window.ConviteFalcon && window.ConviteFalcon.cabe();
    aviso('A ' + (live ? 'transmissão' : o.ab ? 'aula' : 'gravação') + ' terminou', '<p>Obrigado por ' + (X.plateia ? 'assistir' : 'participar') + (convite && X.nome ? ', ' + esc(X.nome) : '') + '.</p>' + (convite ? '<div id="vsConvite"></div>' : ''),
      convite || !aberta ? '' : '<a class="btn btn-primary" href="/">' + (X.sessao ? 'Ir para a Falcon' : 'Conhecer a Falcon') + '</a>');
    if(convite) window.ConviteFalcon.montar($('#vsConvite'), { sb: sb, via: X.publico ? 'pagina' : 'link', evento: X.evento, codigo: X.codigo, apelido: X.nome });
  }
  // a enquete, os sinais e o chat (as mesmas peças do convidado no estúdio); ficam as mesmas ao trocar de ingresso
  function ligarPecas(){
    if(!X.enq && window.EstudioEnquete){
      X.enq = window.EstudioEnquete.Respondente({
        sb: sb, evento: X.evento, toast: toast, onde: 'nesta tela',
        entrada: function(){ return X.uid && X.segredo ? { visita: { uid: X.uid, segredo: X.segredo } } : null; },
        mudou: pintarEnq,
        entrou: function(d){ if(X && X.chat) X.chat.entrou(X.enq, d); },
        fechou: function(){ if(X && X.chat) X.chat.fechou(); },
      });
    }
    // o chat e as perguntas (estudio-chat.js): usam a mesma entrada na plateia; ficam os mesmos ao trocar de ingresso
    if(!X.chat && X.enq && window.EstudioChat){
      X.chat = window.EstudioChat.Sala({ sb: sb, via: 'link', celular: window.matchMedia('(pointer:coarse)').matches, nome: function(){ return X.nome; }, mudou: chatMudou });
    }
    pintarEnq(true);
    legendasNaSala();
    chatNaSala();
  }
  // as pessoas da sala (a pessoa guarda o que mandou em "eu": o nome, o cargo, se pediu para subir)
  function atualizarPessoas(){
    if(!X.conn || X.fase !== 'dentro') return;
    const novo = new Map(), antes = X.pessoas;
    X.conn.pessoas().forEach(function(p){
      if(p.uid === X.uid) return;
      const v = antes.get(p.uid);
      p.eu = v ? v.eu : null;
      novo.set(p.uid, p);
    });
    if(!X.plateia && performance.now() - X.chegada > 4000){
      // quem sai e volta de propósito (a troca das legendas) não vira aviso
      const volta = function(uid){ const t = X.voltam && X.voltam[uid]; return !!t && t > performance.now(); };
      novo.forEach(function(p, uid){ if(!antes.has(uid) && !volta(uid)) toast(nomeDe(uid) + ' entrou na sala.'); });
      antes.forEach(function(p, uid){ if(!novo.has(uid) && !volta(uid)) toast(nomeDe(uid, p) + ' saiu da sala.'); });
    }
    antes.forEach(function(p, uid){ if(!novo.has(uid) && X.grava && X.grava.por === uid) X.grava = null; });
    X.pessoas = novo;
    // quem dirige chegou depois de mim (ou voltou): peço o palco de novo
    if(X.plateia && X.v < 0 && Date.now() - (X.oiEm || 0) > 6000 && Array.from(novo.keys()).some(dirigeUid)) pedirEstado(Math.random() * 3000);
    pintarQuadro(); somDaSala(); pintarGrade(); pintarBarra(); pintarGrava();
  }
  // o quadro: o vídeo que o "Quadro da sala" (o computador de quem dirige) manda; o vídeo nasce uma vez e só troca a faixa
  function pintarQuadro(){
    const sala = $('#vsSala'); if(!sala) return;
    const tr = X.conn ? X.conn.quadro() : null;
    const v = $('#vsQuadroV');
    if(!v._medida){ v._medida = true; v.addEventListener('resize', lugarDaLegenda); }   // o tamanho do vídeo chegou ou mudou
    if(tr){ if(v._track !== tr){ v._track = tr; v.srcObject = new MediaStream([tr]); v.play().catch(function(){}); } }
    else if(v._track){ v._track = null; v.srcObject = null; }
    const com = !!tr;
    if(X.plateia){
      if(com === X.noAr) return;
      X.noAr = com; if(com) X.jaNoAr = true;
      pintarFora(); somDaSala(); pintarBarra(); lugarDaLegenda();
      return;
    }
    if(sala.classList.contains('com-quadro') === com) return;
    sala.classList.toggle('com-quadro', com);
    if(!com && document.fullscreenElement) document.exitFullscreen().catch(function(){});
    lugarDaLegenda();
    medirGrade();
  }
  // a enquete no alto da coluna das pessoas e os sinais embaixo dela. O que chega de quem dirige não redesenha por cima
  // de quem está escrevendo a palavra: espera a pessoa sair do campo
  function pintarEnq(forcar){
    const box = $('#vsEnq'), sin = $('#vsSin'); if(!box || !sin || !X.enq) return;
    const vis = X.enq.visivel(), a = document.activeElement;
    if(vis && !forcar && a && box.contains(a) && a.matches('input')){ X.enqPend = true; }
    else {
      X.enqPend = false;
      const h = vis ? X.enq.htmlForm() : '';
      if(h !== box._h){ box._h = h; box.innerHTML = h ? '<div class="vt-pn">' + h + '</div>' : ''; }
      box.hidden = !vis;
    }
    const sn = X.enq.htmlSinais();
    if(sn !== sin._h){ sin._h = sn; sin.innerHTML = sn ? '<span class="sn-t">Mande um sinal<em>Ninguém vê quem mandou.</em></span><div class="sn-bts">' + sn + '</div>' : ''; }
    sin.hidden = !sn;
    ladoDaLive();
    medirGrade();
  }
  // ── o chat e as perguntas numa gaveta ao lado das pessoas; no computador largo ela já vem aberta ──
  const chatOn = function(){ return !!(X && X.chat && X.chat.ativo()); };
  function chatNaSala(){
    const sala = $('#vsSala'); if(!sala) return;
    const on = chatOn(); let g = $('#vsChat');
    if(on && X.chatAberto == null) X.chatAberto = X.plateia || (window.innerWidth >= 1200 && !X.cadAberto);
    if(on && X.chatAberto){
      if(!g){
        g = document.createElement('aside'); g.id = 'vsChat'; g.className = 'vs-cad vs-chat'; g.setAttribute('aria-label', 'Chat e perguntas da aula');
        g.innerHTML = '<div class="vs-cad-cab"><div class="vs-chat-abas" role="tablist"><button type="button" role="tab" data-va="chatAba" data-m="chat"></button><button type="button" role="tab" data-va="chatAba" data-m="perg"></button></div>'
          + '<button class="rbtn" type="button" data-va="chatFechar" title="Fechar o chat" aria-label="Fechar o chat">' + IC.fechar + '</button></div><div class="vs-chat-vaga" id="vsChatVaga"></div>';
        (X.plateia ? $('#vsLadoChat') : sala).appendChild(g);
      }
      X.chat.peca.montar($('#vsChatVaga'), X.chatAba);
    } else if(g){ X.chat.peca.soltar(); g.remove(); g = null; }
    X.chatEra = on;
    if(X.chat) X.chat.peca.aVista(g && !document.hidden ? X.chatAba : null);
    ladoDaLive(); chatRotulos(); medirGrade(); pintarBarra(); lugarDaLegenda();
  }
  // na transmissão, a coluna do lado só ocupa espaço quando tem algo (a enquete, o chat ou os sinais)
  function ladoDaLive(){
    const l = $('#vsLado'); if(!l) return;
    l.hidden = !($('#vsChat') || !$('#vsEnq').hidden || !$('#vsSin').hidden);
  }
  // chegou ou saiu alguma coisa: só as contas mudam (a gaveta e a barra ficam, com o cursor onde estava)
  function chatMudou(){
    if(!X || X.fase !== 'dentro') return;
    if(chatOn() !== X.chatEra){ if(!chatOn()) X.chatAba = 'chat'; chatNaSala(); return; }
    chatRotulos(); lugarDaLegenda();
  }
  const chatNovas = function(){ return chatOn() ? X.chat.peca.novas() : 0; };
  function chatRotulos(){
    const nv = chatNovas(), ab = chatOn() ? X.chat.peca.abertas() : 0;
    $$('#vsChat [data-va="chatAba"]').forEach(function(b){
      const c = b.dataset.m === 'chat';
      b.innerHTML = window.EstudioChat.rotulo(c ? 'Chat' : 'Perguntas', c ? nv : ab, c ? 'mensagens novas' : 'perguntas abertas');
      b.setAttribute('aria-selected', String(b.dataset.m === X.chatAba));
    });
    const n = $('#vsChatN'); if(n){ n.hidden = !nv; n.textContent = nv > 99 ? '99+' : String(nv); }
  }
  function chatVoltou(){ if(X && X.fase === 'dentro' && X.chat) X.chat.peca.aVista($('#vsChat') && !document.hidden ? X.chatAba : null); }
  function telaCheia(){
    const q = $('#vsQuadro'); if(!q) return;
    if(document.fullscreenElement) document.exitFullscreen().catch(function(){});
    else if(!q.requestFullscreen && $('#vsQuadroV') && $('#vsQuadroV').webkitEnterFullscreen){ try{ $('#vsQuadroV').webkitEnterFullscreen(); }catch(_){ toast('O navegador não deixou abrir em tela cheia.', true); } }   // iPhone: só o vídeo abre em tela cheia
    else if(q.requestFullscreen) q.requestFullscreen().catch(function(){ toast('O navegador não deixou abrir em tela cheia.', true); });
  }
  function mudouTelaCheia(){
    const b = $('#vsCheia'); if(!b) return;
    const on = !!document.fullscreenElement;
    b.innerHTML = on ? IC.sairCheia : IC.cheia;
    b.title = on ? 'Sair da tela cheia' : 'Tela cheia';
    b.setAttribute('aria-label', on ? 'Sair da tela cheia' : 'Ver o quadro em tela cheia');
    lugarDaLegenda();
  }

  // ── as legendas ao vivo (08/12): a vista do estúdio (estudio-legendas.js), a legenda sobre o quadro e o caderno numa gaveta ──
  function legendasNaSala(){
    if(!window.EstudioLegendas || X.fase !== 'dentro') return;
    if(!X.vista){
      X.vista = window.EstudioLegendas.Vista({
        noPalco: function(uid){ return X.palco.indexOf(uid) >= 0; },
        nome: function(uid, n){ return uid === X.uid ? X.nome : X.pessoas.has(uid) ? nomeDe(uid) : (n || 'Alguém'); },
        titulo: function(){ return (X.info && X.info.titulo) || ''; },
      });
      const el = document.createElement('div'); el.id = 'vsLeg'; el.className = 'lg-leg'; el.setAttribute('aria-hidden', 'true'); el.hidden = true;
      X.legEl = el;
    }
    lugarDaLegenda();
    X.vista.legenda(X.legEl);
    if(!X.legendas){ X.vista.apagarLegenda(); X.cadAberto = false; }
    const sala = $('#vsSala'); let cad = $('#vsCad');
    if(X.legendas && X.cadAberto && sala){
      if(!cad){
        cad = document.createElement('aside'); cad.id = 'vsCad'; cad.className = 'vs-cad'; cad.setAttribute('aria-label', 'Transcrição da aula');
        cad.innerHTML = '<div class="vs-cad-cab"><span class="lab">Transcrição</span><button class="rbtn" type="button" data-va="cadFechar" title="Fechar a transcrição" aria-label="Fechar a transcrição">' + IC.fechar + '</button></div>';
        cad.appendChild(X.vista.raiz);
        sala.appendChild(cad);
        X.vista.mostrado();
      }
    } else if(cad) cad.remove();
    medirGrade(); pintarBarra();
    if(X.legendas) carregarCaderno();
  }
  // a legenda fica sobre o quadro (em tela cheia, dentro dela); sem o quadro no ar, na base da sala
  function lugarDaLegenda(){
    const el = X && X.legEl; if(!el) return;
    const fs = document.fullscreenElement, q = $('#vsQuadro'), sala = $('#vsSala');
    const pai = fs && fs.id === 'vsQuadro' ? fs : (sala && q && sala.classList.contains('com-quadro') ? q : sala);
    if(pai && el.parentNode !== pai) pai.appendChild(el);
    // com uma pergunta do chat no quadro (embaixo, na imagem), a legenda vai para o alto
    const alto = pai === q && chatOn() && !!X.chat.peca.noQuadro();
    el.classList.toggle('no-alto', alto);
    // no quadro, o vídeo fica inteiro dentro da caixa (object-fit: contain) e sobra uma faixa escura em cima e embaixo
    // (ou dos lados): a legenda se mede pela IMAGEM, como no quadro de quem dirige, e não pela caixa
    if(pai === q){
      const v = $('#vsQuadroV'), W = q.clientWidth, H = q.clientHeight;
      const ar = v && v.videoWidth && v.videoHeight ? v.videoWidth / v.videoHeight : 16 / 9;
      const w = Math.min(W, H * ar), h = Math.min(H, W / ar);
      const beira = Math.round((H - h) / 2 + h * 0.045) + 'px';
      el.style.bottom = alto ? '' : beira; el.style.top = alto ? beira : '';
      el.style.width = Math.round(w * 0.76) + 'px';
    } else { el.style.bottom = ''; el.style.top = ''; el.style.width = ''; }
  }
  // quem chega atrasado vê o que já foi dito (as últimas 12 horas)
  async function carregarCaderno(){
    if(X.cadCarregando || !X.legendas || !X.vista || !X.segredo) return;
    X.cadCarregando = true;
    try{
      let desde = X.vista.ultimoId(), mais = true, voltas = 0;
      while(mais && voltas < 10){
        const d = await window.EstudioLegendas.buscarCaderno(sb, { evento: X.evento, desde: desde, codigo: X.codigo, volta: { uid: X.uid, segredo: X.segredo } });
        if(!d.ok){ console.warn('[visita] caderno', d.erro); break; }
        X.vista.historico(d.falas);
        desde = X.vista.ultimoId(); mais = !!d.mais; voltas++;
      }
    }catch(e){ console.warn('[visita] caderno', e && e.message); }
    finally{ X.cadCarregando = false; }
  }
  // quem dirige ligou ou desligou as legendas: a MESMA entrada troca de ingresso (a fala desta pessoa passa a ser
  // transcrita, ou deixa de ser) e entra de novo, sem a sala de espera
  async function trocarIngresso(){
    if(X.trocando || !X.segredo || !X.uid || X.plateia) return;   // a plateia não fala: não há voz dela para transcrever
    X.trocando = true;
    const d = await funcao({ acao: 'visitante', evento: X.evento, codigo: X.codigo, volta: { uid: X.uid, segredo: X.segredo } });
    X.trocando = false;
    // não deu (a sala foi refeita, o link mudou): fica com a entrada de agora; a legenda da própria fala vale quando entrar de novo
    if(!d.ok){ console.warn('[visita] troca de ingresso', d.erro); return; }
    X.token = d.token; X.legendas = !!d.legendas;
    if(X.fase !== 'dentro') return;
    const c = X.conn; X.conn = null;
    if(X.minha){ X.minha = null; toast('A sua tela parou de ir para a sala por um instante. Se quiser, apresente de novo.', true); }
    if(c) await c.sair();
    await conectar();
  }
  const dirigeUid = function(uid){ const p = X.pessoas.get(uid); return !!p && /-(dono|gerente)$/.test(p.preset || ''); };
  // o nome: quem entrou pelo link aparece com o nome que o servidor guardou (o da entrada); a equipe, com o que mandou
  function nomeDe(uid, pp){
    const p = pp || X.pessoas.get(uid); if(!p) return 'Alguém';
    if(/^v-/.test(uid)) return p.nome || 'Convidado';
    return (p.eu && p.eu.nome) || p.nome || 'Alguém da equipe';
  }
  const cargoDe = function(uid){ const p = X.pessoas.get(uid); return (p && p.eu && p.eu.cargo) || ''; };
  const noPalco = function(uid){ return X.palco.indexOf(uid) >= 0; };

  // ── mensagens: o palco (pv), quem grava, o nome e o cargo de cada um, o "agora não" ──
  function receber(tipo, o, de){
    if(!de || !o) return;
    if(tipo === 'pv'){
      // vale o mais novo (v começa em -1: o primeiro vale mesmo quando quem dirige ainda não mexeu em nada, v = 0)
      if(!dirigeUid(de) || !(Number(o.v) > X.v)) return;
      X.v = Number(o.v);
      if(o.fim === 'todos'){ fimPara({ ab: !!o.ab }); return; }   // quem dirige encerrou para todos
      if(X.plateia){
        X.palco = Array.isArray(o.palco) ? o.palco.slice(0, 4).map(String) : [];
        if(o.fim){ fimDaTransmissao(); return; }
        somDaSala(); return;
      }
      const antes = noPalco(X.uid);
      X.palco = Array.isArray(o.palco) ? o.palco.slice(0, 4).map(String) : [];
      X.destaque = String(o.destaque || '');
      const agora = noPalco(X.uid);
      if(agora && X.pediu){ X.pediu = false; mandarEu(); }
      if(agora !== antes) toast(agora ? 'Você subiu ao palco: aparece e é ouvido na gravação.' : 'Você saiu do palco: continua na sala, vendo e conversando, mas fora da gravação.');
      // a tela (07/12): quem dirige deixou (ou deixou de deixar) você apresentar
      const okAntes = X.telaOk.indexOf(X.uid) >= 0;
      X.telaOk = Array.isArray(o.telaOk) ? o.telaOk.filter(function(u){ return typeof u === 'string'; }).slice(0, 20) : [];
      const ok = X.telaOk.indexOf(X.uid) >= 0;
      if(ok && !okAntes){ X.pediuTela = false; mandarEu(); toast(nomeDe(de) + ' deixou você apresentar a tela: clique em "Apresentar agora", embaixo.'); }
      if(!ok && X.minha) pararTela('Quem dirige tirou a sua tela do quadro.');
      pintarGrade(); pintarBarra(); pintarGrava();
    }
    else if(tipo === 'grava'){
      if(!dirigeUid(de)) return;
      if(o.st === 'parado'){ if(X.grava && X.grava.por === de) X.grava = null; }
      else X.grava = { st: o.st === 'pausado' ? 'pausado' : 'gravando', por: de, visto: Date.now() };
      pintarGrava();
    }
    else if(tipo === 'eu'){
      const p = X.pessoas.get(de); if(!p) return;
      p.eu = { nome: limpo(o.nome, 80), cargo: limpo(o.cargo, 120), pediu: !!o.pediu, espelho: !!o.espelho };
      pintarGrade();
    }
    else if(tipo === 'negar'){
      if(!dirigeUid(de) || o.uid !== X.uid) return;
      if(o.tela){ X.pediuTela = false; mandarEu(); pintarBarra(); toast(nomeDe(de) + ': agora não para a tela. Você continua na sala.'); return; }
      X.pediu = false; mandarEu(); pintarBarra();
      toast(nomeDe(de) + ': agora não. Você continua na sala, fora do palco.');
    }
    else if(tipo === 'lg'){ if(dirigeUid(de) && X.vista && X.legendas) X.vista.final(o); }
    else if(tipo === 'lgcfg'){
      if(!dirigeUid(de)) return;
      const antes = X.legendas, idiomaAntes = X.idioma;
      X.legendas = !!o.on; X.idioma = typeof o.idioma === 'string' ? o.idioma : X.idioma;
      if(X.legendas !== antes) toast(X.legendas ? 'Quem dirige ligou as legendas: botões Legenda e Transcrição, embaixo.' : 'Quem dirige desligou as legendas.');
      if(X.legendas !== antes || (X.legendas && idiomaAntes && idiomaAntes !== X.idioma)){
        // todos os que estão na sala vão sair e voltar: uns segundos sem os avisos de saiu/entrou
        if(!o.so_voce){ const ate = performance.now() + 25000; X.voltam = X.voltam || {}; X.pessoas.forEach(function(p, uid){ X.voltam[uid] = ate; }); }
        setTimeout(trocarIngresso, 400 + Math.random() * 1600);
      }
      legendasNaSala(); pintarBarra();
    }
    else if(tipo === 'oi'){
      if(!X.plateia) mandarEu(true);
      else if(dirigeUid(de)){ X.v = -1; pedirEstado(Math.random() * 3000); }   // quem dirige abriu o estúdio de novo: a contagem dele recomeça
    }
    else if((tipo === 'pla' || tipo === 'plaqr') && X.enq && dirigeUid(de)) X.enq.receber(tipo, o);
  }
  function mandarEu(forcar){
    if(X.plateia || !X.conn || X.fase !== 'dentro') return;
    const o = { nome: X.nome, cargo: X.cargo, enq: { x: 50, y: 50, z: 1 }, espelho: !!X.espelho, pediu: !!X.pediu, pediuTela: !!X.pediuTela };
    const j = JSON.stringify(o);
    if(j === X.ultimoEu && !forcar) return;
    X.ultimoEu = j;
    X.conn.enviar('eu', o, { assunto: 'eu' });
  }
  function mandarMidia(){
    if(X.plateia || !X.conn || X.fase !== 'dentro') return;
    const v = X.camOn && X.cam ? X.cam.getVideoTracks().find(function(t){ return t.readyState === 'live'; }) : null;
    const a = X.micOn && X.cam ? X.cam.getAudioTracks().find(function(t){ return t.readyState === 'live'; }) : null;
    X.conn.camera(v || null);
    X.conn.microfone(a || null);
    mandarEu();
  }

  // ── a grade de pessoas (cada vídeo nasce uma vez e fica no lugar) ──
  function ordem(){
    const L = [X.uid].concat(Array.from(X.pessoas.keys()));
    const pos = function(u){ const i = X.palco.indexOf(u); return i >= 0 ? i : 10 + (u === X.uid ? 0 : 1); };
    return L.sort(function(a, b){ return pos(a) - pos(b); });
  }
  function pintarGrade(){
    const g = $('#vsGrade'); if(!g) return;
    const L = ordem();
    $$('.vs-p', g).forEach(function(el){ if(L.indexOf(el.dataset.uid) < 0) el.remove(); });
    L.forEach(function(uid, i){
      let el = g.querySelector('.vs-p[data-uid="' + CSS.escape(uid) + '"]');
      if(!el){
        el = document.createElement('div'); el.className = 'vs-p'; el.dataset.uid = uid;
        el.innerHTML = '<video autoplay muted playsinline></video><div class="vs-sem"><span class="vs-ini"></span></div><span class="vs-palco">No palco</span><span class="vs-pediu">Pediu para subir</span><span class="vs-mudo">' + IC.micOff + '</span><div class="vs-nome"><b></b><span></span></div>';
        g.appendChild(el);
      }
      if(g.children[i] !== el) g.insertBefore(el, g.children[i] || null);
      const eu = uid === X.uid, p = X.pessoas.get(uid);
      const tr = eu ? (X.camOn && X.cam ? X.cam.getVideoTracks().find(function(t){ return t.readyState === 'live'; }) : null) : (p && p.video);
      const v = el.querySelector('video');
      if(tr){ if(v._track !== tr){ v._track = tr; v.srcObject = new MediaStream([tr]); v.play().catch(function(){}); } }
      else if(v._track){ v._track = null; v.srcObject = null; }
      v.hidden = !tr;
      v.classList.toggle('espelho', eu ? !!X.espelho : !!(p && p.eu && p.eu.espelho));
      const nome = eu ? X.nome : nomeDe(uid), cargo = eu ? X.cargo : cargoDe(uid), foto = eu ? X.foto : (p && p.foto) || '';
      const sem = el.querySelector('.vs-sem'); sem.hidden = !!tr;
      const ini = el.querySelector('.vs-ini');
      if(foto){ if(!ini.querySelector('img') || ini.querySelector('img').getAttribute('src') !== foto) ini.innerHTML = '<img src="' + esc(foto) + '" alt="">'; }
      else ini.textContent = iniciais(nome);
      el.querySelector('.vs-palco').hidden = !noPalco(uid);
      el.querySelector('.vs-pediu').hidden = noPalco(uid) || !(eu ? X.pediu : p && p.eu && p.eu.pediu);
      el.querySelector('.vs-mudo').hidden = eu ? (X.micOn && temAudio()) : !!(p && p.audio);
      el.querySelector('.vs-nome b').textContent = eu ? nome + ' (você)' : nome;
      el.querySelector('.vs-nome span').textContent = cargo;
      el.querySelector('.vs-nome span').hidden = !cargo;
      el.classList.toggle('eu', eu);
      el.classList.toggle('no-palco', noPalco(uid));
      el.classList.toggle('fala', X.falando === uid);
    });
    medirGrade();
  }
  // quantas colunas: a que deixa cada vídeo (16:9) maior no espaço que sobra
  function medirGrade(){
    const g = $('#vsGrade'); if(!g) return;
    const cs = getComputedStyle(g), gap = 12;
    const W = g.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 2, H = g.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 2;
    const n = g.children.length || 1;
    let melhor = { c: 1, w: 0 };
    for(let c = 1; c <= n; c++){
      const r = Math.ceil(n / c);
      const w = Math.floor(Math.min((W - gap * (c - 1)) / c, ((H - gap * (r - 1)) / r) * 16 / 9));
      if(w > melhor.w) melhor = { c: c, w: w };
    }
    g.style.setProperty('--vs-w', Math.max(160, melhor.w) + 'px');
  }

  // ── o som: cada voz num <audio> próprio ──
  function somDaSala(){
    const box = $('#vsSom'); if(!box) return;
    const quer = new Map();
    // a plateia só ouve o que está no ar: quem está no palco e o som das telas, com o quadro aparecendo
    X.pessoas.forEach(function(p, uid){
      if(X.plateia && !X.noAr) return;
      if(p.audio && (!X.plateia || noPalco(uid))) quer.set('v:' + uid, p.audio);
      if(p.telaAudio) quer.set('t:' + uid, p.telaAudio);   // o vídeo com som que alguém mostra na sala
    });
    $$('audio', box).forEach(function(a){ const t = quer.get(a.dataset.k); if(!t || a._track !== t){ a.srcObject = null; a.remove(); } });
    quer.forEach(function(t, k){
      if(box.querySelector('audio[data-k="' + CSS.escape(k) + '"]')) return;
      const a = document.createElement('audio'); a.dataset.k = k; a.autoplay = true; a._track = t; a.srcObject = new MediaStream([t]); a.muted = !!X.semSom; box.appendChild(a);
      a.play().catch(function(){ X.somBloqueado = true; pintarBarra(); });
    });
  }
  function liberarSom(){ X.somBloqueado = false; $$('#vsSom audio').forEach(function(a){ a.play().catch(function(){}); }); pintarBarra(); }
  // quem está falando: a borda dourada no vídeo
  function medirFala(){
    if(X.fase !== 'dentro') return;
    const buf = new Uint8Array(64);
    let melhor = '', nivel = 16;
    const medir = function(uid, track){
      let a = X.analisadores.get(uid);
      if(!track){ if(a){ try{ a.src.disconnect(); }catch(_){} X.analisadores.delete(uid); } return; }
      if(!a || a.track !== track){
        if(a) try{ a.src.disconnect(); }catch(_){}
        try{
          X.ac = X.ac || new (window.AudioContext || window.webkitAudioContext)();
          const an = X.ac.createAnalyser(); an.fftSize = 128;
          const src = X.ac.createMediaStreamSource(new MediaStream([track])); src.connect(an);
          a = { track: track, an: an, src: src }; X.analisadores.set(uid, a);
        }catch(_){ return; }
      }
      a.an.getByteFrequencyData(buf);
      const v = buf.reduce(function(x, y){ return x + y; }, 0) / buf.length;
      if(v > nivel){ nivel = v; melhor = uid; }
    };
    X.pessoas.forEach(function(p, uid){ medir(uid, p.audio); });
    medir(X.uid, X.micOn && X.cam ? X.cam.getAudioTracks().find(function(t){ return t.readyState === 'live'; }) : null);
    X.analisadores.forEach(function(a, uid){ if(uid !== X.uid && !X.pessoas.has(uid)){ try{ a.src.disconnect(); }catch(_){} X.analisadores.delete(uid); } });
    if(melhor !== X.falando){ X.falando = melhor; $$('#vsGrade .vs-p').forEach(function(el){ el.classList.toggle('fala', el.dataset.uid === melhor); }); }
  }

  // ── a tela (07/12): pedir; quem dirige deixa; "Apresentar agora" (o Chrome só pergunta depois de um clique); parar ──
  async function apresentar(b){
    if(!X.conn || X.fase !== 'dentro' || X.minha) return;
    if(X.telaOk.indexOf(X.uid) < 0){ toast('Peça antes: quem dirige decide quem apresenta a tela.', true); return; }
    if(b) b.disabled = true;
    let st = null;
    try{ st = await X.conn.tela('janela'); }
    catch(e){ if(b) b.disabled = false; if(e && e.name === 'NotAllowedError') return; toast('A tela não abriu: ' + ((e && e.message) || e) + '. Se já houver 2 telas no quadro, espere uma sair.', true); return; }
    if(b) b.disabled = false;
    if(!st) return;
    X.minha = st; X.pediuTela = false; mandarEu();
    toast('Você está apresentando a tela. Ela entra no quadro, e quem dirige pode tirar quando quiser.');
    pintarBarra();
  }
  function pararTela(aviso){
    if(!X.minha) return;
    if(X.conn) X.conn.tela(null).catch(function(){});
    soltouTela(aviso);
  }
  function soltouTela(aviso){
    X.minha = null; pintarBarra();
    if(aviso) toast(aviso);
  }
  function botaoTela(){
    if(X.minha) return '<button class="btn btn-sm" type="button" data-va="pararTela">' + IC.tela + 'Parar de apresentar</button>';
    if(X.telaOk.indexOf(X.uid) >= 0) return '<button class="btn btn-sm btn-primary" type="button" data-va="apresentar">' + IC.tela + 'Apresentar agora</button>';
    return '<button class="btn btn-sm" type="button" data-va="pedirTela">' + IC.tela + (X.pediuTela ? 'Cancelar o pedido de tela' : 'Pedir para apresentar a tela') + '</button>';
  }

  // ── a barra de baixo e o aviso de gravação ──
  function pintarBarra(){
    const c = $('#vsCtrl'); if(!c || X.fase !== 'dentro') return;
    if(X.plateia){ pintarBarraPlateia(c); return; }
    const no = noPalco(X.uid);
    c.innerHTML = '<div class="gr">' + botoesMidia() + '</div>'
      + '<div class="gr">' + (no ? '<span class="chip verde">No palco · você aparece e é ouvido na gravação</span>'
        : '<span class="chip">Fora do palco · a gravação não pega você</span><button class="btn btn-sm" type="button" data-va="pedir">' + IC.erguer + (X.pediu ? 'Cancelar o pedido' : 'Pedir para subir') + '</button>') + botaoTela() + '</div>'
      + (X.legendas && X.vista ? '<div class="gr"><button class="btn btn-sm" type="button" data-va="leg" aria-pressed="' + X.vista.legOn() + '" title="Ligar ou desligar a legenda na sua tela">' + window.EstudioLegendas.IC_CC + 'Legenda</button>'
        + '<button class="btn btn-sm" type="button" data-va="cad" aria-pressed="' + !!X.cadAberto + '" title="O caderno da aula: tudo o que foi dito no palco">Transcrição</button></div>' : '')
      + (chatOn() ? '<div class="gr"><button class="btn btn-sm" type="button" data-va="chat" aria-pressed="' + !!X.chatAberto + '" title="Escrever para a sala e mandar perguntas">Chat e perguntas<span class="badge" id="vsChatN"' + (chatNovas() ? '' : ' hidden') + '>' + (chatNovas() || '') + '</span></button></div>' : '')
      + '<div class="esp"></div>'
      + (X.somBloqueado ? '<button class="btn btn-sm btn-primary" type="button" data-va="ouvir">' + IC.som + 'Ouvir a sala</button>' : '')
      + '<button class="rbtn" type="button" data-va="ajustes" title="Câmera e microfone" aria-label="Câmera e microfone">' + IC.ajustes + '</button>';
  }
  function pintarBarraPlateia(c){
    const ls = $('#vsLigarSom'); if(ls) ls.hidden = !(X.somBloqueado && X.noAr);
    c.innerHTML = '<div class="gr"><button class="rbtn ' + (X.semSom ? 'off' : '') + '" type="button" data-va="som" title="' + (X.semSom ? 'Ligar o som' : 'Tirar o som') + '" aria-label="' + (X.semSom ? 'Ligar o som' : 'Tirar o som') + '">' + (X.semSom ? IC.semSom : IC.som) + '</button>'
      + '<span class="chip' + (X.noAr ? ' verde' : '') + '">' + (X.noAr ? 'Ao vivo' : 'Fora do ar') + '</span></div><div class="esp"></div>'
      + (X.legendas && X.vista ? '<div class="gr"><button class="btn btn-sm" type="button" data-va="leg" aria-pressed="' + X.vista.legOn() + '" title="Ligar ou desligar a legenda na sua tela">' + window.EstudioLegendas.IC_CC + 'Legenda</button>'
        + '<button class="btn btn-sm" type="button" data-va="cad" aria-pressed="' + !!X.cadAberto + '" title="Tudo o que já foi dito">Transcrição</button></div>' : '')
      + (chatOn() ? '<div class="gr"><button class="btn btn-sm" type="button" data-va="chat" aria-pressed="' + !!X.chatAberto + '" title="Escrever para a sala e mandar perguntas">Chat e perguntas<span class="badge" id="vsChatN"' + (chatNovas() ? '' : ' hidden') + '>' + (chatNovas() || '') + '</span></button></div>' : '');
  }
  function pintarGrava(){
    const st = $('#vsRec'); if(!st) return;
    const g = X.grava && Date.now() - X.grava.visto < LIVRE ? X.grava : null;
    st.hidden = !(g && X.fase === 'dentro');
    if(!g) return;
    st.className = 'rec-st ' + (g.st === 'pausado' ? 'pausado' : 'gravando');
    $('#vsRecTxt').textContent = (g.st === 'pausado' ? 'Gravação em pausa' : 'Gravando') + (X.plateia ? '' : noPalco(X.uid) ? ' · você aparece' : ' · você não aparece');
  }
  function vigiar(){
    if(X.grava && Date.now() - X.grava.visto >= LIVRE) X.grava = null;
    pintarGrava();
    if(X.plateia){
      pintarFora();
      if(X.v < 0 && Date.now() - (X.oiEm || 0) > 12000 && Array.from(X.pessoas.keys()).some(dirigeUid)) pedirEstado(Math.random() * 2000);   // ninguém respondeu: peço outra vez
    }
  }

  // ── a janela de câmera e microfone (dentro da sala) ──
  function abrirAjustes(){
    $('#janelas').innerHTML = '<div class="fundo" data-va-fundo="1"><div class="janela" role="dialog" aria-modal="true"><span class="lab">Câmera e microfone</span><h2>Como você aparece</h2>'
      + '<div id="vsAparelhos">' + opcoesAparelhos() + '</div>'
      + '<div class="tog' + (X.espelho ? ' on' : '') + '" data-va="espelho"><span>Espelhar a câmera<small>Como num espelho. Desligue se houver texto atrás de você.</small></span><span class="tg"></span></div>'
      + '<div class="caixa" style="margin-top:1rem"><h4>Para sair bonito</h4><p>Use fone de ouvido: sem ele, a voz da sala sai pela caixa e volta pelo seu microfone. Luz na frente do rosto, nunca atrás.</p></div>'
      + '<div class="jan-pe"><button class="btn btn-primary" type="button" data-va="fechar">Pronto</button></div></div></div>';
  }
  const fecharJanela = function(){ $('#janelas').innerHTML = ''; };

  // ── cliques e campos ──
  function clique(e){
    const t = e.target;
    if(t.closest('[data-va-fundo]') && t === t.closest('[data-va-fundo]')){ fecharJanela(); return; }
    const b = t.closest('[data-va]'); if(!b) return;
    const a = b.dataset.va;
    if(a === 'recarregar'){ location.reload(); return; }
    if(a === 'modo'){ trocarModo(b.dataset.m === 'conta' ? 'conta' : 'sem'); return; }
    if(a === 'google'){ entrarGoogle(b); return; }
    if(a === 'cheia'){ telaCheia(); return; }
    if(a === 'sair'){ sair(); return; }
    if(a === 'fechar'){ fecharJanela(); return; }
    if(a === 'mic'){ X.micOn = !X.micOn; aplicarLigados(); mandarMidia(); pintarPrevia(); pintarBarra(); pintarGrade(); return; }
    if(a === 'cam'){ X.camOn = !X.camOn; aplicarLigados(); mandarMidia(); pintarPrevia(); pintarBarra(); pintarGrade(); return; }
    if(a === 'pedir'){
      if(!X.conn || X.fase !== 'dentro') return;
      X.pediu = !X.pediu; mandarEu(); pintarBarra(); pintarGrade();
      toast(X.pediu ? 'Pedido enviado: quem dirige vê e decide.' : 'Pedido cancelado.');
      return;
    }
    if(a === 'pedirTela'){
      if(!X.conn || X.fase !== 'dentro') return;
      X.pediuTela = !X.pediuTela; mandarEu(); pintarBarra();
      toast(X.pediuTela ? 'Pedido enviado: quem dirige vê e decide se a sua tela entra no quadro.' : 'Pedido de tela cancelado.');
      return;
    }
    if(a === 'apresentar'){ apresentar(b); return; }
    if(a === 'pararTela'){ pararTela('Você parou de apresentar a tela.'); return; }
    if(a === 'ouvir'){ liberarSom(); return; }
    if(a === 'som'){ X.semSom = !X.semSom; $$('#vsSom audio').forEach(function(x){ x.muted = X.semSom; }); if(!X.semSom) liberarSom(); else pintarBarra(); return; }
    if(a === 'ajustes'){ abrirAjustes(); return; }
    if(a === 'leg' && X.vista){ X.vista.ligarLeg(!X.vista.legOn()); pintarBarra(); return; }
    // o caderno e o chat dividem o mesmo lugar: abrir um fecha o outro
    if(a === 'cad'){ X.cadAberto = !X.cadAberto; if(X.cadAberto && X.chatAberto){ X.chatAberto = false; chatNaSala(); } legendasNaSala(); pintarBarra(); return; }
    if(a === 'chat'){ X.chatAberto = !X.chatAberto; if(X.chatAberto && X.cadAberto){ X.cadAberto = false; legendasNaSala(); } chatNaSala(); return; }
    if(a === 'chatFechar'){ X.chatAberto = false; chatNaSala(); const c = $('[data-va="chat"]'); if(c) c.focus(); return; }
    if(a === 'chatAba'){ X.chatAba = b.dataset.m === 'perg' ? 'perg' : 'chat'; chatNaSala(); return; }
    if(a === 'cadFechar'){ X.cadAberto = false; legendasNaSala(); pintarBarra(); return; }
    if(a === 'espelho'){ X.espelho = !X.espelho; b.classList.toggle('on', X.espelho); try{ localStorage.setItem(GUARDA + '-espelho', X.espelho ? '1' : '0'); }catch(_){} mandarEu(); pintarPrevia(); pintarGrade(); return; }
  }
  function saiuDoCampo(e){ if(X && X.enqPend && e.target && e.target.closest && e.target.closest('#vsEnq')) setTimeout(function(){ if(X.enqPend) pintarEnq(); }, 300); }
  function mudou(e){
    const t = e.target;
    if(t.id === 'vsCamSel'){ X.camId = t.value; ligarAparelhos(); }
    else if(t.id === 'vsMicSel'){ X.micId = t.value; ligarAparelhos(); }
  }
  function pararSala(){
    clearInterval(X.vigiaT); clearInterval(X.falaT); clearTimeout(X.oiT); X.noAr = false;
    if(X.chat){ X.chat.parar(); X.chat = null; }
    if(X.enq){ X.enq.parar(); X.enq = null; }
    const c = X.conn; X.conn = null; if(c) c.sair();
    X.pessoas = new Map(); X.grava = null; X.minha = null; X.telaOk = []; X.pediuTela = false;
    if(document.fullscreenElement) document.exitFullscreen().catch(function(){});
    X.analisadores.forEach(function(a){ try{ a.src.disconnect(); }catch(_){} }); X.analisadores.clear();
    const box = $('#vsSom'); if(box){ $$('audio', box).forEach(function(a){ a.srcObject = null; a.remove(); }); }
    pararAparelhos();
    fecharJanela();
  }
  function sair(){
    if(X.plateia){ aviso('Você saiu da transmissão', '<p>Se quiser voltar, é só entrar de novo.</p>', btNovo); return; }
    aviso('Você saiu da gravação', '<p>Obrigado por participar. Se quiser voltar, use o mesmo link.</p>', btNovo);
  }

  // ── a entrada: o estúdio chama aqui ──
  async function abrir(o){
    sb = o.sb;
    let guardado = {};
    try{ guardado = JSON.parse(localStorage.getItem(GUARDA) || '{}') || {}; }catch(_){ guardado = {}; }
    let espelho = true; try{ espelho = localStorage.getItem(GUARDA + '-espelho') !== '0'; }catch(_){}
    const md = (o.sessao && o.sessao.user && o.sessao.user.user_metadata) || {};
    X = {
      evento: o.evento, codigo: o.codigo, sessao: o.sessao || null, info: null,
      publico: !!o.publico, plateia: false, noAr: false, jaNoAr: false, semSom: false, oiT: null, oiEm: 0,
      contaNome: o.sessao ? limpo(md.full_name || md.name || '', 60) : '',
      nome: limpo(guardado.nome, 60), cargo: limpo(guardado.cargo, 80), foto: '', comConta: !!o.sessao,
      uid: '', dono: '', token: '', fase: 'abrindo', modo: o.modo === 'conta' ? 'conta' : 'sem', entrando: false, quedas: 0,
      cam: null, camOn: true, micOn: true, camId: '', micId: '', cams: [], mics: [], espelho: espelho, semAparelho: '', ligando: false,
      conn: null, pessoas: new Map(), palco: [], destaque: '', v: -1, pediu: false, grava: null, somBloqueado: false,
      telaOk: [], pediuTela: false, minha: null,
      falando: '', analisadores: new Map(), ac: null, ultimoEu: '', chegada: 0, vigiaT: null, falaT: null,
      segredo: '', legendas: false, idioma: '', vista: null, legEl: null, cadAberto: false, cadCarregando: false, trocando: false,
      enq: null, enqPend: false,
      chat: null, chatAberto: null, chatAba: 'chat', chatEra: false,
    };
    montar();
    $('#vsCorpo').innerHTML = '<div class="vs-aviso"><span class="lab">Estúdio · Falcon</span><p>Abrindo o convite…</p></div>';
    if(!(navigator.mediaDevices && window.RTCPeerConnection)){
      aviso('Use um navegador atualizado', '<p>A sala de gravação funciona no Google Chrome, no Microsoft Edge, no Firefox e no Safari atualizados. Abra este mesmo link num deles.</p>');
      return;
    }
    const d = await funcao({ acao: 'visita', evento: o.evento, codigo: o.codigo });
    if(!d.ok){ const e = ERROS[d.erro] || ERROS.falha; aviso(e[0], e[1], d.erro === 'link_invalido' ? '' : '<button class="btn" type="button" data-va="recarregar">Tentar de novo</button>'); return; }
    X.info = d;
    X.plateia = X.publico && d.forma === 'transmissao';
    if(d.ligada === false){ cabecalho(); const e = ERROS.nao_configurado; aviso(e[0], e[1]); return; }
    formulario();
  }

  window.EstudioVisita = { abrir: abrir };
})();
