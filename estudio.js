/* Falcon · Estúdio de gravação (estudio.html?e=<evento>), 03/12/2026. Fase 1: gravar sozinho.
   O professor monta o quadro "no ar" (a unidade da Falcon, a tela compartilhada ou só a câmera, numa das cenas), ajusta a
   câmera, lê o teleprompter, aponta e escreve por cima e grava. A gravação é a PRÓPRIA aba, recortada no quadro (captura do
   elemento do Chrome; sem ela, o recorte da região), com o som do microfone, da tela e da aba misturados (WebAudio), em MP4
   (H.264 + AAC) quando o navegador grava assim, senão WebM. Cada pedaço de 1 s fica no computador (IndexedDB, a cópia de
   segurança) e sobe em partes de 6 MB para o balde privado "estudio" ENQUANTO grava (TUS com tamanho a definir: a última
   parte leva o tamanho total). Se a internet cai, guarda e sobe depois; se a aba fecha, o envio continua na próxima vez que
   o estúdio abrir neste computador. Banco: conteudo.estudio_eventos e estudio_gravacoes (SQL 208).
   Port da maquete v3 (Falcon-cacd-moldes/mockups/estudio-gravacao).
   Fase 2 (04/12/2026): a SALA. Com convidados (admins e professores convidados pelo dono do evento, SQL 210), o estúdio
   entra numa sala de vídeo do Cloudflare RealtimeKit (estudio-rede.js; o token vem da função estudio-ingresso). Quem
   está no PALCO aparece no quadro e é ouvido na gravação; fora do palco, a sala vê e ouve, a gravação não. O dono e quem
   gerencia dirigem (cena, palco, o que mostrar) e gravam, um de cada vez; a gravação continua sendo a aba de quem grava,
   recortada no quadro, com o som de quem está no palco. O convidado vê o mesmo quadro, sincronizado por mensagens.
   O LINK DA SALA (04/12/2026, SQL 214; um link só desde 06/12): o dono cria no Convidar um link com código
   (?e=<evento>&v=<código>). Quem é da equipe entra pelo caminho de sempre; quem não tem conta (ou tem e não é da equipe,
   um aluno) cai em estudio-visita.js: nome, cargo (ou "Tenho conta"), sala de espera e a sala. Aqui, essa pessoa
   aparece com o nome e o cargo guardados no banco (estudio_visitantes_do_evento). Ela não monta a unidade (só abre com
   conta): vê o quadro como vídeo, que o principal de quem dirige manda pelo Quadro da sala (estudio-quadro.html). */
(function(){
  'use strict';

  const SUPABASE_URL = 'https://kluqjqojxzpuiauuidwx.supabase.co';
  const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtsdXFqcW9qeHpwdWlhdXVpZHd4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk2MTU0NDMsImV4cCI6MjA4NTE5MTQ0M30.pY8-vlMFmKAZs5MROg8OJGzsNJGD3Gg0JXbulZmpuS4';
  const TUS = SUPABASE_URL.replace('.supabase.co', '.storage.supabase.co') + '/storage/v1/upload/resumable';
  const BALDE = 'estudio';
  const PEDACO = 6 * 1024 * 1024;                 // o TUS do Supabase exige partes de 6 MB (a última pode ser menor)
  const LIMITE = 5 * 1024 * 1024 * 1024;          // limite do balde: 5 GB por arquivo (SQL 208)
  const PARAR_EM = LIMITE - 200 * 1024 * 1024;    // para sozinho perto do limite, com folga
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { storage: window.UbiqueSessao ? window.UbiqueSessao.guarda : undefined } });
  const conteudo = function(){ return sb.schema('conteudo'); };

  const $ = function(s, r){ return (r || document).querySelector(s); };
  const $$ = function(s, r){ return Array.from((r || document).querySelectorAll(s)); };
  const esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  const clamp = function(v, a, b){ return Math.max(a, Math.min(b, v)); };
  const fmt = function(s){ s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' : '') + String(m).padStart(2, '0') + ':' + String(x).padStart(2, '0'); };
  const num = function(v, casas){ return Number(v).toLocaleString('pt-BR', { minimumFractionDigits: casas || 0, maximumFractionDigits: casas || 0 }); };
  const tamanho = function(b){ b = Number(b) || 0; if(b >= 1073741824) return num(b / 1073741824, 1) + ' GB'; if(b >= 1048576) return num(b / 1048576, b >= 104857600 ? 0 : 1) + ' MB'; return num(Math.max(1, b / 1024)) + ' KB'; };
  const espera = function(ms){ return new Promise(function(ok){ setTimeout(ok, ms); }); };

  const IC = {
    mic: '<svg class="ic" viewBox="0 0 24 24"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v1a7 7 0 0 1-14 0v-1M12 18v4"/></svg>',
    micOff: '<svg class="ic" viewBox="0 0 24 24"><path d="M1 1l22 22M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V5a3 3 0 0 0-5.94-.6M17 16.95A7 7 0 0 1 5 12v-1m14 0v1a7 7 0 0 1-.11 1.23M12 19v3"/></svg>',
    cam: '<svg class="ic" viewBox="0 0 24 24"><rect x="2" y="6" width="14" height="12" rx="2"/><path d="M16 10l6-4v12l-6-4z"/></svg>',
    camOff: '<svg class="ic" viewBox="0 0 24 24"><path d="M1 1l22 22M16 16v1a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2m4 0h4a2 2 0 0 1 2 2v3l6-4v12"/></svg>',
    tela: '<svg class="ic" viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>',
    marca: '<svg class="ic" viewBox="0 0 24 24"><path d="M4 22V4a1 1 0 0 1 1-1h12l-2 4 2 4H5"/></svg>',
    pausa: '<svg class="ic" viewBox="0 0 24 24"><path d="M9 5v14M15 5v14"/></svg>',
    ant: '<svg class="ic" viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>',
    prox: '<svg class="ic" viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg>',
    ops: '<svg class="ic" viewBox="0 0 24 24"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.12 15.88M14.47 14.48L20 20M8.12 8.12L12 12"/></svg>',
    mouse: '<svg class="ic" viewBox="0 0 24 24"><path d="M5 3l14 8-6 1.5L10 19z"/></svg>',
    laser: '<svg class="ic" viewBox="0 0 24 24"><circle cx="15" cy="9" r="2.4"/><path d="M4 20c3-1 5-4 7-7" stroke-dasharray="2 2.6"/></svg>',
    caneta: '<svg class="ic" viewBox="0 0 24 24"><path d="M15.5 4.5l4 4L8 20H4v-4z"/><path d="M13.5 6.5l4 4"/></svg>',
    marcaTexto: '<svg class="ic" viewBox="0 0 24 24"><path d="M9 15l-3 3v2h6l2-2"/><path d="M8.5 14.5l7-9 4 3-7 9z"/><path d="M3 22h18" opacity=".6"/></svg>',
    borracha: '<svg class="ic" viewBox="0 0 24 24"><path d="M7 20h13"/><path d="M4.5 15.5l9-9a2 2 0 0 1 2.8 0l2.2 2.2a2 2 0 0 1 0 2.8L12 18H7z"/><path d="M9 11l5 5"/></svg>',
    mao: '<svg class="ic" viewBox="0 0 24 24"><path d="M5 9l-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20"/></svg>',
    enq: '<svg class="ic" viewBox="0 0 24 24"><path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/></svg>',
    play: '<svg class="ic" viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg>',
    x: '<svg class="ic" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    tp: '<svg class="ic" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 8h10M7 12h10M7 16h6"/></svg>',
    ok: '<svg viewBox="0 0 24 24"><path d="M5 12l5 5L20 7"/></svg>',
    at: '<svg viewBox="0 0 24 24"><path d="M12 7v6M12 17h.01"/></svg>',
    er: '<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg>',
    es: '<svg viewBox="0 0 24 24"><path d="M12 7v5l3 2"/></svg>',
    olho: '<svg class="ic" viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    olhoOff: '<svg class="ic" viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 5.1A10.4 10.4 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6C3.8 8.3 2 12 2 12s3.6 7 10 7a9.8 9.8 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>',
    pdf: '<svg class="ic" viewBox="0 0 24 24"><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>',
    lapis: '<svg class="ic" viewBox="0 0 24 24"><path d="M15.5 4.5l4 4L8 20H4v-4z"/></svg>',
    coroa: '<svg class="ic" viewBox="0 0 24 24"><path d="M3 18h18l-2-10-5 4-2-6-2 6-5-4z"/></svg>',
    carta: '<svg class="ic" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>',
    erguer: '<svg class="ic" viewBox="0 0 24 24"><path d="M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-6-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg>',
    convidar: '<svg class="ic" viewBox="0 0 24 24"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/></svg>',
  };

  // qualidade: o tamanho que a câmera manda e quanto a gravação ocupa (estimativa por hora, em vídeo de aula)
  const QUAL = {
    '720p': { w: 1280, h: 720, vbps: 3000000, gbh: 1.4 },
    '1080p': { w: 1920, h: 1080, vbps: 5000000, gbh: 2.3 },
    '1440p': { w: 2560, h: 1440, vbps: 8000000, gbh: 3.6 },
  };
  const CENAS = [
    { id: 'lado', nome: 'Apresentação e câmera ao lado', at: '1' },
    { id: 'flutuante', nome: 'Câmera flutuante', at: '2' },
    { id: 'quadro', nome: 'Moldura de TV', at: '3' },
    { id: 'apresentacao', nome: 'Só a apresentação', at: '4' },
    { id: 'so-camera', nome: 'Só câmera', at: '5' },
  ];
  // as cores da caneta e do marca-texto são as do marca-texto da unidade (mais o dourado e o branco na caneta)
  const CORES = [
    { k: 'ouro', n: 'Dourado', c: '#c8a97e', so: 'caneta' }, { k: 'branco', n: 'Branco', c: '#f0ece4', so: 'caneta' },
    { k: 'yellow', n: 'Amarelo', c: '#e8d44d' }, { k: 'orange', n: 'Laranja', c: '#e8a857' }, { k: 'red', n: 'Vermelho', c: '#e87878' },
    { k: 'pink', n: 'Rosa', c: '#e491b8' }, { k: 'purple', n: 'Roxo', c: '#b79ae0' }, { k: 'blue', n: 'Azul', c: '#6ba3d6' },
    { k: 'teal', n: 'Verde-água', c: '#5ec8c8' }, { k: 'green', n: 'Verde', c: '#5dd49f' }, { k: 'gray', n: 'Cinza', c: '#a9a29a' },
  ];
  const LARGURAS = { caneta: [0.0025, 0.005, 0.009], marca: [0.016, 0.026, 0.04] };   // fração da largura da apresentação
  // na sala, mais duas: a Conversa (quem fala em destaque) e a Mesa (todos do mesmo tamanho)
  const CENAS_SALA = [
    { id: 'entrevista', nome: 'Conversa: quem fala em destaque', at: '6' },
    { id: 'mesa', nome: 'Mesa: todos do mesmo tamanho', at: '7' },
  ];
  const cenas = function(){ return S.sala ? CENAS.concat(CENAS_SALA) : CENAS; };
  const FLUT_PADRAO = { x: 0.70, y: 0.66, w: 0.27, h: 0.27 };

  // ── estado ──
  const S = {
    uid: null, ev: null, pode: false, materia: '', profNome: '', profCargo: '',
    unidade: null, unidades: null,
    // do evento (gravado no banco, em estudio_eventos.estado)
    conteudo: 'unidade', cena: 'lado', ladoCam: 'dir', split: 0.32, ajustes: {}, forma: {}, terco: true, logo: true,
    nomeTxt: '', cargoTxt: '', zoomUnid: null, temaUnid: 'dark',
    slides: { usar: '', pdf: null, lista: [] }, slide: 0, notas: {},
    // do aparelho (localStorage)
    qualidade: '1080p', fps: 30, audio: { eco: true, ruido: true, ganho: true, musica: false }, contagem: true, espelho: true, desfoque: false,
    enq: { x: 50, y: 50, z: 1 }, dev: { cam: '', mic: '' },
    tp: { aberto: false, rodando: false, pos: 0, vel: 1, tam: 1, voz: false, espelho: false, secao: false, porSlide: false, x: null, y: null, texto: '' },
    rel: null,   // o relógio (timer ou cronômetro), do evento: ver Relogio
    // da sessão
    telaTipo: 'aba', telaAudio: true, mic: true, camOn: true, aba: 'antes', ampliado: false,
    sel: 'cam', zTopo: 10, enquadrando: false,
    ferr: null, cor: { caneta: 'ouro', marca: 'yellow' }, larg: { caneta: 1, marca: 1 }, tracos: {},
    rec: 'parado', tempoBase: 0, tempoDesde: 0, marcas: [],
    secoes: [], secAtual: '', unidPronta: false,
    sala: null,   // a sala com convidados (fase 2): ver SALA
    letraUnid: 1,   // na sala, o tamanho da letra da unidade é relativo (a mesma página para todos, em qualquer tela)
    real: { cam: null, tela: null }, permissao: '', pedindo: '', bloqueio: { cam: '', mic: '' }, camInfo: '', profFoto: '', net: null, ptt: false, pdfCarregando: false, luz: null, estouroAte: 0, estourando: false, vozVista: false,
  };
  const PREF_EVENTO = ['conteudo', 'cena', 'ladoCam', 'split', 'ajustes', 'forma', 'terco', 'logo', 'nomeTxt', 'cargoTxt', 'zoomUnid', 'temaUnid', 'slides', 'slide', 'notas', 'rel'];
  const PREF_APARELHO = ['qualidade', 'fps', 'audio', 'contagem', 'espelho', 'enq', 'dev', 'desfoque'];
  const tempo = function(){ return S.tempoBase + (S.rec === 'gravando' ? (performance.now() - S.tempoDesde) / 1000 : 0); };
  const gravando = function(){ return S.rec === 'gravando' || S.rec === 'pausado'; };
  const micAberto = function(){ return S.mic || S.ptt; };   // desligado, mas com a barra de espaço segura, fala
  // a sala (fase 2): quem dirige muda a cena, o palco e o que mostrar, e grava; o convidado só participa
  const dirige = function(){ return !S.sala || S.sala.papel === 'dono' || S.sala.papel === 'gerente'; };
  // a equipe (SQL 216) cuida da sala com quem dirige: deixa entrar quem espera, desliga microfones, vê o relógio e o tempo
  // da gravação. Não grava e não mexe no palco
  // a forma do evento (28/12, SQL 269): numa transmissão, como numa live, o público só assiste e escreve no chat
  const transmissao = function(){ return !!(S.ev && S.ev.forma === 'transmissao'); };
  const cuida = function(){ return dirige() || !!(S.sala && S.sala.papel === 'equipe'); };
  // a câmera de cada pessoa no quadro: a do dono do evento continua sendo 'cam' (os ajustes da fase 1 valem na sala)
  const chaveDe = function(uid){ return !S.sala || uid === S.sala.dono ? 'cam' : String(uid); };
  const uidDe = function(chave){ return chave === 'cam' ? (S.sala ? S.sala.dono : S.uid) : chave; };

  function lerAparelho(){
    try{
      const p = JSON.parse(localStorage.getItem('falcon.estudio.' + S.uid) || '{}');
      PREF_APARELHO.forEach(function(k){ if(p[k] != null) S[k] = (typeof S[k] === 'object' && !Array.isArray(S[k])) ? Object.assign({}, S[k], p[k]) : p[k]; });
      if(p.tp) ['vel', 'tam', 'voz', 'espelho', 'secao'].forEach(function(k){ if(p.tp[k] != null) S.tp[k] = p.tp[k]; });
      if(!QUAL[S.qualidade]) S.qualidade = '1080p';
      if(S.fps !== 30 && S.fps !== 60) S.fps = 30;
    }catch(_){}
  }
  function gravarAparelho(){
    try{
      const p = {}; PREF_APARELHO.forEach(function(k){ p[k] = S[k]; });
      p.tp = { vel: S.tp.vel, tam: S.tp.tam, voz: S.tp.voz, espelho: S.tp.espelho, secao: S.tp.secao };
      localStorage.setItem('falcon.estudio.' + S.uid, JSON.stringify(p));
    }catch(_){}
  }
  let _salvarT = null;
  function salvarEvento(){
    gravarAparelho();
    if(!S.ev) return;
    // na sala: só quem dirige guarda o quadro, e ele vai também para a sala (o convidado vê o que quem dirige mudou)
    if(S.sala){ if(!dirige()) return; Sala.mandarQuadro(); }
    clearTimeout(_salvarT);
    _salvarT = setTimeout(function(){
      const estado = Object.assign({}, S.ev.estado || {}); PREF_EVENTO.forEach(function(k){ estado[k] = S[k]; });
      estado.tpTexto = S.tp.texto;
      estado.tpPorSlide = !!S.tp.porSlide;
      if(S.sala) estado.sala = { palco: S.sala.palco, destaque: S.sala.destaque, seguirFala: S.sala.seguirFala, letra: S.letraUnid };
      S.ev.estado = estado;
      // quem gerencia guarda pelo banco (a função confere que a pessoa dirige este evento: SQL 210)
      const p = S.sala && S.sala.papel === 'gerente' ? conteudo().rpc('estudio_salvar_estado', { p_evento: S.ev.id, p_estado: estado })
        : conteudo().from('estudio_eventos').update({ estado: estado }).eq('id', S.ev.id);
      p.then(function(r){ if(r.error) console.warn('[estúdio] estado', r.error.message); });
    }, 1200);
  }

  // ── avisos e janelas ──
  function toast(t, erro){
    const d = document.createElement('div'); d.className = 'toast' + (erro ? ' erro' : ''); d.setAttribute('role', 'status'); d.textContent = t;
    $$('.toast').forEach(function(x){ x.remove(); });
    document.body.appendChild(d); setTimeout(function(){ d.remove(); }, erro ? 7000 : 4200);
  }
  let _aoFechar = null;
  function janela(html, larga, aoFechar){
    if(_aoFechar){ const f = _aoFechar; _aoFechar = null; try{ f(); }catch(_){} }
    $('#janelas').innerHTML = '<div class="fundo" data-fechar-fundo="1"><div class="janela' + (larga ? ' larga' : '') + '" role="dialog" aria-modal="true">' + html + '</div></div>';
    _aoFechar = aoFechar || null;
  }
  function fechar(){
    $('#janelas').innerHTML = '';
    if(_aoFechar){ const f = _aoFechar; _aoFechar = null; try{ f(); }catch(_){} }
  }
  function telaCheia(titulo, texto, botao){
    const c = $('#carregando'); c.hidden = false;
    c.innerHTML = '<div><span class="lab">Estúdio</span><h1>' + esc(titulo) + '</h1>' + texto + (botao || '<a class="btn" href="admin.html">Ir para o painel</a>') + '</div>';
  }

  // ═══════════════════════════ BANCO LOCAL (cópia de segurança) ═══════════════════════════
  const Base = (function(){
    let dbP = null;
    function abrir(){
      if(dbP) return dbP;
      dbP = new Promise(function(ok, falha){
        const r = indexedDB.open('falcon-estudio', 1);
        r.onupgradeneeded = function(){
          const db = r.result;
          if(!db.objectStoreNames.contains('gravacoes')) db.createObjectStore('gravacoes', { keyPath: 'chave' });
          if(!db.objectStoreNames.contains('pedacos')) db.createObjectStore('pedacos', { keyPath: ['chave', 'seq'] });
        };
        r.onsuccess = function(){ ok(r.result); };
        r.onerror = function(){ falha(r.error); };
      });
      return dbP;
    }
    function pedido(loja, modo, fazer){
      return abrir().then(function(db){
        return new Promise(function(ok, falha){
          const t = db.transaction(loja, modo), s = t.objectStore(loja);
          let res;
          const req = fazer(s);
          if(req) req.onsuccess = function(){ res = req.result; };
          t.oncomplete = function(){ ok(res); };
          t.onerror = function(){ falha(t.error); };
          t.onabort = function(){ falha(t.error); };
        });
      });
    }
    const faixa = function(chave){ return IDBKeyRange.bound([chave, 0], [chave, Number.MAX_SAFE_INTEGER]); };
    return {
      put: function(loja, v){ return pedido(loja, 'readwrite', function(s){ return s.put(v); }); },
      get: function(loja, k){ return pedido(loja, 'readonly', function(s){ return s.get(k); }); },
      todos: function(loja){ return pedido(loja, 'readonly', function(s){ return s.getAll(); }); },
      apagar: function(loja, k){ return pedido(loja, 'readwrite', function(s){ return s.delete(k); }); },
      pedacos: function(chave){ return pedido('pedacos', 'readonly', function(s){ return s.getAll(faixa(chave)); }); },
      apagarPedacos: function(chave){ return pedido('pedacos', 'readwrite', function(s){ return s.delete(faixa(chave)); }); },
    };
  })();

  // ═══════════════════════════ ENVIO EM PARTES (TUS) ═══════════════════════════
  const Envio = (function(){
    const A = new Map();   // chave → { meta, idx: [{seq, ini, tam}], mem: Map(seq → Blob), rodando, parar, tent, msg, emUso }
    let ouvinte = function(){}, aoPronto = function(){}, aoLimite = function(){}, aoApagada = function(){};
    const apagadas = new Set();   // gravações apagadas no painel enquanto este estúdio ainda enviava
    function aviso(){ try{ ouvinte(); }catch(_){} }
    async function token(){ const r = await sb.auth.getSession(); return (r.data && r.data.session) ? r.data.session.access_token : ''; }
    const b64 = function(s){ return btoa(unescape(encodeURIComponent(s))); };
    let _metaT = {};
    function salvarMeta(a, ja){
      if(!ja){ clearTimeout(_metaT[a.meta.chave]); _metaT[a.meta.chave] = setTimeout(function(){ salvarMeta(a, true); }, 1500); return Promise.resolve(); }
      a.meta.visto = Date.now();   // sinal de vida: outra aba do estúdio não retoma um envio que esta aba ainda faz
      return Base.put('gravacoes', Object.assign({}, a.meta)).catch(function(){});
    }
    async function cabecalhos(extra){ return Object.assign({ Authorization: 'Bearer ' + await token(), apikey: SUPABASE_KEY, 'Tus-Resumable': '1.0.0' }, extra || {}); }
    async function criarUpload(a){
      const m = a.meta;
      const h = await cabecalhos({ 'Upload-Defer-Length': '1', 'Upload-Metadata': 'bucketName ' + b64(BALDE) + ',objectName ' + b64(m.caminho) + ',contentType ' + b64(m.mime) + ',cacheControl ' + b64('3600') });
      if(m.recriar) h['x-upsert'] = 'true';
      const r = await fetch(TUS, { method: 'POST', headers: h });
      if(r.status !== 201) throw new Error('O envio não começou (' + r.status + '). ' + (await r.text().catch(function(){ return ''; })).slice(0, 160));
      m.uploadUrl = r.headers.get('Location'); m.enviados = 0;
      await salvarMeta(a, true);
    }
    async function sincronizar(a){
      const m = a.meta;
      const r = await fetch(m.uploadUrl, { method: 'HEAD', headers: await cabecalhos() });
      if(r.status === 404 || r.status === 410){ m.uploadUrl = null; m.recriar = true; m.enviados = 0; return; }
      const off = Number(r.headers.get('Upload-Offset'));
      if(isFinite(off) && off >= 0) m.enviados = off;
    }
    async function fatia(a, ini, tam){
      const partes = [], fim = ini + tam;
      for(const p of a.idx){
        const pf = p.ini + p.tam;
        if(pf <= ini) continue;
        if(p.ini >= fim) break;
        let blob = a.mem.get(p.seq);
        if(!blob){ const r = await Base.get('pedacos', [a.meta.chave, p.seq]); blob = r && r.blob; }
        if(!blob) throw new Error('Um pedaço da gravação sumiu do computador (' + p.seq + ').');
        partes.push(blob.slice(Math.max(0, ini - p.ini), Math.min(p.tam, fim - p.ini)));
      }
      return new Blob(partes);
    }
    async function aguardar(a, msg){
      a.tent = (a.tent || 0) + 1; a.msg = msg; aviso();
      await espera(Math.min(60000, 2000 * Math.pow(2, Math.min(5, a.tent - 1))));
    }
    async function bombear(a){
      if(a.rodando) return;
      a.rodando = true;
      try{
        while(!a.parar){
          const m = a.meta, pend = m.total - m.enviados;
          if(m.pronto || m.erro) break;
          if(!m.fim && pend <= PEDACO) break;          // durante a gravação fica sempre um resto: a última parte leva o tamanho
          if(m.fim && pend <= 0) break;
          try{
            if(!m.uploadUrl) await criarUpload(a);
            const final = m.fim && pend <= PEDACO, tam = final ? pend : PEDACO;
            const corpo = await fatia(a, m.enviados, tam);
            const h = await cabecalhos({ 'Upload-Offset': String(m.enviados), 'Content-Type': 'application/offset+octet-stream' });
            if(final) h['Upload-Length'] = String(m.total);
            let r;
            try{ r = await fetch(m.uploadUrl, { method: 'PATCH', headers: h, body: corpo }); }
            catch(_){ await aguardar(a, 'Sem internet: a gravação fica guardada no computador e sobe quando a conexão voltar.'); continue; }
            if(r.status === 204){
              const off = Number(r.headers.get('Upload-Offset'));
              m.enviados = (isFinite(off) && off > m.enviados) ? off : m.enviados + tam;
              a.tent = 0; a.msg = '';
              a.idx.forEach(function(p){ if(p.ini + p.tam <= m.enviados) a.mem.delete(p.seq); });
              if(final && m.enviados >= m.total) m.pronto = true;
              await salvarMeta(a, true); aviso();
              if(m.pronto){ await concluir(a); break; }
              // de tempos em tempos: a gravação ainda existe? (apagada no painel: para de enviar e apaga o que subiu)
              if(Date.now() - (a.conferido || 0) > 30000){ a.conferido = Date.now(); if(await apagadaNoPainel(a)){ await desistir(a); break; } }
              continue;
            }
            if(r.status === 409){ await sincronizar(a); continue; }
            if(r.status === 404 || r.status === 410){ m.uploadUrl = null; m.recriar = true; m.enviados = 0; await salvarMeta(a, true); continue; }
            if(r.status === 401 || r.status === 403){ try{ await sb.auth.refreshSession(); }catch(_){} await aguardar(a, 'Renovando o acesso à sua conta…'); continue; }
            const txt = await r.text().catch(function(){ return ''; });
            if(r.status === 413 || /maximum allowed size|too large|exceeded/i.test(txt)){ await falhou(a, 'O arquivo passou do limite de 5 GB por gravação.'); break; }
            await aguardar(a, 'O envio falhou (' + r.status + '). Tentando de novo.');
          }catch(e){
            await aguardar(a, String((e && e.message) || e));
          }
        }
      } finally { a.rodando = false; }
    }
    async function falhou(a, msg){
      a.meta.erro = msg; a.msg = msg; await salvarMeta(a, true); aviso();
      await conteudo().from('estudio_gravacoes').update({ situacao: 'erro', erro: msg }).eq('id', a.meta.gravId);
    }
    async function apagadaNoPainel(a){
      const r = await conteudo().from('estudio_gravacoes').select('id').eq('id', a.meta.gravId).maybeSingle();
      return !r.error && !r.data;
    }
    // apagada no painel: o envio para, e o que já tinha subido sai do servidor (nada fica ocupando espaço)
    async function desistir(a){
      const m = a.meta;
      a.parar = true; apagadas.add(m.chave);
      if(m.uploadUrl && !m.pronto){ try{ await fetch(m.uploadUrl, { method: 'DELETE', headers: await cabecalhos() }); }catch(_){} }
      if(m.pronto) await sb.storage.from(BALDE).remove([m.caminho]).catch(function(){});
      await limpar(a);
      try{ aoApagada(m); }catch(_){}
    }
    async function concluir(a){
      const m = a.meta;
      let r = await conteudo().from('estudio_gravacoes').update({ situacao: 'pronta', tamanho: m.total, erro: null }).eq('id', m.gravId).select('id');
      if(r.error){ await espera(3000); r = await conteudo().from('estudio_gravacoes').update({ situacao: 'pronta', tamanho: m.total, erro: null }).eq('id', m.gravId).select('id'); }
      if(!r.error && Array.isArray(r.data) && !r.data.length){ await desistir(a); return; }   // apagada no painel no meio do envio
      aviso();
      try{ aoPronto(m); }catch(_){}
      if(!a.emUso) await limpar(a);
    }
    async function limpar(a){
      A.delete(a.meta.chave);
      await Base.apagarPedacos(a.meta.chave).catch(function(){});
      await Base.apagar('gravacoes', a.meta.chave).catch(function(){});
      aviso();
    }
    return {
      ouvir: function(fn, pronto, limite, apagada){
        ouvinte = fn; aoPronto = pronto; aoLimite = limite; aoApagada = apagada || aoApagada;
        setInterval(function(){ A.forEach(function(a){ if(!a.meta.pronto && !a.meta.erro) salvarMeta(a, true); }); }, 20000);
      },
      // começa uma gravação nova (o upload é criado já; se falhar, tenta de novo a cada pedaço)
      comecar: async function(meta){
        const a = { meta: Object.assign({ total: 0, enviados: 0, fim: false, pronto: false, uploadUrl: null }, meta), idx: [], mem: new Map(), tent: 0, msg: '' };
        A.set(meta.chave, a);
        await salvarMeta(a, true);
        try{ await criarUpload(a); }catch(e){ a.msg = String(e.message || e); }
        aviso();
        return a;
      },
      pedaco: function(chave, seq, blob){
        const a = A.get(chave); if(!a) return;
        a.idx.push({ seq: seq, ini: a.meta.total, tam: blob.size });
        a.meta.total += blob.size;
        a.mem.set(seq, blob);
        Base.put('pedacos', { chave: chave, seq: seq, blob: blob }).then(function(){
          // já está no disco: só fica na memória o que ainda não subiu e não pôde ser guardado
          a.mem.delete(seq);
        }, function(){ a.semCopia = true; });
        salvarMeta(a);
        if(a.meta.total >= PARAR_EM) try{ aoLimite(a.meta); }catch(_){}
        bombear(a); aviso();
      },
      terminar: async function(chave, extra){
        const a = A.get(chave); if(!a) return;
        Object.assign(a.meta, extra || {}, { fim: true });
        await salvarMeta(a, true);
        if(a.meta.total <= 0){ await limpar(a); return; }
        bombear(a); aviso();
      },
      // a cópia deste computador, inteira, para assistir e baixar antes de subir
      blobLocal: async function(chave){
        const a = A.get(chave); if(!a) return null;
        const lista = await Base.pedacos(chave).catch(function(){ return []; });
        const porSeq = new Map(lista.map(function(p){ return [p.seq, p.blob]; }));
        const partes = a.idx.map(function(p){ return a.mem.get(p.seq) || porSeq.get(p.seq); });
        if(partes.some(function(b){ return !b; })) return null;
        return new Blob(partes, { type: a.meta.mime });
      },
      usar: function(chave, sim){
        const a = A.get(chave); if(!a) return;
        a.emUso = !!sim;
        if(!sim && a.meta.pronto) limpar(a);
      },
      descartar: async function(chave){
        const a = A.get(chave);
        if(a){
          a.parar = true;
          if(a.meta.uploadUrl && !a.meta.pronto){ try{ await fetch(a.meta.uploadUrl, { method: 'DELETE', headers: await cabecalhos() }); }catch(_){} }
          if(a.meta.pronto) await sb.storage.from(BALDE).remove([a.meta.caminho]).catch(function(){});
          if(a.meta.gravId) await conteudo().from('estudio_gravacoes').delete().eq('id', a.meta.gravId);
          await limpar(a);
        }
      },
      apagada: function(chave){ return apagadas.has(chave); },
      info: function(chave){ const a = A.get(chave); return a ? { total: a.meta.total, enviados: a.meta.enviados, fim: a.meta.fim, pronto: a.meta.pronto, erro: a.meta.erro, msg: a.msg, titulo: a.meta.titulo, gravId: a.meta.gravId } : null; },
      lista: function(){ return Array.from(A.values()).map(function(a){ return Object.assign({ chave: a.meta.chave }, Envio.info(a.meta.chave)); }); },
      ocupado: function(){ return Array.from(A.values()).some(function(a){ return !a.meta.pronto && !a.meta.erro; }); },
      // as gravações deste computador que não terminaram de subir (a aba fechou, a internet caiu, o computador desligou)
      retomar: async function(uid){
        // (sem sinal de vida há mais de 1 minuto: a aba que gravava ou enviava fechou)
        const metas = (await Base.todos('gravacoes').catch(function(){ return []; })).filter(function(m){ return m.uid === uid && !A.has(m.chave) && !(m.visto && Date.now() - m.visto < 60000); });
        for(const m of metas){
          const pecas = (await Base.pedacos(m.chave).catch(function(){ return []; })).sort(function(x, y){ return x.seq - y.seq; });
          const a = { meta: m, idx: [], mem: new Map(), tent: 0, msg: '' };
          let ini = 0;
          pecas.forEach(function(p){ a.idx.push({ seq: p.seq, ini: ini, tam: p.blob.size }); ini += p.blob.size; });
          m.total = ini;
          const r = await conteudo().from('estudio_gravacoes').select('id, situacao').eq('id', m.gravId).maybeSingle();
          if(!r.error && !r.data){ A.set(m.chave, a); await limpar(a); continue; }      // apagada no painel: não sobe mais
          if(m.pronto){ A.set(m.chave, a); await limpar(a); continue; }
          if(!m.fim){
            m.fim = true; m.interrompida = true;
            await conteudo().from('estudio_gravacoes').update({ situacao: 'enviando', tamanho: m.total, duracao_seg: m.duracao || pecas.length }).eq('id', m.gravId);
          }
          A.set(m.chave, a);
          if(m.total <= 0){ await limpar(a); continue; }
          if(m.uploadUrl){ try{ await sincronizar(a); }catch(_){} }
          bombear(a);
        }
        aviso();
      },
    };
  })();

  // ═══════════════════════════ CENA ═══════════════════════════
  const ehCamPronta = function(){ return !!(S.camOn && S.real.cam && S.real.cam.getVideoTracks().some(function(t){ return t.readyState === 'live'; })); };
  function montarCena(){
    if(S.sala) return montarCenaSala();
    const temConteudo = !!S.conteudo, camPronta = ehCamPronta();
    let cena = S.cena;
    if(!temConteudo && cena !== 'so-camera') cena = 'so-camera';
    if(!camPronta && cena !== 'apresentacao') cena = temConteudo ? 'apresentacao' : 'vazio';
    const L = [];
    if(cena === 'lado'){
      const w = S.split, xCam = S.ladoCam === 'dir' ? 1 - w : 0, xCon = S.ladoCam === 'dir' ? 0 : w;
      L.push({ tipo: 'conteudo', x: xCon, y: 0, w: 1 - w, h: 1 });
      L.push({ tipo: 'cam', x: xCam, y: 0, w: w, h: 1, cantos: true });
    } else if(cena === 'flutuante'){
      L.push({ tipo: 'conteudo', x: 0, y: 0, w: 1, h: 1 });
      L.push({ tipo: 'cam', x: FLUT_PADRAO.x, y: FLUT_PADRAO.y, w: FLUT_PADRAO.w, h: FLUT_PADRAO.h, flut: true });
    } else if(cena === 'quadro'){
      const cw = 0.255, h = 0.42;
      L.push({ tipo: 'conteudo', x: 0.03, y: 0.06, w: 1 - cw - 0.075, h: 0.88, cls: 'moldura' });
      L.push({ tipo: 'cam', x: 1 - cw - 0.03, y: 0.5 - h / 2, w: cw, h: h });
    } else if(cena === 'apresentacao'){
      L.push({ tipo: 'conteudo', x: 0, y: 0, w: 1, h: 1 });
    } else if(cena === 'so-camera'){
      L.push({ tipo: 'cam', x: 0, y: 0, w: 1, h: 1, cantos: true });
    }
    const aj = S.ajustes[cena] || {};
    L.forEach(function(c){
      c.chave = c.tipo;
      if(c.tipo === 'cam'){ c.uid = S.uid; c.dest = true; }
      c.editavel = c.tipo === 'cam' || c.w < 0.99 || c.h < 0.99;   // a apresentação em tela cheia não se mexe
      if(c.flut) c.cls = S.forma[cena] || 'arred';
      const o = aj[c.chave];
      if(o){ c.x = o.x; c.y = o.y; c.w = o.w; c.h = o.h; c.z = o.z; c.ajustado = true; }
      else if(c.cls === 'circ') c.h = c.w * 16 / 9;
    });
    return { cena: cena, L: L };
  }
  // a cena na sala: as mesmas cenas, com todos do palco (o destaque primeiro), mais a Conversa e a Mesa (port da maquete)
  function montarCenaSala(){
    const noAr = Sala.noPalco(), temConteudo = !!S.conteudo;
    let cena = S.cena;
    if(!temConteudo && ['lado', 'flutuante', 'quadro', 'apresentacao'].indexOf(cena) >= 0) cena = 'so-camera';
    if(!noAr.length && cena !== 'apresentacao') cena = temConteudo ? 'apresentacao' : 'vazio';
    let dest = noAr.indexOf(S.sala.destaque) >= 0 ? S.sala.destaque : noAr[0];
    if(cena === 'entrevista' && S.sala.seguirFala && noAr.indexOf(S.sala.falaCena) >= 0) dest = S.sala.falaCena;
    const outros = noAr.filter(function(u){ return u !== dest; }), ordem = dest ? [dest].concat(outros) : [];
    const L = [], cam = function(uid, o){ L.push(Object.assign({ tipo: 'cam', uid: uid, dest: uid === dest }, o)); };
    if(cena === 'lado'){
      const w = S.split, xCam = S.ladoCam === 'dir' ? 1 - w : 0, xCon = S.ladoCam === 'dir' ? 0 : w, h = 1 / ordem.length;
      L.push({ tipo: 'conteudo', x: xCon, y: 0, w: 1 - w, h: 1 });
      ordem.forEach(function(u, i){ cam(u, { x: xCam, y: i * h, w: w, h: h, cantos: i === 0 }); });
    } else if(cena === 'flutuante'){
      const f = FLUT_PADRAO;
      L.push({ tipo: 'conteudo', x: 0, y: 0, w: 1, h: 1 });
      cam(dest, { x: f.x, y: f.y, w: f.w, h: f.h, flut: true });
      // os outros, em bolinhas ao lado da câmera principal, sem cobrir o começo da apresentação
      const bw = 0.085, bh = bw * 16 / 9, acima = f.y - bh - 0.025 >= 0.02;
      outros.forEach(function(u, i){ cam(u, { x: Math.max(0.01, f.x + f.w - bw - i * (bw + 0.012)), y: acima ? f.y - bh - 0.025 : Math.min(0.98 - bh, f.y + f.h + 0.025), w: bw, h: bh, flut: true }); });
    } else if(cena === 'quadro'){
      const cw = 0.255, n = ordem.length, gap = 0.02, h = Math.min(0.42, (0.88 - gap * (n - 1)) / n), y0 = 0.5 - (n * h + (n - 1) * gap) / 2;
      L.push({ tipo: 'conteudo', x: 0.03, y: 0.06, w: 1 - cw - 0.075, h: 0.88, cls: 'moldura' });
      ordem.forEach(function(u, i){ cam(u, { x: 1 - cw - 0.03, y: y0 + i * (h + gap), w: cw, h: h }); });
    } else if(cena === 'apresentacao'){
      L.push({ tipo: 'conteudo', x: 0, y: 0, w: 1, h: 1 });
    } else if(cena === 'so-camera'){
      cam(dest, { x: 0, y: 0, w: 1, h: 1, cantos: true });
      outros.forEach(function(u, i){ cam(u, { x: 0.76, y: 0.05 + i * 0.25, w: 0.2, h: 0.2, flut: true }); });
    } else if(cena === 'entrevista'){
      // quem fala (ou o destaque) fica grande; os outros do palco, numa fileira embaixo
      if(!outros.length) cam(dest, { x: 0.08, y: 0.08, w: 0.84, h: 0.84, cantos: true });
      else {
        const g = 0.02, fh = 0.2, bh = 1 - fh - 3 * g, tot = outros.length * fh + (outros.length - 1) * g;
        cam(dest, { x: (1 - bh) / 2, y: g, w: bh, h: bh, cantos: true });
        outros.forEach(function(u, i){ cam(u, { x: (1 - tot) / 2 + i * (fh + g), y: 1 - fh - g, w: fh, h: fh }); });
      }
    } else if(cena === 'mesa'){
      // todos do mesmo tamanho; a apresentação, se houver, é mais um quadro; a última fileira fica no meio
      const itens = (temConteudo ? [{ tipo: 'conteudo' }] : []).concat(ordem.map(function(u){ return { tipo: 'cam', uid: u, dest: u === dest, igual: true }; }));
      const n = itens.length, cols = n <= 1 ? 1 : n <= 4 ? 2 : 3, rows = Math.ceil(n / cols), g = 0.015;
      const w = (1 - g * (cols + 1)) / cols, h = (1 - g * (rows + 1)) / rows;
      itens.forEach(function(it, i){
        const lin = Math.floor(i / cols), naLinha = lin === rows - 1 ? n - lin * cols : cols, x0 = (1 - (naLinha * w + (naLinha - 1) * g)) / 2;
        L.push(Object.assign(it, { x: x0 + (i % cols) * (w + g), y: g + lin * (h + g), w: w, h: h }));
      });
    }
    const aj = S.ajustes[cena] || {};
    L.forEach(function(c){
      c.chave = c.tipo === 'conteudo' ? 'conteudo' : chaveDe(c.uid);
      c.editavel = c.tipo === 'cam' || c.w < 0.99 || c.h < 0.99;
      if(c.flut) c.cls = (c.dest ? S.forma[cena] : S.forma[cena + ':' + c.chave]) || (cena === 'flutuante' && !c.dest ? 'circ' : 'arred');
      const o = aj[c.chave];
      if(o){ c.x = o.x; c.y = o.y; c.w = o.w; c.h = o.h; c.z = o.z; c.ajustado = true; }
      else if(c.cls === 'circ') c.h = c.w * 16 / 9;
    });
    return { cena: cena, L: L, dest: dest };
  }

  // o quadro é montado UMA vez: a unidade (iframe) e os vídeos nunca saem do lugar (tirar um iframe da página recarrega a
  // unidade; tirar um vídeo pausa e pisca na gravação). As cenas só mudam a posição e o formato das duas camadas.
  const lousa = document.createElement('canvas');
  lousa.className = 'lousa';
  function alcasHTML(){ return ['nw', 'ne', 'sw', 'se', 'n', 's', 'e', 'w'].map(function(k){ return '<span class="alca a-' + k + '" data-alca="' + k + '" title="' + (k.length === 2 ? 'Puxe para aumentar ou diminuir' : 'Puxe para mudar o formato') + '"></span>'; }).join(''); }
  function montarQuadro(){
    const p = $('#prog');
    p.innerHTML = '<div class="camada" data-camada="conteudo" data-chave="conteudo" hidden>'
        + '<div class="unid-box" id="unidBox" hidden></div>'
        + '<div class="tela-box" id="telaBox" hidden><video id="telaVideo" autoplay muted playsinline></video><video id="telaVideo2" autoplay muted playsinline hidden></video></div>'
        + '<div class="sl-box" id="slBox" hidden><canvas id="slCanvas" hidden></canvas><div class="slide" id="slHtml" hidden></div></div>'
        + '<div class="unid-msg" id="conteudoMsg" hidden></div>'
        + '<button class="mover" type="button" data-mover="1" title="Arraste para mudar a apresentação de lugar">' + IC.mao + 'Mover</button>' + alcasHTML() + '</div>'
      + '<div class="camada" data-camada="cam" data-chave="cam" data-local="1" hidden>'
        + '<div class="cam" id="camEl"><div class="enq-w" id="enqW"><video id="camVideo" autoplay muted playsinline></video></div>'
        + '<div class="cam-off" id="camOff" hidden><span class="cam-ini" id="camIni"></span><span class="cam-off-tx">Câmera desligada</span></div><span class="nm" id="camNm" hidden></span>'
        + '<span class="mudo" id="camMudo" hidden>' + IC.micOff + '</span><div class="terco" id="terco" hidden><b></b><span></span></div></div>'
        + '<button class="enq-bt" type="button" data-enq="1" title="Enquadrar: mostrar mais de um lado ou aproximar" aria-label="Enquadrar a câmera">' + IC.enq + '</button>' + alcasHTML() + '</div>'
      + '<div class="divisor" id="divisor" data-divisor="1" hidden title="Arraste para mudar o tamanho da câmera"></div>'
      + '<div class="logo-ag" id="logoAg" hidden></div>'
      + '<div class="vazio-cena" id="vazioCena" hidden>Nada no quadro: ligue a câmera ou escolha o que mostrar.</div>';
    p.appendChild(lousa);
    new ResizeObserver(ajustarUnid).observe($('#unidBox'));
    new ResizeObserver(function(){ renderSlide(); }).observe($('#slBox'));
    new ResizeObserver(function(){ redesenhar(); }).observe(p);
  }
  // 'cam' é a MINHA câmera (na sala, as dos outros são camadas à parte: Sala.camadaDe)
  const camadaEl = function(t){ return t === 'cam' ? $('#prog .camada[data-local]') : $('#prog .camada[data-camada="' + t + '"]'); };
  function posicionar(el, c){
    if(!c){ el.hidden = true; return; }
    el.hidden = false;
    el.style.left = (c.x * 100) + '%'; el.style.top = (c.y * 100) + '%'; el.style.width = (c.w * 100) + '%'; el.style.height = (c.h * 100) + '%';
    el.style.zIndex = c.z || '';
  }
  function aplicar(animar){
    const m = montarCena(), p = $('#prog');
    p.classList.toggle('sem-anim', !animar);
    const c = m.L.find(function(x){ return x.tipo === 'conteudo'; });
    const elC = camadaEl('conteudo');
    posicionar(elC, c);
    elC.classList.toggle('moldura', !!(c && c.cls === 'moldura'));
    elC.dataset.arrasta = (c && c.editavel && dirige()) ? '1' : '';
    // cada câmera do quadro (a minha e, na sala, a de cada pessoa do palco): lugar, formato, nome e cargo
    if(S.sala) Sala.camadas();
    $$('#prog .camada[data-camada="cam"]').forEach(function(el){
      const k = m.L.find(function(x){ return x.tipo === 'cam' && x.chave === el.dataset.chave; });
      posicionar(el, k);
      if(!k) return;
      const local = !!el.dataset.local;
      el.classList.toggle('flut', !!k.flut);
      ['circ', 'arred'].forEach(function(f){ el.classList.toggle(f, k.cls === f); });
      el.classList.toggle('cantos', !!k.cantos);
      el.dataset.arrasta = (local && S.enquadrando) || !dirige() ? '' : '1';
      el.classList.toggle('enquadrando', local && !!S.enquadrando);
      const id = Sala.identidade(k.uid), nome = id.nome, cargo = id.cargo;
      const terco = S.terco && (k.dest || k.igual) && k.h >= 0.4 && (nome || cargo);   // na Mesa, todos do mesmo jeito
      const t = el.querySelector('.terco'); t.hidden = !terco;
      if(terco){ t.querySelector('b').textContent = nome; t.querySelector('span').textContent = cargo; }
      const nm = el.querySelector('.nm'); nm.hidden = !(S.terco && !terco && k.w > 0.15 && nome); nm.textContent = nome;
      if(!local) Sala.pintarCamada(el, k);
    });
    $('#camEl').classList.toggle('espelho', !!S.espelho);
    $('#camOff').hidden = ehCamPronta();
    $('#camIni').textContent = iniciais(Sala.identidade(S.uid).nome);
    $('#camMudo').hidden = micAberto();
    // o que vai na camada da apresentação
    const ub = $('#unidBox'), tb = $('#telaBox'), msg = $('#conteudoMsg');
    ub.hidden = S.conteudo !== 'unidade' || !S.unidade;
    tb.hidden = S.conteudo !== 'tela' || !S.real.tela;
    const slb = $('#slBox'), slVisivel = S.conteudo === 'slides' && !!nSlides() && (slUsa() !== 'pdf' || !!pdfDoc);
    if(slb.hidden === slVisivel) slb.hidden = !slVisivel;
    if(!slVisivel) _slAssin = '';
    else if(slAssinatura() !== _slAssin) renderSlide();
    msg.hidden = true;
    const so = !dirige();
    if(S.conteudo === 'slides' && !slVisivel){ msg.hidden = false; msg.textContent = S.pdfCarregando ? 'Abrindo o PDF dos slides…' : so ? 'Esperando os slides.' : 'Envie o PDF dos seus slides ou escreva os slides, na coluna da esquerda.'; }
    if(S.conteudo === 'unidade' && !S.unidade){ msg.hidden = false; msg.textContent = so ? 'Esperando quem dirige escolher a unidade.' : 'Escolha a unidade na coluna da esquerda.'; }
    if(S.conteudo === 'tela' && !S.real.tela){ msg.hidden = false; msg.textContent = so ? 'Esperando a tela compartilhada.' : 'Clique em "Escolher no meu computador", na coluna da esquerda, para mostrar uma aba, uma janela ou a tela inteira.'; }
    const dv = $('#divisor');
    dv.hidden = !(m.cena === 'lado' && !(S.ajustes.lado && Object.keys(S.ajustes.lado).length));
    if(!dv.hidden) dv.style.left = ((S.ladoCam === 'dir' ? 1 - S.split : S.split) * 100) + '%';
    const lg = $('#logoAg'); lg.hidden = !S.logo; lg.innerHTML = 'Falcon' + (S.materia ? ' <em>·</em> ' + esc(S.materia) : '');
    $('#vazioCena').hidden = m.cena !== 'vazio';
    if(m.cena === 'vazio') $('#vazioCena').textContent = S.sala ? 'Ninguém no palco e nada para mostrar. ' + (so ? 'Quem dirige põe alguém no palco ou escolhe o que mostrar.' : 'Ponha alguém no palco ou escolha o que mostrar.') : 'Nada no quadro: ligue a câmera ou escolha o que mostrar.';
    aplicarEnq();
    nomeCena(m);
    atualizarCartaoCam();
    redesenhar();
    // os módulos à parte (a enquete) sabem onde as câmeras vão ficar, sem esperar a animação
    Extras.aoCena(m.L.filter(function(x){ return x.tipo === 'cam'; }).map(function(k){ return { x: k.x, y: k.y, w: k.w, h: k.h }; }));
    if(animar) setTimeout(function(){ p.classList.remove('sem-anim'); }, 0);
  }
  const iniciais = function(n){ return String(n || '').split(/\s+/).filter(Boolean).slice(0, 2).map(function(x){ return x[0]; }).join('').toUpperCase(); };
  function nomeCena(m){
    m = m || montarCena();
    $('#cenaNome').textContent = (cenas().find(function(c){ return c.id === m.cena; }) || { nome: m.cena === 'vazio' && S.sala ? 'Ninguém no palco' : 'Sem nada no quadro' }).nome
      + (m.cena !== S.cena ? ' (ajustada sozinha)' : m.L.some(function(c){ return c.ajustado; }) ? ' · ajustada à mão' : '');
  }

  // ── a unidade dentro do quadro ──
  const unidFrame = function(){ return $('#unidFrame'); };
  // Na sala, a página da unidade tem a mesma largura para todos (860 px ÷ o tamanho da letra), só ampliada ou reduzida
  // ao tamanho do quadro de cada um: a rolagem e os traços batem em qualquer tela.
  function zoomUnid(){
    const ub = $('#unidBox');
    if(S.sala) return clamp((ub.clientWidth || 860) / 860 * (S.letraUnid || 1), 0.2, 3);
    return S.zoomUnid || clamp((ub.clientWidth || 860) / 860, 0.45, 1.6);
  }
  function ajustarUnid(){
    const fr = unidFrame(), ub = $('#unidBox'); if(!fr || !ub.clientWidth) return;
    const z = zoomUnid();
    fr.style.width = (ub.clientWidth / z) + 'px'; fr.style.height = (ub.clientHeight / z) + 'px'; fr.style.transform = 'scale(' + z + ')';
    redesenhar();
  }
  function carregarUnidade(){
    const ub = $('#unidBox');
    const u = S.unidade;
    S.unidPronta = false; S.secoes = []; S.secAtual = '';
    if(!u || u.modulo == null){ ub.innerHTML = ''; return; }
    const src = 'index.html?embed=estudio#/m/m' + encodeURIComponent(u.modulo) + '/u/u' + encodeURIComponent(u.id);
    // cada unidade abre num quadro novo. Trocar só o endereço deixava a página da unidade anterior no lugar, e ela
    // entendia o endereço novo como um link para fora dela: abria a unidade numa aba nova e o estúdio travava.
    ub.innerHTML = '<iframe id="unidFrame" title="Unidade espelhada"></iframe>';
    _unidWin = null;
    unidFrame().src = src;
    ajustarUnid();
  }
  // a unidade conta as seções e a atual (window.EstudioEmbed, no index.html); cada troca durante a gravação vira capítulo
  let _unidWin = null;
  function vigiarUnidade(){
    const fr = unidFrame(), w = fr && fr.contentWindow;
    let api = null;
    try{ api = w && w.EstudioEmbed; }catch(_){ api = null; }
    if(!api || !api.pronta()){ if(S.unidPronta){ S.unidPronta = false; renderBarra(); } return; }
    if(w !== _unidWin){
      _unidWin = w;
      api.tema(S.temaUnid);
      try{
        w.addEventListener('keydown', teclas, true);
        w.addEventListener('keyup', teclaSolta, true);
        w.addEventListener('scroll', function(){ redesenhar(); if(S.sala) Sala.rolou(w); }, { passive: true });
      }catch(_){}
    }
    S.unidPronta = true;
    if(S.sala && S.sala.rolagem) Sala.aplicarRolagem();
    const ss = api.secoes(), at = api.atual();
    if(JSON.stringify(ss) !== JSON.stringify(S.secoes)){ S.secoes = ss; renderBarra(); if(S.aba === 'secoes') renderPainel(); }
    if(at !== S.secAtual){
      S.secAtual = at;
      if(S.sala) Sala.rolou(w);
      if(gravando()) marcarSecao();
      renderBarra(); if(S.aba !== 'antes') renderPainel(); tpSecao(); redesenhar();
    }
  }
  function marcarSecao(){
    const i = S.secoes.findIndex(function(s){ return s.id === S.secAtual; });
    if(i < 0) return;
    const t = tempo(), ult = S.marcas[S.marcas.length - 1];
    const nome = 'Seção ' + (i + 1) + ' · ' + S.secoes[i].titulo;
    if(ult && ult.tipo === 'secao' && t - ult.t < 3){ ult.titulo = nome; ult.secao = S.secAtual; }   // passou direto: fica a última
    else S.marcas.push({ t: Math.round(t), titulo: nome, tipo: 'secao', secao: S.secAtual });
    if(S.aba === 'marcas') renderPainel();
  }
  function irSecao(d){
    const fr = unidFrame(); let api = null;
    try{ api = fr && fr.contentWindow && fr.contentWindow.EstudioEmbed; }catch(_){}
    if(!api) return;
    if(typeof d === 'number') api.passo(d); else api.ir(d);
  }

  // ── a câmera dentro do quadro: enquadramento (o que a câmera mostra, como reposicionar a capa da unidade) ──
  function aplicarEnq(){
    const q = S.enq, w = $('#enqW'), v = $('#camVideo');
    w.style.transformOrigin = q.x + '% ' + q.y + '%'; w.style.transform = 'scale(' + q.z + ')';
    v.style.objectPosition = (S.espelho ? 100 - q.x : q.x) + '% ' + q.y + '%';
    renderEnqBar();
  }
  function iniciarEnq(){
    if(!ehCamPronta()){ toast('Ligue a câmera para enquadrar.'); return; }
    S.enquadrando = true; usarFerr(null); aplicar(false);
    if(camadaEl('cam').hidden) toast('A câmera não está no quadro nesta cena. O enquadramento vale quando ela voltar.');
  }
  function sairEnq(){ S.enquadrando = false; aplicar(false); salvarEvento(); toast('Enquadramento guardado. Vale em todas as cenas e nas próximas gravações neste computador.'); }
  function renderEnqBar(){
    const el = $('#enqBar');
    if(!S.enquadrando){ el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    const k = montarCena().L.find(function(x){ return x.tipo === 'cam' && x.chave === chaveDe(S.uid); }), q = S.enq;
    let vis = '';
    if(k){
      const at = (k.w * 16) / (k.h * 9), ai = 16 / 9;
      let fw = 1, fh = 1;
      if(at < ai) fw = at / ai; else fh = ai / at;
      fw /= q.z; fh /= q.z;
      const l = (1 - fw) * q.x / 100, t = (1 - fh) * q.y / 100;
      vis = '<div class="visor' + (S.espelho ? ' espelho' : '') + '"><video autoplay muted playsinline id="visorVideo"></video><i style="left:' + (l * 100) + '%;top:' + (t * 100) + '%;width:' + (fw * 100) + '%;height:' + (fh * 100) + '%"></i></div>';
    }
    const jaTinha = $('#visorVideo');
    if(jaTinha && k){ const i = el.querySelector('.visor i'); const tmp = document.createElement('div'); tmp.innerHTML = vis; const ni = tmp.querySelector('i'); if(i && ni) i.setAttribute('style', ni.getAttribute('style')); return; }
    el.innerHTML = vis + '<div class="enq-tx"><b>Enquadrando a sua câmera</b><span>' + (k ? 'Arraste dentro da câmera, no quadro, para mostrar mais de um lado ou esconder algo do cenário. Role, ou use + e −, para aproximar.' : 'A câmera não está no quadro nesta cena.') + '</span></div>'
      + '<div class="enq-acs"><button class="btn btn-sm" type="button" data-enq-z="-1" aria-label="Afastar">−</button><button class="btn btn-sm" type="button" data-enq-z="1" aria-label="Aproximar">+</button><button class="btn btn-sm" type="button" data-enq-centro="1">Centralizar</button><button class="btn btn-sm btn-primary" type="button" data-enq-ok="1">Pronto</button></div>';
    const vv = $('#visorVideo'); if(vv && S.real.cam){ vv.srcObject = fluxoCamera(); vv.play().catch(function(){}); }
  }

  // ═══════════════════════════ MEXER NAS CAMADAS ═══════════════════════════
  // arrastar, trocar de lugar, mudar o tamanho; arrastar a divisória; enquadrar (port da maquete)
  let arr = null;
  function camadaDe(ch){ const m = montarCena(); return { m: m, c: m.L.find(function(x){ return x.chave === ch; }) }; }
  function guias(gx, gy){
    const p = $('#prog'); $$('.guia', p).forEach(function(g){ g.remove(); });
    gx.forEach(function(v){ p.insertAdjacentHTML('beforeend', '<i class="guia v" style="left:' + (v * 100) + '%"></i>'); });
    gy.forEach(function(v){ p.insertAdjacentHTML('beforeend', '<i class="guia h" style="top:' + (v * 100) + '%"></i>'); });
  }
  // ímã: a borda, o meio do quadro e as bordas da outra camada puxam a camada arrastada
  function imantar(a, x, y, w, h){
    const L = montarCena().L, tx = 0.012, ty = tx * 16 / 9, mx = 0.025, my = mx * 16 / 9;
    const cx = [0, mx, 0.5, 1 - mx, 1], cy = [0, my, 0.5, 1 - my, 1];
    L.forEach(function(c){ if(c.chave !== a.ch){ cx.push(c.x, c.x + c.w, c.x + c.w / 2); cy.push(c.y, c.y + c.h, c.y + c.h / 2); } });
    let bx = null, by = null;
    [[x, 0], [x + w / 2, w / 2], [x + w, w]].forEach(function(par){ cx.forEach(function(k){ const d = Math.abs(par[0] - k); if(d < tx && (!bx || d < bx.d)) bx = { d: d, v: k - par[1], g: k }; }); });
    [[y, 0], [y + h / 2, h / 2], [y + h, h]].forEach(function(par){ cy.forEach(function(k){ const d = Math.abs(par[0] - k); if(d < ty && (!by || d < by.d)) by = { d: d, v: k - par[1], g: k }; }); });
    return { x: bx ? clamp(bx.v, 0, 1 - w) : x, y: by ? clamp(by.v, 0, 1 - h) : y, gx: bx ? [bx.g] : [], gy: by ? [by.g] : [] };
  }
  // soltar uma camada em cima da outra troca as duas de lugar
  function marcarTroca(a, e){
    const alvo = document.elementsFromPoint(e.clientX, e.clientY).map(function(el){ return el.closest && el.closest('#prog .camada[data-arrasta="1"]'); }).find(function(el){ return el && el.dataset.chave !== a.ch; });
    const ch = alvo ? alvo.dataset.chave : null;
    if(ch === a.troca) return;
    $$('#prog .alvo-troca').forEach(function(x){ x.classList.remove('alvo-troca'); });
    a.troca = ch;
    if(alvo) alvo.classList.add('alvo-troca');
  }
  function trocar(a){
    const b = montarCena().L.find(function(c){ return c.chave === a.troca; }); if(!b) return;
    const aj = S.ajustes[a.cena] = S.ajustes[a.cena] || {};
    aj[a.ch] = { x: b.x, y: b.y, w: b.w, h: b.h, z: a.z };
    aj[b.chave] = { x: a.f0.x, y: a.f0.y, w: a.f0.w, h: a.f0.h, z: b.z };
    toast(a.ch === 'conteudo' || b.chave === 'conteudo' ? 'A câmera e a apresentação trocaram de lugar.' : 'As duas câmeras trocaram de lugar.');
  }
  // canto: aumenta ou diminui sem mudar o formato; borda: muda só a largura ou só a altura
  function redimensionar(a, e){
    const f0 = a.f0, k = a.k, dx = (e.clientX - a.x0) / a.r.width, dy = (e.clientY - a.y0) / a.r.height;
    const sx = k.indexOf('e') >= 0 ? 1 : k.indexOf('w') >= 0 ? -1 : 0, sy = k.indexOf('s') >= 0 ? 1 : k.indexOf('n') >= 0 ? -1 : 0;
    let w = f0.w, h = f0.h;
    if(sx && sy){
      const ar = f0.h / f0.w, dw = Math.abs(dx) >= Math.abs(dy / ar) ? sx * dx : sy * dy / ar;
      w = clamp(f0.w + dw, 0.06, Math.min(1, 1 / ar)); h = w * ar;
    } else {
      if(sx) w = clamp(f0.w + sx * dx, 0.06, 1);
      if(sy) h = clamp(f0.h + sy * dy, 0.08, 1);
      const prop = (w * 16) / (h * 9);   // largura ÷ altura em pixels: de "em pé" (0,4) a "faixa larga" (3,2)
      if(prop < 0.4){ if(sx) w = h * 9 * 0.4 / 16; else h = w * 16 / (9 * 0.4); }
      if(prop > 3.2){ if(sx) w = h * 9 * 3.2 / 16; else h = w * 16 / (9 * 3.2); }
    }
    return { x: clamp(sx < 0 ? f0.x + f0.w - w : f0.x, 0, 1 - w), y: clamp(sy < 0 ? f0.y + f0.h - h : f0.y, 0, 1 - h), w: w, h: h };
  }
  function selAtual(L){ const ok = L.filter(function(c){ return c.editavel; }); return (ok.find(function(c){ return c.chave === S.sel; }) || ok.find(function(c){ return c.tipo === 'cam'; }) || ok[0] || {}).chave; }
  function escalarSel(nw){   // pelo controle Tamanho e pelas teclas + e −: cresce a partir do centro
    const m = montarCena(), ch = selAtual(m.L), c = m.L.find(function(x){ return x.chave === ch; }); if(!c) return;
    const ar = c.h / c.w, cx = c.x + c.w / 2, cy = c.y + c.h / 2, w = clamp(nw, 0.06, Math.min(1, 1 / ar)), h = w * ar;
    (S.ajustes[m.cena] = S.ajustes[m.cena] || {})[ch] = { x: clamp(cx - w / 2, 0, 1 - w), y: clamp(cy - h / 2, 0, 1 - h), w: w, h: h, z: c.z };
  }
  function ligarArrastar(){
    const p = $('#prog');
    p.addEventListener('pointerdown', function(e){
      if(e.target === lousa || e.target.closest('[data-enq]')) return;
      const r = p.getBoundingClientRect();
      if(S.enquadrando){
        const ce = e.target.closest('.camada[data-local]');
        if(ce){ arr = { tipo: 'enq', x0: e.clientX, y0: e.clientY, q0: Object.assign({}, S.enq), bw: ce.clientWidth, bh: ce.clientHeight }; p.classList.add('mexendo'); e.preventDefault(); }
        return;
      }
      if(!dirige()) return;   // na sala, quem não dirige só olha o quadro
      if(e.target.closest('[data-divisor]')){ arr = { tipo: 'div', r: r }; p.classList.add('mexendo'); e.preventDefault(); return; }
      const lay = e.target.closest('.camada[data-arrasta="1"]'); if(!lay) return;
      const ch = lay.dataset.chave;
      const al = e.target.closest('[data-alca]');
      // a apresentação só se move pela alça Mover e pelos cantos (rolar e clicar na unidade continuam livres)
      if(ch === 'conteudo' && !al && !e.target.closest('[data-mover]')) return;
      const cd = camadaDe(ch), c = cd.c; if(!c) return;
      S.sel = ch; S.zTopo = (S.zTopo || 10) + 1;
      arr = { tipo: al ? 'tam' : 'mov', k: al ? al.dataset.alca : '', ch: ch, cena: cd.m.cena, r: r, x0: e.clientX, y0: e.clientY, f0: { x: c.x, y: c.y, w: c.w, h: c.h }, z: S.zTopo, mexeu: false, troca: null };
      p.classList.add('mexendo'); e.preventDefault();
    });
    window.addEventListener('pointermove', function(e){
      if(!arr) return;
      const r = arr.r;
      if(arr.tipo === 'div'){ const fx = (e.clientX - r.left) / r.width; S.split = clamp(S.ladoCam === 'dir' ? 1 - fx : fx, 0.16, 0.55); aplicar(false); return; }
      if(arr.tipo === 'enq'){
        const q = S.enq;
        q.x = clamp(arr.q0.x - (e.clientX - arr.x0) / arr.bw * 120 / q.z * (S.espelho ? -1 : 1), 0, 100);
        q.y = clamp(arr.q0.y - (e.clientY - arr.y0) / arr.bh * 120 / q.z, 0, 100);
        aplicarEnq(); return;
      }
      if(!arr.mexeu && Math.hypot(e.clientX - arr.x0, e.clientY - arr.y0) < 3) return;
      arr.mexeu = true;
      let n;
      if(arr.tipo === 'tam') n = redimensionar(arr, e);
      else {
        const w = arr.f0.w, h = arr.f0.h;
        const x = clamp(arr.f0.x + (e.clientX - arr.x0) / r.width, 0, 1 - w), y = clamp(arr.f0.y + (e.clientY - arr.y0) / r.height, 0, 1 - h);
        const s = imantar(arr, x, y, w, h);
        n = { x: s.x, y: s.y, w: w, h: h };
        guias(s.gx, s.gy);
        marcarTroca(arr, e);
      }
      (S.ajustes[arr.cena] = S.ajustes[arr.cena] || {})[arr.ch] = { x: n.x, y: n.y, w: n.w, h: n.h, z: arr.z };
      aplicar(false);
    });
    window.addEventListener('pointerup', function(){
      if(!arr) return;
      const a = arr; arr = null;
      p.classList.remove('mexendo'); guias([], []);
      $$('#prog .alvo-troca').forEach(function(x){ x.classList.remove('alvo-troca'); });
      if(a.tipo === 'enq' || a.tipo === 'div'){ salvarEvento(); return; }
      if(a.tipo === 'mov' && a.troca) trocar(a);
      if(a.mexeu){ aplicar(true); renderCenas(); salvarEvento(); }
    });
    p.addEventListener('wheel', function(e){
      if(!S.enquadrando || !e.target.closest('.camada[data-local]')) return;
      e.preventDefault();
      S.enq.z = clamp(S.enq.z + (e.deltaY < 0 ? 0.08 : -0.08), 1, 2.5); aplicarEnq();
    }, { passive: false });
  }

  // ═══════════════════════════ LOUSA ═══════════════════════════
  // apontador com rastro que some, caneta, marca-texto e borracha. Na unidade, os traços ficam presos ao TEXTO (guardados
  // na posição da página da unidade): rolando, eles acompanham; voltando à seção, eles voltam. Na tela compartilhada,
  // presos à área da apresentação; sem apresentação, ao quadro inteiro.
  let mira = null, rastro = [], atual = null, apontando = false, apagando = false, pedidoDesenho = false;
  function redesenhar(){ if(!pedidoDesenho){ pedidoDesenho = true; requestAnimationFrame(function(){ pedidoDesenho = false; desenhar(); }); } }
  function chaveTraco(){ return S.conteudo === 'unidade' ? 'u' + (S.unidade ? S.unidade.id : '') + ':' + (S.secAtual || '') : S.conteudo === 'slides' ? 'sl:' + slUsa() + ':' + S.slide : S.conteudo === 'tela' ? 'tela' : 'cam'; }
  // onde ficam os traços agora (em px do quadro) e como converter
  function areaTraco(){
    const p = $('#prog'), el = camadaEl('conteudo');
    const W = p.clientWidth, H = p.clientHeight;
    if(!S.conteudo) return { tipo: 'norm', ax: 0, ay: 0, aw: W, ah: H };
    if(!el || el.hidden) return null;
    const pr = p.getBoundingClientRect(), r = el.getBoundingClientRect();
    const a = { ax: r.left - pr.left, ay: r.top - pr.top, aw: r.width, ah: r.height };
    if(S.conteudo === 'unidade'){
      const fr = unidFrame(); let w = null;
      try{ w = fr && fr.contentWindow; }catch(_){}
      if(!w || $('#unidBox').hidden) return null;
      return Object.assign(a, { tipo: 'doc', z: zoomUnid(), sx: w.scrollX || 0, sy: w.scrollY || 0 });
    }
    return Object.assign(a, { tipo: 'norm' });
  }
  function paraTraco(px, py, a){ return a.tipo === 'doc' ? [(px - a.ax) / a.z + a.sx, (py - a.ay) / a.z + a.sy] : [(px - a.ax) / a.aw, (py - a.ay) / a.ah]; }
  function doTraco(q, a){ return a.tipo === 'doc' ? [a.ax + (q[0] - a.sx) * a.z, a.ay + (q[1] - a.sy) * a.z] : [a.ax + q[0] * a.aw, a.ay + q[1] * a.ah]; }
  function larguraPx(tr, a){ return a.tipo === 'doc' ? tr.w * a.z : tr.w * a.aw; }
  function desenhar(){
    const prog = $('#prog'); if(!prog || !prog.contains(lousa)) return;
    const W = prog.clientWidth, H = prog.clientHeight, dpr = window.devicePixelRatio || 1;
    if(lousa.width !== Math.round(W * dpr) || lousa.height !== Math.round(H * dpr)){ lousa.width = Math.round(W * dpr); lousa.height = Math.round(H * dpr); }
    const g = lousa.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = 'round'; g.lineJoin = 'round';
    const a = areaTraco();
    if(a){
      g.save(); g.beginPath(); g.rect(a.ax, a.ay, a.aw, a.ah); g.clip();
      (S.tracos[chaveTraco()] || []).concat(atual ? [atual] : []).forEach(function(tr){
        g.globalAlpha = tr.tipo === 'marca' ? 0.34 : 1; g.strokeStyle = tr.cor; g.lineWidth = larguraPx(tr, a);
        g.beginPath();
        tr.pts.forEach(function(q, i){ const pt = doTraco(q, a); if(i) g.lineTo(pt[0], pt[1]); else g.moveTo(pt[0], pt[1]); });
        if(tr.pts.length === 1){ const pt = doTraco(tr.pts[0], a); g.lineTo(pt[0] + 0.1, pt[1]); }
        g.stroke();
      });
      g.restore();
    }
    g.globalAlpha = 1;
    const agora = performance.now(), VIDA = 1100;
    rastro = rastro.filter(function(pt){ return agora - pt.t < VIDA; });
    for(let i = 1; i < rastro.length; i++){
      const p0 = rastro[i - 1], p1 = rastro[i]; if(p1.novo) continue;
      const vida = 1 - (agora - p1.t) / VIDA;
      g.strokeStyle = 'rgba(255,90,74,' + (0.85 * vida).toFixed(3) + ')'; g.lineWidth = Math.max(1, 0.0055 * W * (0.35 + 0.65 * vida));
      g.beginPath(); g.moveTo(p0.x * W, p0.y * H); g.lineTo(p1.x * W, p1.y * H); g.stroke();
    }
    if(S.sala && S.sala.mira && performance.now() - S.sala.mira.t < 1500){   // o apontador de quem dirige, na tela de quem assiste
      const mx = S.sala.mira.p[0] * W, my = S.sala.mira.p[1] * H, mr = Math.max(2.5, 0.004 * W);
      g.shadowColor = 'rgba(255,90,74,.75)'; g.shadowBlur = mr * 3; g.fillStyle = '#ff5a4a';
      g.beginPath(); g.arc(mx, my, mr, 0, Math.PI * 2); g.fill(); g.shadowBlur = 0;
      redesenhar();
    }
    if(mira && S.ferr === 'laser'){
      const x = mira[0] * W, y = mira[1] * H, rr = Math.max(2.5, 0.004 * W);
      g.shadowColor = 'rgba(255,90,74,.75)'; g.shadowBlur = rr * 3; g.fillStyle = '#ff5a4a';
      g.beginPath(); g.arc(x, y, rr, 0, Math.PI * 2); g.fill(); g.shadowBlur = 0;
    }
    if(mira && S.ferr === 'borracha'){ g.strokeStyle = 'rgba(240,236,228,.85)'; g.lineWidth = 1.2; g.beginPath(); g.arc(mira[0] * W, mira[1] * H, 0.018 * W, 0, Math.PI * 2); g.stroke(); }
    if(rastro.length) redesenhar();
  }
  function pontoDe(e){ const r = lousa.getBoundingClientRect(); return [clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1)]; }
  function apagarPerto(p){
    const a = areaTraco(); if(!a) return;
    const W = lousa.clientWidth, H = lousa.clientHeight, raio = 0.018 * W, k = chaveTraco(), px = p[0] * W, py = p[1] * H;
    const antes = S.tracos[k] || [];
    S.tracos[k] = antes.filter(function(tr){ return !tr.pts.some(function(q){ const pt = doTraco(q, a); return Math.hypot(pt[0] - px, pt[1] - py) < raio + larguraPx(tr, a) / 2; }); });
    if(S.tracos[k].length !== antes.length){
      renderFerr();
      if(S.sala) Sala.tracos(k, { del: antes.filter(function(tr){ return S.tracos[k].indexOf(tr) < 0; }).map(function(tr){ return tr.id; }) });
    }
  }
  function ligarLousa(){
    lousa.addEventListener('pointerdown', function(e){
      if(!S.ferr) return;
      e.preventDefault(); try{ lousa.setPointerCapture(e.pointerId); }catch(_){}
      const p = pontoDe(e); mira = p;
      if(S.ferr === 'laser'){ apontando = true; rastro.push({ x: p[0], y: p[1], t: performance.now(), novo: true }); redesenhar(); return; }
      const a = areaTraco();
      if(!a){ toast('Nesta cena a apresentação não está no quadro. O apontador funciona em qualquer cena; para escrever, escolha uma cena com a apresentação.'); return; }
      if(S.ferr === 'borracha'){ apagando = true; apagarPerto(p); }
      else {
        const W = lousa.clientWidth, H = lousa.clientHeight, px = p[0] * W, py = p[1] * H;
        if(px < a.ax || px > a.ax + a.aw || py < a.ay || py > a.ay + a.ah) return;
        const t = S.ferr, c = CORES.find(function(x){ return x.k === S.cor[t]; }) || CORES[0];
        const frac = LARGURAS[t][S.larg[t]];
        atual = { id: Math.random().toString(36).slice(2, 10), tipo: t, cor: c.c, w: a.tipo === 'doc' ? frac * a.aw / a.z : frac, pts: [paraTraco(px, py, a)] };
      }
      redesenhar();
    });
    lousa.addEventListener('pointermove', function(e){
      if(!S.ferr) return;
      const p = pontoDe(e); mira = p;
      if(apontando) rastro.push({ x: p[0], y: p[1], t: performance.now() });
      if(S.sala && S.ferr === 'laser') Sala.mira(p, apontando);
      else if(apagando) apagarPerto(p);
      else if(atual){
        const a = areaTraco();
        if(a){
          const W = lousa.clientWidth, H = lousa.clientHeight;
          const px = clamp(p[0] * W, a.ax, a.ax + a.aw), py = clamp(p[1] * H, a.ay, a.ay + a.ah);
          const q = paraTraco(px, py, a), u = atual.pts[atual.pts.length - 1], ut = doTraco(u, a);
          if(Math.hypot(px - ut[0], py - ut[1]) > 1.5) atual.pts.push(q);
        }
      }
      redesenhar();
    });
    const soltar = function(){
      if(atual){ const k = chaveTraco(); (S.tracos[k] = S.tracos[k] || []).push(atual); if(S.sala) Sala.tracos(k, { add: atual }); atual = null; renderFerr(); }
      apontando = false; apagando = false; redesenhar();
    };
    lousa.addEventListener('pointerup', soltar);
    lousa.addEventListener('pointercancel', soltar);
    lousa.addEventListener('pointerleave', function(){ if(!apontando && !apagando && !atual){ mira = null; redesenhar(); } });
  }
  function hexA(hex, a){ const n = parseInt(hex.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
  function usarFerr(v){
    S.ferr = v || null; mira = null;
    const el = $('#prog'); el.classList.toggle('desenhando', !!S.ferr); el.dataset.ferr = S.ferr || '';
    renderFerr(); redesenhar();
  }

  // ═══════════════════════════ CÂMERA, MICROFONE, TELA E SOM ═══════════════════════════
  let ctxAudio = null, analisador = null, fonteMic = null;
  const buf = new Uint8Array(128), bufOnda = new Uint8Array(256);   // frequências (o volume do medidor) e a onda (o estouro)
  function audio(){
    if(!ctxAudio){ const C = window.AudioContext || window.webkitAudioContext; ctxAudio = new C(); }
    if(ctxAudio.state === 'suspended') ctxAudio.resume().catch(function(){});
    return ctxAudio;
  }
  function nivelMic(){
    if(!analisador || !micAberto()) return 0;
    analisador.getByteFrequencyData(buf);
    return buf.reduce(function(a, b){ return a + b; }, 0) / buf.length;
  }
  // por que a câmera (ou o microfone) não veio: 'chrome' (bloqueado no cadeado do site), 'sistema' (o Mac ou o Windows
  // não deixa o navegador usar), 'pergunta' (a pergunta do Chrome foi fechada sem resposta), 'ocupada' (outro programa
  // está usando) ou 'sem' (não existe no computador)
  async function motivo(e, nome){
    const n = (e && e.name) || '';
    if(n === 'NotFoundError' || n === 'OverconstrainedError') return 'sem';
    if(n === 'NotReadableError' || n === 'AbortError') return 'ocupada';
    if(n !== 'NotAllowedError' && n !== 'SecurityError') return 'sem';
    if(/system/i.test((e && e.message) || '')) return 'sistema';
    try{
      const p = await navigator.permissions.query({ name: nome });
      if(p.state === 'prompt') return 'pergunta';
      if(p.state === 'granted') return 'sistema';   // o Chrome deixa, mas não veio: quem barra é o computador
    }catch(_){}
    return 'chrome';
  }
  const ehMac = function(){ const p = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || ''; return /mac/i.test(p); };
  async function ligarCamera(){
    const q = QUAL[S.qualidade];
    const filtros = !S.audio.musica;
    const pedir = function(comVideo, comAudio){
      return navigator.mediaDevices.getUserMedia({
        video: comVideo ? Object.assign({ width: { ideal: q.w }, height: { ideal: q.h }, frameRate: { ideal: S.fps } }, S.dev.cam ? { deviceId: { ideal: S.dev.cam } } : {}) : false,
        audio: comAudio ? Object.assign({ echoCancellation: filtros && S.audio.eco, noiseSuppression: filtros && S.audio.ruido, autoGainControl: filtros && S.audio.ganho, channelCount: { ideal: 1 }, sampleRate: { ideal: 48000 } }, S.dev.mic ? { deviceId: { ideal: S.dev.mic } } : {}) : false,
      });
    };
    if(S.real.cam) S.real.cam.getTracks().forEach(function(t){ t.stop(); });
    S.real.cam = null;
    // pede os dois juntos (uma pergunta só do Chrome); se falhar, cada um sozinho: o que der certo funciona, e o que
    // falhar diz por quê (Chrome, sistema do computador, outro programa usando, aparelho que não existe)
    let st = null, eCam = null, eMic = null;
    // enquanto o Chrome pergunta (o balão logo abaixo da barra de endereço), o estúdio diz o que fazer em vez de só "Ligando"
    S.pedindo = '';
    try{
      const pc = (await navigator.permissions.query({ name: 'camera' })).state, pm = (await navigator.permissions.query({ name: 'microphone' })).state;
      S.pedindo = pc === 'prompt' && pm === 'prompt' ? 'a câmera e o microfone' : pc === 'prompt' ? 'a câmera' : pm === 'prompt' ? 'o microfone' : '';
    }catch(_){}
    if(S.pedindo){ renderDispositivos(); if(S.aba === 'antes') renderPainel(); }
    try{ st = await pedir(true, true); }
    catch(e){
      let v = null, a = null;
      try{ v = await pedir(true, false); }catch(e2){ eCam = e2; }
      try{ a = await pedir(false, true); }catch(e3){ eMic = e3; }
      if(v || a) st = new MediaStream([].concat(v ? v.getTracks() : [], a ? a.getTracks() : []));
      if(!v && !eCam) eCam = e;
      if(!a && !eMic) eMic = e;
    }
    S.pedindo = '';
    S.bloqueio = { cam: eCam ? await motivo(eCam, 'camera') : '', mic: eMic ? await motivo(eMic, 'microphone') : '' };
    S.permissao = st ? 'ok' : (S.bloqueio.cam === 'sem' && S.bloqueio.mic === 'sem') ? 'sem' : 'negada';
    S.camInfo = '';
    S.real.cam = st;
    if(st){
      st.getAudioTracks().forEach(function(t){ t.enabled = S.mic; });
      st.getVideoTracks().forEach(function(t){ t.enabled = S.camOn; });
      const vt = st.getVideoTracks()[0], cfg = vt && vt.getSettings ? vt.getSettings() : {};
      if(vt){ S.camInfo = (cfg.width ? cfg.width + ' x ' + cfg.height : '') + (cfg.frameRate ? ', ' + Math.round(cfg.frameRate) + ' qps' : ''); S.dev.cam = cfg.deviceId || S.dev.cam; }
      const at = st.getAudioTracks()[0];
      if(at){ S.dev.mic = (at.getSettings().deviceId) || S.dev.mic; }
      usarMic(at);
    }
    if(S.desfoque && st && st.getVideoTracks().length) await aplicarDesfoque();
    else { Desfoque.desligar(); mostrarCamera(); }
    await listarDispositivos();
    aplicar(true); renderFontes(); renderPainel(); renderBarra(); renderCenas();
  }
  // o microfone novo: o medidor de nível e o som da gravação passam a ouvir este
  function usarMic(at){
    if(!at){ analisador = null; return; }
    const c = audio();
    if(fonteMic) try{ fonteMic.disconnect(); }catch(_){}
    analisador = c.createAnalyser(); analisador.fftSize = 256;
    fonteMic = c.createMediaStreamSource(new MediaStream([at]));
    fonteMic.connect(analisador);
    Mixer.trocarMic(at);
  }
  // Trocar a câmera ou o microfone sem desligar o outro: o aparelho novo liga primeiro e só substitui o antigo quando já
  // tem imagem. Antes, a troca desligava os dois e religava, e a gravação ficava com a imagem preta e o som mudo.
  async function trocarAparelho(tipo){
    const st = S.real.cam, cam = tipo === 'cam';
    const velho = st ? (cam ? st.getVideoTracks()[0] : st.getAudioTracks()[0]) : null;
    if(!velho || velho.readyState !== 'live'){ ligarCamera(); return; }
    const id = cam ? S.dev.cam : S.dev.mic;
    if(id && velho.getSettings && velho.getSettings().deviceId === id) return;
    const q = QUAL[S.qualidade], filtros = !S.audio.musica;
    let novo = null;
    try{
      const s2 = await navigator.mediaDevices.getUserMedia(cam
        ? { video: Object.assign({ width: { ideal: q.w }, height: { ideal: q.h }, frameRate: { ideal: S.fps } }, id ? { deviceId: { exact: id } } : {}) }
        : { audio: Object.assign({ echoCancellation: filtros && S.audio.eco, noiseSuppression: filtros && S.audio.ruido, autoGainControl: filtros && S.audio.ganho, channelCount: { ideal: 1 }, sampleRate: { ideal: 48000 } }, id ? { deviceId: { exact: id } } : {}) });
      novo = cam ? s2.getVideoTracks()[0] : s2.getAudioTracks()[0];
    }catch(e){
      S.dev[tipo] = (velho.getSettings && velho.getSettings().deviceId) || S.dev[tipo]; gravarAparelho(); renderDispositivos();
      toast('Não consegui trocar ' + (cam ? 'a câmera' : 'o microfone') + ' (' + ((e && e.message) || e) + '). Continua ' + (cam ? 'a câmera' : 'o microfone') + ' de antes.', true);
      return;
    }
    if(!novo) return;
    if(S.real.cam !== st){ novo.stop(); return; }   // outra troca começou no meio desta
    novo.enabled = cam ? S.camOn : micAberto();
    if(cam) await chegamQuadros(novo);
    if(S.real.cam !== st){ novo.stop(); return; }
    const fica = cam ? st.getAudioTracks() : st.getVideoTracks();
    S.real.cam = new MediaStream(cam ? [novo].concat(fica) : fica.concat([novo]));
    if(cam){
      const cfg = novo.getSettings ? novo.getSettings() : {};
      S.camInfo = (cfg.width ? cfg.width + ' x ' + cfg.height : '') + (cfg.frameRate ? ', ' + Math.round(cfg.frameRate) + ' qps' : '');
      S.dev.cam = cfg.deviceId || S.dev.cam;
      if(S.desfoque) await aplicarDesfoque(); else mostrarCamera();
    } else {
      S.dev.mic = (novo.getSettings && novo.getSettings().deviceId) || S.dev.mic;
      usarMic(novo);
    }
    velho.stop();
    gravarAparelho();
    await listarDispositivos();
    aplicar(true); renderFontes(); renderPainel(); renderBarra(); renderCenas();
  }
  let _disps = { cams: [], mics: [] };
  async function listarDispositivos(){
    try{
      const l = await navigator.mediaDevices.enumerateDevices();
      _disps = { cams: l.filter(function(d){ return d.kind === 'videoinput'; }), mics: l.filter(function(d){ return d.kind === 'audioinput'; }) };
    }catch(_){ _disps = { cams: [], mics: [] }; }
    renderDispositivos();
  }
  async function telaReal(){
    if(S.sala){ Sala.compartilhar(); return; }   // na sala, a tela vai pela sala (todos veem; quem grava, grava)
    try{
      const surf = S.telaTipo === 'aba' ? 'browser' : S.telaTipo === 'janela' ? 'window' : 'monitor';
      const st = await navigator.mediaDevices.getDisplayMedia({ video: { displaySurface: surf, frameRate: S.fps }, audio: S.telaAudio, systemAudio: S.telaAudio ? 'include' : 'exclude', surfaceSwitching: 'include', selfBrowserSurface: 'exclude' });
      if(S.real.tela){ Mixer.tirar(S.real.tela); S.real.tela.getTracks().forEach(function(t){ t.stop(); }); }
      S.real.tela = st; S.conteudo = 'tela';
      const v = $('#telaVideo'); v.srcObject = st; v.play().catch(function(){});
      st.getVideoTracks()[0].addEventListener('ended', function(){
        if(S.real.tela !== st) return;
        Mixer.tirar(st); S.real.tela = null; aplicar(true); renderFontes(); toast('Você parou de compartilhar a tela.');
      });
      if(gravando()) Mixer.por(st);
      toast('Compartilhando' + (st.getAudioTracks().length ? ' com som.' : ' sem som (o navegador não mandou o áudio desta escolha).'));
      aplicar(true); renderFontes(); renderCenas(); salvarEvento();
    }catch(e){
      if(e && e.name === 'NotAllowedError') return;   // cancelou a escolha
      toast('O compartilhamento não abriu: ' + ((e && e.message) || e), true);
    }
  }
  // o som da gravação: microfone + tela compartilhada + som da própria aba (um vídeo tocando na unidade, por exemplo)
  // (as fontes entram numa soma; a soma vai para a faixa de som do gravador do Chrome, a reserva, e para o "ouvido" do
  // gravador numa faixa separada)
  // Na sala (fase 2), o som da aba fica de fora (ele levaria as vozes de quem está fora do palco): entram o meu microfone
  // (só se eu estiver no palco), a voz de cada pessoa do palco e o som da tela compartilhada; quem sobe ou desce do palco
  // no meio da gravação entra ou sai do som na hora (Mixer.sala).
  const Mixer = (function(){
    let destino = null, soma = null, ligados = new Map(), micAtual = null, salaLig = new Map();
    function por(st){
      if(!soma || !st || ligados.has(st)) return;
      const at = st.getAudioTracks().filter(function(t){ return t.readyState === 'live'; });
      if(!at.length) return;
      const f = audio().createMediaStreamSource(new MediaStream(at)); f.connect(soma); ligados.set(st, f);
    }
    function tirar(st){ const f = ligados.get(st); if(f){ try{ f.disconnect(); }catch(_){} ligados.delete(st); } }
    function micSt(){ const st = new MediaStream([micAtual]); st._mic = true; return st; }
    const M = {
      iniciar: function(aba){
        destino = audio().createMediaStreamDestination();
        soma = audio().createGain(); soma.connect(destino);
        ligados = new Map(); salaLig = new Map();
        if(S.sala) M.sala();
        else { if(micAtual) por(micSt()); por(S.real.tela); por(aba); }
        return destino.stream.getAudioTracks()[0];
      },
      trocarMic: function(track){
        micAtual = track;
        if(!destino) return;
        if(S.sala){ M.sala(); return; }
        Array.from(ligados.keys()).forEach(function(st){ if(st._mic) tirar(st); });
        por(micSt());
      },
      // as fontes da sala, por nome (eu, a voz de cada pessoa do palco, a tela): entra o que falta, sai o que sobrou
      sala: function(){
        if(!soma || !S.sala) return;
        const quer = Sala.fontesDeSom(micAtual), nomes = new Set(quer.map(function(f){ return f.chave; }));
        salaLig.forEach(function(x, ch){
          const q = quer.find(function(f){ return f.chave === ch; });
          if(!nomes.has(ch) || !q || q.track !== x.track || x.track.readyState !== 'live'){ try{ x.no.disconnect(); }catch(_){} salaLig.delete(ch); }
        });
        quer.forEach(function(f){
          if(salaLig.has(f.chave) || !f.track || f.track.readyState !== 'live') return;
          const no = audio().createMediaStreamSource(new MediaStream([f.track])); no.connect(soma);
          salaLig.set(f.chave, { track: f.track, no: no });
        });
      },
      fontesSala: function(){ return Array.from(salaLig.keys()); },
      por: por, tirar: tirar,
      no: function(){ return soma; },
      parar: function(){
        ligados.forEach(function(f){ try{ f.disconnect(); }catch(_){} }); ligados = new Map();
        salaLig.forEach(function(x){ try{ x.no.disconnect(); }catch(_){} }); salaLig = new Map();
        try{ if(soma) soma.disconnect(); }catch(_){} soma = null; destino = null;
      },
    };
    return M;
  })();

  // ═══════════════════════════ RELÓGIO (timer ou cronômetro, só para quem grava) ═══════════════════════════
  // Fica no alto do estúdio e na janelinha do teleprompter, os dois fora do quadro: nunca entra no vídeo. Cronômetro
  // sobe de 0:00; timer desce da duração escolhida, fica âmbar no último minuto e, no zero, vermelho, contando o tempo
  // extra (+1:20). Sem som (entraria na gravação). Começa quando você manda (Iniciar, Pausar, Zerar) ou junto com a
  // gravação (começa depois do 3, 2, 1, pausa com Pausar, para com Parar; cada gravação começa do zero). Fica guardado
  // no evento (estado.rel) com a hora do computador: recarregar a página não perde a conta.
  const Relogio = (function(){
    const PADRAO = { ligado: false, tipo: 'crono', min: 30, modo: 'livre', rodando: false, desde: 0, acum: 0 };
    const DURACOES = [5, 10, 15, 20, 30, 45, 60];
    let ultTxt = '', ultCls = '';
    const R = function(){ return S.rel; };
    function decorrido(){ const r = R(); return (r.acum || 0) + (r.rodando ? Math.max(0, Date.now() - r.desde) : 0); }
    function leitura(){
      const r = R(), ms = decorrido();
      if(r.tipo !== 'timer') return { txt: fmt(ms / 1000), cls: '' };
      const resta = r.min * 60000 - ms;
      if(resta > 0) return { txt: fmt(Math.ceil(resta / 1000)), cls: resta <= 60000 ? 'ambar' : '' };
      return { txt: '+' + fmt(Math.floor(-resta / 1000)), cls: 'verm' };
    }
    const quemVe = function(){ return S.sala ? 'quem dirige e a equipe veem' : 'só você vê'; };
    function rotulo(){ const r = R(); return (r.tipo === 'timer' ? 'Timer de ' + r.min + ' min' : 'Cronômetro') + (r.modo === 'gravacao' ? ', junto com a gravação' : '') + ' · ' + quemVe(); }
    // o número (a cada 1/4 de segundo: só o texto e a cor mudam)
    function tique(){
      const r = R(); if(!r || !r.ligado) return;
      const l = leitura();
      if(l.txt === ultTxt && l.cls === ultCls) return;
      ultTxt = l.txt; ultCls = l.cls;
      const t = $('#relTxt'); if(t) t.textContent = l.txt;
      const el = $('#relogio'); if(el){ el.classList.toggle('ambar', l.cls === 'ambar'); el.classList.toggle('verm', l.cls === 'verm'); }
      const raiz = tpRaiz(), tp = raiz && raiz.querySelector('[data-relogio]');
      if(tp){ tp.textContent = l.txt; tp.className = 'tp-rel ' + l.cls; }
    }
    // a pílula no alto: o número, Iniciar/Pausar e Zerar (junto com a gravação, quem manda é a gravação)
    function pintar(){
      const r = R(), el = $('#relogio'), bt = $('#relBt');
      if(bt) bt.classList.toggle('on', !!r.ligado);
      if(!el) return;
      el.hidden = !r.ligado;
      ultTxt = ''; ultCls = '';
      if(r.ligado){
        el.classList.toggle('rodando', !!r.rodando);
        $('#relTempo').title = rotulo() + (dirige() ? '. Clique para mudar.' : '.');
        // a equipe só vê: Iniciar, Pausar e Zerar são de quem dirige
        const livre = r.modo !== 'gravacao' && dirige();
        $('#relPlay').hidden = !livre; $('#relZerar').hidden = !livre;
        $('#relPlay').innerHTML = r.rodando ? IC.pausa : IC.play;
        $('#relPlay').setAttribute('aria-label', r.rodando ? 'Pausar o relógio' : 'Iniciar o relógio');
        $('#relPlay').title = r.rodando ? 'Pausar o relógio' : (decorrido() > 0 ? 'Continuar' : 'Iniciar');
      }
      tique();
    }
    function mudou(){ pintar(); if(S.tp.aberto) renderTP(); salvarEvento(); }
    function abrir(){
      const r = R();
      if(!r.ligado){ r.ligado = true; mudou(); }
      const b = function(grupo, v, txt, on){ return '<button type="button" class="' + (on ? 'on' : '') + '" data-v="' + v + '">' + txt + '</button>'; };
      const outro = DURACOES.indexOf(r.min) < 0;
      janela('<span class="lab">Relógio · ' + quemVe() + '</span><h2>Timer ou cronômetro</h2><p class="sub">Fica no alto do estúdio e na janelinha do teleprompter. Nunca entra no vídeo.</p>'
        + '<div class="field"><label>Tipo</label><div class="seg" data-grupo="relTipo">' + b('relTipo', 'crono', 'Cronômetro · sobe', r.tipo !== 'timer') + b('relTipo', 'timer', 'Timer · desce', r.tipo === 'timer') + '</div></div>'
        + (r.tipo === 'timer' ? '<div class="field"><label>Duração</label><div class="seg" data-grupo="relMin">' + DURACOES.map(function(m){ return b('relMin', m, m + ' min', r.min === m); }).join('') + '</div>'
          + '<div class="rel-outro"><label for="relOutro">Outra duração</label><input class="inp" id="relOutro" type="number" min="1" max="600" step="1" inputmode="numeric" value="' + (outro ? r.min : '') + '" placeholder="minutos"><span>min</span></div>'
          + '<p class="dica">No último minuto, o relógio fica âmbar; no zero, vermelho, e passa a contar o tempo extra.</p></div>' : '')
        + '<div class="field"><label>Quando começa</label><div class="seg" data-grupo="relModo">' + b('relModo', 'livre', 'Quando eu mandar', r.modo !== 'gravacao') + b('relModo', 'gravacao', 'Junto com a gravação', r.modo === 'gravacao') + '</div>'
        + '<p class="dica">' + (r.modo === 'gravacao' ? 'Começa quando a gravação começa (depois do 3, 2, 1), pausa com Pausar e para com Parar. Cada gravação nova começa do zero.' : 'Iniciar, Pausar e Zerar quando quiser, gravando ou não.') + '</p></div>'
        + '<div class="jan-pe"><button class="btn" type="button" data-acao="relDesligar">Desligar o relógio</button><span class="esp"></span>'
        + (r.modo !== 'gravacao' ? '<button class="btn" type="button" data-acao="relZerar">Zerar</button><button class="btn btn-primary" type="button" data-acao="relPlay">' + (r.rodando ? 'Pausar' : (decorrido() > 0 ? 'Continuar' : 'Iniciar')) + '</button>' : '<button class="btn btn-primary" type="button" data-fechar="1">Pronto</button>') + '</div>');
    }
    const aberto = function(){ return !!$('#janelas [data-grupo="relTipo"]'); };
    function play(){ const r = R(); if(r.rodando){ r.acum = decorrido(); r.rodando = false; } else { r.desde = Date.now(); r.rodando = true; } mudou(); if(aberto()) abrir(); }
    function zerar(){ const r = R(); r.acum = 0; r.rodando = false; r.desde = 0; mudou(); if(aberto()) abrir(); }
    return {
      // ao abrir o estúdio: o que veio do evento, conferido (junto com a gravação, nada está gravando agora)
      carregar: function(){
        const r = Object.assign({}, PADRAO, (S.rel && typeof S.rel === 'object') ? S.rel : {});
        if(r.tipo !== 'timer') r.tipo = 'crono';
        if(r.modo !== 'gravacao') r.modo = 'livre';
        r.min = Math.min(600, Math.max(1, Math.round(Number(r.min) || 30)));
        r.acum = Math.max(0, Number(r.acum) || 0); r.desde = Number(r.desde) || 0; r.rodando = !!r.rodando && r.desde > 0; r.ligado = !!r.ligado;
        if(r.modo === 'gravacao'){ r.rodando = false; r.acum = 0; }
        S.rel = r;
        pintar();
        setInterval(tique, 250);
      },
      abrir: abrir, play: play, zerar: zerar,
      desligar: function(){ const r = R(); r.ligado = false; r.rodando = false; r.acum = 0; r.desde = 0; mudou(); fechar(); },
      grupo: function(g, v){
        const r = R();
        if(g === 'relTipo') r.tipo = v === 'timer' ? 'timer' : 'crono';
        else if(g === 'relMin') r.min = Number(v) || 30;
        else if(g === 'relModo'){
          const antes = r.modo;
          r.modo = v === 'gravacao' ? 'gravacao' : 'livre';
          // trocou quem manda: o relógio recomeça do zero (passou a andar junto com a gravação no meio de uma: pega o tempo dela)
          if(r.modo !== antes){ r.acum = 0; r.desde = Date.now(); r.rodando = false; }
          if(r.modo === 'gravacao' && gravando()){ r.acum = tempo() * 1000; r.rodando = S.rec === 'gravando'; }
        }
        mudou(); abrir();
      },
      minutos: function(v){ const n = Math.round(Number(v)); if(!(n >= 1)) return; R().min = Math.min(600, n); mudou(); $$('#janelas [data-grupo="relMin"] button').forEach(function(x){ x.classList.toggle('on', Number(x.dataset.v) === R().min); }); },
      gravacao: function(o){
        const r = R(); if(!r || !r.ligado || r.modo !== 'gravacao') return;
        if(o === 'comecou'){ r.acum = 0; r.desde = Date.now(); r.rodando = true; }
        else if(o === 'retomou'){ if(!r.rodando){ r.desde = Date.now(); r.rodando = true; } }
        else if(o === 'pausou' || o === 'parou'){ if(r.rodando){ r.acum = decorrido(); r.rodando = false; } }
        mudou();
      },
      htmlTP: function(){ return R() && R().ligado ? '<span class="tp-rel" data-relogio></span>' : ''; },
      // na sala: o relógio de quem dirige chegou (Sala.receberQuadro)
      atualizar: function(){ pintar(); if(S.tp.aberto) renderTP(); },
      pintarTP: function(){ ultTxt = ''; tique(); },
    };
  })();

  // ═══════════════════════════ GRAVAR ═══════════════════════════
  const Grav = { aba: null, guarda: null, faixa: false, rec: null, chave: null, gravId: null, seq: 0, mime: '', ext: '', w: 0, h: 0, relogio: null, modo: '', vigiaPag: null, pag: null, vigiaCam: null, cam: null };
  function escolherMime(){
    const L = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    const t = L.find(function(x){ return window.MediaRecorder && MediaRecorder.isTypeSupported(x); }) || '';
    return { tipo: t, base: /mp4/.test(t) ? 'video/mp4' : 'video/webm', ext: /mp4/.test(t) ? 'mp4' : 'webm' };
  }
  // os quadros chegam? (a captura do elemento só manda imagem quando o quadro pode ser capturado sozinho)
  function chegamQuadros(track){
    return new Promise(function(ok){
      const v = document.createElement('video');
      v.muted = true; v.playsInline = true;
      v.style.cssText = 'position:fixed;left:-20px;top:0;width:2px;height:2px;opacity:0;pointer-events:none';
      document.body.appendChild(v);
      let feito = false;
      const fim = function(r){ if(feito) return; feito = true; try{ v.srcObject = null; v.remove(); }catch(_){} ok(r); };
      v.srcObject = new MediaStream([track]);
      v.play().catch(function(){});
      if(v.requestVideoFrameCallback) v.requestVideoFrameCallback(function(){ fim(v.videoWidth > 0); });
      setTimeout(function(){ fim(v.videoWidth > 0); }, 2500);
    });
  }
  async function pegarAba(){
    const st = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: S.fps }, audio: true, preferCurrentTab: true, selfBrowserSurface: 'include', surfaceSwitching: 'exclude', systemAudio: 'exclude', monitorTypeSurfaces: 'exclude' });
    const vt = st.getVideoTracks()[0];
    const parar = function(){ st.getTracks().forEach(function(t){ t.stop(); }); };
    let modo = '';
    if(window.RestrictionTarget && vt.restrictTo){
      try{
        await vt.restrictTo(await window.RestrictionTarget.fromElement($('#prog')));
        modo = 'elemento';
        if(!(await chegamQuadros(vt))){ await vt.restrictTo(null); modo = ''; }
      }catch(_){ modo = ''; }
    }
    if(!modo && window.CropTarget && vt.cropTo){
      try{ await vt.cropTo(await window.CropTarget.fromElement($('#prog'))); modo = 'recorte'; }catch(_){ modo = ''; }
    }
    if(!modo){ parar(); throw new Error('outra-aba'); }
    Grav.modo = modo;
    // o vídeo sai no tamanho escolhido nas configurações (1080p = 1920 x 1080): numa tela de alta resolução o quadro
    // passa disso e o Chrome reduz; com o quadro menor que isso na tela, sai do tamanho do quadro (o Chrome não aumenta)
    const q = QUAL[S.qualidade];
    try{ await vt.applyConstraints({ width: { max: q.w }, height: { max: q.h }, frameRate: { max: S.fps } }); }catch(_){}
    return st;
  }
  // A CAPTURA DA ABA É UMA SÓ (06/12): a gravação e o Quadro da sala (o vídeo do quadro para quem entrou pelo link)
  // usam a mesma captura; quem chega depois aproveita a que já está ligada, sem o Chrome perguntar de novo. Cada um
  // recebe a sua cópia (o tamanho, a fluidez e o fim de cada uma não mexem na outra) e a captura só para quando
  // ninguém mais usa, ou quando alguém clica em "Parar de compartilhar", na barra do Chrome (aí todas as cópias acabam).
  const Captura = (function(){
    let st = null;
    const usos = new Map();   // quem → a cópia que usa
    const parar = function(m){ m.getTracks().forEach(function(t){ t.stop(); }); };
    const viva = function(){ return !!(st && st.getVideoTracks().some(function(t){ return t.readyState === 'live'; })); };
    return {
      viva: viva,
      pegar: async function(quem){
        if(!viva()){
          usos.forEach(parar); usos.clear();
          if(st) parar(st);
          st = null;
          st = await pegarAba();
        }
        if(usos.has(quem)) parar(usos.get(quem));
        const copia = new MediaStream(st.getTracks().map(function(t){ return t.clone(); }));
        usos.set(quem, copia);
        return copia;
      },
      soltar: function(quem){
        const c = usos.get(quem);
        if(c){ parar(c); usos.delete(quem); }
        if(!usos.size && st){ parar(st); st = null; }
      },
    };
  })();
  // O GRAVADOR NUMA FAIXA SEPARADA (estudio-gravador.js, 03/12): o gravador do Chrome recebe cada imagem pelo fio
  // principal da página, o mesmo da unidade, dos painéis, do desfoque e do teleprompter; com esse fio ocupado por um
  // instante, o Chrome jogava imagens fora e o vídeo travava. Aqui a imagem e o som vão da captura direto para um Worker,
  // que codifica (H.264 + AAC) e monta o MP4 em pedaços. Devolve um objeto com a mesma cara do MediaRecorder (start,
  // pause, resume, stop, state, ondataavailable, onstop, onerror), ou null se este Chrome não tiver o que ela precisa.
  function codecH264(w, h, fps){
    // o nível do H.264 pelo tamanho e pela velocidade da imagem (blocos de 16 x 16 por quadro e por segundo)
    const qb = Math.ceil(w / 16) * Math.ceil(h / 16), qs = qb * fps;
    const N = [['1f', 3600, 108000], ['20', 5120, 216000], ['28', 8192, 245760], ['2a', 8704, 522240], ['32', 22080, 589824], ['33', 36864, 983040], ['34', 36864, 2073600]];
    const n = N.find(function(x){ return qb <= x[1] && qs <= x[2]; }) || N[N.length - 1];
    return 'avc1.6400' + n[0];
  }
  // O "ouvido" da gravação: um AudioWorklet pega a soma do som no próprio fio do áudio e manda blocos de 2048 amostras
  // direto para a faixa do gravador, por uma MessagePort, sem passar pela página. (O MediaStreamTrackProcessor do som
  // entrega pelo fio da página: com ela ocupada, o som da gravação sumia. Medido em 03/12.)
  const OUVIDO = [
    'class EstudioOuvido extends AudioWorkletProcessor {',
    '  constructor(){ super(); this.porta = null; this.buf = null; this.n = 0; this.ini = 0; this.vivo = true;',
    '    this.port.onmessage = (e) => { const d = e.data || {}; if(d.porta) this.porta = d.porta; if(d.parar){ this.vivo = false; try{ if(this.porta) this.porta.close(); }catch(_){} this.porta = null; } }; }',
    '  process(entradas){',
    '    if(!this.porta) return this.vivo;',
    '    const I = entradas[0] || [], B = 2048, t = (I[0] && I[0].length) || 128;',
    '    if(!this.buf){ this.buf = new Float32Array(2 * B); this.n = 0; this.ini = currentFrame; }',
    '    for(let c = 0; c < 2; c++){ const x = I[Math.min(c, I.length - 1)]; if(x) this.buf.set(x.subarray(0, Math.min(t, B - this.n)), c * B + this.n); }',
    '    this.n += t;',
    '    if(this.n >= B){ this.porta.postMessage({ quadro: this.ini, n: B, dados: this.buf }, [this.buf.buffer]); this.buf = null; }',
    '    return this.vivo;',
    '  }',
    '}',
    "registerProcessor('estudio-ouvido', EstudioOuvido);",
  ].join('\n');
  let _ouvidoP = null;
  function carregarOuvido(){
    if(!_ouvidoP){
      const url = URL.createObjectURL(new Blob([OUVIDO], { type: 'text/javascript' }));
      _ouvidoP = audio().audioWorklet.addModule(url).finally(function(){ URL.revokeObjectURL(url); });
      _ouvidoP.catch(function(){ _ouvidoP = null; });
    }
    return _ouvidoP;
  }
  const faixaPossivel = function(){ return !!(window.Worker && window.MediaStreamTrackProcessor && window.VideoEncoder && window.AudioEncoder && window.OffscreenCanvas && window.VideoFrame && window.AudioData && window.AudioWorkletNode); };
  // O COMPRESSOR AQUECIDO (03/12, v3 da faixa): o compressor de vídeo do Mac "esfria" depois de um tempo parado, e a 1ª
  // partida fria é lenta (2 s com o computador parado; no estúdio, com câmera e captura, de 3 a 16 s) e engasga a câmera
  // enquanto pega (no 2º teste do dono, os primeiros 5 s saíram com a câmera parada e o do Mac nem pegou, então gravou o
  // do processador, que não aguentou a rolagem). Quente, pega em 0,05 a 0,25 s e a câmera nem percebe. Por isso a faixa
  // do gravador abre JÁ AO ABRIR O ESTÚDIO, aquece o compressor com imagens de teste e fica esperando o Gravar; depois de
  // cada gravação, e quando a qualidade muda, abre outra. Se ela não aquecer, ao gravar abre uma nova (o jeito da v2).
  const Forno = { w: null, chave: '', estado: '', compressor: '', ms: 0 };
  const chaveForno = function(q){ return q.w + 'x' + q.h + '@' + S.fps + ':' + q.vbps; };
  function largarForno(){ if(Forno.w){ try{ Forno.w.terminate(); }catch(_){} } Forno.w = null; Forno.estado = ''; Forno.compressor = ''; Forno.ms = 0; }
  function aquecerCompressor(){
    if(!faixaPossivel() || gravando() || S.rec === 'contando') return;
    const q = QUAL[S.qualidade], chave = chaveForno(q);
    if(Forno.w && Forno.chave === chave) return;
    largarForno();
    let w;
    try{ w = new Worker('estudio-gravador.js?v=3'); }catch(_){ return; }
    Forno.w = w; Forno.chave = chave; Forno.estado = 'aquecendo';
    w.onmessage = function(ev){
      const m = ev.data || {};
      if(Forno.w !== w) return;
      if(m.tipo === 'quente'){ Forno.estado = 'quente'; Forno.compressor = m.compressor || ''; Forno.ms = m.ms || 0; console.info('[estúdio] compressor aquecido: ' + Forno.compressor + ' em ' + Forno.ms + ' ms'); }
      else if(m.tipo === 'frio'){ console.warn('[estúdio] o compressor não aqueceu:', m.msg); largarForno(); }
    };
    w.onerror = function(){ if(Forno.w === w) largarForno(); };
    w.postMessage({ tipo: 'aquecer', W: q.w, H: q.h, fps: S.fps, vbps: q.vbps, codec: codecH264(q.w, q.h, S.fps) });
  }
  // a gravação leva a faixa aquecida (se for da mesma qualidade); o forno fica vazio até ela acabar
  function tirarDoForno(q){
    if(!Forno.w || Forno.chave !== chaveForno(q)){ largarForno(); return null; }
    const r = { w: Forno.w, estado: Forno.estado, compressor: Forno.compressor, ms: Forno.ms };
    Forno.w = null; Forno.estado = '';
    return r;
  }
  async function criarGravadorFaixa(vt, somNo, q){
    if(!faixaPossivel()) return null;
    let w = null, ouvido = null;
    const largar = function(){
      try{ if(w) w.terminate(); }catch(_){} w = null;
      if(ouvido){ try{ ouvido.port.postMessage({ parar: true }); }catch(_){} try{ if(somNo) somNo.disconnect(ouvido); }catch(_){} ouvido = null; }
    };
    const rec = { state: 'inactive', mimeType: 'video/mp4', faixa: true, ondataavailable: null, onstop: null, onerror: null, estat: null };
    let fechado = false, prazo = 0, responder = null;
    const fila = [];   // o começo do arquivo (o cabeçalho) sai antes do start(): fica aqui até o gravador ter para onde mandar
    const fechar = function(){
      if(fechado) return; fechado = true; clearTimeout(prazo);
      while(fila.length && rec.ondataavailable) rec.ondataavailable({ data: fila.shift() });
      rec.state = 'inactive'; largar();
      if(rec.onstop) rec.onstop();
      setTimeout(aquecerCompressor, 1500);   // a próxima gravação já encontra o compressor quente
    };
    try{
      const forno = tirarDoForno(q);
      w = forno ? forno.w : new Worker('estudio-gravador.js?v=3');
      rec.forno = forno ? (forno.estado === 'quente' ? 'quente (' + forno.compressor + ', ' + forno.ms + ' ms)' : 'aquecendo') : 'sem forno';
      const pv = new window.MediaStreamTrackProcessor({ track: vt, maxBufferSize: 4 });
      let canal = null;
      if(somNo){
        await carregarOuvido();
        ouvido = new AudioWorkletNode(audio(), 'estudio-ouvido', { numberOfInputs: 1, numberOfOutputs: 0, channelCount: 2, channelCountMode: 'explicit', channelInterpretation: 'speakers' });
        canal = new MessageChannel();
        ouvido.port.postMessage({ porta: canal.port1 }, [canal.port1]);
        somNo.connect(ouvido);
      }
      // a faixa só diz "pronto" quando o compressor de vídeo já devolveu imagem: aquecido ao abrir, na hora; senão, até
      // 3 s o do Mac + 3 s o do processador
      const resposta = new Promise(function(ok){ responder = ok; setTimeout(function(){ ok({ tipo: 'falhou', msg: 'a faixa não respondeu' }); }, 12000); });
      w.onmessage = function(ev){
        const m = ev.data || {};
        if(m.tipo === 'pronto' || m.tipo === 'falhou') responder(m);
        else if(m.tipo === 'dados'){ const b = new Blob([m.buf], { type: 'video/mp4' }); if(rec.state !== 'inactive' && rec.ondataavailable && !fila.length) rec.ondataavailable({ data: b }); else fila.push(b); }
        else if(m.tipo === 'erro'){ console.warn('[estúdio] gravador', m.msg); if(rec.onerror) rec.onerror({ error: { message: m.msg } }); }
        else if(m.tipo === 'fim'){
          rec.estat = m.estat;
          const x = m.estat || {};
          console.info('[estúdio] gravação: ' + JSON.stringify({ compressor: x.compressor, aquecimentoMs: x.aquecimentoMs, aquecidoAoAbrir: x.aquecidoAoAbrir, esperaNaHoraMs: x.esperaNaHoraMs, quadros: x.quadros, repetidos: x.repetidos, descartados: x.descartados, maiorBuracoMs: x.maiorBuracoMs, segundosAbaixoDe20: x.segundosAbaixoDe20, faixaPreta: x.faixaPreta, erro: x.erro }));
          fechar();
        }
      };
      w.onerror = function(e){
        responder({ tipo: 'falhou', msg: (e && e.message) || 'a faixa parou' });
        if(rec.state !== 'inactive'){ if(rec.onerror) rec.onerror({ error: { message: 'a faixa do gravador parou' } }); fechar(); }
      };
      const sr = audio().sampleRate;
      w.postMessage({ tipo: 'preparar', video: pv.readable, somPorta: canal ? canal.port2 : null, W: q.w, H: q.h, fps: S.fps, vbps: q.vbps, codec: codecH264(q.w, q.h, S.fps), abps: 128000, sr: sr, canais: 2 },
        [pv.readable].concat(canal ? [canal.port2] : []));
      const r = await resposta;
      if(r.tipo !== 'pronto'){ console.warn('[estúdio] gravador numa faixa separada não abriu; vai o do Chrome:', r.msg); largar(); return null; }
      rec.compressor = r.compressor || '';
    }catch(e){ console.warn('[estúdio] gravador numa faixa separada não abriu; vai o do Chrome:', e); largar(); return null; }
    const despejar = function(){ while(fila.length && rec.ondataavailable) rec.ondataavailable({ data: fila.shift() }); };
    rec.start = function(){ if(rec.state !== 'inactive' || fechado) return; rec.state = 'recording'; despejar(); w.postMessage({ tipo: 'comecar' }); };
    rec.pause = function(){ if(rec.state === 'recording'){ rec.state = 'paused'; w.postMessage({ tipo: 'pausar' }); } };
    rec.resume = function(){ if(rec.state === 'paused'){ rec.state = 'recording'; w.postMessage({ tipo: 'retomar' }); } };
    // parar: a faixa esvazia os codificadores, fecha o arquivo e manda o último pedaço; se não responder em 20 s,
    // fecha assim mesmo (o que já chegou fica)
    rec.stop = function(){ if(fechado || rec.state === 'inactive') return; rec.state = 'inactive'; w.postMessage({ tipo: 'parar' }); prazo = setTimeout(fechar, 20000); };
    rec.abandonar = function(){ fechado = true; rec.state = 'inactive'; largar(); setTimeout(aquecerCompressor, 1500); };   // antes de começar (o banco recusou)
    return rec;
  }
  // O GUARDA (reserva, só quando a faixa separada não abre): toda imagem da captura sai no mesmo tamanho (o da qualidade escolhida) antes de chegar ao gravador.
  // Sem ele, qualquer mudança de tamanho do quadro na tela (a coluna rolando, Ampliar, a janela, o zoom) fazia o Chrome
  // recriar o codificador no meio do arquivo, e o MP4 guarda só os parâmetros do primeiro: o vídeo parava de tocar no
  // Mac e a imagem saía deslocada. Toda imagem é redesenhada, mesmo as que já chegam no tamanho certo: misturar imagens
  // que passam direto com imagens redesenhadas mistura dois relógios, e o gravador perde pedaços do vídeo.
  function criarGuarda(vt, W, H){
    if(!window.MediaStreamTrackProcessor || !window.MediaStreamTrackGenerator || !window.OffscreenCanvas || !window.VideoFrame) return null;
    let proc, gen;
    try{ proc = new window.MediaStreamTrackProcessor({ track: vt, maxBufferSize: 30 }); gen = new window.MediaStreamTrackGenerator({ kind: 'video' }); }catch(_){ return null; }
    const rd = proc.readable.getReader(), wr = gen.writable.getWriter();
    const cv = new OffscreenCanvas(W, H), g = cv.getContext('2d', { alpha: false });
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
    const forma = W / H;
    let ativo = true, foraDesde = 0;
    (async function(){
      try{
        for(;;){
          const x = await rd.read(); if(x.done || !ativo){ if(x.value) x.value.close(); break; }
          const f = x.value, fw = f.displayWidth, fh = f.displayHeight, ts = f.timestamp;
          if(fw && fh && Math.abs((fw / fh) / forma - 1) <= 0.02){ foraDesde = 0; g.drawImage(f, 0, 0, W, H); }
          else {
            // chegou noutra forma (o quadro saiu um pouco da tela ou está mudando de tamanho): até 1 s, a gravação
            // segura a última imagem boa; se passar disso, a imagem entra inteira, com faixas pretas, nunca esticada
            if(!foraDesde) foraDesde = performance.now();
            if(performance.now() - foraDesde < 1000 || !fw || !fh){ f.close(); continue; }
            const e = Math.min(W / fw, H / fh), w = fw * e, h = fh * e;
            g.fillRect(0, 0, W, H); g.drawImage(f, (W - w) / 2, (H - h) / 2, w, h);
          }
          f.close();
          const o = new window.VideoFrame(cv, { timestamp: ts });
          try{ await wr.write(o); }catch(_){ try{ o.close(); }catch(__){} break; }
        }
      }catch(_){}
      try{ wr.releaseLock(); }catch(_){}
    })();
    return { track: gen, parar: function(){ ativo = false; try{ rd.cancel(); }catch(_){} try{ gen.stop(); }catch(_){} } };
  }
  function carimbo(){ const d = new Date(), z = function(n){ return String(n).padStart(2, '0'); }; return d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()) + '-' + z(d.getHours()) + z(d.getMinutes()) + z(d.getSeconds()); }
  async function contagem(){
    S.rec = 'contando'; renderTopo(); renderBarra();
    for(const n of [3, 2, 1]){
      $('#prog').insertAdjacentHTML('beforeend', '<div class="contagem">' + n + '</div>');
      await espera(750);
      const c = $('#prog .contagem'); if(c) c.remove();
    }
  }
  async function gravar(){
    if(S.rec === 'contando') return;
    if(gravando()){ parar(); return; }
    let m = escolherMime();
    if(!m.tipo || !navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia){ toast('Este navegador não grava o quadro. Use o Google Chrome ou o Microsoft Edge no computador.', true); return; }
    if(S.sala){ const nao = Sala.naoPodeGravar(); if(nao){ toast(nao, true); return; } }
    if(montarCena().cena === 'vazio'){ toast(S.sala ? 'O quadro está vazio: ponha alguém no palco ou escolha o que mostrar.' : 'O quadro está vazio: ligue a câmera ou escolha o que mostrar.', true); return; }
    usarFerr(S.ferr === 'laser' ? 'laser' : S.ferr);
    let aba;
    try{ aba = await Captura.pegar('grav'); }
    catch(e){
      if(e && e.name === 'NotAllowedError'){ toast('Para gravar, o Chrome precisa da sua permissão para gravar esta aba. Clique em Gravar de novo e escolha Permitir.'); return; }
      if(e && e.message === 'outra-aba'){ toast('Escolha ESTA aba (Estúdio · Falcon) na janela do Chrome: o estúdio grava o quadro desta página.', true); return; }
      toast('A gravação não começou: ' + ((e && e.message) || e), true); return;
    }
    Grav.aba = aba;
    const vt = aba.getVideoTracks()[0], semSomAba = !aba.getAudioTracks().length;
    vt.addEventListener('ended', function(){ if(gravando() && Grav.aba === aba) parar('O Chrome parou de gravar a aba (alguém clicou em "Parar de compartilhar"). O que foi gravado até aqui está salvo.'); });
    const q = QUAL[S.qualidade];
    const somTrack = Mixer.iniciar(aba);
    const desistir = function(msg){ pararGuarda(); Mixer.parar(); Captura.soltar('grav'); Grav.aba = null; S.rec = 'parado'; renderTopo(); renderBarra(); toast(msg, true); };
    // 1º o gravador numa faixa separada (a página ocupada não tira imagem do vídeo); se este Chrome não tiver o que ela
    // precisa, o gravador do próprio Chrome com o guarda (o jeito de antes). Ele se prepara DURANTE a contagem e só fica
    // pronto quando o compressor de vídeo já devolveu imagem: a gravação nunca começa congelada (03/12: no teste do
    // dono, o compressor levou 16 s para soltar a 1ª imagem e o começo saiu parado, só com a voz).
    S.rec = 'contando'; renderTopo(); renderBarra();
    let preparado = false;
    const pRec = criarGravadorFaixa(vt, Mixer.no(), q).then(function(r){ preparado = true; return r; });
    if(S.contagem) await contagem();
    if(!preparado) $('#prog').insertAdjacentHTML('beforeend', '<div class="contagem prep">Preparando o gravador…</div>');
    let rec = await pRec, guarda = null;
    const avisoPrep = $('#prog .contagem.prep'); if(avisoPrep) avisoPrep.remove();
    if(rec) m = { tipo: 'video/mp4', base: 'video/mp4', ext: 'mp4' };
    else {
      guarda = criarGuarda(vt, q.w, q.h);
      try{ rec = new MediaRecorder(new MediaStream([guarda ? guarda.track : vt].concat(somTrack ? [somTrack] : [])), { mimeType: m.tipo, videoBitsPerSecond: q.vbps, audioBitsPerSecond: 128000 }); }
      catch(e){ Grav.guarda = guarda; desistir('O gravador do navegador não abriu: ' + e.message); return; }
    }
    Grav.guarda = guarda; Grav.faixa = !!rec.faixa;
    const caminho = S.uid + '/' + S.ev.id + '-' + carimbo() + '.' + m.ext;
    const set = vt.getSettings ? vt.getSettings() : {};
    const pr = $('#prog').getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    // o vídeo sai sempre no tamanho escolhido (1080p = 1920 x 1080); só sem faixa e sem guarda, no tamanho do quadro na tela
    const fixo = Grav.faixa || !!guarda;
    Grav.w = fixo ? q.w : Math.round(set.width || pr.width * dpr); Grav.h = fixo ? q.h : Math.round(set.height || pr.height * dpr);
    const ins = await conteudo().from('estudio_gravacoes').insert({
      evento_id: S.ev.id, titulo: S.ev.titulo, descricao: S.ev.descricao || null, subject_id: S.ev.subject_id, unit_id: S.unidade ? S.unidade.id : null,
      caminho: caminho, mime: m.base, situacao: 'gravando', largura: Grav.w, altura: Grav.h, criado_por: S.uid,
    }).select('id').single();
    if(ins.error){ if(rec.abandonar) rec.abandonar(); desistir('Não consegui começar a gravação no banco: ' + ins.error.message); return; }
    Grav.gravId = ins.data.id; Grav.chave = caminho; Grav.seq = 0; Grav.mime = m.base; Grav.ext = m.ext;
    await Envio.comecar({ chave: caminho, uid: S.uid, gravId: Grav.gravId, caminho: caminho, mime: m.base, titulo: S.ev.titulo, criado: Date.now() });
    const chave = caminho;
    rec.ondataavailable = function(e){ if(e.data && e.data.size) Envio.pedaco(chave, Grav.seq++, e.data); };
    // parou sozinha (o Chrome parou de compartilhar, a faixa caiu): a tela volta para "parado" antes de salvar
    rec.onstop = function(){ if(gravando() && Grav.chave === chave) marcarParado(); finalizar(chave); };
    rec.onerror = function(e){ toast('O gravador parou: ' + ((e && e.error && e.error.message) || 'erro'), true); parar(); };
    rec.start(1000);
    Grav.rec = rec;
    S.rec = 'gravando'; S.tempoBase = 0; S.tempoDesde = performance.now(); S.marcas = []; S.tracosNaGravacao = true;
    Relogio.gravacao('comecou'); Extras.aoGravar('comecou');
    vigiarPagina(); vigiarCamera();
    if(S.conteudo === 'unidade' && S.secAtual) marcarSecao();
    else if(S.conteudo === 'slides' && nSlides()) marcarSlide();
    clearInterval(Grav.relogio);
    Grav.relogio = setInterval(renderTopo, 500);
    marcarGravando();
    renderTopo(); renderBarra(); renderPainel(); renderFontes(); renderDispositivos();
    if(S.sala){ toast('Gravando. Entram o quadro e o som de quem está no palco; a sala inteira vê o aviso de gravação.'); return; }
    toast('Gravando' + (Grav.modo === 'recorte' ? (tpJan ? ' (o que ficar por cima do quadro também entra)' : ' (o que ficar por cima do quadro, como o teleprompter, também entra: deixe-o fora do quadro)') : '') + '.'
      + (semSomAba && !S.sala ? ' Atenção: o Chrome não mandou o som desta aba, então o som da unidade (vídeos e áudios) não entra. Para entrar, pare, clique em Gravar de novo e deixe ligada a opção de compartilhar o áudio da guia.' : ''), semSomAba);
  }
  function pausar(){
    if(!Grav.rec) return;
    if(S.rec === 'gravando'){ S.tempoBase = tempo(); S.rec = 'pausado'; try{ Grav.rec.pause(); }catch(_){} Relogio.gravacao('pausou'); Extras.aoGravar('pausou'); }
    else if(S.rec === 'pausado'){ S.tempoDesde = performance.now(); S.rec = 'gravando'; try{ Grav.rec.resume(); }catch(_){} Relogio.gravacao('retomou'); Extras.aoGravar('retomou'); }
    marcarGravando();
    renderTopo(); renderBarra();
  }
  // A CAIXA-PRETA (SQL 209): como a gravação saiu, guardado junto dela, para o próximo teste dizer onde a imagem cai.
  // A página mede só as próprias travas (o maior tempo sem conseguir rodar nada); o resto vem da faixa do gravador.
  function vigiarPagina(){
    clearInterval(Grav.vigiaPag);
    const P = Grav.pag = { maiorTravaMs: 0, travasAcimaDe200ms: 0 };
    let ult = performance.now();
    Grav.vigiaPag = setInterval(function(){
      const n = performance.now(), trava = n - ult - 100; ult = n;
      if(S.rec === 'pausado') return;
      if(trava > P.maiorTravaMs) P.maiorTravaMs = Math.round(trava);
      if(trava > 200) P.travasAcimaDe200ms++;
    }, 100);
  }
  // A câmera na página: quantas imagens dela aparecem por segundo de gravação e a maior parada (só enquanto ela está no
  // quadro). No 2º teste do dono a câmera ficou 5 s parada NA PÁGINA, sem ninguém saber; daqui em diante isso fica medido.
  function vigiarCamera(){
    clearInterval(Grav.vigiaCam);
    const C = Grav.cam = { qps: [], maiorParadaMs: 0, paradasAcimaDe500ms: 0 };
    let el = null, ult = 0, ger = 0;   // ger: cada vez que a câmera reaparece, uma contagem nova (a velha para sozinha)
    const conta = function(v, gv){
      return function(agora){
        if(gv !== ger || !Grav.vigiaCam) return;
        if(S.rec === 'gravando'){
          const s = Math.floor(tempo()); while(C.qps.length <= s) C.qps.push(0); C.qps[s]++;
          if(ult){ const p = agora - ult; if(p > C.maiorParadaMs) C.maiorParadaMs = Math.round(p); if(p > 500) C.paradasAcimaDe500ms++; }
          ult = agora;
        } else ult = 0;
        v.requestVideoFrameCallback(conta(v, gv));
      };
    };
    Grav.vigiaCam = setInterval(function(){
      const v = $('#camVideo'), aparece = !!(v && v.srcObject && v.getClientRects().length);
      if(!aparece){ if(el){ el = null; ger++; } ult = 0; return; }
      if(v !== el && v.requestVideoFrameCallback){ el = v; ult = 0; ger++; v.requestVideoFrameCallback(conta(v, ger)); }
    }, 250);
  }
  function caixaPreta(rec){
    clearInterval(Grav.vigiaPag); Grav.vigiaPag = null;
    clearInterval(Grav.vigiaCam); Grav.vigiaCam = null;
    const ch = (navigator.userAgent.match(/Chrome\/(\d+)/) || [])[1] || '';
    return Object.assign({ versao: 3, gravador: rec && rec.faixa ? 'faixa' : (Grav.guarda ? 'chrome+guarda' : 'chrome'), qualidade: S.qualidade, qps: S.fps,
      captura: Grav.modo || '', desfoque: !!S.desfoque, chrome: ch, pagina: Grav.pag || null, camera: Grav.cam || null, forno: (rec && rec.forno) || '',
      sala: S.sala ? Sala.diagnostico() : null },
      rec && rec.estat ? { faixa: rec.estat } : {});
  }
  // gravando: a moldura de FORA do quadro fica vermelha e pulsa (em pausa, âmbar e parada) e os botões de mexer nas
  // camadas somem; nada disso fica dentro do quadro, então nada disso entra na gravação
  function marcarGravando(){
    if(S.sala) Sala.anunciarGravacao();
    const g = gravando(), m = $('#progMoldura');
    $('#prog').classList.toggle('gravando', g);
    if(m){ m.classList.toggle('gravando', S.rec === 'gravando'); m.classList.toggle('pausado', S.rec === 'pausado'); }
  }
  function pararGuarda(){ if(Grav.guarda){ Grav.guarda.parar(); Grav.guarda = null; } }
  let _motivoParada = '';
  function marcarParado(){
    S.tempoBase = tempo(); S.rec = 'parado';
    clearInterval(Grav.relogio);
    Relogio.gravacao('parou'); Extras.aoGravar('parou');
    marcarGravando();
    renderTopo(); renderBarra(); renderFontes(); renderDispositivos();
  }
  function parar(motivo){
    if(!Grav.rec) return;
    _motivoParada = motivo || '';
    const r = Grav.rec;
    marcarParado();
    try{ if(r.state !== 'inactive') r.stop(); }catch(_){ finalizar(Grav.chave); }
  }
  let _finalizado = {};
  async function finalizar(chave){
    if(_finalizado[chave]) return; _finalizado[chave] = true;
    const dur = Math.round(S.tempoBase), gravId = Grav.gravId;
    const diag = caixaPreta(Grav.rec);
    Grav.rec = null;
    pararGuarda();
    if(Grav.aba){ Captura.soltar('grav'); Grav.aba = null; }
    Mixer.parar();
    const caps = S.marcas.map(function(m){ return { t: m.t, titulo: m.titulo, tipo: m.tipo }; });
    await Envio.terminar(chave, { duracao: dur });
    const info = Envio.info(chave);
    if(!info && Envio.apagada(chave)){ toast('Esta gravação foi apagada no painel enquanto gravava. Ela parou, e nada dela ficou no servidor.', true); return; }
    if(!info){ toast('A gravação saiu vazia e não foi guardada.', true); await conteudo().from('estudio_gravacoes').delete().eq('id', gravId); return; }
    await conteudo().from('estudio_gravacoes').update({ situacao: info.pronto ? 'pronta' : 'enviando', duracao_seg: dur, tamanho: info.total, capitulos: caps }).eq('id', gravId);
    conteudo().from('estudio_gravacoes').update({ diagnostico: diag }).eq('id', gravId).then(function(r){ if(r.error) console.warn('[estúdio] caixa-preta não foi guardada:', r.error.message); });
    if(_motivoParada) toast(_motivoParada, true);
    abrirSalvar(chave, gravId, dur);
  }

  // ── salvar: título, descrição, unidade e capítulos; o envio segue por trás ──
  async function abrirSalvar(chave, gravId, dur){
    Envio.usar(chave, true);
    let url = '';
    const blob = await Envio.blobLocal(chave);
    if(blob) url = URL.createObjectURL(blob);
    const us = await unidadesDaMateria();
    const opUn = '<option value="">Sem unidade por enquanto</option>' + (us || []).map(function(u){ return '<option value="' + esc(u.id) + '"' + (S.unidade && String(S.unidade.id) === String(u.id) ? ' selected' : '') + '>' + esc((u.numero ? 'Unidade ' + u.numero + ' · ' : '') + u.titulo) + '</option>'; }).join('');
    janela('<span class="lab">Gravação terminada · ' + fmt(dur) + '</span><h2>Salvar a gravação</h2>'
      + '<div class="player">' + (url ? '<video controls playsinline src="' + url + '"></video>' : '<div class="unid-msg">A prévia não abriu, mas a gravação está guardada.</div>') + '</div>'
      + '<div id="salvarEnvio"></div>'
      + '<div class="field"><label for="gTitulo">Título</label><input class="inp" id="gTitulo" maxlength="200" value="' + esc(S.ev.titulo || '') + '"></div>'
      + '<div class="field"><label for="gDesc">Descrição</label><textarea class="inp" id="gDesc">' + esc(S.ev.descricao || '') + '</textarea></div>'
      + '<div class="field"><label for="gUnid">Em qual unidade fica</label><select class="inp" id="gUnid">' + opUn + '</select></div>'
      + '<div class="field"><label>Capítulos (' + S.marcas.length + ')</label><div id="gCaps">' + capitulosHTML(true) + '</div>'
      + (S.marcas.length ? '' : '<p class="dica">Sem capítulos: com a unidade no quadro, cada troca de seção vira um; a tecla M marca outro momento.</p>') + '</div>'
      + '<div class="jan-pe">' + (url ? '<a class="btn btn-sm" href="' + url + '" download="estudio-falcon-' + esc(chave.split('/').pop()) + '">Baixar a cópia deste computador</a>' : '') + '<span class="esp"></span>'
      + '<button class="btn btn-danger" type="button" data-acao="descartar">Descartar</button><button class="btn btn-primary" type="button" data-acao="salvar">Salvar</button></div>', true,
      function(){ Envio.usar(chave, false); if(url) setTimeout(function(){ URL.revokeObjectURL(url); }, 1000); });
    const j = $('#janelas .janela'); j.dataset.chave = chave; j.dataset.grav = gravId;
    renderEnvio();
  }
  async function salvarDados(){
    const j = $('#janelas .janela'); if(!j) return;
    const gravId = Number(j.dataset.grav);
    const titulo = ($('#gTitulo').value || '').trim().slice(0, 200) || S.ev.titulo || 'Gravação sem título';
    const caps = S.marcas.map(function(m){ return { t: m.t, titulo: m.titulo, tipo: m.tipo }; });
    const un = $('#gUnid').value;
    const r = await conteudo().from('estudio_gravacoes').update({ titulo: titulo, descricao: ($('#gDesc').value || '').trim() || null, unit_id: un ? Number(un) : null, capitulos: caps }).eq('id', gravId);
    if(r.error){ toast('Não salvou: ' + r.error.message, true); return; }
    fechar();
    toast(Envio.ocupado() ? 'Salva. O envio continua: deixe esta aba aberta até aparecer "Enviado" no alto.' : 'Salva. Ela já está na lista de gravações do painel.');
  }

  // ═══════════════════════════ TELEPROMPTER ═══════════════════════════
  // O roteiro, só você vê. Abre numa janelinha à parte (Document Picture-in-Picture), que fica por cima de todas as
  // janelas: o professor a arrasta para logo abaixo da câmera, mesmo acima da barra do Chrome, e ela nunca entra na
  // gravação (a gravação é só esta aba). Sem essa janela no navegador, o teleprompter fica por cima da página.
  // Com os slides no quadro e "Nota de cada slide" ligado, ele mostra só a nota do slide no ar e troca junto com o slide.
  let tpUlt = 0, tpArr = null, tpJan = null, tpAvisou = false;
  function tpRaiz(){ return tpJan ? tpJan.document.getElementById('tp') : $('#tp'); }
  function tpTxtEl(){ const r = tpRaiz(); return r ? r.querySelector('#tpTxt') : null; }
  function tpPorSlide(){ return !!S.tp.porSlide && S.conteudo === 'slides' && nSlides() > 0; }
  function tpMostrar(depois){
    S.tp.aberto = true;
    const pronto = function(){ renderTP(); renderBarra(); if(depois) depois(); };
    if(tpJan || !window.documentPictureInPicture){ pronto(); return; }
    // precisa de um clique do professor (todos os caminhos até aqui são cliques ou teclas)
    window.documentPictureInPicture.requestWindow({ width: 620, height: 250 }).then(function(w){
      montarTPJanela(w);
      pronto();
      if(!tpAvisou){ tpAvisou = true; toast('O teleprompter abriu numa janelinha por cima de tudo. Arraste-a pela barra de cima para logo abaixo da câmera. Ela nunca entra na gravação.'); }
    }, function(e){
      console.warn('[estúdio] janela do teleprompter', e);
      pronto();   // sem a janela, fica por cima da página
    });
  }
  function montarTPJanela(w){
    const d = w.document;
    d.title = 'Teleprompter';
    d.documentElement.setAttribute('data-theme', document.documentElement.getAttribute('data-theme') || 'dark');
    document.querySelectorAll('link[rel="stylesheet"], style').forEach(function(n){ const c = n.cloneNode(true); if(n.tagName === 'LINK') c.href = n.href; d.head.appendChild(c); });
    d.body.className = 'tp-pip';
    d.body.innerHTML = '<div class="tp" id="tp"></div>';
    d.addEventListener('click', function(e){ const b = e.target.closest('[data-tp]'); if(b) tpAcao(b.dataset.tp); });
    // as teclas do estúdio (setas, P, M, R…) valem com o foco na janelinha
    w.addEventListener('keydown', teclas, true);
    w.addEventListener('keyup', teclaSolta, true);
    w.addEventListener('pagehide', function(){
      if(tpJan !== w) return;
      tpJan = null; S.tp.aberto = false; S.tp.rodando = false;
      renderTP(); renderBarra();
    });
    tpJan = w;
    $('#tp').hidden = true;
  }
  function fecharTPJanela(){ if(!tpJan) return; const w = tpJan; tpJan = null; try{ w.close(); }catch(_){} }
  function renderTP(){
    const t = S.tp, pag = $('#tp');
    if(!t.aberto){ pag.hidden = true; fecharTPJanela(); return; }
    let el = pag;
    if(tpJan){ pag.hidden = true; el = tpRaiz(); }
    else {
      el.classList.toggle('livre', t.x != null);
      el.style.left = t.x != null ? t.x + 'px' : ''; el.style.top = t.y != null ? t.y + 'px' : '';
    }
    el.hidden = false;
    const porSlide = tpPorSlide();
    const linhas = String(porSlide ? (S.notas || {})['sl:' + slUsa() + ':' + S.slide] || '' : t.texto || '').split('\n').filter(function(l){ return l.trim(); });
    const vazio = porSlide ? '<p class="tp-vazio">Este slide não tem nota. Escreva na aba Notas, à direita.</p>' : '<p>Clique em Editar e escreva o seu roteiro. Uma ideia por linha.</p>';
    el.innerHTML = '<div class="tp-cab"' + (tpJan ? '' : ' data-tp-arrasta="1"') + '><span class="lab">' + (porSlide ? 'Nota do slide ' + (S.slide + 1) + ' de ' + nSlides() : 'Teleprompter · só você vê') + '</span>' + Relogio.htmlTP() + '<span class="tp-acs">'
      + '<button type="button" data-tp="menos" title="Mais devagar" aria-label="Mais devagar">−</button><span class="tp-vel">' + num(t.vel, 1) + 'x</span><button type="button" data-tp="mais" title="Mais rápido" aria-label="Mais rápido">+</button>'
      + '<button type="button" data-tp="letraMenos" title="Letra menor">A−</button><button type="button" data-tp="letraMais" title="Letra maior">A+</button>'
      + '<button type="button" data-tp="voz" class="' + (t.voz ? 'on' : '') + '" title="Rola enquanto você fala e para quando você para">Seguir a voz</button>'
      + '<button type="button" data-tp="editar">Editar</button><button type="button" data-tp="fechar" aria-label="Fechar o teleprompter">' + IC.x + '</button></span></div>'
      + '<div class="tp-vis"><div class="tp-txt" id="tpTxt" style="font-size:' + (1.5 * t.tam) + 'rem">' + (linhas.length ? linhas.map(function(l){ return '<p>' + esc(l) + '</p>'; }).join('') : vazio) + '</div><i class="tp-marca"></i></div>'
      + '<button class="tp-play" type="button" data-tp="play">' + (t.rodando ? IC.pausa + 'Pausar' : IC.play + (t.pos > 0 ? 'Continuar' : 'Começar')) + '</button>';
    tpPos();
    Relogio.pintarTP();
  }
  function tpPos(){ const t = S.tp, x = tpTxtEl(); if(x) x.style.transform = 'translateY(' + (-t.pos) + 'px)' + (t.espelho ? ' scaleX(-1)' : ''); }
  function tpLaco(agora){
    const t = S.tp, dt = Math.min(0.1, (agora - (tpUlt || agora)) / 1000); tpUlt = agora;
    if(t.aberto && t.rodando && (!t.voz || nivelMic() > 18)){
      t.pos += t.vel * 26 * dt * t.tam;
      const x = tpTxtEl();
      // no fim do texto, para; com a nota de cada slide, só espera ali: a nota do próximo slide já começa andando
      if(x && t.pos > x.scrollHeight - 90){ t.pos = Math.max(0, x.scrollHeight - 90); if(!tpPorSlide()){ t.rodando = false; renderTP(); } }
      tpPos();
    }
    requestAnimationFrame(tpLaco);
  }
  // "Acompanhar a seção": ao trocar de seção, o texto pula para o trecho que começa com "Seção N" ou com o título dela
  function tpSecao(){
    const t = S.tp; if(!t.aberto) return;
    if(tpPorSlide()){ t.pos = 0; renderTP(); return; }   // a nota do slide novo, do começo
    if(!t.secao) return;
    const it = itemAtual(); if(!it || it.i < 0) return;
    const tit = (it.nome === 'Slide' ? tituloSlide(it.i) : (S.secoes[it.i].titulo || '')).toLowerCase();
    const rot = new RegExp('^' + it.nome.toLowerCase() + ' ' + (it.i + 1) + '(?!\\d)');
    const alvo = Array.from(tpRaiz().querySelectorAll('#tpTxt p')).find(function(p){ const tx = p.textContent.trim().toLowerCase(); return rot.test(tx) || (tit && tx.indexOf(tit) === 0); });
    if(alvo){ t.pos = Math.max(0, alvo.offsetTop - 50); tpPos(); }
  }
  function tpAcao(k){
    const t = S.tp;
    if(k === 'abrir'){ tpMostrar(); return; }
    else if(k === 'fechar'){ t.aberto = false; t.rodando = false; }
    else if(k === 'play') t.rodando = !t.rodando;
    else if(k === 'menos') t.vel = Math.max(0.4, +(t.vel - 0.2).toFixed(1));
    else if(k === 'mais') t.vel = Math.min(3, +(t.vel + 0.2).toFixed(1));
    else if(k === 'letraMenos') t.tam = Math.max(0.7, +(t.tam - 0.1).toFixed(1));
    else if(k === 'letraMais') t.tam = Math.min(1.8, +(t.tam + 0.1).toFixed(1));
    else if(k === 'voz'){ t.voz = !t.voz; if(t.voz) t.rodando = true; toast(t.voz ? 'Seguindo a sua voz: o texto anda enquanto você fala e para quando você para.' : 'O texto anda sozinho, na velocidade escolhida.'); }
    else if(k === 'editar'){ abrirTPEditor(); return; }
    renderTP(); renderBarra(); gravarAparelho();
  }
  function abrirTPEditor(){
    const t = S.tp;
    janela('<span class="lab">Teleprompter</span><h2>O seu roteiro</h2><p class="sub">Só você vê, e ele nunca entra na gravação. Uma ideia por linha deixa a leitura mais natural. Fica guardado neste evento.</p>'
      + (S.conteudo === 'slides' ? '<div class="tog' + (t.porSlide ? ' on' : '') + '" data-tp-tog="porSlide"><span>Nota de cada slide<small>Com os slides no quadro, o teleprompter mostra só a nota do slide no ar (escrita na aba Notas) e troca junto com o slide. Desligado, mostra o roteiro abaixo.</small></span><span class="tg"></span></div>' : '')
      + '<div class="field"><label for="tpTexto">Texto</label><textarea class="inp" id="tpTexto" style="min-height:220px">' + esc(t.texto) + '</textarea></div>'
      + '<div class="sl-acs" style="margin-bottom:.8rem"><button class="btn btn-sm" type="button" data-acao="tpNotasEd">Usar as notas desta aula</button>'
      + (S.conteudo === 'slides' && nSlides() ? '<button class="btn btn-sm" type="button" data-acao="tpSecoes">Pôr os títulos dos slides</button>' : S.secoes.length ? '<button class="btn btn-sm" type="button" data-acao="tpSecoes">Pôr os títulos das seções</button>' : '') + '</div>'
      + '<div class="tog' + (t.secao ? ' on' : '') + '" data-tp-tog="secao"><span>Acompanhar a seção ou o slide<small>Ao trocar de seção ou de slide, o texto pula para a linha que começa com "Seção N" (ou "Slide N") ou com o título</small></span><span class="tg"></span></div>'
      + '<div class="tog' + (t.espelho ? ' on' : '') + '" data-tp-tog="espelho"><span>Espelhar<small>Para quem usa um vidro de teleprompter na frente da câmera</small></span><span class="tg"></span></div>'
      + '<div class="jan-pe"><button class="btn" type="button" data-fechar="1">Cancelar</button><button class="btn btn-primary" type="button" data-acao="tpSalvar">Salvar e abrir</button></div>');
  }
  function ligarTP(){
    document.addEventListener('pointerdown', function(e){
      const c = e.target.closest('[data-tp-arrasta]'); if(!c || e.target.closest('button')) return;
      const r = $('#tp').getBoundingClientRect();
      tpArr = { dx: e.clientX - r.left, dy: e.clientY - r.top }; e.preventDefault();
    });
    window.addEventListener('pointermove', function(e){ if(!tpArr) return; const t = S.tp, el = $('#tp'); t.x = clamp(e.clientX - tpArr.dx, 0, innerWidth - el.offsetWidth); t.y = clamp(e.clientY - tpArr.dy, 0, innerHeight - 60); el.classList.add('livre'); el.style.left = t.x + 'px'; el.style.top = t.y + 'px'; });
    window.addEventListener('pointerup', function(){ tpArr = null; });
    requestAnimationFrame(tpLaco);
  }

  // ═══════════════════════════ AULA EM SLIDES ═══════════════════════════
  // Duas origens: um PDF (o PowerPoint, o Keynote e o Google Slides salvam assim), guardado no balde do Estúdio na pasta
  // do professor, ou slides escritos aqui (rótulo, título e itens), desenhados no estilo da Falcon. O leitor de PDF é o
  // mesmo do painel (PDF.js 3.11), carregado só quando precisa. Cada troca de slide durante a gravação vira capítulo.
  const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
  let pdfDoc = null, pdfCaminho = '', pdfTarefa = null, slVez = 0, _pdfjsP = null, _slEd = null, _slAssin = '';
  // o que o quadro está mostrando agora: quando muda, o slide é redesenhado
  function slAssinatura(){ return slUsa() + '|' + (Number(S.slide) || 0) + '|' + (slUsa() === 'pdf' ? pdfCaminho : ''); }
  function slLista(){ return (S.slides && Array.isArray(S.slides.lista)) ? S.slides.lista : []; }
  function slUsa(){
    const x = S.slides || {}, temPdf = !!(x.pdf && x.pdf.caminho), temEsc = slLista().length > 0;
    if(x.usar === 'pdf' && temPdf) return 'pdf';
    if(x.usar === 'escritos' && temEsc) return 'escritos';
    return temPdf ? 'pdf' : temEsc ? 'escritos' : '';
  }
  function nSlides(){ const u = slUsa(); return u === 'pdf' ? ((pdfDoc && pdfCaminho === S.slides.pdf.caminho) ? pdfDoc.numPages : (S.slides.pdf.paginas || 0)) : u === 'escritos' ? slLista().length : 0; }
  function tituloSlide(i){ if(slUsa() !== 'escritos') return ''; const x = slLista()[i]; return x ? String(x.h || '').replace(/\*/g, '').trim() : ''; }
  const realce = function(t){ return esc(t).replace(/\*([^*]+)\*/g, '<em>$1</em>'); };   // *palavra* sai em dourado
  function pdfjs(){
    if(window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if(_pdfjsP) return _pdfjsP;
    _pdfjsP = new Promise(function(ok, falha){
      const sc = document.createElement('script');
      sc.src = PDFJS + 'pdf.min.js';
      sc.onload = function(){
        if(!window.pdfjsLib){ _pdfjsP = null; falha(new Error('o leitor de PDF não abriu')); return; }
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js';
        ok(window.pdfjsLib);
      };
      sc.onerror = function(){ _pdfjsP = null; falha(new Error('não consegui carregar o leitor de PDF (sem internet?)')); };
      document.head.appendChild(sc);
    });
    return _pdfjsP;
  }
  async function abrirPdf(dados){
    const lib = await pdfjs();
    const doc = await lib.getDocument({ data: dados }).promise;
    if(pdfDoc && pdfDoc !== doc){ try{ pdfDoc.destroy(); }catch(_){} }
    pdfDoc = doc;
    return doc;
  }
  // o PDF guardado no evento: baixa do balde e abre (uma vez por estúdio aberto)
  function carregarPdfSalvo(){
    const pd = S.slides && S.slides.pdf;
    if(!pd || !pd.caminho || (pdfDoc && pdfCaminho === pd.caminho)) return Promise.resolve();
    if(pdfTarefa) return pdfTarefa;
    S.pdfCarregando = true; aplicar(false);
    pdfTarefa = (async function(){
      try{
        const r = await sb.storage.from(BALDE).download(pd.caminho);
        if(r.error) throw r.error;
        await abrirPdf(await r.data.arrayBuffer());
        pdfCaminho = pd.caminho;
        if(pdfDoc.numPages !== pd.paginas){ pd.paginas = pdfDoc.numPages; salvarEvento(); }
      }catch(e){ toast('Não consegui abrir o PDF dos slides (' + ((e && e.message) || e) + '). Envie o PDF de novo.', true); }
      finally{
        S.pdfCarregando = false; pdfTarefa = null;
        S.slide = clamp(Number(S.slide) || 0, 0, Math.max(0, nSlides() - 1));
        aplicar(false); renderFontes(); renderBarra(); if(S.aba === 'secoes' || S.aba === 'notas') renderPainel();
      }
    })();
    return pdfTarefa;
  }
  async function enviarPdf(f){
    if(!f) return;
    if(!/\.pdf$/i.test(f.name || '') && f.type !== 'application/pdf'){ toast('Escolha um arquivo em PDF.', true); return; }
    if(f.size > 200 * 1048576){ toast('Este PDF passa de 200 MB. Salve de novo com as imagens menores (no PowerPoint: Arquivo, Comprimir imagens).', true); return; }
    toast('Abrindo o PDF…');
    let doc;
    try{ doc = await abrirPdf(await f.arrayBuffer()); }catch(e){ toast('Este PDF não abriu: ' + ((e && e.message) || e), true); return; }
    const caminho = S.uid + '/slides/' + S.ev.id + '-' + carimbo() + '.pdf';
    const antigo = S.slides.pdf && S.slides.pdf.caminho;
    pdfCaminho = caminho;
    S.slides.pdf = { caminho: caminho, nome: f.name || 'slides.pdf', paginas: doc.numPages, tamanho: f.size };
    S.slides.usar = 'pdf'; S.slide = 0; S.conteudo = 'slides';
    aplicar(true); renderFontes(); renderCenas(); renderBarra(); renderPainel();
    // o balde aceita PDF como arquivo genérico (SQL 208: vídeo, áudio e application/octet-stream)
    const up = await sb.storage.from(BALDE).upload(caminho, new Blob([f], { type: 'application/octet-stream' }), { contentType: 'application/octet-stream', upsert: true });
    if(up.error){
      toast('O PDF abriu aqui, mas não ficou guardado na Falcon (' + up.error.message + '). Ele vale até você fechar o estúdio.', true);
      return;
    }
    salvarEvento();
    if(antigo && antigo !== caminho) sb.storage.from(BALDE).remove([antigo]).then(function(){}, function(){});
    toast('Slides prontos: ' + doc.numPages + ' slides. As setas trocam de slide.');
  }
  async function renderSlide(){
    const box = $('#slBox'); if(!box || box.hidden) return;
    _slAssin = slAssinatura();
    const u = slUsa(), cv = $('#slCanvas'), ht = $('#slHtml'), vez = ++slVez;
    if(u === 'escritos'){
      cv.hidden = true; ht.hidden = false;
      const L = slLista(), i = clamp(Number(S.slide) || 0, 0, L.length - 1), x = L[i] || {};
      ht.innerHTML = (x.k ? '<div class="k">' + realce(x.k) + '</div>' : '') + '<h2>' + realce(x.h || '') + '</h2>'
        + ((x.li || []).length ? '<ul>' + x.li.map(function(l){ return '<li>' + realce(l) + '</li>'; }).join('') + '</ul>' : '')
        + '<div class="rod"><span>Falcon' + (S.materia ? ' · ' + esc(S.materia) : '') + '</span><span>' + (i + 1) + ' / ' + L.length + '</span></div>';
      redesenhar(); return;
    }
    ht.hidden = true;
    if(u !== 'pdf' || !pdfDoc){ cv.hidden = true; return; }
    const n = clamp(Number(S.slide) || 0, 0, pdfDoc.numPages - 1) + 1;
    try{
      const pg = await pdfDoc.getPage(n); if(vez !== slVez) return;
      const dpr = window.devicePixelRatio || 1, W = box.clientWidth, H = box.clientHeight; if(!W || !H) return;
      const v0 = pg.getViewport({ scale: 1 }), k = Math.min(W / v0.width, H / v0.height), vp = pg.getViewport({ scale: k * dpr });
      // desenha numa folha à parte e só então troca: a troca de slide não pisca na gravação
      const tmp = document.createElement('canvas'); tmp.width = Math.round(vp.width); tmp.height = Math.round(vp.height);
      await pg.render({ canvasContext: tmp.getContext('2d'), viewport: vp }).promise;
      if(vez !== slVez) return;
      cv.width = tmp.width; cv.height = tmp.height; cv.style.width = Math.round(vp.width / dpr) + 'px'; cv.style.height = Math.round(vp.height / dpr) + 'px';
      cv.getContext('2d').drawImage(tmp, 0, 0); cv.hidden = false;
    }catch(e){ console.warn('[estúdio] slide', e); }
    redesenhar();
  }
  function mudarSlide(i){
    const n = nSlides(); if(!n) return;
    i = clamp(Number(i) || 0, 0, n - 1);
    if(i === S.slide) return;
    S.slide = i;
    renderSlide();
    if(gravando()) marcarSlide();
    renderBarra(); if(S.aba === 'secoes' || S.aba === 'notas') renderPainel(); tpSecao(); renderFerr(); redesenhar(); salvarEvento();
  }
  function marcarSlide(){
    if(!nSlides()) return;
    const t = tempo(), ult = S.marcas[S.marcas.length - 1], tit = tituloSlide(S.slide);
    const nome = 'Slide ' + (S.slide + 1) + (tit ? ' · ' + tit : '');
    if(ult && ult.tipo === 'secao' && t - ult.t < 3){ ult.titulo = nome; ult.secao = 'sl' + S.slide; }
    else S.marcas.push({ t: Math.round(t), titulo: nome, tipo: 'secao', secao: 'sl' + S.slide });
    if(S.aba === 'marcas') renderPainel();
  }
  // ← e →: a seção da unidade ou o slide, conforme o que está no quadro
  function passo(d){ if(S.conteudo === 'slides') mudarSlide(S.slide + d); else irSecao(d); }
  function itemAtual(){
    if(S.conteudo === 'slides' && nSlides()) return { nome: 'Slide', i: S.slide, n: nSlides() };
    if(S.conteudo === 'unidade' && S.secoes.length) return { nome: 'Seção', i: S.secoes.findIndex(function(x){ return x.id === S.secAtual; }), n: S.secoes.length };
    return null;
  }
  function abrirEditorSlides(){
    _slEd = slLista().map(function(x){ return { k: x.k || '', h: x.h || '', li: (x.li || []).slice() }; });
    if(!_slEd.length) _slEd.push({ k: S.unidade ? (S.unidade.numero ? 'Unidade ' + S.unidade.numero : S.unidade.titulo) : (S.materia || ''), h: '', li: [] });
    pintarEditorSlides();
  }
  function pintarEditorSlides(){
    janela('<span class="lab">Aula em slides</span><h2>Os seus slides</h2><p class="sub">Cada slide tem um rótulo (a linha pequena, em cima), o título e os itens, um por linha. Para pôr uma palavra em dourado, escreva entre asteriscos: *Rio Branco*.</p>'
      + (S.unidade && S.secoes.length ? '<button class="btn btn-sm" type="button" data-acao="slSecoes" style="margin-bottom:1rem">Começar pelas seções da unidade</button>' : '')
      + '<div class="sl-ed">' + _slEd.map(function(x, i){
        return '<div class="sl-card"><div class="sl-card-t"><span class="lab">Slide ' + (i + 1) + '</span><span class="esp"></span>'
          + '<button class="mini-tog" type="button" data-sl-mover="-1" data-i="' + i + '"' + (i ? '' : ' disabled') + '>Subir</button>'
          + '<button class="mini-tog" type="button" data-sl-mover="1" data-i="' + i + '"' + (i < _slEd.length - 1 ? '' : ' disabled') + '>Descer</button>'
          + '<button class="mini-tog" type="button" data-sl-tirar="' + i + '">Tirar</button></div>'
          + '<div class="grade2"><div class="field"><label for="slk' + i + '">Rótulo</label><input class="inp" id="slk' + i + '" data-sl-campo="k" data-i="' + i + '" maxlength="80" value="' + esc(x.k) + '"></div>'
          + '<div class="field"><label for="slh' + i + '">Título</label><input class="inp" id="slh' + i + '" data-sl-campo="h" data-i="' + i + '" maxlength="140" value="' + esc(x.h) + '"></div></div>'
          + '<div class="field"><label for="sll' + i + '">Itens, um por linha</label><textarea class="inp" id="sll' + i + '" data-sl-campo="li" data-i="' + i + '" rows="3">' + esc(x.li.join('\n')) + '</textarea></div></div>';
      }).join('') + '</div>'
      + '<button class="btn btn-sm" type="button" data-acao="slAdd">+ Slide</button>'
      + '<div class="jan-pe"><button class="btn" type="button" data-fechar="1">Cancelar</button><button class="btn btn-primary" type="button" data-acao="slSalvar">Salvar os slides</button></div>', true);
  }
  function salvarSlidesEscritos(){
    const L = (_slEd || []).map(function(x){ return { k: String(x.k || '').trim(), h: String(x.h || '').trim(), li: (x.li || []).map(function(l){ return String(l).trim(); }).filter(Boolean) }; })
      .filter(function(x){ return x.k || x.h || x.li.length; });
    S.slides.lista = L;
    if(L.length){ S.slides.usar = 'escritos'; S.conteudo = 'slides'; }
    else if(S.slides.usar === 'escritos') S.slides.usar = '';
    S.slide = clamp(Number(S.slide) || 0, 0, Math.max(0, nSlides() - 1));
    _slEd = null; fechar();
    aplicar(true); renderSlide(); renderFontes(); renderCenas(); renderBarra(); renderPainel(); salvarEvento();
    toast(L.length ? 'Slides salvos: ' + L.length + '.' : 'Sem slides escritos.');
  }

  // ═══════════════════════════ NOTAS (só o professor vê) ═══════════════════════════
  // Uma nota por seção da unidade ou por slide (ou uma só, com a tela ou só a câmera), guardada no evento. Nunca entra
  // na gravação. "Levar as notas para o teleprompter" monta o roteiro com elas, e o teleprompter acompanha a seção.
  function notaChave(){
    if(S.conteudo === 'unidade' && S.unidade) return 'u' + S.unidade.id + ':' + (S.secAtual || '');
    if(S.conteudo === 'slides' && slUsa()) return 'sl:' + slUsa() + ':' + S.slide;
    return 'livre';
  }
  function notaOnde(){
    const it = itemAtual();
    if(it && it.i >= 0) return it.nome.toLowerCase() + ' ' + (it.i + 1);
    return S.conteudo === 'unidade' || S.conteudo === 'slides' ? '' : 'a aula toda';
  }
  function notasRoteiro(){
    const L = [], N = S.notas || {};
    if(S.conteudo === 'slides' && slUsa()){
      for(let i = 0; i < nSlides(); i++){ const n = String(N['sl:' + slUsa() + ':' + i] || '').trim(); if(n) L.push('Slide ' + (i + 1) + (tituloSlide(i) ? ' · ' + tituloSlide(i) : '') + ':', n); }
    } else if(S.conteudo === 'unidade' && S.unidade){
      S.secoes.forEach(function(x, i){ const n = String(N['u' + S.unidade.id + ':' + x.id] || '').trim(); if(n) L.push('Seção ' + (i + 1) + ' · ' + x.titulo + ':', n); });
    } else { const n = String(N.livre || '').trim(); if(n) L.push(n); }
    return L.join('\n');
  }

  // ═══════════════════════════ GRAVAÇÕES E COMO FUNCIONA ═══════════════════════════
  let _gravs = [];
  const SIT = { gravando: ['verm', 'Gravando'], enviando: ['ambar', 'Subindo'], pronta: ['verde', 'Pronta'], erro: ['verm', 'Com erro'] };
  async function abrirGravacoes(){
    janela('<span class="lab">Gravações</span><h2>As suas gravações</h2><div id="gravLista"><p class="dica">Carregando…</p></div><div class="jan-pe"><button class="btn btn-primary" type="button" data-fechar="1">Fechar</button></div>', true);
    // estudio_vimeo (SQL 217): a gravação que já está no Vimeo; depois de "Liberar o espaço", toca pelo Vimeo
    const r = await conteudo().from('estudio_gravacoes').select('id, evento_id, titulo, situacao, caminho, tamanho, duracao_seg, capitulos, criado_em, erro, estudio_vimeo(situacao, player, arquivo_apagado_em)')
      .or('criado_por.eq.' + S.uid + ',evento_id.eq.' + S.ev.id).order('criado_em', { ascending: false }).limit(200);
    const box = $('#gravLista'); if(!box) return;
    if(r.error){ box.innerHTML = '<div class="caixa verm"><p>Não consegui ler as gravações: ' + esc(r.error.message) + '</p></div>'; return; }
    _gravs = (r.data || []).map(function(g){ const v = g.estudio_vimeo; g.vimeo = (Array.isArray(v) ? v[0] : v) || null; delete g.estudio_vimeo; return g; });
    const linha = function(g){
      const st = SIT[g.situacao] || ['', g.situacao], caps = Array.isArray(g.capitulos) ? g.capitulos.length : 0, pronta = g.situacao === 'pronta' && g.caminho;
      const noVimeo = !!(g.vimeo && g.vimeo.situacao === 'pronto'), liberada = !!(noVimeo && g.vimeo.arquivo_apagado_em && g.vimeo.player);
      const d = new Date(g.criado_em), quando = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      return '<div class="gl"><div class="gl-tx"><b>' + esc(g.titulo || 'Gravação') + '</b><span>' + esc([quando, g.duracao_seg ? fmt(g.duracao_seg) : '', liberada ? '' : g.tamanho ? tamanho(g.tamanho) : '', caps ? caps + (caps === 1 ? ' capítulo' : ' capítulos') : '', noVimeo ? 'no Vimeo' : ''].filter(Boolean).join(' · ')) + '</span>'
        + (g.erro ? '<span class="gl-erro">' + esc(g.erro) + '</span>' : '') + '</div><span class="chip ' + st[0] + '">' + esc(st[1]) + '</span>'
        + (pronta ? '<button class="btn btn-sm" type="button" data-assistir="' + g.id + '">' + IC.play + 'Assistir</button>' + (liberada ? '' : '<button class="btn btn-sm" type="button" data-baixar="' + g.id + '">Baixar</button>') : '')
        // as enquetes lançadas enquanto esta gravação corria, numa planilha (estudio-enquete.js; função estudio-aovivo)
        + (g.situacao !== 'gravando' && window.__estudioEnquetes ? '<button class="btn btn-sm" type="button" data-grav-enq="' + g.id + '" title="As enquetes e nuvens de palavras lançadas durante esta gravação, numa planilha">Baixar as enquetes</button>' : '')
        + (g.situacao !== 'gravando' && window.__estudioChat ? '<button class="btn btn-sm" type="button" data-grav-chat="' + g.id + '" title="As mensagens e as perguntas escritas durante esta gravação, numa planilha">Baixar o chat</button>' : '') + '</div>';
    };
    const deste = _gravs.filter(function(g){ return String(g.evento_id) === String(S.ev.id); }), outras = _gravs.filter(function(g){ return String(g.evento_id) !== String(S.ev.id); });
    const locais = Envio.lista().filter(function(x){ return !x.pronto; });
    let h = '';
    if(locais.length) h += '<div class="caixa ouro"><h4>Subindo deste computador</h4>' + locais.map(function(x){ const pct = x.total ? Math.floor(x.enviados / x.total * 100) : 0; return '<p><b>' + esc(x.titulo || 'Gravação') + '</b> · ' + (x.erro ? esc(x.erro) : x.fim ? pct + '% de ' + tamanho(x.total) : 'gravando') + '</p>'; }).join('') + '</div>';
    if(deste.length) h += '<div class="blk-t"><span class="lab">Deste evento</span><span class="sub">' + deste.length + '</span></div>' + deste.map(linha).join('');
    if(outras.length) h += '<div class="blk-t" style="margin-top:1.2rem"><span class="lab">Outras gravações</span><span class="sub">' + outras.length + '</span></div>' + outras.map(linha).join('');
    if(!_gravs.length && !locais.length) h += '<p class="dica">Nenhuma gravação ainda. Quando estiver pronto, clique em Gravar, no pé da página.</p>';
    h += '<p class="dica" style="margin-top:1rem">Para mudar o título, ligar a gravação a uma unidade ou apagar, use o painel: Sala dos professores, aba Estúdio.</p>';
    box.innerHTML = h;
  }
  async function linkGravacao(id, baixar){
    const g = _gravs.find(function(x){ return String(x.id) === String(id); }); if(!g) return null;
    // o arquivo saiu da Falcon depois de ir para o Vimeo: toca pelo player do Vimeo
    if(!baixar && g.vimeo && g.vimeo.arquivo_apagado_em && g.vimeo.player) return { g: g, url: g.vimeo.player, vimeo: true };
    const nome = String(g.titulo || 'gravacao').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').slice(0, 80) + '.' + (/webm/.test(g.caminho || '') ? 'webm' : 'mp4');
    const r = await sb.storage.from(BALDE).createSignedUrl(g.caminho, 3600, baixar ? { download: nome } : undefined);
    if(r.error){ toast('Não consegui abrir a gravação: ' + r.error.message, true); return null; }
    return { g: g, url: r.data.signedUrl };
  }
  async function assistirGravacao(id){
    const x = await linkGravacao(id, false); if(!x) return;
    const caps = Array.isArray(x.g.capitulos) ? x.g.capitulos : [];
    janela('<span class="lab">Assistir' + (x.vimeo ? ' · pelo Vimeo' : '') + '</span><h2>' + esc(x.g.titulo || 'Gravação') + '</h2><div class="player">' + (x.vimeo ? '<iframe id="gVimeo" src="' + esc(x.url) + '" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen title="' + esc(x.g.titulo || 'Gravação') + '"></iframe>' : '<video id="gPlayer" controls autoplay playsinline src="' + esc(x.url) + '"></video>') + '</div>'
      + (caps.length ? '<div class="blk-t"><span class="lab">Capítulos</span><span class="sub">' + caps.length + '</span></div>' + caps.map(function(c){ return '<button type="button" class="sec-l" data-pular="' + (Number(c.t) || 0) + '"><b>' + fmt(c.t) + '</b><span>' + esc(c.titulo || '') + '</span></button>'; }).join('') : '')
      + '<div class="jan-pe"><button class="btn" type="button" data-acao="gravacoes">Voltar à lista</button><button class="btn btn-primary" type="button" data-fechar="1">Fechar</button></div>', true);
  }
  async function baixarGravacao(id){
    const x = await linkGravacao(id, true); if(!x) return;
    const a = document.createElement('a'); a.href = x.url; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
  }
  function abrirComo(){
    if(!dirige()){
      janela('<span class="lab">Como funciona</span><h2>Você foi convidado para uma gravação</h2>'
        + '<ol class="passos">'
        + '<li><b>Câmera e microfone.</b> O Chrome pergunta uma vez: clique em Permitir. Os botões de baixo ligam e desligam os dois; na coluna da esquerda você escolhe qual câmera e qual microfone usar.</li>'
        + '<li><b>Fora do palco.</b> Você entra fora do palco: a sala vê e ouve você; a gravação, não. Para aparecer no vídeo, clique em "Pedir para subir". Quem dirige a gravação decide.</li>'
        + '<li><b>No palco.</b> No palco, você aparece e é ouvido na gravação. O quadro do meio mostra exatamente o que está sendo gravado.</li>'
        + '<li><b>Enquadrar.</b> O botão de enquadrar, embaixo à direita, ajusta como a sua câmera aparece: mais perto, mais para um lado.</li>'
        + '</ol>'
        + '<div class="caixa"><h4>Para sair bonito</h4><p>Use fone de ouvido: sem ele, a voz da sala sai pela caixa e volta pelo seu microfone. Luz na frente do rosto, nunca atrás.</p></div>'
        + '<div class="jan-pe"><button class="btn btn-primary" type="button" data-fechar="1">Entendi</button></div>', true);
      return;
    }
    janela('<span class="lab">Como funciona</span><h2>Gravar uma aula no estúdio</h2>'
      + '<ol class="passos">'
      + '<li><b>Escolha o que mostrar.</b> Na coluna da esquerda: a unidade da Falcon (como o aluno vê), os seus slides (um PDF ou slides escritos aqui), uma tela do seu computador, ou só você.</li>'
      + '<li><b>Ligue a câmera e o microfone.</b> O Chrome pergunta uma vez: clique em Permitir. Na coluna da direita, a Checagem diz se o som, a luz e a internet estão bons.</li>'
      + '<li><b>Monte a cena.</b> Embaixo do quadro, escolha a cena (teclas 1 a 5). Arraste a câmera, puxe um canto para o tamanho e use Enquadrar para mostrar mais de um lado. Nas configurações (a engrenagem, no alto) dá para desfocar o fundo.</li>'
      + '<li><b>Prepare o roteiro.</b> Em Notas, escreva o que vai falar em cada seção ou slide. Com slides, "Mostrar a nota de cada slide no teleprompter" faz o texto trocar junto com o slide; com a unidade, "Levar as notas para o teleprompter" põe tudo nele, e ele acompanha a seção. O teleprompter abre numa janelinha por cima de tudo: arraste-a para logo abaixo da câmera. Notas e teleprompter nunca entram na gravação.</li>'
      + '<li><b>Grave.</b> Clique em Gravar (ou tecla R). O Chrome pergunta se pode gravar esta aba: escolha Permitir. Depois da contagem 3, 2, 1, tudo o que está no quadro "No ar" é gravado.</li>'
      + '<li><b>Durante a gravação.</b> As setas trocam de seção ou de slide, e cada troca vira um capítulo. P pausa; M marca um momento; O marca um erro para cortar depois; A, D, T e B são o apontador, a caneta, o marca-texto e a borracha. Com o microfone desligado, segure a barra de espaço para falar.</li>'
      + '<li><b>Pare e salve.</b> Clique em "Parar e salvar", dê um título e confira os capítulos. A gravação sobe para a Falcon enquanto você grava; se a internet cair, ela fica guardada no computador e termina de subir depois.</li>'
      + '</ol>'
      + '<div class="caixa ouro"><h4>Gravar com convidados</h4><p>' + (S.sala && !dirige() ? 'O dono ou a gerência convidam' : 'No botão Convidar, no alto, chame') + ' até 7 admins ou professores da Falcon; o convite chega por e-mail. Quem entra passa pela sala de espera (aba Sala) e começa fora do palco: a sala vê e ouve, a gravação não. O olho, na coluna da esquerda, põe a pessoa no palco (até 4): só quem está no palco aparece e é ouvido no vídeo.</p><p>Para chamar qualquer pessoa, de dentro ou de fora da Falcon, o Convidar tem o "Link da sala": quem tem conta entra com a conta; quem não tem digita o nome e o cargo. Quem não é da equipe passa pela sala de espera e, lá dentro, vê o quadro como um vídeo (o mesmo que está sendo gravado), vê e ouve as pessoas e pode pedir para subir ao palco. O Chrome pede, uma vez, para compartilhar esta aba: é dela que sai esse vídeo.</p><p>Com convidados, há mais duas cenas: Conversa (tecla 6, quem fala em destaque) e Mesa (tecla 7, todos do mesmo tamanho). Quem gerencia a gravação escolhe a cena e o que mostrar, e também grava; um de cada vez. O som tocado dentro da unidade não entra na gravação da sala: para um vídeo com som, compartilhe a aba dele.</p></div>'
      + '<div class="caixa ouro"><h4>Aula aberta e transmissão ao vivo</h4><p>No painel, ao criar ou editar o evento, escolha "Transmissão" ou "Aula ao vivo", ligue a página do evento e mande o endereço dela. Na transmissão, quem chega assiste sem câmera nem microfone e participa pelo chat; ela começa quando você clica em "Pôr no ar" (leva uns 10 segundos) e termina em "Tirar do ar", onde você escolhe entre só uma pausa e encerrar de vez. Na aula, cada pessoa passa pela sala de espera e entra com câmera e microfone; no fim, use "Encerrar para todos", na aba Sala.</p><p>Quem entrou sem conta vê, no fim, um convite para conhecer a Falcon.</p></div>'
      + '<div class="caixa"><h4>Para sair bonito</h4><p>Luz na frente do rosto, nunca atrás. Fone de ouvido, se for mostrar um vídeo com som. A janela do Chrome grande, ou o quadro maior: "Ampliar o quadro" (tecla F), ou recolha as colunas (teclas [ e ]) e puxe para baixo a alça embaixo do quadro. O vídeo sai em ' + esc(S.qualidade) + ' quando o quadro tem esse tamanho na tela. Não minimize a janela durante a gravação.</p></div>'
      + '<div class="caixa"><h4>Onde fica a gravação</h4><p>No botão Gravações, no alto, e no painel (Sala dos professores, aba Estúdio), onde dá para assistir, baixar, ligar a uma unidade e apagar. Só você e a equipe da Falcon veem as suas gravações.</p></div>'
      + '<div class="jan-pe"><button class="btn btn-primary" type="button" data-fechar="1">Entendi</button></div>', true);
  }

  // ═══════════════════════════ TESTE DE INTERNET ═══════════════════════════
  // Sobe 4 MB de teste para a pasta do professor no balde do Estúdio, mede o tempo e apaga. Mostra na Checagem se a
  // internet dá conta de enviar enquanto grava, na qualidade escolhida.
  async function testarInternet(){
    if((S.net && S.net.medindo) || gravando()) return;
    S.net = { medindo: true }; if(S.aba === 'antes') renderPainel();
    const TAM = 4 * 1048576, dados = new Uint8Array(TAM);
    for(let i = 0; i < TAM; i += 65536) crypto.getRandomValues(dados.subarray(i, Math.min(TAM, i + 65536)));
    const caminho = S.uid + '/teste-de-internet.bin', t0 = performance.now();
    const envio = sb.storage.from(BALDE).upload(caminho, new Blob([dados], { type: 'application/octet-stream' }), { contentType: 'application/octet-stream', upsert: true });
    envio.then(function(){ sb.storage.from(BALDE).remove([caminho]).then(function(){}, function(){}); }, function(){});
    try{
      const r = await Promise.race([envio, espera(30000).then(function(){ return { lento: true }; })]);
      if(r.lento) S.net = { mbps: TAM * 8 / 30 / 1e6, lento: true };
      else if(r.error) throw r.error;
      else S.net = { mbps: TAM * 8 / ((performance.now() - t0) / 1000) / 1e6 };
    }catch(e){ S.net = { erro: (e && e.message) || String(e) }; }
    if(S.aba === 'antes') renderPainel();
  }
  function linhaInternet(){
    const n = S.net; if(!n) return null;
    if(n.medindo) return ['es', 'Medindo a internet…'];
    if(n.erro) return ['at', 'Não consegui medir a internet (' + n.erro + ').'];
    const usa = (QUAL[S.qualidade].vbps * (S.fps === 60 ? 1.4 : 1) + 128000) / 1e6, mb = num(n.mbps, n.mbps < 10 ? 1 : 0);
    if(n.lento) return ['at', 'Internet lenta para enviar (menos de ' + mb + ' Mb/s). Pode gravar: a gravação fica guardada no computador e termina de subir depois.'];
    if(n.mbps >= usa * 1.5) return ['ok', 'Internet: ' + mb + ' Mb/s de envio. A gravação sobe enquanto você grava.'];
    if(n.mbps >= usa) return ['ok', 'Internet: ' + mb + ' Mb/s de envio, perto do que ' + S.qualidade + ' usa (' + num(usa, 1) + ' Mb/s).'];
    return ['at', 'Internet: ' + mb + ' Mb/s de envio, menos do que ' + S.qualidade + ' usa (' + num(usa, 1) + ' Mb/s). Pode gravar: o que não subir na hora fica no computador e sobe depois. Ou use 720p.'];
  }

  // ═══════════════════════════ DESFOCAR O FUNDO ═══════════════════════════
  // O recorte da pessoa vem do modelo "selfie" do MediaPipe, que roda no próprio navegador (sem custo e sem mandar a imagem
  // para fora). A câmera passa por um desenho: o fundo borrado e, por cima, a pessoa nítida, recortada pela máscara. O
  // quadro "no ar" mostra esse desenho; o som não passa por aqui.
  const Desfoque = (function(){
    const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21';
    const MODELO = 'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite';
    let pronto = null, seg = null, criando = null, fonte = null, cv = null, g = null, peq = null, gp = null, masc = null, gm = null, img = null, pessoa = null, gpe = null, saida = null, ativo = false, ultTs = 0;
    async function modelo(){
      if(seg) return seg;
      if(criando) return criando;
      criando = (async function(){
        const v = await import(MP + '/vision_bundle.mjs');
        const arq = await v.FilesetResolver.forVisionTasks(MP + '/wasm');
        const op = function(del){ return { baseOptions: { modelAssetPath: MODELO, delegate: del }, runningMode: 'VIDEO', outputCategoryMask: false, outputConfidenceMasks: true }; };
        try{ seg = await v.ImageSegmenter.createFromOptions(arq, op('GPU')); }
        catch(_){ seg = await v.ImageSegmenter.createFromOptions(arq, op('CPU')); }
        return seg;
      })();
      try{ return await criando; } finally{ criando = null; }
    }
    function quadro(){
      if(!ativo || !fonte) return;
      const vw = fonte.videoWidth, vh = fonte.videoHeight;
      if(vw && vh && fonte.readyState >= 2){
        if(cv.width !== vw || cv.height !== vh){ cv.width = vw; cv.height = vh; pessoa.width = vw; pessoa.height = vh; }
        let ts = performance.now(); if(ts <= ultTs) ts = ultTs + 1; ultTs = ts;
        gp.drawImage(fonte, 0, 0, peq.width, peq.height);
        try{
          seg.segmentForVideo(peq, ts, function(r){
            const m = r && r.confidenceMasks && r.confidenceMasks[0]; if(!m) return;
            if(masc.width !== m.width || masc.height !== m.height || !img){ masc.width = m.width; masc.height = m.height; img = gm.createImageData(m.width, m.height); }
            const f = m.getAsFloat32Array(), d = img.data;
            for(let i = 0, j = 3; i < f.length; i++, j += 4) d[j] = f[i] * 255;
            gm.putImageData(img, 0, 0);
          });
        }catch(_){}
        // o fundo: a imagem inteira borrada (um pouco maior, para a borda não escurecer)
        const pad = Math.round(vw / 40);
        g.filter = 'blur(' + Math.max(6, Math.round(vw / 80)) + 'px)'; g.drawImage(fonte, -pad, -pad, vw + 2 * pad, vh + 2 * pad); g.filter = 'none';
        // a pessoa: a imagem nítida recortada pela máscara (ampliada com suavização: a borda fica macia)
        gpe.globalCompositeOperation = 'copy'; gpe.drawImage(fonte, 0, 0, vw, vh);
        gpe.globalCompositeOperation = 'destination-in'; gpe.imageSmoothingEnabled = true; gpe.drawImage(masc, 0, 0, vw, vh);
        g.drawImage(pessoa, 0, 0);
        if(pronto){ const f = pronto; pronto = null; f(); }
      }
      fonte.requestVideoFrameCallback(quadro);
    }
    return {
      saida: function(){ return ativo ? saida : null; },
      ligar: async function(track, fps){
        await modelo();
        if(!cv){
          cv = document.createElement('canvas'); g = cv.getContext('2d');
          peq = document.createElement('canvas'); peq.width = 256; peq.height = 144; gp = peq.getContext('2d', { willReadFrequently: true });
          masc = document.createElement('canvas'); masc.width = 256; masc.height = 144; gm = masc.getContext('2d');
          pessoa = document.createElement('canvas'); gpe = pessoa.getContext('2d');
          fonte = document.createElement('video'); fonte.muted = true; fonte.playsInline = true;
          fonte.style.cssText = 'position:fixed;left:-20px;top:0;width:2px;height:2px;opacity:0;pointer-events:none';
          document.body.appendChild(fonte);
        }
        const st = (fonte.srcObject && fonte.srcObject.getVideoTracks()[0]) === track ? fonte.srcObject : new MediaStream([track]);
        if(fonte.srcObject !== st) fonte.srcObject = st;
        await fonte.play().catch(function(){});
        if(!saida || saida.getVideoTracks()[0].readyState !== 'live') saida = cv.captureStream(fps || 30);
        if(!ativo){ ativo = true; fonte.requestVideoFrameCallback(quadro); }
        // espera a primeira imagem desfocada antes de trocar a câmera (sem isso, ela fica preta por meio segundo)
        await new Promise(function(ok){ pronto = ok; setTimeout(ok, 1500); });
        return saida;
      },
      desligar: function(){ ativo = false; if(saida){ saida.getTracks().forEach(function(t){ t.stop(); }); saida = null; } if(fonte) fonte.srcObject = null; },
    };
  })();
  // a imagem da câmera que aparece (no quadro, no cartão e no visor de Enquadrar): desfocada ou direta
  function fluxoCamera(){ return Desfoque.saida() || S.real.cam; }
  function mostrarCamera(){
    const st = fluxoCamera();
    $$('#camVideo, #dispVideo, #visorVideo').forEach(function(v){ if(v.srcObject !== st){ v.srcObject = st; if(st) v.play().catch(function(){}); } });
  }
  let _desfP = null;
  async function aplicarDesfoque(){
    const vt = S.real.cam && S.real.cam.getVideoTracks()[0];
    if(!S.desfoque || !vt){ Desfoque.desligar(); mostrarCamera(); renderDispositivos(); return; }
    if(_desfP) return _desfP;
    _desfP = (async function(){
      if(!Desfoque.saida()) toast('Preparando o desfoque do fundo…');
      try{ await Desfoque.ligar(vt, S.fps); }
      catch(e){ S.desfoque = false; gravarAparelho(); Desfoque.desligar(); toast('O desfoque não abriu neste computador (' + ((e && e.message) || e) + ').', true); }
      mostrarCamera(); renderDispositivos();
    })();
    try{ await _desfP; } finally{ _desfP = null; }
  }

  // ═══════════════════════════ SEGURAR ESPAÇO PARA FALAR ═══════════════════════════
  // Com o microfone desligado, segurar a barra de espaço abre o microfone enquanto ela estiver apertada.
  function falarSegurando(on){
    const at = S.real.cam ? S.real.cam.getAudioTracks() : [];
    if(S.mic || !at.length) return false;
    if(S.ptt === on) return true;
    S.ptt = on;
    at.forEach(function(t){ t.enabled = on; });
    aplicar(false); renderBarra();
    return true;
  }
  function teclaSolta(e){ if((e.key === ' ' || e.code === 'Space') && S.ptt){ falarSegurando(false); e.preventDefault(); } }

  // ═══════════════════════════ COLUNAS E BARRAS ═══════════════════════════
  function miniFonte(id){
    if(id === 'unidade') return '<svg viewBox="0 0 54 34"><rect width="54" height="34" fill="#0f1013"/><rect x="0" y="0" width="13" height="34" fill="#15171c"/><rect x="2" y="5" width="8" height="1.5" fill="#c8a97e"/><rect x="2" y="9" width="9" height="1" fill="#555"/><rect x="2" y="12" width="7" height="1" fill="#555"/><rect x="17" y="6" width="26" height="3" fill="#ddd"/><rect x="17" y="12" width="32" height="1.2" fill="#777"/><rect x="17" y="15" width="30" height="1.2" fill="#777"/><rect x="17" y="21" width="32" height="7" fill="none" stroke="#c8a97e" stroke-width=".6"/></svg>';
    if(id === 'slides') return '<svg viewBox="0 0 54 34"><rect width="54" height="34" fill="#14120e"/><rect x="6" y="7" width="8" height="1.2" fill="#c8a97e"/><rect x="6" y="11" width="30" height="3.4" fill="#e8e2d6"/><rect x="6" y="18" width="24" height="1.2" fill="#8a847a"/><rect x="6" y="21.5" width="27" height="1.2" fill="#8a847a"/><rect x="6" y="25" width="20" height="1.2" fill="#8a847a"/></svg>';
    if(id === 'tela') return S.real.tela ? '<svg viewBox="0 0 54 34"><rect width="54" height="34" fill="#1a1d22"/><circle cx="27" cy="17" r="5" fill="#e87878"/></svg>' : '<svg viewBox="0 0 54 34"><rect width="54" height="34" fill="#e9e6e0"/><rect width="54" height="4" fill="#d0cbc3"/><rect x="5" y="9" width="22" height="3" fill="#1f3b5c"/><rect x="5" y="15" width="20" height="1.2" fill="#777"/><rect x="31" y="9" width="18" height="18" fill="#c8bfae"/></svg>';
    return '<svg viewBox="0 0 54 34"><rect width="54" height="34" fill="#111"/><circle cx="27" cy="14" r="5" fill="#555"/><path d="M17 34 C18 25 36 25 37 34Z" fill="#555"/></svg>';
  }
  function renderFontes(){
    if(!dirige()){ $('#fontes').innerHTML = Sala.fontesConvidado(); return; }
    const u = S.unidade;
    const ops = [
      { id: 'unidade', nome: 'Unidade da Falcon', sub: u ? (u.numero ? 'Unidade ' + u.numero + ' · ' : '') + u.titulo : 'Escolha a unidade' },
      { id: 'slides', nome: 'Aula em slides', sub: nSlides() ? nSlides() + ' slides' + (slUsa() === 'pdf' ? ' · PDF' : ' · escritos aqui') : 'Um PDF ou slides escritos aqui' },
      { id: 'tela', nome: 'Compartilhar a tela', sub: S.real.tela ? 'Ao vivo do seu computador' : 'Aba, janela ou tela inteira' },
      { id: '', nome: 'Nada (só a câmera)', sub: 'A gravação mostra só você' },
    ];
    let h = '';
    ops.forEach(function(o){
      h += '<button type="button" class="fonte' + ((S.conteudo || '') === o.id ? ' on' : '') + '" data-conteudo="' + o.id + '"><span class="mini">' + miniFonte(o.id) + '</span><span class="txt"><b>' + esc(o.nome) + '</b><span>' + esc(o.sub) + '</span></span></button>';
      if(o.id === 'unidade' && S.conteudo === 'unidade'){
        h += '<div class="sub-op"><div class="field"><label for="selUnid">Unidade</label><select class="inp" id="selUnid"' + (gravando() ? ' disabled' : '') + '>'
          + (S.unidades ? '<option value="">Escolha…</option>' + S.unidades.map(function(x){ return '<option value="' + esc(x.id) + '"' + (u && String(u.id) === String(x.id) ? ' selected' : '') + '>' + esc((x.numero ? x.numero + ' · ' : '') + x.titulo) + '</option>'; }).join('') : '<option>Carregando…</option>')
          + '</select></div><p class="dica" style="margin:0">A página da unidade como o aluno vê. Role e clique nela à vontade: cada troca de seção vira um capítulo da gravação.</p></div>';
      }
      if(o.id === 'slides' && S.conteudo === 'slides'){
        const pd = S.slides.pdf, esc2 = slLista().length;
        h += '<div class="sub-op">'
          + (pd && pd.caminho ? '<p class="dica" style="margin:0"><b>' + esc(pd.nome || 'slides.pdf') + '</b> · ' + (pd.paginas || '…') + ' slides</p>' : '')
          + '<div class="sl-acs"><button class="btn btn-sm" type="button" data-acao="slPdf">' + IC.pdf + (pd && pd.caminho ? 'Trocar o PDF' : 'Enviar um PDF') + '</button>'
          + '<button class="btn btn-sm" type="button" data-acao="slEscrever">' + IC.lapis + (esc2 ? 'Editar os slides escritos' : 'Escrever os slides') + '</button></div>'
          + (pd && pd.caminho && esc2 ? '<span class="lab">Mostrar</span><div class="seg" data-grupo="slUsar"><button type="button" class="' + (slUsa() === 'pdf' ? 'on' : '') + '" data-v="pdf">O PDF</button><button type="button" class="' + (slUsa() === 'escritos' ? 'on' : '') + '" data-v="escritos">Os escritos</button></div>' : '')
          + '<p class="dica" style="margin:0">O PowerPoint, o Keynote e o Google Slides salvam em PDF (Arquivo, Exportar ou Baixar, PDF). As setas do teclado trocam de slide, e cada troca vira um capítulo.</p></div>';
      }
      if(o.id === 'tela' && S.conteudo === 'tela'){
        h += '<div class="sub-op"><span class="lab">O que compartilhar</span><div class="seg" data-grupo="telaTipo">' + [['aba', 'Aba'], ['janela', 'Janela'], ['tela', 'Tela inteira']].map(function(x){ return '<button type="button" class="' + (S.telaTipo === x[0] ? 'on' : '') + '" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>'
          + '<div class="tog' + (S.telaAudio ? ' on' : '') + '" data-tog="telaAudio"><span>Levar o som junto<small>' + (S.telaTipo === 'aba' ? 'Aba: funciona no Chrome e no Edge' : S.telaTipo === 'tela' ? 'Tela inteira: som do sistema no Windows; no Mac, só pela aba' : 'Janela: o navegador não manda o som') + '</small></span><span class="tg"></span></div>'
          + '<button class="btn btn-sm" type="button" data-acao="telaReal">' + IC.tela + (S.sala ? (S.sala.minha ? 'Trocar o que compartilho' : 'Mostrar a minha tela') : S.real.tela ? 'Trocar o que compartilho' : 'Escolher no meu computador') + '</button>'
          + (S.sala ? Sala.opcoesTelas() : '')
          + '<p class="dica" style="margin:0">Para mexer no que está compartilhado sem sair do estúdio, use dois monitores ou as duas janelas lado a lado.</p></div>';
      }
    });
    $('#fontes').innerHTML = h;
  }
  // o que fazer quando a câmera ou o microfone não vêm: um aviso por motivo, com o passo certo
  function avisoBloqueio(){
    const b = S.bloqueio || {}, qual = function(m){ return b.cam === m && b.mic === m ? 'a câmera e o microfone' : b.cam === m ? 'a câmera' : b.mic === m ? 'o microfone' : ''; };
    const L = [];
    if(qual('chrome')) L.push(['Liberar ' + qual('chrome') + ' no Chrome', 'O Chrome está bloqueando ' + qual('chrome') + ' deste site. Clique no ícone à esquerda do endereço, no alto do Chrome, ligue Câmera e Microfone e clique em "Tentar de novo".']);
    if(qual('sistema')) L.push(['Liberar ' + qual('sistema') + ' no ' + (ehMac() ? 'Mac' : 'computador'), ehMac()
      ? 'O Mac não deixa o Chrome usar ' + qual('sistema') + '. Abra Ajustes do Sistema, Privacidade e Segurança, ' + (b.cam === 'sistema' ? 'Câmera' : 'Microfone') + (b.cam === 'sistema' && b.mic === 'sistema' ? ' (e depois Microfone)' : '') + ', e ligue o Google Chrome. O Mac pede para fechar e abrir o Chrome: depois disso, volte ao estúdio.'
      : 'O Windows não deixa o navegador usar ' + qual('sistema') + '. Abra Configurações, Privacidade e segurança, ' + (b.cam === 'sistema' ? 'Câmera' : 'Microfone') + ', e ligue o acesso para os aplicativos da área de trabalho. Depois clique em "Tentar de novo".']);
    if(qual('pergunta')) L.push(['Falta a sua resposta', 'O Chrome pergunta se o estúdio pode usar ' + qual('pergunta') + '. Clique em "Tentar de novo" e escolha Permitir.']);
    if(qual('ocupada')) L.push([qual('ocupada').replace(/^./, function(c){ return c.toUpperCase(); }) + ' está em uso', 'Outro programa está usando ' + qual('ocupada') + ' (Zoom, Meet, Teams ou FaceTime, por exemplo). Feche-o e clique em "Tentar de novo".']);
    return L.map(function(x){ return '<div class="caixa ambar"><h4>' + esc(x[0]) + '</h4><p>' + esc(x[1]) + '</p><button class="btn btn-sm" type="button" data-acao="ligarCamera">Tentar de novo</button></div>'; }).join('');
  }
  // o que o cartão da câmera diz: se ela está no quadro, em destaque, desligada, com o fundo desfocado
  function estadoCam(){
    const b = S.bloqueio || {}, temCam = !!(S.real.cam && S.real.cam.getVideoTracks().length);
    const m = montarCena(), cena = m.cena, noQuadro = temCam && S.camOn && m.L.some(function(c){ return c.tipo === 'cam' && c.chave === chaveDe(S.uid); });
    const txt = !temCam ? (S.permissao === 'sem' || b.cam === 'sem' ? 'Não achei câmera' : b.cam ? 'Câmera não liberada' : S.pedindo ? 'Esperando você permitir' : 'Ligando a câmera…')
      : !S.camOn ? 'Câmera desligada' : S.sala && !Sala.estouNoPalco() ? 'Fora do palco: a sala vê, a gravação não' : !noQuadro ? 'Fora do quadro nesta cena' : (cena === 'so-camera' ? 'Em destaque' : 'No quadro') + (Desfoque.saida() ? ' · fundo desfocado' : '');
    return { temCam: temCam, noQuadro: noQuadro, txt: txt };
  }
  function atualizarCartaoCam(){
    const c = $('#dispositivos .cam-card'), e = $('#camEstado'); if(!c || !e) return;
    const st = estadoCam(); e.textContent = st.txt; c.classList.toggle('on', st.noQuadro);
  }
  function renderDispositivos(){
    const el = $('#dispositivos'); if(!el) return;
    const nome = S.sala ? Sala.identidade(S.uid).nome || 'Você' : S.nomeTxt || S.profNome || 'Você', st = estadoCam(), temCam = st.temCam, noQuadro = st.noQuadro, estado = st.txt;
    const ini = iniciais(nome);
    const mini = temCam && S.camOn ? '<video autoplay muted playsinline id="dispVideo"' + (S.espelho ? ' class="espelho"' : '') + '></video>'
      : S.profFoto ? '<img src="' + esc(S.profFoto) + '" alt="">' : '<span class="ini">' + esc(ini) + '</span>';
    // na sala, o olho do cartão põe no palco e tira (quem dirige); a câmera liga e desliga no botão de baixo
    let h = S.sala ? Sala.cartaoEu(mini, nome, estado, noQuadro)
      : '<div class="fonte cam-card' + (noQuadro ? ' on' : '') + '"><span class="mini">' + mini + '</span><span class="txt"><b>' + esc(nome) + '</b><span id="camEstado">' + esc(estado) + '</span></span>'
      + (temCam ? '<button class="olho' + (S.camOn ? ' on' : '') + '" type="button" data-acao="minhaCam" title="' + (S.camOn ? 'Desligar a câmera (sai do quadro)' : 'Ligar a câmera') + '" aria-label="' + (S.camOn ? 'Desligar a câmera' : 'Ligar a câmera') + '">' + (S.camOn ? IC.olho : IC.olhoOff) + '</button>' : '') + '</div>';
    if(S.sala) h += Sala.cartoesOutros();
    if(S.pedindo) h += '<div class="caixa ouro"><h4>O Chrome está perguntando</h4><p>Logo abaixo da barra de endereço, à esquerda, o Chrome pergunta se a Falcon pode usar ' + esc(S.pedindo) + '. Clique em Permitir. Se o balão sumiu, clique no ícone da câmera na barra de endereço.</p></div>';
    h += avisoBloqueio();
    if(S.real.cam){
      // dá para trocar até gravando: a troca liga o aparelho novo antes de soltar o antigo (trocarAparelho)
      h += '<div class="field"><label for="selCam">Câmera</label><select class="inp" id="selCam">' + (_disps.cams.length ? _disps.cams.map(function(d, i){ return '<option value="' + esc(d.deviceId) + '"' + (d.deviceId === S.dev.cam ? ' selected' : '') + '>' + esc(d.label || 'Câmera ' + (i + 1)) + '</option>'; }).join('') : '<option value="">Nenhuma câmera</option>') + '</select></div>'
        + '<div class="field"><label for="selMic">Microfone</label><select class="inp" id="selMic">' + (_disps.mics.length ? _disps.mics.map(function(d, i){ return '<option value="' + esc(d.deviceId) + '"' + (d.deviceId === S.dev.mic ? ' selected' : '') + '>' + esc(d.label || 'Microfone ' + (i + 1)) + '</option>'; }).join('') : '<option value="">Nenhum microfone</option>') + '</select></div>'
        + (S.camInfo ? '<p class="dica">' + esc(S.camInfo) + '</p>' : '')
        + (gravando() ? '<p class="dica">Para trocar a câmera ou o microfone, pare a gravação.</p>' : '');
    }
    if(el._h !== h){ el._h = h; el.innerHTML = h; }
    const v = $('#dispVideo'); if(v && v.srcObject !== fluxoCamera()){ v.srcObject = fluxoCamera(); v.play().catch(function(){}); }
    if(S.sala) Sala.ligarMinis();
  }
  function iconeCena(id){
    const r = function(x, y, w, h, f){ return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="1" style="fill:' + f + '"/>'; };
    const C = 'var(--accent)', T = 'var(--text-ghost)';
    const m = { lado: r(1, 1, 30, 25, T) + r(32, 1, 15, 25, C), flutuante: r(1, 1, 46, 25, T) + '<rect x="31" y="15" width="13" height="9" rx="2" style="fill:' + C + '"/>', quadro: r(2, 3, 31, 21, T) + r(35, 9, 11, 9, C), apresentacao: r(1, 1, 46, 25, T), 'so-camera': r(1, 1, 46, 25, C),
      entrevista: r(1, 1, 46, 18, C) + r(11, 20, 8, 6, T) + r(20, 20, 8, 6, T) + r(29, 20, 8, 6, T), mesa: r(1, 1, 22.5, 12, C) + r(24.5, 1, 22.5, 12, C) + r(1, 14, 22.5, 12, C) + r(24.5, 14, 22.5, 12, T) };
    return '<svg viewBox="0 0 48 27">' + m[id] + '</svg>';
  }
  function renderCenas(){
    if(!dirige()){ $('#cenas').innerHTML = ''; $('#opcoes').innerHTML = '<p class="dica">' + esc(Sala.identidade(S.sala.dono).nome || 'O dono da sala') + ' e quem gerencia escolhem a cena, quem aparece e o que mostrar. Você vê aqui o mesmo quadro que vai para a gravação.</p>'; renderFerr(); return; }
    $('#cenas').innerHTML = cenas().map(function(c){ return '<button type="button" class="cena-b' + (S.cena === c.id ? ' on' : '') + '" data-cena="' + c.id + '">' + iconeCena(c.id) + '<b>' + c.nome + '</b><span>tecla ' + c.at + '</span></button>'; }).join('');
    const o = [], m = montarCena(), ok = m.L.filter(function(c){ return c.editavel; }), selCh = selAtual(m.L), sc = m.L.find(function(c){ return c.chave === selCh; });
    const rotulo = function(c){ return c.tipo === 'conteudo' ? 'da apresentação' : S.sala && ok.filter(function(x){ return x.tipo === 'cam'; }).length > 1 ? 'de ' + (Sala.identidade(c.uid).nome || 'alguém').split(/\s+/)[0] : 'da câmera'; };
    if(sc) o.push('<div class="gr">Tamanho ' + (ok.length > 1 ? '<select class="inp mini-sel" id="selCamada" aria-label="O que ajustar">' + ok.map(function(c){ return '<option value="' + esc(c.chave) + '"' + (c.chave === selCh ? ' selected' : '') + '>' + esc(rotulo(c)) + '</option>'; }).join('') + '</select>' : rotulo(sc)) + '<input type="range" class="faixa" id="tamSel" min="6" max="100" value="' + Math.round(sc.w * 100) + '" aria-label="Tamanho"></div>');
    if((m.cena === 'flutuante' || (S.sala && sc && sc.flut)) && sc && sc.tipo === 'cam') o.push('<div class="gr">Forma <div class="seg" data-grupo="forma">' + [['ret', 'Retângulo'], ['arred', 'Arredondada'], ['circ', 'Círculo']].map(function(x){ return '<button type="button" class="' + (sc.cls === x[0] ? 'on' : '') + '" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div></div>');
    if(m.cena === 'lado') o.push('<div class="gr">Câmera <div class="seg" data-grupo="ladoCam"><button type="button" class="' + (S.ladoCam === 'esq' ? 'on' : '') + '" data-v="esq">À esquerda</button><button type="button" class="' + (S.ladoCam === 'dir' ? 'on' : '') + '" data-v="dir">À direita</button></div></div>');
    if(S.sala && S.cena === 'entrevista') o.push('<button type="button" class="mini-tog' + (S.sala.seguirFala ? ' on' : '') + '" data-acao="seguirFala">A câmera segue quem fala</button><p class="dica">' + (S.sala.seguirFala ? 'Quem fala no palco fica grande; os outros do palco ficam na fileira de baixo. A troca espera uns segundos, para não pular a cada palavra.' : 'Fica grande quem tem a coroa (o destaque), na aba Sala.') + ' Diferente da Mesa, em que todos ficam do mesmo tamanho.</p>');
    if(S.sala && S.cena === 'mesa') o.push('<p class="dica">Todos do palco do mesmo tamanho, em grade' + (S.conteudo ? ', com a apresentação como mais um quadro' : '') + '. Para dar destaque a quem fala, use a Conversa (tecla 6).</p>');
    if(m.L.some(function(c){ return c.ajustado; })) o.push('<button type="button" class="mini-tog on" data-acao="padrao">Cena ajustada · voltar ao padrão</button>');
    o.push('<button type="button" class="mini-tog' + (S.terco ? ' on' : '') + '" data-tog="terco">Nome e cargo</button>' + (!S.sala || S.uid === S.sala.dono ? '<button type="button" class="mini-tog" data-acao="editarNome">Editar o nome</button>' : '') + '<button type="button" class="mini-tog' + (S.logo ? ' on' : '') + '" data-tog="logo">Marca Falcon</button>');
    if(S.conteudo === 'unidade' && S.unidade) o.push('<div class="gr">Letra da unidade <button type="button" class="mini-tog" data-acao="zoomMenos" aria-label="Letra menor">A−</button><button type="button" class="mini-tog" data-acao="zoomMais" aria-label="Letra maior">A+</button></div><div class="gr">Unidade <div class="seg" data-grupo="temaUnid"><button type="button" class="' + (S.temaUnid !== 'light' ? 'on' : '') + '" data-v="dark">Escura</button><button type="button" class="' + (S.temaUnid === 'light' ? 'on' : '') + '" data-v="light">Clara</button></div></div>');
    o.push('<p class="dica">Arraste a câmera para mudar de lugar; solte em cima ' + (S.sala ? 'de outra câmera ou da apresentação' : 'da apresentação') + ' para trocar as duas. Puxe um canto para o tamanho e uma borda para o formato.' + (S.conteudo === 'unidade' ? ' A apresentação se move pela alça Mover, no alto dela.' : '') + ' Perto das bordas, ela gruda.</p>');
    $('#opcoes').innerHTML = o.join('');
    renderFerr();
  }
  function renderFerr(){
    if(!dirige()){ $('#ferr').innerHTML = ''; return; }
    const F = [[null, 'Mouse', IC.mouse, 'Esc'], ['laser', 'Apontador', IC.laser, 'A'], ['caneta', 'Caneta', IC.caneta, 'D'], ['marca', 'Marca-texto', IC.marcaTexto, 'T'], ['borracha', 'Borracha', IC.borracha, 'B']];
    let h = '<span class="lab">Desenhar</span><div class="seg" data-grupo="ferr">' + F.map(function(f){ return '<button type="button" class="' + (S.ferr === f[0] ? 'on' : '') + '" data-v="' + (f[0] || '') + '" title="' + f[1] + ' (tecla ' + f[3] + ')">' + f[2] + '<span>' + f[1] + '</span></button>'; }).join('') + '</div>';
    if(S.ferr === 'caneta' || S.ferr === 'marca'){
      const t = S.ferr, cores = CORES.filter(function(c){ return !c.so || c.so === t; });
      h += '<div class="cores" role="group" aria-label="Cor">' + cores.map(function(c){ return '<button type="button" class="cor-b' + (S.cor[t] === c.k ? ' on' : '') + '" data-cor="' + c.k + '" title="' + c.n + '" aria-label="' + c.n + '" style="background:' + (t === 'marca' ? hexA(c.c, 0.5) : c.c) + '"></button>'; }).join('') + '</div>'
        + '<div class="largs" role="group" aria-label="Largura">' + [0, 1, 2].map(function(i){ return '<button type="button" class="larg-b' + (S.larg[t] === i ? ' on' : '') + '" data-larg="' + i + '" title="' + ['Fina', 'Média', 'Grossa'][i] + '"><i style="height:' + (t === 'marca' ? [5, 8, 11][i] : [2, 3, 5][i]) + 'px"></i></button>'; }).join('') + '</div>';
    }
    const n = (S.tracos[chaveTraco()] || []).length;
    h += '<button class="btn btn-sm" type="button" data-acao="limparTracos"' + (n ? '' : ' disabled') + '>Apagar tudo</button>';
    const onde = S.conteudo === 'unidade' ? 'esta seção da unidade' : S.conteudo === 'slides' ? 'este slide' : S.conteudo === 'tela' ? 'a tela compartilhada' : 'o quadro';
    if(S.ferr) h += '<p class="dica">' + {
      laser: 'Aponte no quadro. Segure e arraste: o rastro aparece e vai sumindo.',
      caneta: 'Os traços ficam presos a ' + onde + (S.conteudo === 'unidade' ? ' e acompanham o texto quando você rola' : '') + '. Tudo entra na gravação.',
      marca: 'Cor com transparência, como o marca-texto da unidade. O texto continua legível por baixo.',
      borracha: 'Passe por cima de um traço para apagá-lo. "Apagar tudo" limpa só ' + onde + '.',
    }[S.ferr] + ' Para rolar a unidade ou mover a câmera, volte ao Mouse (Esc).</p>';
    $('#ferr').innerHTML = h;
  }
  function checagem(){
    const L = [];
    const nav = escolherMime();
    const capOk = !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia && (window.RestrictionTarget || window.CropTarget));
    L.push(capOk && nav.tipo ? ['ok', 'Navegador pronto para gravar' + (window.RestrictionTarget ? '' : ' (o que ficar por cima do quadro também entra na gravação)') + ', em ' + (nav.ext === 'mp4' ? 'MP4' : 'WebM') + '.'] : ['er', 'Este navegador não grava o quadro. Use o Google Chrome ou o Microsoft Edge no computador.']);
    const bl = S.bloqueio || {}, porque = function(m){ return m === 'sem' ? 'não achei no computador' : m === 'ocupada' ? 'outro programa está usando' : 'não está liberado: veja na coluna da esquerda como liberar'; };
    if(S.permissao === 'negada' || S.permissao === 'sem') L.push(['er', S.permissao === 'sem' ? 'Não achei câmera nem microfone neste computador.' : 'A câmera e o microfone não estão liberados: veja na coluna da esquerda como liberar.']);
    else if(!S.real.cam) L.push(['es', S.pedindo ? 'Esperando você permitir ' + S.pedindo + ': clique em Permitir, no balão do Chrome logo abaixo da barra de endereço.' : 'Ligando a câmera e o microfone…']);
    else {
      L.push(S.real.cam.getVideoTracks().length ? ['ok', 'Câmera ligada' + (S.camInfo ? ': ' + S.camInfo : '') + '.'] : ['at', 'Sem câmera (' + porque(bl.cam).replace(/^não está liberado/, 'não está liberada') + '): dá para gravar só a apresentação.']);
      if(!S.real.cam.getAudioTracks().length) L.push(['er', 'Sem microfone (' + porque(bl.mic) + '): a gravação sai muda.']);
      else if(!S.mic) L.push(['at', 'O microfone está desligado (botão no canto de baixo). Para falar só um pouco, segure a barra de espaço.']);
      else if(S.estourando) L.push(['at', 'O som está estourando: afaste o microfone ou baixe o volume dele.']);
      else if(S.vozVista) L.push(['ok', 'Microfone com volume bom.']);
      else L.push(['es', 'Fale alguma coisa: o medidor, no canto de baixo, tem que se mexer.']);
      if(S.luz === 'contraluz') L.push(['at', 'Luz vindo de trás: vire-se para a janela ou acenda uma luz na sua frente.']);
      else if(S.luz === 'escuro') L.push(['at', 'Pouca luz no rosto: acenda uma luz na sua frente.']);
      else if(S.luz === 'ok') L.push(['ok', 'Luz boa no rosto.']);
    }
    const pr = $('#prog').getBoundingClientRect(), dpr = window.devicePixelRatio || 1, q = QUAL[S.qualidade];
    const red = Math.min(1, q.w / (pr.width * dpr || 1), q.h / (pr.height * dpr || 1)), w = Math.round(pr.width * dpr * red), h = Math.round(pr.height * dpr * red);
    // com o guarda (criarGuarda), o vídeo sai sempre no tamanho escolhido; o tamanho do quadro na tela muda só a nitidez
    const guardaOk = !!(window.MediaStreamTrackProcessor && window.MediaStreamTrackGenerator && window.OffscreenCanvas && window.VideoFrame);
    if(guardaOk) L.push(red < 1 || w >= q.w - 8 ? ['ok', 'O vídeo sai em ' + q.w + ' x ' + q.h + ' (' + S.qualidade + '), com toda a nitidez.'] : w >= 1200 ? ['ok', 'O vídeo sai em ' + q.w + ' x ' + q.h + ' (' + S.qualidade + '). O quadro na tela tem ' + w + ' x ' + h + ': para ficar ainda mais nítido, amplie a janela do Chrome ou use "Ampliar o quadro" (tecla F) ou puxe para baixo a alça embaixo do quadro.'] : ['at', 'O quadro na tela é pequeno (' + w + ' x ' + h + '): o vídeo sai em ' + q.w + ' x ' + q.h + ', mas menos nítido. Amplie a janela do Chrome ou use "Ampliar o quadro" (tecla F) ou puxe para baixo a alça embaixo do quadro.']);
    else L.push(red < 1 || w >= q.w - 8 ? ['ok', 'O vídeo sai em ' + w + ' x ' + h + ' (' + S.qualidade + ').'] : w >= 1200 ? ['ok', 'O vídeo sai em ' + w + ' x ' + h + '. Para chegar a ' + S.qualidade + ', amplie a janela do Chrome ou use "Ampliar o quadro" (tecla F) ou puxe para baixo a alça embaixo do quadro.'] : ['at', 'O vídeo sai pequeno (' + w + ' x ' + h + '). Amplie a janela do Chrome ou use "Ampliar o quadro" (tecla F) ou puxe para baixo a alça embaixo do quadro.']);
    const net = linhaInternet(); if(net) L.push(net);
    if(S.sala) Sala.checagem().forEach(function(x){ L.push(x); });
    if(S.espacoLivre != null) L.push(S.espacoLivre > 3221225472 ? ['ok', 'Espaço para a cópia de segurança: ' + tamanho(S.espacoLivre) + ' (cerca de ' + num(S.espacoLivre / 1073741824 / QUAL[S.qualidade].gbh) + ' h).'] : ['at', 'Pouco espaço no computador para a cópia de segurança (' + tamanho(S.espacoLivre) + '). A gravação sobe enquanto grava, mas libere espaço se puder.']);
    return L;
  }
  function capitulosHTML(editavel){
    if(!S.marcas.length) return '';
    return S.marcas.map(function(m, i){ return '<div class="marc' + (m.tipo === 'ops' ? ' ops' : '') + '"><span class="t">' + fmt(m.t) + '</span>' + (editavel ? '<input value="' + esc(m.titulo) + '" data-marca="' + i + '" aria-label="Nome do capítulo"><button class="x" type="button" data-tirar-marca="' + i + '" title="Tirar" aria-label="Tirar este capítulo">' + IC.x + '</button>' : '<span>' + esc(m.titulo) + '</span>') + '</div>'; }).join('');
  }
  function renderPainel(){
    $$('#abas button').forEach(function(b){ b.classList.toggle('on', b.dataset.aba === S.aba); });
    const abaSec = $('#abas [data-aba="secoes"]'); if(abaSec) abaSec.textContent = S.conteudo === 'slides' ? 'Slides' : 'Seções';
    // escrevendo uma nota: não redesenha por cima (o cursor sairia do lugar)
    const ativo = document.activeElement;
    if(S.aba === 'notas' && ativo && ativo.id === 'notaTxt' && ativo.dataset.chave === notaChave()) return;
    let h = '';
    if(S.aba === 'sala' && S.sala){ $('#painel').innerHTML = Sala.painel(); return; }
    if(Extras.renderAba($('#painel'))) return;
    if(S.aba === 'antes'){
      const pend = Envio.lista().filter(function(x){ return !x.pronto; });
      if(pend.length) h += '<div class="caixa ouro"><h4>Gravações subindo para a Falcon</h4>' + pend.map(function(x){ const pct = x.total ? Math.floor(x.enviados / x.total * 100) : 0; return '<p><b>' + esc(x.titulo || 'Gravação') + '</b> · ' + (x.erro ? '<span style="color:var(--red)">' + esc(x.erro) + '</span>' : x.fim ? pct + '% de ' + tamanho(x.total) : 'gravando: ' + tamanho(x.enviados) + ' enviados') + (x.msg && !x.erro ? '<br><span class="dica">' + esc(x.msg) + '</span>' : '') + '</p><div class="barra-prog"><i style="width:' + pct + '%"></i></div>'; }).join('') + '<p class="dica" style="margin-top:.6rem">Deixe esta aba aberta até terminar. Se fechar, o envio continua na próxima vez que abrir o estúdio neste computador.</p></div>';
      h += '<div class="caixa"><h4>Antes de gravar</h4>' + checagem().map(function(c){ return '<div class="check"><i class="' + c[0] + '">' + IC[c[0]] + '</i><span>' + esc(c[1]) + '</span></div>'; }).join('')
        + (S.net && !S.net.medindo && !gravando() ? '<button class="mini-tog" type="button" data-acao="medirNet" style="margin-top:.5rem">Medir a internet de novo</button>' : '') + '</div>';
      h += '<div class="caixa"><h4>Dicas</h4><p>Com fone de ouvido, o som da tela compartilhada' + (S.sala ? ' e a voz da sala não voltam' : ' não volta') + ' para o microfone.</p><p>Durante a gravação, não minimize esta janela. Para mexer em outra coisa, use outra janela ao lado.</p><p>Teclas: R grava e para, P pausa, M marca um momento, O marca um erro para cortar, setas trocam de seção ou de slide, 1 a 5 trocam a cena, F amplia o quadro. Com o microfone desligado, segure a barra de espaço para falar.</p></div>';
    } else if(S.aba === 'secoes' && S.conteudo === 'slides'){
      const n = nSlides();
      if(!n) h += '<p class="dica">' + (S.pdfCarregando ? 'Abrindo o PDF…' : 'Envie o PDF dos seus slides ou escreva os slides, na coluna da esquerda.') + '</p>';
      else {
        h += '<div class="blk-t"><span class="lab">Slides</span><span class="sub">' + n + '</span></div>';
        for(let i = 0; i < n; i++) h += '<button type="button" class="sec-l' + (i === S.slide ? ' on' : '') + '" data-slide="' + i + '"><b>' + (i + 1) + '</b><span>' + esc(tituloSlide(i) || 'Slide ' + (i + 1)) + '</span></button>';
        h += '<p class="dica" style="margin-top:.8rem">Durante a gravação, cada troca de slide vira capítulo sozinha.</p>';
      }
    } else if(S.aba === 'notas'){
      const ch = notaChave(), onde = notaOnde(), N = S.notas || {};
      const lista = S.conteudo === 'slides' ? Array.from({ length: nSlides() }, function(_, i){ return 'sl:' + slUsa() + ':' + i; }) : (S.conteudo === 'unidade' && S.unidade) ? S.secoes.map(function(x){ return 'u' + S.unidade.id + ':' + x.id; }) : [];
      const com = lista.filter(function(k){ return String(N[k] || '').trim(); }).length;
      h += '<div class="blk-t"><span class="lab">Só você vê</span>' + (onde ? '<span class="sub">' + esc(onde) + '</span>' : '') + '</div>'
        + ((S.conteudo === 'unidade' && !S.unidade) || (S.conteudo === 'slides' && !nSlides()) ? '<p class="dica">Escolha ' + (S.conteudo === 'slides' ? 'os slides' : 'a unidade') + ' primeiro: cada ' + (S.conteudo === 'slides' ? 'slide' : 'seção') + ' tem a sua nota.</p>'
          : '<textarea class="inp nota-tp" id="notaTxt" data-chave="' + esc(ch) + '" placeholder="O que falar ' + (S.conteudo === 'slides' ? 'neste slide' : S.conteudo === 'unidade' ? 'nesta seção' : 'nesta aula') + ': a pergunta para abrir, o exemplo, o que cai na prova…">' + esc(N[ch] || '') + '</textarea>')
        + '<p class="dica">As notas ' + (S.conteudo === 'slides' ? 'acompanham o slide no ar' : S.conteudo === 'unidade' ? 'acompanham a seção no ar' : 'valem para a aula toda') + ' e nunca entram na gravação.' + (lista.length ? ' ' + com + ' de ' + lista.length + (S.conteudo === 'slides' ? ' slides' : ' seções') + ' com nota.' : '') + '</p>'
        + '<button class="btn btn-sm" type="button" data-acao="tpNotas" style="width:100%">' + (S.conteudo === 'slides' ? 'Mostrar a nota de cada slide no teleprompter' : 'Levar as notas para o teleprompter') + '</button>'
        + '<p class="dica" style="margin-top:.5rem">' + (S.conteudo === 'slides' ? 'O teleprompter mostra a nota do slide no ar e troca junto com o slide. ' : '') + 'Ele abre numa janelinha por cima de tudo: arraste-a para logo abaixo da câmera, para ler olhando quase para a lente.</p>';
    } else if(S.aba === 'secoes'){
      if(S.conteudo !== 'unidade' || !S.unidade) h += '<p class="dica">Com a unidade no quadro, as seções dela aparecem aqui: clique para ir a uma.</p>';
      else if(!S.secoes.length) h += '<p class="dica">' + (S.unidPronta ? 'Esta unidade não tem seções.' : 'Abrindo a unidade…') + '</p>';
      else h += '<div class="blk-t"><span class="lab">Seções da unidade</span><span class="sub">' + S.secoes.length + '</span></div>' + S.secoes.map(function(s, i){ return '<button type="button" class="sec-l' + (s.id === S.secAtual ? ' on' : '') + '" data-secao="' + esc(s.id) + '"><b>' + (i + 1) + '</b><span>' + esc(s.titulo || 'Seção ' + (i + 1)) + '</span></button>'; }).join('')
        + '<p class="dica" style="margin-top:.8rem">Durante a gravação, cada troca de seção vira capítulo sozinha.</p>';
    } else {
      h += '<div class="blk-t"><span class="lab">Capítulos da gravação</span><span class="sub">' + S.marcas.length + '</span></div>';
      h += S.marcas.length ? capitulosHTML(true) : '<p class="dica">Durante a gravação, cada troca de seção da unidade vira capítulo sozinha. Use o Marcador (tecla M) para marcar outro momento e o Ops (tecla O) para marcar um erro que a edição vai cortar.</p>';
    }
    $('#painel').innerHTML = h;
  }
  function renderBarra(){
    const camOk = !!(S.real.cam && S.real.cam.getVideoTracks().length), micOk = !!(S.real.cam && S.real.cam.getAudioTracks().length);
    const it = itemAtual(), i = it ? it.i : -1;
    const nav = it ? it.nome + ' ' + (i + 1) + ' / ' + it.n : '';
    const q = QUAL[S.qualidade];
    $('#ctrl').innerHTML = '<div class="gr"><button class="rbtn ' + (micAberto() && micOk ? '' : 'off') + (S.ptt ? ' ptt' : '') + '" type="button" data-acao="meuMic" title="' + (S.mic ? 'Microfone ligado (clique para desligar)' : 'Microfone desligado: clique para ligar, ou segure a barra de espaço para falar') + '"' + (micOk ? '' : ' disabled') + '>' + (micAberto() ? IC.mic : IC.micOff) + '</button><button class="rbtn ' + (S.camOn && camOk ? '' : 'off') + '" type="button" data-acao="minhaCam" title="Câmera"' + (camOk ? '' : ' disabled') + '>' + (S.camOn ? IC.cam : IC.camOff) + '</button><div class="medidor" id="medidor">' + '<span></span>'.repeat(8) + '</div>' + (S.ptt ? '<span class="ptt-tx">Falando</span>' : '') + '</div>'
      + (nav ? '<div class="nav-sec"><button class="rbtn" type="button" data-acao="ant" title="' + (it.nome === 'Slide' ? 'Slide anterior' : 'Seção anterior') + ' (seta para a esquerda)"' + (i > 0 ? '' : ' disabled') + '>' + IC.ant + '</button><span>' + nav + '</span><button class="rbtn" type="button" data-acao="prox" title="' + (it.nome === 'Slide' ? 'Próximo slide' : 'Próxima seção') + ' (seta para a direita)"' + (i < it.n - 1 ? '' : ' disabled') + '>' + IC.prox + '</button></div>' : '')
      + '<div class="esp"></div>'
      + (!dirige() ? '<div class="gr">' + Sala.barraConvidado() + '</div>' : '<div class="gr"><button class="gravar' + (gravando() ? ' parar' : '') + '" type="button" data-acao="gravar"' + (S.rec === 'contando' || (S.sala && !gravando() && Sala.gravandoOutro()) ? ' disabled' : '') + (S.sala && !gravando() && Sala.gravandoOutro() ? ' title="' + esc(Sala.gravandoOutro().nome) + ' está gravando: um de cada vez"' : '') + '><i></i><span>' + (gravando() ? 'Parar e salvar' : S.rec === 'contando' ? 'Começando…' : 'Gravar') + '</span></button>')
      + (dirige() && gravando() ? '<button class="rbtn' + (S.rec === 'pausado' ? ' on' : '') + '" type="button" data-acao="pausar" title="Pausar (tecla P)">' + IC.pausa + '</button><button class="rbtn" type="button" data-acao="marcar" title="Marcador (tecla M)">' + IC.marca + '</button><button class="rbtn" type="button" data-acao="ops" title="Ops: marcar um erro para cortar (tecla O)">' + IC.ops + '</button>' : '') + (dirige() ? '</div>' : '')
      + '<div class="esp"></div>' + (dirige() ? '<button class="rbtn' + (S.tp.aberto ? ' on' : '') + '" type="button" data-acao="tp" title="Teleprompter: o seu roteiro, só você vê">' + IC.tp + '</button>' : '') + '<button class="rbtn' + (S.enquadrando ? ' on' : '') + '" type="button" data-acao="meuEnq" title="Enquadrar a minha câmera">' + IC.enq + '</button>'
      + (dirige() ? '<span class="qual">' + S.qualidade + ' · ' + S.fps + ' qps · ' + num(q.gbh, 1) + ' GB/h</span>' : '');
    if(S.sala) Sala.midia();
  }
  function renderTopo(){
    const st = $('#recSt');
    // na sala, todos veem quando alguém grava (e quem)
    const outro = S.sala && !gravando() && S.rec !== 'contando' ? Sala.gravandoOutro() : null;
    if(outro){ st.className = 'rec-st ' + (outro.st === 'pausado' ? 'pausado' : 'gravando'); $('#recTxt').textContent = (outro.st === 'pausado' ? 'Pausado ' : 'Gravando ') + (cuida() && outro.seg != null ? fmt(outro.seg) + ' ' : '') + '· ' + outro.nome; return; }
    st.className = 'rec-st ' + S.rec;
    $('#recTxt').textContent = S.rec === 'gravando' ? 'Gravando ' + fmt(tempo()) : S.rec === 'pausado' ? 'Pausado ' + fmt(tempo()) : S.rec === 'contando' ? 'Começando…' : 'Pronto para gravar';
    if(S.sala) Sala.pintarAr();
  }
  function renderEnvio(){
    const lista = Envio.lista().filter(function(x){ return !x.pronto; });
    const el = $('#envioSt');
    if(!lista.length){ el.hidden = true; }
    else {
      const tot = lista.reduce(function(a, x){ return a + x.total; }, 0), env = lista.reduce(function(a, x){ return a + x.enviados; }, 0);
      const erro = lista.find(function(x){ return x.erro; }), msg = lista.find(function(x){ return x.msg; });
      el.hidden = false;
      el.className = 'envio-st' + (erro || msg ? ' at' : '');
      el.textContent = erro ? 'Envio parado' : msg ? 'Esperando a internet · ' + tamanho(tot - env) + ' guardados' : (lista.every(function(x){ return x.fim; }) ? 'Enviando ' + (tot ? Math.floor(env / tot * 100) : 0) + '%' : 'Enviado ' + tamanho(env));
      el.title = (erro && erro.erro) || (msg && msg.msg) || 'A gravação sobe para a Falcon enquanto você grava.';
    }
    const box = $('#salvarEnvio');
    if(box){
      const j = $('#janelas .janela'), x = j && Envio.info(j.dataset.chave);
      if(!x) box.innerHTML = '<div class="caixa ouro" style="margin-bottom:1rem"><p><b>Enviado.</b> A gravação já está guardada na Falcon.</p></div>';
      else { const pct = x.total ? Math.floor(x.enviados / x.total * 100) : 0; box.innerHTML = '<div class="caixa' + (x.erro ? ' verm' : ' ouro') + '" style="margin-bottom:1rem"><p>' + (x.pronto ? '<b>Enviado.</b> A gravação já está guardada na Falcon.' : x.erro ? esc(x.erro) : 'Subindo para a Falcon: ' + pct + '% de ' + tamanho(x.total) + '. Pode salvar e continuar gravando; o envio segue por trás.') + (x.msg && !x.erro && !x.pronto ? '<br><span class="dica">' + esc(x.msg) + '</span>' : '') + '</p><div class="barra-prog"><i style="width:' + (x.pronto ? 100 : pct) + '%"></i></div></div>'; }
    }
    if(S.aba === 'antes' && !document.activeElement.closest('#painel')) renderPainel();
  }
  function render(){ renderTopo(); renderFontes(); renderDispositivos(); aplicar(false); renderCenas(); renderPainel(); renderBarra(); renderTP(); renderEnvio(); if(S.sala) Sala.render(); Extras.aoRender(); }
  const renderTudo = function(){ render(); };   // a sala tem um render() só dela; quando ela liga, tudo se redesenha

  // ── medidor de som e luz da câmera ──
  function ligarMedidores(){
    setInterval(function(){
      const bars = $$('#medidor span'); if(!bars.length) return;
      const nv = nivelMic(), n = nv / 140;
      if(analisador && micAberto()){
        // estouro: a onda do som batendo no teto (amostras a 98% ou mais do máximo); o aviso fica 5 s depois do último
        analisador.getByteTimeDomainData(bufOnda);
        let pico = 0; for(let i = 0; i < bufOnda.length; i++){ const d = Math.abs(bufOnda[i] - 128); if(d > pico) pico = d; }
        if(pico >= 126) S.estouroAte = performance.now() + 5000;
        const est = performance.now() < S.estouroAte;
        if(est !== S.estourando){ S.estourando = est; if(S.aba === 'antes') renderPainel(); }
        if(nv > 22 && !S.vozVista){ S.vozVista = true; if(S.aba === 'antes') renderPainel(); }
      }
      bars.forEach(function(b, i){ const v = Math.max(0.08, Math.min(1, n * (1.3 - i * 0.09))); b.style.height = (v * 100) + '%'; b.style.background = i > 5 && v > 0.8 ? 'var(--amber)' : 'var(--green)'; });
    }, 120);
    // luz: o meio da imagem (o rosto) comparado às bordas, numa imagem pequena, a cada 3 s
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 36;
    const g = cv.getContext('2d', { willReadFrequently: true });
    setInterval(function(){
      const v = $('#camVideo');
      if(!ehCamPronta() || !v || !v.videoWidth || gravando()) return;
      try{
        g.drawImage(v, 0, 0, 64, 36);
        const d = g.getImageData(0, 0, 64, 36).data;
        let mc = 0, nc = 0, mb = 0, nb = 0;
        for(let y = 0; y < 36; y++) for(let x = 0; x < 64; x++){
          const i = (y * 64 + x) * 4, l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
          if(x > 20 && x < 44 && y > 6 && y < 26){ mc += l; nc++; } else { mb += l; nb++; }
        }
        mc /= nc; mb /= nb;
        const luz = mc < 55 ? 'escuro' : (mb - mc > 45 && mc < 110) ? 'contraluz' : 'ok';
        if(luz !== S.luz){ S.luz = luz; if(S.aba === 'antes') renderPainel(); }
      }catch(_){}
    }, 3000);
  }

  // ═══════════════════════════ CONFIGURAÇÕES ═══════════════════════════
  function abrirConfig(){
    const q = QUAL[S.qualidade], gbh = q.gbh * (S.fps === 60 ? 1.4 : 1), horas = (LIMITE / 1073741824) / gbh, bloq = gravando();
    janela('<span class="lab">Qualidade e som</span><h2>Como gravar</h2>' + (bloq ? '<p class="sub">Para mudar, pare a gravação.</p>' : '')
      + '<div class="field"><label>Tamanho do vídeo</label><div class="seg" data-grupo="qualidade">' + Object.keys(QUAL).map(function(k){ return '<button type="button" class="' + (S.qualidade === k ? 'on' : '') + '" data-v="' + k + '"' + (bloq ? ' disabled' : '') + '>' + k + '</button>'; }).join('') + '</div></div>'
      + '<div class="field"><label>Quadros por segundo</label><div class="seg" data-grupo="fps"><button type="button" class="' + (S.fps === 30 ? 'on' : '') + '" data-v="30"' + (bloq ? ' disabled' : '') + '>30 · aula</button><button type="button" class="' + (S.fps === 60 ? 'on' : '') + '" data-v="60"' + (bloq ? ' disabled' : '') + '>60 · tela com movimento</button></div></div>'
      + '<p class="dica" style="margin:-.4rem 0 1rem">Cerca de ' + num(gbh, 1) + ' GB por hora. Uma gravação vai até 5 GB (umas ' + num(horas, 1) + ' h nesta qualidade); perto disso, o estúdio para e salva sozinho. O vídeo sai em ' + S.qualidade + ' quando o quadro na sua tela tem pelo menos esse tamanho; menor que isso, sai do tamanho do quadro.</p>'
      + '<span class="lab">Som</span>' + [['eco', 'Tirar o eco', 'Quando o som sai pela caixa, sem fone'], ['ruido', 'Tirar o ruído de fundo', 'Ventilador, rua, teclado'], ['ganho', 'Volume automático', 'Equilibra quando você fala mais alto ou mais baixo'], ['musica', 'Modo música', 'Desliga os três filtros para tocar um áudio ou um instrumento']].map(function(x){ return '<div class="tog' + (S.audio[x[0]] ? ' on' : '') + (bloq ? '' : '') + '" data-tog="audio.' + x[0] + '"><span>' + x[1] + '<small>' + x[2] + '</small></span><span class="tg"></span></div>'; }).join('')
      + '<div style="height:1rem"></div><span class="lab">Gravação</span>'
      + '<div class="tog' + (S.contagem ? ' on' : '') + '" data-tog="contagem"><span>Contagem 3, 2, 1 antes de gravar</span><span class="tg"></span></div>'
      + '<div class="tog' + (S.desfoque ? ' on' : '') + '" data-tog="desfoque"><span>Desfocar o fundo<small>Esconde a casa sem tela verde. Roda no seu computador; em computadores mais fracos, pode pesar.</small></span><span class="tg"></span></div>'
      + '<div class="tog' + (S.espelho ? ' on' : '') + '" data-tog="espelho"><span>Espelhar a câmera<small>Como num espelho: o seu gesto para a direita aparece para a direita. Desligue se houver texto atrás de você.</small></span><span class="tg"></span></div>'
      + '<div class="jan-pe"><button class="btn btn-primary" type="button" data-fechar="1">Pronto</button></div>');
  }
  function abrirNome(){
    janela('<span class="lab">Nome e cargo</span><h2>Como você aparece</h2><p class="sub">Aparecem embaixo da câmera, quando ela está grande no quadro. Ficam guardados neste evento.</p>'
      + '<div class="field"><label for="nmNome">Nome</label><input class="inp" id="nmNome" maxlength="80" value="' + esc(S.nomeTxt) + '"></div>'
      + '<div class="field"><label for="nmCargo">Cargo</label><input class="inp" id="nmCargo" maxlength="120" value="' + esc(S.cargoTxt) + '"></div>'
      + '<div class="jan-pe"><button class="btn" type="button" data-fechar="1">Cancelar</button><button class="btn btn-primary" type="button" data-acao="nomeSalvar">Salvar</button></div>');
  }
  function sair(){
    if(gravando()){ toast('Pare a gravação antes de sair.'); return; }
    if(S.sala && Sala.noAr()){ toast('A transmissão está no ar: tire do ar antes de sair.'); return; }
    if(S.sala && Sala.perguntarFim(true)) return;   // ainda há gente assistindo: encerrar para todos?
    sairJa();
  }
  function sairJa(){
    if(Envio.ocupado()){
      janela('<span class="lab">Sair do estúdio</span><h2>O envio ainda não terminou</h2><p class="sub">Se sair agora, a gravação fica guardada neste computador e termina de subir na próxima vez que você abrir o estúdio nele.</p><div class="jan-pe"><button class="btn" type="button" data-acao="sairMesmo">Sair mesmo assim</button><button class="btn btn-primary" type="button" data-fechar="1">Ficar até terminar</button></div>');
      return;
    }
    sairMesmo();
  }
  function sairMesmo(){
    window.__saindo = true;
    if(S.sala) Sala.sair();
    if(window.opener){ try{ window.close(); }catch(_){} }
    setTimeout(function(){ location.href = 'admin.html'; }, 200);
  }

  // ═══════════════════════════ UNIDADES DA MATÉRIA ═══════════════════════════
  let _unidP = null;
  function unidadesDaMateria(){
    if(_unidP) return _unidP;
    const sid = S.ev && S.ev.subject_id;
    if(!sid){ S.unidades = []; return (_unidP = Promise.resolve([])); }
    _unidP = (async function(){
      const ord = function(a, b){ return (Number(a.position) || 0) - (Number(b.position) || 0) || Number(a.id) - Number(b.id); };
      const mr = await conteudo().from('modules').select('id, title, number, position').eq('subject_id', sid);
      const mods = (mr.data || []).sort(ord);
      if(!mods.length){ S.unidades = []; return []; }
      const cr = await conteudo().from('course_chapters').select('id, module_id, position').in('module_id', mods.map(function(m){ return m.id; }));
      const caps = (cr.data || []).sort(ord);
      if(!caps.length){ S.unidades = []; return []; }
      const ur = await conteudo().from('units').select('id, title, number, position, course_chapter_id').in('course_chapter_id', caps.map(function(c){ return c.id; }));
      const uns = (ur.data || []).sort(ord), out = [];
      mods.forEach(function(m){ caps.filter(function(c){ return String(c.module_id) === String(m.id); }).forEach(function(c){ uns.filter(function(u){ return String(u.course_chapter_id) === String(c.id); }).forEach(function(u){ out.push({ id: u.id, titulo: u.title || '', numero: u.number || '', modulo: m.id }); }); }); });
      S.unidades = out;
      return out;
    })();
    return _unidP;
  }
  async function escolherUnidade(id){
    const u = (S.unidades || []).find(function(x){ return String(x.id) === String(id); }) || null;
    S.unidade = u;
    carregarUnidade();
    aplicar(true); renderFontes(); renderCenas(); renderPainel();
    $('#evSub').textContent = subtitulo();
    if(S.ev){
      const pr = S.sala && S.sala.papel === 'gerente' ? conteudo().rpc('estudio_salvar_estado', { p_evento: S.ev.id, p_estado: S.ev.estado || {}, p_unit: u ? u.id : null, p_mudar_unidade: true })
        : conteudo().from('estudio_eventos').update({ unit_id: u ? u.id : null }).eq('id', S.ev.id);
      pr.then(function(r){ if(r.error) console.warn('[estúdio] unidade', r.error.message); });
      S.ev.unit_id = u ? u.id : null;
    }
    if(S.sala) salvarEvento();   // a sala recebe a unidade nova
  }
  function subtitulo(){ return [S.materia, S.unidade ? (S.unidade.numero ? 'Unidade ' + S.unidade.numero + ' · ' : '') + S.unidade.titulo : ''].filter(Boolean).join(' · '); }

  // ═══════════════════════════ COLUNAS E TAMANHO DO QUADRO ═══════════════════════════
  // Pedido do dono (04/12/2026): as colunas mudam de largura (alça entre a coluna e o quadro; duplo clique volta ao
  // padrão), recolhem (botão no alto da coluna, teclas [ e ]; recolhida, vira um trilho fino que abre com um clique) e
  // a alça embaixo do quadro muda o tamanho dele (para baixo, quadro maior; a área das ferramentas fica menor e rola).
  // Sem essa alça, recolher as colunas quase não aumentaria o quadro: num notebook, quem limita é a altura da janela.
  // --res é o espaço reservado embaixo do quadro (a altura dele = altura do centro − --res). Cada pessoa tem a sua tela:
  // tudo fica guardado no navegador, não no evento. Gravando, pode mexer: o vídeo sai no mesmo tamanho (o gravador
  // ajusta) e, quanto maior o quadro na tela, mais nítido.
  const Colunas = (function(){
    const CHAVE = 'falcon-estudio-colunas', CENTRO_MIN = 480, TRILHO = 34, PASSO = 16;
    const LIM = { esq: [200, 440], dir: [260, 560] };
    let C = {};
    try{ C = JSON.parse(localStorage.getItem(CHAVE) || '{}') || {}; }catch(_){ C = {}; }
    if(!C || typeof C !== 'object') C = {};
    const salvar = function(){ try{ localStorage.setItem(CHAVE, JSON.stringify(C)); }catch(_){} };
    const est = function(){ return $('#estudio'); };
    const estreita = function(){ return window.innerWidth <= 980; };
    const padrao = function(l){ return window.innerWidth <= 1180 ? (l === 'esq' ? 230 : 280) : (l === 'esq' ? 260 : 318); };
    const fechada = function(l){ return !!C[l + 'F']; };
    const largura = function(l){ return fechada(l) ? TRILHO : limitar(l, C[l] == null ? padrao(l) : C[l]); };
    // o quadro nunca fica com menos de CENTRO_MIN de largura por causa das colunas
    function limitar(l, v){
      const outra = l === 'esq' ? 'dir' : 'esq';
      const outraL = fechada(outra) ? TRILHO : clamp(C[outra] == null ? padrao(outra) : C[outra], LIM[outra][0], LIM[outra][1]);
      return Math.round(clamp(v, LIM[l][0], Math.max(LIM[l][0], Math.min(LIM[l][1], window.innerWidth - outraL - CENTRO_MIN))));
    }
    function aplicar(){
      const e = est(); if(!e) return;
      e.classList.toggle('esq-fechada', !estreita() && fechada('esq'));
      e.classList.toggle('dir-fechada', !estreita() && fechada('dir'));
      ['esq', 'dir'].forEach(function(l){
        if(C[l] == null || estreita()) e.style.removeProperty('--col-' + l);
        else e.style.setProperty('--col-' + l, limitar(l, C[l]) + 'px');
      });
      if(C.res == null || estreita()) e.style.removeProperty('--res');
      else e.style.setProperty('--res', Math.round(C.res) + 'px');
      const b = $('#bast'); if(b) b.classList.toggle('recolhido', !!C.foraF);
      rotular();
    }
    // o trilho da direita diz o que tem na coluna e mostra o número de quem espera ou pediu para subir
    function rotular(){
      const t = $('#trilhoDirT'); if(t) t.textContent = S.sala ? 'Sala' : 'Painel';
      const n = $('#trilhoDirN'); if(!n) return;
      const k = S.sala && dirige() ? S.sala.espera.length + Array.from(S.sala.pessoas.values()).filter(function(p){ return p.pediu && S.sala.palco.indexOf(p.uid) < 0; }).length : 0;
      n.hidden = !k; n.textContent = k ? String(k) : '';
    }
    function alternar(l){
      if(estreita()) return;
      // ampliado, as colunas estão escondidas: sai do ampliado e abre a coluna pedida
      if(S.ampliado){ const a = $('[data-acao="ampliar"]'); if(a) a.click(); C[l + 'F'] = false; }
      else C[l + 'F'] = !C[l + 'F'];
      salvar(); aplicar();
      // o foco não fica num botão que sumiu
      const foco = document.activeElement;
      if(foco && foco.closest && foco.closest('.col') && !foco.offsetParent){ const v = fechada(l) ? $((l === 'esq' ? '#colEsq' : '#colDir') + ' .trilho') : $((l === 'esq' ? '#colEsq' : '#colDir') + ' .col-rec'); if(v) v.focus(); }
    }
    // a área "Fora do palco" (coluna da direita) recolhe e abre
    function alternarFora(){ C.foraF = !C.foraF; salvar(); aplicar(); const c = $('#bast .bast-cab'); if(c) c.setAttribute('aria-expanded', C.foraF ? 'false' : 'true'); }
    // a altura do quadro: o espaço embaixo dele (--res), entre "ferramentas com pelo menos 64 px" e "quadro com 180 px"
    function limitesRes(){
      const c = $('.centro'), p = $('#prog'), cb = $('#centroBaixo');
      const H = c.clientHeight, fixo = H - p.getBoundingClientRect().height - cb.offsetHeight;
      return { H: H, min: Math.ceil(fixo + 64), max: Math.max(Math.ceil(fixo + 64), Math.floor(H - 180)) };
    }
    function arrastar(alca, ev){
      if(ev.button !== 0 || estreita() || S.ampliado) return;
      ev.preventDefault();
      const lado = alca.dataset.lado, r = est().getBoundingClientRect(), limR = lado ? null : limitesRes();
      const topoQ = lado ? 0 : $('#prog').getBoundingClientRect().top;
      alca.classList.add('arrastando'); document.body.classList.add(lado ? 'arrastando-col' : 'arrastando-linha');
      try{ alca.setPointerCapture(ev.pointerId); }catch(_){}
      let pedido = 0, ultimo = null;
      const mover = function(e){
        ultimo = e;
        if(pedido) return;
        pedido = requestAnimationFrame(function(){
          pedido = 0;
          if(lado === 'esq'){ C.esq = limitar('esq', ultimo.clientX - r.left); C.esqF = false; }
          else if(lado === 'dir'){ C.dir = limitar('dir', r.right - ultimo.clientX); C.dirF = false; }
          else C.res = clamp(limR.H - (ultimo.clientY - topoQ), limR.min, limR.max);
          aplicar();
        });
      };
      const soltar = function(){
        alca.removeEventListener('pointermove', mover); alca.removeEventListener('pointerup', soltar); alca.removeEventListener('pointercancel', soltar);
        if(pedido){ cancelAnimationFrame(pedido); pedido = 0; }
        alca.classList.remove('arrastando'); document.body.classList.remove('arrastando-col', 'arrastando-linha');
        salvar(); setTimeout(function(){ ajustarUnid(); redesenhar(); }, 50);
      };
      alca.addEventListener('pointermove', mover); alca.addEventListener('pointerup', soltar); alca.addEventListener('pointercancel', soltar);
    }
    function voltarPadrao(alca){
      const lado = alca.dataset.lado;
      if(lado) delete C[lado]; else delete C.res;
      salvar(); aplicar(); setTimeout(function(){ ajustarUnid(); redesenhar(); }, 50);
    }
    // pelo teclado: setas mudam 16 px; Enter recolhe a coluna
    function tecla(alca, e){
      const lado = alca.dataset.lado, k = e.key;
      let feito = true;
      if(lado && (k === 'ArrowLeft' || k === 'ArrowRight')){ const d = (k === 'ArrowRight' ? 1 : -1) * (lado === 'esq' ? 1 : -1) * PASSO; C[lado] = limitar(lado, largura(lado) + d); C[lado + 'F'] = false; }
      else if(lado && k === 'Enter') alternar(lado);
      else if(!lado && (k === 'ArrowUp' || k === 'ArrowDown')){ const L = limitesRes(); C.res = clamp((C.res == null ? L.H - $('#prog').getBoundingClientRect().height : C.res) + (k === 'ArrowUp' ? PASSO : -PASSO), L.min, L.max); }
      else feito = false;
      if(!feito) return;
      e.preventDefault(); e.stopPropagation();
      salvar(); aplicar(); setTimeout(function(){ ajustarUnid(); redesenhar(); }, 50);
    }
    function ligar(){
      ['#alcaEsq', '#alcaDir', '#alcaBaixo'].forEach(function(s){
        const a = $(s); if(!a) return;
        a.addEventListener('pointerdown', function(e){ arrastar(a, e); });
        a.addEventListener('dblclick', function(){ voltarPadrao(a); });
        a.addEventListener('keydown', function(e){ tecla(a, e); });
      });
      window.addEventListener('resize', aplicar);
      aplicar();
    }
    // abre a coluna (se estiver recolhida, ou se o quadro estiver ampliado); na tela estreita as colunas não recolhem
    function abrir(l){ if(estreita()) return; if(S.ampliado || fechada(l)) alternar(l); }
    return { ligar: ligar, aplicar: aplicar, rotular: rotular, alternar: alternar, abrir: abrir, alternarFora: alternarFora, foraRecolhido: function(){ return !!C.foraF; } };
  })();

  // ═══════════════════════════ CLIQUES E TECLAS ═══════════════════════════
  function ligarCliques(){
    document.addEventListener('pointerdown', function(){ if(ctxAudio && ctxAudio.state === 'suspended') ctxAudio.resume().catch(function(){}); }, true);
    document.addEventListener('click', async function(e){
      const t = e.target;
      if(t.closest('[data-fechar]') || t.matches('[data-fechar-fundo]')){ fechar(); return; }
      const a = t.closest('[data-acao]');
      if(a){
        const ac = a.dataset.acao;
        if(ac === 'config') abrirConfig();
        else if(ac === 'relogio'){ if(dirige()) Relogio.abrir(); }
        else if(ac === 'relPlay'){ if(dirige()) Relogio.play(); }
        else if(ac === 'relZerar'){ if(dirige()) Relogio.zerar(); }
        else if(ac === 'relDesligar'){ if(dirige()) Relogio.desligar(); }
        else if(ac === 'ampliar'){ S.ampliado = !S.ampliado; $('#estudio').classList.toggle('ampliado', S.ampliado); a.classList.toggle('on', S.ampliado); setTimeout(function(){ ajustarUnid(); redesenhar(); }, 50); }
        else if(ac === 'colEsq' || ac === 'colDir') Colunas.alternar(ac === 'colEsq' ? 'esq' : 'dir');
        else if(ac === 'foraRecolher') Colunas.alternarFora();
        else if(ac === 'sair') sair();
        else if(ac === 'sairMesmo') sairMesmo();
        else if(ac === 'sairSem'){ fechar(); sairJa(); }
        else if(ac === 'gravar') gravar();
        else if(ac === 'pausar') pausar();
        else if(ac === 'marcar') marcar(false);
        else if(ac === 'ops') marcar(true);
        else if(ac === 'ant') passo(-1);
        else if(ac === 'prox') passo(1);
        else if(ac === 'meuMic'){ S.mic = !S.mic; S.ptt = false; if(S.real.cam) S.real.cam.getAudioTracks().forEach(function(x){ x.enabled = S.mic; }); aplicar(false); renderBarra(); renderPainel(); }
        else if(ac === 'minhaCam'){ S.camOn = !S.camOn; if(S.real.cam) S.real.cam.getVideoTracks().forEach(function(x){ x.enabled = S.camOn; }); aplicar(true); renderBarra(); renderCenas(); renderDispositivos(); }
        else if(ac === 'gravacoes') abrirGravacoes();
        else if(ac === 'como') abrirComo();
        else if(ac === 'recursos'){ if(window.EstudioRecursos) window.EstudioRecursos.abrir(); }
        else if(ac === 'medirNet') testarInternet();
        else if(ac === 'slPdf'){ if(gravando()){ toast('Para trocar o PDF, pare a gravação.'); return; } $('#slArquivo').click(); }
        else if(ac === 'slEscrever') abrirEditorSlides();
        else if(ac === 'slAdd'){ _slEd.push({ k: '', h: '', li: [] }); pintarEditorSlides(); const c = $$('.sl-card'); if(c.length) c[c.length - 1].scrollIntoView({ block: 'nearest' }); }
        else if(ac === 'slSalvar') salvarSlidesEscritos();
        else if(ac === 'slSecoes'){
          const temTexto = _slEd.some(function(x){ return x.h || x.li.length; });
          if(temTexto && !a.dataset.conf){ a.dataset.conf = '1'; a.textContent = 'Isso troca os slides desta janela: clique de novo'; setTimeout(function(){ if(a.isConnected){ delete a.dataset.conf; a.textContent = 'Começar pelas seções da unidade'; } }, 5000); return; }
          _slEd = [{ k: S.materia || '', h: S.unidade.titulo || '', li: [] }].concat(S.secoes.map(function(x, i){ return { k: 'Seção ' + (i + 1), h: x.titulo || '', li: [] }; }));
          pintarEditorSlides();
        }
        else if(ac === 'tpNotas' && S.conteudo === 'slides'){
          if(!nSlides()){ toast('Escolha os slides primeiro, na coluna da esquerda.'); return; }
          S.tp.porSlide = true; S.tp.pos = 0;
          tpMostrar(); salvarEvento();
          toast('O teleprompter mostra a nota do slide no ar e troca junto com o slide.');
        }
        else if(ac === 'tpNotas'){
          const txt = notasRoteiro();
          if(!txt){ toast('Escreva alguma nota primeiro.'); return; }
          if(S.tp.texto.trim() && S.tp.texto !== txt && !a.dataset.conf){ a.dataset.conf = '1'; a.textContent = 'O teleprompter já tem um roteiro: clique de novo para trocar'; setTimeout(function(){ if(a.isConnected){ delete a.dataset.conf; a.textContent = 'Levar as notas para o teleprompter'; } }, 5000); return; }
          S.tp.texto = txt; S.tp.pos = 0; S.tp.secao = true;
          tpMostrar(tpSecao); salvarEvento();
          toast('As notas estão no teleprompter, acompanhando ' + (S.conteudo === 'slides' ? 'o slide.' : S.conteudo === 'unidade' ? 'a seção.' : 'a aula.'));
          if(a.isConnected){ delete a.dataset.conf; a.textContent = 'Levar as notas para o teleprompter'; }
        }
        else if(ac === 'tpNotasEd'){ const x = $('#tpTexto'), txt = notasRoteiro(); if(!txt){ toast('Ainda não há notas: escreva na aba Notas, à direita.'); return; } if(x) x.value = txt; const tg = $('[data-tp-tog="secao"]'); if(tg && !S.tp.secao){ S.tp.secao = true; tg.classList.add('on'); } }
        else if(ac === 'ligarCamera') ligarCamera();
        else if(ac === 'telaReal') telaReal();
        else if(ac === 'limparTracos'){ const k = chaveTraco(); delete S.tracos[k]; if(S.sala) Sala.tracos(k, { clr: 1 }); renderFerr(); redesenhar(); }
        else if(ac === 'padrao'){ const m = montarCena(); delete S.ajustes[m.cena]; Object.keys(S.forma).forEach(function(f){ if(f === m.cena || f.indexOf(m.cena + ':') === 0) delete S.forma[f]; }); aplicar(true); renderCenas(); salvarEvento(); toast('A cena voltou ao desenho padrão.'); }
        else if(ac === 'meuEnq'){ if(S.enquadrando) sairEnq(); else iniciarEnq(); renderBarra(); }
        else if(ac === 'tp') tpAcao(S.tp.aberto ? 'fechar' : 'abrir');
        else if(ac === 'tpSecoes'){
          const x = $('#tpTexto'); if(!x) return;
          const L = S.conteudo === 'slides' && nSlides() ? Array.from({ length: nSlides() }, function(_, i){ return 'Slide ' + (i + 1) + (tituloSlide(i) ? ' · ' + tituloSlide(i) : '') + ':'; }) : S.secoes.map(function(s, i){ return 'Seção ' + (i + 1) + ' · ' + s.titulo + ':'; });
          x.value = L.join('\n') + (x.value.trim() ? '\n' + x.value : '');
        }
        else if(ac === 'tpSalvar'){ S.tp.texto = $('#tpTexto').value; S.tp.pos = 0; fechar(); tpMostrar(); salvarEvento(); }
        else if(ac === 'editarNome') abrirNome();
        else if(ac === 'nomeSalvar'){ S.nomeTxt = ($('#nmNome').value || '').trim(); S.cargoTxt = ($('#nmCargo').value || '').trim(); fechar(); aplicar(false); salvarEvento(); }
        else if((ac === 'zoomMenos' || ac === 'zoomMais') && S.sala){ S.letraUnid = clamp((S.letraUnid || 1) * (ac === 'zoomMais' ? 1.1 : 1 / 1.1), 0.5, 2.2); ajustarUnid(); salvarEvento(); }
        else if(ac === 'zoomMenos' || ac === 'zoomMais'){ S.zoomUnid = clamp(zoomUnid() * (ac === 'zoomMais' ? 1.1 : 1 / 1.1), 0.4, 2); ajustarUnid(); salvarEvento(); }
        else if(Sala.acao(ac, a)){ /* a sala cuidou */ }
        else if(ac === 'salvar') salvarDados();
        else if(ac === 'descartar'){
          if(a.dataset.conf){ const j = $('#janelas .janela'); const ch = j && j.dataset.chave; fechar(); if(ch){ await Envio.descartar(ch); renderEnvio(); toast('Gravação descartada.'); } }
          else { a.dataset.conf = '1'; a.textContent = 'Clique de novo para descartar'; setTimeout(function(){ if(a.isConnected){ delete a.dataset.conf; a.textContent = 'Descartar'; } }, 4000); }
        }
        return;
      }
      if(t.closest('[data-enq]')){ iniciarEnq(); renderBarra(); return; }
      const ez = t.closest('[data-enq-z]'); if(ez){ S.enq.z = clamp(S.enq.z + 0.15 * Number(ez.dataset.enqZ), 1, 2.5); aplicarEnq(); return; }
      if(t.closest('[data-enq-centro]')){ S.enq = { x: 50, y: 50, z: 1 }; aplicarEnq(); return; }
      if(t.closest('[data-enq-ok]')){ sairEnq(); renderBarra(); return; }
      const tb = t.closest('[data-tp]'); if(tb){ tpAcao(tb.dataset.tp); return; }
      const tt = t.closest('[data-tp-tog]'); if(tt){ const k = tt.dataset.tpTog; S.tp[k] = !S.tp[k]; tt.classList.toggle('on'); if(k === 'porSlide'){ S.tp.pos = 0; renderTP(); salvarEvento(); } else { tpPos(); gravarAparelho(); } return; }
      const f = t.closest('[data-conteudo]');
      if(f){
        const v = f.dataset.conteudo || null;
        if(v === S.conteudo) return;
        S.conteudo = v;
        if(v === 'unidade' && !S.unidades) unidadesDaMateria().then(function(){ renderFontes(); });
        if(v === 'slides') carregarPdfSalvo();
        aplicar(true); renderFontes(); renderCenas(); renderPainel(); renderBarra(); salvarEvento();
        if(S.tp.aberto && S.tp.porSlide){ S.tp.pos = 0; renderTP(); }
        if(v === 'tela' && !S.real.tela) telaReal();
        return;
      }
      const c = t.closest('[data-cena]'); if(c){ S.cena = c.dataset.cena; aplicar(true); renderCenas(); salvarEvento(); return; }
      if(Sala.clique(t)) return;
      const sc = t.closest('[data-secao]'); if(sc){ irSecao(sc.dataset.secao); return; }
      const sl = t.closest('[data-slide]'); if(sl){ mudarSlide(Number(sl.dataset.slide)); return; }
      const ga = t.closest('[data-assistir]'); if(ga){ assistirGravacao(ga.dataset.assistir); return; }
      const gb = t.closest('[data-baixar]'); if(gb){ baixarGravacao(gb.dataset.baixar); return; }
      const ge = t.closest('[data-grav-enq]');
      if(ge && window.__estudioEnquetes){ const g = _gravs.find(function(x){ return String(x.id) === ge.dataset.gravEnq; }); window.__estudioEnquetes.daGravacao(Number(ge.dataset.gravEnq), g && g.titulo); return; }
      const gc = t.closest('[data-grav-chat]');
      if(gc && window.__estudioChat){ const g = _gravs.find(function(x){ return String(x.id) === gc.dataset.gravChat; }); window.__estudioChat.daGravacao(Number(gc.dataset.gravChat), g && g.titulo); return; }
      const pl = t.closest('[data-pular]'); if(pl){
        const v = $('#gPlayer'), fr = $('#gVimeo'), sec = Number(pl.dataset.pular) || 0;
        if(v){ v.currentTime = sec; v.play().catch(function(){}); }
        else if(fr) fr.src = String(fr.src).split('#')[0] + '#t=' + Math.floor(sec) + 's';   // o player do Vimeo começa no minuto pelo #t=
        return;
      }
      const sm = t.closest('[data-sl-mover]'); if(sm){ const i = Number(sm.dataset.i), j = i + Number(sm.dataset.slMover); if(j >= 0 && j < _slEd.length){ const x = _slEd[i]; _slEd[i] = _slEd[j]; _slEd[j] = x; pintarEditorSlides(); } return; }
      const sx = t.closest('[data-sl-tirar]'); if(sx){ _slEd.splice(Number(sx.dataset.slTirar), 1); if(!_slEd.length) _slEd.push({ k: '', h: '', li: [] }); pintarEditorSlides(); return; }
      const tm = t.closest('[data-tirar-marca]'); if(tm){ S.marcas.splice(Number(tm.dataset.tirarMarca), 1); const g = $('#gCaps'); if(g) g.innerHTML = capitulosHTML(true); renderPainel(); return; }
      const co = t.closest('[data-cor]'); if(co){ S.cor[S.ferr] = co.dataset.cor; renderFerr(); return; }
      const lb = t.closest('[data-larg]'); if(lb){ S.larg[S.ferr] = Number(lb.dataset.larg); renderFerr(); return; }
      const sg = t.closest('.seg button');
      if(sg && !sg.disabled){
        const grupo = sg.parentElement.dataset.grupo, v = sg.dataset.v;
        $$('button', sg.parentElement).forEach(function(b){ b.classList.toggle('on', b === sg); });
        if(grupo === 'forma'){
          const m = montarCena(), selCh = selAtual(m.L), k = m.L.find(function(x){ return x.tipo === 'cam' && x.chave === selCh; }) || m.L.find(function(x){ return x.tipo === 'cam'; });
          if(k){
            S.forma[k.dest ? m.cena : m.cena + ':' + k.chave] = v;
            let w = k.w, h = k.h;
            if(v === 'circ'){ w = Math.min(w, 0.3); h = w * 16 / 9; } else if(k.cls === 'circ') h = w;   // volta ao 16:9
            const cx = k.x + k.w / 2, cy = k.y + k.h / 2;
            (S.ajustes[m.cena] = S.ajustes[m.cena] || {})[k.chave] = { x: clamp(cx - w / 2, 0, 1 - w), y: clamp(cy - h / 2, 0, 1 - h), w: w, h: h, z: k.z };
          }
          aplicar(true); renderCenas(); salvarEvento();
        }
        else if(grupo === 'ferr') usarFerr(v);
        else if(grupo === 'relTipo' || grupo === 'relMin' || grupo === 'relModo') Relogio.grupo(grupo, v);
        else if(grupo === 'ladoCam'){ S.ladoCam = v; aplicar(true); salvarEvento(); }
        else if(grupo === 'slUsar'){ S.slides.usar = v; S.slide = 0; slVez++; if(v === 'pdf') carregarPdfSalvo(); aplicar(true); renderFontes(); renderBarra(); renderPainel(); salvarEvento(); }
        else if(grupo === 'telaTipo'){ S.telaTipo = v; renderFontes(); }
        else if(grupo === 'telaModo'){ if(S.sala) Sala.modoTelas(v); }
        else if(grupo === 'temaUnid'){ S.temaUnid = v; try{ unidFrame().contentWindow.EstudioEmbed.tema(v); }catch(_){} salvarEvento(); }
        else if((grupo === 'qualidade' || grupo === 'fps') && gravando()){ abrirConfig(); toast(grupo === 'fps' ? 'Para mudar os quadros por segundo, pare a gravação.' : 'Para mudar a qualidade, pare a gravação.'); }
        else if(grupo === 'qualidade'){ S.qualidade = v; gravarAparelho(); abrirConfig(); renderBarra(); ligarCamera(); aquecerCompressor(); }
        else if(grupo === 'fps'){ S.fps = Number(v); gravarAparelho(); abrirConfig(); renderBarra(); ligarCamera(); aquecerCompressor(); }
        return;
      }
      const tg = t.closest('[data-tog]');
      if(tg){
        const k = tg.dataset.tog;
        if(k.indexOf('audio.') === 0){ if(gravando()){ toast('Para mudar o som, pare a gravação.'); return; } S.audio[k.slice(6)] = !S.audio[k.slice(6)]; gravarAparelho(); ligarCamera(); }
        else S[k] = !S[k];
        if(tg.classList.contains('tog')) tg.classList.toggle('on'); else tg.classList.toggle('on', !!S[k]);
        if(k === 'terco' || k === 'logo' || k === 'espelho'){ aplicar(false); salvarEvento(); }
        if(k === 'contagem') gravarAparelho();
        if(k === 'desfoque'){ gravarAparelho(); aplicarDesfoque(); }
        if(k === 'telaAudio') renderFontes();
        return;
      }
      const ab = t.closest('[data-aba]'); if(ab){ S.aba = ab.dataset.aba; renderPainel(); return; }
    });
    document.addEventListener('change', function(e){
      const id = e.target.id;
      if(id === 'selUnid') escolherUnidade(e.target.value);
      else if(id === 'selCam'){ S.dev.cam = e.target.value; gravarAparelho(); trocarAparelho('cam'); }
      else if(id === 'selMic'){ S.dev.mic = e.target.value; gravarAparelho(); trocarAparelho('mic'); }
      else if(id === 'selCamada'){ S.sel = e.target.value; renderCenas(); }
      else if(id === 'slArquivo'){ const f = e.target.files && e.target.files[0]; e.target.value = ''; enviarPdf(f); }
      else if(id === 'relOutro') Relogio.minutos(e.target.value);
      else Sala.mudou(e.target);
    });
    document.addEventListener('input', function(e){
      if(e.target.dataset.marca != null){ const m = S.marcas[Number(e.target.dataset.marca)]; if(m) m.titulo = e.target.value; }
      if(e.target.id === 'tamSel'){ escalarSel(Number(e.target.value) / 100); aplicar(false); }
      if(e.target.id === 'notaTxt'){ S.notas[e.target.dataset.chave] = e.target.value; salvarEvento(); if(S.tp.aberto && tpPorSlide()) renderTP(); }
      Sala.digitou(e.target);
      if(e.target.dataset.slCampo && _slEd){ const x = _slEd[Number(e.target.dataset.i)]; if(x){ const c = e.target.dataset.slCampo; x[c] = c === 'li' ? e.target.value.split('\n') : e.target.value; } }
    });
    document.addEventListener('change', function(e){ if(e.target.id === 'tamSel'){ renderCenas(); salvarEvento(); } });
    document.addEventListener('keydown', teclas);
    document.addEventListener('keyup', teclaSolta);
    window.addEventListener('blur', function(){ if(S.ptt) falarSegurando(false); });
    window.addEventListener('resize', function(){ redesenhar(); });
    window.addEventListener('beforeunload', function(e){
      if(window.__saindo) return;
      if(gravando() || Envio.ocupado() || (S.sala && Sala.noAr())){ e.preventDefault(); e.returnValue = ''; }
    });
  }
  function marcar(erro){
    if(!gravando()) return;
    const t = Math.round(tempo());
    S.marcas.push(erro ? { t: t, titulo: 'Erro: cortar aqui', tipo: 'ops' } : { t: t, titulo: 'Momento ' + (S.marcas.filter(function(m){ return m.tipo === 'marca'; }).length + 1), tipo: 'marca' });
    if(S.aba === 'marcas') renderPainel();
    toast((erro ? 'Erro marcado em ' : 'Marcador em ') + fmt(t) + (erro ? ': a edição corta esse trecho.' : '.'));
  }
  // as teclas valem também com o foco dentro da unidade (o estúdio escuta a página dela)
  function teclas(e){
    const alvo = e.target;
    if(alvo && alvo.matches && alvo.matches('input,textarea,select,[contenteditable="true"]')) return;
    if(e.metaKey || e.ctrlKey || e.altKey) return;
    if($('#janelas').innerHTML){ if(e.key === 'Escape') fechar(); return; }
    const k = (e.key || '').toLowerCase();
    let feito = true;
    if(k === ' '){
      // com o microfone desligado, segurar o espaço fala; nunca rola a página nem aperta o botão em foco
      if(!S.mic && S.real.cam && S.real.cam.getAudioTracks().length){
        const dc = (alvo && alvo.ownerDocument) || document;
        if(dc.activeElement && dc.activeElement.tagName === 'BUTTON') dc.activeElement.blur();
        if(!e.repeat) falarSegurando(true);
        e.preventDefault();
      }
      return;
    }
    if(k === 'arrowright'){ if(dirige()) passo(1); }
    else if(k === 'arrowleft'){ if(dirige()) passo(-1); }
    else if(!dirige() && /^[rmopadtb1-7]$/.test(k)) feito = false;   // na sala, quem não dirige não grava nem muda a cena
    else if(k === 'r') gravar();
    else if(k === 'm') marcar(false);
    else if(k === 'o') marcar(true);
    else if(k === 'p') pausar();
    else if(k === 'f'){ const b = $('[data-acao="ampliar"]'); if(b) b.click(); }
    else if(k === '[' || k === ']') Colunas.alternar(k === '[' ? 'esq' : 'dir');
    else if(/^[1-7]$/.test(k) && cenas()[Number(k) - 1]){ S.cena = cenas()[Number(k) - 1].id; aplicar(true); renderCenas(); salvarEvento(); }
    else if(k === 'escape'){ if(S.enquadrando){ sairEnq(); renderBarra(); } else usarFerr(null); }
    else if(k === 'a') usarFerr(S.ferr === 'laser' ? null : 'laser');
    else if(k === 'd') usarFerr(S.ferr === 'caneta' ? null : 'caneta');
    else if(k === 't') usarFerr(S.ferr === 'marca' ? null : 'marca');
    else if(k === 'b') usarFerr(S.ferr === 'borracha' ? null : 'borracha');
    else if((k === '+' || k === '=' || k === '-' || k === '_') && S.enquadrando){ S.enq.z = clamp(S.enq.z + (k === '-' || k === '_' ? -0.15 : 0.15), 1, 2.5); aplicarEnq(); }
    else if(k === '+' || k === '=' || k === '-' || k === '_'){ const m = montarCena(), c = m.L.find(function(x){ return x.chave === selAtual(m.L); }); if(c){ escalarSel(c.w * (k === '-' || k === '_' ? 0.9 : 1.1)); aplicar(true); renderCenas(); salvarEvento(); } }
    else feito = false;
    if(feito) e.preventDefault();
  }

  // ═══════════════════════════ SALA (fase 2: com convidados) ═══════════════════════════
  // Quem está na sala, o palco, as mensagens que mantêm o quadro igual para todos, o som de cada um, a vez de gravar,
  // a aba Sala, a faixa "fora do palco" e a janela de convite. A conexão em si fica em estudio-rede.js.
  // Mensagens (estudio-rede.js leva como { j: JSON }): q o quadro (de quem dirige; vale o mais novo), sec a rolagem da
  // unidade, tr os traços, mira o apontador, sl os slides escritos, eu o nome e o enquadramento de cada um, oi quem
  // acabou de chegar pede tudo, grava quem está gravando (batida a cada 10 s; 25 s sem batida = livre), pedir para subir
  // ao palco, negar o pedido, papel quando o dono muda o papel de alguém.
  const Sala = (function(){
    const BATIDA = 10000, LIVRE = 25000, MAX_PALCO = 4;
    const Q = ['cena', 'ladoCam', 'split', 'ajustes', 'forma', 'terco', 'logo', 'conteudo', 'temaUnid', 'slide', 'nomeTxt', 'cargoTxt', 'letraUnid'];
    const NOMES_ERRO = {
      nao_configurado: 'Falta colar as três chaves da Cloudflare no Supabase (um passo só, feito uma vez pelo dono da Falcon). Enquanto isso, o estúdio grava só com você.',
      sem_acesso: 'A sua conta não tem acesso a esta sala.',
      cloudflare: 'A Cloudflare não respondeu agora. Tente de novo em instantes.',
      falha: 'Não consegui entrar na sala agora.',
      so_quem_dirige: 'só quem dirige a sala (o dono ou quem gerencia) manda o quadro.',
      acao_desconhecida: 'a função da sala no servidor ainda é a versão antiga (falta publicar a estudio-ingresso 1.2).',
    };
    let conn = null, entrando = false, batidaT = null, vigiaT = null, falaT = null, salaT = null;
    let ultimoEu = '', ultimoSec = '', hashSlides = '', conheciEspera = new Set(), ativo = false;
    const analisadores = new Map();   // uid → { track, an }
    const diag = { enviadas: 0, recebidas: 0, quedas: 0, entradas: 0, maxPessoas: 0 };
    const R = function(){ return S.sala; };

    // ── quem é quem ──
    function papelDe(uid){
      if(uid === S.uid) return S.sala.papel;
      if(uid === S.sala.dono) return 'dono';
      const p = S.sala.pessoas.get(uid), pr = (p && p.preset) || '';
      return /-dono$/.test(pr) ? 'dono' : /-gerente$/.test(pr) ? 'gerente' : /-equipe$/.test(pr) ? 'equipe' : 'convidado';
    }
    const dirigeUid = function(uid){ const p = papelDe(uid); return p === 'dono' || p === 'gerente'; };
    // quem entrou pelo link (sem conta, ou com uma conta que não é da equipe): o id na sala vem do servidor ("v-" e o número da entrada, SQL 214)
    const ehVisitante = function(uid){ return /^v-/.test(String(uid || '')); };
    const convite = function(uid){ return (S.sala.convites || []).find(function(c){ return c.user_id === uid; }) || null; };
    function identidade(uid){
      if(!S.sala) return { nome: S.nomeTxt || S.profNome, cargo: S.cargoTxt, foto: S.profFoto };
      if(uid === S.sala.dono) return { nome: S.nomeTxt || S.sala.donoNome, cargo: S.cargoTxt, foto: S.sala.fotos[uid] || (uid === S.uid ? S.profFoto : '') };
      if(uid === S.uid) return { nome: S.sala.eu.nome || 'Você', cargo: S.sala.eu.cargo || '', foto: S.sala.eu.foto || '' };
      if(ehVisitante(uid)){
        // o nome e o cargo da entrada, guardados no banco; o que a pessoa manda depois não muda o que aparece
        const r = S.sala.visitantes[uid.slice(2)] || {}, pv = S.sala.pessoas.get(uid), w = S.sala.espera.find(function(x){ return x.uid === uid; });
        return { nome: r.nome || (pv && pv.nome) || (w && w.nome) || 'Convidado', cargo: r.cargo || '', foto: (pv && pv.foto) || (w && w.foto) || '' };
      }
      const p = S.sala.pessoas.get(uid), c = convite(uid), e = (p && p.eu) || {};
      return { nome: e.nome || (p && p.nome) || (c && c.nome) || 'Convidado', cargo: e.cargo || '', foto: S.sala.fotos[uid] || (p && p.foto) || '' };
    }
    // quem é da equipe da Falcon e entrou sem convite (SQL 212) passou pela sala de espera: aparece como visita
    const visita = function(uid){ return !!(S.sala.convitesLidos && uid !== S.sala.dono && !ehVisitante(uid) && papelDe(uid) === 'convidado' && !convite(uid)); };
    // quem entrou pelo link: o cargo e se veio sem conta
    const rotuloVisitante = function(uid){ const r = S.sala.visitantes[String(uid).slice(2)] || {}; return (r.cargo ? r.cargo + ' · ' : '') + (r.comConta ? 'com conta, pelo link' : 'sem conta'); };
    const rotuloPapel = function(uid){ const p = papelDe(uid); return p === 'dono' ? 'Dono' : p === 'gerente' ? 'Gerência' : p === 'equipe' ? 'Equipe' : ehVisitante(uid) ? rotuloVisitante(uid) : visita(uid) ? 'Visita da equipe, sem convite' : 'Convidado'; };
    const NOMES_CARGO = { convidado: 'Convidado', equipe: 'Equipe', gerente: 'Gerência' };
    // o cargo de cada um, mudado pelo dono ou pela gerência (SQL 216). Quem entrou pelo link (sem conta da equipe) fica
    // Convidado. Enquanto o estúdio da pessoa abre de novo, vale o cargo novo
    function cargoLinha(uid){
      if(ehVisitante(uid)) return '<div class="cargo-l"><span class="lab">Cargo na chamada</span><span class="cargo-fixo" title="Equipe e Gerência só para quem entra com conta de admin ou professor da Falcon">Convidado · entrou pelo link</span></div>';
      const novo = S.sala.cargoNovo[uid], atual = novo || papelDe(uid);
      return '<div class="cargo-l"><label class="lab" for="cargo-' + esc(uid) + '">Cargo na chamada</label><select class="inp mini-sel" id="cargo-' + esc(uid) + '" data-cargo="' + esc(uid) + '">'
        + ['convidado', 'equipe', 'gerente'].map(function(k){ return '<option value="' + k + '"' + (atual === k ? ' selected' : '') + '>' + NOMES_CARGO[k] + '</option>'; }).join('') + '</select>'
        + (novo && novo !== papelDe(uid) ? '<span class="cargo-fixo">abrindo de novo…</span>' : '') + '</div>';
    }
    const erroCargo = function(m){ return /sala_cheia/.test(m) ? 'a sala já tem 7 convidados.' : /so_admins/.test(m) ? 'Equipe e Gerência só para admins e professores da Falcon.' : /so_quem_dirige|so_o_dono/.test(m) ? 'só o dono e a gerência mudam os cargos.' : /papel_invalido/.test(m) ? 'falta o SQL 216 no banco.' : m; };
    // mudar o cargo: grava no convite (cria o convite de quem entrou sem) e avisa a pessoa, cujo estúdio abre de novo
    function mudarCargo(uid, papel, el){
      if(!dirige() || !S.sala || !NOMES_CARGO[papel]) return;
      const g = gravandoOutro();
      if(g && g.por === uid){ toast(identidade(uid).nome + ' está gravando. Mude o cargo depois que a gravação parar.', true); renderSala(); pintarConvites(); return; }
      if(el) el.disabled = true;
      conteudo().rpc('estudio_convidar', { p_evento: S.ev.id, p_user: uid, p_papel: papel }).then(function(r){
        if(el) el.disabled = false;
        if(r.error){ toast('Não mudou: ' + erroCargo(r.error.message), true); renderSala(); pintarConvites(); return; }
        const dentro = S.sala.pessoas.has(uid), nm = identidade(uid).nome;
        if(dentro){ S.sala.cargoNovo[uid] = papel; if(conn) conn.enviar('papel', { uid: uid, papel: papel }, { para: [uid] }); }
        toast(nm + (papel === 'gerente' ? ' agora é da gerência: grava, escolhe a cena e quem sobe ao palco, convida e muda cargos.' : papel === 'equipe' ? ' agora é da equipe: deixa entrar quem espera, desliga microfones e vê o relógio.' : ' agora é convidado.')
          + (dentro ? ' O estúdio de ' + primeiro(nm) + ' abre de novo sozinho, já com o cargo novo.' : ''));
        carregarConvites();
      });
    }
    const presentes = function(){ return [S.uid].concat(Array.from(S.sala.pessoas.keys())); };
    const noPalco = function(){ return S.sala.palco.filter(function(u){ return u === S.uid || S.sala.pessoas.has(u); }); };
    const estouNoPalco = function(){ return S.sala.palco.indexOf(S.uid) >= 0; };
    const primeiro = function(n){ return String(n || '').split(/\s+/)[0] || ''; };
    function retrato(uid, cls){
      const id = identidade(uid);
      return '<span class="' + (cls || 'av') + (S.sala.falando === uid ? ' fala' : '') + '">' + (id.foto ? '<img src="' + esc(id.foto) + '" alt="">' : '<span class="ini">' + esc(iniciais(id.nome)) + '</span>') + '</span>';
    }
    // o "principal" responde a quem chega: o dono, se estiver; senão, quem gerencia (o primeiro)
    function souPrincipal(){
      if(!dirige()) return false;
      const ds = presentes().filter(dirigeUid);
      if(ds.indexOf(S.sala.dono) >= 0) return S.uid === S.sala.dono;
      return ds.sort()[0] === S.uid;
    }

    // ── ligar a sala (ao abrir o estúdio, ou quando o dono convida a primeira pessoa) ──
    function ligar(info){
      if(S.sala) return;
      const est = (S.ev.estado && S.ev.estado.sala) || {};
      S.sala = {
        papel: info.papel, dono: info.dono || S.ev.criado_por, donoNome: info.dono_nome || '',
        eu: { nome: info.nome || '', cargo: info.cargo || '', foto: info.foto || '' },
        pessoas: new Map(), espera: [], fotos: {}, convites: [],
        palco: Array.isArray(est.palco) && est.palco.length ? est.palco.slice(0, MAX_PALCO) : [info.dono || S.ev.criado_por],
        destaque: est.destaque || '', seguirFala: est.seguirFala !== false, falaCena: '', trocaFala: 0, falando: '',
        pediu: false, grava: null, mira: null, v: 0, vol: {}, estado: 'fora', semRede: '', remotoAte: 0, rolagem: null,
        semConvite: !!info.sem_convite, convitesLidos: false, visitantes: {}, cargoNovo: {},
        // as telas (07/12): até 2 no quadro, lado a lado ou uma com prioridade; quem não dirige pede e quem dirige deixa
        telas: [], telaModo: 'lado', telaOk: [], telaVista: {}, pediuTela: false, minha: null,
        // a plateia da transmissão (28/12): quem só assiste; não é pessoa da sala
        plateia: [], platAberta: false,
      };
      if(est.letra) S.letraUnid = Number(est.letra) || 1;
      if(!cenas().some(function(c){ return c.id === S.cena; })) S.cena = 'lado';
      const loc = camadaEl('cam'); if(loc) loc.dataset.chave = chaveDe(S.uid);
      // a aba Sala vem primeiro; quem não dirige não vê Seções, Notas nem Capítulos (são de quem grava)
      const ab = $('#abas [data-aba="sala"]'); if(ab) ab.hidden = false;
      if(!dirige()){
        ['secoes', 'notas', 'marcas'].forEach(function(k){ const b = $('#abas [data-aba="' + k + '"]'); if(b) b.hidden = true; });
        ['gravacoes'].forEach(function(k){ const b = $('[data-acao="' + k + '"]'); if(b) b.hidden = true; });
        const rb = $('#relBt'); if(rb) rb.hidden = true;
        document.body.classList.add('so-assiste');
      }
      S.aba = 'sala';
      const blk = $('#dispositivos') && $('#dispositivos').closest('.blk');
      if(blk){ const l = blk.querySelector('.blk-t .lab'); if(l) l.textContent = 'Câmeras'; if(!blk.querySelector('#nNoAr')) blk.querySelector('.blk-t').insertAdjacentHTML('beforeend', '<span class="sub" id="nNoAr"></span>'); }
      $('#progWrap .prog-cab .lab').textContent = 'No palco · é isto que fica gravado';
      if(!$('#salaSom')){ const d = document.createElement('div'); d.id = 'salaSom'; d.hidden = true; document.body.appendChild(d); }
      if(cuida()){ const rb = $('#relBt'); if(rb) rb.title = 'Relógio: timer ou cronômetro (quem dirige e a equipe veem)'; }
      ativo = true;
      clearInterval(vigiaT); vigiaT = setInterval(vigiar, 2000);
      // a equipe e quem dirige veem o tempo da gravação de quem grava, segundo a segundo
      clearInterval(salaT); salaT = setInterval(function(){ if(S.sala && cuida() && gravandoOutro()) renderTopo(); }, 1000);
      clearInterval(falaT); falaT = setInterval(medirFala, 200);
      carregarConvites();
    }

    // ── entrar na sala de vídeo ──
    async function entrar(){
      if(entrando || conn || !S.sala) return;
      entrando = true; S.sala.estado = 'entrando'; S.sala.semRede = ''; renderSala();
      try{
        const r = await sb.functions.invoke('estudio-ingresso', { body: { acao: 'ingresso', evento: S.ev.id } });
        let d = r.data;
        if(r.error){ try{ d = await r.error.context.json(); }catch(_){ d = null; } }
        if(!d || !d.ok){
          const e = (d && d.erro) || 'falha';
          S.sala.semRede = NOMES_ERRO[e] ? e : 'falha'; S.sala.estado = 'fora';
          if(!dirige()) telaCheia(e === 'nao_configurado' ? 'A sala ainda não está ligada' : 'Não deu para entrar na sala', e === 'nao_configurado'
            ? '<p>A sala de vídeo da Falcon ainda não foi ligada, então a gravação com convidados ainda não abre.</p><p>Avise ' + esc(S.sala.donoNome || 'quem convidou você') + '. Quando a sala estiver ligada, este mesmo link funciona.</p>'
            : '<p>' + esc(NOMES_ERRO[S.sala.semRede] || NOMES_ERRO.falha) + '</p>', '<button class="btn" type="button" onclick="location.reload()">Tentar de novo</button> <a class="btn" href="admin.html">Ir para o painel</a>');
          return;
        }
        if(d.papel && d.papel !== S.sala.papel){ S.sala.papel = d.papel; }
        // as legendas (v1.5): o ingresso diz se estão ligadas agora (alguém pode ter mudado enquanto eu estava fora)
        if(typeof d.legendas === 'boolean') S.ev.legendas = d.legendas;
        const c = await window.EstudioRede.conectar(d.token, { escolher: transmissao() ? 'todos' : '' });
        conn = c; diag.entradas++;
        c.on('estado', mudouEstado);
        c.on('pessoas', atualizarPessoas);
        c.on('espera', atualizarEspera);
        c.on('plateia', atualizarPlateia);
        c.on('mensagem', receber);
        c.on('fala', Extras.fala);
        // quem dirige desligou o meu microfone: o botão de baixo apaga e eu fico sabendo (ligar de novo é comigo)
        c.on('calado', function(){ S.mic = false; S.ptt = false; if(S.real.cam) S.real.cam.getAudioTracks().forEach(function(x){ x.enabled = false; }); renderBarra(); renderSala(); toast('Quem dirige a gravação desligou o seu microfone. Para falar de novo, ligue no botão do microfone, embaixo.'); });
        c.on('minhaTela', function(on){ if(!on && S.sala.minha) soltouMinhaTela('Você parou de compartilhar a tela.'); });
        mudouEstado(c.estado());
      }catch(e){
        console.error('[sala]', e);
        S.sala.semRede = 'falha'; S.sala.estado = 'fora'; S.sala.erro = (e && e.message) || String(e);
        if(!dirige()) telaCheia('Não deu para entrar na sala', '<p>' + esc(S.sala.erro) + '</p>', '<button class="btn" type="button" onclick="location.reload()">Tentar de novo</button> <a class="btn" href="admin.html">Ir para o painel</a>');
      }finally{ entrando = false; renderSala(); }
    }
    // a câmera na tela de espera (ela liga sozinha, às vezes depois da tela aparecer)
    function verEspera(){
      const v = $('#esperaVideo'); if(!v) return;
      const f = S.camOn ? fluxoCamera() : null, tem = !!(f && f.getVideoTracks().length);
      if(tem && v.srcObject !== f){ v.srcObject = f; v.play().catch(function(){}); }
      v.hidden = !tem;
      const d = $('#esperaDica'); if(d) d.textContent = tem ? 'Enquanto isso, veja como você aparece.' : S.real.cam ? 'A sua câmera está desligada; ela liga no botão de baixo, depois que você entrar.' : 'Ligando a sua câmera…';
    }
    function mudouEstado(st){
      const antes = S.sala.estado;
      S.sala.estado = st;
      Extras.aoSala(st);
      if(st === 'esperando'){
        telaCheia('Esperando para entrar', (S.sala.semConvite
            ? '<p>Você não foi convidado para esta gravação de <b>' + esc(S.sala.donoNome || 'um professor') + '</b>. Como é da equipe da Falcon, pode pedir para entrar: você está na sala de espera e quem dirige a gravação decide. Se entrar, entra fora do palco.</p><p class="dica">Se ninguém responder, quem dirige ainda não abriu o estúdio.</p>'
            : '<p>Você está na sala de espera da gravação de <b>' + esc(S.sala.donoNome || 'um professor') + '</b>. Assim que quem dirige deixar, você entra.</p>')
          + '<div class="espera-cam"><span class="cam-ini">' + esc(iniciais(identidade(S.uid).nome)) + '</span><video autoplay muted playsinline id="esperaVideo"' + (S.espelho ? ' class="espelho"' : '') + '></video></div>'
          + '<p class="dica" id="esperaDica">Enquanto isso, veja como você aparece.</p>', '<button class="btn" type="button" data-acao="sairMesmo">Sair</button>');
        verEspera();
        return;
      }
      if(st === 'dentro'){
        $('#carregando').hidden = true;
        S.sala.chegada = performance.now();
        if(antes === 'esperando') toast(estouNoPalco() ? 'Você entrou na sala e já está no palco: aparece e é ouvido na gravação.' : 'Você entrou na sala. Você começa fora do palco: a sala vê e ouve você; a gravação, não.');
        // quem já estava na sala foi anunciado enquanto eu entrava, antes de o estúdio escutar: relê as três listas
        atualizarPessoas(); atualizarEspera(); atualizarPlateia();
        midia(); mandarEu(true);
        conn.enviar('oi', { v: 1 });
        if(gravando()) anunciarGravacao();
        renderSala();
        return;
      }
      const c = conn; conn = null;
      if(c) c.sair();
      S.sala.pessoas = new Map(); S.sala.espera = []; S.sala.plateia = [];
      // a minha tela ia pela conexão que caiu: ela parou (quem dirige mostra de novo; quem não dirige pede de novo)
      if(S.sala.minha) soltouMinhaTela(window.__saindo ? '' : 'A sua tela parou de ir para a sala. Quando a sala voltar, mostre de novo.');
      somDaSala(); camadas();
      if(st === 'expulso') telaCheia('Você saiu da sala', '<p>Quem dirige a gravação tirou você da sala.</p>');
      else if(st === 'recusado') telaCheia('Não foi desta vez', '<p>Quem dirige a gravação não deixou entrar agora. Se foi engano, peça para abrirem a sala e entre de novo.</p>', '<button class="btn" type="button" onclick="location.reload()">Entrar de novo</button> <a class="btn" href="admin.html">Ir para o painel</a>');
      else if(st === 'encerrada') telaCheia('A sala foi encerrada', '<p>Quem dirige a gravação encerrou a sala.</p>');
      else if(!window.__saindo){
        // caiu: tenta de novo sozinho (o que está gravando continua gravando)
        diag.quedas++;
        toast('A conexão com a sala caiu. Entrando de novo…', true);
        setTimeout(entrar, 2500);
      }
      aplicar(true); renderSala();
    }
    function reentrar(){ const c = conn; conn = null; if(c) c.sair(); S.sala.pessoas = new Map(); if(S.sala.minha) soltouMinhaTela(''); setTimeout(entrar, 300); }
    // quem está na sala vai sair e entrar de novo de propósito (ligar ou desligar as legendas): durante esse tempo,
    // nada de "saiu da sala" e "entrou na sala" para essas pessoas (uid → até quando, em performance.now())
    function voltaLogo(ms){ const ate = performance.now() + (ms || 25000); S.sala.voltam = S.sala.voltam || {}; S.sala.pessoas.forEach(function(p, uid){ S.sala.voltam[uid] = ate; }); }
    function vaiVoltar(uid){ const t = S.sala.voltam && S.sala.voltam[uid]; return !!t && t > performance.now(); }
    function sair(){ ativo = false; if(TX.estado !== 'parado') pararQuadro(); const c = conn; conn = null; if(c) c.sair(); }

    // ── quem está ──
    function atualizarPessoas(){
      if(!conn || !S.sala) return;
      const novo = new Map(), antes = S.sala.pessoas;
      conn.pessoas().forEach(function(p){
        if(p.uid === S.uid) return;
        const v = antes.get(p.uid);
        p.eu = v ? v.eu : null; p.pediu = v ? v.pediu : false; p.pediuTela = v ? v.pediuTela : false;
        novo.set(p.uid, p);
      });
      const sairam = [];
      antes.forEach(function(p, uid){ if(!novo.has(uid)) sairam.push({ uid: uid, nome: identidade(uid).nome }); });
      S.sala.pessoas = novo;
      // quem já estava quando eu cheguei não vira aviso (são só os primeiros segundos)
      novo.forEach(function(p, uid){ if(!antes.has(uid) && S.sala.estado === 'dentro' && performance.now() - (S.sala.chegada || 0) > 4000 && !vaiVoltar(uid)) toast(identidade(uid).nome + ' entrou na sala' + (S.sala.palco.indexOf(uid) >= 0 ? ' e já está no palco.' : '.')); });
      sairam.forEach(function(x){
        if(!vaiVoltar(x.uid)) toast(x.nome + ' saiu da sala.');
        if(S.sala.grava && S.sala.grava.por === x.uid) S.sala.grava = null;
      });
      diag.maxPessoas = Math.max(diag.maxPessoas, novo.size + 1);
      // o estúdio da pessoa abriu de novo com o cargo novo: some o "abrindo de novo"
      Object.keys(S.sala.cargoNovo).forEach(function(u){ if(!novo.has(u) || papelDe(u) === S.sala.cargoNovo[u]) delete S.sala.cargoNovo[u]; });
      conhecerVisitantes();
      cuidarQuadro();
      cuidarTelas();
      somDaSala(); atualizarTela(); camadas();
      if(gravando()) Mixer.sala();
      aplicar(false); renderDispositivos(); renderTopo(); renderBarra(); renderSala();
      Extras.aoPessoas();
    }
    // quem assiste (transmissão): só a conta e a lista, sem redesenhar o quadro nem avisar cada chegada
    function atualizarPlateia(){
      if(!conn || !S.sala) return;
      S.sala.plateia = conn.plateia();
      cuidarQuadro(); pintarAr();
      if(S.aba === 'sala') renderSala();
    }
    // quem assiste chegou: um recado só para todos, e não um por pessoa (numa live entram dezenas no mesmo minuto)
    let _boasT = null;
    function boasVindas(){
      if(_boasT) return;
      _boasT = setTimeout(function(){
        _boasT = null;
        if(!conn || !S.sala || S.sala.estado !== 'dentro' || !souPrincipal()) return;
        mandarPalcoVisitas('*');
        Extras.aoChegar('v-*');
        if(gravando()) conn.enviar('grava', { st: S.rec, por: S.uid }, { assunto: 'grava*', so: 'visitas' });
      }, 700);
    }
    function atualizarEspera(){
      if(!conn) return;
      const L = conn.espera();
      S.sala.espera = L;
      if(cuida()) L.forEach(function(p){ if(!conheciEspera.has(p.peer)){ conheciEspera.add(p.peer); toast(p.nome + (ehVisitante(p.uid) ? ' (pelo link)' : S.sala.convitesLidos && !convite(p.uid) ? ' (da equipe, sem convite)' : '') + ' está na sala de espera. Deixe entrar, ou não, na aba Sala.'); } });
      conhecerVisitantes();
      renderSala();
    }
    // quem entrou pelo link: o nome e o cargo guardados no banco na entrada (estudio_visitantes_do_evento, SQL 214).
    // Cada pessoa nova é procurada uma vez; quem chegar durante a busca entra na próxima.
    const _visTentados = new Set();
    let _visBuscando = false;
    function conhecerVisitantes(){
      if(!S.sala || _visBuscando) return;
      const novos = Array.from(S.sala.pessoas.keys()).concat(S.sala.espera.map(function(p){ return p.uid; }))
        .filter(function(u){ return ehVisitante(u) && !S.sala.visitantes[u.slice(2)] && !_visTentados.has(u); });
      if(!novos.length) return;
      novos.forEach(function(u){ _visTentados.add(u); });
      _visBuscando = true;
      conteudo().rpc('estudio_visitantes_do_evento', { p_evento: S.ev.id }).then(function(r){
        _visBuscando = false;
        if(r.error){ console.warn('[sala] quem entrou pelo link', r.error.message); return; }
        (r.data || []).forEach(function(v){ S.sala.visitantes[v.id] = { nome: v.nome || '', cargo: v.cargo || '', comConta: !!v.com_conta }; });
        aplicar(false); renderDispositivos(); renderSala();
        conhecerVisitantes();
      });
    }

    // ── O QUADRO DA SALA (06/12): quem entrou pelo link não monta a unidade (ela só abre com conta); vê o quadro como
    //    vídeo, o mesmo que está sendo gravado. Quem manda é o "principal" de quem dirige: a cópia da captura da aba
    //    (Captura, a mesma da gravação) vai por uma segunda entrada na sala, o "Quadro da sala" (estudio-quadro.html,
    //    escondida aqui dentro; a função estudio-ingresso entrega o ingresso, ação "quadro"). Liga sozinho quando a
    //    captura já existe (gravando); senão, no clique de "Deixar entrar" de quem entrou pelo link ou no botão "Mostrar
    //    o quadro" da aba Sala (o Chrome só pergunta depois de um clique). Desliga 1 minuto depois que a última dessas
    //    pessoas sai, ou na hora, quando eu deixo de ser o principal. ──
    const TX = { estado: 'parado', faixa: null, frame: null, erro: '', semVisitasDesde: 0, gen: 0, tentativas: 0, avisado: false };
    const visitasNaSala = function(){ return S.sala ? Array.from(S.sala.pessoas.keys()).filter(ehVisitante) : []; };
    // o quadro de outra pessoa que dirige já está indo (transmissão): o meu não vai por cima
    const quadroDeOutro = function(){ return transmissao() && TX.estado === 'parado' && !!(conn && conn.quadro()); };
    const quadroPodeIr = function(){ return !!(S.sala && conn && S.sala.estado === 'dentro' && (transmissao() ? dirige() && !quadroDeOutro() : souPrincipal())); };
    const quadroPreciso = function(){ return quadroPodeIr() && (visitasNaSala().length > 0 || S.sala.plateia.length > 0); };
    const quemVe = function(){ return transmissao() ? 'quem assiste' : 'quem entrou pelo link'; };
    const ondeMostra = function(){ return transmissao() ? 'clique em "Pôr no ar", no alto' : 'clique em "Mostrar o quadro", na aba Sala'; };
    function paginaQuadro(){
      return new Promise(function(ok, falha){
        const ja = TX.frame && TX.frame.contentWindow && TX.frame.contentWindow.QuadroSala;
        if(ja){ ok(ja); return; }
        if(TX.frame) TX.frame.remove();
        const f = document.createElement('iframe');
        f.src = 'estudio-quadro.html?v=1'; f.title = 'Quadro da sala'; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true');
        f.style.cssText = 'position:fixed;left:-10px;top:-10px;width:1px;height:1px;border:0;opacity:0;pointer-events:none';
        const prazo = setTimeout(function(){ falha(new Error('a página do quadro não abriu')); }, 20000);
        f.onload = function(){ clearTimeout(prazo); const q = f.contentWindow && f.contentWindow.QuadroSala; if(q) ok(q); else falha(new Error('a página do quadro não abriu')); };
        document.body.appendChild(f);
        TX.frame = f;
      });
    }
    // 1) a captura (pode perguntar ao Chrome: chamar dentro de um clique, se ela ainda não existe)
    async function mostrarQuadro(){
      if(TX.estado !== 'parado' || !quadroPodeIr()) return;
      const gen = ++TX.gen;
      TX.estado = 'pedindo'; TX.erro = ''; TX.tentativas = 0; renderSala();
      let copia;
      try{ copia = await Captura.pegar('quadro'); }
      catch(e){
        if(gen !== TX.gen) return;
        TX.estado = 'parado';
        TX.erro = e && e.name === 'NotAllowedError' ? 'recusou' : e && e.message === 'outra-aba' ? 'outra-aba' : ((e && e.message) || 'falha');
        toast(TX.erro === 'recusou' ? 'Sem a permissão do Chrome, ' + quemVe() + ' não vê o quadro. Para mostrar, ' + ondeMostra() + '.'
          : TX.erro === 'outra-aba' ? 'Escolha ESTA aba (Estúdio · Falcon) na janela do Chrome: ' + quemVe() + ' vê o quadro desta página.'
          : 'O quadro não foi para ' + quemVe() + ': ' + TX.erro, true);
        renderSala(); return;
      }
      if(gen !== TX.gen){ Captura.soltar('quadro'); return; }
      copia.getAudioTracks().forEach(function(t){ t.stop(); copia.removeTrack(t); });
      const faixa = copia.getVideoTracks()[0];
      // texto nítido (o quadro quase não se mexe) e leve: até 1280 x 720, 15 imagens por segundo
      try{ faixa.contentHint = 'detail'; }catch(_){}
      try{ await faixa.applyConstraints({ width: { max: 1280 }, height: { max: 720 }, frameRate: { max: 15 } }); }catch(_){}
      faixa.addEventListener('ended', function(){ if(TX.faixa === faixa){ pararQuadro(); toast('O Chrome parou de compartilhar a aba: ' + quemVe() + ' deixou de ver o quadro.', true); } });
      TX.faixa = faixa;
      conectarQuadro(gen);
    }
    // 2) a entrada do Quadro da sala (de novo sozinha, se cair: a captura continua)
    async function conectarQuadro(gen){
      if(gen !== TX.gen || !TX.faixa) return;
      TX.estado = 'ligando'; renderSala();
      try{
        const r = await sb.functions.invoke('estudio-ingresso', { body: { acao: 'quadro', evento: S.ev.id } });
        let d = r.data; if(r.error){ try{ d = await r.error.context.json(); }catch(_){ d = null; } }
        if(!d || !d.ok) throw new Error(NOMES_ERRO[d && d.erro] || (d && (d.detalhe || d.erro)) || 'a sala não respondeu');
        if(gen !== TX.gen) return;
        const q = await paginaQuadro();
        if(gen !== TX.gen) return;
        q.aoMudar(function(st){
          if(gen !== TX.gen || st !== 'fora' || TX.estado !== 'no_ar') return;
          if(++TX.tentativas > 5){ pararQuadro(); TX.erro = 'caiu'; toast('A conexão do quadro com ' + quemVe() + ' caiu várias vezes. Para tentar de novo, ' + ondeMostra() + '.', true); renderSala(); return; }
          TX.estado = 'ligando'; renderSala();
          setTimeout(function(){ conectarQuadro(gen); }, 3000);
        });
        await q.ligar(d.token, TX.faixa);
        if(gen !== TX.gen){ q.desligar(); return; }
        TX.estado = 'no_ar'; TX.erro = ''; TX.avisado = false; renderSala();
      }catch(e){
        if(gen !== TX.gen) return;
        console.warn('[sala] quadro', e);
        pararQuadro();
        TX.erro = (e && e.message) || String(e);
        toast('O quadro não foi para ' + quemVe() + ': ' + TX.erro, true);
        renderSala();
      }
    }
    function pararQuadro(){
      TX.gen++;
      const q = TX.frame && TX.frame.contentWindow && TX.frame.contentWindow.QuadroSala;
      if(q) q.desligar();
      TX.faixa = null;
      Captura.soltar('quadro');
      TX.estado = 'parado'; TX.semVisitasDesde = 0; TX.erro = '';
      renderSala();
    }
    // a cada 2 s e quando alguém entra ou sai
    function cuidarQuadro(){
      if(!S.sala) return;
      if(transmissao()){ cuidarTransmissao(); return; }
      if(quadroPreciso()){
        TX.semVisitasDesde = 0;
        if(TX.estado !== 'parado') return;
        // gravando, a captura já existe: liga sem perguntar
        if(Captura.viva()){ mostrarQuadro(); return; }
        if(!TX.avisado){ TX.avisado = true; toast('Quem entrou pelo link ainda não vê o quadro. Clique em "Mostrar o quadro", na aba Sala.'); renderSala(); }
        return;
      }
      if(!visitasNaSala().length) TX.avisado = false;
      if(TX.estado === 'parado') return;
      // outra pessoa que dirige virou o principal (o dono chegou): ela manda o quadro, eu paro
      if(S.sala.estado === 'dentro' && !souPrincipal()){ pararQuadro(); return; }
      if(!TX.semVisitasDesde) TX.semVisitasDesde = Date.now();
      else if(Date.now() - TX.semVisitasDesde > 60000) pararQuadro();
    }

    // ── A TRANSMISSÃO (28/12, SQL 269): o quadro no ar é a transmissão no ar. Nada vai ao público sem o clique em "Pôr no
    //    ar" (nem quando a gravação começa), e o som de quem está no palco só chega a quem assiste com o quadro no ar.
    //    Fica no ar até alguém tirar, mesmo sem ninguém assistindo e mesmo que o dono chegue depois de quem gerencia. ──
    let _chatVez = 0;
    function cuidarTransmissao(){
      pintarAr();
      if(!dirige() || S.sala.estado !== 'dentro') return;
      const gente = S.sala.plateia.length + visitasNaSala().length;
      // o chat da transmissão abre sozinho quando chega a primeira pessoa (quem fechou a plateia na mão fica com ela fechada)
      if(gente && souPrincipal() && Date.now() - _chatVez > 8000){ _chatVez = Date.now(); Extras.aoPlateia(); }
      if(TX.estado !== 'parado' || quadroDeOutro()){ TX.avisado = false; return; }
      if(gravando() && gente && !TX.avisado){ TX.avisado = true; toast('Você está gravando, mas a transmissão está fora do ar: quem assiste ainda não vê nada. Clique em "Pôr no ar", no alto.', true); }
    }
    const noAr = function(){ return transmissao() && TX.estado === 'no_ar'; };
    function pintarAr(){
      const el = $('#arSt'); if(!el) return;
      const on = transmissao() && S.sala && cuida() && S.sala.estado === 'dentro';
      let h = '';
      if(on){
        const n = S.sala.plateia.length, outro = quadroDeOutro(), ar = TX.estado === 'no_ar' || outro;
        const conta = n + (ar ? ' assistindo' : ' esperando');
        h = ar ? '<span class="chip verm"' + (outro ? ' title="O quadro sai do computador de outra pessoa que dirige"' : '') + '>No ar</span><span class="ar-n">' + conta + '</span>' + (dirige() && !outro ? '<button class="btn btn-sm" type="button" data-acao="arTirar">Tirar do ar</button>' : '')
          : TX.estado === 'parado' ? (n ? '<span class="ar-n">' + conta + '</span>' : '') + (dirige() ? '<button class="btn btn-sm btn-primary" type="button" data-acao="arPor" title="Quem está na página do evento passa a ver o quadro e a ouvir o palco">Pôr no ar</button>' : '<span class="chip">Fora do ar</span>')
          : '<span class="chip">Ligando…</span>';
      }
      if(el._h !== h){ el._h = h; el.innerHTML = h; }
      el.hidden = !h;
    }
    function encerrar(sim){
      S.ev.encerrada_em = sim ? new Date().toISOString() : null;
      return conteudo().rpc('estudio_pagina_salvar', { p_evento: S.ev.id, p_dados: { encerrar: sim } }).then(function(r){
        if(r.error){ console.warn('[sala] encerrar', r.error.message); toast(sim ? 'A transmissão saiu do ar, mas a página do evento não soube: ' + r.error.message : 'A página do evento ainda diz que a transmissão acabou: ' + r.error.message, true); }
      });
    }
    function porNoAr(){
      if(!quadroPodeIr() || TX.estado !== 'parado') return;
      if(S.ev.encerrada_em) encerrar(false);
      mostrarQuadro();   // no próprio clique: é o que deixa o Chrome perguntar
    }
    function tirarDoAr(){
      janela('<span class="lab">Transmissão</span><h2>Tirar do ar?</h2><p class="sub">Quem assiste deixa de ver o quadro e de ouvir o palco na hora. Se for só uma pausa, a pessoa continua na página, com o chat, e a imagem volta quando você puser no ar de novo.</p>'
        + '<div class="jan-pe"><button class="btn" type="button" data-fechar="1">Continuar no ar</button><button class="btn" type="button" data-acao="arPausa">Só uma pausa</button><button class="btn btn-danger" type="button" data-acao="arFim">Encerrar a transmissão</button></div>');
    }
    function fimDaTransmissao(){
      fechar(); pararQuadro(); encerrar(true);
      S.sala.v = Math.max(S.sala.v + 1, Date.now());
      mandarPalcoVisitas('*');
      toast('Transmissão encerrada. Quem assistia viu o aviso, e a página do evento já diz que ela aconteceu.');
    }

    // ── ENCERRAR PARA TODOS (28/12, SQL 270): quem assiste vê que a aula terminou (e, sem conta, o convite para conhecer a
    //    Falcon), o código do celular deixa de valer e a página do evento passa a dizer que a aula já aconteceu. Numa
    //    transmissão, "Encerrar a transmissão" já cuida de quem assiste; aqui entram a sala e o celular, na saída. ──
    const publicoAgora = function(){ return { sala: visitasNaSala().length + S.sala.plateia.length, cel: Extras.plateiaAberta() }; };
    const nomeDoDia = function(){ return transmissao() ? 'transmissão' : S.ev.tipo === 'ao_vivo' ? 'aula' : 'gravação'; };
    // true = a pergunta abriu (ou a sala está sendo encerrada) e a saída espera
    function perguntarFim(saindo){
      if(!souPrincipal() || S.sala.estado !== 'dentro') return false;
      const p = publicoAgora(), n = nomeDoDia();
      if(!p.sala && !p.cel) return false;
      if(saindo && transmissao() && S.ev.encerrada_em && !p.sala){ encerrarParaTodos(true); return true; }   // já encerrada: só falta o celular
      // pelo celular não há como saber quem ainda está olhando: diz só que a participação está aberta
      const sala = p.sala ? 'Ainda há ' + (p.sala === 1 ? '1 pessoa na sala' : p.sala + ' pessoas na sala') : '', quem = sala + (sala && p.cel ? ', e a ' : p.cel ? 'A ' : '') + (p.cel ? 'participação pelo celular está aberta' : '');
      janela('<span class="lab">' + (saindo ? 'Sair do estúdio' : 'Sala') + '</span><h2>Encerrar a ' + n + ' para todos?</h2><p class="sub">' + quem + '. Encerrando, cada um vê que a ' + n + ' terminou' + (p.cel ? ', e o código do celular deixa de valer' : '') + '.'
        + (S.ev.tipo === 'ao_vivo' ? ' Quem entrou sem conta recebe o convite para conhecer a Falcon.' : '') + (saindo ? ' Se for só uma pausa sua, saia sem encerrar.' : '') + '</p>'
        + '<div class="jan-pe"><button class="btn" type="button" data-fechar="1">' + (saindo ? 'Ficar' : 'Cancelar') + '</button>' + (saindo ? '<button class="btn" type="button" data-acao="sairSem">Sair sem encerrar</button>' : '')
        + '<button class="btn btn-danger" type="button" data-acao="' + (saindo ? 'fimSair' : 'fimTodos') + '">' + (saindo ? 'Encerrar e sair' : 'Encerrar para todos') + '</button></div>');
      return true;
    }
    async function encerrarParaTodos(saindo){
      fechar();
      if(gravando()){ toast('Pare a gravação antes de encerrar.'); return; }
      if(TX.estado !== 'parado') pararQuadro();
      const mandar = function(){ S.sala.v = Math.max(S.sala.v + 1, Date.now()); mandarPalcoVisitas('*', true); };
      mandar();
      const espera = [Extras.aoEncerrar(), new Promise(function(ok){ setTimeout(function(){ mandar(); setTimeout(ok, 300); }, 1200); })];   // de novo, para quem perdeu o primeiro aviso
      if(S.ev.publica || transmissao()) espera.push(encerrar(true));
      toast('Encerrando…');
      await Promise.race([Promise.all(espera), new Promise(function(ok){ setTimeout(ok, 6000); })]);
      if(saindo){ sairJa(); return; }
      renderSala(); toast('A ' + nomeDoDia() + ' terminou para todos.');
    }

    // ── as camadas das outras pessoas no quadro (criadas uma vez por pessoa: o vídeo nunca sai do lugar) ──
    function camadas(){
      if(!S.sala) return;
      const prog = $('#prog'); if(!prog) return;
      const quer = new Set(S.sala.pessoas.keys());
      $$('#prog .camada[data-uid]').forEach(function(el){ if(!quer.has(el.dataset.uid)) el.remove(); });
      quer.forEach(function(uid){
        if(prog.querySelector('.camada[data-uid="' + CSS.escape(uid) + '"]')) return;
        const el = document.createElement('div');
        el.className = 'camada'; el.hidden = true;
        el.dataset.camada = 'cam'; el.dataset.uid = uid; el.dataset.chave = chaveDe(uid);
        el.innerHTML = '<div class="cam"><div class="enq-w"><video autoplay muted playsinline></video></div>'
          + '<div class="cam-off"><span class="cam-ini"></span><span class="cam-off-tx">Câmera desligada</span></div><span class="nm" hidden></span>'
          + '<span class="mudo" hidden>' + IC.micOff + '</span><div class="terco" hidden><b></b><span></span></div></div>' + alcasHTML();
        prog.insertBefore(el, lousa);
      });
      const loc = camadaEl('cam'); if(loc) loc.dataset.chave = chaveDe(S.uid);
    }
    function pintarCamada(el, k){
      const p = S.sala.pessoas.get(k.uid); if(!p) return;
      const v = el.querySelector('video'), tr = p.video;
      if(tr){ if(v._track !== tr){ v._track = tr; v.srcObject = new MediaStream([tr]); v.play().catch(function(){}); } }
      else if(v._track){ v._track = null; v.srcObject = null; }
      el.querySelector('.cam-off').hidden = !!tr;
      el.querySelector('.cam-ini').textContent = iniciais(identidade(k.uid).nome);
      el.querySelector('.mudo').hidden = !!p.audio;
      const e = p.eu || {}, q = e.enq || { x: 50, y: 50, z: 1 }, esp = !!e.espelho;
      el.querySelector('.cam').classList.toggle('espelho', esp);
      const w = el.querySelector('.enq-w'); w.style.transformOrigin = q.x + '% ' + q.y + '%'; w.style.transform = 'scale(' + q.z + ')';
      v.style.objectPosition = (esp ? 100 - q.x : q.x) + '% ' + q.y + '%';
    }

    // ── o som: cada voz num <audio> próprio (o volume de cada um), e a tela compartilhada por outra pessoa ──
    function somDaSala(){
      const box = $('#salaSom'); if(!box) return;
      const quer = new Map();
      S.sala.pessoas.forEach(function(p, uid){
        if(p.audio) quer.set('v:' + uid, { track: p.audio, vol: S.sala.vol[uid] == null ? 1 : S.sala.vol[uid] });
        if(p.telaAudio) quer.set('t:' + uid, { track: p.telaAudio, vol: 1 });
      });
      $$('audio', box).forEach(function(a){ const q = quer.get(a.dataset.k); if(!q || a._track !== q.track){ a.srcObject = null; a.remove(); } });
      quer.forEach(function(q, k){
        let a = box.querySelector('audio[data-k="' + CSS.escape(k) + '"]');
        if(!a){ a = document.createElement('audio'); a.dataset.k = k; a.autoplay = true; a._track = q.track; a.srcObject = new MediaStream([q.track]); box.appendChild(a); a.play().catch(function(){ S.sala.somBloqueado = true; renderSala(); }); }
        a.volume = clamp(q.vol, 0, 1);
      });
    }
    function liberarSom(){ S.sala.somBloqueado = false; $$('#salaSom audio').forEach(function(a){ a.play().catch(function(){}); }); renderSala(); }
    // o que entra no som da gravação (Mixer.sala): eu (no palco), cada voz do palco, a tela
    function fontesDeSom(mic){
      const L = [];
      if(estouNoPalco() && mic) L.push({ chave: 'eu', track: mic });
      noPalco().forEach(function(uid){ const p = S.sala.pessoas.get(uid); if(p && p.audio) L.push({ chave: 'v:' + uid, track: p.audio }); });
      if(S.real.tela) S.real.tela.getAudioTracks().forEach(function(t, i){ L.push({ chave: 'tela' + i, track: t }); });
      if(S.real.tela2) S.real.tela2.getAudioTracks().forEach(function(t, i){ L.push({ chave: 'telb' + i, track: t }); });
      return L;
    }

    // ── quem está falando (para a Conversa seguir a voz, a faixa de fora do palco e a aba Sala) ──
    function medirFala(){
      if(!S.sala) return;
      const buf2 = new Uint8Array(64);
      let melhor = '', nivel = 16;
      S.sala.pessoas.forEach(function(p, uid){
        let a = analisadores.get(uid);
        if(!p.audio){ if(a){ try{ a.src.disconnect(); }catch(_){} analisadores.delete(uid); } return; }
        if(!a || a.track !== p.audio){
          if(a) try{ a.src.disconnect(); }catch(_){}
          const c = audio(), an = c.createAnalyser(); an.fftSize = 128;
          const src = c.createMediaStreamSource(new MediaStream([p.audio])); src.connect(an);
          a = { track: p.audio, an: an, src: src }; analisadores.set(uid, a);
        }
        a.an.getByteFrequencyData(buf2);
        const v = buf2.reduce(function(x, y){ return x + y; }, 0) / buf2.length;
        if(v > nivel){ nivel = v; melhor = uid; }
      });
      analisadores.forEach(function(a, uid){ if(!S.sala.pessoas.has(uid)){ try{ a.src.disconnect(); }catch(_){} analisadores.delete(uid); } });
      const meu = nivelMic(); if(meu > nivel){ melhor = S.uid; }
      if(melhor !== S.sala.falando){
        S.sala.falando = melhor;
        $$('.bast-p').forEach(function(b){ b.classList.toggle('falando', b.dataset.uid === melhor); });
        $$('#painel .pess .av, #painel .pess .av-f').forEach(function(x){ const pe = x.closest('.pess'); x.classList.toggle('fala', !!pe && pe.dataset.uid === melhor); });
        pintarFalaFora();
      }
      // a Conversa segue quem fala, com uns segundos de espera para não pular a cada palavra
      if(melhor && S.cena === 'entrevista' && S.sala.seguirFala && noPalco().indexOf(melhor) >= 0 && melhor !== S.sala.falaCena && Date.now() - S.sala.trocaFala > 4000){
        S.sala.falaCena = melhor; S.sala.trocaFala = Date.now(); aplicar(true);
      }
    }
    function pintarFalaFora(){
      const el = $('#falaFora'); if(!el) return;
      const f = S.sala.falando;
      el.textContent = f && S.sala.palco.indexOf(f) < 0 && (f !== S.uid || micAberto()) ? (f === S.uid ? 'Você está falando fora do palco: a sala ouve, a gravação não.' : identidade(f).nome + ' está falando fora do palco: a sala ouve, a gravação não.') : '';
    }

    // ── a minha câmera e o meu microfone na sala (chamado a cada mudança da barra de baixo) ──
    function midia(){
      if(!conn || S.sala.estado !== 'dentro') return;
      const st = fluxoCamera(), vt = S.camOn && st ? st.getVideoTracks().find(function(t){ return t.readyState === 'live'; }) : null;
      conn.camera(vt || null);
      const at = micAberto() && S.real.cam ? S.real.cam.getAudioTracks().find(function(t){ return t.readyState === 'live'; }) : null;
      conn.microfone(at || null);
      mandarEu();
    }
    function mandarEu(forcar){
      if(!conn || S.sala.estado !== 'dentro') return;
      const o = { nome: S.sala.eu.nome, cargo: S.sala.eu.cargo, enq: S.enq, espelho: !!S.espelho, pediu: !!S.sala.pediu, pediuTela: !!S.sala.pediuTela };
      const j = JSON.stringify(o);
      if(j === ultimoEu && !forcar) return;
      ultimoEu = j; diag.enviadas++;
      conn.enviar('eu', o, { assunto: 'eu' });
    }

    // ── o quadro: quem dirige manda; todos aplicam o mais novo ──
    function estadoQuadro(){
      const o = { v: S.sala.v };
      Q.forEach(function(k){ o[k] = S[k]; });
      o.unidade = S.unidade ? { id: S.unidade.id, titulo: S.unidade.titulo, numero: S.unidade.numero, modulo: S.unidade.modulo } : null;
      o.slides = { usar: S.slides.usar || '', pdf: S.slides.pdf || null, n: slLista().length, h: hashLista() };
      o.palco = S.sala.palco; o.destaque = S.sala.destaque; o.seguirFala = S.sala.seguirFala;
      o.telas = S.sala.telas; o.telaModo = S.sala.telaModo; o.telaOk = S.sala.telaOk; o.telaDe = S.sala.telas[0] || '';
      o.rel = S.rel;   // o relógio de quem dirige: a equipe vê (o convidado ignora)
      return o;
    }
    function hashLista(){ const t = JSON.stringify(slLista()); let h = 0; for(let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return String(h); }
    function mandarQuadro(para){
      if(!S.sala || !dirige()) return;
      if(!para) S.sala.v = Math.max(S.sala.v + 1, Date.now());   // o relógio de cada computador pode estar adiantado: vale sempre o mais novo que já se viu, mais um
      if(!conn || S.sala.estado !== 'dentro') return;
      diag.enviadas++;
      conn.enviar('q', estadoQuadro(), para ? { para: [para] } : { assunto: 'q', so: 'equipe' });
      const h = hashLista();
      if(para || h !== hashSlides){ hashSlides = h; mandarSlides(para); }
      if(!para) mandarPalcoVisitas();
    }
    // quem entrou pelo link não recebe as mensagens do quadro (vê o quadro pelo vídeo do Quadro da sala): só quem está
    // no palco, para saber se aparece na gravação
    let ultimoPv = '';
    function mandarPalcoVisitas(para, fim){
      if(!conn || !S.sala || S.sala.estado !== 'dentro' || !dirige()) return;
      const o = { v: S.sala.v, palco: S.sala.palco, destaque: S.sala.destaque, telaOk: S.sala.telaOk };
      if(fim) o.fim = 'todos'; else if(transmissao() && S.ev.encerrada_em && TX.estado === 'parado') o.fim = true;
      if(o.fim) o.ab = S.ev.tipo === 'ao_vivo';   // aula aberta, e não uma gravação: o convite do fim (SQL 270)
      if(para === '*'){ conn.enviar('pv', o, { assunto: 'pv', so: 'visitas' }); return; }
      if(para){ conn.enviar('pv', o, { para: [para] }); return; }
      const j = JSON.stringify([o.palco, o.destaque, o.telaOk]);
      if(j === ultimoPv) return;
      ultimoPv = j;
      conn.enviar('pv', o, { assunto: 'pv', so: 'visitas' });
    }
    function mandarSlides(para){
      const L = slLista(), h = hashLista();
      L.forEach(function(s, i){ conn.enviar('sl', { h: h, n: L.length, i: i, s: s }, para ? { para: [para] } : { assunto: 'sl' + i, so: 'equipe' }); });
    }
    function receberSlides(o){
      const R0 = S.sala.slEsperando = S.sala.slEsperando && S.sala.slEsperando.h === o.h ? S.sala.slEsperando : { h: o.h, n: o.n, L: [] };
      R0.L[o.i] = o.s;
      if(R0.L.filter(function(x){ return x; }).length === R0.n){ S.slides.lista = R0.L.slice(0, R0.n); S.sala.slEsperando = null; _slAssin = ''; aplicar(false); renderFontes(); renderBarra(); }
    }
    function receberQuadro(o, de){
      if(!dirigeUid(de) || !o) return;
      if(!o.v || o.v <= S.sala.v) return;
      S.sala.v = o.v;
      const unidAntes = S.unidade ? String(S.unidade.id) : '', temaAntes = S.temaUnid, letraAntes = S.letraUnid, slideAntes = S.slide, conteudoAntes = S.conteudo;
      Q.forEach(function(k){ if(o[k] !== undefined) S[k] = o[k]; });
      if(Array.isArray(o.palco)) S.sala.palco = o.palco.slice(0, MAX_PALCO);
      S.sala.destaque = o.destaque || ''; S.sala.seguirFala = o.seguirFala !== false;
      const okAntes = S.sala.telaOk.indexOf(S.uid) >= 0;
      S.sala.telas = Array.isArray(o.telas) ? o.telas.filter(function(u){ return typeof u === 'string'; }).slice(0, 2) : (o.telaDe ? [String(o.telaDe)] : []);
      S.sala.telaModo = o.telaModo === 'prio' ? 'prio' : 'lado';
      S.sala.telaOk = Array.isArray(o.telaOk) ? o.telaOk.filter(function(u){ return typeof u === 'string'; }).slice(0, 20) : [];
      if(o.rel && typeof o.rel === 'object' && cuida() && JSON.stringify(o.rel) !== JSON.stringify(S.rel)){ S.rel = o.rel; Relogio.atualizar(); }
      if(S.sala.palco.indexOf(S.uid) >= 0 && S.sala.pediu){ S.sala.pediu = false; mandarEu(); }
      if(!dirige() && !okAntes && S.sala.telaOk.indexOf(S.uid) >= 0){
        S.sala.pediuTela = false; mandarEu(); renderBarra();
        toast(identidade(de).nome + ' deixou você apresentar a tela: clique em "Apresentar agora", embaixo.');
      }
      const u = o.unidade;
      if((u ? String(u.id) : '') !== unidAntes){ S.unidade = u ? { id: u.id, titulo: u.titulo || '', numero: u.numero || '', modulo: u.modulo } : null; carregarUnidade(); $('#evSub').textContent = subtitulo(); }
      if(o.slides){
        S.slides.usar = o.slides.usar || ''; S.slides.pdf = o.slides.pdf || null;
        if(!o.slides.n){ S.slides.lista = []; } else if(o.slides.h !== hashLista() && !(S.sala.slEsperando && S.sala.slEsperando.h === o.slides.h)) S.sala.slEsperando = { h: o.slides.h, n: o.slides.n, L: [] };
      }
      if(S.conteudo === 'slides') carregarPdfSalvo();
      if(temaAntes !== S.temaUnid){ try{ unidFrame().contentWindow.EstudioEmbed.tema(S.temaUnid); }catch(_){} }
      if(letraAntes !== S.letraUnid) ajustarUnid();
      if(gravando() && S.conteudo === 'slides' && slideAntes !== S.slide) marcarSlide();
      atualizarTela();
      if(gravando()) Mixer.sala();
      aplicar(conteudoAntes === S.conteudo); renderFontes(); renderCenas(); renderBarra(); renderDispositivos(); renderSala();
      if(S.aba === 'secoes' || S.aba === 'notas') renderPainel();
    }
    // ── AS TELAS (07/12): até 2 no quadro (o limite da sala de vídeo), lado a lado ou uma com prioridade (a grande; a outra
    //    fica pequena no canto). Quem dirige compartilha direto; quem não dirige (convidado, equipe, quem entrou pelo link)
    //    pede, quem dirige deixa (telaOk) e a pessoa clica em "Apresentar agora" (o Chrome só pergunta depois de um clique
    //    dela). Quem decide o que aparece é quem dirige: uma tela que ninguém deixou não entra no quadro de ninguém. O
    //    "principal" de quem dirige (souPrincipal) põe no quadro a tela de quem foi deixado e tira a de quem parou; a
    //    permissão acaba quando a pessoa para de apresentar. ──
    const _telaSt = new Map();   // a faixa de vídeo → o fluxo com o som (o mesmo fluxo enquanto a faixa for a mesma)
    function fluxoTelaDe(uid){
      if(uid === S.uid) return S.sala.minha || null;
      const p = S.sala.pessoas.get(uid), tv = p && p.telaVideo;
      if(!tv) return null;
      let st = _telaSt.get(tv);
      if(!st || (st.getAudioTracks()[0] || null) !== (p.telaAudio || null)){ st = new MediaStream([tv].concat(p.telaAudio ? [p.telaAudio] : [])); _telaSt.set(tv, st); }
      return st;
    }
    function porNoVideo(v, st){
      if(!v) return;
      const tv = st ? st.getVideoTracks()[0] || null : null;
      if(v._track === tv) return;
      v._track = tv;
      v.srcObject = tv ? new MediaStream([tv]) : null;
      if(tv) v.play().catch(function(){});
    }
    function atualizarTela(){
      // a minha tela saiu do quadro (quem dirige tirou) ou a minha permissão acabou: ela para de ir para a sala
      if(S.sala.minha && (dirige() ? S.sala.telas.indexOf(S.uid) < 0 : S.sala.telaOk.indexOf(S.uid) < 0)) pararMinhaTela(true);
      const L = S.sala.telas.map(function(uid){ return { uid: uid, st: fluxoTelaDe(uid) }; }).filter(function(x){ return x.st; });
      const usadas = new Set(L.map(function(x){ return x.st.getVideoTracks()[0]; }));
      _telaSt.forEach(function(st, tv){ if(!usadas.has(tv)) _telaSt.delete(tv); });
      S.real.tela = L[0] ? L[0].st : null; S.real.tela2 = L[1] ? L[1].st : null;
      S.real.telaRemota = !!(L[0] && L[0].uid !== S.uid);
      porNoVideo($('#telaVideo'), S.real.tela); porNoVideo($('#telaVideo2'), S.real.tela2);
      const tb = $('#telaBox');
      if(tb){ tb.classList.toggle('duas', L.length === 2); tb.classList.toggle('prio', L.length === 2 && S.sala.telaModo === 'prio'); }
      const v2 = $('#telaVideo2'); if(v2) v2.hidden = L.length < 2;
    }
    // o principal de quem dirige: põe no quadro a tela de quem foi deixado e tira a de quem parou (ou saiu da sala)
    function cuidarTelas(){
      if(!S.sala || !souPrincipal() || S.sala.estado !== 'dentro') return;
      const X = S.sala, tem = function(u){ return u === S.uid ? !!X.minha : !!(X.pessoas.get(u) && X.pessoas.get(u).telaVideo); };
      const naSala = function(u){ return u === S.uid || X.pessoas.has(u); };
      const antes = JSON.stringify([X.telas, X.telaOk, S.conteudo]);
      X.telas.forEach(function(u){ if(tem(u)) X.telaVista[u] = true; });
      // parou (já tinha aparecido e sumiu) ou saiu da sala: sai do quadro, e a permissão acaba
      const fim = new Set(X.telaOk.concat(X.telas).filter(function(u){ return !naSala(u) || (X.telaVista[u] && !tem(u)); }));
      X.telaOk = X.telaOk.filter(function(u){ return !fim.has(u); });
      X.telas = X.telas.filter(function(u){ return !fim.has(u); });
      fim.forEach(function(u){ delete X.telaVista[u]; });
      // quem foi deixado e começou a apresentar entra no quadro (se houver lugar)
      X.telaOk.forEach(function(u){
        if(X.telas.indexOf(u) >= 0 || !tem(u) || X.telas.length >= 2) return;
        X.telas.push(u); X.telaVista[u] = true; S.conteudo = 'tela';
        toast(identidade(u).nome + ' está apresentando a tela: ela entrou no quadro.');
      });
      if(JSON.stringify([X.telas, X.telaOk, S.conteudo]) === antes) return;
      atualizarTela();
      if(gravando()) Mixer.sala();
      aplicar(true); renderFontes(); renderCenas(); renderBarra(); salvarEvento();
    }
    // quem dirige: a minha tela vai para a sala e entra no quadro, junto com a que já estiver lá (até 2)
    async function compartilhar(){
      if(!dirige()) return;
      if(!conn || S.sala.estado !== 'dentro'){ toast('Para compartilhar a tela, espere entrar na sala (aba Sala).', true); return; }
      if(S.sala.telas.length >= 2 && S.sala.telas.indexOf(S.uid) < 0){ toast('Já há 2 telas no quadro, o máximo. Pare uma delas antes de mostrar a sua.', true); return; }
      let st = null;
      try{ st = await conn.tela(S.telaTipo); }
      catch(e){ if(e && e.name === 'NotAllowedError') return; toast('O compartilhamento não abriu: ' + ((e && e.message) || e), true); return; }
      if(!st) return;
      S.sala.minha = st; S.conteudo = 'tela';
      if(S.sala.telas.indexOf(S.uid) < 0) S.sala.telas.push(S.uid);
      S.sala.telaVista[S.uid] = true;
      atualizarTela();
      if(gravando()) Mixer.sala();
      toast('Compartilhando com a sala' + (st.getAudioTracks().length ? ', com som.' : ', sem som.'));
      aplicar(true); renderFontes(); renderCenas(); salvarEvento();
    }
    // quem não dirige: pedir, apresentar (depois de deixarem) e parar
    function pedirTela(){
      if(!conn || S.sala.estado !== 'dentro'){ toast('Espere entrar na sala.'); return; }
      S.sala.pediuTela = !S.sala.pediuTela; mandarEu();
      toast(S.sala.pediuTela ? 'Pedido enviado: quem dirige vê e decide se a sua tela entra no quadro.' : 'Pedido de tela cancelado.');
      renderBarra(); renderSala();
    }
    async function apresentar(){
      if(!conn || S.sala.estado !== 'dentro' || S.sala.minha) return;
      if(S.sala.telaOk.indexOf(S.uid) < 0){ toast('Peça antes: quem dirige decide quem apresenta a tela.', true); return; }
      let st = null;
      try{ st = await conn.tela('janela'); }
      catch(e){ if(e && e.name === 'NotAllowedError') return; toast('A tela não abriu: ' + ((e && e.message) || e) + '. Se já houver 2 telas no quadro, espere uma sair.', true); return; }
      if(!st) return;
      S.sala.minha = st; S.sala.pediuTela = false; mandarEu();
      toast('Você está apresentando a tela. Ela entra no quadro, e quem dirige pode tirar quando quiser.');
      renderBarra(); renderSala();
    }
    // parar a minha tela (eu cliquei, quem dirige tirou do quadro, ou a permissão acabou)
    function pararMinhaTela(deFora){
      if(!S.sala.minha) return;
      if(conn) conn.tela(null).catch(function(){});
      soltouMinhaTela(deFora ? (dirige() ? 'A sua tela saiu do quadro.' : 'Quem dirige tirou a sua tela do quadro.') : 'Você parou de apresentar a tela.');
    }
    function soltouMinhaTela(aviso){
      S.sala.minha = null;
      if(dirige()){ const i = S.sala.telas.indexOf(S.uid); if(i >= 0){ S.sala.telas.splice(i, 1); delete S.sala.telaVista[S.uid]; salvarEvento(); } }
      atualizarTela();
      if(gravando()) Mixer.sala();
      aplicar(true); renderFontes(); renderBarra(); renderSala();
      if(aviso) toast(aviso);
    }
    // quem dirige: deixar (ou não) alguém apresentar; tirar uma tela do quadro; lado a lado ou prioridade
    function deixarTela(uid){
      if(!dirige()) return;
      if(S.sala.telas.length >= 2){ toast('Já há 2 telas no quadro, o máximo. Tire uma antes de deixar outra pessoa apresentar.', true); return; }
      if(S.sala.telaOk.indexOf(uid) < 0) S.sala.telaOk.push(uid);
      const p = S.sala.pessoas.get(uid); if(p) p.pediuTela = false;
      toast(identidade(uid).nome + ' pode apresentar: aparece para ' + (ehVisitante(uid) ? 'a pessoa' : primeiro(identidade(uid).nome)) + ' o botão "Apresentar agora".');
      renderSala(); salvarEvento(); mandarPalcoVisitas();
    }
    function negarTela(uid){
      if(!dirige()) return;
      const p = S.sala.pessoas.get(uid); if(p) p.pediuTela = false;
      if(conn) conn.enviar('negar', { uid: uid, tela: true }, { para: [uid] });
      renderSala();
    }
    function tirarTela(uid){
      if(!dirige()) return;
      if(uid === S.uid){ pararMinhaTela(false); return; }
      S.sala.telas = S.sala.telas.filter(function(u){ return u !== uid; });
      S.sala.telaOk = S.sala.telaOk.filter(function(u){ return u !== uid; });
      delete S.sala.telaVista[uid];
      atualizarTela();
      if(gravando()) Mixer.sala();
      toast('A tela de ' + identidade(uid).nome + ' saiu do quadro.');
      aplicar(true); renderFontes(); renderSala(); salvarEvento(); mandarPalcoVisitas();
    }
    function modoTelas(m){
      if(!dirige()) return;
      if(m === 'trocar'){ if(S.sala.telas.length === 2) S.sala.telas = [S.sala.telas[1], S.sala.telas[0]]; }
      else S.sala.telaModo = m === 'prio' ? 'prio' : 'lado';
      atualizarTela(); aplicar(true); renderFontes(); salvarEvento();
    }
    // a coluna da esquerda de quem dirige, com a tela escolhida: quem está no quadro e como
    function opcoesTelas(){
      const X = S.sala, L = X.telas;
      let h = '';
      if(L.length) h += '<span class="lab">No quadro</span>' + L.map(function(u, i){
        const eu = u === S.uid, nm = eu ? 'A sua tela' : 'A tela de ' + identidade(u).nome;
        return '<div class="tela-q"><span class="txt"><b>' + esc(nm) + '</b><span>' + (fluxoTelaDe(u) ? (L.length === 2 && X.telaModo === 'prio' ? (i === 0 ? 'grande' : 'pequena, no canto') : 'ao vivo') : 'esperando a imagem') + '</span></span>'
          + '<button class="mini-tog" type="button" data-tela-tirar="' + esc(u) + '">' + (eu ? 'Parar' : 'Tirar') + '</button></div>';
      }).join('');
      if(L.length === 2) h += '<div class="seg" data-grupo="telaModo"><button type="button" class="' + (X.telaModo !== 'prio' ? 'on' : '') + '" data-v="lado">Lado a lado</button><button type="button" class="' + (X.telaModo === 'prio' ? 'on' : '') + '" data-v="prio">Prioridade</button></div>'
        + (X.telaModo === 'prio' ? '<button class="mini-tog" type="button" data-acao="telaTrocar">Trocar a grande pela pequena</button>' : '');
      h += '<p class="dica" style="margin:0">Até 2 telas ao mesmo tempo. Quem não dirige pede na barra de baixo, e você deixa na aba Sala.</p>';
      return h;
    }

    // ── a rolagem da unidade: quem dirige rola, todos acompanham ──
    function rolou(w){
      if(!S.sala || !dirige() || !conn || S.sala.estado !== 'dentro' || !S.unidade) return;
      if(performance.now() < S.sala.remotoAte) return;   // a rolagem que acabou de chegar não volta
      const o = { u: S.unidade.id, y: Math.round(w.scrollY || 0), s: S.secAtual || '' }, j = JSON.stringify(o);
      if(j === ultimoSec) return;
      ultimoSec = j;
      conn.enviar('sec', o, { assunto: 'sec', so: 'equipe' });
    }
    function receberRolagem(o, de){
      if(!dirigeUid(de) || !o || !S.unidade || String(o.u) !== String(S.unidade.id)) return;
      S.sala.rolagem = o;
      aplicarRolagem();
    }
    function aplicarRolagem(){
      const o = S.sala && S.sala.rolagem; if(!o) return;
      const fr = unidFrame(); let w = null;
      try{ w = fr && fr.contentWindow; if(!w || !w.EstudioEmbed || !w.EstudioEmbed.pronta()) return; }catch(_){ return; }
      // outra seção: primeiro vai para ela; a rolagem entra no próximo giro (vigiarUnidade), quando a seção já apareceu
      if(o.s && w.EstudioEmbed.atual() !== o.s){
        if(!o.pediu || performance.now() - o.pediu > 2500){ o.pediu = performance.now(); S.sala.remotoAte = performance.now() + 1500; w.EstudioEmbed.ir(o.s); }
        return;
      }
      S.sala.rolagem = null; S.sala.remotoAte = performance.now() + 500;
      ultimoSec = JSON.stringify({ u: o.u, y: o.y, s: o.s });
      try{ w.scrollTo({ top: o.y, left: 0, behavior: 'instant' }); }catch(_){ w.scrollTo(0, o.y); }
      redesenhar();
    }

    // ── os traços e o apontador ──
    const r4 = function(v){ return Math.abs(v) < 2 ? Math.round(v * 10000) / 10000 : Math.round(v * 10) / 10; };
    function tracos(k, o){
      if(!conn || !dirige() || S.sala.estado !== 'dentro') return;
      o.k = k;
      if(o.add) o.add = { id: o.add.id, tipo: o.add.tipo, cor: o.add.cor, w: r4(o.add.w), pts: o.add.pts.map(function(q){ return [r4(q[0]), r4(q[1])]; }) };
      diag.enviadas++;
      conn.enviar('tr', o, { so: 'equipe' });
    }
    function receberTracos(o, de){
      if(!dirigeUid(de) || !o || !o.k) return;
      const L = S.tracos[o.k] = S.tracos[o.k] || [];
      if(o.clr) delete S.tracos[o.k];
      else if(o.add){ if(!L.some(function(t){ return t.id === o.add.id; })) L.push(o.add); }
      else if(o.del) S.tracos[o.k] = L.filter(function(t){ return o.del.indexOf(t.id) < 0; });
      redesenhar(); if(dirige()) renderFerr();
    }
    function mira(p){ if(!conn || !dirige() || S.sala.estado !== 'dentro') return; conn.enviar('mira', { p: [r4(p[0]), r4(p[1])] }, { assunto: 'mira', so: 'equipe' }); }

    // ── a vez de gravar: um de cada vez; todos veem quem grava ──
    function anunciarGravacao(){
      clearInterval(batidaT); batidaT = null;
      if(!conn || S.sala.estado !== 'dentro') return;
      const st = S.rec === 'gravando' || S.rec === 'pausado' ? S.rec : 'parado';
      conn.enviar('grava', { st: st, por: S.uid, ms: Math.round(tempo() * 1000) }, { assunto: 'grava' });
      if(st !== 'parado') batidaT = setInterval(function(){ if(conn && gravando()) conn.enviar('grava', { st: S.rec, por: S.uid, ms: Math.round(tempo() * 1000) }, { assunto: 'grava' }); }, BATIDA);
    }
    function receberGrava(o, de){
      if(!dirigeUid(de) || !o) return;
      if(o.st === 'parado'){ if(S.sala.grava && S.sala.grava.por === de) S.sala.grava = null; }
      else S.sala.grava = { st: o.st, por: de, visto: Date.now(), ms: Math.max(0, Number(o.ms) || 0) };
      renderTopo(); renderBarra(); renderSala();
    }
    function gravandoOutro(){
      const g = S.sala && S.sala.grava;
      if(!g || g.por === S.uid || Date.now() - g.visto > LIVRE) return null;
      return { st: g.st, nome: identidade(g.por).nome, por: g.por, seg: (g.ms + (g.st === 'gravando' ? Date.now() - g.visto : 0)) / 1000 };
    }
    function naoPodeGravar(){
      if(!dirige()) return 'Na sala, gravam o dono e quem gerencia.';
      const o = gravandoOutro();
      if(o) return o.nome + ' já está gravando. Um de cada vez: espere terminar.';
      return '';
    }

    // ── mensagens que chegam ──
    function receber(tipo, o, de){
      if(!S.sala || !de) return;
      diag.recebidas++;
      if(Extras.receber(tipo, o, de)) return;
      if(tipo === 'q') receberQuadro(o, de);
      else if(tipo === 'sec') receberRolagem(o, de);
      else if(tipo === 'tr') receberTracos(o, de);
      else if(tipo === 'mira'){ if(dirigeUid(de) && o && o.p){ S.sala.mira = { p: o.p, t: performance.now() }; redesenhar(); } }
      else if(tipo === 'sl'){ if(dirigeUid(de) && o) receberSlides(o); }
      else if(tipo === 'eu'){
        const p = S.sala.pessoas.get(de); if(!p || !o) return;
        const pediuAntes = !!(p.eu && p.eu.pediu);
        p.eu = { nome: ehVisitante(de) ? '' : String(o.nome || '').slice(0, 80), cargo: ehVisitante(de) ? '' : String(o.cargo || '').slice(0, 120), enq: o.enq && typeof o.enq === 'object' ? { x: clamp(Number(o.enq.x) || 50, 0, 100), y: clamp(Number(o.enq.y) || 50, 0, 100), z: clamp(Number(o.enq.z) || 1, 1, 2.5) } : null, espelho: !!o.espelho, pediu: !!o.pediu };
        p.pediu = p.eu.pediu && S.sala.palco.indexOf(de) < 0;
        if(p.pediu && !pediuAntes && cuida()) toast(identidade(de).nome + ' pediu para subir ao palco.');
        const telaAntes = !!p.pediuTela;
        p.pediuTela = !!o.pediuTela && S.sala.telaOk.indexOf(de) < 0;
        if(p.pediuTela && !telaAntes && cuida()) toast(identidade(de).nome + ' pediu para apresentar a tela.');
        aplicar(false); renderDispositivos(); renderSala();
      }
      else if(tipo === 'oi'){
        if(conn && conn.ehPlateia(de)){ if(souPrincipal()) boasVindas(); return; }
        mandarEu(true);
        Extras.aoChegar(de);
        if(ehVisitante(de)){
          if(souPrincipal()) mandarPalcoVisitas(de);
          if(gravando()) conn.enviar('grava', { st: S.rec, por: S.uid }, { para: [de] });
          return;
        }
        if(souPrincipal()){
          mandarQuadro(de);
          Object.keys(S.tracos).forEach(function(k){ (S.tracos[k] || []).forEach(function(t){ conn.enviar('tr', { k: k, add: t }, { para: [de] }); }); });
          if(gravando()) conn.enviar('grava', { st: S.rec, por: S.uid }, { para: [de] });
          ultimoSec = ''; try{ rolou(unidFrame().contentWindow); }catch(_){}
        } else if(gravando()) conn.enviar('grava', { st: S.rec, por: S.uid }, { para: [de] });
      }
      else if(tipo === 'grava') receberGrava(o, de);
      else if(tipo === 'negar'){
        if(!dirigeUid(de) || !o || o.uid !== S.uid) return;
        if(o.tela){ S.sala.pediuTela = false; mandarEu(); renderBarra(); renderSala(); toast(identidade(de).nome + ': agora não para a tela. Você continua na sala.'); return; }
        S.sala.pediu = false; mandarEu(); renderBarra(); renderSala(); toast(identidade(de).nome + ': agora não. Você continua na sala, fora do palco.');
      }
      else if(tipo === 'papel'){
        if(!dirigeUid(de) || !o || o.uid !== S.uid) return;
        toast(o.papel === 'gerente' ? 'Agora você é da gerência: grava, escolhe a cena e quem sobe ao palco, convida e muda cargos. Abrindo de novo…'
          : o.papel === 'equipe' ? 'Agora você é da equipe: deixa entrar quem espera, desliga microfones e vê o relógio. Abrindo de novo…'
          : 'Agora você é convidado nesta gravação. Abrindo de novo…');
        setTimeout(function(){ window.__saindo = true; location.reload(); }, 2200);
      }
    }

    // ── o palco e a sala (quem dirige) ──
    function palco(uid){
      if(!dirige()) return;
      const i = S.sala.palco.indexOf(uid), nome = identidade(uid).nome;
      if(i >= 0){ S.sala.palco.splice(i, 1); if(S.sala.destaque === uid) S.sala.destaque = ''; toast((uid === S.uid ? 'Você saiu' : nome + ' saiu') + ' do palco: continua na sala, vendo e conversando, mas fora da gravação.'); }
      else {
        if(noPalco().length >= MAX_PALCO){ toast('O palco tem lugar para ' + MAX_PALCO + ' pessoas. Tire alguém antes de pôr outra.', true); return; }
        if(S.sala.palco.length >= MAX_PALCO) S.sala.palco = noPalco();   // quem estava no palco e saiu da sala dá lugar
        S.sala.palco.push(uid);
        const p = S.sala.pessoas.get(uid); if(p) p.pediu = false;
        toast((uid === S.uid ? 'Você subiu' : nome + ' subiu') + ' ao palco: aparece e é ouvido na gravação.');
      }
      if(gravando()) Mixer.sala();
      aplicar(true); renderDispositivos(); renderCenas(); renderSala(); renderBarra(); salvarEvento();
    }
    function destacar(uid){
      if(!dirige()) return;
      S.sala.destaque = S.sala.destaque === uid ? '' : uid;
      if(S.sala.destaque && S.sala.palco.indexOf(uid) < 0){ palco(uid); return; }
      aplicar(true); renderSala(); salvarEvento();
    }
    function pedir(){
      if(!conn || S.sala.estado !== 'dentro'){ toast('Espere entrar na sala.'); return; }
      S.sala.pediu = !S.sala.pediu; mandarEu();
      toast(S.sala.pediu ? 'Pedido enviado: quem dirige vê e decide.' : 'Pedido cancelado.');
      renderBarra(); renderSala();
    }
    const pessoaPeer = function(uid){ const p = S.sala.pessoas.get(uid); return p ? p.peer : null; };

    // ── convites (o dono): quem está convidado, buscar, convidar, mudar o papel, tirar, avisar por e-mail ──
    async function carregarConvites(){
      if(!S.sala) return;
      const r = await conteudo().rpc('estudio_sala', { p_evento: S.ev.id });
      if(r.error){ console.warn('[sala] convites', r.error.message); return; }
      S.sala.convites = (r.data || []).filter(function(c){ return c.papel !== 'dono'; });
      S.sala.convitesLidos = true;
      (r.data || []).forEach(function(c){ if(c.foto) S.sala.fotos[c.user_id] = c.foto; if(c.papel === 'dono' && c.nome) S.sala.donoNome = c.nome; });
      renderSala(); renderDispositivos(); aplicar(false);
      const j = $('#convLista'); if(j) pintarConvites();
    }
    let _buscaT = null, _pessoas = [];
    function abrirConvidar(){
      if(!S.ev || !dirige()){ toast('Só o dono e a gerência convidam.'); return; }
      janela('<span class="lab">Convidar para a gravação</span><h2>Quem entra nesta sala</h2>'
        + '<div class="caixa" id="convVisita"></div>'
        + '<div class="blk-t" style="margin-top:1.4rem"><span class="lab">Convidar alguém da equipe pelo nome</span></div>'
        + '<p class="sub">Para admins e professores da Falcon, até 7. O convite chega por e-mail e no sino. Cada um entra com um cargo, que dá para mudar depois, aqui ou na aba Sala.</p>'
        + '<div class="field"><label for="convBusca">Buscar admin ou professor</label><input class="inp" id="convBusca" placeholder="Nome ou e-mail" autocomplete="off"></div>'
        + '<div class="lista-conv" id="convPessoas"><p class="dica" style="padding:.6rem .8rem;margin:0">Carregando…</p></div>'
        + '<div class="field" style="margin-top:1rem"><label for="convPapel">Entra como</label><select class="inp" id="convPapel"><option value="convidado">Convidado: entra fora do palco e aparece na gravação quando quem dirige puser no palco</option><option value="equipe">Equipe: deixa entrar quem espera, desliga microfones e vê o relógio; não grava</option><option value="gerente">Gerência: faz tudo o que o dono faz (grava, palco, cena, convites e cargos)</option></select></div>'
        + '<div class="jan-pe" style="margin-top:.2rem"><span class="esp"></span><button class="btn btn-primary" type="button" data-acao="convEnviar" disabled id="convEnviar">Convidar e avisar por e-mail</button></div>'
        + '<div style="height:1.2rem"></div><div class="blk-t"><span class="lab">Já convidados</span><span class="sub" id="convN"></span></div><div id="convLista"></div>'
        + '<div class="jan-pe"><button class="btn" type="button" data-fechar="1">Fechar</button></div>', true);
      buscarPessoas('');
      pintarConvites();
      _linkVisita = undefined; pintarLinkVisita();
      conteudo().rpc('estudio_link_visita', { p_evento: S.ev.id, p_acao: 'ver' }).then(function(r){
        if(r.error){ console.warn('[sala] link', r.error.message); _linkVisita = null; }
        else _linkVisita = (r.data && r.data.codigo) || '';
        pintarLinkVisita();
      });
    }
    // ── o link da sala (SQL 214; um link só para todos desde 06/12): só o dono cria, troca e desliga ──
    let _linkVisita;   // undefined: carregando · null: não abriu · '': sem link · o código
    const urlVisita = function(c){ return location.origin + location.pathname + '?e=' + S.ev.id + '&v=' + c; };
    function pintarLinkVisita(){
      const box = $('#convVisita'); if(!box) return;
      const c = _linkVisita;
      let h = '<h4>' + (transmissao() ? 'Link de quem vai falar' : 'Link da sala') + '</h4>';
      if(transmissao()) h += '<p>Este evento é uma transmissão. <b>O público entra pela página do evento</b> (o endereço está no painel, em Estúdio, no cartão do evento) e só assiste. O link abaixo é outro: serve para quem vai aparecer e falar com você, com câmera e microfone.</p>';
      if(c === undefined) h += '<p>Carregando…</p>';
      else if(c === null) h += '<p>O link não abriu agora. Feche e abra esta janela de novo.</p>';
      else if(!c) h += '<p>Um link só, para todo mundo: quem tem conta na Falcon entra com a conta; quem não tem digita o nome e o cargo. Todos passam pela sala de espera (menos quem gerencia), e você decide quem entra. Lá dentro, cada um vê o quadro e as pessoas e só aparece na gravação quando você puser no palco.</p><button class="btn btn-sm btn-primary" type="button" data-acao="linkGerar">Criar o link</button>';
      else h += '<p>Mande este link para quem vai participar, por WhatsApp ou e-mail. Quem tem conta na Falcon entra com a conta; quem não tem digita o nome e o cargo. Todos passam pela sala de espera (menos quem gerencia), e você decide quem entra.</p>'
        + '<div class="link-sala"><input class="inp" id="convLinkVisita" readonly value="' + esc(urlVisita(c)) + '"><button class="btn btn-sm" type="button" data-acao="linkCopiar">Copiar</button></div>'
        + '<div class="duo-bt" style="margin-top:.7rem"><button class="mini-tog" type="button" data-acao="linkTrocar">Trocar por outro link</button><button class="mini-tog" type="button" data-acao="linkDesligar">Desligar o link</button></div>'
        + '<p class="dica">Trocar ou desligar faz este link parar de abrir. Quem já está na sala continua. Quem não é da equipe vê o quadro como um vídeo, que sai do seu computador: o Chrome pede, uma vez, para compartilhar esta aba.</p>';
      box.innerHTML = h;
    }
    async function linkVisitaAcao(acao, bt){
      // trocar e desligar pedem um segundo clique
      if((acao === 'gerar' && _linkVisita) || acao === 'desligar'){
        if(!bt.dataset.conf){ const t = bt.textContent; bt.dataset.conf = '1'; bt.classList.add('conf'); bt.textContent = 'Clique de novo para confirmar'; setTimeout(function(){ if(bt.isConnected){ delete bt.dataset.conf; bt.classList.remove('conf'); bt.textContent = t; } }, 4000); return; }
      }
      bt.disabled = true;
      const r = await conteudo().rpc('estudio_link_visita', { p_evento: S.ev.id, p_acao: acao });
      bt.disabled = false;
      if(r.error){ toast(/so_o_dono|so_quem_dirige/.test(r.error.message) ? 'Só o dono e a gerência cuidam do link.' : 'Não deu: ' + r.error.message, true); return; }
      const antes = _linkVisita;
      _linkVisita = (r.data && r.data.codigo) || '';
      pintarLinkVisita();
      if(acao === 'desligar'){ toast('Link desligado: ele não abre mais.'); return; }
      toast(antes ? 'Link trocado: o antigo não abre mais. Copie o novo.' : 'Link criado. Copie e mande para quem vai entrar.');
      if(S.sala) return;
      // o primeiro link num estúdio sem convidados: o estúdio vira sala (para ter a sala de espera)
      const eu = await conteudo().rpc('estudio_eu', { p_evento: S.ev.id });
      if(!eu.error && eu.data && eu.data.papel){ ligar(eu.data); renderTudo(); entrar(); }
    }
    async function buscarPessoas(q){
      const r = await conteudo().rpc('estudio_pessoas', { p_busca: q || '' });
      const box = $('#convPessoas'); if(!box) return;
      if(r.error){ box.innerHTML = '<p class="dica" style="padding:.6rem .8rem;margin:0">A lista não abriu: ' + esc(r.error.message) + '</p>'; return; }
      const ja = new Set((S.sala ? S.sala.convites : []).map(function(c){ return c.user_id; }));
      _pessoas = (r.data || []).filter(function(p){ return !ja.has(p.user_id) && p.user_id !== (S.sala ? S.sala.dono : S.ev.criado_por); });
      box.innerHTML = _pessoas.length ? _pessoas.map(function(p){ return '<label><input type="checkbox" data-conv="' + esc(p.user_id) + '">' + (p.foto ? '<img class="av-mini" src="' + esc(p.foto) + '" alt="">' : '<span class="av-mini ini">' + esc(iniciais(p.nome)) + '</span>') + '<span>' + esc(p.nome) + '<small>' + esc(p.tipo) + '</small></span></label>'; }).join('')
        : '<p class="dica" style="padding:.6rem .8rem;margin:0">' + (q ? 'Ninguém com esse nome ou e-mail entre os admins e professores.' : 'Todos os admins e professores já foram convidados.') + '</p>';
      contarMarcados();
    }
    function contarMarcados(){ const n = $$('#convPessoas input[data-conv]:checked').length, b = $('#convEnviar'); if(b){ b.disabled = !n; b.textContent = n > 1 ? 'Convidar ' + n + ' e avisar por e-mail' : 'Convidar e avisar por e-mail'; } }
    function pintarConvites(){
      const box = $('#convLista'); if(!box) return;
      const L = S.sala ? S.sala.convites : [];
      const n = $('#convN'); if(n) n.textContent = L.length + ' de 7';
      box.innerHTML = L.length ? L.map(function(c){
        const dentro = S.sala && S.sala.pessoas.has(c.user_id);
        return '<div class="pess" data-uid="' + esc(c.user_id) + '">' + (c.foto ? '<span class="av"><img src="' + esc(c.foto) + '" alt=""></span>' : '<span class="av"><span class="ini">' + esc(iniciais(c.nome)) + '</span></span>')
          + '<div class="tx"><b>' + esc(c.nome || 'Sem nome') + '</b><span>' + (dentro ? 'na sala agora' : c.situacao === 'aceito' ? 'aceitou' : 'convidado') + (c.avisado_em ? ' · avisado por e-mail' : ' · ainda sem e-mail') + '</span></div>'
          + '<div class="acs"><select class="inp mini-sel" data-conv-papel="' + esc(c.user_id) + '" aria-label="Cargo de ' + esc(c.nome) + '">' + ['convidado', 'equipe', 'gerente'].map(function(k){ return '<option value="' + k + '"' + (c.papel === k ? ' selected' : '') + '>' + NOMES_CARGO[k] + '</option>'; }).join('') + '</select>'
          + '<button class="peq" type="button" data-conv-avisar="' + esc(c.user_id) + '" title="Mandar o e-mail de novo" aria-label="Mandar o e-mail de novo para ' + esc(c.nome) + '">' + IC.carta + '</button>'
          + '<button class="peq off" type="button" data-conv-tirar="' + esc(c.user_id) + '" title="Tirar o convite" aria-label="Tirar o convite de ' + esc(c.nome) + '">' + IC.x + '</button></div></div>';
      }).join('') : '<p class="dica">Ninguém convidado ainda.</p>';
    }
    async function avisar(user){
      const r = await sb.functions.invoke('estudio-ingresso', { body: Object.assign({ acao: 'avisar', evento: S.ev.id }, user ? { user: user } : {}) });
      let d = r.data; if(r.error){ try{ d = await r.error.context.json(); }catch(_){ d = null; } }
      return d || { ok: false };
    }
    async function convidar(){
      const ids = $$('#convPessoas input[data-conv]:checked').map(function(x){ return x.dataset.conv; });
      if(!ids.length) return;
      const papel = $('#convPapel').value, b = $('#convEnviar');
      if(b){ b.disabled = true; b.textContent = 'Convidando…'; }
      const erros = [];
      for(const id of ids){
        const r = await conteudo().rpc('estudio_convidar', { p_evento: S.ev.id, p_user: id, p_papel: papel });
        if(r.error) erros.push(erroCargo(r.error.message));
      }
      if(!S.sala){
        // a primeira pessoa convidada: o estúdio vira sala
        const eu = await conteudo().rpc('estudio_eu', { p_evento: S.ev.id });
        if(!eu.error && eu.data && eu.data.papel){ ligar(eu.data); renderTudo(); entrar(); }
      }
      const av = await avisar();
      await carregarConvites();
      if(erros.length) toast('Nem todos foram convidados: ' + erros[0], true);
      else toast(ids.length > 1 ? ids.length + ' convidados.' : 'Convidado.' + (av.ok ? (av.enviados ? ' O e-mail saiu.' : '') : ' O e-mail não saiu agora: use "Mandar o e-mail de novo".'), !av.ok);
      buscarPessoas($('#convBusca') ? $('#convBusca').value : '');
    }

    // ── a área "Fora do palco", no pé da coluna da direita (à vista em qualquer aba; recolhe no cabeçalho): quem está
    //    na sala e não está no palco. A sala vê e ouve (o microfone ligado fora do palco é o "ponto" de quem apresenta);
    //    a gravação, não: o som gravado leva só quem está no palco (Mixer.sala) ──
    function renderBast(){
      const el = $('#bast'); if(!el) return;
      // sozinho no palco, a área não tem o que mostrar (a coluna da esquerda já explica o palco)
      if(!S.sala || (!S.sala.pessoas.size && estouNoPalco())){ el.hidden = true; pintarFalaFora(); return; }
      el.hidden = false;
      const fora = presentes().filter(function(u){ return S.sala.palco.indexOf(u) < 0; });
      let h = '<button type="button" class="bast-cab" data-acao="foraRecolher" title="Recolher ou abrir">'
        + '<span class="lab">Fora do palco</span><span class="bast-n">' + (fora.length || 'ninguém') + '</span>'
        + '<span class="bast-seta">' + IC.ant + '</span><span class="sub">a sala vê e ouve · a gravação não</span></button>';
      if(!fora.length) h += '<div class="bast-vazio">' + (S.sala.pessoas.size ? 'Todos estão no palco. Quem sair do palco aparece aqui.' : 'Quem entrar na sala aparece aqui até ' + (dirige() ? 'você pôr' : 'quem dirige pôr') + ' no palco.') + '</div>';
      else h += '<div class="bast-lista">' + fora.map(function(uid){
        const eu = uid === S.uid, p = S.sala.pessoas.get(uid), id = identidade(uid);
        const temVideo = eu ? !!(S.camOn && S.real.cam && S.real.cam.getVideoTracks().length) : !!(p && p.video);
        const micOn = eu ? micAberto() : !!(p && p.audio), pediu = eu ? S.sala.pediu : !!(p && p.pediu);
        return '<div class="bast-p" data-uid="' + esc(uid) + '"><div class="bast-v">'
          + (temVideo ? '<video autoplay muted playsinline data-bast="' + esc(uid) + '"' + ((eu ? S.espelho : p && p.eu && p.eu.espelho) ? ' class="espelho"' : '') + '></video>' : '<div class="sem">' + (id.foto ? '<img src="' + esc(id.foto) + '" alt="">' : esc(iniciais(id.nome))) + '</div>')
          + '<span class="ng">não grava</span><span class="nm">' + esc(eu ? 'Você' : id.nome) + '</span>' + (micOn ? '' : '<span class="mudo">' + IC.micOff + '</span>') + '</div>'
          + '<div class="bast-rod"><span class="bast-st">' + (!micOn ? 'Microfone desligado' : 'Microfone ligado: a sala ouve, a gravação não') + (pediu ? ' · <b>pediu para subir</b>' : '') + '</span>'
          + (dirige() ? '<button class="btn btn-sm" type="button" data-palco="' + esc(uid) + '">Pôr no palco</button>' : '') + '</div></div>';   // o convidado pede pela barra de baixo
      }).join('') + '</div>';
      // igual ao que já está: não refaz (refazer pisca os vídeos)
      if(el._h === h){ pintarFalaFora(); return; }
      el._h = h;
      el.innerHTML = h;
      const cab = $('.bast-cab', el); if(cab) cab.setAttribute('aria-expanded', Colunas.foraRecolhido() ? 'false' : 'true');
      $$('.bast-p', el).forEach(function(b){ b.classList.toggle('falando', b.dataset.uid === S.sala.falando); });
      $$('video[data-bast]', el).forEach(function(v){
        const uid = v.dataset.bast, p = S.sala.pessoas.get(uid);
        v.srcObject = uid === S.uid ? fluxoCamera() : (p && p.video ? new MediaStream([p.video]) : null);
        v.play().catch(function(){});
      });
      pintarFalaFora();
    }

    // ── a coluna da esquerda: o meu cartão e o de cada pessoa da sala ──
    function cartaoEu(mini, nome, estado, noQuadro){
      const no = estouNoPalco();
      return '<div class="fonte cam-card' + (no && noQuadro ? ' on' : '') + '"><span class="mini">' + mini + '</span><span class="txt"><b>' + esc(primeiro(nome) || 'Você') + ' (você)</b><span id="camEstado">' + esc(estado) + '</span></span>'
        + (dirige() ? '<button class="olho' + (no ? ' on' : '') + '" type="button" data-palco="' + esc(S.uid) + '" title="' + (no ? 'Sair do palco' : 'Subir ao palco') + '" aria-label="' + (no ? 'Sair do palco' : 'Subir ao palco') + '">' + (no ? IC.olho : IC.olhoOff) + '</button>' : '') + '</div>';
    }
    function cartoesOutros(){
      let h = '';
      S.sala.pessoas.forEach(function(p, uid){
        const no = S.sala.palco.indexOf(uid) >= 0, id = identidade(uid);
        const mini = p.video ? '<video autoplay muted playsinline data-mini="' + esc(uid) + '"' + (p.eu && p.eu.espelho ? ' class="espelho"' : '') + '></video>' : id.foto ? '<img src="' + esc(id.foto) + '" alt="">' : '<span class="ini">' + esc(iniciais(id.nome)) + '</span>';
        h += '<div class="fonte cam-card' + (no ? ' on' : '') + '" data-uid="' + esc(uid) + '"><span class="mini">' + mini + '</span><span class="txt"><b>' + esc(id.nome) + '</b><span>' + (no ? 'No palco' : 'Fora do palco') + (S.sala.destaque === uid && no ? ' · em destaque' : '') + (p.pediu && !no ? ' · pediu para subir' : '') + (!p.video ? ' · sem câmera' : '') + '</span></span>'
          + (dirige() ? '<button class="olho' + (no ? ' on' : '') + '" type="button" data-palco="' + esc(uid) + '" title="' + (no ? 'Tirar do palco' : 'Pôr no palco') + '" aria-label="' + (no ? 'Tirar do palco' : 'Pôr no palco') + ' ' + esc(id.nome) + '">' + (no ? IC.olho : IC.olhoOff) + '</button>' : '') + '</div>';
      });
      return h + '<p class="dica">' + (dirige() ? 'O olho põe a pessoa no palco (até ' + MAX_PALCO + '). ' : '') + 'Só quem está no palco aparece e é ouvido na gravação. Fora do palco, a sala vê e ouve; a gravação, não.</p>';
    }
    function ligarMinis(){
      $$('#dispositivos video[data-mini]').forEach(function(v){ const p = S.sala.pessoas.get(v.dataset.mini); if(p && p.video && v._track !== p.video){ v._track = p.video; v.srcObject = new MediaStream([p.video]); v.play().catch(function(){}); } });
      const n = $('#nNoAr'); if(n) n.textContent = noPalco().length + ' no palco';
    }

    // ── o que o convidado vê no lugar dos controles ──
    function fontesConvidado(){
      const u = S.unidade;
      const o = S.conteudo === 'unidade' ? 'A unidade' + (u ? ' ' + (u.numero ? u.numero + ' · ' : '') + u.titulo : '') : S.conteudo === 'slides' ? 'Os slides' + (nSlides() ? ' (' + (S.slide + 1) + ' de ' + nSlides() + ')' : '') : S.conteudo === 'tela' ? (S.sala.telas.length ? S.sala.telas.map(function(u){ return u === S.uid ? 'A sua tela' : 'A tela de ' + identidade(u).nome; }).join(' e ') : 'A tela compartilhada') : 'Só as câmeras';
      return '<div class="caixa"><h4>No ar agora</h4><p>' + esc(o) + '</p><p class="dica">Quem dirige escolhe o que mostrar e a cena. A rolagem da unidade e os slides acompanham sozinhos.</p></div>';
    }
    function barraConvidado(){
      return (estouNoPalco() ? '<span class="chip verde">No palco · você aparece e é ouvido na gravação</span>'
        : '<span class="chip">Fora do palco · a gravação não pega você</span><button class="btn btn-sm" type="button" data-acao="salaPedir">' + IC.erguer + (S.sala.pediu ? 'Cancelar o pedido' : 'Pedir para subir') + '</button>')
        + botaoTela();
    }
    // a tela de quem não dirige: pedir, apresentar (depois que deixarem), parar
    function botaoTela(){
      if(S.sala.minha) return '<button class="btn btn-sm" type="button" data-acao="salaTelaParar">' + IC.tela + 'Parar de apresentar</button>';
      if(S.sala.telaOk.indexOf(S.uid) >= 0) return '<button class="btn btn-sm btn-primary" type="button" data-acao="salaApresentar">' + IC.tela + 'Apresentar agora</button>';
      return '<button class="btn btn-sm" type="button" data-acao="salaPedirTela">' + IC.tela + (S.sala.pediuTela ? 'Cancelar o pedido de tela' : 'Pedir para apresentar a tela') + '</button>';
    }

    // ── o quadro para quem entrou pelo link (a aba Sala de quem dirige) ──
    function caixaQuadro(){
      if(!dirige()) return '';
      const nv = visitasNaSala().length;
      if(transmissao()){
        if(TX.estado === 'no_ar' || quadroDeOutro()) return '';
        if(TX.estado === 'pedindo') return '<div class="caixa ouro"><h4>Pondo no ar</h4><p>Na janela do Chrome, escolha esta aba (Estúdio · Falcon) e clique em Compartilhar.</p></div>';
        if(TX.estado === 'ligando') return '<div class="caixa"><h4>Pondo no ar</h4><p>Ligando…</p></div>';
        return '<div class="caixa ouro"><h4>A transmissão está fora do ar</h4><p>Quem chega pela página do evento espera com o chat aberto: não vê o quadro nem ouve a sala. Quando for começar, clique em "Pôr no ar" e, na janela do Chrome, escolha esta aba (Estúdio · Falcon) e clique em Compartilhar.</p>'
          + (TX.erro && TX.erro !== 'recusou' && TX.erro !== 'outra-aba' ? '<p class="dica">Da última vez: ' + esc(TX.erro) + '</p>' : '')
          + '<button class="btn btn-sm btn-primary" type="button" data-acao="arPor">Pôr no ar</button></div>';
      }
      if(!souPrincipal()){
        if(!nv) return '';
        const ds = presentes().filter(dirigeUid), pr = ds.indexOf(S.sala.dono) >= 0 ? S.sala.dono : ds.sort()[0];
        return '<div class="caixa"><h4>Quem entrou pelo link</h4><p>Vê o quadro como um vídeo, que sai do computador de ' + esc(identidade(pr).nome) + '.</p></div>';
      }
      if(TX.estado === 'no_ar') return nv ? '<div class="caixa"><h4>Quem entrou pelo link vê o quadro</h4><p>Como um vídeo, que sai deste computador: é o mesmo que está sendo gravado. ' + (nv === 1 ? '1 pessoa vendo.' : nv + ' pessoas vendo.') + '</p></div>' : '';
      if(TX.estado === 'pedindo') return '<div class="caixa ouro"><h4>Quadro para quem entrou pelo link</h4><p>Na janela do Chrome, escolha esta aba (Estúdio · Falcon) e clique em Compartilhar.</p></div>';
      if(TX.estado === 'ligando') return '<div class="caixa"><h4>Quadro para quem entrou pelo link</h4><p>Ligando…</p></div>';
      if(!nv) return '';
      return '<div class="caixa ouro"><h4>Quem entrou pelo link não vê o quadro</h4><p>A unidade só abre com conta, então essa pessoa vê o quadro como um vídeo, que sai deste computador. Clique abaixo e, na janela do Chrome, escolha esta aba (Estúdio · Falcon) e clique em Compartilhar. É a mesma permissão de quando você grava.</p>'
        + (TX.erro && TX.erro !== 'recusou' && TX.erro !== 'outra-aba' ? '<p class="dica">Da última vez: ' + esc(TX.erro) + '</p>' : '')
        + '<button class="btn btn-sm btn-primary" type="button" data-acao="mostrarQuadro">Mostrar o quadro</button></div>';
    }

    // quem assiste, recolhido: a conta e, ao abrir, os nomes (em ordem alfabética) com "Tirar"
    function caixaPlateia(){
      if(!transmissao() || !cuida()) return '';
      const L = S.sala.plateia, n = L.length, ab = S.sala.platAberta && n;
      let h = '<div class="blk-t" style="margin-top:1rem"><span class="lab">Assistindo</span><span class="sub">' + (n === 1 ? '1 pessoa' : n + ' pessoas') + '</span></div>';
      if(!n) return h + '<p class="dica">Quem entrar pela página do evento aparece aqui, só para você' + (S.sala.papel === 'dono' ? ' e a sua equipe' : '') + '.</p>';
      h += '<button class="mini-tog" type="button" data-acao="platAbrir" aria-expanded="' + !!ab + '">' + (ab ? 'Recolher os nomes' : 'Ver os nomes') + '</button>';
      if(ab) h += '<div class="plat-l">' + L.slice().sort(function(a, b){ return a.nome.localeCompare(b.nome, 'pt-BR'); }).slice(0, 200).map(function(p){
        return '<div class="plat-i"><span>' + esc(p.nome || 'Sem nome') + '</span>' + (dirige() ? '<button class="mini-tog" type="button" data-tirar-plat="' + esc(p.peer) + '">Tirar</button>' : '') + '</div>';
      }).join('') + (n > 200 ? '<p class="dica">E mais ' + (n - 200) + '.</p>' : '') + '</div>';
      return h;
    }

    // ── a checagem (aba Checagem) ──
    function checagem(){
      const L = [];
      if(S.sala.semRede) L.push(['at', (S.sala.semRede === 'nao_configurado' ? 'A sala de vídeo ainda não está ligada. ' : '') + (NOMES_ERRO[S.sala.semRede] || NOMES_ERRO.falha)]);
      else if(S.sala.estado === 'dentro') L.push(['ok', 'Na sala de vídeo: ' + (S.sala.pessoas.size ? (S.sala.pessoas.size + 1) + ' pessoas' : 'só você por enquanto') + '.']);
      else L.push(['es', 'Entrando na sala de vídeo…']);
      if(S.sala.pessoas.size) L.push(['at', 'Use fone de ouvido: sem ele, a voz da sala sai pela caixa e volta pelo seu microfone.']);
      if(dirige() && S.conteudo === 'unidade') L.push(['at', 'Na sala, o som tocado dentro da unidade (vídeos e áudios) não entra na gravação. Para mostrar um vídeo com som, compartilhe a aba dele.']);
      if(S.sala.somBloqueado) L.push(['at', 'O Chrome segurou o som da sala: clique em "Ouvir a sala", na aba Sala.']);
      if(transmissao()){ if(dirige() && TX.estado !== 'no_ar' && !quadroDeOutro()) L.push(['at', 'A transmissão está fora do ar: quem assiste só vê e ouve depois de "Pôr no ar", no alto.']); }
      else if(quadroPreciso() && TX.estado !== 'no_ar') L.push(['at', 'Quem entrou pelo link ainda não vê o quadro: clique em "Mostrar o quadro", na aba Sala.']);
      return L;
    }

    // ── a aba Sala ──
    function painel(){
      const X = S.sala;
      let h = '';
      if(X.semRede) h += '<div class="caixa ambar"><h4>' + (X.semRede === 'nao_configurado' ? 'A sala de vídeo ainda não está ligada' : 'Fora da sala de vídeo') + '</h4><p>' + esc(NOMES_ERRO[X.semRede] || NOMES_ERRO.falha) + '</p>' + (X.erro ? '<p class="dica">' + esc(X.erro) + '</p>' : '') + (X.semRede !== 'nao_configurado' ? '<button class="btn btn-sm" type="button" data-acao="salaEntrar">Tentar de novo</button>' : '') + '</div>';
      else if(X.estado !== 'dentro') h += '<div class="caixa"><p>Entrando na sala de vídeo…</p></div>';
      if(X.somBloqueado) h += '<div class="caixa ouro"><h4>O som da sala está parado</h4><p>O Chrome só toca som depois de um clique nesta página.</p><button class="btn btn-sm btn-primary" type="button" data-acao="salaOuvir">Ouvir a sala</button></div>';
      const go = gravandoOutro();
      if(go) h += '<div class="caixa verm"><p><b>' + esc(go.nome) + '</b> está ' + (go.st === 'pausado' ? 'com a gravação em pausa' : 'gravando') + '. Quem está no palco aparece e é ouvido.</p></div>';
      if(cuida() && X.espera.length) h += '<div class="caixa ouro"><h4>Sala de espera</h4>' + X.espera.map(function(p){ return '<div class="pess solta"><span class="av"><span class="ini">' + esc(iniciais(p.nome)) + '</span></span><div class="tx"><b>' + esc(p.nome) + '</b><span>' + (ehVisitante(p.uid) ? rotuloVisitante(p.uid) + ' · quer entrar' : X.convitesLidos && !convite(p.uid) ? 'quer entrar sem convite (é da equipe da Falcon)' : 'quer entrar') + '</span></div></div><div class="duo-bt"><button class="btn btn-sm btn-primary" type="button" data-aceitar="' + esc(p.peer) + '">Deixar entrar</button><button class="btn btn-sm" type="button" data-recusar="' + esc(p.peer) + '">Recusar</button></div>'; }).join('') + '</div>';
      h += caixaQuadro();
      const pedidos = Array.from(X.pessoas.keys()).filter(function(u){ const p = X.pessoas.get(u); return p.pediu && X.palco.indexOf(u) < 0; });
      if(cuida() && pedidos.length) h += '<div class="caixa ouro"><h4>Pediu para subir ao palco</h4>' + pedidos.map(function(u){ return '<div class="pess solta">' + retrato(u) + '<div class="tx"><b>' + esc(identidade(u).nome) + '</b><span>está fora do palco, na sala</span></div></div>' + (dirige() ? '<div class="duo-bt"><button class="btn btn-sm btn-primary" type="button" data-palco="' + esc(u) + '">Pôr no palco</button><button class="btn btn-sm" type="button" data-negar="' + esc(u) + '">Agora não</button></div>' : ''); }).join('') + (dirige() ? '' : '<p class="dica">Quem decide é o dono ou a gerência.</p>') + '</div>';
      const pedTela = Array.from(X.pessoas.keys()).filter(function(u){ return X.pessoas.get(u).pediuTela && X.telaOk.indexOf(u) < 0; });
      if(cuida() && pedTela.length) h += '<div class="caixa ouro"><h4>Pediu para apresentar a tela</h4>' + pedTela.map(function(u){ return '<div class="pess solta">' + retrato(u) + '<div class="tx"><b>' + esc(identidade(u).nome) + '</b><span>' + (X.telas.length >= 2 ? 'já há 2 telas no quadro: tire uma antes' : 'a tela entra no quadro quando a pessoa começar') + '</span></div></div>' + (dirige() ? '<div class="duo-bt"><button class="btn btn-sm btn-primary" type="button" data-tela-ok="' + esc(u) + '"' + (X.telas.length >= 2 ? ' disabled' : '') + '>Deixar apresentar</button><button class="btn btn-sm" type="button" data-tela-nao="' + esc(u) + '">Agora não</button></div>' : ''); }).join('') + (dirige() ? '' : '<p class="dica">Quem decide é o dono ou a gerência.</p>') + '</div>';
      const nPalco = noPalco().length;
      h += '<div class="blk-t" style="margin-top:.3rem"><span class="lab">Na sala</span><span class="sub">' + (X.pessoas.size + 1) + (X.pessoas.size ? ' pessoas' : ' pessoa') + '</span></div>';
      presentes().forEach(function(uid){
        const eu = uid === S.uid, p = X.pessoas.get(uid), no = X.palco.indexOf(uid) >= 0, id = identidade(uid);
        const micOn = eu ? micAberto() : !!(p && p.audio), camOn = eu ? !!(S.camOn && S.real.cam && S.real.cam.getVideoTracks().length) : !!(p && p.video);
        h += '<div class="pess" data-uid="' + esc(uid) + '">' + retrato(uid) + '<div class="tx"><b>' + esc(id.nome) + '</b><span>' + (eu ? 'Você' : rotuloPapel(uid)) + ' · ' + (no ? 'no palco' : 'fora do palco') + (X.destaque === uid && no && nPalco > 1 ? ' · destaque' : '') + '</span></div><div class="acs">'
          + (eu ? '<button class="peq ' + (micOn ? '' : 'off') + '" type="button" data-acao="meuMic" title="' + (micOn ? 'Desligar o meu microfone' : 'Ligar o meu microfone') + '">' + (micOn ? IC.mic : IC.micOff) + '</button>'
            : cuida() ? '<button class="peq ' + (micOn ? '' : 'off') + '" type="button" data-silenciar="' + esc(uid) + '" title="' + (micOn ? 'Desligar o microfone de ' + esc(primeiro(id.nome)) : 'Microfone desligado (só a pessoa liga de novo)') + '"' + (micOn ? '' : ' disabled') + '>' + (micOn ? IC.mic : IC.micOff) + '</button>'
            : '<span class="peq ' + (micOn ? '' : 'off') + '" aria-label="' + (micOn ? 'Microfone ligado' : 'Microfone desligado') + '">' + (micOn ? IC.mic : IC.micOff) + '</span>')
          + '<span class="peq ' + (camOn ? '' : 'off') + '" aria-label="' + (camOn ? 'Câmera ligada' : 'Câmera desligada') + '">' + (camOn ? IC.cam : IC.camOff) + '</span>'
          + (dirige() ? '<button class="peq ' + (no ? 'on' : '') + '" type="button" data-palco="' + esc(uid) + '" title="' + (no ? 'Tirar do palco' : 'Pôr no palco') + '" aria-label="' + (no ? 'Tirar do palco' : 'Pôr no palco') + ' ' + esc(id.nome) + '">' + (no ? IC.olho : IC.olhoOff) + '</button>'
            + (no && nPalco > 1 ? '<button class="peq ' + (X.destaque === uid ? 'on' : '') + '" type="button" data-dest="' + esc(uid) + '" title="Destaque: a câmera principal das cenas" aria-label="Destaque para ' + esc(id.nome) + '">' + IC.coroa + '</button>' : '') : '')
          + '</div></div>';
        if(!eu && p && dirige() && uid !== X.dono) h += cargoLinha(uid);
        if(!eu && p) h += '<div class="vol-l"><span>Volume</span><input type="range" class="faixa" min="0" max="100" value="' + Math.round((X.vol[uid] == null ? 1 : X.vol[uid]) * 100) + '" data-vol="' + esc(uid) + '" aria-label="Volume de ' + esc(id.nome) + '">' + (dirige() && uid !== X.dono ? '<button class="mini-tog" type="button" data-tirar="' + esc(uid) + '">Tirar da sala</button>' : '') + '</div>';
      });
      const esperando = new Set(X.espera.map(function(p){ return p.uid; }));
      const fora = X.convites.filter(function(c){ return !X.pessoas.has(c.user_id) && c.user_id !== S.uid && !esperando.has(c.user_id); });
      if(fora.length) h += '<div class="blk-t" style="margin-top:1rem"><span class="lab">Convidados que não entraram</span><span class="sub">' + fora.length + '</span></div>' + fora.map(function(c){ return '<div class="pess fora">' + retrato(c.user_id) + '<div class="tx"><b>' + esc(c.nome || 'Sem nome') + '</b><span>' + (NOMES_CARGO[c.papel] || 'Convidado') + ' · ' + (c.situacao === 'aceito' ? 'já aceitou' : 'convite enviado') + '</span></div></div>'; }).join('');
      h += caixaPlateia();
      if(!dirige()) h += '<p class="dica" style="margin-top:1rem">' + (estouNoPalco() ? 'Você está no palco: aparece e é ouvido na gravação.' : 'Você está fora do palco: a sala vê e ouve você; a gravação, não.') + ' Quem dirige a gravação: ' + esc(identidade(X.dono).nome) + (X.convites.some(function(c){ return c.papel === 'gerente'; }) ? ' e quem gerencia' : '') + '.</p>';
      if(dirige()) h += '<button class="btn btn-sm" type="button" data-acao="convidar" style="width:100%;margin-top:.8rem">' + IC.convidar + 'Convidar mais gente</button>';
      if(dirige() && !transmissao() && S.ev.publica && S.ev.encerrada_em) h += '<div class="caixa" style="margin-top:.8rem"><h4>A aula foi encerrada</h4><p>Ninguém mais entra pela página do evento.</p><button class="btn btn-sm" type="button" data-acao="reabrir">Reabrir a entrada</button></div>';
      else if(souPrincipal() && !transmissao()){ const p = publicoAgora(); if(p.sala || p.cel) h += '<button class="btn btn-sm" type="button" data-acao="fimPergunta" style="width:100%;margin-top:.5rem">Encerrar para todos</button>'; }
      return h;
    }
    function renderSala(){
      if(!S.sala) return;
      const ab = $('#abas [data-aba="sala"]');
      if(ab){ const n = cuida() ? S.sala.espera.length + Array.from(S.sala.pessoas.values()).filter(function(p){ return (p.pediu && S.sala.palco.indexOf(p.uid) < 0) || (p.pediuTela && S.sala.telaOk.indexOf(p.uid) < 0); }).length : 0; ab.innerHTML = 'Sala' + (n ? ' <b class="badge">' + n + '</b>' : ''); }
      if(S.aba === 'sala' && !(document.activeElement && document.activeElement.closest && document.activeElement.closest('#painel input[type="range"], #painel select'))) renderPainel();
      else if(S.aba === 'antes') renderPainel();
      renderBast(); pintarAr();
      ligarMinis();
      Colunas.rotular();
    }
    function render(){ renderSala(); }

    // de 2 em 2 segundos: a batida de quem grava venceu? (a pessoa saiu sem avisar)
    let _gravaVisto = '';
    function vigiar(){
      if(!S.sala) return;
      const g = gravandoOutro(), k = g ? g.por + g.st : '';
      if(k !== _gravaVisto){ _gravaVisto = k; renderTopo(); renderBarra(); renderSala(); }
      if(S.sala.estado === 'esperando') verEspera();
      cuidarQuadro();
    }

    // ── cliques e campos ──
    function acao(ac, a){
      if(ac === 'convidar'){ abrirConvidar(); return true; }
      if(ac === 'convEnviar'){ convidar(); return true; }
      if(ac === 'linkGerar' || ac === 'linkTrocar'){ linkVisitaAcao('gerar', a); return true; }
      if(ac === 'linkDesligar'){ linkVisitaAcao('desligar', a); return true; }
      if(ac === 'linkCopiar'){ const i = $('#convLinkVisita'); if(navigator.clipboard) navigator.clipboard.writeText(i.value).then(function(){ toast('Link copiado.'); }, function(){ i.select(); toast('Selecionei o link: copie com Cmd+C (ou Ctrl+C).'); }); else { i.select(); toast('Selecionei o link: copie com Cmd+C (ou Ctrl+C).'); } return true; }
      if(!S.sala) return false;
      if(ac === 'salaPedir'){ pedir(); return true; }
      if(ac === 'salaPedirTela'){ pedirTela(); return true; }
      if(ac === 'salaApresentar'){ apresentar(); return true; }
      if(ac === 'salaTelaParar'){ pararMinhaTela(false); return true; }
      if(ac === 'telaTrocar'){ modoTelas('trocar'); return true; }
      if(ac === 'salaEntrar'){ entrar(); return true; }
      if(ac === 'salaOuvir'){ liberarSom(); return true; }
      if(ac === 'mostrarQuadro'){ mostrarQuadro(); return true; }
      if(ac === 'arPor'){ porNoAr(); return true; }
      if(ac === 'arTirar'){ tirarDoAr(); return true; }
      if(ac === 'arPausa'){ fechar(); pararQuadro(); toast('Fora do ar. Para voltar, clique em "Pôr no ar".'); return true; }
      if(ac === 'arFim'){ fimDaTransmissao(); return true; }
      if(ac === 'fimPergunta'){ if(gravando()) toast('Pare a gravação antes de encerrar.'); else if(!perguntarFim(false)) toast('Não há mais ninguém assistindo.'); return true; }
      if(ac === 'fimTodos' || ac === 'fimSair'){ encerrarParaTodos(ac === 'fimSair'); return true; }
      if(ac === 'reabrir'){ encerrar(false).then(function(){ renderSala(); }); toast('A entrada pela página do evento voltou a valer.'); return true; }
      if(ac === 'platAbrir'){ S.sala.platAberta = !S.sala.platAberta; renderSala(); return true; }
      if(ac === 'seguirFala'){ S.sala.seguirFala = !S.sala.seguirFala; S.sala.falaCena = ''; aplicar(true); renderCenas(); salvarEvento(); return true; }
      return false;
    }
    function clique(t){
      const pa = t.closest('[data-palco]'); if(pa){ palco(pa.dataset.palco); return true; }
      const de = t.closest('[data-dest]'); if(de){ destacar(de.dataset.dest); return true; }
      const ac = t.closest('[data-aceitar]');
      if(ac){
        const w = S.sala.espera.find(function(p){ return p.peer === ac.dataset.aceitar; });
        if(conn) conn.aceitar(ac.dataset.aceitar);
        S.sala.espera = S.sala.espera.filter(function(p){ return p.peer !== ac.dataset.aceitar; });
        // quem entra pelo link vê o quadro como vídeo: no mesmo clique, para o Chrome poder perguntar
        // (na transmissão, não: o quadro só vai ao ar no "Pôr no ar")
        if(w && ehVisitante(w.uid) && TX.estado === 'parado' && !transmissao()) mostrarQuadro();
        renderSala(); return true;
      }
      const re = t.closest('[data-recusar]'); if(re){ if(conn) conn.recusar(re.dataset.recusar); S.sala.espera = S.sala.espera.filter(function(p){ return p.peer !== re.dataset.recusar; }); renderSala(); return true; }
      const tok = t.closest('[data-tela-ok]'); if(tok){ deixarTela(tok.dataset.telaOk); return true; }
      const tna = t.closest('[data-tela-nao]'); if(tna){ negarTela(tna.dataset.telaNao); return true; }
      const tti = t.closest('[data-tela-tirar]'); if(tti){ tirarTela(tti.dataset.telaTirar); return true; }
      const ng = t.closest('[data-negar]'); if(ng){ const p = S.sala.pessoas.get(ng.dataset.negar); if(p) p.pediu = false; if(conn) conn.enviar('negar', { uid: ng.dataset.negar }, { para: [ng.dataset.negar] }); renderSala(); renderDispositivos(); return true; }
      const si = t.closest('[data-silenciar]'); if(si){ const peer = pessoaPeer(si.dataset.silenciar); if(peer && conn){ conn.silenciar(peer); toast('Microfone de ' + identidade(si.dataset.silenciar).nome + ' desligado. Só a pessoa liga de novo.'); } return true; }
      const ti = t.closest('[data-tirar]');
      if(ti){
        if(!ti.dataset.conf){ ti.dataset.conf = '1'; ti.textContent = 'Clique de novo para tirar'; setTimeout(function(){ if(ti.isConnected){ delete ti.dataset.conf; ti.textContent = 'Tirar da sala'; } }, 4000); return true; }
        const peer = pessoaPeer(ti.dataset.tirar); if(peer && conn) conn.expulsar(peer);
        return true;
      }
      const tp = t.closest('[data-tirar-plat]');
      if(tp){
        if(!tp.dataset.conf){ tp.dataset.conf = '1'; tp.classList.add('conf'); tp.textContent = 'Clique de novo'; setTimeout(function(){ if(tp.isConnected){ delete tp.dataset.conf; tp.classList.remove('conf'); tp.textContent = 'Tirar'; } }, 4000); return true; }
        if(conn) conn.expulsar(tp.dataset.tirarPlat);
        return true;
      }
      const av = t.closest('[data-conv-avisar]');
      if(av){ av.disabled = true; avisar(av.dataset.convAvisar).then(function(d){ av.disabled = false; toast(d.ok && d.enviados ? 'E-mail enviado.' : 'O e-mail não saiu agora. Tente de novo em instantes.', !(d.ok && d.enviados)); carregarConvites(); }); return true; }
      const tc = t.closest('[data-conv-tirar]');
      if(tc){
        const uid = tc.dataset.convTirar;
        if(!tc.dataset.conf){ tc.dataset.conf = '1'; tc.title = 'Clique de novo para tirar o convite'; tc.classList.add('conf'); setTimeout(function(){ if(tc.isConnected){ delete tc.dataset.conf; tc.classList.remove('conf'); } }, 4000); toast('Clique de novo no X para tirar o convite' + (S.sala.pessoas.has(uid) ? ' (a pessoa sai da sala).' : '.')); return true; }
        conteudo().rpc('estudio_tirar_convite', { p_evento: S.ev.id, p_user: uid }).then(function(r){
          if(r.error){ toast('Não tirou: ' + r.error.message, true); return; }
          const peer = pessoaPeer(uid); if(peer && conn) conn.expulsar(peer);
          S.sala.palco = S.sala.palco.filter(function(u){ return u !== uid; });
          toast('Convite tirado.'); carregarConvites(); buscarPessoas($('#convBusca') ? $('#convBusca').value : ''); salvarEvento();
        });
        return true;
      }
      return false;
    }
    function mudou(el){
      if(el.dataset.convPapel && S.sala){ mudarCargo(el.dataset.convPapel, el.value, el); return; }
      if(el.dataset.cargo && S.sala){ mudarCargo(el.dataset.cargo, el.value, el); return; }
      if(el.dataset.conv != null) contarMarcados();
    }
    function digitou(el){
      if(el.id === 'convBusca'){ clearTimeout(_buscaT); _buscaT = setTimeout(function(){ buscarPessoas(el.value.trim()); }, 250); return; }
      if(el.dataset.vol != null && S.sala){ S.sala.vol[el.dataset.vol] = Number(el.value) / 100; somDaSala(); }
    }
    function diagnostico(){ return { pessoas: S.sala.pessoas.size + 1, maxPessoas: diag.maxPessoas, palco: noPalco().length, somNaGravacao: Mixer.fontesSala(), mensagens: { enviadas: diag.enviadas, recebidas: diag.recebidas }, quedas: diag.quedas, entradas: diag.entradas }; }

    return {
      ligar: ligar, entrar: entrar, sair: sair, reentrar: reentrar,
      identidade: identidade, noPalco: function(){ return S.sala ? noPalco() : []; }, estouNoPalco: function(){ return !S.sala || estouNoPalco(); },
      camadas: camadas, pintarCamada: pintarCamada, fontesDeSom: fontesDeSom, midia: midia, mandarEu: mandarEu,
      mandarQuadro: function(){ mandarQuadro(); }, rolou: rolou, aplicarRolagem: aplicarRolagem, tracos: tracos, mira: mira,
      compartilhar: compartilhar, opcoesTelas: opcoesTelas, modoTelas: modoTelas, anunciarGravacao: anunciarGravacao, gravandoOutro: function(){ return S.sala ? gravandoOutro() : null; }, naoPodeGravar: naoPodeGravar,
      cartaoEu: cartaoEu, cartoesOutros: cartoesOutros, fontesConvidado: fontesConvidado, barraConvidado: barraConvidado,
      checagem: checagem, painel: painel, render: render, acao: acao, clique: clique, mudou: mudou, digitou: digitou, diagnostico: diagnostico,
      abrirConvidar: abrirConvidar, ligarMinis: ligarMinis, pintarAr: pintarAr, noAr: noAr, perguntarFim: perguntarFim,
      // para os módulos à parte (Extras): o quiz e as legendas
      extras: {
        // para: ['v-*'] = todos os que assistem, num recado só (boasVindas)
        enviar: function(tipo, o, op){ if(conn && S.sala && S.sala.estado === 'dentro') conn.enviar(tipo, o, op && op.para && op.para[0] === 'v-*' ? { assunto: tipo + '*', so: 'visitas' } : op); },
        souPrincipal: souPrincipal, noPalco: noPalco, identidade: identidade, dirigeUid: dirigeUid,
        reentrar: function(){ if(conn) reentrar(); },
        voltaLogo: voltaLogo,
      },
    };
  })();

  // ═══════════════════════════ EXTRAS (08/12): o quiz e as legendas, em arquivos à parte ═══════════════════════════
  // estudio-quiz.js, estudio-legendas.js, estudio-enquete.js, estudio-chat.js e estudio-recursos.js (carregados ANTES deste arquivo) se registram em window.__estudioExtras com
  // { nome, iniciar(api) }. iniciar roda quando o evento já abriu: recebe o que o módulo pode usar do estúdio (a api,
  // abaixo) e devolve os ganchos que quer (todos opcionais):
  //   aba: { id, rotulo, visivel(), render(el) }   uma aba na coluna da direita (depois de Sala); render pinta #painel
  //   receber(tipo, o, de) → true                  as mensagens da sala do módulo (o tipo começa com o prefixo dele)
  //   aoChegar(uid)                                alguém entrou na sala e pediu tudo ('oi'); só o principal responde
  //                                                ('v-*': todos os que assistem à transmissão, de uma vez)
  //   aoPlateia()                                  há gente assistindo à transmissão (de vez em quando, só no principal)
  //   plateia() → número                           quantos estão pelo celular (0 com a plateia fechada)
  //   aoEncerrar() → promessa                      quem dirige encerrou a aula para todos: fechar o que ficou aberto
  //   fala(f)                                      a transcrição da sala (estudio-rede.js): { uid, nome, texto, parcial, inicio, id }
  //   aoSala(estado)                               a minha entrada na sala mudou ('dentro', 'esperando', 'fora'...)
  //   aoPessoas()                                  alguém entrou ou saiu da sala
  //   aoGravar(ev, info)                           'comecou' | 'pausou' | 'retomou' | 'parou', com { gravId }
  //   aoRender()                                   o estúdio redesenhou (render)
  //   aoCena(cams)                                 as câmeras do quadro mudaram de lugar (cena, arrasto, palco): [{ x, y, w, h }]
  //                                                em frações do quadro (0 a 1), já no lugar final (antes da animação)
  // Um erro num módulo fica no console e não derruba o estúdio.
  const Extras = (function(){
    const mods = [];
    function cada(nome, fn){ mods.forEach(function(h){ if(typeof h[nome] === 'function'){ try{ fn(h); }catch(e){ console.error('[estúdio] ' + h.nome + '.' + nome, e); } } }); }
    function api(){
      const x = function(){ return S.sala ? Sala.extras : null; };
      return {
        S: S, sb: sb, conteudo: conteudo, $: $, $$: $$, esc: esc, toast: toast, janela: janela, fechar: fechar,
        dirige: dirige, cuida: cuida, gravando: gravando, tempo: tempo, gravId: function(){ return gravando() ? Grav.gravId : null; },
        // onde fica o recorte da gravação: 'elemento' (só o quadro entra) ou 'recorte' (o que ficar por cima do quadro também entra)
        capturaModo: function(){ return Grav.modo || (window.RestrictionTarget ? 'elemento' : 'recorte'); },
        prog: function(){ return $('#prog'); }, moldura: function(){ return $('#progMoldura'); },
        // a visibilidade das abas dos módulos pode ter mudado (ex.: as legendas desligaram): reavalia antes de pintar
        renderPainel: function(){ abas(); renderPainel(); },
        irAba: function(id){ S.aba = id; renderPainel(); },
        // abre a coluna 'esq' ou 'dir' se estiver recolhida (o botão Recursos leva a pessoa até o lugar)
        abrirColuna: function(l){ Colunas.abrir(l); },
        secaoAtual: function(){ const s = (S.secoes || []).find(function(z){ return z.id === S.secAtual; }); return s ? s.titulo || '' : ''; },
        sala: {
          ligada: function(){ return !!S.sala; },
          dentro: function(){ return !!(S.sala && S.sala.estado === 'dentro'); },
          enviar: function(tipo, o, op){ const e = x(); if(e) e.enviar(tipo, o, op); },
          souPrincipal: function(){ const e = x(); return e ? e.souPrincipal() : true; },
          noPalco: function(){ const e = x(); return e ? e.noPalco() : [S.uid]; },
          identidade: function(uid){ const e = x(); return e ? e.identidade(uid) : { nome: S.nomeTxt || S.profNome, cargo: S.cargoTxt, foto: S.profFoto }; },
          ehVisitante: function(uid){ return /^v-/.test(String(uid || '')); },
          dirigeUid: function(uid){ const e = x(); return e ? e.dirigeUid(uid) : uid === S.uid; },
          reentrar: function(){ const e = x(); if(e) e.reentrar(); },
          // todos os que estão na sala vão sair e voltar (a troca das legendas): sem os avisos de saiu/entrou por uns segundos
          voltaLogo: function(ms){ const e = x(); if(e) e.voltaLogo(ms); },
        },
      };
    }
    function iniciar(){
      (window.__estudioExtras || []).forEach(function(m){
        if(!m || typeof m.iniciar !== 'function') return;
        try{ const h = m.iniciar(api()) || {}; h.nome = m.nome || 'extra'; mods.push(h); }catch(e){ console.error('[estúdio] extra ' + (m.nome || ''), e); }
      });
      // as abas dos módulos entram depois de Sala, na ordem em que se registraram
      const ref = $('#abas [data-aba="antes"]');
      mods.forEach(function(h){
        if(!h.aba || !h.aba.id || $('#abas [data-aba="' + h.aba.id + '"]')) return;
        const b = document.createElement('button'); b.type = 'button'; b.dataset.aba = h.aba.id; b.textContent = h.aba.rotulo || h.aba.id;
        if(ref) ref.parentNode.insertBefore(b, ref); else $('#abas').appendChild(b);
      });
      abas();
    }
    // quem vê cada aba muda com a sala (cargo, entrou, saiu): reavaliado a cada render
    function abas(){
      mods.forEach(function(h){
        if(!h.aba) return;
        const b = $('#abas [data-aba="' + h.aba.id + '"]'); if(!b) return;
        let v = true; try{ v = typeof h.aba.visivel === 'function' ? !!h.aba.visivel() : true; }catch(_){ v = false; }
        b.hidden = !v;
        if(!v && S.aba === h.aba.id) S.aba = S.sala ? 'sala' : 'antes';
      });
    }
    function renderAba(el){
      const h = mods.find(function(z){ return z.aba && z.aba.id === S.aba; });
      if(!h) return false;
      try{ h.aba.render(el); }catch(e){ console.error('[estúdio] ' + h.nome + '.aba', e); el.innerHTML = '<p class="dica">Esta aba não abriu. Recarregue a página.</p>'; }
      return true;
    }
    function receber(tipo, o, de){
      let ok = false;
      mods.forEach(function(h){ if(ok || typeof h.receber !== 'function') return; try{ ok = h.receber(tipo, o, de) === true; }catch(e){ console.error('[estúdio] ' + h.nome + '.receber', e); } });
      return ok;
    }
    return {
      iniciar: iniciar, abas: abas, renderAba: renderAba, receber: receber,
      aoChegar: function(uid){ cada('aoChegar', function(h){ h.aoChegar(uid); }); },
      aoPlateia: function(){ cada('aoPlateia', function(h){ h.aoPlateia(); }); },
      plateiaAberta: function(){ let v = false; cada('plateiaAberta', function(h){ v = v || !!h.plateiaAberta(); }); return v; },
      aoEncerrar: function(){ const L = []; cada('aoEncerrar', function(h){ L.push(Promise.resolve(h.aoEncerrar()).catch(function(e){ console.warn('[estúdio] encerrar', e && e.message); })); }); return Promise.all(L); },
      fala: function(f){ cada('fala', function(h){ h.fala(f); }); },
      aoSala: function(st){ cada('aoSala', function(h){ h.aoSala(st); }); },
      aoPessoas: function(){ cada('aoPessoas', function(h){ h.aoPessoas(); }); },
      aoGravar: function(ev){ const info = { gravId: Grav.gravId }; cada('aoGravar', function(h){ h.aoGravar(ev, info); }); },
      aoRender: function(){ abas(); cada('aoRender', function(h){ h.aoRender(); }); },
      aoCena: function(cams){ cada('aoCena', function(h){ h.aoCena(cams); }); },
    };
  })();

  // ═══════════════════════════ ABERTURA ═══════════════════════════
  async function iniciar(){
    const sessao = await sb.auth.getSession();
    const sess = sessao.data && sessao.data.session;
    const qs = new URLSearchParams(location.search), id = Number(qs.get('e'));
    // o link para quem não tem conta (SQL 214): o código vai junto, e quem decide se vale é a função estudio-ingresso
    const codigoVisita = /^[0-9a-f]{32}$/.test(qs.get('v') || '') ? qs.get('v') : '';
    // p=1: veio pela página do evento (numa transmissão, entra na plateia); m=conta: escolheu entrar com a conta
    const publico = qs.get('p') === '1', modo = qs.get('m') === 'conta' ? 'conta' : '';
    if(!sess){
      if(id && codigoVisita){ window.EstudioVisita.abrir({ sb: sb, evento: id, codigo: codigoVisita, sessao: null, publico: publico, modo: modo }); return; }
      telaCheia('Entre na Falcon primeiro', '<p>O estúdio usa a sua conta da Falcon. Entre no painel e abra o estúdio por lá.</p>'); return;
    }
    S.uid = sess.user.id;
    if(!id){ telaCheia('Escolha um evento', '<p>O estúdio abre a partir de um evento: na Sala dos professores, aba Estúdio, ou na aba Estúdio do painel, clique em "Entrar no estúdio".</p>'); return; }
    const [er, eu] = await Promise.all([
      conteudo().from('estudio_eventos').select('*').eq('id', id).maybeSingle(),
      conteudo().rpc('estudio_eu', { p_evento: id }),
    ]);
    const info = (eu && !eu.error && eu.data) || {};
    // logado, mas sem papel neste evento (um aluno, ou alguém de fora da equipe) e com o link: entra como quem não tem
    // conta, com o nome e a foto da conta
    if(!info.papel && codigoVisita && !eu.error){ window.EstudioVisita.abrir({ sb: sb, evento: id, codigo: codigoVisita, sessao: sess, publico: publico }); return; }
    // alguém da equipe sem convite que veio pela página de uma transmissão veio assistir
    if(publico && codigoVisita && info.papel === 'convidado' && info.sem_convite && er.data && er.data.forma === 'transmissao'){ window.EstudioVisita.abrir({ sb: sb, evento: id, codigo: codigoVisita, sessao: sess, publico: true }); return; }
    if(!info.papel){
      telaCheia(er.data ? 'Sem acesso a este estúdio' : 'Não achei este evento', er.data ? '<p>Este estúdio é de outro professor. Para entrar, peça a ele um convite (no estúdio, botão Convidar).</p>' : '<p>Ele pode ter sido apagado, ou o convite para ele pode ter sido tirado.</p>');
      return;
    }
    if(er.error || !er.data){ telaCheia('Não achei este evento', '<p>Ele pode ter sido apagado, ou o convite para ele pode ter sido tirado.</p>'); return; }
    S.ev = er.data;
    // quem é da equipe e não foi convidado (SQL 212) passa pela sala de espera; num evento sem convidados (e sem o link
    // para quem não tem conta) não há sala, então não há quem deixe entrar
    if(info.papel === 'convidado' && info.sem_convite && !(Number(info.convites) > 0) && !info.link_visita){
      telaCheia('Esta gravação é de ' + (info.dono_nome || 'outro professor'), '<p>' + esc(info.dono_nome || 'Quem criou o evento') + ' grava este evento sem sala de convidados. Para entrar, peça um convite (no estúdio, botão Convidar).</p><p class="dica">As gravações deste evento ficam no painel, na aba Estúdio, em Gravações.</p>', '<a class="btn" href="admin.html">Ir para o painel</a>');
      return;
    }
    // sala: o evento tem convidados (ou o link para quem não tem conta), ou quem abre não é o dono
    // com as legendas ligadas (SQL 219) também: a transcrição é feita pela sala de vídeo
    const modoSala = info.papel !== 'dono' || Number(info.convites) > 0 || !!info.link_visita || !!S.ev.legendas || transmissao();
    const soAssiste = modoSala && info.papel === 'convidado';
    if(soAssiste && !(navigator.mediaDevices && window.RTCPeerConnection)){
      telaCheia('Use o Google Chrome ou o Microsoft Edge no computador', '<p>A sala de gravação funciona no Chrome e no Edge, no computador.</p>');
      return;
    }
    if(!soAssiste && !(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia && window.MediaRecorder && (window.RestrictionTarget || window.CropTarget))){
      telaCheia('Use o Google Chrome ou o Microsoft Edge no computador', '<p>O estúdio grava o quadro da própria página, e só o Chrome e o Edge, no computador, fazem isso por enquanto.</p>');
      return;
    }
    lerAparelho();
    const est = S.ev.estado || {};
    PREF_EVENTO.forEach(function(k){ if(est[k] !== undefined) S[k] = est[k]; });
    if(est.conteudo === undefined) S.conteudo = S.ev.abre_com === 'tela' ? 'tela' : S.ev.abre_com === 'camera' ? null : 'unidade';
    if(S.conteudo === 'tela') S.conteudo = 'tela';
    S.tp.texto = est.tpTexto || '';
    S.tp.porSlide = !!est.tpPorSlide;
    if(!S.slides || typeof S.slides !== 'object') S.slides = { usar: '', pdf: null, lista: [] };
    if(!Array.isArray(S.slides.lista)) S.slides.lista = [];
    if(!S.notas || typeof S.notas !== 'object' || Array.isArray(S.notas)) S.notas = {};
    S.slide = Math.max(0, Number(S.slide) || 0);
    if(!modoSala && !CENAS.some(function(c){ return c.id === S.cena; })) S.cena = 'lado';
    if(modoSala && ['dono', 'gerente', 'equipe'].indexOf(info.papel) < 0) S.rel = null;
    Relogio.carregar();
    // nome, cargo, matéria e unidade
    const tarefas = [];
    if(S.ev.professor_id != null) tarefas.push(conteudo().from('professors').select('name, role, photo_url').eq('id', S.ev.professor_id).maybeSingle().then(function(r){ if(r.data){ S.profNome = r.data.name || ''; S.profCargo = r.data.role || ''; S.profFoto = r.data.photo_url || ''; } }));
    if(S.ev.subject_id != null) tarefas.push(conteudo().from('subjects').select('subject').eq('id', S.ev.subject_id).maybeSingle().then(function(r){ if(r.data) S.materia = r.data.subject || ''; }));
    tarefas.push(unidadesDaMateria());
    await Promise.all(tarefas);
    if(!S.profNome){ const md = sess.user.user_metadata || {}; S.profNome = (info.dono && info.dono !== S.uid ? info.dono_nome : '') || md.full_name || md.name || ''; }
    if(!est.nomeTxt) S.nomeTxt = S.profNome;
    if(!est.cargoTxt) S.cargoTxt = S.profCargo || (S.materia ? 'Professor de ' + S.materia : '');
    if(S.ev.unit_id != null) S.unidade = (S.unidades || []).find(function(u){ return String(u.id) === String(S.ev.unit_id); }) || null;
    if(S.ev.unit_id != null && !S.unidade){
      // unidade fora da lista da matéria (ou sem matéria no evento): busca direto
      const ur = await conteudo().from('units').select('id, title, number, course_chapter_id').eq('id', S.ev.unit_id).maybeSingle();
      if(ur.data){ const cr = await conteudo().from('course_chapters').select('module_id').eq('id', ur.data.course_chapter_id).maybeSingle(); S.unidade = { id: ur.data.id, titulo: ur.data.title || '', numero: ur.data.number || '', modulo: cr.data ? cr.data.module_id : null }; }
    }
    document.title = (S.ev.titulo || 'Estúdio') + ' · Estúdio · Falcon';
    $('#evTitulo').textContent = S.ev.titulo || 'Estúdio';
    $('#evSub').textContent = subtitulo();
    // o quadro, as colunas e as escutas
    montarQuadro();
    if(info.papel === 'dono' || info.papel === 'gerente') $('#btConvidar').hidden = false;
    if(modoSala) Sala.ligar(info);
    Extras.iniciar();
    ligarArrastar(); ligarLousa(); ligarTP(); ligarCliques(); ligarMedidores(); Colunas.ligar();
    Envio.ouvir(renderEnvio, function(m){ toast('Gravação enviada: "' + (m.titulo || 'Gravação') + '" já está na lista do painel.'); renderEnvio(); }, function(){ if(S.rec === 'gravando' || S.rec === 'pausado') parar('A gravação chegou perto de 5 GB, o limite de um arquivo, e parou sozinha. Ela está salva; para continuar, grave de novo.'); },
      function(m){
        if(gravando() && Grav.chave === m.chave){ parar(); return; }   // o aviso sai quando ela fecha (finalizar)
        toast('A gravação "' + (m.titulo || 'Gravação') + '" foi apagada no painel: o envio parou e o que já tinha subido saiu do servidor.'); renderEnvio();
      });
    carregarUnidade();
    render();
    $('#carregando').hidden = true;
    setInterval(vigiarUnidade, 500);
    try{ if(navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function(){}); }catch(_){}
    try{ if(navigator.storage && navigator.storage.estimate){ const e = await navigator.storage.estimate(); S.espacoLivre = Math.max(0, (e.quota || 0) - (e.usage || 0)); } }catch(_){}
    if(!soAssiste){
      Envio.retomar(S.uid).then(renderEnvio);
      setTimeout(function(){ Envio.retomar(S.uid).then(renderEnvio); }, 70000);   // a aba anterior acabou de fechar: o sinal de vida dela vence em 1 minuto
      aquecerCompressor();
    }
    ligarCamera();
    if(modoSala) Sala.entrar();   // a sala não espera a câmera: quem não responde ao Chrome entra sem ela
    if(S.conteudo === 'slides') carregarPdfSalvo();
    setTimeout(testarInternet, 2500);
    if(navigator.mediaDevices && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange', listarDispositivos);
  }
  iniciar().catch(function(e){ console.error('[estúdio]', e); telaCheia('O estúdio não abriu', '<p>' + esc((e && e.message) || e) + '</p><p>Recarregue a página. Se continuar, fale com a equipe da Falcon.</p>'); });
})();
