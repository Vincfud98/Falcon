/* Falcon · A PORTA DE ENTRADA das aulas abertas (28/12/2026, SQL 270; maquete aprovada: mockups/estudio-ideias, parte 5).
   No fim da aula, e só no fim, quem entrou SEM conta vê o convite para conhecer a Falcon e pode deixar o e-mail. A caixa
   começa desmarcada: sem ela, nada é guardado. Quem deixa entra na lista "aulas abertas e novidades para o CACD" (só isso,
   sem ofertas) e sai quando quiser pelo link no fim de cada e-mail (sair-da-lista.html). Os contatos só aparecem para o
   superadmin e para o Comercial (admin-contatos.js). A mesma peça serve ao Estúdio (estudio-visita.js) e ao celular (aovivo.js).
     ConviteFalcon.cabe()               este navegador não tem conta aberta nem deixou o e-mail antes
     ConviteFalcon.montar(el, o)        o: { sb, via: 'link' | 'pagina' | 'celular', evento, codigo, apelido }
   O texto da caixa e a versão andam juntos com conteudo.estudio_contato_texto() (SQL 270): cada contato guarda o que aceitou. */
(function(){
  'use strict';
  const TEXTO_V = 1;
  const TEXTO = 'Quero receber e-mails da Falcon com aulas abertas e novidades para o CACD. Posso sair quando quiser, pelo link no fim de cada e-mail.';
  const K_FEITO = 'falcon-convite-feito', K_LOGIN = 'sb-kluqjqojxzpuiauuidwx-auth-token';
  const IC = function(d){ return '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>'; };
  const LIVRO = IC('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 21H20"/>'),
    ALVO = IC('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/>'),
    TUTOR = IC('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>'),
    OK = IC('<path d="M20 6L9 17l-5-5"/>');
  const ERROS = {
    falta_aceitar: 'Marque a caixa para entrar na lista.',
    email_invalido: 'Confira o e-mail.',
    muitos_pedidos: 'Muitos pedidos desta rede. Tente de novo daqui a uma hora.',
    texto_velho: 'Esta página ficou velha. Recarregue e tente de novo.',
    aula_invalida: 'Não consegui ligar o seu contato a esta aula. Nada foi guardado.',
  };
  const esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  const emailOk = function(e){ return /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;.]{2,}$/.test(e) && e.length <= 254; };
  const mascara = function(e){ const p = String(e).split('@'); return p[0].slice(0, p[0].length > 3 ? 2 : 1) + '***@' + (p[1] || ''); };

  function cabe(){
    try{ if(localStorage.getItem(K_FEITO)) return false; }catch(_){}
    try{ if(localStorage.getItem(K_LOGIN) || sessionStorage.getItem(K_LOGIN)) return false; }catch(_){}
    return true;
  }

  function montar(el, o){
    if(!el) return;
    const T = { fase: 'convite', email: '', aceita: false, enviando: false, erro: '' };
    const pode = function(){ return emailOk(T.email.trim()) && T.aceita && !T.enviando; };
    el.classList.add('cvf-vaga');
    function pintar(){
      if(T.fase === 'feito'){
        el.innerHTML = '<div class="cvf"><div class="cvf-ok" role="status" tabindex="-1">' + OK + '<span>Pronto. <b>' + esc(mascara(T.email.trim())) + '</b> está na lista, e o e-mail de boas-vindas chega em breve. Para sair, é só clicar em "Sair da lista" no fim de qualquer e-mail.</span></div>'
          + '<div class="cvf-acs"><a class="btn" href="/">Ver a Falcon por dentro</a></div></div>';
        return;
      }
      if(T.fase === 'nao'){
        el.innerHTML = '<div class="cvf centro-t"><p role="status">Tudo bem. Nada foi guardado. Até a próxima aula aberta.</p><div class="cvf-acs"><button type="button" class="btn" data-cvf="voltar">Mudei de ideia</button></div></div>';
        return;
      }
      el.innerHTML = '<div class="cvf"><span class="cvf-lab">Para você que entrou sem conta</span><h2>Conheça a Falcon</h2>'
        + '<p>A plataforma de estudo para o CACD do Grupo Ubique. Aulas como esta são só uma parte.</p>'
        + '<ul><li>' + LIVRO + '<span>Unidades de estudo por matéria, com o edital marcado item por item</span></li><li>' + ALVO + '<span>Banco de questões das provas, com o seu desempenho</span></li><li>' + TUTOR + '<span>Tutor que conversa sobre o que você está estudando</span></li></ul>'
        + '<form novalidate><div class="cvf-campo"><label for="cvfEmail">Seu e-mail</label><input id="cvfEmail" type="email" inputmode="email" autocomplete="email" maxlength="254" placeholder="voce@exemplo.com" value="' + esc(T.email) + '"></div>'
        + '<label class="cvf-check"><input type="checkbox" id="cvfAceita"' + (T.aceita ? ' checked' : '') + '><span class="cvf-box">' + OK + '</span><span>' + esc(TEXTO).replace(/e-mails?/g, '<span class="cvf-junto">$&</span>') + '</span></label>'
        + '<p class="cvf-erro" id="cvfErro" role="alert"' + (T.erro ? '' : ' hidden') + '>' + esc(T.erro) + '</p>'
        + '<div class="cvf-acs"><button class="btn btn-primary" type="submit" id="cvfIr"' + (pode() ? '' : ' disabled') + '>' + (T.enviando ? 'Guardando…' : 'Quero conhecer') + '</button><button type="button" class="btn" data-cvf="nao">Agora não</button></div></form>'
        + '<p class="cvf-miuda">Sem marcar a caixa, nada é guardado. Seu e-mail fica só para isso. <a href="/privacidade.html" target="_blank" rel="noopener">Como cuidamos dos seus dados</a></p></div>';
    }
    // os campos mudam sem redesenhar: o teclado do celular não fecha
    function acertar(){ const b = el.querySelector('#cvfIr'); if(b) b.disabled = !pode(); const e = el.querySelector('#cvfErro'); if(e && T.erro){ T.erro = ''; e.hidden = true; } }
    async function mandar(){
      if(!pode()) return;
      T.enviando = true; T.erro = ''; pintar();
      let d = null;
      try{
        const r = await o.sb.schema('conteudo').rpc('estudio_contato_deixar', { p_dados: { email: T.email.trim(), aceita: T.aceita === true, texto_v: TEXTO_V, apelido: String(o.apelido || '').slice(0, 60),
          via: o.via, evento: o.evento == null ? null : String(o.evento), codigo: String(o.codigo || '') } });
        if(r.error) console.warn('[convite]', r.error.message);
        d = r.data;
      }catch(e){ console.warn('[convite]', e && e.message); }
      T.enviando = false;
      if(d && d.ok){
        T.fase = 'feito'; try{ localStorage.setItem(K_FEITO, '1'); }catch(_){}
        pintar(); const f = el.querySelector('.cvf-ok'); if(f) f.focus({ preventScroll: true });
        return;
      }
      T.erro = (d && ERROS[d.erro]) || 'Não consegui guardar agora. Confira a internet e tente de novo.';
      pintar();
    }
    el.addEventListener('input', function(e){ if(e.target.id === 'cvfEmail'){ T.email = e.target.value; acertar(); } });
    el.addEventListener('change', function(e){ if(e.target.id === 'cvfAceita'){ T.aceita = e.target.checked; acertar(); } });
    el.addEventListener('submit', function(e){ e.preventDefault(); mandar(); });
    el.addEventListener('click', function(e){
      const b = e.target.closest('[data-cvf]'); if(!b) return;
      if(b.dataset.cvf === 'nao'){ T.fase = 'nao'; T.email = ''; T.aceita = false; T.erro = ''; pintar(); }
      else if(b.dataset.cvf === 'voltar'){ T.fase = 'convite'; pintar(); const i = el.querySelector('#cvfEmail'); if(i) i.focus(); }
    });
    pintar();
  }

  window.ConviteFalcon = { cabe: cabe, montar: montar };
})();
