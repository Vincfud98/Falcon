/* Falcon · Plano de estudos · os planos de exemplo (12/12/2026). Pessoas inventadas, as da maquete aprovada, cada uma com uma
   realidade, para a equipe mostrar o plano sem usar o de um aluno. Só a equipe abre: pela Sala da diretora (aba Exemplos,
   plano-equipe.js) ou no app inteiro (index.html, PlanoPorta: #/plano?exemplo=ana). Nada disto vai para o banco: o que se
   mexe fica na memória da página e some ao recarregar; não entra na lista de pedidos, nas estatísticas nem manda aviso.
   As datas andam com o dia de hoje (de 7 em 7 dias, para a semana da pessoa cair igual): o passado de cada uma é vivido
   aqui, dia a dia, pelo mesmo cálculo do aluno. Vem depois das outras telas. */
(function(){
  'use strict';
  const PE = window.PlanoPE, D = window.PlanoDados, M = PE.M, ST = PE.ST, esc = PE.esc;
  const clona = function(x){ return x == null ? x : JSON.parse(JSON.stringify(x)); };
  const soma = function(k, n){ return M.iso(M.soma(M.D(k), n)); };
  const ANDREA = 'Andrea Marinho', ANCORA = '2026-12-12';

  // o que muda de uma pessoa para a outra. ini = o primeiro dia de estudo (na semana da âncora); as outras datas são contadas
  // em dias a partir dele. vida: n = não deu · p = em parte · x = estudou a mais · s = ficou sem marcar (dia -1 = o último de estudo)
  const GENTE = {
    xico: { nome: 'Xico Andrade', sub: 'iniciante · trabalha · tem HB, HM e LP', ini: '2026-12-01', pedido: -4, liberado: -1, por: ANDREA,
      real: ['Começa do zero e estuda à noite e nos fins de semana', 'Três matérias pela Falcon, o resto por livros e cursos de fora', 'Economia com um pouco mais de peso, ajuste da diretora'],
      ajustes: { pesos: { ECO: 0.1 } }, nota: 'Economia ganhou um pouco mais de peso: você contou que tem medo da matéria.',
      vida: [{ d: 2, n: 'HM', obs: 'Cheguei tarde do laboratório, não deu para estudar História Mundial.' }, { d: 7, x: ['HM', 60, 'Reli o capítulo da Guerra Fria e fiz o resumo do Caderno'], obs: 'Rendeu mais do que eu esperava: adiantei uma hora de História Mundial.' }, { d: 8, p: ['HB', 30] }] },
    ana: { nome: 'Ana Ribeiro', sub: 'avançada · 3º CACD · Falcon completa', ini: '2026-11-23', pedido: -7, liberado: -4, por: ANDREA,
      real: ['Já foi à segunda fase: cada tema começa pelo diagnóstico', 'Na segunda temporada, com um passaporte já encerrado', 'Mudou de estratégia no meio do caminho, sem recomeçar'],
      antes: [{ n: 1, nome: 'Temporada 1', de: -231, ate: -9, estrategia: { modo: 'prazo', anos: 0.6, falcon: true, foco: 'tudo' }, rotulo: 'Com prazo de 7 meses · com a Falcon', resumo: { unidades: 48, capitulos: 95, itens: 5240 } }],
      virada: { d: 12, era: { planoModo: 'prazo', duracao: { anos: 1 } }, tipo: 'estrategia', titulo: 'Mudança de estratégia', txt: 'de "com prazo de 1 ano" para "sob medida"' },
      vida: [{ d: 10, n: 'DIR' }] },
    rui: { nome: 'Rui Costa', sub: 'sem a Falcon · cursos de fora · fez a prova sem estudar', ini: '2026-12-07', pedido: -12, por: null,
      real: ['Nenhuma matéria pela Falcon: cursos de fora e livros', 'Montou os próprios ciclos', 'Ninguém revisou em 7 dias úteis: o plano se liberou sozinho'],
      vida: [{ d: 2, p: ['HB', 60], obs: 'O estágio atrasou e comecei às 15h. Fiz só uma parte do Diagnóstico de HB.' }, { d: -1, s: 1 }] },
    lara: { nome: 'Lara Mendes', sub: 'Falcon completa · prazo de 2 anos · revisão semanal', ini: '2026-12-07', pedido: -13, por: null,
      real: ['Falcon completa e nunca fez a prova', 'Plano com prazo: tudo cabe em 2 anos', 'Uma revisão por semana, sem flashcards'], vida: [] },
    davi: { nome: 'Davi Nogueira', sub: 'sem a Falcon · prazo de 1 ano · pela estrutura', revisao: 3,
      real: ['Pedido esperando a diretora, para mostrar a revisão', 'Estuda por livros, na ordem da estrutura do edital', 'Plano com prazo de 1 ano'], vida: [] },
    nina: { nome: 'Nina Prado', sub: 'Falcon · só HB e HM · sob medida', ini: '2026-12-02', pedido: -4, liberado: -1, por: ANDREA,
      real: ['O plano só tem História do Brasil e História Mundial', 'Nenhum idioma nem outra matéria entra', 'Duas matérias pela Falcon, no ritmo dela'],
      nota: 'O plano ficou só com História do Brasil e História Mundial, como você pediu: as outras matérias e os idiomas não entram.', vida: [] }
  };
  const RESPOSTAS = {
    xico: {"metaAnos":3,"planoModo":"medida","materias":null,"temporadasPlano":{},"apresentacao":"Sou biólogo, trabalho das 9h às 18h num laboratório e moro com a minha namorada; não tenho filhos. Nunca estudei para o CACD e só li o edital uma vez. Consigo estudar à noite, depois das 19h30, e nos fins de semana de manhã. Tenho medo de Economia. Leio bem em inglês, meu espanhol é intermediário e francês eu não sei. Quero passar em uns três anos.","formacao":"bio","graduacao":"concluida","trabalho":"integral","filhos":0,"nivel":"nunca","provas":[],"idiomaProva":"ESP","niveis":{"ING":"avancado","FRA":"nenhum","ESP":"intermediario","LP":null},"semanaIni":1,"periodo":"noite","ciclosModo":"ubique","ciclosMeus":[],"feriadosModo":"alguns","feriadosEstuda":["Tiradentes","Corpus Christi","Finados"],"questoesPrep":"nao","tipoMaterial":"manuais","correcao":"nao","aquisicao":["pdf","biblioteca"],"abertos":{"texto":"Quero entender por onde começar: nunca estudei para concurso.","semana":"Às sextas eu chego mais cansado do laboratório."},"grade":["......eeeeee........................","......wwwwwwwwwwwwwwwwww...eeee.....","......wwwwwwwwwwwwwwwwww...eeee.....","......wwwwwwwwwwwwwwwwww...eeee.....","......wwwwwwwwwwwwwwwwww...eeee.....","......wwwwwwwwwwwwwwwwww...eeee.....",".....eeeeeeeeee....................."],"porDia":[1,1,1,1,1,1,2],"datas":[{"de":"2026-12-14","ate":"2026-12-14","nome":"Aniversário da irmã","anual":true},{"de":"2026-12-28","ate":"2027-01-03","nome":"Viagem de fim de ano"}],"feriados":true,"falcon":{"HB":true,"HM":true,"LP":true},"banco":true,"cursos":[],"livros":[],"material":"material de apoio","flash":"falcon","cartoes":35,"segCarta":60,"qAntes":false,"tecnicas":{"pomodoro":true},"discModo":"brainstorm","hoje":null,"modo":"ciclos","ritmo":{"par":15,"item":90,"disc":90},"teste":{"par":10,"seg":2400,"acertos":7},"redacao":{"feito":true,"niveis":{"LP":"intermediario","ING":"avancado","ESP":"intermediario"},"estrategia":"ambos"},"pausas":[],"moverExtra":{}},
    ana: {"planoModo":"medida","materias":null,"temporadasPlano":{},"temporadasFeitas":1,"apresentacao":"Sou economista e estou indo para o meu terceiro CACD; passei para a 2ª fase em 2025. Não trabalho, estudo de manhã até o começo da tarde, de segunda a sábado, e no domingo só reviso. Casada, sem filhos. Meu ponto fraco é Direito Internacional. Inglês avançado; vou de francês.","formacao":"eco","graduacao":"concluida","trabalho":"nao","filhos":0,"nivel":"segunda","provas":[{"ano":2024,"modo":"mat_pct","linhas":{"HB":{"a":52},"HM":{"a":60},"PI":{"a":50},"GEO":{"a":58},"ECO":{"a":80},"DIR":{"a":44},"DIP":{"a":40},"LP":{"a":66},"ING":{"a":75}}},{"ano":2025,"modo":"mat_pct","linhas":{"HB":{"a":64},"HM":{"a":71},"PI":{"a":58},"GEO":{"a":66},"ECO":{"a":86},"DIR":{"a":55},"DIP":{"a":49},"LP":{"a":73},"ING":{"a":82}}}],"idiomaProva":"FRA","niveis":{"ING":"avancado","FRA":"intermediario","ESP":"basico","LP":"avancado"},"semanaIni":1,"periodo":"manha","ciclosModo":"ubique","ciclosMeus":[],"feriadosModo":"sim","feriadosEstuda":[],"questoesPrep":"ambas","tipoMaterial":"academica","correcao":"sim","aquisicao":["fisico","kindle"],"abertos":{"historia":"Em 2025 errei muito em DIP: chutei em itens de tratados."},"grade":["......eeeeeeee......................","....eeeeeeeeeeee....................","....eeeeeeeeeeee....................","....eeeeeeeeeeee....................","....eeeeeeeeeeee....................","....eeeeeeeeeeee....................","....eeeeeeeeee......................"],"porDia":[1,3,3,3,3,3,3],"datas":[{"de":"2027-01-20","ate":"2027-01-20","nome":"Casamento da prima"}],"feriados":true,"falcon":{"HB":true,"HM":true,"PI":true,"GEO":true,"ECO":true,"DIR":true,"LP":true,"DIP":true},"banco":true,"cursos":[],"livros":[{"id":253},{"id":168}],"material":"material de apoio","flash":"falcon","cartoes":55,"segCarta":60,"qAntes":true,"tecnicas":{"cornell":true,"explicar":true,"caderno":true},"discModo":"redigir","hoje":{"grade":["......rrrrrrrr......................","....iiiiiicccccc....................","....ppppppdddddd....................","....iiiiiihhhhhh....................","....mmmmmmgggggg....................","....iiiiiillllll....................","....nnnnffffff......................"],"obj":true,"disc":true},"feitos":{"7.9":35,"7.11":30,"7.14":22,"1.6":35,"1.7":35,"5.2":18},"modo":"integrado","ritmo":{"par":22,"item":60,"disc":75},"teste":{"par":10,"seg":1620,"acertos":9},"redacao":{"feito":true,"niveis":{"LP":"avancado","ING":"avancado","FRA":"intermediario"},"estrategia":"melhor"},"pausas":[],"moverExtra":{}},
    rui: {"planoModo":"medida","materias":null,"temporadasPlano":{},"apresentacao":"Estou no último ano de Relações Internacionais e faço estágio de meio período de manhã. Fiz o CACD 2026 sem estudar, só para ver como era. Faço o extensivo do Clipping em História do Brasil e História Mundial e o curso de Economia do Gran; o resto eu estudo sozinho pelos livros. Uso o Anki todo dia. Tenho as tardes livres e o sábado; domingo é da família.","formacao":"ri","graduacao":"cursando","trabalho":"meio","filhos":0,"nivel":"semestudo","provas":[{"ano":2026,"modo":"mat_ce","linhas":{"HB":{"a":11,"b":8},"HM":{"a":12,"b":8},"PI":{"a":25,"b":12},"GEO":{"a":16,"b":12},"ECO":{"a":9,"b":8},"DIR":{"a":2,"b":2},"DIP":{"a":14,"b":10},"LP":{"a":14,"b":6},"ING":{"a":16,"b":5}}}],"idiomaProva":"ESP","niveis":{"ING":"intermediario","FRA":"nenhum","ESP":"basico","LP":null},"semanaIni":1,"periodo":"tarde","ciclosModo":"meus","cicloDur":{"1":{"n":12,"u":"meses"}},"ciclosMeus":[{"nome":"Ciclo 1 · as histórias","mats":["HB","HM","LP","ING","ESP"]},{"nome":"Ciclo 2 · o mundo de hoje","mats":["PI","GEO","ECO","LP","ING","ESP"]},{"nome":"Ciclo 3 · os direitos","mats":["DIR","DIP","LP","ING","ESP"]}],"feriadosModo":"nao","feriadosEstuda":[],"questoesPrep":"poucas","tipoMaterial":"ambos","correcao":"nao","aquisicao":["pdf","sebo"],"abertos":{"materiais":"O curso de Economia do Gran eu ainda não comecei."},"grade":["....................................","....wwwwwwww....eeeeee..............","....wwwwwwww....eeeeee..............","....wwwwwwww....eeeeee..............","....wwwwwwww....eeeeee..............","....wwwwwwww....eeeeee..............","......eeeeeeeeeeee.................."],"porDia":[0,2,2,2,2,2,2],"datas":[],"feriados":true,"falcon":{},"banco":false,"material":"material de apoio","cursos":[{"ref":"clip-ext","mats":["HB","HM"]},{"ref":"gran-cacd","mats":["ECO"]}],"livros":[{"id":127},{"id":253},{"id":74},{"livre":"Apostila de Geografia de um amigo","mats":["GEO"]}],"flash":"anki","cartoes":120,"segCarta":20,"qAntes":false,"tecnicas":{"mapas":true,"marcatexto":true},"discModo":"brainstorm","hoje":{"grade":["....................................","................hhhhhh..............","................mmmmmm..............","................hhhhhh..............","................cccccc..............","................mmmmmm..............","......hhhhhhrr......................"],"obj":true,"disc":false},"feitos":{},"modo":"ciclos","ritmo":{"par":18,"item":90,"disc":90},"teste":{"par":10,"seg":1980,"acertos":6},"redacao":null,"pausas":[],"moverExtra":{}},
    lara: {"planoModo":"prazo","duracao":{"anos":2},"materias":null,"temporadasPlano":{"2":{"modo":"prazo","anos":0.5,"falcon":true,"foco":"resultados"}},"apresentacao":"Sou advogada, tenho 27 anos e trabalho meio período, à tarde, num escritório. Nunca fiz o CACD. Quero ver o edital inteiro em dois anos, com a Falcon completa, e depois aprofundar onde eu for pior. Não me dou com flashcards: prefiro revisar tudo no fim de semana. Estudo de manhã, de segunda a sexta, e no sábado de manhã. Inglês avançado; vou de espanhol, que é intermediário.","formacao":"dir","graduacao":"concluida","trabalho":"meio","filhos":0,"nivel":"nunca","provas":[],"idiomaProva":"ESP","niveis":{"ING":"avancado","FRA":"nenhum","ESP":"intermediario","LP":null},"semanaIni":1,"periodo":"manha","ciclosModo":"ubique","ciclosMeus":[],"feriadosModo":"nao","feriadosEstuda":[],"questoesPrep":"poucas","tipoMaterial":"manuais","correcao":"nao","aquisicao":["fisico","pdf"],"abertos":{"texto":"Quero ver o edital inteiro em dois anos e, depois, aprofundar."},"grade":["....................................","....eeeeeeee...wwwwwwwwww...........","....eeeeeeee...wwwwwwwwww...........","....eeeeeeee...wwwwwwwwww...........","....eeeeeeee...wwwwwwwwww...........","....eeeeeeee...wwwwwwwwww...........","....eeeeeeee........................"],"porDia":[0,2,2,2,2,2,2],"datas":[{"de":"2027-07-12","ate":"2027-07-23","nome":"Férias com a família"}],"feriados":true,"falcon":{"HB":true,"HM":true,"PI":true,"GEO":true,"ECO":true,"DIR":true,"DIP":true,"LP":true},"banco":true,"cursos":[],"livros":[],"material":"material de apoio","flash":"nao","cartoes":0,"segCarta":60,"qAntes":false,"tecnicas":{"caderno":true,"cornell":true},"discModo":"brainstorm","hoje":null,"feitos":{},"modo":"ciclos","ritmo":{"par":20,"item":75,"disc":90},"teste":{"par":10,"seg":1800,"acertos":8},"redacao":null,"pausas":[],"moverExtra":{}},
    davi: {"planoModo":"prazo","duracao":{"anos":1},"materias":null,"temporadasPlano":{"2":{"modo":"medida","falcon":true,"foco":"tudo"}},"apresentacao":"Sou analista num ministério, trabalho das 8h às 17h e tenho uma filha pequena. Fiz a 1ª fase do CACD 2026 estudando e não passei. Faço um curso de fora em História do Brasil, História Mundial e Política Internacional, e estudo o resto pelos livros. Quero ver o edital inteiro em um ano, antes de decidir se assino a Falcon. Estudo cedo, das 6h às 8h, antes do trabalho, e no domingo de manhã; o sábado é da família.","formacao":"outra","graduacao":"concluida","trabalho":"integral","filhos":1,"nivel":"primeira","provas":[{"ano":2026,"modo":"mat_ce","linhas":{"HB":{"a":14,"b":7},"HM":{"a":13,"b":6},"PI":{"a":27,"b":10},"GEO":{"a":15,"b":9},"ECO":{"a":12,"b":7},"DIR":{"a":3,"b":1},"DIP":{"a":13,"b":9},"LP":{"a":17,"b":6},"ING":{"a":15,"b":6}}}],"idiomaProva":"FRA","niveis":{"ING":"intermediario","FRA":"basico","ESP":"nenhum","LP":null},"semanaIni":1,"periodo":"manha","ciclosModo":"ubique","ciclosMeus":[],"feriadosModo":"alguns","feriadosEstuda":["Carnaval"],"questoesPrep":"poucas","tipoMaterial":"ambos","correcao":"nao","aquisicao":["pdf","biblioteca"],"abertos":{"materiais":"O curso de fora cobre História do Brasil, História Mundial e Política Internacional; o resto eu estudo pelos livros."},"grade":["....eeeeeeee........................","eeeewwwwwwwwwwwwwwwwww..............","eeeewwwwwwwwwwwwwwwwww..............","eeeewwwwwwwwwwwwwwwwww..............","eeeewwwwwwwwwwwwwwwwww..............","eeeewwwwwwwwwwwwwwwwww..............","...................................."],"porDia":[2,1,1,1,1,1,0],"datas":[{"de":"2027-02-15","ate":"2027-02-19","nome":"Viagem a trabalho"}],"feriados":true,"falcon":{},"banco":false,"material":"material de apoio","cursos":[{"ref":"ideg-teo","mats":["HB","HM","PI"]}],"livros":[{"id":42},{"id":69},{"id":253},{"livre":"Gramática do cursinho de concursos","mats":["LP"]}],"flash":"anki","cartoes":60,"segCarta":20,"qAntes":false,"tecnicas":{"marcatexto":true},"discModo":"brainstorm","hoje":null,"feitos":{},"modo":"ciclos","ritmo":{"par":17,"item":90,"disc":90},"teste":{"par":10,"seg":2160,"acertos":6},"redacao":null,"pausas":[],"moverExtra":{}},
    nina: {"planoModo":"medida","materias":["HB","HM"],"temporadasPlano":{},"apresentacao":"Sou professora de História no ensino médio e já fiz dois CACDs. Nas outras matérias eu me viro bem; quero um plano só para História do Brasil e História Mundial, com a Falcon, no meu ritmo. Dou aula de manhã; estudo à tarde na segunda, na quarta e na sexta, e no sábado de manhã.","formacao":"his","graduacao":"concluida","trabalho":"meio","filhos":0,"nivel":"primeira","provas":[{"ano":2024,"modo":"mat_pct","linhas":{"HB":{"a":62},"HM":{"a":58},"PI":{"a":55},"GEO":{"a":60},"ECO":{"a":40},"DIR":{"a":45},"DIP":{"a":42},"LP":{"a":68},"ING":{"a":70}}},{"ano":2025,"modo":"mat_pct","linhas":{"HB":{"a":66},"HM":{"a":61},"PI":{"a":60},"GEO":{"a":64},"ECO":{"a":48},"DIR":{"a":52},"DIP":{"a":50},"LP":{"a":70},"ING":{"a":72}}}],"idiomaProva":"ESP","niveis":{"ING":"avancado","FRA":"nenhum","ESP":"avancado","LP":"avancado"},"semanaIni":1,"periodo":"tarde","ciclosModo":"ubique","ciclosMeus":[],"feriadosModo":"sim","feriadosEstuda":[],"questoesPrep":"ambas","tipoMaterial":"academica","correcao":"sim","aquisicao":["fisico"],"abertos":{"texto":"Só preciso de HB e HM: nas outras matérias eu já estou em dia."},"grade":["....................................","..wwwwwwwwwww...eeeeee..............","..wwwwwwwwwww.......................","..wwwwwwwwwww...eeeeee..............","..wwwwwwwwwww.......................","..wwwwwwwwwww...eeeeee..............","......eeeeee........................"],"porDia":[0,2,0,2,0,2,2],"datas":[],"feriados":true,"falcon":{"HB":true,"HM":true},"banco":true,"cursos":[],"livros":[{"id":168}],"material":"material de apoio","flash":"falcon","cartoes":40,"segCarta":45,"qAntes":true,"tecnicas":{"explicar":true,"caderno":true},"discModo":"redigir","hoje":null,"feitos":{},"modo":"ciclos","ritmo":{"par":21,"item":70,"disc":80},"teste":{"par":10,"seg":1680,"acertos":9},"redacao":null,"pausas":[],"moverExtra":{}}
  };

  // ── o passado, vivido dia a dia ──
  const fase = function(P, k){ return P.fases.filter(function(f){ return f.ini <= k && f.fim >= k; }).sort(function(x, y){ return (y.tipo === 'retafinal') - (x.tipo === 'retafinal'); })[0]; };
  const semLista = function(m){ delete m.it; return m; };
  // fecha de a.inicio até ontem: tudo feito, menos o que "vida" diz. Mexe em a.reg
  function vive(a, R){
    const hoje = PE.HOJE, ontem = soma(hoje, -1), fila = (R.vida || []).slice(), virada = R.virada ? soma(a.inicio, R.virada.d) : null, depois = {};
    const ult = function(){ for(let k = ontem; k >= a.inicio; k = soma(k, -1)){ const d = PE.diaDe(k, P); if(d && d.sessoes.length) return k; } return null; };
    let P = null, k = a.inicio;
    if(virada && virada <= hoje) Object.keys(R.virada.era).forEach(function(c){ depois[c] = a[c]; a[c] = R.virada.era[c]; });
    try {
      while(k < hoje){
        if(virada && k === virada){ a._epocas = [{ ate: soma(virada, -1), respostas: clona(R.virada.era) }]; Object.assign(a, depois); P = null; }
        if(!P){ PE.HOJE = k; PE.mexeuNoPassado(); PE.limpaCache(); P = PE.montarMeta(a); }
        const d = PE.diaDe(k, P); if(!d) break;
        const r = { marcas: {}, foto: null, obs: null, registrado: false, fechado: true }; let mexeu = false;
        const acha = function(sig){ return d.sessoes.filter(function(s){ return s.sig === sig && !s.extra && s.itens.length; })[0]; };
        // o que aconteceu neste dia: cada coisa espera o primeiro dia em que cabe
        const foi = {}; fila.slice().forEach(function(v){
          if(v.d < 0 ? k !== ult() : k < soma(a.inicio, v.d)) return;
          const s = v.s ? d.sessoes.filter(function(x){ return x.itens.length && !x.extra; })[0] : v.x ? d.sessoes[0] : acha(v.n || v.p[0]);
          if(!s || foi[s.ch] || (v.p && s.min <= v.p[1])) return;
          fila.splice(fila.indexOf(v), 1); mexeu = true;
          if(v.obs){ r.obs = v.obs; r.registrado = true; }
          if(v.x){ r.marcas['x|' + v.x[0] + k] = { e: 'x', sig: v.x[0], min: v.x[1], tg: v.x[1], desc: v.x[2], it: PE.itensAMais(a, v.x[0], v.x[1]) }; return; }
          foi[s.ch] = v.s ? 'nada' : semLista(v.n ? PE.marcaDe(s, 'n', null, true) : PE.marcaDe(s, 'p', { min: v.p[1], tg: v.p[1] }, true));
        });
        d.sessoes.forEach(function(s){ if(s.extra) return; const f = foi[s.ch]; if(f !== 'nada') r.marcas[s.ch] = f || semLista(PE.marcaDe(s, 'f', null, true)); });
        r.foto = clona(PE.fotoDoDia(d, fase(P, k), a, P)); a.reg[k] = r;
        if(mexeu) P = null;                        // saiu do combinado: o resto do plano se refaz, como na vida real
        k = soma(k, 1);
      }
    } finally { PE.HOJE = hoje; PE.mexeuNoPassado(); PE.limpaCache(); }
  }
  // o que a pessoa já respondeu na Falcon, pelas tarefas de questões que fez: o acerto segue as notas dela, com uma variação por tema
  function respondeu(a){
    const prova = (a.provas || []).slice(-1)[0], notas = (prova && (PE.calcProva(prova) || {}).notas) || {}, n = { un: {}, tema: {} };
    const acerto = function(sig, c){ let h = 0; String(c).split('').forEach(function(x){ h = (h * 31 + x.charCodeAt(0)) % 997; }); return Math.max(0.35, Math.min(0.94, ((notas[PE.SIG[sig] || sig] || 60) + 6 + h % 21 - 10) / 100)); };
    const soma2 = function(o, c, q, p){ const x = o[c] || [0, 0]; o[c] = [x[0] + q, Math.min(x[0] + q, x[1] + Math.round(q * p))]; };
    Object.keys(a.feitos || {}).forEach(function(c){ soma2(n.tema, c, a.feitos[c], acerto(D.MACRO_SIG && D.MACRO_SIG[c.split('.')[0]], c)); });
    if(!a.banco && !Object.keys(a.falcon || {}).some(function(s){ return a.falcon[s]; })) return n;
    const P = PE.montarMeta(a);
    P.dias.forEach(function(d){ if(d.data >= PE.HOJE) return; d.sessoes.forEach(function(s){ s.itens.forEach(function(i){
      const t = i.t, q = t.itens ? Math.round(t.itens * i.min / (t.min || 1)) : 0; if(!q || t.refaz || ['questoes', 'itens', 'diag'].indexOf(t.tipo) < 0) return;   // t.refaz: as mesmas questões, de novo
      const id = t.un ? D.UN_ID[t.sig + ' ' + t.un] || D.UN_ID[(PE.SIG[t.sig] || t.sig) + ' ' + t.un] : null, p = acerto(t.sig, t.macro || t.un);
      if(id) soma2(n.un, id, q, p); if(t.macro && (id || a.banco)) soma2(n.tema, t.macro, q, p);
    }); }); });
    return n;
  }
  // hoje a pessoa já abriu a primeira unidade do dia e ficou um tempo lá: a tarefa aparece marcada em parte, sozinha
  function comecouHoje(a){
    const d = PE.diaDe(PE.HOJE, PE.montarMeta(a)), f = {}; if(!d || !PE.valendo(a)) return f;
    d.sessoes.some(function(s){ return s.itens.some(function(i){
      const t = i.t, id = t.un && ['leitura', 'aula'].indexOf(t.tipo) >= 0 ? D.UN_ID[t.sig + ' ' + t.un] || D.UN_ID[(PE.SIG[t.sig] || t.sig) + ' ' + t.un] : null;
      if(!id || !((D.AULAS_UN[t.sig + ' ' + t.un] || D.AULAS_UN[(PE.SIG[t.sig] || t.sig) + ' ' + t.un] || {}).url)) return false;
      f[PE.HOJE] = { un: {}, qu: {}, qt: {}, fl: [0, 0] }; f[PE.HOJE].un[id] = Math.max(5, Math.round(s.min * 0.4 / 5) * 5); return true;
    }); });
    return f;
  }

  // ── o pacote: o mesmo formato de aluno.plano_abrir() ──
  const PRONTO = {};
  function monta(k){
    const R = GENTE[k], anda = Math.floor(PE.difDias(ANCORA, PE.HOJE) / 7) * 7, hoje = PE.HOJE;
    const ini = R.revisao ? soma(hoje, -R.revisao) : soma(R.ini, anda), de = function(n){ return soma(ini, n); };
    const em = R.revisao ? ini : de(R.pedido), ate = PE.diasUteis(em, 7), lib = R.revisao ? null : R.liberado != null ? de(R.liberado) : soma(ate, 1);
    const resp = Object.assign(clona(RESPOSTAS[k]), { inicio: ini, comecou: ini });
    if(R.antes) resp.temporadasAnteriores = R.antes.map(function(t){ const x = Object.assign({}, t, { ini: de(t.de), fim: de(t.ate), exemplo: true }); delete x.de; delete x.ate; return x; });
    const ajustes = Object.assign({}, clona(R.ajustes)); if(R.nota) ajustes.textos = [{ em: lib, por: R.por, t: R.nota }];
    const aj = ajustes.pesos || {};
    // a pessoa como o cálculo vê, com o passado por viver
    const antes = PE.PERSONAS, quem = ST.persona;
    const a = Object.assign(PE.pessoaNova(), clona(resp), { nome: R.nome, pedido: { status: R.revisao ? 'revisao' : 'liberado' }, ajusteDir: clona(aj), manutencao: {}, naoDeu: {}, extras: {}, emParte: {}, adiantadas: {}, reg: {}, mudancas: [], _epocas: null, fotos: {} });
    let dias, feito, numeros;
    PE.PERSONAS = { eu: a }; ST.persona = 'eu';
    try { vive(a, R); numeros = respondeu(a); feito = comecouHoje(a); dias = Object.keys(a.reg).sort().map(function(d){ return Object.assign({ dia: d }, a.reg[d]); }); }
    finally { PE.PERSONAS = antes; ST.persona = quem; PE.mexeuNoPassado(); PE.limpaCache(); }
    const v = R.virada;
    return { hoje: hoje, conta: { id: 'exemplo:' + k, nome: R.nome, foto: '' }, flash: resp.flash === 'falcon' ? resp.cartoes : null, feito: feito, numeros: numeros, notas: [], etiquetas: [], dias: dias,
      plano: { id: 'exemplo:' + k, temporada: (resp.temporadasAnteriores || []).length + 1, nome: null, situacao: R.revisao ? 'revisao' : 'liberado', passo: null, versao: 1, respostas: resp, epocas: a._epocas || [],
        mudancas: v && de(v.d) <= hoje ? [{ em: de(v.d), tipo: v.tipo, titulo: v.titulo, txt: v.txt, exemplo: true }] : [], ajustes: ajustes, enviado_em: em, liberar_em: ate, liberado_em: lib, liberado_por: R.revisao ? null : R.por, resumo: {} } };
  }
  const chave = function(id){ return String(id || '').replace(/^exemplo:/, ''); };
  const abre = function(id){ const k = chave(id); if(!GENTE[k]) throw Object.assign(new Error('não existe este plano de exemplo'), { code: 'P0002' }); return PRONTO[k] = PRONTO[k] || monta(k); };
  const nota = function(p, t){ t = String(t || '').trim(); if(t) p.ajustes.textos = (p.ajustes.textos || []).concat([{ em: PE.HOJE, por: ANDREA, t: t }]); };
  PE.EXEMPLOS = {
    lista: Object.keys(GENTE).map(function(k){ return { k: k, id: 'exemplo:' + k, nome: GENTE[k].nome, sub: GENTE[k].sub, real: GENTE[k].real, revisao: !!GENTE[k].revisao }; }),
    eh: function(id){ return String(id || '').indexOf('exemplo:') === 0; },
    abre: abre,
    // o que a Sala faz com um pedido (SQL 226), só na memória
    ajustar: function(id, m){
      const p = abre(id).plano;
      ['pesos', 'manutencao', 'pesoCai'].forEach(function(c){ if(m[c]) p.ajustes[c] = clona(m[c]); });
      if(m.respostas) Object.assign(p.respostas, clona(m.respostas));
      if('blocos' in m){ if(m.blocos) p.respostas.blocos = clona(m.blocos); else delete p.respostas.blocos; p.respostas.grade = clona(m.grade); p.mudancas = p.mudancas.filter(function(x){ return !(x.em === PE.HOJE && x.tipo === 'semana'); }).concat(m.mudanca_semana ? [clona(m.mudanca_semana)] : []); }
      if(m.mudanca) p.mudancas = p.mudancas.filter(function(x){ return !(x.em === m.mudanca.em && x.tipo === m.mudanca.tipo); }).concat([clona(m.mudanca)]);
      if(m.resumo) p.resumo = clona(m.resumo);
      nota(p, m.nota); p.versao++; return clona(p);
    },
    liberar: function(id, n){ const p = abre(id).plano; delete p.ajustes.reaberto_em; delete p.ajustes.nota; p.situacao = 'liberado'; p.liberado_em = PE.HOJE; p.liberado_por = ANDREA; nota(p, n); return clona(p); },
    reabrir: function(id, n){ const p = abre(id).plano; p.situacao = 'rascunho'; p.liberar_em = null; p.ajustes.reaberto_em = PE.HOJE; p.ajustes.nota = n; return clona(p); }
  };

  // ── a faixa do app: de quem é o plano que está na tela, a troca de pessoa e a volta ──
  PE.faixaExemplo = function(k, troca, volta){
    let f = document.getElementById('peExemplo');
    if(!f){ const top = document.querySelector('header.topbar'); if(!top) return; f = document.createElement('div'); f.id = 'peExemplo'; f.className = 'pe-exemplo pe-flutua'; top.after(f); }
    f.innerHTML = '<span class="s-label">Plano de exemplo</span><select class="pe-in" aria-label="De quem é o plano na tela">' + PE.EXEMPLOS.lista.map(function(p){ return '<option value="' + p.k + '"' + (p.k === k ? ' selected' : '') + '>' + esc(p.nome) + '</option>'; }).join('') + '</select>' +
      '<span class="pe-exemplo-t">' + esc(GENTE[k].sub) + '. Pessoa inventada: nada do que você mexer fica gravado. O resto do app é o da sua conta.</span><button type="button" class="btn-ghost pe-sm">Voltar ao meu plano</button>';
    f.querySelector('select').onchange = function(){ troca(this.value); };
    f.querySelector('button').onclick = volta;
  };
})();
