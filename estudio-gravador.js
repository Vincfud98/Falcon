/* Estúdio · gravador numa faixa separada (Worker), 03/12/2026 (v2 às 16h).
   Por que existe: o gravador do Chrome (MediaRecorder) recebe cada imagem pelo fio principal da página, o mesmo que
   roda a unidade, os painéis e o teleprompter. Aqui a imagem sai da captura direto para esta faixa, que comprime o
   vídeo (H.264) e o som (AAC) e monta o MP4 fragmentado; a página não toca nas imagens.
   v2 (teste real do dono, 03/12): a v1 redesenhava cada imagem numa tela intermediária (OffscreenCanvas) antes de
   comprimir. No Chrome de verdade, com a página ocupada, esse redesenho travava esta faixa até 133 ms por imagem; no
   estúdio cheio (câmera, captura, unidade, caneta) virava buracos de segundos e o compressor ficava sem imagem. Agora a
   imagem da captura vai DIRETO ao compressor, que a entrega sempre no tamanho escolhido (ele mesmo ajusta; testado
   com 1700 a 3200 de largura). A tela intermediária só entra quando o quadro fica mais de 1 s noutra forma (faixa preta).
   E o compressor é aquecido ANTES de a gravação valer (durante a contagem): no teste, o do Mac levou 16 s para soltar a
   1ª imagem e o começo saiu congelado. Se o do Mac não responde em 3 s, entra o do processador.
   v3 (03/12, 2º teste do dono + medição com a câmera dele): o compressor do Mac "esfria" depois de um tempo parado, e a
   1ª partida fria é lenta (2 s com o computador parado; no estúdio, com câmera e captura, passou de 3 s e chegou a 16 s)
   e ENGASGA A CÂMERA enquanto pega (no vídeo, os primeiros 5 s saíram com a câmera parada). Quente, pega em 0,05 a
   0,25 s, mesmo com a tela pesada, e a câmera nem percebe. Por isso a página abre esta faixa JÁ AO ABRIR O ESTÚDIO
   ('aquecer'): o compressor pega com imagens de teste, sem pressa (até 20 s o do Mac), e fica ligado, recebendo uma
   imagem de teste a cada 5 s (o Chrome fecha compressor parado), até o professor clicar em Gravar. Aí 'preparar' usa
   esse mesmo compressor, que já está respondendo: a gravação começa na hora, com o do Mac, e a câmera não engasga.
   Sem o aquecimento (Gravar logo ao abrir, ou a página não aqueceu), vale o caminho da v2 (3 s + 3 s na contagem).
   Conversa com a página (estudio.js):
     página → aqui: { tipo: 'aquecer', W, H, fps, vbps, codec } (ao abrir o estúdio, sem captura nem som)
                    { tipo: 'preparar', video, somPorta, W, H, fps, vbps, codec, abps, sr, canais }
                    (video = ReadableStream da captura; somPorta = MessagePort ligada ao AudioWorklet da mistura do som,
                    que manda blocos { quadro, n, dados } direto do fio do áudio para cá, sem passar pela página)
                    { tipo: 'comecar' } · { tipo: 'pausar' } · { tipo: 'retomar' } · { tipo: 'parar' }
     aqui → página: { tipo: 'quente', compressor, ms } (o compressor aquecido já responde) · { tipo: 'frio', msg }
                    (nenhum compressor respondeu ao aquecer: a página descarta esta faixa e, ao gravar, abre outra)
                    { tipo: 'pronto', compressor } (o compressor já devolveu imagem) · { tipo: 'falhou', msg } (antes de
                    começar: a página grava do jeito antigo)
                    { tipo: 'dados', buf } (pedaços do MP4, sempre em ordem, um atrás do outro)
                    { tipo: 'erro', msg } (durante: a página para e guarda o que já foi gravado)
                    { tipo: 'fim', estat } (depois do último pedaço; estat = a caixa-preta da gravação, SQL 209)
   O som não vem pelo MediaStreamTrackProcessor: medido em 03/12, o do som entrega pelo fio da página, e com ela
   ocupada os pedaços chegavam amontoados e com horas erradas (o som da gravação sumia).
   Relógio: tudo vira o relógio desta faixa (performance.now, em microssegundos). Cada fonte traz o próprio relógio
   (a imagem, o do sistema; o som, o da placa de som); a diferença de cada uma para este é medida pela chegada mais
   rápida (no som, numa janela que anda, para acompanhar a placa se ela adianta ou atrasa um tiquinho). A linha
   do tempo do arquivo = esse relógio − o começo − o tempo em pausa. O som é contínuo: se faltar um pedaço, entra
   silêncio; se sobrar, o excesso sai (só quando passa de 30 ms; o normal é encaixar direto). */
