/* Falcon · Página do evento (evento.html, /evento/<nome>), 28/12/2026. Fala com as funções do SQL 269: estudio_evento_pagina
   (o que mostrar; o caminho da sala só vem de 10 minutos antes até o fim), estudio_evento_viu, estudio_evento_lembrar e
   estudio_lembrete_sair. Os horários são sempre os de Brasília; a contagem usa o relógio do servidor. */
(function(){
  'use strict';
  const URL_SB = 'https://kluqjqojxzpuiauuidwx.supabase.co';
  const CHAVE_SB = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtsdXFqcW9qeHpwdWlhdXVpZHd4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njk2MTU0NDMsImV4cCI6MjA4NTE5MTQ0M30.pY8-vlMFmKAZs5MROg8OJGzsNJGD3Gg0JXbulZmpuS4';
  const $ = function(s, r){ return (r || document).querySelector(s); };
  const esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  const svg = function(d){ return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>'; };
  const IC = {
    cal: svg('<rect x="3" y="5" width="18" height="16" rx="1"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
    relogio: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    camera: svg('<path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="1"/>'),
    sino: svg('<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0"/>'),
    baixar: svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>'),
    ok: svg('<path d="M20 6L9 17l-5-5"/>'),
    google: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" style="stroke:none"><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"/><path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z"/><path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1z"/><path fill="#EA4335" d="M12 4.7c1.8 0 3.3.6 4.6 1.8L20 3A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-5 6.7-5z"/></svg>',
  };
  const TZ = { timeZone: 'America/Sao_Paulo' };
  const corpo = $('#corpo');
  const caminho = location.pathname.replace(/^\/evento\/?/, '').replace(/\/+$/, '');
  let slug = ''; try{ slug = decodeURIComponent(caminho).toLowerCase(); }catch(_){}
  let sb = null, P = null, desvio = 0, relogio = null, busca = null, falhas = 0;
  const T = { agenda: false, lembrete: false, conta: false, email: '', aceita: false, pedido: '', enviando: false, erro: '', erroConta: '' };
  const agora = function(){ return Date.now() + desvio; };
  const live = function(){ return P.forma === 'transmissao'; };
  const coisa = function(){ return live() ? 'transmissão' : 'aula'; };
  const falar = function(t){ $('#falar').textContent = t; };

  // ── datas, sempre em Brasília ──
  function hora(d){ const p = d.toLocaleTimeString('pt-BR', Object.assign({ hour: '2-digit', minute: '2-digit' }, TZ)).split(':'); return Number(p[0]) + 'h' + (p[1] === '00' ? '' : p[1]); }
  function dia(d){ const s = d.toLocaleDateString('pt-BR', Object.assign({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, TZ)); return s.charAt(0).toUpperCase() + s.slice(1); }
  const inicio = function(){ return new Date(P.quando); }, fim = function(){ return new Date(inicio().getTime() + P.dura_min * 60000); };
  // quem está em outro fuso vê também a hora do próprio relógio
  function horaLocal(){
    const d = inicio(), op = { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' };
    const aqui = d.toLocaleString('pt-BR', op);
    return aqui === d.toLocaleString('pt-BR', Object.assign({}, op, TZ)) ? '' : '<small>No horário do seu aparelho: ' + esc(aqui) + '</small>';
  }
  const dois = function(n){ return String(n).padStart(2, '0'); };
  function contagem(){
    let s = Math.max(0, Math.ceil((inicio() - agora()) / 1000));
    const d = Math.floor(s / 86400); s -= d * 86400;
    const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
    return (d ? d + '<small>' + (d === 1 ? 'dia' : 'dias') + '</small>' : '') + (d || h ? dois(h) + ':' : '') + dois(m) + ':' + dois(s % 60);
  }
  function comecou(){ const m = Math.floor((agora() - inicio()) / 60000); return m < 1 ? 'Começa agora' : m < 60 ? 'Começou há ' + m + ' min' : 'Começou às ' + hora(inicio()); }

  // ── agenda ──
  const endereco = function(){ return location.origin + '/evento/' + P.slug; };
  const emUtc = function(d){ return d.toISOString().replace(/[-:]|\.\d{3}/g, ''); };
  const sobre = function(){ return (P.descricao ? P.descricao + '\n\n' : '') + 'Entre por aqui: ' + endereco() + '\nDá para entrar 10 minutos antes.'; };
  function google(){
    return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: P.titulo + ' · Falcon', dates: emUtc(inicio()) + '/' + emUtc(fim()), details: sobre().slice(0, 1200), location: endereco() });
  }
  // o arquivo .ics: linhas de no máximo 75 bytes, com a quebra "\r\n " que o formato pede
  function dobrar(l){
    const cod = new TextEncoder(); let out = '', n = 0;
    for(const c of l){ const b = cod.encode(c).length; if(n + b > 73){ out += '\r\n '; n = 1; } out += c; n += b; }
    return out;
  }
  function ics(){
    const t = function(s){ return String(s || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1'); };
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Falcon//Evento//PT-BR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT', 'UID:' + P.slug + '@falcon.grupoubique.com.br', 'DTSTAMP:' + emUtc(new Date()),
      'DTSTART:' + emUtc(inicio()), 'DTEND:' + emUtc(fim()), 'SUMMARY:' + t(P.titulo + ' · Falcon'), 'DESCRIPTION:' + t(sobre()), 'LOCATION:' + t(endereco()), 'URL:' + endereco(), 'END:VEVENT', 'END:VCALENDAR', ''].map(dobrar).join('\r\n');
  }
  function baixarIcs(){
    const u = URL.createObjectURL(new Blob([ics()], { type: 'text/calendar;charset=utf-8' })), a = document.createElement('a');
    a.href = u; a.download = P.slug + '.ics'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(u); }, 30000);
  }

  // ── telas ──
  function centro(tit, txt, extra){ corpo.innerHTML = '<div class="centro"><h1 class="tit" style="font-size:clamp(1.7rem,4vw,2.3rem)">' + esc(tit) + '</h1><p class="txt">' + txt + '</p>' + (extra || '') + '</div>'; }
  function descricao(s){
    // parágrafos separados por linha em branco; linhas que começam com "-" ou "•" viram lista
    let h = '', ul = [];
    const fecha = function(){ if(ul.length){ h += '<ul>' + ul.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; ul = []; } };
    String(s || '').split(/\n+/).forEach(function(l){ l = l.trim(); if(!l) return; const m = l.match(/^[-•*]\s+(.+)/); if(m){ ul.push(m[1]); return; } fecha(); h += '<p class="txt">' + esc(l) + '</p>'; });
    fecha(); return h;
  }
  const iniciais = function(n){ const p = String(n || '').trim().split(/\s+/); return ((p[0] || '')[0] || '').toUpperCase() + (p.length > 1 ? (p[p.length - 1][0] || '').toUpperCase() : ''); };
  function pessoa(p, conv){
    return '<div class="prof"><span class="av" aria-hidden="true">' + (/^https:\/\//.test(p.foto || '') ? '<img src="' + esc(p.foto) + '" alt="" referrerpolicy="no-referrer" data-ini="' + esc(iniciais(p.nome)) + '">' : esc(iniciais(p.nome))) + '</span><div><b>' + esc(p.nome) + '</b>'
      + (p.papel || conv ? '<span class="papel">' + esc([conv ? 'Convidado' : '', p.papel].filter(Boolean).join(' · ')) + '</span>' : '') + '</div></div>';
  }
  function desenhar(){
    document.title = P.titulo + ' · Falcon';
    const gente = [P.professor ? pessoa(P.professor) : ''].concat((P.convidados || []).filter(function(c){ return c && c.nome; }).map(function(c){ return pessoa(c, true); })).filter(Boolean);
    const aberta = P.quem_entra === 'contas' ? '' : ' e aberta';
    corpo.innerHTML = '<div id="faixa"></div><div class="grade"><div class="p-cab"><div class="eyebrow">' + (live() ? 'Transmissão ao vivo' : 'Aula ao vivo') + aberta + (P.materia ? ' · ' + esc(P.materia) : '') + '</div>'
      + '<h1 class="tit">' + esc(P.titulo) + '</h1><div class="meta"><span>' + IC.cal + esc(dia(inicio())) + '</span>'
      + '<span>' + IC.relogio + '<span style="display:block">' + hora(inicio()) + ' às ' + hora(fim()) + ' · horário de Brasília' + horaLocal() + '</span></span>'
      + '<span>' + IC.camera + 'No Estúdio da Falcon · a ' + coisa() + ' é gravada</span></div></div>'
      + '<div class="estado" id="estado"></div>'
      + (gente.length || P.descricao ? '<div class="p-corpo">' + (gente.length ? '<section><h2>' + (live() ? 'Quem apresenta' : 'Quem dá a aula') + '</h2><div class="profs">' + gente.join('') + '</div></section>' : '')
        + (P.descricao ? '<section><h2>Sobre a ' + coisa() + '</h2>' + descricao(P.descricao) + '</section>' : '') + '</div>' : '') + '</div>';
    corpo.querySelectorAll('.av img').forEach(function(i){ i.addEventListener('error', function(){ i.parentNode.textContent = i.dataset.ini; }); });
    pintarEstado(); pintarFaixa();
  }
  const mascara = function(e){ const p = e.split('@'); return p.length < 2 ? e : p[0].slice(0, 2) + '***@' + p[1]; };
  const emailOk = function(e){ return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e); };
  function formConta(){
    return '<form class="cx" data-form="conta" novalidate><div class="campo"><label for="ctEmail">E-mail da conta</label><input class="input" id="ctEmail" type="email" maxlength="120" autocomplete="username" inputmode="email"></div>'
      + '<div class="campo"><label for="ctSenha">Senha</label><input class="input" id="ctSenha" type="password" maxlength="200" autocomplete="current-password"></div><p class="erro" id="ctErro" role="alert"' + (T.erroConta ? '' : ' hidden') + '>' + esc(T.erroConta) + '</p>'
      + '<button class="btn btn-primary" type="submit" id="ctEntrar">Entrar</button><button class="btn" type="button" data-a="google">' + IC.google + 'Entrar com o Google</button>'
      + '<p class="dica">Esqueceu a senha? <a class="lk" href="/" target="_blank" rel="noopener">Abra a Falcon em outra aba</a> e use "Esqueci minha senha".</p></form>';
  }
  function entradas(){
    // com a conta aberta neste navegador, um botão só: entra com ela
    const ir = live() ? 'Assistir' : P.fase === 'vivo' ? 'Entrar na aula' : 'Entrar na sala de espera';
    if(P.com_conta) return '<button type="button" class="btn btn-primary" data-a="entrar">' + ir + '</button>';
    if(P.quem_entra === 'contas') return '<p class="dica">Só para quem tem conta na Falcon. Entre com a sua para ' + (live() ? 'assistir' : 'participar') + '.</p>' + formConta();
    return '<button type="button" class="btn btn-primary" data-a="entrar" data-m="conta">Entrar com a minha conta</button><button type="button" class="btn" data-a="entrar" data-m="sem">Entrar como convidado</button>'
      + '<p class="dica">Se você tem conta na Falcon, entre com ela. Sem conta, basta o nome.' + (live() ? ' Você assiste e escreve no chat: ninguém vê nem ouve você.' : ' Para falar na aula, use fone de ouvido.') + '</p>';
  }
  function pintarEstado(){
    const el = $('#estado'); if(!el) return;
    const f = P.fase; let h = '';
    if(f === 'dias'){
      h = '<span class="lab">Começa em</span><div class="relog" id="relog">' + contagem() + '</div><p class="dica">Dá para entrar 10 minutos antes, por esta página.</p>'
        + '<div class="acs"><button type="button" class="btn" data-a="agenda" aria-expanded="' + T.agenda + '">' + IC.cal + 'Adicionar à agenda</button>'
        + (T.agenda ? '<div class="menu"><a href="' + esc(google()) + '" target="_blank" rel="noopener">' + IC.cal + 'Google Agenda</a><button type="button" data-a="ics">' + IC.baixar + 'Apple, Outlook e outros (.ics)</button></div>' : '')
        + (T.pedido ? '<div class="ok">' + IC.ok + '<span>Pronto. O lembrete vai para <b>' + esc(mascara(T.pedido)) + '</b> 1 hora antes.</span></div>'
          : !P.lembrete ? '' : '<button type="button" class="btn" data-a="lembrete" aria-expanded="' + T.lembrete + '">' + IC.sino + 'Lembrar por e-mail</button>'
            + (T.lembrete ? '<form class="cx" data-form="lembrete" novalidate><div class="campo"><label for="lbEmail">Seu e-mail</label><input class="input" id="lbEmail" type="email" maxlength="254" autocomplete="email" inputmode="email" value="' + esc(T.email) + '"></div>'
              + '<label class="check"><input type="checkbox" id="lbAceita"' + (T.aceita ? ' checked' : '') + '><span class="check-box"><svg viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"/></svg></span><span>Quero receber um e-mail 1 hora antes desta ' + coisa() + '. Só este lembrete: o endereço é apagado 7 dias depois.</span></label>'
              + '<p class="erro" id="lbErro" role="alert"' + (T.erro ? '' : ' hidden') + '>' + esc(T.erro) + '</p><button class="btn btn-primary" type="submit" id="lbPedir"' + (pode() ? '' : ' disabled') + '>' + (T.enviando ? 'Pedindo…' : 'Pedir o lembrete') + '</button></form>' : ''))
        + '</div>';
    } else if(f === 'dez'){
      h = '<span class="lab">' + (live() ? 'A entrada está aberta' : 'A sala de espera está aberta') + '</span><p class="dica" style="margin-top:14px">Começa em</p><div class="relog" id="relog" style="margin-top:4px">' + contagem() + '</div><div class="acs">' + entradas() + '</div>';
    } else if(f === 'vivo'){
      h = '<span class="vivo"><i></i>Ao vivo agora</span><div class="relog frase" id="relog">' + esc(comecou()) + '</div><div class="acs">' + entradas() + '</div>';
    } else {
      h = '<span class="lab">Esta ' + coisa() + ' já aconteceu</span><p class="txt" style="margin-top:12px;font-size:.92rem">A gravação fica na Falcon para os alunos.</p><div class="acs"><a class="btn btn-primary" href="/">Conhecer a Falcon</a>'
        + (P.proxima ? '<a class="btn" href="/evento/' + esc(P.proxima.slug) + '">Ver a próxima ao vivo</a><p class="dica">' + esc(P.proxima.titulo) + ', ' + esc(dia(new Date(P.proxima.quando)).replace(/ de \d{4}$/, '').toLowerCase()) + ', às ' + hora(new Date(P.proxima.quando)) + '.</p>' : '') + '</div>';
    }
    el.innerHTML = h;
  }
  const pode = function(){ return emailOk(T.email.trim()) && T.aceita && !T.enviando; };

  // ── "não quero este lembrete" (o link do e-mail): pede um clique, porque alguns programas de e-mail abrem os links sozinhos ──
  const sair = (new URLSearchParams(location.search).get('sair') || '').toLowerCase();
  let saiu = '';
  function pintarFaixa(){
    const f = $('#faixa'); if(!f || !/^[0-9a-f]{8}-[0-9a-f-]{27}$/.test(sair)) return;
    f.className = 'faixa';
    f.innerHTML = saiu ? '<span class="txt" role="status">' + esc(saiu) + '</span>' : '<span class="txt">Quer cancelar o lembrete por e-mail desta ' + coisa() + '? O seu endereço é apagado na hora.</span><button type="button" class="btn" data-a="sairLembrete">Cancelar o lembrete</button>';
  }

  // ── servidor ──
  async function rpc(nome, args){ return sb.schema('conteudo').rpc(nome, args); }
  async function buscar(primeira){
    let r = null; try{ r = await rpc('estudio_evento_pagina', { p_slug: slug }); }catch(e){ r = { error: e }; }
    if(r.error){
      console.warn('[evento]', r.error.message || r.error);
      falhas++;
      if(primeira){ centro('Não consegui abrir a página', 'Confira a internet. Tento de novo sozinho.'); setTimeout(function(){ buscar(true); }, Math.min(30000, 3000 * falhas)); }
      return;
    }
    falhas = 0;
    if(!r.data){ P = null; clearInterval(relogio); centro('Esta página não existe', 'O endereço pode ter mudado. Confira com quem mandou o link.', '<a class="btn btn-primary" href="/">Conhecer a Falcon</a>'); return; }
    const antes = P; P = r.data;
    desvio = new Date(P.agora).getTime() - Date.now();
    const muda = function(o){ return JSON.stringify([o.titulo, o.descricao, o.quando, o.dura_min, o.forma, o.quem_entra, o.professor, o.convidados, o.materia, o.com_conta]); };
    if(!antes || muda(antes) !== muda(P)) desenhar();
    else if(antes.fase !== P.fase || !!antes.sala !== !!P.sala || antes.lembrete !== P.lembrete){ pintarEstado(); if(antes.fase !== P.fase) falar(P.fase === 'dez' ? 'A entrada está aberta.' : P.fase === 'vivo' ? 'Ao vivo agora.' : ''); }
    if(!relogio) relogio = setInterval(bater, 1000);
  }
  // o relógio da página; na virada de cada fase, pergunta de novo (com um atraso sorteado: muita gente vira junto)
  let _pediu = 0;
  function bater(){
    if(!P) return;
    const r = $('#relog'), f = P.fase, t = agora(), i = inicio().getTime();
    if(r){ const h = f === 'vivo' ? esc(comecou()) : contagem(); if(r._h !== h){ r._h = h; r.innerHTML = h; } }
    const vira = (f === 'dias' && t >= i - 600000) || (f === 'dez' && t >= i), roda = (f === 'dez' || f === 'vivo') && !document.hidden && Date.now() - _pediu > 60000;
    if((vira && Date.now() - _pediu > 8000) || roda){ _pediu = Date.now(); clearTimeout(busca); busca = setTimeout(function(){ buscar(false); }, 300 + Math.random() * 2500); }
  }
  async function entrar(m){
    // o caminho da sala muda se quem dirige trocar o link: pega o de agora
    if(!P.sala){ await buscar(false); if(!P || !P.sala){ falar('A entrada ainda não abriu.'); return; } }
    location.href = '/estudio.html?e=' + encodeURIComponent(P.sala.e) + '&v=' + encodeURIComponent(P.sala.v) + '&p=1' + (P.com_conta ? '' : '&m=' + (m === 'conta' ? 'conta' : 'sem'));
  }
  const ERROS = { falta_aceitar: 'Marque a caixa para pedir o lembrete.', email_invalido: 'Confira o e-mail.', tarde: 'Falta pouco: o lembrete já não sairia a tempo.', muitos_pedidos: 'Muitos pedidos desta rede. Tente de novo mais tarde.', sem_vaga: 'Os lembretes por e-mail desta data acabaram. Use "Adicionar à agenda": ela avisa você.', evento_invalido: 'Esta página saiu do ar.' };
  async function pedirLembrete(){
    const email = T.email.trim();
    if(!pode()) return;
    T.enviando = true; T.erro = ''; pintarEstado();
    let r = null; try{ r = await rpc('estudio_evento_lembrar', { p_slug: slug, p_email: email, p_aceita: true }); }catch(e){ r = { error: e }; }
    T.enviando = false;
    if(!r.error && r.data && r.data.ok){ T.pedido = email; falar('Pronto. O lembrete vai por e-mail 1 hora antes.'); }
    else T.erro = ERROS[r.data && r.data.erro] || 'Não consegui pedir agora. Confira a internet e tente de novo.';
    pintarEstado();
  }
  async function entrarConta(){
    const email = ($('#ctEmail').value || '').trim().toLowerCase(), senha = $('#ctSenha').value || '', b = $('#ctEntrar'), er = $('#ctErro');
    const erro = function(t){ er.textContent = t; er.hidden = false; };
    if(!email || !senha){ erro('Escreva o e-mail e a senha da sua conta da Falcon.'); return; }
    b.disabled = true; b.textContent = 'Entrando…';
    let r = null; try{ r = await sb.auth.signInWithPassword({ email: email, password: senha }); }catch(e){ r = { error: e }; }
    if(r && !r.error && r.data && r.data.session){ quem(r.data.session); await buscar(false); if(P && P.com_conta && P.sala) entrar('conta'); return; }
    b.disabled = false; b.textContent = 'Entrar';
    const msg = String((r && r.error && r.error.message) || '');
    erro(/invalid login|credentials/i.test(msg) ? 'E-mail ou senha incorretos.' : /confirm/i.test(msg) ? 'Este e-mail ainda não foi confirmado. Abra o e-mail da Falcon, confirme e tente de novo.' : 'Não consegui entrar agora. Confira a internet e tente de novo.');
  }
  function quem(s){ $('#quem').textContent = s && s.user ? 'Com a sua conta' : ''; }

  corpo.addEventListener('click', async function(e){
    const b = e.target.closest('[data-a]'); if(!b) return;
    const a = b.dataset.a;
    if(a === 'agenda'){ T.agenda = !T.agenda; pintarEstado(); $('[data-a="agenda"]').focus(); }
    else if(a === 'ics') baixarIcs();
    else if(a === 'lembrete'){ T.lembrete = !T.lembrete; pintarEstado(); if(T.lembrete) $('#lbEmail').focus(); else $('[data-a="lembrete"]').focus(); }
    else if(a === 'entrar') entrar(b.dataset.m);
    else if(a === 'google'){ b.disabled = true; let r = null; try{ r = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin + location.pathname } }); }catch(x){ r = { error: x }; } if(r && r.error){ b.disabled = false; $('#ctErro').textContent = 'Não consegui abrir o login do Google. Entre com o e-mail e a senha.'; $('#ctErro').hidden = false; } }
    else if(a === 'sairLembrete'){
      b.disabled = true;
      let r = null; try{ r = await rpc('estudio_lembrete_sair', { p_chave: sair }); }catch(x){ r = { error: x }; }
      if(r.error){ b.disabled = false; falar('Não consegui cancelar agora.'); return; }
      saiu = 'Pronto. Não mandamos mais o lembrete, e o seu e-mail foi apagado.'; pintarFaixa();
      history.replaceState(null, '', location.pathname);
    }
  });
  corpo.addEventListener('input', function(e){
    if(e.target.id === 'lbEmail') T.email = e.target.value; else if(e.target.id === 'lbAceita') T.aceita = e.target.checked; else return;
    T.erro = ''; $('#lbErro').hidden = true; $('#lbPedir').disabled = !pode();
  });
  corpo.addEventListener('submit', function(e){ e.preventDefault(); if(e.target.dataset.form === 'lembrete') pedirLembrete(); else if(e.target.dataset.form === 'conta') entrarConta(); });
  document.addEventListener('visibilitychange', function(){ if(!document.hidden && P && Date.now() - _pediu > 5000){ _pediu = Date.now(); buscar(false); } });

  (async function(){
    if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)){ centro('Esta página não existe', 'O endereço pode ter mudado. Confira com quem mandou o link.', '<a class="btn btn-primary" href="/">Conhecer a Falcon</a>'); return; }
    if(!window.supabase || !window.supabase.createClient){ centro('Não consegui abrir a página', 'Confira a internet e recarregue.'); return; }
    sb = window.supabase.createClient(URL_SB, CHAVE_SB, { auth: { storage: window.UbiqueSessao ? window.UbiqueSessao.guarda : undefined } });
    let s = null; try{ s = (await sb.auth.getSession()).data.session; }catch(_){}
    quem(s); if(s && s.user && s.user.email) T.email = s.user.email;
    await buscar(true);
    // uma visita por navegador aberto, e só quando a página existe
    try{ const k = 'evento-visto-' + slug; if(P && !sessionStorage.getItem(k)){ sessionStorage.setItem(k, '1'); rpc('estudio_evento_viu', { p_slug: slug }).then(function(){}, function(){}); } }catch(_){}
  })();
})();
