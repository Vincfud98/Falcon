/* Falcon · Plano de estudos · os textos do PDF (etapa 5, 12/12/2026). Fontes: o método do Marcílio Falcão; o plano da Andrea
   (a estrutura e o jeito de falar); o edital do CACD 2026 (Cebraspe, DOU de 29/01/2026); o Guia dos Aprovados em uso (guia.js; não é
   dado oficial); e o texto aprovado sobre flashcards. Marcadores trocados por plano/pdf.js: {nome} primeiro nome; {horas} horas por
   semana; {fim} mês e ano do fim; {revisao} a frase da revisão; {naoPassei} o que o guia diz da 2ª fase. */
window.PlanoPdfTextos = {

  // ── fontes que o PDF cita (links) ──
  fontes: {
    edital: 'https://cdn.cebraspe.org.br/concursos/IRBR_26_DIPLOMACIA/arquivos/7FA89C5320E2811FDD1A8276DD6526120704864996EA8C6DED7A6DDB5D0987D7.pdf',
    resultado: 'https://cdn.cebraspe.org.br/concursos/IRBR_26_DIPLOMACIA/arquivos/1AAD1D6CB6DCB7200A96F8B863FC6F7E3E497E46B7C6B3B56C70C530ECAAF24A.pdf',
    evento: 'https://apis.cebraspe.org.br/cebraspe/eventos/irbr_26_diplomacia',
    anki: 'https://docs.ankiweb.net/studying.html#falling-behind',
    dunlosky: 'https://doi.org/10.1177/1529100612453266'
  },

  // ── o edital de 2026 (dados oficiais). itens = 1ª fase (TPS, 240 itens, contados nos cadernos de 2026);
  // pontos = 2ª fase (8 provas de 100). O peso de cada matéria no plano é a média da parte dela nas duas fases.
  edital: {
    ano: 2026,
    itensTotal: 240, corte: '192,5', minimo: 120, erro: '0,25',
    pontosTotal: 800, minimo2: 480,
    itens: { LP: 40, HB: 30, HM: 25, GEO: 25, ING: 30, PI: 40, ECO: 25, DIR: 25, ESP: 0 },
    pontos: { LP: 100, HB: 100, HM: 0, GEO: 100, ING: 100, PI: 100, ECO: 100, DIR: 100, ESP: 100 },
    prova2: {
      LP: 'redação (70 pontos) e resumo (30)',
      ING: 'redação (70 pontos) e versão para o inglês (30)',
      HB: 'quatro questões discursivas: duas de 30 pontos e duas de 20',
      PI: 'quatro questões discursivas: duas de 30 pontos e duas de 20',
      GEO: 'quatro questões discursivas: duas de 30 pontos e duas de 20',
      ECO: 'quatro questões discursivas: duas de 30 pontos e duas de 20',
      DIR: 'quatro questões discursivas (duas de 30 pontos e duas de 20), de Direito Interno e de Direito Internacional',
      ESP: 'resumo (50 pontos) e versão (50), no idioma que você escolhe na inscrição: espanhol ou francês',
      HM: null
    },
    desempate: ['LP', 'PI', 'HB']
  },

  // ── carta de boas-vindas (assinada pela diretora pedagógica; texto provisório: a Andrea revisa) ──
  carta: [
    '{nome}, que bom ter você aqui.',
    'Este é o seu plano de estudos para o CACD. Ele nasceu do que você nos contou no formulário: o seu tempo, a sua semana, o que você já estudou, o que você tem em mãos e o que preocupa você. {revisao} É por isso que ele não é igual ao de mais ninguém.',
    'O plano segue o método que o diplomata Marcílio Falcão ensina há anos aos alunos do Grupo Ubique: poucas matérias por vez, cada uma dividida em blocos com prazo, revisão no fim de cada bloco e de cada {parte}, escrita desde o primeiro mês e idiomas toda semana, em blocos de cerca de 1 hora, com o contato de todo dia nos flashcards. Não é uma lista de leituras: é o mapa do que fazer, como fazer e quando fazer.',
    'Uma coisa importante antes de começar: o plano anda pelos dias em que você estuda, não pelo calendário. Se uma semana for difícil, nada se perde. As tarefas esperam por você, e as datas se refazem sozinhas. O que pedimos é constância, não perfeição.',
    'Nas próximas páginas eu explico como ler o plano, por que ele foi montado deste jeito e o que fazer quando algo sair do previsto. Leia com calma uma vez. Depois, o seu dia a dia fica na Falcon, na página Rotina, e este documento vira o seu guia de consulta.',
    'Sempre que quiser conversar sobre o plano, é só marcar um horário comigo. Conte comigo nesse caminho.'
  ],
  assinatura: { nome: 'Andrea Marinho', cargo: 'Diretora pedagógica · Ubique CACD' },
  // a frase {revisao} da carta, conforme o pedido do plano (pedido.status e pedido.por)
  cartaRevisao: {
    andrea: 'Li cada resposta antes de liberar o plano.',
    equipe: 'A nossa equipe leu cada resposta antes de liberar o plano.',
    rascunho: 'Quando você pedir o plano, cada resposta é lida antes de ele ser liberado: esta é uma prévia, e algumas coisas ainda podem mudar.',
    auto: 'O plano foi liberado automaticamente, depois de conferido pelo sistema; se quiser, eu o reviso com você.',
    revisao: 'Estou lendo cada resposta antes de liberar o plano: esta é a primeira versão, e algumas coisas ainda podem mudar.'
  },
  video: 'No seu plano na Falcon, este quadro é o vídeo de boas-vindas da Andrea: ela explica o plano em poucos minutos.',

  // ── como ler este plano ──
  comoLer: {
    intro: 'O plano tem três partes. Você não precisa decorar nada: a Falcon mostra, todo dia, o que fazer.',
    partes: [
      ['O porquê', 'As primeiras páginas explicam as escolhas: o que você nos contou, o tempo que a preparação costuma levar, o que você vai conseguir com este plano, a diferença entre estudar bem e estar competitivo, e o método.'],
      ['O mapa', 'Depois vêm {asPartes}; a ordem das atividades no dia; o peso de cada matéria na prova; uma ficha por matéria e, ao lado delas, o período de estudo, com as datas de cada módulo, capítulo e unidade; e o cronograma num gráfico só.'],
      ['O dia a dia', 'Por fim, a rotina das próximas duas semanas, dia por dia, com o horário de cada tarefa; as revisões; as técnicas que você escolheu; e o que fazer quando a vida acontece.']
    ],
    regras: [
      'As datas são uma projeção, não um prazo. Elas mostram quando cada coisa acontece se você cumprir os seus dias de estudo. Se um dia não der, o plano empurra o resto e mostra as datas novas.',
      'Cada tarefa tem um tempo e um lugar: a unidade, o trecho, as questões. Quando terminar, marque. Se fizer só uma parte, marque "Feito em parte"; se não der, marque "Não deu". O plano se ajusta.',
      'Os números deste documento vêm do mesmo cálculo das telas da Falcon. Se você mudar a sua semana, as datas, os materiais ou o ritmo, gere o PDF de novo.'
    ]
  },

  // ── o tempo médio de aprovação (Guia dos Aprovados; não é dado oficial): os números e as frases com eles vêm do guia em uso
  // (plano/guia.js, PE.GUIA.frases), que a equipe troca no painel; aqui fica só o que não depende do ano ──
  tempo: {
    titulo: 'Quanto tempo leva',
    calma: [
      'Quem já chega com os idiomas, com leitura e escrita treinadas ou com familiaridade com as matérias encurta esse caminho. E quem começa do zero também tem uma vantagem real: não carrega vícios de estudo, não precisa desaprender nada e pode fazer certo desde o primeiro dia.',
      'O plano não promete prazo. Ele mostra onde você está e quanto o seu ritmo projeta. A cada {trecho}, com os seus dados de verdade, a projeção fica mais precisa.'
    ],
    mitosAbre: 'Os próprios aprovados listaram, no guia, os mitos que atrapalharam:',
    viradaAbre: 'E o que mais citaram como ponto de virada', viradaFlash: 'O plano já começa com os dois.'
  },

  // ── você entre os aprovados (etapa 6): a pessoa nos gráficos do guia em uso ──
  aprovados: {
    rot: 'Quem passou', titulo: 'Você entre os aprovados',
    abre: 'Cada pessoa fez o seu caminho, e o seu também cabe aqui. O que é seu está marcado.'
  },

  // ── bom aluno × CACDista competitivo (método do Marcílio; R24, R48, R52, R55, R58, R62, R69, R70) ──
  bomAluno: {
    titulo: 'Bom aluno e candidato competitivo',
    abre: 'Quase todo mundo que chega ao CACD foi bom aluno: tirava boas notas, lia muito, gostava de aprender. Isso ajuda, mas não basta. A prova não premia quem sabe mais sobre os temas de que gosta; premia quem acerta os itens e escreve bem sobre todos os temas do edital, no tempo da prova. O Marcílio resume assim: estar avançado é outra forma de dizer estar competitivo.',
    linhas: [
      ['Lê muito, grifa e segue para o próximo capítulo.', 'Termina cada aula ou leitura com algo escrito por ele: o caderno é a matéria-prima de toda revisão.'],
      ['Revisa relendo.', 'Revisa reconstruindo de memória, numa folha em branco, e só depois confere no caderno.'],
      ['Quer dominar uma matéria antes de passar para a próxima.', 'Busca equilíbrio: ter 70% em todas as matérias vale mais que 100% em algumas e 30% em outras.'],
      ['Estuda o que acha mais interessante.', 'Treina o que a prova cobra, no formato da prova: itens de certo ou errado, discursivas, redação, resumo e versão.'],
      ['Deixa a escrita para depois de passar na 1ª fase.', 'Escreve desde o primeiro mês: no começo, o próprio caderno; depois, discursivas inteiras.'],
      ['Estuda idioma quando sobra tempo.', 'Estuda idioma toda semana, em blocos de cerca de 1 hora, escrevendo, e revê o vocabulário todo dia nos flashcards: a prova cobra escrita, não conversa.'],
      ['Faz provas antigas inteiras logo no começo, para "ver como está".', 'Usa as provas antigas no momento certo: por tema, durante o estudo; inteiras, como simulado, perto da prova.'],
      ['Conta as horas que passou sentado.', 'Conta o que cumpriu e o que acertou, e protege o sono, porque é dormindo que a memória se organiza.']
    ],
    fecha: 'Ser bom aluno é um ótimo ponto de partida. O plano existe para fazer essas trocas, uma de cada vez. Cada página daqui em diante é uma delas.'
  },

  // ── método × técnica (anotações da reunião; Volume III, 2.1 e 2.2) ──
  metodo: {
    titulo: 'Método e técnica',
    abre: 'Duas palavras que se confundem. Método é o caminho inteiro: o que você estuda, em que ordem e como confere que aprendeu. Técnica é a ferramenta que você usa no caminho. As técnicas não são um fim em si: servem ao método e podem mudar com o tempo.',
    falcon: ['Unidades da Falcon', 'Aula e texto de cada tema, na ordem do edital, com o Caderno ao lado.', 'Questões do Banco', 'Os itens de prova de cada tema, logo depois de estudá-lo, para fixar e para achar as lacunas.', 'Simulados', 'Provas inteiras, no horário da prova, na reta final.'],
    fora: ['Cursos e livros', 'O curso que você já tem e os livros, na ordem dos capítulos da estrutura curricular da Falcon.', 'Textos seus', 'O caderno de cada matéria, escrito por você a partir de cada aula ou leitura.', 'Questões', 'Os itens de prova dos tópicos do edital de cada capítulo, depois de estudá-lo; provas inteiras só perto da prova.'],
    tecnicasAbre: 'Duas técnicas são a base para todo mundo: o caderno (o seu texto para cada tópico do edital) e os flashcards (para o detalhe que a prova objetiva cobra). As outras você escolheu no formulário; a explicação de cada uma está na página das técnicas.',
    regra: 'Não use todas ao mesmo tempo. Quando você está começando, as mais simples funcionam melhor, e não vale gastar mais tempo aprendendo ferramentas do que estudando.'
  },

  // as palavras que mudam com o jeito do plano: {parte}, {trecho}… nos textos deste arquivo (PE.PDF_TXT troca)
  jeito: {
    ciclos: { parte: 'ciclo', trecho: 'ciclo', asPartes: 'os ciclos e, logo em seguida, a sua semana em cada um', AsPartes: 'Os ciclos', revParte: 'A revisão do ciclo: alguns dias só de revisão e questões, sem leituras novas.', oQueTroca: 'a duração de um ciclo', outra: 'um ciclo novo' },
    sequencia: { parte: 'matéria', trecho: 'etapa', asPartes: 'a fila das matérias, em etapas, e, logo em seguida, a sua semana em cada uma', AsPartes: 'As etapas', revParte: 'A revisão da matéria que acabou: alguns dias para reconstruir de memória e refazer questões. Depois, ela volta toda semana, numa revisão curta, em rodízio com as outras que já terminaram.', oQueTroca: 'a fila das matérias', outra: 'a próxima matéria' }
  },

  // ── por que ciclos (R7, R8, R12-R17, R44; plano da Andrea) ──
  ciclos: {
    titulo: 'Por que ciclos',
    ubique: [
      'O seu plano segue o Ciclo Ubique, a recomendação do diplomata Marcílio Falcão para quem está começando e para quem tem poucas horas por dia: em vez de estudar todas as matérias ao mesmo tempo, você estuda poucas por vez, a fundo.',
      'Com dez matérias na mesma semana, cada uma anda quase nada e a sensação é de não sair do lugar. Com três ou quatro, você termina blocos inteiros, vê o progresso e consegue revisar o que estudou antes de seguir.',
      'A ordem também tem razão de ser. O primeiro ciclo começa pelas duas Histórias e pela Gramática, que pedem muita leitura e dão base para o resto. O segundo traz o mundo de hoje: Geografia, Política Internacional, Direito Interno e as leituras brasileiras. O terceiro fecha com Economia, Direito Internacional e a redação em Português, com menos matérias, para sobrar tempo de revisão.',
      'Português, Inglês e o seu terceiro idioma ficam em todos os ciclos, até o fim. Idioma não se estuda em bloco: se aprende um pouco todo dia.'
    ],
    meus: [
      'Você montou os seus próprios ciclos no formulário, e o plano respeitou a sua escolha: as matérias e a ordem são as suas.',
      'O método continua o mesmo: poucas matérias por vez, blocos com prazo, revisão no fim de cada bloco e de cada ciclo. Se quiser uma segunda opinião sobre os seus ciclos, marque um horário com a diretora pedagógica.'
    ],
    integrado: [
      'O seu plano é integrado: todas as matérias andam juntas, alternando na semana. O Marcílio recomenda esse formato para quem já percorreu o edital pelo menos uma vez e tem muitas horas por dia (ele fala em mais de seis).',
      'A vantagem é não deixar nenhuma matéria parada por meses. O cuidado é não deixar nenhuma andar devagar demais: por isso cada matéria tem a sua cota de horas na semana, conforme o peso dela na prova e o seu desempenho nas provas que você já fez.'
    ],
    tituloSeq: 'Por que em sequência',
    sequencia: [
      'O seu plano anda em sequência: {n} matérias por vez, em fila. Quando uma termina, ela é revisada e a próxima da fila entra no lugar, sem esperar as outras.',
      'É o mesmo princípio dos ciclos, o de estudar poucas matérias por vez, a fundo, com um passo mais contínuo: cada matéria leva o tempo de que precisa, e o fim de cada uma abre espaço para a seguinte.',
      'A ordem da fila é a que está no seu formulário; a sugerida começa pelas duas Histórias, que pedem muita leitura e dão base para o resto. Se quiser mudar a ordem ou quantas andam juntas, use o botão "Ajustar o plano", em Meu plano.',
      'Português, Inglês e o seu terceiro idioma andam em paralelo, ao lado da fila. Idioma não se estuda em bloco: se aprende um pouco todo dia.'
    ],
    revisaoSeq: 'Cada matéria termina com a revisão dela: reconstruir de memória, refazer os itens errados e fechar o que ficou pendente. Depois disso ela não some: as que já terminaram voltam toda semana, numa revisão curta, em rodízio. No fim vem a revisão geral, com a revisão dirigida de todas as matérias e um simulado por semana; as duas últimas da fila vão direto para ela.',
    revisao: 'Entre um ciclo e outro há uma revisão do ciclo: alguns dias só para revisar o que foi estudado, fechar pendências e fazer questões. Não é hora de leituras novas. No fim vem a revisão geral, com a revisão dirigida de todas as matérias e um simulado por semana.',
    objetivos: {
      1: 'Formar a base: as duas Histórias e a Gramática, que pedem muita leitura e sustentam o resto.',
      2: 'O mundo de hoje: Geografia, Política Internacional, Direito Interno e as leituras brasileiras.',
      3: 'Fechar o edital com Economia, Direito Internacional e a redação, com menos matérias para sobrar tempo de revisão.',
      4: 'A revisão geral: revisão dirigida de todas as matérias, discursivas inteiras e um simulado por semana.',
      sequencia: 'Poucas matérias por vez, em fila: a que termina é revisada e dá lugar à próxima.',
      integrado: 'Todas as matérias juntas, alternando na semana, cada uma com a sua cota de horas.',
      revisao: 'Revisar o ciclo: reconstruir de memória, refazer os itens errados e fechar o que ficou pendente. Sem leituras novas.'
    }
  },

  // ── a hierarquia da especificidade (plano da Andrea; R29, R33, R34) ──
  especificidade: {
    titulo: 'A ordem do dia',
    abre: 'O princípio da especificidade diz que a melhor forma de se preparar para uma prova é treinar o que ela cobra, do jeito que ela cobra, da forma mais simples possível. Ele decide também a ordem das atividades dentro do seu dia.',
    piramide: [
      ['Produzir', 'escrever o caderno, discursivas, redação, resumo e versão nos idiomas', 'o que mais se parece com a prova'],
      ['Testar', 'questões de prova, flashcards, reconstruir de memória', 'conferir o que ficou'],
      ['Adquirir', 'assistir à aula, ler o texto ou o livro', 'a matéria-prima']
    ],
    regras: [
      'Comece pelo que mais se parece com a prova. Escrever pede mais energia e foco; por isso vem no seu melhor horário.',
      'Idioma no começo do dia; se houver dois, o segundo no fim. As matérias densas ficam no meio.',
      'Aula e leitura vêm depois; e o que você leu hoje vira caderno no próximo dia daquela matéria, depois de uma noite de sono.',
      'A revisão fecha o dia: alguns minutos para contar a si mesmo o que aprendeu, e os flashcards.'
    ],
    periodo: {
      manha: 'Você disse que rende mais de manhã. O plano põe as tarefas mais parecidas com a prova (escrever e resolver questões) no começo do dia e deixa as leituras para mais tarde.',
      tarde: 'Você disse que rende mais à tarde. O plano guarda o começo da tarde para as tarefas mais parecidas com a prova (escrever e resolver questões) e põe as leituras mais leves nas pontas.',
      noite: 'Você disse que rende mais à noite. O plano põe as tarefas mais parecidas com a prova (escrever e resolver questões) no começo da sua noite de estudo. Uma dica do Marcílio para quem estuda depois do trabalho: faça uma transição antes de sentar, como um exercício leve ou alguns minutos de meditação.',
      varia: 'Você disse que o seu melhor horário varia. O plano segue a ordem da especificidade em todos os dias: primeiro o que mais se parece com a prova, depois as leituras, por fim a revisão.'
    }
  },

  // ── as revisões (R21, R42-R50; decisões do dono de 11/12) ──
  revisao: {
    titulo: 'Como as revisões funcionam',
    abre: 'Revisar não é reler. É reconstruir de memória o que você estudou e só depois conferir no seu caderno. E não é aprofundar: revisão não é hora de buscar detalhe novo. O plano tem revisão em várias escalas, e todas já estão nas suas tarefas, com tempo reservado.',
    escalas: [
      ['No fim de cada sessão', 'Alguns minutos com perguntas rápidas sobre o que acabou de estudar.'],
      ['No fim do dia', 'Até 20 minutos para contar a si mesmo o que aprendeu e, se você usa, os flashcards.'],
      ['No fim de cada bloco', 'De 1 a 3 dias para rever o caderno e os flashcards. Depois, todas as questões de prova do bloco, também as já resolvidas.'],
      ['No fim de cada {parte}', '{revParte}'],
      ['Na revisão geral', 'A última fase do plano é de revisão de todas as matérias, com simulados.']
    ],
    semanal: 'Como você não usa flashcards, a sua semana tem também uma revisão da semana, com a lista pronta dos temas que voltam.',
    semFlash: 'Com os flashcards, a revisão da semana sai: os cartões já revisam todo dia o que você estudou. Fica a revisão do fim de cada bloco.',
    passos: 'Toda revisão do plano já vem com a lista do que rever, do resultado mais baixo para o mais alto. A ordem é sempre a mesma: resolver o diário do desconhecimento, lembrar cada tema sem olhar (o Caderno só confere e completa), refazer as questões e ligar os temas entre si. Você só precisa seguir.',
    flashTitulo: 'A regra dos flashcards: nenhum dia de atraso',
    flash: 'O flashcard funciona porque cada card volta pouco antes de você esquecer, e lembrar com esforço é o que fixa a memória. Por isso a revisão é diária: se você pular um dia, os cards não somem, eles se somam aos do dia seguinte, e os atrasados (principalmente os mais novos) ficam mais fáceis de esquecer. Um dia perdido não estraga nada, mas vários dias seguidos viram uma pilha pesada.',
    flashRegra: 'Quem usa flashcards repete a mesma regra: não atrasar nenhum dia. A pilha acumulada toma mais tempo, bagunça o dia seguinte e vira uma bola de neve. Por isso o plano reserva o tempo dos cartões todos os dias e deixa uma pequena folga de tempo para o dia em que a pilha vier maior.',
    flashQuando: 'Faça na hora em que você consegue fazer todo dia.',
    flashPausa: 'Nos dias de folga e nas suas datas pessoais, o plano deixa só a revisão dos cartões, sem cards novos.',
    // v6 (retorno 5, D1): sem número fixo (não há estudo que sustente um; os 25% e os 20% a 30% vêm de blogs). A revisão cresce
    // sozinha, de forma orgânica, como o dono descreveu
    proporcao: 'A revisão começa pequena e cresce sozinha, conforme o conteúdo se acumula.'
  },

  // ── quando a vida acontece ──
  vida: {
    titulo: 'Quando a vida acontece',
    abre: 'Toda preparação tem semanas difíceis. O plano foi feito para elas: ele anda pelos seus dias de estudo, não por datas fixas. Nada vence, nada se acumula em dobro.',
    casos: [
      ['Não deu', 'Marque "Não deu". A tarefa não se perde nem dobra no dia seguinte: ela espera, e o resto anda um dia de estudo. O cronograma mostra as datas novas.'],
      ['Fiz só uma parte', 'Marque "Feito em parte" e diga até onde chegou. O plano continua dali.'],
      ['Estudei a mais', 'Use "Adiantar": marque como feito o que ainda viria, a unidade inteira, se quiser. O plano encurta e não repete a tarefa.'],
      ['Fiquei doente', 'Use "Pausar o plano" com o motivo. Se você ficar cinco dias de cama, por exemplo, o plano para nesses dias e, na volta, recomeça exatamente de onde parou; as datas andam cinco dias de estudo. Se você usa flashcards, a volta começa só com a revisão dos cartões, sem cards novos, até a pilha baixar.'],
      ['Mudou a minha semana', 'Mudou de emprego, ganhou ou perdeu horas? Atualize a grade da semana. O plano refaz as datas da mudança em diante, sem apagar o que já foi feito.'],
      ['Quero mudar de rumo', 'Troque o prazo, o ritmo ou {oQueTroca} quando quiser. A mudança vale daquele dia em diante, o que você já fez continua feito, e o Cronograma guarda a marca.'],
      ['Saiu o edital', 'Se você ainda não passou pelo edital inteiro, siga o plano e faça a prova por experiência. A mudança de rotina pós-edital é para quem já está competitivo.'],
      ['Não passei', '{naoPassei} Os aprovados contam o que ajudou: pausar e voltar, e revisar os erros antes de começar {outra}.']
    ],
    datasAbre: 'As datas que você nos deu já estão fora do plano:',
    feriados: { nao: 'Você não estuda nos feriados nacionais: eles já estão fora do plano.', sim: 'Você estuda nos feriados: eles contam como dias normais.', alguns: 'Você estuda só em alguns feriados: {lista}. Os outros já estão fora do plano.' }
  },

  // ── por matéria: por que pesa e como estudar (R15, R20, R52-R57, R64; plano da Andrea) ──
  // os livros de cada matéria vêm do banco (conteudo.plano_livros, etapa 7), por módulo
  materias: {
    HB: {
      porque: 'É a matéria de base do concurso e o terceiro critério de desempate.',
      como: [
        'Estude em ordem cronológica e mantenha uma linha do tempo do Brasil ao lado de uma do mundo: a prova adora relacionar os dois.',
        'Em História do Brasil vale fichar o livro inteiro, do começo ao fim, em vez de trechos soltos.',
        'Cada período vira um bloco com começo e fim. Quando ele termina, você faz a revisão e segue para o próximo: a matéria anda, e cada revisão traz o tema de volta.'
      ]
    },
    HM: {
      porque: 'Cai só na 1ª fase: não há prova de História Mundial na 2ª. Por isso pesa menos no total, mas conta para passar do TPS.',
      como: [
        'Também em ordem cronológica, por eras, com a linha do tempo do mundo ao lado da do Brasil.',
        'Aqui não é preciso fichar livros inteiros: anote os trechos que explicam as grandes viradas e as relações entre os países.',
        'Como não há discursiva, o treino é de itens: depois de cada bloco, os itens de prova daquele tema.'
      ]
    },
    PI: {
      porque: 'Tem tantos itens quanto Português na 1ª fase, prova própria na 2ª e é o segundo critério de desempate.',
      como: [
        'Estude por tema, não por cronologia: teoria, a política externa brasileira, as relações com cada país e região, a agenda internacional.',
        'Monte uma pasta de recortes (clipping) por tema e acompanhe as notas à imprensa e os discursos no site do Itamaraty, sem exagero: notícia lida e não usada é tempo perdido.',
        'O caderno de Política Internacional é uma apostila sua, atualizada com os fatos novos de cada mês.'
      ]
    },
    GEO: {
      porque: 'Tem itens na 1ª fase e prova própria na 2ª, com o mesmo valor das outras matérias de conteúdo.',
      como: [
        'Estude por tema: população, economia, campo, cidade, política, ambiente.',
        'Mantenha um glossário com os termos técnicos da matéria, no fim do caderno.',
        'Use dados oficiais e atualizados (IBGE, IPEA): a prova cobra o Brasil de hoje, e um número velho pode custar o item.'
      ]
    },
    ECO: {
      porque: 'Tem itens na 1ª fase e prova própria na 2ª. É a matéria que mais assusta quem vem de outras áreas, e por isso o plano dá a ela o tempo da sua dificuldade.',
      como: [
        'Estude por módulos, nesta ordem: Microeconomia, Macroeconomia, Economia Internacional e, por fim, a economia brasileira.',
        'Mantenha um glossário de termos e um caderno com os gráficos e as contas refeitos à mão: em Economia, entender é conseguir refazer.',
        'Para a parte mais técnica, ajuda ler em etapas: passar os olhos, fazer perguntas, ler, recitar e revisar.'
      ]
    },
    DIR: {
      porque: 'Na prova, Direito é uma matéria só, com itens na 1ª fase e prova própria na 2ª. Dos 35 temas do edital de Direito, 21 são de Direito Internacional (cerca de 60%) e 14 de Direito Interno.',
      como: [
        'Siga a ordem do edital: noções introdutórias, Direito Constitucional e Direito Administrativo.',
        'Mantenha um glossário de termos e confira se o material está atualizado: lei nova muda a resposta (licitações, por exemplo, seguem a Lei 14.133/2021).',
        'O caderno de Direito é curto e preciso: o conceito, o artigo e o exemplo.'
      ]
    },
    DIP: {
      porque: 'É a maior parte de Direito: 21 dos 35 temas do edital (cerca de 60%). Conta nos itens de Direito da 1ª fase e nas discursivas de Direito da 2ª.',
      como: [
        'Siga a ordem do edital: fundamentos, fontes e solução de controvérsias, organizações internacionais e regimes especiais.',
        'Mantenha um glossário: em Direito Internacional, saber o nome exato de cada instituto e de cada tratado vale itens.',
        'Os tratados e as decisões das cortes internacionais rendem bons flashcards: nomes, datas e o que cada um decidiu.'
      ]
    },
    LP: {
      porque: 'Tem 40 itens na 1ª fase (um sexto da prova), a redação e o resumo na 2ª, e é o primeiro critério de desempate.',
      como: [
        'Português atravessa o plano inteiro, em três frentes: a gramática, as leituras brasileiras e a redação.',
        'Faça uma gramática pessoal com os seus erros: cada erro corrigido num texto seu vira uma regra anotada, com o exemplo.',
        'A banca cobra quase perfeição. Por isso a escrita começa cedo, e cada texto é corrigido com calma, um ou dois dias depois de escrito.'
      ]
    },
    ING: {
      porque: 'Tem 30 itens na 1ª fase e, na 2ª, a redação e a versão para o inglês.',
      como: [
        'Todo dia, em doses curtas: idioma não se aprende em sessões longas de vez em quando.',
        'Treine o que a prova cobra, que é escrita: tradução, resumo, versão e redação, das mais simples às completas. A prova não tem conversação nem listening: todo o seu tempo vai para a escrita.',
        'Faça um dicionário pessoal por área (economia, direito, política) e uma gramática dos seus erros.'
      ]
    },
    ESP: {
      porque: 'Não cai na 1ª fase. Na 2ª, vale 100 pontos, como qualquer outra prova. Em 2026, o candidato fazia só um dos dois idiomas, espanhol ou francês, escolhido na inscrição.',
      como: [
        'Todo dia, em doses curtas, alternando com o inglês na semana.',
        'O treino é de escrita: resumo e versão, começando pelos textos curtos e simples.',
        'Mantenha algum contato com o idioma que você não escolheu: se ele voltar a ser cobrado, você não parte do zero.'
      ]
    }
  },

  // ── bibliografia e materiais ──
  biblio: {
    titulo: 'Bibliografia e materiais',
    abre: 'Livro bom é livro lido no prazo do bloco. Por isso a regra é a mesma para todas as matérias: comece pelo mais geral e siga para o mais específico. As camadas de detalhe vêm depois, com as revisões e com as próximas temporadas.',
    semFalcon: 'Nas matérias em que você não tem a Falcon, o plano segue o material que você nos informou, na ordem da estrutura curricular da Falcon, capítulo a capítulo. Onde você não tem material, a ficha de cada matéria diz por quais livros começar.',
    esteira: 'Por onde começar, do mais geral ao mais específico. A lista de cada módulo está na Bibliografia.',
    // pedido 30 (14/12/2026): o aviso de quem tem as matérias na Falcon (não precisa dos livros) e de quem não tem (a Falcon cobre o edital)
    modulos: { titulo: 'Os livros de cada módulo',
      comF: 'Como você tem as suas matérias na Falcon, não precisa recorrer a estes livros: as unidades da plataforma já cobrem todo o edital, com base nas bibliografias recomendadas para a prova. Se sobrar tempo e você quiser ir além, estes são bons caminhos.',
      semF: 'Você não tem as matérias na Falcon. Saiba que o material da Falcon, sozinho, cobre todo o edital. Se não puder ou não quiser tê-lo, vai precisar dos livros básicos mais recomendados para a prova: em cada módulo, um livro da coluna "Para começar" basta.',
      misto: 'Em {com}, que você tem na Falcon, não precisa recorrer a estes livros: as unidades da plataforma já cobrem todo o edital, com base nas bibliografias recomendadas, e os livros ficam para quando sobrar tempo e você quiser ir além. Em {sem}, saiba que o material da Falcon, sozinho, cobre todo o edital; se não puder ou não quiser tê-lo, vai precisar dos livros básicos mais recomendados para a prova: em cada módulo, um livro da coluna "Para começar" basta.' },
    gratis: [
      ['Manuais do Candidato da FUNAG', 'Gratuitos no site da FUNAG, escritos para o CACD.'],
      ['Guias de Estudo', 'Trazem as melhores respostas das discursivas de cada ano: o melhor modelo do que a banca espera.'],
      ['Provas anteriores', 'No site da banca, com os gabaritos. Use por tema durante o estudo e inteiras só perto da prova.'],
      ['Itamaraty', 'Notas à imprensa e discursos: a fonte oficial da política externa brasileira.'],
      ['IBGE e IPEA', 'Os dados oficiais do Brasil, para Geografia e Economia.']
    ],
    aquisicao: {
      fisico: 'Livro físico: anote na margem, mas não deixe que a margem substitua o caderno. O caderno é o que você vai revisar.',
      pdf: 'PDF: prefira as fontes legais e gratuitas (FUNAG, IPEA, IBGE). Para os outros livros, a biblioteca e o sebo costumam resolver.',
      kindle: 'Kindle: os destaques ajudam a voltar ao trecho, mas não são o seu texto. Passe o que importa para o caderno, com as suas palavras.',
      biblioteca: 'Biblioteca: planeje o empréstimo para o bloco em que o livro entra, e confira o prazo de devolução antes de começar.',
      sebo: 'Sebo: confira a edição. Em Direito, Economia e Geografia, uma edição antiga pode trazer lei, número ou mapa que já mudou.'
    }
  },

  // ── contatos e fecho ──
  contatos: {
    titulo: 'Acompanhamento e contatos',
    andrea: 'A diretora pedagógica acompanha o seu plano. Marque um horário quando quiser conversar sobre ele: ao fim de cada {trecho}, quando a sua vida mudar, ou quando alguma coisa não estiver funcionando.',
    onde: [
      ['Meu plano', '{AsPartes}, as matérias e os pesos; o botão "Baixar em PDF" gera este documento de novo.'],
      ['Cronograma', 'O gráfico de todas as matérias, com cada bloco e cada unidade; clique numa barra para ver os dias.'],
      ['Rotina', 'O dia de hoje e os próximos, com as tarefas para marcar: Feito, Feito em parte ou Não deu.'],
      ['Ajustar o plano', 'Datas suas, pausa, flashcards, técnicas e o teste de ritmo.']
    ],
    fecho: 'A aprovação no CACD é construída um dia de estudo de cada vez. Este plano cuida da ordem; a constância é sua. Bom estudo.'
  }
};