'use strict';
/* eslint-env worker */
/* global Mp4Muxer, VideoEncoder, AudioEncoder, VideoFrame, AudioData */
importScripts('vendor/mp4-muxer-5.2.2.js');

const TOL_SOM = 30000;          // µs: até aqui, o som encaixa direto (tremidinha normal do relógio)
const CHAVE_A_CADA = 2000000;   // µs: uma imagem-chave a cada 2 s (dá para pular no vídeo; pedaços de ~2 s)
const PARADO_MS = 500;          // sem imagem nova há mais que isso (quadro parado): repete a última
const FILA_MAX = 6;             // imagens esperando o compressor: passou disso, a imagem sai (e conta na caixa-preta)
const AQUECER_MS = 3000;        // na hora de gravar: o compressor tem isso para devolver a 1ª imagem; senão, troca (Mac → processador → desiste)
const AQUECER_ABRIR_MS = 20000; // ao abrir o estúdio (ninguém gravando, sem pressa): o mesmo prazo, bem mais folgado
const MANTER_MS = 5000;         // compressor quente e parado: uma imagem de teste a cada 5 s (o Chrome fecha compressor parado)
const HORA_TESTE = -600e6;      // µs: as imagens de teste têm horas negativas (nunca entram no arquivo); cada uma anda 1 quadro
const FORA_MS = 1000;           // quadro noutra forma: até aqui repete a última imagem boa; depois, faixa preta

let cfg = null, rdV = null, porta = null, cv = null, g = null, mux = null, encV = null, encA = null;
let estado = 'novo';            // novo → aquecendo (esperando o compressor) → pronto → gravando ⇄ pausado → parando → fim
let comp = '';                  // o compressor de vídeo: '' → aquecendo → quente (ou falhou); vive desde o 'aquecer'
let T0 = 0, pausaAcum = 0, pausaDesde = 0;
let offV = -Infinity, offA = -Infinity, offAJan = -Infinity, offAAnt = -Infinity, offAIni = 0;
let ultVOut = -1, ultChave = -Infinity, ultQuadroMs = 0, forcarChave = true, ultimoBom = null, ultReal = -1;
let aProx = null, somRealinhar = false, foraDesde = 0, emitidos = 0, relogio = 0, terminando = null;
let compressor = '', confV = null, aqIni = 0, aqIni0 = 0, prazoAq = 0, cfgDec = null, muxComDec = false;
let iniciando = null, esperando = [], motivoFrio = '', nTeste = 0, ultTeste = 0, ultChegada = 0;
// a caixa-preta (vai para conteudo.estudio_gravacoes.diagnostico, SQL 209)
const E = { compressor: '', aquecimentoMs: 0, aquecidoAoAbrir: false, esperaNaHoraMs: 0, trocouParaProcessador: false, reaberturas: 0,
  quadros: 0, repetidos: 0, descartados: 0, foraDeForma: 0, faixaPreta: 0, maiorEsperaMs: 0, maiorBuracoMs: 0, qps: [],
  descartadosPorSeg: {}, tamanhos: {}, somMs: 0, silencioMs: 0, cortadoMs: 0, erro: '' };

const agoraUs = function(){ return performance.now() * 1000; };
function avisar(m, transf){ try{ postMessage(m, transf || []); }catch(_){} }
function falhaGrave(msg){
  if(!E.erro) E.erro = String(msg);
  avisar({ tipo: 'erro', msg: E.erro });
}

onmessage = function(ev){
  const m = ev.data || {};
  if(m.tipo === 'aquecer') aquecerAntes(m);
  else if(m.tipo === 'preparar') preparar(m).then(function(){ avisar({ tipo: 'pronto', compressor: compressor }); }, function(e){ largarTudo(); avisar({ tipo: 'falhou', msg: String((e && e.message) || e) }); });
  else if(m.tipo === 'comecar') comecar();
  else if(m.tipo === 'pausar'){ if(estado === 'gravando'){ estado = 'pausado'; pausaDesde = agoraUs(); } }
  else if(m.tipo === 'retomar'){ if(estado === 'pausado'){ pausaAcum += agoraUs() - pausaDesde; estado = 'gravando'; forcarChave = true; somRealinhar = true; ultChegada = 0; } }
  else if(m.tipo === 'parar') terminar();
};

