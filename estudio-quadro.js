/* Falcon · Estúdio: o QUADRO DA SALA (06/12/2026).
   Quem entra pelo link (estudio-visita.js) não monta a unidade, os slides nem a tela compartilhada: vê o quadro como
   vídeo. Quem dirige (o "principal" da sala) manda esse vídeo por uma segunda entrada na sala, com o preset "quadro"
   da função estudio-ingresso (id "q-...", nome "Quadro da sala"): esta página, aberta escondida dentro do estúdio
   (estudio.html cria o <iframe>). Ela fica numa página própria porque o SDK do RealtimeKit guarda coisas da conexão
   no próprio arquivo: duas conexões na mesma página se misturariam.
   O estúdio entrega o token e a faixa de vídeo (a cópia da captura da aba recortada no quadro, a mesma da gravação) e
   esta página só entra na sala e manda a imagem. Ela não recebe nada de ninguém: a sala fica no modo MANUAL, sem
   assinar o vídeo nem o som das pessoas (senão o computador de quem dirige baixaria tudo de novo). */
(function(){
  'use strict';
  const SDK = 'vendor/realtimekit-2.2.0.js';
  let meeting = null, carga = null, ouvinte = null;
  function carregar(){
    if(window.RealtimeKitClient) return Promise.resolve();
    if(carga) return carga;
    carga = new Promise(function(ok, falha){
      const s = document.createElement('script');
      s.src = SDK; s.async = true;
      s.onload = function(){ if(window.RealtimeKitClient) ok(); else { carga = null; falha(new Error('O programa da sala não abriu.')); } };
      s.onerror = function(){ carga = null; s.remove(); falha(new Error('O programa da sala não baixou.')); };
      document.head.appendChild(s);
    });
    return carga;
  }
  function avisar(estado, detalhe){ if(ouvinte){ try{ ouvinte(estado, detalhe || ''); }catch(e){ console.error('[quadro]', e); } } }
  // não recebe ninguém: só manda o quadro
  async function semAssinar(m){
    try{ if(m.participants && typeof m.participants.setViewMode === 'function' && m.participants.viewMode !== 'MANUAL') await m.participants.setViewMode('MANUAL'); }
    catch(e){ console.warn('[quadro] modo manual', e && e.message); }
  }
  async function ligar(token, faixa){
    await carregar();
    await desligar();
    const m = await window.RealtimeKitClient.init({ authToken: token, defaults: { audio: false, video: false } });
    meeting = m;
    m.self.on('roomLeft', function(x){
      if(meeting !== m) return;
      meeting = null;
      avisar('fora', (x && x.state) || 'left');
    });
    await semAssinar(m);
    await m.join();
    if(meeting !== m) throw new Error('A conexão do quadro caiu ao entrar.');
    await semAssinar(m);
    await m.self.enableVideo(faixa);
    // fixa o quadro na sala (pin): o programa da sala manda a cada pessoa só as câmeras mais ativas (até 9); fixado, o
    // quadro vem sempre primeiro, mesmo numa aula aberta com muita gente de câmera ligada
    try{ if(typeof m.self.pin === 'function') await m.self.pin(); }catch(e){ console.warn('[quadro] fixar', e && e.message); }
    avisar('no_ar');
    return true;
  }
  async function desligar(){
    const m = meeting; meeting = null;
    if(!m) return;
    try{ if(m.self.videoEnabled) await m.self.disableVideo(); }catch(_){}
    try{ await m.leave(); }catch(_){}
  }
  window.addEventListener('pagehide', function(){ desligar(); });
  window.QuadroSala = { ligar: ligar, desligar: desligar, aoMudar: function(f){ ouvinte = f; }, ligado: function(){ return !!meeting; } };
})();
