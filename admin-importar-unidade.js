/* Falcon · Admin · Importar unidade pronta (26/12/2026, pedido do dono).
   Um arquivo só (JSON "falcon-unidade") enche uma unidade de idioma vazia e em rascunho: seções, textos com as
   marcações em cores, treinos já ligados à regra ("Rever a regra"), questões de prova nos blocos, comentários
   novos das questões, questões Ubique, vínculo com o edital e índice do tutor.
   Regras da casa:
   • tudo é conferido ANTES de gravar; com um erro, nada é gravado;
   • só unidade vazia e em rascunho; comentário que já existe numa questão nunca é apagado nem trocado;
   • se falhar no meio, desfaz o que entrou. Se a conexão cair, o registro guardado neste navegador termina
     de desfazer (ou de concluir) quando a unidade for aberta de novo.
   Script comum (sem módulo), carregado no fim do admin.html. Expõe window.ImportarUnidade.
   A ponte com o editor é window._ueImportacaoUnidade (admin.html). */
(function(raiz){
  'use strict';

  var FORMATO = 'falcon-unidade', VERSAO = 1;
  var RE_CODIGO = /^\[#\d+(?:-\d+)?\/\d{4}\]$/;
  var RE_REGRA = /^@([^:\s]+):(\S+)$/;
  var RE_VEREDITO = /^\s*<p>\s*<strong>(Certo|Errado|Anulado)<\/strong>/;
  var LEGADO = 'Comentário anterior';

  // ═══ Parte pura (sem tela e sem banco): testada em Node ═══
  function plural(n, um, varios){ return n + ' ' + (n === 1 ? um : varios); }
  function emLista(l){ return l.length < 2 ? (l[0] || '') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1]; }
  function norma(s){
    return String(s == null ? '' : s).replace(/<[^>]*>/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/\s+/g, ' ').trim();
  }
  function textoPuro(html){ return String(html || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').replace(/\s+/g, '').toLowerCase(); }
  function clone(x){ return JSON.parse(JSON.stringify(x)); }
  // igualdade sem olhar a ordem das chaves (o jsonb do banco reordena)
  function igual(a, b){
    if(a === b) return true;
    if(a == null || b == null || typeof a !== 'object' || typeof b !== 'object') return false;
    if(Array.isArray(a) !== Array.isArray(b)) return false;
    var ka = Object.keys(a), kb = Object.keys(b);
    if(ka.length !== kb.length) return false;
    return ka.every(function(k){ return Object.prototype.hasOwnProperty.call(b, k) && igual(a[k], b[k]); });
  }
  function blocosDe(p){
    var out = [];
    (p.secoes || []).forEach(function(s, si){ (s.blocos || []).forEach(function(b, bi){ out.push({ s: s, si: si, b: b, bi: bi }); }); });
    return out;
  }
  function codigosDe(p){
    var out = [];
    blocosDe(p).forEach(function(x){ (x.b.provas || []).forEach(function(c){ if(out.indexOf(c) < 0) out.push(c); }); });
    return out;
  }

  // Lê o texto do arquivo e confere a forma. Lança Error com mensagem para a equipe.
  function lerPacote(texto){
    var p;
    try{ p = JSON.parse(String(texto || '').replace(/^\uFEFF/, '')); }
    catch(e){ throw new Error('Este arquivo não abre: ele veio incompleto ou não é o arquivo da unidade. Baixe o arquivo de novo e tente outra vez.'); }
    if(!p || typeof p !== 'object' || p.formato !== FORMATO) throw new Error('Este não é um arquivo de unidade pronta da Falcon. Confira se escolheu o arquivo certo.');
    if(p.versao !== VERSAO) throw new Error('Este arquivo foi feito para outra versão do painel. Recarregue a página; se continuar, avise a coordenação.');
    return p;
  }

  // Confere o arquivo por dentro. Devolve a lista de erros (vazia = bom).
  function errosDoPacote(p, tipos){
    var erros = [], chaves = {}, comUbique = 0;
    function erro(t){ erros.push(t); }
    if(!String(p.titulo || '').trim()) erro('O arquivo não traz o título da unidade.');
    if(!String(p.materia || '').trim()) erro('O arquivo não traz a matéria.');
    if(!Array.isArray(p.secoes) || !p.secoes.length){ erro('O arquivo não traz nenhuma seção.'); return erros; }
    p.secoes.forEach(function(s, si){
      if(!String((s && s.titulo) || '').trim()) erro('A seção ' + (si + 1) + ' está sem título.');
      if(!s || !Array.isArray(s.blocos) || !s.blocos.length) erro('A seção ' + (si + 1) + ' está sem blocos.');
    });
    if(erros.length) return erros;
    blocosDe(p).forEach(function(x){
      var b = x.b, nome = '"' + (b.titulo || b.tipo) + '" (' + x.s.titulo + ')';
      if(!b.tipo || tipos.indexOf(b.tipo) < 0) erro('Bloco de tipo desconhecido: ' + nome + '.');
      if(b.provas || b.ubique){
        if(b.tipo !== 'objective_questions') erro('Questões num bloco que não é de questões: ' + nome + '.');
        if(b.provas && b.ubique) erro('O bloco ' + nome + ' mistura questões de prova e Ubique.');
        if(b.ubique) comUbique++;
        (b.provas || []).forEach(function(c){ if(!RE_CODIGO.test(c)) erro('Código de questão fora do padrão: ' + c + '.'); });
        if(b.provas && !b.provas.length) erro('O bloco ' + nome + ' está sem códigos de questão.');
      } else if(!b.conteudo || typeof b.conteudo !== 'object') erro('Bloco sem conteúdo: ' + nome + '.');
      if(b.chave){
        if(chaves[b.chave]) erro('Duas explicações com a mesma marca interna (' + b.chave + ').');
        chaves[b.chave] = ((b.conteudo && b.conteudo.paragraphs) || []).map(function(q){ return String(q.id); });
      }
    });
    blocosDe(p).forEach(function(x){
      if(x.b.tipo !== 'lang_exercise') return;
      ((x.b.conteudo && x.b.conteudo.itens) || []).forEach(function(it, i){
        if(!it.regra) return;
        var m = RE_REGRA.exec(it.regra);
        if(!m || !chaves[m[1]] || chaves[m[1]].indexOf(m[2]) < 0) erro('Treino "' + x.b.titulo + '", item ' + (i + 1) + ': a regra ligada a ele não está no arquivo.');
      });
    });
    var nUb = p.ubique && Array.isArray(p.ubique.groups) ? p.ubique.groups.length : 0;
    if(comUbique > 1) erro('O arquivo tem mais de um bloco de questões Ubique.');
    if(comUbique && !nUb) erro('O bloco de questões Ubique está sem questões.');
    if(!comUbique && nUb) erro('O arquivo traz questões Ubique, mas nenhum bloco para elas.');
    var usados = codigosDe(p), vistos = {};
    (p.comentarios || []).forEach(function(c){
      if(usados.indexOf(c.codigo) < 0) erro('Há comentário para a questão ' + c.codigo + ', que não está em nenhum bloco.');
      if(vistos[c.codigo]) erro('Há dois comentários para a questão ' + c.codigo + '.');
      vistos[c.codigo] = 1;
      if(!RE_VEREDITO.test(c.texto || '')) erro('O comentário da questão ' + c.codigo + ' não começa com Certo, Errado ou Anulado.');
    });
    usados.forEach(function(c){ if(!vistos[c]) erro('A questão ' + c + ' está sem comentário no arquivo.'); });
    return erros;
  }

  // O que vai entrar, para a pessoa conferir.
  function resumo(p){
    var r = { secoes: p.secoes.length, textos: 0, treinos: 0, itens: 0, comRegra: 0, provas: codigosDe(p).length, comentarios: (p.comentarios || []).length, ubique: 0, blocos: 0 };
    blocosDe(p).forEach(function(x){
      r.blocos++;
      if(x.b.tipo === 'text') r.textos++;
      if(x.b.tipo === 'lang_exercise'){
        r.treinos++;
        ((x.b.conteudo && x.b.conteudo.itens) || []).forEach(function(it){ r.itens++; if(it.regra) r.comRegra++; });
      }
    });
    ((p.ubique && p.ubique.groups) || []).forEach(function(g){ r.ubique += (g.questions || []).length; });
    return r;
  }

  // Cruza as questões do arquivo com as do Banco. itens = linhas de questoes.tf_items.
  function errosDasProvas(p, itens, subjectId){
    var erros = [], por = {};
    itens.forEach(function(it){ por[it.origin] = it; });
    codigosDe(p).forEach(function(c){
      var it = por[c];
      if(!it) erros.push('A questão ' + c + ' não está no Banco.');
      else if(String(it.subject_id) !== String(subjectId)) erros.push('A questão ' + c + ' está no Banco em outra matéria.');
    });
    (p.comentarios || []).forEach(function(c){
      var it = por[c.codigo]; if(!it) return;
      var m = RE_VEREDITO.exec(c.texto || ''); if(!m) return;
      var oficial = it.anulada ? 'Anulado' : (it.key === true ? 'Certo' : it.key === false ? 'Errado' : null);
      if(!oficial) erros.push('A questão ' + c.codigo + ' está sem gabarito no Banco.');
      else if(oficial !== m[1]) erros.push('Questão ' + c.codigo + ': o comentário diz ' + m[1] + ' e o gabarito do Banco é ' + oficial + '.');
    });
    return erros;
  }

  // Quais comentários gravar. Os que já existem ficam; o novo entra depois deles. O comentário antigo, guardado
  // no próprio item, é copiado para a lista antes do novo (senão deixaria de aparecer nas outras unidades).
  // Devolve { linhas: [...para inserir], usar: { itemId: idExistente } }.
  function planoDosComentarios(p, itens, existentes){
    var por = {}, linhas = [], usar = {};
    itens.forEach(function(it){ por[it.origin] = it; });
    (p.comentarios || []).forEach(function(c){
      var it = por[c.codigo], alvo = textoPuro(c.texto);
      var lista = existentes.filter(function(x){ return String(x.tf_item_id) === String(it.id); });
      var mesmo = lista.filter(function(x){ return textoPuro(x.text) === alvo; })[0];
      if(mesmo){ usar[String(it.id)] = mesmo.id; return; }
      var pos = lista.reduce(function(m, x){ return Math.max(m, Number(x.position) || 0); }, 0);
      if(!lista.length && String(it.comment || '').trim() && textoPuro(it.comment) !== alvo){
        linhas.push({ tf_item_id: it.id, text: it.comment, label: LEGADO, position: ++pos });
      }
      linhas.push({ tf_item_id: it.id, text: c.texto, label: c.codigo, position: ++pos });
    });
    return { linhas: linhas, usar: usar };
  }

  // Um grupo por questão do Banco (mesmo texto-base), na ordem em que ela aparece pela primeira vez.
  function gruposDeProva(codigos, itens, comentarioDe){
    var por = {}, out = [], porQ = {};
    itens.forEach(function(it){ por[it.origin] = it; });
    codigos.forEach(function(c){
      var it = por[c], g = porQ[it.question_id];
      if(!g){
        g = porQ[it.question_id] = { id: 'g' + (out.length + 1), bank_item_ids: [], bank_question_id: it.question_id, bank_item_comments: {} };
        out.push(g);
      }
      g.bank_item_ids.push(String(it.id));
      if(comentarioDe[String(it.id)] != null) g.bank_item_comments[String(it.id)] = comentarioDe[String(it.id)];
    });
    return out;
  }

  // Troca a marca do arquivo (@b1.2:p3) pelo bloco de verdade (7371:p3).
  function ligarRegras(conteudo, idDaChave){
    var c = clone(conteudo);
    (c.itens || []).forEach(function(it){
      if(!it.regra) return;
      var m = RE_REGRA.exec(it.regra);
      if(!m || idDaChave[m[1]] == null) throw new Error('Regra sem explicação: ' + it.regra);
      it.regra = idDaChave[m[1]] + ':' + m[2];
    });
    return c;
  }

  var puro = {
    lerPacote: lerPacote, errosDoPacote: errosDoPacote, resumo: resumo, errosDasProvas: errosDasProvas, planoDosComentarios: planoDosComentarios,
    gruposDeProva: gruposDeProva, ligarRegras: ligarRegras, igual: igual, norma: norma, textoPuro: textoPuro, codigosDe: codigosDe, blocosDe: blocosDe
  };

  // ═══ Banco ═══
  function esq(nome){ return raiz._sb.schema(nome); }
  function ponte(){ return raiz._ueImportacaoUnidade; }
  function ok(r, onde){
    if(!r || r.error) throw new Error('Não consegui ' + onde + ((r && r.error && r.error.message) ? ' (' + r.error.message + ')' : '') + '.');
    return r.data;
  }
  function partes(lista, n){ var out = []; for(var i = 0; i < lista.length; i += n) out.push(lista.slice(i, i + n)); return out; }
  async function lerEm(monta, coluna, valores, onde){
    var out = [];
    for(const parte of partes(valores, 50)) out = out.concat(ok(await monta().in(coluna, parte), onde) || []);
    return out;
  }
  // insere tudo num pedido só (o banco grava todas as linhas ou nenhuma)
  async function inserir(esquema, tabela, linhas, colunas, onde){
    if(!linhas.length) return [];
    var d = ok(await esq(esquema).from(tabela).insert(linhas).select(colunas), onde);
    if(!d || d.length !== linhas.length) throw new Error('Não consegui ' + onde + ': o banco devolveu ' + ((d && d.length) || 0) + ' de ' + linhas.length + '.');
    return d;
  }
  async function apagar(esquema, tabela, ids, onde){
    for(const parte of partes(ids, 50)){
      var d = ok(await esq(esquema).from(tabela).delete().in('id', parte).select('id'), onde);
      if(!d || d.length !== parte.length) throw new Error('Não consegui ' + onde + ': o banco apagou ' + ((d && d.length) || 0) + ' de ' + parte.length + '.');
    }
  }

  async function lerUnidade(unitId){
    var C = esq('conteudo');
    var u = ok(await C.from('units').select('id,title,status,course_chapter_id').eq('id', unitId).maybeSingle(), 'ler a unidade');
    if(!u) throw new Error('Não achei esta unidade no banco. Recarregue a página e tente de novo.');
    var cap = u.course_chapter_id == null ? null : ok(await C.from('course_chapters').select('id,title,module_id').eq('id', u.course_chapter_id).maybeSingle(), 'ler o capítulo');
    var mod = !cap ? null : ok(await C.from('modules').select('id,title,subject_id').eq('id', cap.module_id).maybeSingle(), 'ler o módulo');
    var mat = !mod ? null : ok(await C.from('subjects').select('*').eq('id', mod.subject_id).maybeSingle(), 'ler a matéria');
    var secoes = ok(await C.from('unit_sections').select('id,title,position').eq('unit_id', unitId).order('position').order('id'), 'ler as seções');
    var blocos = ok(await C.from('unit_blocks').select('id,type,title,section_id').eq('unit_id', unitId), 'ler os blocos');
    return { u: u, cap: cap, mod: mod, mat: mat, secoes: secoes || [], blocos: blocos || [] };
  }

  // Tudo o que precisa ser verdade antes de gravar. Lança { lista: [...] } com os motivos.
  function parar(lista){ var e = new Error(lista[0]); e.lista = lista; throw e; }
  async function conferir(p, unitId){
    var erros = errosDoPacote(p, ponte().tipos);
    if(erros.length) parar(erros);
    var un = await lerUnidade(unitId);
    if(un.u.status !== 'draft') erros.push('Esta unidade não está em rascunho. A importação só entra em unidade nova, em rascunho.');
    if(un.blocos.length) erros.push('Esta unidade já tem ' + plural(un.blocos.length, 'bloco', 'blocos') + '. A importação só entra em unidade vazia.');
    if(!un.mat) erros.push('Não achei a matéria desta unidade. Confira o capítulo dela em "propriedades", na lista de unidades.');
    if(erros.length) parar(erros);
    var nomeMat = un.mat.name || un.mat.title || '';
    if(norma(nomeMat) !== norma(p.materia)) erros.push('O arquivo é de ' + p.materia + ', e esta unidade é de ' + nomeMat + '.');
    if(norma(un.u.title) !== norma(p.titulo)) erros.push('O arquivo é da unidade "' + p.titulo + '", e a unidade aberta se chama "' + un.u.title + '". Se abriu a unidade certa, corrija o nome dela em "propriedades", na lista de unidades.');
    if(p.capitulo && norma(un.cap.title) !== norma(p.capitulo)) erros.push('O arquivo é do capítulo "' + p.capitulo + '", e esta unidade está no capítulo "' + un.cap.title + '".');
    if(p.modulo && norma(un.mod.title) !== norma(p.modulo)) erros.push('O arquivo é do módulo "' + p.modulo + '", e esta unidade está no módulo "' + un.mod.title + '".');
    if(erros.length) parar(erros);
    var subjectId = un.mat.id, cods = codigosDe(p);
    var itens = cods.length ? await lerEm(function(){ return esq('questoes').from('tf_items').select('id,origin,question_id,key,anulada,comment,subject_id'); }, 'origin', cods, 'procurar as questões no Banco') : [];
    erros = errosDasProvas(p, itens, subjectId);
    if(erros.length) parar(erros);
    var existentes = itens.length ? await lerEm(function(){ return esq('questoes').from('tf_item_comments').select('id,tf_item_id,text,position'); }, 'tf_item_id', itens.map(function(i){ return i.id; }), 'ler os comentários das questões') : [];
    var topicoId = null, jaLigada = false;
    if(p.edital && p.edital.topico){
      try{ topicoId = ponte().topicoDoEdital(p.edital.topico, subjectId); }
      catch(e){ parar(['Não achei o tópico ' + p.edital.topico + ' no edital desta matéria.']); }
      jaLigada = (ok(await esq('concursos').from('edital_topic_units').select('id').eq('unit_id', unitId).eq('topic_id', topicoId), 'ler o vínculo com o edital') || []).length > 0;
    }
    var ub = null;
    if(p.ubique && p.ubique.groups && p.ubique.groups.length){
      try{ ub = await ponte().ubiquePreparar(p.ubique, subjectId); }
      catch(e){ parar(e.lista || [e.message]); }
    }
    return { un: un, subjectId: subjectId, itens: itens, existentes: existentes, comentarios: planoDosComentarios(p, itens, existentes), topicoId: topicoId, jaLigada: jaLigada, ubique: ub };
  }

  // ═══ Registro neste navegador: o que a importação em curso está criando ═══
  function chaveReg(unitId){ return 'falcon_importar_unidade_' + unitId; }
  function guardar(reg){
    try{ raiz.localStorage.setItem(chaveReg(reg.unitId), JSON.stringify(reg)); }
    catch(e){ throw new Error('O navegador não deixou guardar o registro de segurança da importação. Libere espaço (ou saia da janela anônima) e tente de novo.'); }
  }
  function lerRegistro(unitId){ try{ return JSON.parse(raiz.localStorage.getItem(chaveReg(unitId)) || 'null'); }catch(_){ return null; } }
  function esquecer(unitId){ try{ raiz.localStorage.removeItem(chaveReg(unitId)); }catch(_){} }

  // ═══ Gravação ═══
  async function gravar(p, unitId, conf, diz){
    var antesC = conf.existentes.map(function(x){ return x.id; });
    var reg = {
      unitId: String(unitId), titulo: p.titulo, secoesAntes: conf.un.secoes.map(function(s){ return s.id; }),
      esperado: p.secoes.map(function(s){ return { titulo: s.titulo, blocos: s.blocos.map(function(b){ return b.tipo + '|' + (b.titulo || ''); }) }; }),
      comentarios: conf.comentarios.linhas.map(function(l){ return { tf_item_id: l.tf_item_id, text: l.text, label: l.label }; }),
      comentariosAntes: antesC, questoes: [], topicoId: conf.jaLigada ? null : conf.topicoId
    };
    guardar(reg);

    // 1. comentários das questões de prova
    var comentarioDe = Object.assign({}, conf.comentarios.usar);
    if(conf.comentarios.linhas.length){
      diz('Gravando os comentários das questões…');
      (await inserir('questoes', 'tf_item_comments', conf.comentarios.linhas, 'id,tf_item_id,label', 'gravar os comentários')).forEach(function(c){
        if(c.label !== LEGADO) comentarioDe[String(c.tf_item_id)] = c.id;
      });
    }
    // 2. questões Ubique (uma por vez; cada uma entra no registro antes de ser gravada)
    var gruposUb = [];
    if(conf.ubique){
      diz('Gravando as questões Ubique…');
      gruposUb = await ponte().ubiqueGravar(conf.ubique, conf.subjectId, function(criado){ reg.questoes.push(criado); guardar(reg); });
    }
    // 3. seções
    diz('Criando as seções…');
    var secs = await inserir('conteudo', 'unit_sections', p.secoes.map(function(s, i){ return { unit_id: unitId, title: s.titulo, position: i + 1 }; }), 'id,position', 'criar as seções');
    var secId = {}; secs.forEach(function(s){ secId[s.position - 1] = s.id; });
    // 4. textos primeiro: os treinos precisam do número que o banco dá a cada explicação
    diz('Gravando os textos…');
    var todos = blocosDe(p), idDaChave = {}, final = [];
    function linha(x, conteudo){ return { unit_id: unitId, section_id: secId[x.si], position: x.bi, type: x.b.tipo, title: x.b.titulo || '', content: conteudo }; }
    var textos = todos.filter(function(x){ return x.b.tipo === 'text'; });
    var lt = textos.map(function(x){ return linha(x, x.b.conteudo); });
    var rt = await inserir('conteudo', 'unit_blocks', lt, 'id,section_id,position', 'gravar os textos');
    function achar(lista, l){ return lista.filter(function(r){ return String(r.section_id) === String(l.section_id) && r.position === l.position; })[0]; }
    textos.forEach(function(x, i){ var r = achar(rt, lt[i]); if(x.b.chave) idDaChave[x.b.chave] = r.id; });
    final = final.concat(lt);
    // 5. treinos, questões, resumo e fórum
    diz('Gravando os treinos e as questões…');
    var lo = todos.filter(function(x){ return x.b.tipo !== 'text'; }).map(function(x){
      var b = x.b;
      if(b.provas) return linha(x, { groups: gruposDeProva(b.provas, conf.itens, comentarioDe), description: b.descricao || '' });
      if(b.ubique) return linha(x, { groups: gruposUb, description: b.descricao || '' });
      if(b.tipo === 'lang_exercise') return linha(x, ligarRegras(b.conteudo, idDaChave));
      return linha(x, b.conteudo);
    });
    await inserir('conteudo', 'unit_blocks', lo, 'id', 'gravar os treinos e as questões');
    final = final.concat(lo);
    // 6. edital
    if(reg.topicoId){
      diz('Ligando a unidade ao edital…');
      var v = await inserir('concursos', 'edital_topic_units', [{ topic_id: reg.topicoId, target_type: 'unit', target_id: String(unitId), unit_id: String(unitId) }], '*', 'ligar a unidade ao edital');
      if(raiz.UbiqueStore && raiz.UbiqueStore.edital_topic_units) raiz.UbiqueStore.edital_topic_units.add(v[0]);
    }
    // 7. confere no banco, bloco por bloco
    diz('Conferindo o que foi gravado…');
    var lidos = ok(await esq('conteudo').from('unit_blocks').select('section_id,position,type,title,content').eq('unit_id', unitId), 'reler a unidade');
    function divergiu(t){ reg.divergiu = true; guardar(reg); throw new Error(t); }   // entrou diferente: é para desfazer, nunca para concluir
    if(lidos.length !== final.length) divergiu('A conferência achou ' + lidos.length + ' blocos no lugar de ' + final.length + '.');
    final.forEach(function(l){
      var r = achar(lidos, l);
      if(!r || r.type !== l.type || r.title !== l.title || !igual(r.content, l.content)) divergiu('A conferência achou diferença no bloco "' + (l.title || l.type) + '".');
    });
    // 8. as seções vazias que já existiam saem ("Seção 1", que o editor cria sozinho)
    await tirarSecoesVazias(reg);
    esquecer(unitId);
  }

  async function tirarSecoesVazias(reg){
    if(!reg.secoesAntes.length) return;
    var C = esq('conteudo');
    var ainda = ok(await C.from('unit_sections').select('id').eq('unit_id', reg.unitId).in('id', reg.secoesAntes), 'ler as seções antigas') || [];
    if(!ainda.length) return;
    var ids = ainda.map(function(s){ return s.id; });
    var cheias = (ok(await C.from('unit_blocks').select('section_id').eq('unit_id', reg.unitId).in('section_id', ids), 'ler os blocos') || []).map(function(b){ return String(b.section_id); });
    var vazias = ids.filter(function(id){ return cheias.indexOf(String(id)) < 0; });
    if(vazias.length) await apagar('conteudo', 'unit_sections', vazias, 'tirar a seção vazia');
  }

  // Situação de uma importação que ficou no meio: 'completa', 'parcial' ou 'estranha' (há coisa que não é do arquivo).
  async function situacao(reg){
    var C = esq('conteudo');
    var antes = reg.secoesAntes.map(String);
    var secoes = (ok(await C.from('unit_sections').select('id,title,position').eq('unit_id', reg.unitId).order('position'), 'ler as seções') || []).filter(function(s){ return antes.indexOf(String(s.id)) < 0; });
    var ids = secoes.map(function(s){ return String(s.id); });
    var todos = ok(await C.from('unit_blocks').select('id,section_id,type,title').eq('unit_id', reg.unitId), 'ler os blocos') || [];
    var nossos = todos.filter(function(b){ return ids.indexOf(String(b.section_id)) >= 0; });
    var sobra = todos.length - nossos.length;
    var esperados = 0; reg.esperado.forEach(function(s){ esperados += s.blocos.length; });
    var estranha = sobra > 0 || secoes.some(function(s){
      var e = reg.esperado[s.position - 1];
      if(!e || e.titulo !== s.title) return true;
      var restam = e.blocos.slice();
      return nossos.filter(function(b){ return String(b.section_id) === String(s.id); }).some(function(b){
        var i = restam.indexOf(b.type + '|' + (b.title || ''));
        if(i < 0) return true;
        restam.splice(i, 1); return false;
      });
    });
    var ligada = true;
    if(reg.topicoId) ligada = (ok(await esq('concursos').from('edital_topic_units').select('id').eq('unit_id', reg.unitId).eq('topic_id', reg.topicoId), 'ler o vínculo com o edital') || []).length > 0;
    var completa = !estranha && !reg.divergiu && secoes.length === reg.esperado.length && nossos.length === esperados && ligada;
    return { tipo: estranha ? 'estranha' : completa ? 'completa' : 'parcial', secoes: secoes, blocos: nossos };
  }

  async function desfazer(reg, sit){
    if(sit.blocos.length) await apagar('conteudo', 'unit_blocks', sit.blocos.map(function(b){ return b.id; }), 'tirar os blocos');
    if(sit.secoes.length) await apagar('conteudo', 'unit_sections', sit.secoes.map(function(s){ return s.id; }), 'tirar as seções');
    if(reg.topicoId){
      var v = ok(await esq('concursos').from('edital_topic_units').select('id').eq('unit_id', reg.unitId).eq('topic_id', reg.topicoId), 'ler o vínculo com o edital') || [];
      if(v.length){
        await apagar('concursos', 'edital_topic_units', v.map(function(x){ return x.id; }), 'tirar o vínculo com o edital');
        if(raiz.UbiqueStore && raiz.UbiqueStore.edital_topic_units) v.forEach(function(x){ try{ raiz.UbiqueStore.edital_topic_units.remove(x.id); }catch(_){} });
      }
    }
    if(reg.comentarios.length){
      var antes = reg.comentariosAntes.map(String);
      var ha = await lerEm(function(){ return esq('questoes').from('tf_item_comments').select('id,tf_item_id,text,label'); }, 'tf_item_id',
        reg.comentarios.map(function(c){ return c.tf_item_id; }).filter(function(x, i, a){ return a.indexOf(x) === i; }), 'ler os comentários');
      var meus = ha.filter(function(h){
        return antes.indexOf(String(h.id)) < 0 && reg.comentarios.some(function(c){ return String(c.tf_item_id) === String(h.tf_item_id) && c.text === h.text && c.label === h.label; });
      });
      if(meus.length) await apagar('questoes', 'tf_item_comments', meus.map(function(m){ return m.id; }), 'tirar os comentários');
    }
    if(reg.questoes.length) await ponte().ubiqueDesfazer(reg.questoes);
    await alinharMemoria(reg.unitId);
    esquecer(reg.unitId);
  }

  // Fecha uma importação que parou no meio: conclui se já estava tudo gravado, desfaz se faltava algo.
  async function retomar(reg){
    var sit = await situacao(reg);
    if(sit.tipo === 'completa'){ await tirarSecoesVazias(reg); await alinharMemoria(reg.unitId); esquecer(reg.unitId); }
    else if(sit.tipo === 'parcial') await desfazer(reg, sit);
    return sit.tipo;
  }

  // O editor completa a tela com a memória do painel (UbiqueStore) quando o banco devolve a unidade vazia. Por isso ela
  // é posta igual ao banco depois de gravar e depois de desfazer: senão um bloco já apagado voltaria a aparecer.
  async function alinharMemoria(unitId){
    if(!raiz.UbiqueStore) return;
    for(const tabela of ['unit_sections', 'unit_blocks']){
      var loja = raiz.UbiqueStore[tabela]; if(!loja) continue;
      var linhas = ok(await esq('conteudo').from(tabela).select('*').eq('unit_id', unitId), 'reler a unidade') || [], vivos = {};
      linhas.forEach(function(l){ vivos[String(l.id)] = 1; if(loja.get(l.id)) loja.update(l.id, l); else loja.add(l); });
      loja.list().filter(function(x){ return String(x.unit_id) === String(unitId) && !vivos[String(x.id)]; }).forEach(function(x){ loja.remove(x.id); });
    }
  }

  // Depois de gravar: etiquetas do edital, listas do painel e índice do tutor. Falha aqui não perde nada do conteúdo.
  async function terminar(unitId){
    var avisos = [];
    try{ await alinharMemoria(unitId); }catch(e){ console.warn('[importar unidade] memória do painel', e); }
    try{ await ponte().atualizarPainel(); }catch(e){ console.warn('[importar unidade] listas do painel', e); }
    try{
      var r = await raiz._sb.functions.invoke('embed-unidades', { body: { unit_id: String(unitId) } });
      if(r && r.error) throw r.error;
    }catch(e){
      console.warn('[importar unidade] tutor', e);
      avisos.push('O tutor ainda não leu a unidade. Abra qualquer bloco de texto, clique em salvar e espere uns 10 segundos.');
    }
    return avisos;
  }

  // ═══ Tela ═══
  var emCurso = false, atual = null;       // atual = { unitId, pacote, conf }
  function h(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function el(id){ return raiz.document.getElementById(id); }
  function caixa(tipo, titulo, linhas){
    var ic = tipo === 'success' ? '<polyline points="20 6 9 17 4 12"/>' : '<circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="13"/><line x1="12" y1="16.5" x2="12" y2="16.5"/>';
    var corpo = linhas.length > 1 ? '<ul class="iu-lista">' + linhas.map(function(l){ return '<li>' + h(l) + '</li>'; }).join('') + '</ul>' : (linhas.length ? h(linhas[0]) : '');
    return '<div class="alert iu-caixa iu-' + tipo + '" role="status"><svg class="alert-icon" viewBox="0 0 24 24" aria-hidden="true">' + ic + '</svg><div class="alert-body"><div class="alert-title">' + h(titulo) + '</div>' + (corpo ? '<div class="alert-text">' + corpo + '</div>' : '') + '</div></div>';
  }
  function montar(){
    var m = el('importarUnidadeModal'); if(m) return m;
    m = raiz.document.createElement('div');
    m.className = 'modal-backdrop'; m.id = 'importarUnidadeModal';
    m.innerHTML = '<div class="modal iu-modal" role="dialog" aria-modal="true" aria-labelledby="iuTitulo">'
      + '<div class="modal-header"><div><span class="s-label" id="iuUnidade"></span><h2 id="iuTitulo">Importar unidade pronta</h2></div><button type="button" class="modal-close" id="iuX" aria-label="Fechar">×</button></div>'
      + '<div class="modal-body iu-corpo">'
      +   '<p class="s-body iu-dica">Escolha o arquivo desta unidade. O painel confere tudo e mostra o que vai entrar antes de gravar.</p>'
      +   '<div class="iu-arquivo"><button type="button" class="btn btn-ghost" id="iuEscolher">Escolher arquivo</button><span class="s-body" id="iuNome">Nenhum arquivo escolhido.</span><input type="file" id="iuFile" accept=".json,application/json" hidden></div>'
      +   '<div id="iuResultado" aria-live="polite"></div>'
      + '</div>'
      + '<div class="modal-footer"><div class="modal-actions"><button type="button" class="btn btn-ghost" id="iuFechar">Cancelar</button><button type="button" class="btn" id="iuImportar" disabled>Importar</button></div></div>'
      + '</div>';
    raiz.document.body.appendChild(m);
    el('iuX').onclick = el('iuFechar').onclick = fechar;
    el('iuEscolher').onclick = function(){ el('iuFile').click(); };
    el('iuFile').onchange = function(){ var f = this.files && this.files[0]; this.value = ''; if(f) receber(f); };
    el('iuImportar').onclick = importar;
    return m;
  }
  function travar(sim){
    emCurso = sim;
    ['iuX', 'iuFechar', 'iuEscolher'].forEach(function(id){ el(id).disabled = sim; });
    if(sim) el('iuImportar').disabled = true;
  }
  function fechar(){ if(emCurso) return; atual = null; el('importarUnidadeModal').classList.remove('active'); }
  function diz(t){ el('iuResultado').innerHTML = caixa('info', t, []); }

  function abrir(){
    var unitId = ponte().unidadeAberta(); if(!unitId) return;
    var m = montar();
    atual = { unitId: unitId };
    el('iuUnidade').textContent = ponte().nomeDaUnidade(unitId) || 'Unidade';
    el('iuNome').textContent = 'Nenhum arquivo escolhido.';
    el('iuResultado').innerHTML = '';
    el('iuImportar').disabled = true; el('iuImportar').hidden = false; el('iuEscolher').disabled = false;
    el('iuFechar').textContent = 'Cancelar';
    m.classList.add('active');
    el('iuEscolher').focus();
  }

  async function receber(file){
    if(emCurso || !atual) return;
    el('iuNome').textContent = file.name;
    travar(true); diz('Conferindo o arquivo…');
    try{
      if(file.size > 8 * 1024 * 1024) parar(['Este arquivo é grande demais para ser de uma unidade.']);
      var p = lerPacote(await file.text());
      var conf = await conferir(p, atual.unitId);
      atual.pacote = p; atual.conf = conf;
      mostrarResumo(p, conf);
      travar(false); el('iuImportar').disabled = false;
    }catch(e){
      atual.pacote = atual.conf = null;
      travar(false); el('iuImportar').disabled = true;
      el('iuResultado').innerHTML = caixa('error', 'Nada foi importado', (e.lista || [e.message]).slice(0, 12).concat(e.lista && e.lista.length > 12 ? ['E mais ' + (e.lista.length - 12) + '.'] : []));
    }
  }

  function mostrarResumo(p, conf){
    var r = resumo(p), linhas = [];
    linhas.push([plural(r.secoes, 'seção', 'seções'), p.secoes.map(function(s){ return s.titulo; }).join('; ')]);
    linhas.push([plural(r.textos, 'bloco de texto', 'blocos de texto'), 'Com negritos, tabelas e marcações em cores.']);
    if(r.treinos) linhas.push([plural(r.treinos, 'treino', 'treinos'), plural(r.itens, 'item', 'itens') + ', ' + (r.comRegra === r.itens ? 'todos' : r.comRegra) + ' com o atalho "Rever a regra".']);
    if(r.provas) linhas.push([plural(r.provas, 'questão de prova', 'questões de prova'), 'Todas achadas no Banco, com o gabarito conferido.']);
    if(r.comentarios){
      var ja = Object.keys(conf.comentarios.usar).length;
      linhas.push([plural(r.comentarios, 'comentário', 'comentários'), ja ? plural(ja, 'já está no Banco e será aproveitado.', 'já estão no Banco e serão aproveitados.') : 'Um para cada questão de prova. Os comentários que já existirem ficam como estão.']);
    }
    if(r.ubique) linhas.push([plural(r.ubique, 'questão Ubique', 'questões Ubique'), conf.ubique && conf.ubique.gemeas ? plural(conf.ubique.gemeas, 'grupo já está no Banco e será aproveitado.', 'grupos já estão no Banco e serão aproveitados.') : 'Entram no Banco e na unidade.']);
    if(conf.topicoId) linhas.push(['Edital', p.edital.topico + (p.edital.nome ? ' · ' + p.edital.nome : '') + (conf.jaLigada ? ' (já ligado)' : '')]);
    el('iuResultado').innerHTML = caixa('success', 'O arquivo está certo', ['Confira o que vai entrar em "' + conf.un.u.title + '" e clique em Importar.'])
      + '<table class="iu-tabela"><tbody>' + linhas.map(function(l){ return '<tr><th scope="row">' + h(l[0]) + '</th><td>' + h(l[1]) + '</td></tr>'; }).join('') + '</tbody></table>';
  }

  async function importar(){
    if(emCurso || !atual || !atual.pacote) return;
    var unitId = atual.unitId, p = atual.pacote;
    travar(true);
    try{
      diz('Conferindo de novo antes de gravar…');
      var conf = await conferir(p, unitId);         // o banco pode ter mudado desde a primeira conferência
      await gravar(p, unitId, conf, diz);
    }catch(e){
      console.error('[importar unidade]', e);
      await falhou(unitId, p, e);
      return;
    }
    await concluida(unitId, p);
  }
  async function concluida(unitId, p){
    diz('Unidade gravada. Atualizando o painel e o tutor…');
    var avisos = await terminar(unitId);
    var r = resumo(p);
    el('iuResultado').innerHTML = caixa(avisos.length ? 'warn' : 'success', 'Unidade importada, em rascunho',
      ['Entraram ' + emLista([plural(r.secoes, 'seção', 'seções'), r.treinos && plural(r.treinos, 'treino', 'treinos'), r.provas && plural(r.provas, 'questão de prova', 'questões de prova'), r.ubique && plural(r.ubique, 'questão Ubique', 'questões Ubique')].filter(Boolean)) + '. Abra a unidade como aluno e confira seção por seção.'].concat(avisos));
    travar(false);
    atual.pacote = atual.conf = null;
    el('iuImportar').hidden = true; el('iuEscolher').disabled = true; el('iuFechar').textContent = 'Fechar';
    await reabrir(unitId);
  }
  async function falhou(unitId, p, e){
    var reg = lerRegistro(unitId), motivo = (e.lista || [e.message]);
    if(reg){
      diz('Algo deu errado. Conferindo e desfazendo o que entrou…');
      try{
        var fim = await retomar(reg);
        if(fim === 'completa'){ await concluida(unitId, p); return; }   // só a resposta do banco tinha se perdido
        if(fim === 'estranha') throw new Error('a unidade tem conteúdo que não veio do arquivo');
      }catch(e2){
        console.error('[importar unidade] desfazer', e2);
        el('iuResultado').innerHTML = caixa('error', 'A importação parou no meio', motivo.concat(['Não consegui desfazer tudo agora (' + e2.message + '). Quando a conexão voltar, abra esta unidade de novo neste computador: o painel termina sozinho. Não monte nada à mão antes disso.']));
        travar(false); atual.pacote = atual.conf = null;
        return;
      }
    }
    el('iuResultado').innerHTML = caixa('error', 'Nada foi importado', motivo.concat(reg ? ['O que tinha entrado foi desfeito. Escolha o arquivo e tente de novo; se repetir, avise a coordenação.'] : []));
    travar(false); atual.pacote = atual.conf = null;
    if(reg) await reabrir(unitId);
  }
  async function reabrir(unitId){
    try{ if(String(ponte().unidadeAberta()) === String(unitId)) await ponte().reabrir(unitId); }
    catch(e){ console.warn('[importar unidade] reabrir', e); }
  }

  // Chamado pelo editor ao abrir uma unidade: termina uma importação que ficou no meio neste navegador.
  // Devolve true quando mexeu na unidade (o editor relê seções e blocos).
  async function aoAbrirEditor(unitId){
    if(emCurso) return false;
    var reg = lerRegistro(unitId); if(!reg) return false;
    function avisa(t, tipo){ if(typeof raiz.ueToast === 'function') raiz.ueToast(t, tipo); else raiz.alert(t); }
    try{
      var fim = await retomar(reg);
      if(fim === 'completa'){
        terminar(unitId);
        avisa('A importação desta unidade tinha terminado. Está tudo aqui.', 'success');
      } else if(fim === 'estranha'){
        avisa('Uma importação parou no meio, e a unidade tem conteúdo de outra origem. Não mexa nela e avise a coordenação.', 'error');
        return false;
      } else {
        avisa('Uma importação tinha parado no meio e foi desfeita. A unidade está vazia: pode importar de novo.', 'info');
      }
      return true;
    }catch(e){
      console.error('[importar unidade] retomada', e);
      avisa('Uma importação parou no meio e ainda não consegui terminar. Confira a internet e abra a unidade de novo.', 'error');
      return false;
    }
  }

  // Fechar a aba no meio da gravação: o navegador pergunta antes.
  if(raiz.addEventListener) raiz.addEventListener('beforeunload', function(e){ if(emCurso && atual && atual.pacote){ e.preventDefault(); e.returnValue = ''; } });

  raiz.ImportarUnidade = { abrir: abrir, aoAbrirEditor: aoAbrirEditor, _puro: puro, _teste: { conferir: conferir, gravar: gravar, retomar: retomar, lerRegistro: lerRegistro } };
})(typeof window !== 'undefined' ? window : globalThis);