// AO ABRIR O ESTÚDIO: aquece o compressor com imagens de teste e o deixa ligado até a gravação (ver o cabeçalho, v3)
function aquecerAntes(m){
  if(cfg) return;
  cfg = m;
  iniciando = iniciarCompressor(m, AQUECER_ABRIR_MS).catch(function(e){ compFalhou(String((e && e.message) || e)); });
}
// qual compressor este Chrome tem (o do Mac, o do processador ou o que ele escolher) e abre o 1º da fila
async function iniciarCompressor(m, prazo){
  const base = { codec: m.codec, width: m.W, height: m.H, bitrate: m.vbps, framerate: m.fps, latencyMode: 'quality', bitrateMode: 'variable', avc: { format: 'avc' } };
  const tenta = async function(hw){ const c = Object.assign({ hardwareAcceleration: hw }, base); try{ return (await VideoEncoder.isConfigSupported(c)).supported ? c : null; }catch(_){ return null; } };
  const doMac = await tenta('prefer-hardware'), doProc = await tenta('prefer-software');
  let semPref = null;
  if(!doMac && !doProc){ try{ semPref = (await VideoEncoder.isConfigSupported(base)).supported ? base : null; }catch(_){} }
  if(!doMac && !doProc && !semPref) throw new Error('vídeo ' + m.codec + ' não suportado');
  cfg.confProc = doProc;
  cv = new OffscreenCanvas(m.W, m.H); g = cv.getContext('2d', { alpha: false });
  g.fillStyle = '#000'; g.fillRect(0, 0, m.W, m.H);
  aqIni0 = performance.now(); nTeste = 0;
  abrirCompressor(doMac || doProc || semPref, doMac ? 'mac' : doProc ? 'processador' : 'padrão', prazo);
  if(!relogio) relogio = setInterval(vigiar, 100);
}
// quem espera o compressor responder (a gravação, no 'preparar')
function esperarCompressor(){
  if(comp === 'quente') return Promise.resolve();
  if(comp === 'falhou') return Promise.reject(new Error(motivoFrio));
  return new Promise(function(ok, falha){ esperando.push([ok, falha]); });
}
function compQuente(){
  comp = 'quente'; ultTeste = performance.now();
  if(!E.aquecimentoMs) E.aquecimentoMs = Math.round(performance.now() - aqIni0);
  esperando.splice(0).forEach(function(x){ x[0](); });
  avisar({ tipo: 'quente', compressor: compressor, ms: E.aquecimentoMs });
}
function compFalhou(msg){
  comp = 'falhou'; motivoFrio = msg;
  esperando.splice(0).forEach(function(x){ x[1](new Error(msg)); });
  if(estado === 'pronto' || estado === 'gravando' || estado === 'pausado') falhaGrave('compressor de vídeo: ' + msg);
  else avisar({ tipo: 'frio', msg: msg });
}

