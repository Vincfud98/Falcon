/* Estúdio · gravador numa faixa separada (Worker), 03/12/2026.
   Por que existe: o gravador do Chrome (MediaRecorder) recebe cada imagem pelo fio principal da página, o mesmo que
   roda a unidade, os painéis, o desfoque e o teleprompter. Quando esse fio fica ocupado por um instante, as imagens se
   acumulam e o Chrome joga fora as que passam de umas poucas na fila: o vídeo "trava". Aqui a imagem sai da captura
   direto para esta faixa, que codifica o vídeo (H.264, pelo chip do computador) e o som (AAC) e monta o MP4
   fragmentado; a página não toca nas imagens.
   Conversa com a página (estudio.js):
     página → aqui: { tipo: 'preparar', video, somPorta, W, H, fps, vbps, codec, abps, sr, canais }
                    (video = ReadableStream da captura; somPorta = MessagePort ligada ao AudioWorklet da mistura do som,
                    que manda blocos { quadro, n, dados } direto do fio do áudio para cá, sem passar pela página)
                    { tipo: 'comecar' } · { tipo: 'pausar' } · { tipo: 'retomar' } · { tipo: 'parar' }
     aqui → página: { tipo: 'pronto' } · { tipo: 'falhou', msg } (antes de começar: a página grava do jeito antigo)
                    { tipo: 'dados', buf } (pedaços do MP4, sempre em ordem, um atrás do outro)
                    { tipo: 'erro', msg } (durante: a página para e guarda o que já foi gravado)
                    { tipo: 'fim', estat } (depois do último pedaço)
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
const FILA_MAX = 6;             // imagens esperando o codificador: passou disso, a imagem sai (nunca acontece no normal)

let cfg = null, rdV = null, porta = null, cv = null, g = null, mux = null, encV = null, encA = null;
let estado = 'novo';            // novo → pronto → gravando ⇄ pausado → parando → fim
let T0 = 0, pausaAcum = 0, pausaDesde = 0;
let offV = -Infinity, offA = -Infinity, offAJan = -Infinity, offAAnt = -Infinity, offAIni = 0;
let ultVOut = -1, ultChave = -Infinity, ultQuadroMs = 0, forcarChave = true, temImagem = false;
let aProx = null, somRealinhar = false, foraDesde = 0, emitidos = 0, relogio = 0, terminando = null;
const E = { quadros: 0, repetidos: 0, descartados: 0, foraDeForma: 0, somMs: 0, silencioMs: 0, cortadoMs: 0, maiorEsperaMs: 0, erro: '' };
let ultChegada = 0;

const agoraUs = function(){ return performance.now() * 1000; };
function avisar(m, transf){ try{ postMessage(m, transf || []); }catch(_){} }
function falhaGrave(msg){
  if(!E.erro) E.erro = String(msg);
  avisar({ tipo: 'erro', msg: E.erro });
}

onmessage = function(ev){
  const m = ev.data || {};
  if(m.tipo === 'preparar') preparar(m).then(function(){ avisar({ tipo: 'pronto' }); }, function(e){ avisar({ tipo: 'falhou', msg: String((e && e.message) || e) }); });
  else if(m.tipo === 'comecar') comecar();
  else if(m.tipo === 'pausar'){ if(estado === 'gravando'){ estado = 'pausado'; pausaDesde = agoraUs(); } }
  else if(m.tipo === 'retomar'){ if(estado === 'pausado'){ pausaAcum += agoraUs() - pausaDesde; estado = 'gravando'; forcarChave = true; somRealinhar = true; } }
  else if(m.tipo === 'parar') terminar();
};

async function preparar(m){
  cfg = m;
  const cv0 = { codec: m.codec, width: m.W, height: m.H, bitrate: m.vbps, framerate: m.fps, latencyMode: 'quality', bitrateMode: 'variable', avc: { format: 'avc' } };
  let confV = Object.assign({ hardwareAcceleration: 'prefer-hardware' }, cv0);
  if(!(await VideoEncoder.isConfigSupported(confV)).supported){ confV = cv0; if(!(await VideoEncoder.isConfigSupported(confV)).supported) throw new Error('vídeo ' + m.codec + ' não suportado'); }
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
  encV = new VideoEncoder({
    output: function(ch, meta){ try{ mux.addVideoChunk(ch, meta); }catch(e){ falhaGrave('montagem do vídeo: ' + e.message); } },
    error: function(e){ falhaGrave('codificador de vídeo: ' + ((e && e.message) || e)); },
  });
  encV.configure(confV);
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
  cv = new OffscreenCanvas(m.W, m.H); g = cv.getContext('2d', { alpha: false });
  g.fillStyle = '#000'; g.fillRect(0, 0, m.W, m.H);
  estado = 'pronto';
}

function aoDados(data, pos){
  if(pos !== emitidos){ falhaGrave('o arquivo saiu fora de ordem (' + pos + ' / ' + emitidos + ')'); return; }
  emitidos += data.byteLength;
  const buf = (data.byteOffset === 0 && data.byteLength === data.buffer.byteLength) ? data.buffer : data.slice().buffer;
  avisar({ tipo: 'dados', buf: buf }, [buf]);
}

function comecar(){
  if(estado !== 'pronto') return;
  T0 = agoraUs(); estado = 'gravando'; ultQuadroMs = performance.now();
  lerVideo();
  relogio = setInterval(vigiar, 200);
}

// ── imagem ──
const fora = function(us){ return us - T0 - pausaAcum; };   // relógio desta faixa → linha do tempo do arquivo
async function lerVideo(){
  const forma = cfg.W / cfg.H;
  try{
    for(;;){
      const x = await rdV.read();
      if(x.done) break;
      const f = x.value, chegou = agoraUs();
      if(ultChegada) E.maiorEsperaMs = Math.max(E.maiorEsperaMs, (chegou - ultChegada) / 1000);
      ultChegada = chegou;
      offV = Math.max(offV, f.timestamp - chegou);
      if(estado !== 'gravando'){ f.close(); if(estado === 'parando' || estado === 'fim') break; continue; }
      const out = fora(f.timestamp - offV);
      const fw = f.displayWidth, fh = f.displayHeight;
      // O GUARDA: o vídeo sai sempre no tamanho escolhido. Imagem noutra forma (o quadro saiu um pouco da tela ou
      // está mudando de tamanho): até 1 s, segura a última imagem boa; passou disso, entra inteira com faixas pretas.
      if(fw && fh && Math.abs((fw / fh) / forma - 1) <= 0.02){ foraDesde = 0; g.drawImage(f, 0, 0, cfg.W, cfg.H); }
      else {
        E.foraDeForma++;
        if(!foraDesde) foraDesde = performance.now();
        if(performance.now() - foraDesde < 1000 || !fw || !fh){ f.close(); continue; }
        const e = Math.min(cfg.W / fw, cfg.H / fh), w = fw * e, h = fh * e;
        g.fillRect(0, 0, cfg.W, cfg.H); g.drawImage(f, (cfg.W - w) / 2, (cfg.H - h) / 2, w, h);
      }
      f.close();
      temImagem = true;
      if(out < 0) continue;
      codificar(out, false);
    }
  }catch(e){ if(estado === 'gravando' || estado === 'pausado') falhaGrave('a captura parou: ' + ((e && e.message) || e)); }
  if(estado === 'gravando' || estado === 'pausado') terminar();   // a captura acabou (o Chrome parou de compartilhar)
}
function codificar(out, repetido){
  if(!encV || encV.state !== 'configured') return;
  if(encV.encodeQueueSize > FILA_MAX){ E.descartados++; return; }
  if(ultVOut < 0) out = 0;                     // a 1ª imagem abre o vídeo no 0 (fica na tela até a 2ª)
  else if(out <= ultVOut) out = ultVOut + 1000;
  const chave = forcarChave || out - ultChave >= CHAVE_A_CADA;
  // a duração vale só para a última imagem: as outras duram até a próxima (o MP4 calcula pelas horas de cada uma)
  const o = new VideoFrame(cv, { timestamp: Math.round(out), duration: Math.round(1e6 / cfg.fps) });
  try{ encV.encode(o, { keyFrame: chave }); }catch(e){ o.close(); falhaGrave('codificador de vídeo: ' + e.message); return; }
  o.close();
  ultVOut = out; if(chave){ ultChave = out; forcarChave = false; }
  ultQuadroMs = performance.now();
  if(repetido) E.repetidos++; else E.quadros++;
}
// a cada 200 ms: quadro parado (nenhuma imagem nova) repete a última; som que não chega vira silêncio
function vigiar(){
  if(estado !== 'gravando') return;
  if(temImagem && performance.now() - ultQuadroMs > PARADO_MS) codificar(fora(agoraUs()), true);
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
    estado = 'fim';
    E.bytes = emitidos;
    avisar({ tipo: 'fim', estat: E });
  })();
  return terminando;
}
