/* Falcon · Admin · Plano de estudos (SQL 223), etapa 1 (12/12/2026). Super-aba "Plano de estudos", grupo Plano, em três telas (o grupo O que a equipe define é do plano-equipe.js):
   · Quem vê: a chave (só a equipe, pessoas escolhidas, quem tem a matéria, todos os alunos). Todos da equipe leem;
     só o superadmin troca, e quem confere é o banco (conteudo.plano_acesso, conteudo.plano_pessoas).
   · O que o plano lê: o retrato das unidades, parágrafos, aulas, itens, discursivas e previstas de cada matéria, do mesmo
     jeito que o plano do aluno recebe (aluno.plano_catalogo). Só leitura.
   · De quem é o PDF: a pessoa escreve o código impresso no arquivo e vê quem o salvou (aluno.verificar_compilacao, que só
     responde a quem tem o Pedagógico). Vale para o plano e para todo arquivo que a Falcon compila.
   Script comum (sem módulo), carregado no fim do admin.html. Expõe window.PlanoAdmin.abrir(el, tela). */
(function(){
  'use strict';

  var CSS = [
    '.pla{color:var(--text);font-family:var(--sans);font-weight:300;min-width:0}',
    '.pla *,.pla *::before,.pla *::after{box-sizing:border-box}',
    '.pla p{margin:0}',
    '.pla-aviso{padding:.85rem 1.05rem;border:1px solid var(--accent-border-soft);border-left:3px solid var(--accent);border-radius:4px;background:var(--accent-xlo);font-size:.84rem;line-height:1.6;color:var(--text-dim);margin-bottom:1.2rem;max-width:860px}',
    '.pla-aviso b{font-weight:400;color:var(--text)}',
    '.pla-aviso.at{border-left-color:var(--amber)}',
    '.pla-ops{display:grid;gap:.55rem;max-width:860px}',
    '.pla-op{display:grid;grid-template-columns:20px minmax(0,1fr);gap:.85rem;align-items:start;padding:.95rem 1.05rem;border:1px solid var(--accent-border-soft);border-radius:var(--radius-lg,6px);background:var(--bg-card);cursor:pointer}',
    '.pla-op:hover{border-color:var(--accent-border)}',
    '.pla-op.is-on{border-color:var(--accent);background:var(--accent-lo)}',
    '.pla-op.is-trava{cursor:default}',
    '.pla-op input{appearance:none;-webkit-appearance:none;margin:.2rem 0 0;width:16px;height:16px;border:1px solid var(--accent-border);border-radius:50%;background:transparent;cursor:inherit}',
    '.pla-op input:checked{border-color:var(--accent);background:radial-gradient(circle,var(--accent) 0 4px,transparent 4.6px)}',
    '.pla-op input:focus-visible{outline:2px solid var(--accent-border);outline-offset:2px}',
    '.pla-op b{display:block;font-weight:400;font-size:.95rem;color:var(--text)}',
    '.pla-op small{display:block;font-size:.8rem;line-height:1.55;color:var(--text-dim);margin-top:.2rem}',
    '.pla-cx{border:1px solid var(--accent-border-soft);border-radius:var(--radius-lg,6px);background:var(--bg-card);padding:1.1rem 1.2rem;margin-top:1rem;max-width:860px}',
    '.pla-cx h3{margin:0 0 .8rem;font-family:var(--sans);font-weight:400;font-size:.62rem;letter-spacing:.22em;text-transform:uppercase;color:var(--accent)}',
    '.pla-linha{display:flex;gap:.6rem;flex-wrap:wrap;align-items:center}',
    '.pla-linha .field-input{flex:1 1 260px;min-width:0}',
    '.pla-lista{list-style:none;margin:.9rem 0 0;padding:0}',
    '.pla-lista li{display:flex;align-items:center;gap:.8rem;padding:.6rem 0;border-top:1px solid var(--accent-border-soft);font-size:.88rem}',
    '.pla-lista .m{color:var(--text-mute);font-size:.78rem;overflow:hidden;text-overflow:ellipsis}',
    '.pla-lista button,.pla-mais{margin-left:auto;background:none;border:0;color:var(--accent);font-family:var(--sans);font-weight:300;font-size:.76rem;cursor:pointer;padding:.2rem 0;white-space:nowrap}',
    '.pla-mats{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:.3rem .9rem}',
    '.pla-mats label{display:flex;align-items:center;gap:.55rem;font-size:.86rem;color:var(--text-dim);padding:.25rem 0;cursor:pointer}',
    '.pla-mats input{appearance:none;-webkit-appearance:none;flex:none;margin:0;width:15px;height:15px;border:1px solid var(--accent-border);border-radius:2px;background:transparent;cursor:inherit}',
    '.pla-mats input:checked{border-color:var(--accent);background:linear-gradient(var(--accent),var(--accent)) center/9px 9px no-repeat}',
    '.pla-mats input:focus-visible{outline:2px solid var(--accent-border);outline-offset:2px}',
    '.pla-acoes{display:flex;gap:.7rem;flex-wrap:wrap;align-items:center;margin-top:1.2rem}',
    '.pla-nota{font-size:.78rem;line-height:1.55;color:var(--text-dim)}',
    '.pla-kpis{display:flex;gap:.7rem;flex-wrap:wrap;margin-bottom:1.2rem}',
    '.pla-rolo{overflow-x:auto}',
    '.pla table{width:100%;border-collapse:collapse;min-width:760px}',
    '.pla th,.pla td{padding:.65rem .8rem;text-align:left;border-bottom:1px solid var(--accent-border-soft);font-size:.84rem;vertical-align:top}',
    '.pla th{font-weight:300;font-size:.6rem;letter-spacing:.14em;text-transform:uppercase;color:var(--text-mute);white-space:nowrap}',
    '.pla .n{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}',
    '.pla td small{display:block;font-size:.74rem;color:var(--text-dim);line-height:1.45;margin-top:.1rem}',
    '.pla tr.pla-mat{cursor:pointer}',
    '.pla tr.pla-mat:hover td,.pla tr.pla-mat.is-on td{background:var(--accent-xlo)}',
    '.pla tr.pla-mat b{font-weight:400}',
    '.pla-seta{display:inline-block;width:.9rem;margin-right:.35rem;text-align:center;line-height:1;color:var(--accent);transition:transform .15s}',
    '.is-on .pla-seta{transform:rotate(90deg)}',
    '.pla td.pla-dentro{padding:.4rem 0 1.4rem 1.4rem;background:transparent}',
    '.pla-dentro table{min-width:700px}',
    '.pla-dentro th,.pla-dentro td{font-size:.8rem;padding:.5rem .7rem}',
    '.pla-dentro th{font-size:.56rem}',
    '.pla-tag{display:inline-block;font-size:.54rem;letter-spacing:.12em;text-transform:uppercase;padding:.14rem .4rem;border-radius:2px;border:1px solid var(--accent-border-soft);color:var(--text-mute);margin-left:.45rem;white-space:nowrap;vertical-align:1px}',
    '.pla-tag.at{border-color:var(--amber);color:var(--amber)}',
    '.pla-cod{font-family:var(--mono);letter-spacing:.08em;text-transform:uppercase}',
    '.pla-cod::placeholder{text-transform:none}',
    '.pla-dono{margin:0;font-family:var(--serif);font-weight:400;font-size:1.5rem;line-height:1.2;color:var(--text)}',
    '.pla-dados{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:.45rem 1.2rem;margin:1rem 0 0;font-size:.86rem;line-height:1.5}',
    '.pla-dados dt{color:var(--text-mute)}',
    '.pla-dados dd{margin:0;color:var(--text-dim);overflow-wrap:anywhere}',
    '.pla-erro{color:var(--error,#e87878);font-size:.84rem;margin-top:.7rem}'
  ].join('\n');

  var MODOS = [
    ['equipe', 'Só a equipe', 'Admins e superadmins. O aluno não vê o item "Plano" no menu, e o link direto volta para o Início.'],
    ['pessoas', 'Pessoas escolhidas', 'A equipe e as contas da lista abaixo. Serve para um grupo de teste.'],
    ['materias', 'Quem tem a matéria', 'A equipe, as pessoas da lista e os alunos com acesso ativo a alguma das matérias marcadas.'],
    ['todos', 'Todos os alunos', 'Toda conta ativa vê o item "Plano" e faz o seu.']
  ];

  var S = { el: null, tela: 'acesso', k: null, modo: null, mats: [], cat: null, erro: '', ocupado: false, confirma: false, aberta: null, email: '', cod: '', dono: null };

  function sb(){ return window._sb; }
  function cont(){ return sb().schema('conteudo'); }
  function esc(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function toast(m, t){ try{ if(window.ueToast) window.ueToast(m, t || 'success'); }catch(_){ } }
  function css(){ if(document.getElementById('plaCss')) return; var st = document.createElement('style'); st.id = 'plaCss'; st.textContent = CSS; document.head.appendChild(st); }
  function num(n){ return Number(n || 0).toLocaleString('pt-BR'); }
  function hm(seg){ var m = Math.round(seg / 60), h = Math.floor(m / 60); return h ? h + ' h ' + String(m % 60).padStart(2, '0') : m + ' min'; }
  function quando(iso){ try{ return new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).format(new Date(iso)).replace(',', ' às'); }catch(_){ return ''; } }
  function motivo(e){
    var m = (e && e.message) || String(e);
    return /plano_/.test(m) && /exist|schema cache|not find/i.test(m) ? 'Falta rodar o SQL 223 no banco.' : m;
  }
  function plural(n, um, varios){ return num(n) + ' ' + (n === 1 ? um : varios); }

  // ── a chave ──
  async function lerChave(){
    var r = await cont().rpc('plano_acesso_ver');
    if(r.error) throw r.error;
    S.k = r.data; S.modo = r.data.modo; S.mats = (r.data.materias || []).slice(); S.confirma = false;
  }
  async function lerCatalogo(){
    if(S.cat) return;
    var r = await sb().schema('aluno').rpc('plano_catalogo');
    if(r.error) throw r.error;
    S.cat = r.data;
  }
  function mudou(){
    var a = (S.k.materias || []).slice().sort().join(), b = S.mats.slice().sort().join();
    return S.modo !== S.k.modo || (S.modo === 'materias' && a !== b);
  }
  function htmlChave(){
    var k = S.k, pode = k.pode_trocar, h = '';
    h += '<div class="pla-aviso at"><b>O plano está pronto para as pessoas escolhidas.</b> Ponha os e-mails em "Pessoas escolhidas", marque essa opção e salve a chave. Os livros de cada módulo já estão aprovados: a equipe confere aos poucos em Livros por módulo, e o que sair da lista some para o aluno.</div>';
    h += '<div class="pla-ops" role="radiogroup" aria-label="Quem vê o plano de estudos">' + MODOS.map(function(m){
      var on = S.modo === m[0];
      return '<label class="pla-op' + (on ? ' is-on' : '') + (pode ? '' : ' is-trava') + '"><input type="radio" name="plaModo" value="' + m[0] + '"' + (on ? ' checked' : '') + (pode ? '' : ' disabled') + '><span><b>' + m[1] + (k.modo === m[0] ? '<span class="pla-tag">agora</span>' : '') + '</b><small>' + m[2] + '</small></span></label>';
    }).join('') + '</div>';
    if(S.modo === 'materias'){
      h += '<div class="pla-cx"><h3>Matérias que dão acesso</h3><div class="pla-mats">' + ((S.cat && S.cat.materias) || []).map(function(m){
        return '<label><input type="checkbox" data-mat="' + m.id + '"' + (S.mats.indexOf(m.id) >= 0 ? ' checked' : '') + (pode ? '' : ' disabled') + '><span>' + esc(String(m.nome || m.sig).replace(/\s+\d+(\.\d+)*$/, '')) + '</span></label>';
      }).join('') + '</div></div>';
    }
    if(S.modo === 'pessoas' || S.modo === 'materias' || (k.pessoas || []).length){
      h += '<div class="pla-cx"><h3>Pessoas escolhidas</h3>' +
        (pode ? '<div class="pla-linha"><input class="field-input" type="email" id="plaEmail" placeholder="E-mail da conta na Falcon" autocomplete="off" value="' + esc(S.email) + '"><button class="btn btn-ghost" type="button" data-pla="incluir">Incluir</button></div>' : '') +
        ((k.pessoas || []).length ? '<ul class="pla-lista">' + k.pessoas.map(function(p){
          return '<li><span>' + esc(p.nome || 'Conta apagada') + '</span><span class="m">' + esc(p.email || '') + '</span>' + (pode ? '<button type="button" data-pla="tirar" data-v="' + esc(p.user_id) + '">tirar</button>' : '') + '</li>';
        }).join('') + '</ul>' : '<p class="pla-nota" style="margin-top:.8rem">Ninguém na lista ainda.</p>') +
        (k.modo === 'equipe' ? '<p class="pla-nota" style="margin-top:.8rem">A lista só passa a valer quando a chave sair de "Só a equipe".</p>' : '') + '</div>';
    }
    if(!pode) h += '<p class="pla-nota" style="margin-top:1.1rem">Só o superadmin troca a chave.</p>';
    else if(S.confirma) h += '<div class="pla-cx"><h3>Confirmar</h3><p style="font-size:.9rem;line-height:1.6">Todos os alunos com conta ativa passam a ver o item "Plano" no menu e a abrir a página. Dá para voltar atrás aqui mesmo.</p><div class="pla-acoes"><button class="btn" type="button" data-pla="salvar" data-v="sim"' + (S.ocupado ? ' disabled' : '') + '>Abrir para todos</button><button class="btn btn-ghost" type="button" data-pla="cancelar">Cancelar</button></div></div>';
    else h += '<div class="pla-acoes"><button class="btn" type="button" data-pla="salvar"' + (S.ocupado || !mudou() ? ' disabled' : '') + '>' + (S.ocupado ? 'Salvando…' : 'Salvar a chave') + '</button><span class="pla-nota">' + (k.atualizado_por ? 'Última troca: ' + esc(k.atualizado_por) + ', em ' + quando(k.atualizado_em) + '.' : '') + '</span></div>';
    if(S.erro) h += '<div class="pla-erro" role="alert">' + esc(S.erro) + '</div>';
    return h;
  }
  async function salvar(confirmado){
    if(S.modo === 'materias' && !S.mats.length){ S.erro = 'Marque ao menos uma matéria.'; pintar(); return; }
    if(S.modo === 'todos' && !confirmado){ S.confirma = true; S.erro = ''; pintar(); return; }
    S.ocupado = true; S.erro = ''; pintar();
    try{
      var r = await cont().from('plano_acesso').update({ modo: S.modo, materias: S.mats }).eq('id', 1).select('modo');
      if(r.error) throw r.error;
      if(!(r.data || []).length) throw new Error('O banco não deixou trocar: só o superadmin troca a chave.');
      await lerChave();
      toast('Chave salva. Vale para quem abrir a plataforma a partir de agora.');
    }catch(e){ S.erro = 'Não salvou: ' + motivo(e); }
    S.ocupado = false; pintar();
  }
  async function incluir(){
    var em = (S.email || '').trim(); if(!em){ S.erro = 'Escreva o e-mail da conta.'; pintar(); return; }
    var modo = S.modo, mats = S.mats.slice(); S.erro = '';
    try{
      var r = await cont().rpc('plano_pessoa_incluir', { p_email: em });
      if(r.error) throw r.error;
      if(!r.data.ok){ S.erro = 'Não achei conta com este e-mail. A pessoa precisa ter entrado na Falcon ao menos uma vez.'; pintar(); return; }
      S.email = ''; await lerChave(); S.modo = modo; S.mats = mats; toast(r.data.nome + ' entrou na lista.');
    }catch(e){ S.erro = 'Não incluiu: ' + motivo(e); }
    pintar();
  }
  async function tirar(id){
    var modo = S.modo, mats = S.mats.slice(); S.erro = '';
    try{
      var r = await cont().from('plano_pessoas').delete().eq('user_id', id);
      if(r.error) throw r.error;
      await lerChave(); S.modo = modo; S.mats = mats;
    }catch(e){ S.erro = 'Não tirou: ' + motivo(e); }
    pintar();
  }

  // ── o que o plano lê ──
  function conta(l){
    var t = { un: l.length, ras: 0, par: 0, aulas: 0, seg: 0, semDur: 0, it: 0, disc: 0 };
    l.forEach(function(u){
      if(!u.pub) t.ras++;
      t.par += u.par; t.it += u.it; t.disc += (u.disc || []).length; t.aulas += (u.aulas || []).length;
      (u.v || []).forEach(function(x){ if(x === -1) t.semDur++; else if(x < 0) t.seg -= x; });
    });
    return t;
  }
  function htmlAulas(t){ return num(t.aulas) + (t.aulas ? '<small>' + (t.seg ? hm(t.seg) : 'sem duração') + (t.semDur && t.seg ? ' · ' + t.semDur + ' sem duração' : '') + '</small>' : ''); }
  function htmlUnidades(l, temas){
    return '<table><thead><tr><th>Nº</th><th>Unidade</th><th>Tema do edital</th><th class="n">Parágrafos</th><th class="n">Aulas</th><th class="n">Itens</th><th class="n">Discursivas</th></tr></thead><tbody>' + l.map(function(u){
      var t = conta([u]), tm = temas[u.tema], av = '';
      if(!u.pub) av += '<span class="pla-tag">rascunho</span>';
      if(u.num_irregular) av += '<span class="pla-tag at" title="Os números (§) escritos no fim dos parágrafos pulam ou se repetem nesta unidade">§ fora de ordem</span>';
      else if(!u.par_num && u.par) av += '<span class="pla-tag" title="Os parágrafos desta unidade não têm o número (§) no fim">sem §</span>';
      return '<tr><td class="n">' + esc(u.n) + '</td><td>' + esc(u.t) + av + '</td><td>' + (u.tema ? esc(u.tema) + '<small>' + esc(tm || '') + '</small>' : '—') + '</td><td class="n">' + num(u.par) + '</td><td class="n">' + htmlAulas(t) + '</td><td class="n">' + num(u.it) + '</td><td class="n">' + num(t.disc) + '</td></tr>';
    }).join('') + '</tbody></table>';
  }
  function htmlPrevistas(l){
    return l.length ? '<p class="pla-nota" style="margin:1rem 0 .5rem .7rem">Previstas: entram no plano com o tamanho estimado e saem daqui sozinhas quando a unidade de verdade ganha conteúdo. Para corrigir uma delas: O que a equipe define › Próximas unidades.</p><table><thead><tr><th>Nº</th><th>Unidade prevista</th><th>Módulo</th></tr></thead><tbody>' + l.map(function(p){
      return '<tr><td class="n">' + esc(p.n || '') + '</td><td>' + esc(p.t) + (p.unidade ? '<span class="pla-tag">rascunho sem texto</span>' : '') + '</td><td>' + esc(p.mod || '') + '</td></tr>';
    }).join('') + '</tbody></table>' : '';
  }
  function htmlCatalogo(){
    var c = S.cat, temas = {}, todas = [];
    (c.temas || []).forEach(function(t){ temas[t.c] = t.t; });
    (c.materias || []).forEach(function(m){ todas = todas.concat(c.unidades[m.sig] || []); });
    var g = conta(todas), prev = (c.previstas || []);
    var kpi = function(v, l){ return '<div class="af-kpi"><span class="af-kpi-v">' + v + '</span><span class="af-kpi-l">' + l + '</span></div>'; };
    return '<div class="pla-kpis">' + kpi(num(g.un), 'unidades com conteúdo') + kpi(num(g.par), 'parágrafos') + kpi(num(g.aulas), 'aulas · ' + hm(g.seg)) + kpi(num(g.it), 'itens Certo/Errado') + kpi(num(prev.length), 'unidades previstas') + '</div>' +
      '<div class="pla-rolo"><table><thead><tr><th>Matéria</th><th class="n">Unidades</th><th class="n">Parágrafos</th><th class="n">Aulas</th><th class="n">Itens</th><th class="n">Discursivas nas unidades</th><th class="n">Previstas</th></tr></thead><tbody>' +
      (c.materias || []).map(function(m){
        var l = c.unidades[m.sig] || [], t = conta(l), p = prev.filter(function(x){ return x.sig === m.sig; }), on = S.aberta === m.sig, tem = l.length || p.length;
        return '<tr class="pla-mat' + (on ? ' is-on' : '') + '"' + (tem ? ' data-pla="materia" data-v="' + m.sig + '" tabindex="0" role="button" aria-expanded="' + on + '"' : ' style="cursor:default"') + '><td>' + (tem ? '<span class="pla-seta" aria-hidden="true">›</span>' : '<span class="pla-seta"></span>') + '<b>' + esc(String(m.nome || m.sig).replace(/\s+\d+(\.\d+)*$/, '')) + '</b></td>' +
          '<td class="n">' + num(t.un) + (t.ras ? '<small>' + plural(t.ras, 'rascunho', 'rascunhos') + '</small>' : '') + '</td><td class="n">' + num(t.par) + '</td><td class="n">' + htmlAulas(t) + '</td><td class="n">' + num(t.it) + '</td><td class="n">' + num(t.disc) + '</td><td class="n">' + num(p.length) + '</td></tr>' +
          (on ? '<tr><td class="pla-dentro" colspan="7">' + (l.length ? htmlUnidades(l, temas) : '') + htmlPrevistas(p) + '</td></tr>' : '');
      }).join('') + '</tbody></table></div>' +
      '<p class="pla-nota" style="margin-top:1rem;max-width:860px">Cada item conta uma vez por unidade, mesmo quando a questão aparece em dois lugares dela, e as anuladas ficam de fora. Subtítulo não conta como parágrafo. O retrato se refaz sozinho quando algo muda nas unidades, nas questões ou no edital' + (c.feito_em ? '; este é de ' + quando(c.feito_em) : '') + '.</p>';
  }

  // ── de quem é o PDF ──
  var ARQUIVOS = { plano: 'Plano de estudos', 'plano-equipe': 'Plano de estudos, cópia da equipe', texto: 'Texto de uma unidade', news: 'The Peregrine Herald', raiox: 'Raio-X', caderno: 'Caderno', cadernos: 'Cadernos', destaques: 'Destaques', 'dossie-notas': 'Notas', 'prova-objetiva': 'Prova objetiva', 'prova-discursiva': 'Prova discursiva' };
  var TEMAS = { classico: 'Falcon clássico', caderno: 'Caderno', passaporte: 'Passaporte' };
  // aceita o código sozinho, a linha inteira da faixa do passaporte ou a linha do pé da folha. O código não usa as letras
  // I, L, O e U: quem as lê no papel viu 1, 1 e 0
  function lerCodigo(t){
    var s = String(t || '').toUpperCase().replace(/\s+/g, ''), m = /UBQ[^A-Z0-9]*([A-Z0-9]{12})/.exec(s), c = m ? m[1] : s.replace(/[^A-Z0-9]/g, '').replace(/^UBQ/, '');
    c = c.replace(/[IL]/g, '1').replace(/O/g, '0');
    return c.length === 12 ? 'UBQ-' + c : '';
  }
  async function recorte(d){
    var r = String(d.recorte || ''), m;
    if(d.tipo === 'plano' && (m = /^plano-(.*)-([a-z]+)$/.exec(r))) return 'tema ' + (TEMAS[m[2]] || m[2]) + (/^exemplo/.test(m[1]) ? ' · plano de exemplo' : '');
    // a cópia da equipe (Sala da diretora): quem salvou é da equipe; aqui vai de quem é o plano
    if(d.tipo === 'plano-equipe' && (m = /^plano-(.*)-([a-z]+)$/.exec(r))){
      if(/^exemplo/.test(m[1])) return 'plano de exemplo';
      var pl = await sb().schema('aluno').from('planos').select('user_id').eq('id', m[1]).maybeSingle(), al = pl.data ? await sb().schema('crm').from('app_users').select('email, full_name').eq('id', pl.data.user_id).maybeSingle() : {};
      return al.data ? 'o plano de ' + (al.data.full_name || al.data.email) : '';
    }
    if(d.tipo === 'texto' && (m = /^unidade:u?(\d+)$/.exec(r))){ var u = await cont().from('units').select('title').eq('id', Number(m[1])).maybeSingle(); return (u.data && u.data.title) || 'unidade ' + m[1]; }
    if(d.tipo === 'news') return r.replace(/^news-/, 'nº ');
    if(/^prova-/.test(d.tipo) && r.indexOf('|') > 0) return r.replace(/^cacd/, 'CACD').split('|').join(' · ').replace(/,(?=\S)/g, ', ');
    return '';
  }
  async function procurar(){
    var c = lerCodigo(S.cod); S.erro = ''; S.dono = null;
    if(!c){ S.erro = 'O código tem 12 letras e números depois de UBQ. Confira e escreva de novo.'; pintar(); return; }
    S.ocupado = true; pintar();
    try{
      var r = await sb().schema('aluno').rpc('verificar_compilacao', { p_code: c });
      if(r.error) throw r.error;
      var d = (r.data || [])[0];
      if(!d) S.erro = 'Nenhum arquivo tem o código ' + c + '. Confira letra por letra.';
      else{
        var p = await sb().schema('crm').from('app_users').select('email, full_name').eq('id', d.usuario).maybeSingle();
        S.dono = { cod: c, nome: (p.data && p.data.full_name) || d.quem || 'Conta apagada', email: (p.data && p.data.email) || '', que: ARQUIVOS[d.tipo] || d.tipo, rec: await recorte(d), quando: d.quando };
      }
    }catch(e){ S.erro = 'Não consegui consultar agora: ' + motivo(e); }
    S.ocupado = false; pintar();
  }
  function htmlCodigo(){
    var d = S.dono;
    return '<div class="pla-cx" style="margin-top:0"><h3>Código do arquivo</h3><div class="pla-linha"><input class="field-input pla-cod" type="text" id="plaCod" aria-label="Código do arquivo" placeholder="UBQ e mais 12 letras e números" autocomplete="off" autocapitalize="characters" spellcheck="false" value="' + esc(S.cod) + '"><button class="btn" type="button" data-pla="procurar"' + (S.ocupado ? ' disabled' : '') + '>' + (S.ocupado ? 'Procurando…' : 'Ver de quem é') + '</button></div>' +
      '<p class="pla-nota" style="margin-top:.8rem">No passaporte, o código abre a segunda linha da faixa do pé de toda folha, depois de UBQ. Nos outros arquivos, está na linha miúda da licença, depois de "Verificação". Pode colar a linha inteira.</p>' +
      (S.erro ? '<div class="pla-erro" role="alert">' + esc(S.erro) + '</div>' : '') + '</div>' +
      (d ? '<div class="pla-cx" role="status"><h3>Quem salvou</h3><p class="pla-dono">' + esc(d.nome) + '</p><dl class="pla-dados">' + (d.email ? '<dt>E-mail</dt><dd>' + esc(d.email) + '</dd>' : '') +
        '<dt>Arquivo</dt><dd>' + esc(d.que) + (d.rec ? ', ' + esc(d.rec) : '') + '</dd><dt>Salvo em</dt><dd>' + esc(quando(d.quando)) + '</dd><dt>Código</dt><dd>' + esc(d.cod) + '</dd></dl></div>' : '');
  }

  // ── tela ──
  function pintar(){
    if(!S.el) return;
    if(S.tela === 'codigo'){ S.el.innerHTML = '<div class="pla">' + htmlCodigo() + '</div>'; return; }
    S.el.innerHTML = '<div class="pla">' + (S.tela === 'acesso' ? (S.k ? htmlChave() : '') : (S.cat ? htmlCatalogo() : '')) + '</div>';
  }
  function ligar(el){
    if(el.dataset.plaLigado) return; el.dataset.plaLigado = '1';
    el.addEventListener('click', function(ev){
      var b = ev.target.closest('[data-pla]'); if(!b || b.disabled) return;
      var a = b.dataset.pla;
      if(a === 'salvar') salvar(b.dataset.v === 'sim');
      else if(a === 'cancelar'){ S.confirma = false; pintar(); }
      else if(a === 'incluir') incluir();
      else if(a === 'tirar') tirar(b.dataset.v);
      else if(a === 'procurar') procurar();
      else if(a === 'materia'){ S.aberta = S.aberta === b.dataset.v ? null : b.dataset.v; pintar(); }
    });
    el.addEventListener('keydown', function(ev){
      if(ev.key === 'Enter' && ev.target.id === 'plaEmail'){ ev.preventDefault(); incluir(); }
      else if(ev.key === 'Enter' && ev.target.id === 'plaCod'){ ev.preventDefault(); if(!S.ocupado) procurar(); }
      else if((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('tr[data-pla]')){ ev.preventDefault(); ev.target.click(); }
    });
    el.addEventListener('input', function(ev){ if(ev.target.id === 'plaEmail') S.email = ev.target.value; else if(ev.target.id === 'plaCod') S.cod = ev.target.value; });
    el.addEventListener('change', function(ev){
      var t = ev.target;
      if(t.name === 'plaModo'){ S.modo = t.value; S.confirma = false; S.erro = ''; pintar(); }
      else if(t.dataset.mat){ var id = Number(t.dataset.mat); S.mats = t.checked ? S.mats.concat(id) : S.mats.filter(function(x){ return x !== id; }); S.erro = ''; pintar(); }
    });
  }
  async function abrir(el, tela){
    if(!el) return;
    css(); ligar(el); S.el = el; S.tela = tela === 'catalogo' || tela === 'codigo' ? tela : 'acesso'; S.erro = '';
    if(S.tela === 'codigo'){ S.cod = ''; S.dono = null; S.ocupado = false; pintar(); return; }
    el.innerHTML = '<div class="loading">Carregando</div>';
    var minha = S.tela;
    try{
      if(minha === 'acesso') await Promise.all([lerChave(), lerCatalogo()]);
      else { S.cat = null; await lerCatalogo(); }
    }catch(e){ if(S.el === el) el.innerHTML = '<div class="pla"><p class="pla-erro">Não consegui carregar: ' + esc(motivo(e)) + '</p></div>'; return; }
    if(S.el === el) pintar();
  }
  window.PlanoAdmin = { abrir: abrir };
})();