async function preparar(m){
  const t0 = performance.now();
  if(iniciando){ await iniciando; iniciando = null; }
  // o compressor aquecido ao abrir serve se for do mesmo tamanho e velocidade (a página reaquece quando a qualidade muda)
  const mesmo = !!(cfg && encV && comp !== 'falhou' && cfg.codec === m.codec && cfg.W === m.W && cfg.H === m.H && cfg.fps === m.fps && cfg.vbps === m.vbps);
  E.aquecidoAoAbrir = mesmo && comp === 'quente';
  if(mesmo){ const cp = cfg.confProc; cfg = m; cfg.confProc = cp; }
  else {
    if(encV){ const velho = encV; encV = null; try{ if(velho.state !== 'closed') velho.close(); }catch(_){} }
    comp = ''; cfg = m;
    await iniciarCompressor(m, AQUECER_MS);
  }
  const temSom = !!m.somPorta;
  const confA = temSom ? { codec: 'mp4a.40.2', sampleRate: m.sr, numberOfChannels: m.canais, bitrate: m.abps } : null;
  if(temSom && !(await AudioEncoder.isConfigSupported(confA)).supported) throw new Error('som AAC não suportado');
  mux = new Mp4Muxer.Muxer({
    target: new Mp4Muxer.StreamTarget({ onData: aoDados }),
    video: { codec: 'avc', width: m.W, height: m.H },
    audio: temSom ? { codec: 'aac', numberOfChannels: m.canais, sampleRate: m.sr } : undefined,
    // as duas faixas já começam no 0 (a 1ª imagem e o 1º som são postos no 0; ver codificar e receberSom): 'offset' só
    // acerta o atraso de partida do codificador de som. ('cross-track-offset' falha quando a 1ª imagem chega antes do 1º som.)
    fastStart: 'fragmented', minFragmentDuration: 1, firstTimestampBehavior: 'offset',
  });
  if(temSom){
    encA = new AudioEncoder({
      output: function(ch, meta){ try{ mux.addAudioChunk(ch, meta); }catch(e){ falhaGrave('montagem do som: ' + e.message); } },
      error: function(e){ falhaGrave('codificador de som: ' + ((e && e.message) || e)); },
    });
    encA.configure(confA);
    porta = m.somPorta;
    porta.onmessage = function(ev){ receberSom(ev.data); };
  }
  rdV = m.video.getReader();
  // ainda pegando (Gravar logo ao abrir): na hora de gravar, o prazo encurta para 3 s (a contagem está correndo)
  estado = 'aquecendo';
  if(comp === 'aquecendo') prazoAq = Math.min(prazoAq, performance.now() + AQUECER_MS);
  lerVideo();
  await esperarCompressor();
  E.esperaNaHoraMs = Math.round(performance.now() - t0);
  if(estado === 'aquecendo') estado = 'pronto';
}
function abrirCompressor(conf, nome, prazo){
  confV = conf; compressor = nome; E.compressor = nome; aqIni = performance.now(); prazoAq = aqIni + prazo; comp = 'aquecendo';
  const enc = new VideoEncoder({
    output: function(ch, meta){ if(enc === encV) saidaVideo(ch, meta); },
    error: function(e){
      if(enc !== encV) return;
      const msg = (e && e.message) || String(e);
      if(comp === 'aquecendo') trocarOuDesistir('o compressor (' + nome + ') falhou: ' + msg);
      else if(estado === 'gravando' || estado === 'pausado' || estado === 'parando') falhaGrave('compressor de vídeo: ' + msg);
      else reabrir(msg);
    },
  });
  encV = enc;
  try{ enc.configure(conf); }catch(e){ trocarOuDesistir('o compressor (' + nome + ') não abriu: ' + e.message); }
}
// o do Mac não respondeu: tenta o do processador; se esse também não, a página grava do jeito antigo
function trocarOuDesistir(motivo){
  if(comp !== 'aquecendo') return;
  const velho = encV; encV = null;
  try{ if(velho && velho.state !== 'closed') velho.close(); }catch(_){}
  if(compressor === 'mac' && cfg.confProc){ E.trocouParaProcessador = true; E.motivoTroca = motivo; abrirCompressor(cfg.confProc, 'processador', estado === 'novo' ? AQUECER_ABRIR_MS : AQUECER_MS); return; }
  compFalhou(motivo);
}
// quente e parado, o compressor caiu (o Chrome fecha compressor parado, ou ele falhou): abre o mesmo de novo
function reabrir(msg){
  E.reaberturas++;
  const velho = encV; encV = null;
  try{ if(velho && velho.state !== 'closed') velho.close(); }catch(_){}
  if(E.reaberturas > 3){ compFalhou('o compressor parado caiu ' + E.reaberturas + ' vezes: ' + msg); return; }
  abrirCompressor(confV, compressor, estado === 'novo' ? AQUECER_ABRIR_MS : AQUECER_MS);
}
function saidaVideo(ch, meta){
  if(meta && meta.decoderConfig) cfgDec = meta.decoderConfig;
  if(comp === 'aquecendo') compQuente();
  if(ch.timestamp < 0) return;   // imagem de teste: só prova que o compressor está respondendo
  // a 1ª imagem do arquivo leva a configuração do compressor (ela saiu numa imagem de teste, que não entra)
  if(!muxComDec){ muxComDec = true; if(!(meta && meta.decoderConfig) && cfgDec) meta = Object.assign({}, meta, { decoderConfig: cfgDec }); }
  try{ mux.addVideoChunk(ch, meta); }catch(e){ falhaGrave('montagem do vídeo: ' + e.message); }
}
// uma imagem de teste: a última da captura (se a gravação já está sendo preparada) ou uma tela preta
function imagemDeTeste(desde){
  const ts = HORA_TESTE + nTeste * Math.round(1e6 / cfg.fps);
  if(ts > -60e6) return;   // ~25 h de compressor parado: não manda mais (a hora de teste não pode chegar perto do 0)
  let fonte = ultimoBom, tela = null;
  if(!fonte){ if(rdV && desde < 800) return; tela = new VideoFrame(cv, { timestamp: 0 }); fonte = tela; }
  const o = new VideoFrame(fonte, { timestamp: ts, duration: Math.round(1e6 / cfg.fps) });
  try{ encV.encode(o, { keyFrame: true }); nTeste++; }catch(_){}
  o.close(); if(tela) tela.close();
}
function aquecer(){
  const agora = performance.now();
  if(agora > prazoAq){ trocarOuDesistir('o compressor de vídeo (' + compressor + ') não respondeu em ' + Math.round((agora - aqIni) / 1000) + ' s'); return; }
  if(!encV || encV.state !== 'configured' || encV.encodeQueueSize > 1) return;
  imagemDeTeste(agora - aqIni);
}
function manterQuente(){
  const agora = performance.now();
  if(agora - ultTeste < MANTER_MS || !encV || encV.state !== 'configured' || encV.encodeQueueSize > 0) return;
  ultTeste = agora;
  imagemDeTeste(Infinity);
}
function largarTudo(){
  clearInterval(relogio); relogio = 0;
  try{ if(rdV) rdV.cancel(); }catch(_){}
  try{ if(encV && encV.state !== 'closed') encV.close(); }catch(_){}
  try{ if(encA && encA.state !== 'closed') encA.close(); }catch(_){}
  if(ultimoBom){ try{ ultimoBom.close(); }catch(_){} ultimoBom = null; }
}

function aoDados(data, pos){
  if(pos !== emitidos){ falhaGrave('o arquivo saiu fora de ordem (' + pos + ' / ' + emitidos + ')'); return; }
  emitidos += data.byteLength;
  const buf = (data.byteOffset === 0 && data.byteLength === data.buffer.byteLength) ? data.buffer : data.slice().buffer;
  avisar({ tipo: 'dados', buf: buf }, [buf]);
}

function comecar(){
  if(estado !== 'pronto') return;
  T0 = agoraUs(); estado = 'gravando'; ultQuadroMs = performance.now(); forcarChave = true;
  ultChegada = 0; E.maiorEsperaMs = 0;
}

// ── imagem ──
const fora = function(us){ return us - T0 - pausaAcum; };   // relógio desta faixa → linha do tempo do arquivo
function guardarUltimo(f){ if(ultimoBom && ultimoBom !== f){ try{ ultimoBom.close(); }catch(_){} } ultimoBom = f; }
async function lerVideo(){
  const forma = cfg.W / cfg.H;
  try{
    for(;;){
      const x = await rdV.read();
      if(x.done) break;
      const f = x.value, chegou = agoraUs();
      if(estado === 'parando' || estado === 'fim'){ f.close(); break; }
      offV = Math.max(offV, f.timestamp - chegou);
      const fw = f.displayWidth, fh = f.displayHeight;
      const boa = fw && fh && Math.abs((fw / fh) / forma - 1) <= 0.02;
      if(estado !== 'gravando'){   // aquecendo, pronto ou em pausa: só guarda a última imagem boa
        if(boa) guardarUltimo(f); else f.close();
        continue;
      }
      if(ultChegada) E.maiorEsperaMs = Math.max(E.maiorEsperaMs, (chegou - ultChegada) / 1000);
      ultChegada = chegou;
      const tam = fw + 'x' + fh;
      if(E.tamanhos[tam] !== undefined || Object.keys(E.tamanhos).length < 12) E.tamanhos[tam] = (E.tamanhos[tam] || 0) + 1;
      const out = fora(f.timestamp - offV);
      // O GUARDA: o vídeo sai sempre no tamanho escolhido. Na forma certa, a imagem vai direto ao compressor (ele ajusta o
      // tamanho). Noutra forma (o quadro saiu um pouco da tela ou está mudando de tamanho): até 1 s, o vigia repete a
      // última imagem boa; passou disso, a imagem entra inteira com faixas pretas (só aqui ela é redesenhada).
      if(boa){
        foraDesde = 0; guardarUltimo(f);
        if(out >= 0) codificar(f, out, false);
        continue;
      }
      E.foraDeForma++;
      if(!foraDesde) foraDesde = performance.now();
      if(performance.now() - foraDesde < FORA_MS || !fw || !fh){ f.close(); continue; }
      const e = Math.min(cfg.W / fw, cfg.H / fh), w = fw * e, h = fh * e;
      g.fillRect(0, 0, cfg.W, cfg.H); g.drawImage(f, (cfg.W - w) / 2, (cfg.H - h) / 2, w, h);
      f.close();
      const v = new VideoFrame(cv, { timestamp: 0 });
      guardarUltimo(v); E.faixaPreta++;
      if(out >= 0) codificar(v, out, false);
    }
  }catch(e){ if(estado === 'gravando' || estado === 'pausado') falhaGrave('a captura parou: ' + ((e && e.message) || e)); }
  if(estado === 'gravando' || estado === 'pausado') terminar();   // a captura acabou (o Chrome parou de compartilhar)
}
function codificar(fonte, out, repetido){
  if(!encV || encV.state !== 'configured') return;
  if(encV.encodeQueueSize > FILA_MAX){
    E.descartados++; const s = Math.max(0, Math.floor(out / 1e6)); E.descartadosPorSeg[s] = (E.descartadosPorSeg[s] || 0) + 1;
    return;
  }
  if(ultVOut < 0) out = 0;                     // a 1ª imagem abre o vídeo no 0 (fica na tela até a 2ª)
  else if(out <= ultVOut) out = ultVOut + 1000;
  const chave = forcarChave || out - ultChave >= CHAVE_A_CADA;
  // a duração vale só para a última imagem: as outras duram até a próxima (o MP4 calcula pelas horas de cada uma)
  let o;
  try{ o = new VideoFrame(fonte, { timestamp: Math.round(out), duration: Math.round(1e6 / cfg.fps) }); }
  catch(e){ falhaGrave('imagem: ' + e.message); return; }
  try{ encV.encode(o, { keyFrame: chave }); }catch(e){ o.close(); falhaGrave('compressor de vídeo: ' + e.message); return; }
  o.close();
  ultVOut = out; if(chave){ ultChave = out; forcarChave = false; }
  ultQuadroMs = performance.now();
  if(repetido){ E.repetidos++; return; }
  E.quadros++;
  const s = Math.floor(out / 1e6); while(E.qps.length <= s) E.qps.push(0); E.qps[s]++;
  if(ultReal >= 0) E.maiorBuracoMs = Math.max(E.maiorBuracoMs, Math.round((out - ultReal) / 1000));
  ultReal = out;
}
// a cada 100 ms: antes de gravar, aquece o compressor (ou o mantém quente); gravando, quadro parado (nenhuma imagem
// nova) repete a última, e som que não chega vira silêncio
function vigiar(){
  const foraDaGravacao = estado === 'novo' || estado === 'aquecendo' || estado === 'pronto';
  if(foraDaGravacao && comp === 'aquecendo'){ aquecer(); return; }
  if(foraDaGravacao && comp === 'quente'){ manterQuente(); return; }
  if(estado !== 'gravando') return;
  if(ultimoBom && performance.now() - ultQuadroMs > PARADO_MS) codificar(ultimoBom, fora(agoraUs()), true);
  if(encA && ultVOut > 0){
    if(aProx === null && ultVOut > 2000000) aProx = 0;
    if(aProx !== null && ultVOut - aProx > 1500000) silencio(ultVOut - 300000 - aProx);
  }
}

// ── som (blocos do AudioWorklet: { quadro: nº da 1ª amostra no relógio da placa, n, dados: n amostras de cada canal, um canal atrás do outro }) ──
function receberSom(d){
  if(!d || !d.n || !cfg) return;
  const chegou = agoraUs(), sr = cfg.sr, n = d.n, ini = d.quadro / sr * 1e6, dur = n / sr * 1e6;
  // a diferença entre o relógio da placa e o desta faixa: a maior de "fim do bloco − chegada" nos últimos 5 a 10 s
  if(chegou - offAIni > 5e6){ offAAnt = offAJan; offAJan = -Infinity; offAIni = chegou; }
  offAJan = Math.max(offAJan, ini + dur - chegou); offA = Math.max(offAJan, offAAnt);
  if(estado !== 'gravando' || !encA) return;
  const out = fora(ini - offA);
  if(out + dur <= 0) return;
  if(aProx === null) aProx = 0;                 // o som também abre no 0: o que falta até o 1º bloco vira silêncio
  const vao = out - aProx, tol = somRealinhar ? 0 : TOL_SOM;   // na volta da pausa, encaixa no ponto exato
  somRealinhar = false;
  let pula = 0;
  if(vao > tol) silencio(vao);                                         // faltou som: silêncio no buraco
  else if(vao < -tol) pula = Math.min(n, Math.round(-vao * sr / 1e6));  // sobrou: corta o começo
  if(pula >= n){ E.cortadoMs += dur / 1000; return; }
  if(pula) E.cortadoMs += pula / sr * 1000;
  const ch = cfg.canais, m = n - pula, buf = new Float32Array(ch * m), canaisDoBloco = Math.max(1, Math.round(d.dados.length / n));
  for(let c = 0; c < ch; c++){ const o = Math.min(c, canaisDoBloco - 1) * n; buf.set(d.dados.subarray(o + pula, o + n), c * m); }
  enviarSom(buf, m);
  E.somMs += m / sr * 1000;
}
function silencio(us){
  const sr = cfg.sr, bloco = Math.round(sr / 10);
  let falta = Math.round(us * sr / 1e6);
  E.silencioMs += falta / sr * 1000;
  while(falta > 0){ const m = Math.min(bloco, falta); enviarSom(new Float32Array(cfg.canais * m), m); falta -= m; }
}
function enviarSom(buf, m){
  if(!encA || encA.state !== 'configured') { aProx += m / cfg.sr * 1e6; return; }
  const d = new AudioData({ format: 'f32-planar', sampleRate: cfg.sr, numberOfFrames: m, numberOfChannels: cfg.canais, timestamp: Math.round(aProx), data: buf });
  try{ encA.encode(d); }catch(e){ falhaGrave('codificador de som: ' + e.message); }
  d.close();
  aProx += m / cfg.sr * 1e6;
}

// ── fim: esvazia os codificadores, fecha o arquivo e manda o último pedaço ──
function terminar(){
  if(terminando) return terminando;
  if(estado === 'pausado') pausaAcum += agoraUs() - pausaDesde;
  estado = 'parando';
  clearInterval(relogio);
  terminando = (async function(){
    try{ if(rdV) await rdV.cancel(); }catch(_){}
    try{ if(porta){ porta.onmessage = null; porta.close(); } }catch(_){}
    // o som acompanha a imagem até o fim (sem isso, o último pedaço de imagem ficaria sem som)
    if(encA && aProx !== null && ultVOut > aProx) silencio(ultVOut - aProx);
    try{ if(encV && encV.state === 'configured') await encV.flush(); }catch(e){ if(!E.erro) E.erro = 'vídeo: ' + e.message; }
    try{ if(encA && encA.state === 'configured') await encA.flush(); }catch(e){ if(!E.erro) E.erro = 'som: ' + e.message; }
    try{ if(mux && (E.quadros + E.repetidos) > 0) mux.finalize(); }catch(e){ if(!E.erro) E.erro = 'fechar o arquivo: ' + e.message; }
    try{ if(encV) encV.close(); }catch(_){}
    try{ if(encA) encA.close(); }catch(_){}
    if(ultimoBom){ try{ ultimoBom.close(); }catch(_){} ultimoBom = null; }
    estado = 'fim';
    E.bytes = emitidos;
    E.segundosAbaixoDe20 = E.qps.filter(function(n, i){ return n < 20 && i < E.qps.length - 1; }).length;
    E.maiorEsperaMs = Math.round(E.maiorEsperaMs);
    ['somMs', 'silencioMs', 'cortadoMs'].forEach(function(k){ E[k] = Math.round(E[k]); });
    avisar({ tipo: 'fim', estat: E });
  })();
  return terminando;
}
