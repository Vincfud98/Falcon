/* Falcon · Estúdio: o botão RECURSOS (09/12/2026, pedido do dono).
   "O que dá para fazer no estúdio": uma janela com a lista dos recursos, em acordeão. Cada linha mostra o nome e uma frase;
   ao abrir, um EXEMPLO VISUAL (um desenho pequeno, feito aqui mesmo, no visual das maquetes), o que é, como fazer passo a
   passo, quem vê, se entra na gravação e o botão "Abrir agora", que leva direto ao lugar.
   Quem dirige (dono ou gerência) vê os recursos de quem dirige; o convidado vê só o que ele pode usar.
   Só entra aqui o que já existe no estúdio (decisão de 09/12): a enquete, a nuvem de palavras e os sinais entraram
   no dia em que foram ao ar (estudio-enquete.js); o chat e as perguntas, em 28/12 (estudio-chat.js).
   Módulo à parte, como o quiz e as legendas: registra-se em window.__estudioExtras (Extras, em estudio.js) para receber
   a api do estúdio, e o botão do alto (data-acao="recursos") chama window.EstudioRecursos.abrir(). */
(function(){
  'use strict';
  const ENDERECO = 'falcon.grupoubique.com.br/aovivo';
  const svg = function(corpo, extra){ return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"' + (extra || '') + '>' + corpo + '</svg>'; };
  const IC = {
    quiz: svg('<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/><path d="M7.5 10.5l2 2 3.5-4M15 9l3 3M18 9l-3 3"/>'),
    leg: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10.5 10.2a2.2 2.2 0 1 0 0 3.6M17 10.2a2.2 2.2 0 1 0 0 3.6"/>'),
    lousa: svg('<path d="M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10z"/><path d="M13.5 7.5l3 3"/>'),
    mostrar: svg('<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M3 8h18M7 20h10"/>'),
    cenas: svg('<rect x="3" y="4" width="12" height="9" rx="1"/><rect x="14" y="11" width="7" height="9" rx="1"/>'),
    gente: svg('<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.2c2.3.1 4 1.6 4.5 4.3"/>'),
    tp: svg('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>'),
    rel: svg('<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/>'),
    cap: svg('<path d="M3 12h18"/><path d="M7 8v8M13 8v8M18 10v4"/>'),
    vimeo: svg('<path d="M4 7l8 5 8-5"/><rect x="3" y="5" width="18" height="14" rx="2"/>'),
    palco: svg('<path d="M12 19V7M7 12l5-5 5 5"/><path d="M4 21h16"/>'),
    tela: svg('<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8 20h8M12 16v4M9 10l3-3 3 3M12 7v6"/>'),
    chat: svg('<path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4a2 2 0 0 1-2-2z"/><path d="M8 8.5h8M8 11.5h5"/>'),
    enquete: svg('<path d="M4 20h16"/><rect x="5" y="11" width="3" height="6" rx=".5"/><rect x="10.5" y="6" width="3" height="11" rx=".5"/><rect x="16" y="13" width="3" height="4" rx=".5"/>'),
    sinais: svg('<path d="M4 5h16v10H9.5L5 19z"/><path d="M12 8v3.2M12 13.4v.1"/>'),
    enq: svg('<path d="M4 9V5a1 1 0 0 1 1-1h4M15 4h4a1 1 0 0 1 1 1v4M20 15v4a1 1 0 0 1-1 1h-4M9 20H5a1 1 0 0 1-1-1v-4"/><circle cx="12" cy="11" r="2.5"/><path d="M8 17c.7-1.6 2.2-2.5 4-2.5s3.3.9 4 2.5"/>'),
    mais: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    seta: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    cc: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10.5 10.2a2.2 2.2 0 1 0 0 3.6M17 10.2a2.2 2.2 0 1 0 0 3.6"/></svg>',
  };

  // ── os exemplos visuais (desenhos pequenos, só ilustração) ──
  const EX = {
    quiz: '<div class="rx rx-quiz" aria-hidden="true"><div class="rx-q-quadro"><div class="rx-q-top"><span>Pergunta 3 de 8</span><span class="rx-q-rel">14</span></div>'
      + '<p class="rx-q-t">O Tratado de Madri (1750) adotou o princípio do <i>uti possidetis</i>.</p>'
      + '<div class="rx-q-bts"><span class="c">Certo</span><span class="e">Errado</span></div>'
      + '<div class="rx-q-conta"><i style="width:78%"></i><span>11 de 14 responderam</span></div></div>'
      + '<div class="rx-cel"><span class="rx-cel-n">Bia CACD</span><span class="rx-cel-b c">Certo</span><span class="rx-cel-b e">Errado</span><span class="rx-cel-r">Resposta enviada</span></div></div>',
    leg: '<div class="rx rx-leg" aria-hidden="true"><div class="rx-quadro"><div class="rx-linhas"><i></i><i style="width:70%"></i><i style="width:84%"></i></div>'
      + '<div class="rx-legenda"><b>Marcílio</b>o <i>uti possidetis</i> orientou as fronteiras do Brasil no século XIX.</div></div>'
      + '<div class="rx-cad"><span class="rx-cad-t">Caderno da aula</span><p><b>Marcílio</b><small>12:04</small>Rio Branco negociou os limites com base na posse.</p><p><b>Marcílio</b><small>12:05</small>O <i>uti possidetis</i> orientou as fronteiras do Brasil.</p></div></div>',
    lousa: '<div class="rx rx-lousa" aria-hidden="true"><div class="rx-quadro claro"><div class="rx-linhas"><i></i><i class="rx-marca" style="width:78%"></i><i style="width:62%"></i><i style="width:88%"></i></div>'
      + '<svg class="rx-traco" viewBox="0 0 200 110" preserveAspectRatio="none"><path d="M118 70 C 150 62, 176 70, 182 82 C 186 96, 150 102, 122 96 C 104 92, 104 76, 120 70"/></svg>'
      + '<span class="rx-laser"></span></div>'
      + '<div class="rx-teclas"><span><kbd>A</kbd>Apontador</span><span><kbd>D</kbd>Caneta</span><span><kbd>T</kbd>Marca-texto</span><span><kbd>B</kbd>Borracha</span></div></div>',
    mostrar: '<div class="rx rx-mostrar" aria-hidden="true">'
      + '<div class="rx-op on"><div class="rx-mini"><b class="rx-mt">Rio Branco e as fronteiras</b><i></i><i style="width:80%"></i><i style="width:66%"></i></div><span>Unidade</span></div>'
      + '<div class="rx-op"><div class="rx-mini sl"><b class="rx-mt">Tratado de Madri</b><i style="width:50%"></i><i style="width:58%"></i></div><span>Slides</span></div>'
      + '<div class="rx-op"><div class="rx-mini tl"><span class="rx-jan"><i></i><i></i><i></i></span><i style="width:72%"></i><i style="width:52%"></i></div><span>Tela</span></div></div>',
    cenas: '<div class="rx rx-cenas" aria-hidden="true">'
      + [['lado', '1'], ['flut', '2'], ['tv', '3'], ['apr', '4'], ['cam', '5'], ['conv', '6'], ['mesa', '7']].map(function(c){
        return '<div class="rx-cena rxc-' + c[0] + (c[1] === '1' ? ' on' : '') + '"><div class="rx-cq"><i class="a"></i><i class="b"></i><i class="c"></i><i class="d"></i></div><kbd>' + c[1] + '</kbd></div>';
      }).join('') + '</div>',
    gente: '<div class="rx rx-gente" aria-hidden="true"><div class="rx-palco"><span class="rx-g-t">No palco · na gravação</span><div class="rx-g-l"><span class="rx-av ouro">MF</span><span class="rx-av ouro">CL</span></div></div>'
      + '<div class="rx-fora"><span class="rx-g-t">Fora do palco · a sala vê e ouve</span><div class="rx-g-l"><span class="rx-av">AN</span><span class="rx-av">PB</span><span class="rx-av">JR</span><span class="rx-pede">' + IC.palco + 'Pediu para subir</span></div></div></div>',
    tp: '<div class="rx rx-tp" aria-hidden="true"><div class="rx-tp-j"><div class="rx-tp-cab"><span>Teleprompter</span><span>A− A+</span></div>'
      + '<p class="ja">Bom dia. Hoje: Rio Branco e as fronteiras.</p><p class="agora">Começo pelo Tratado de Madri, de 1750,</p><p>e pelo princípio do uti possidetis.</p></div>'
      + '<span class="rx-tp-nota">Só você vê. Nunca entra na gravação.</span></div>',
    rel: '<div class="rx rx-rel" aria-hidden="true"><div class="rx-rel-b"><span class="rx-rel-t">12:30</span><span class="rx-rel-s">Timer de 15 min</span></div><div class="rx-rel-b ambar"><span class="rx-rel-t">0:48</span><span class="rx-rel-s">último minuto</span></div><div class="rx-rel-b verm"><span class="rx-rel-t">+1:20</span><span class="rx-rel-s">tempo extra</span></div></div>',
    cap: '<div class="rx rx-cap" aria-hidden="true"><div class="rx-tl"><i class="rx-tl-fill"></i>'
      + '<span class="rx-tl-c" style="left:0%"></span><span class="rx-tl-c" style="left:34%"></span><span class="rx-tl-c" style="left:68%"></span>'
      + '<span class="rx-tl-m" style="left:22%">M</span><span class="rx-tl-o" style="left:51%">O</span></div>'
      + '<div class="rx-tl-nomes"><span style="left:0%">Seção 1</span><span style="left:34%">Seção 2</span><span style="left:68%">Seção 3</span></div>'
      + '<div class="rx-tl-leg"><span><b class="m">M</b>um momento</span><span><b class="o">O</b>um erro para cortar</span><span><b class="c"></b>troca de seção ou de slide</span></div></div>',
    vimeo: '<div class="rx rx-vimeo" aria-hidden="true"><div class="rx-gl"><b>Aula 7 · Rio Branco</b><span>38 min · 5 capítulos</span><span class="chip verde">Pronta</span></div>'
      + '<span class="rx-vm-seta">' + IC.seta + '</span>'
      + '<div class="rx-gl vm"><b>No Vimeo</b><span>pasta CACD · só toca na Falcon</span><span class="rx-vm-cc">' + IC.cc + 'Legenda automática</span></div></div>',
    tela: '<div class="rx rx-tela" aria-hidden="true"><div class="rx-pede-tela"><span class="rx-av">PB</span><span>Pedir para apresentar a tela</span></div><span class="rx-vm-seta">' + IC.seta + '</span><div class="rx-pede-tela on"><span class="rx-av ouro">PB</span><span>Apresentar agora</span></div></div>',
    enquete: '<div class="rx rx-enquete" aria-hidden="true"><div class="rx-e-quadro"><div class="rx-e-res"><span class="rx-e-pill">Enquete · ao vivo</span><p class="rx-e-t">Qual tratado veio primeiro?</p>'
      + '<div class="rx-e-bar"><span><b>A</b>Tordesilhas</span><em>62%</em><i><s style="width:62%"></s></i></div><div class="rx-e-bar"><span><b>B</b>Madri</span><em>38%</em><i><s style="width:38%"></s></i></div></div>'
      + '<div class="rx-e-cam"><span class="rx-rosto"></span></div></div>'
      + '<div class="rx-e-nuvem"><span class="g">Diplomacia</span><span class="m">Acre</span><span>fronteiras</span><span class="m">paz</span><span>Itamaraty</span></div></div>',
    chat: '<div class="rx rx-chat" aria-hidden="true"><div class="rx-c-quadro"><div class="rx-e-cam"><span class="rx-rosto"></span></div><div class="rx-c-perg"><small>Pergunta de Itamarateca</small><p>A cláusula democrática do Mercosul já foi usada?</p></div></div>'
      + '<div class="rx-c-l"><div class="rx-c-p on"><b>9</b><span>A cláusula democrática do Mercosul já foi usada?</span><em>no quadro</em></div><div class="rx-c-p"><b>6</b><span>O acordo com a União Europeia passa pelo Congresso?</span></div><div class="rx-c-p"><b>3</b><span>Qual a diferença entre zona de livre comércio e união aduaneira?</span></div></div></div>',
    // os sinais usam os ícones da enquete (estudio-enquete.js); feito na hora de abrir
    sinais: function(){
      const ic = (window.EstudioEnquete && window.EstudioEnquete.IC) || {};
      const c = function(k, n, t, forte){ return '<span class="rx-s-c' + (n ? ' tem' : '') + (forte ? ' forte' : '') + '">' + (ic[k] || '') + t + '<b>' + n + '</b></span>'; };
      return '<div class="rx rx-sinais" aria-hidden="true"><div class="rx-s-bar"><span class="rx-s-t">Sinais · último minuto</span><div class="rx-s-l">'
        + c('aplauso', 3, 'Aplauso') + c('entendi', 5, 'Entendi') + c('duvida', 1, 'Dúvida') + c('devagar', 4, 'Mais devagar', true) + c('repete', 0, 'Repete') + c('som', 0, 'Não estou ouvindo') + '</div>'
        + '<span class="rx-s-al">4 pessoas pediram mais devagar no último minuto (de 18 na plateia).</span></div>'
        + '<span class="rx-tp-nota">Só quem dirige vê. Nunca entra na gravação.</span></div>';
    },
    enq: '<div class="rx rx-enq" aria-hidden="true"><div class="rx-cam"><span class="rx-rosto"></span></div><span class="rx-vm-seta">' + IC.seta + '</span><div class="rx-cam perto"><span class="rx-rosto"></span></div></div>',
  };

  // ── os recursos ──
  // ir: { aba } muda a aba da coluna da direita; { col } abre uma coluna; { acao } o botão do estúdio com esse data-acao
  const DIRIGE = [
    { id: 'quiz', ic: 'quiz', t: 'Quiz ao vivo, Certo ou Errado', r: 'Perguntas no quadro; a turma responde pelo celular, com ranking e pódio.',
      que: 'Um jogo de Certo ou Errado no meio da aula. Quem tiver o código responde pelo celular, sem conta e sem precisar estar na sala de vídeo. O gabarito fica escondido até você mostrar. Não conta no desempenho de ninguém.',
      como: ['Na coluna da direita, aba Quiz: "+ Do Banco de questões" ou "+ Escrever uma agora".',
        'Escolha o tempo para responder (10, 20, 30 ou 60 segundos, Outro ou Sem tempo) e como contam os pontos: Velocidade, Estilo Cebraspe (certa +1, errada −1, em branco 0) ou Só acerto.',
        'Clique em "Abrir a sala do quiz". O código e o QR aparecem no quadro; a turma abre ' + ENDERECO + ' no celular e escolhe um apelido.',
        'Quando a turma entrar, clique em Começar. Você vê quantos já responderam; depois mostra a resposta, o ranking e, no fim, o pódio.',
        'Apelido ofensivo: clique no X ao lado do nome, na aba Quiz, ou passe o mouse no nome, no quadro.'],
      ve: 'Todos na sala, quem entrou pelo link e quem joga pelo celular.', grava: ['sim', 'Entra (dá para desligar na aba Quiz).'], ir: { aba: 'quiz' } },
    { id: 'enquete', ic: 'enquete', t: 'Enquete e nuvem de palavras', r: 'Uma pergunta rápida para a turma; o resultado vai ao quadro quando você quiser.',
      que: 'Enquete: de 2 a 6 opções, cada pessoa escolhe uma. Nuvem de palavras: cada pessoa manda até 3 palavras, e as mais repetidas ficam maiores. Responde quem tem o código, pelo celular, e quem está na sala, aqui mesmo, sem código. Ninguém vê o resultado antes de você pôr no quadro.',
      como: ['Na coluna da direita, aba Enquete: escolha Enquete ou Nuvem de palavras e escreva a pergunta.',
        'Na enquete, escreva as opções. Se quiser, ligue "Pode mudar o voto até encerrar".',
        'Clique em "Lançar para a sala". O código da aula aparece na aba; ligue "Mostrar o código no quadro" para a turma ver, com o QR.',
        'Acompanhe quantos já responderam. Quando quiser, "Pôr no quadro": o resultado aparece ao lado da sua câmera e cresce ao vivo.',
        'Palavra ofensiva na nuvem: clique no X dela, na aba. Ela sai e não volta nesta pergunta.',
        'Depois, "Encerrar" e "Nova pergunta". Em "Ver e baixar a planilha" ficam todas as perguntas da aula; em Gravações, cada gravação tem "Baixar as enquetes".'],
      ve: 'O resultado: todos, quando você põe no quadro. Antes disso, só você.', grava: ['sim', 'Entra quando está no quadro.'], ir: { aba: 'enquete' } },
    { id: 'chat', ic: 'chat', t: 'Chat e perguntas', r: 'A turma conversa e manda perguntas; as mais votadas sobem, e você põe uma no quadro.',
      que: 'Escreve quem está na sala, quem entrou pelo link e quem está no celular com o código da aula. Na aba Perguntas, cada pessoa pergunta e vota nas dos outros. A pergunta que você puser no quadro aparece com o apelido de quem perguntou.',
      como: ['Na coluna da direita, aba Chat: "Abrir o chat". Se o quiz ou a enquete já abriram a plateia, o chat já está aberto.',
        'Quem está fora da sala entra em ' + ENDERECO + ' com o código. "Código no quadro" mostra o código para a turma, com o QR.',
        'Na aba Perguntas: "Pôr no quadro" mostra a pergunta na tela; "Respondida" tira a pergunta da lista das abertas.',
        'Passe o mouse numa mensagem para virar pergunta ou apagar. O X ao lado do nome tira a pessoa: do chat, se ela está na sala; da aula, se está no celular.',
        'Quando precisar de silêncio, escolha "Só perguntas" ou "Fechado", no alto da aba Chat.',
        'O botão de baixar, na aba Chat, guarda tudo numa planilha. Em Gravações, cada gravação tem "Baixar o chat".'],
      ve: 'Todos na sala, quem entrou pelo link e quem está no celular.', grava: ['nao', 'O chat não entra no vídeo, mas fica guardado com a aula. A pergunta que você põe no quadro entra.'], ir: { aba: 'chat' } },
    { id: 'sinais', ic: 'sinais', t: 'Sinais da plateia', r: 'Aplauso, Entendi, Dúvida, Mais devagar, Repete e Não estou ouvindo, sem ninguém interromper.',
      que: 'Com a plateia aberta, quem está no celular ou na sala manda sinais com um toque. Ninguém sabe quem mandou. Você vê só a contagem do último minuto, numa faixa embaixo do quadro. O aviso acende quando 1 em cada 5 pessoas avisa que não está ouvindo, pede mais devagar, marca dúvida ou pede para repetir.',
      como: ['A plateia abre quando você lança a primeira enquete, abre o quiz ou clica em "Abrir a plateia agora", na aba Enquete.',
        'Os sinais já vêm ligados. A faixa aparece embaixo do quadro, só para você.',
        'Para tirar os botões dos celulares e da sala, desligue "Sinais ligados", na aba Enquete.'],
      ve: 'Só você (quem dirige).', grava: ['nao', 'Não entra no vídeo.'], ir: { aba: 'enquete' } },
    { id: 'leg', ic: 'leg', t: 'Legendas ao vivo e caderno da aula', r: 'A fala de quem está no palco vira texto na hora, corrigido com os verbetes.',
      que: 'A sala transcreve quem fala no palco e a IA corrige cada frase com os verbetes do CACD. A legenda aparece na base do quadro, na tela de cada pessoa, e todas as falas vão para o Caderno da aula, para reler o que foi dito. O vídeo que vai ao Vimeo ganha a legenda automática do próprio Vimeo.',
      como: ['Antes de gravar, na aba Transcrição: ligue "Legendas ao vivo" e confira o idioma da fala.',
        'Quem fala entra de novo na sala sozinho, em alguns segundos, e a legenda começa.',
        'Cada pessoa liga ou desliga "Legenda na minha tela". O caderno continua enchendo.',
        'No fim, "Baixar" guarda o caderno inteiro, em texto.'],
      ve: 'Todos na sala, inclusive quem entrou pelo link.', grava: ['nao', 'Não entra no vídeo.'], ir: { aba: 'transcricao' } },
    { id: 'lousa', ic: 'lousa', t: 'Lousa: apontador, caneta e marca-texto', r: 'Aponte, escreva e destaque por cima do que está no ar.',
      que: 'Ferramentas para apontar, riscar e destacar por cima da unidade, dos slides ou da tela. Os traços ficam presos à seção ou ao slide e acompanham o texto quando você rola a unidade.',
      como: ['Embaixo do quadro, em Desenhar, ou pelas teclas: A apontador, D caneta, T marca-texto, B borracha.',
        'Caneta e marca-texto têm cores e três larguras.',
        '"Apagar tudo" limpa só a seção ou o slide que está no ar.',
        'Para rolar a unidade ou mover a câmera, volte ao Mouse (tecla Esc).'],
      ve: 'Todos na sala e quem entrou pelo link.', grava: ['sim', 'Entra no vídeo.'] },
    { id: 'mostrar', ic: 'mostrar', t: 'Unidade, slides ou tela', r: 'Escolha o que aparece no quadro: a unidade da Falcon, os seus slides ou uma tela.',
      que: 'O quadro "No ar" mostra uma coisa de cada vez: a unidade (como o aluno vê), os seus slides, uma tela do computador ou só você.',
      como: ['Na coluna da esquerda, em "O que mostrar", escolha a fonte.',
        'Unidade: as setas trocam de seção. Slides: envie um PDF ou escreva os slides aqui; as setas trocam de slide.',
        'Tela: escolha uma aba, uma janela ou a tela inteira. Uma aba do Chrome leva o som junto (um vídeo, por exemplo).'],
      ve: 'Todos na sala e quem entrou pelo link.', grava: ['sim', 'É o que a gravação mostra.'], ir: { col: 'esq' } },
    { id: 'cenas', ic: 'cenas', t: 'Cenas e enquadramento', r: 'Jeitos prontos de montar câmera e conteúdo, nas teclas 1 a 7.',
      que: 'A cena decide onde fica a câmera e onde fica o conteúdo. Com convidados, há duas cenas a mais.',
      como: ['Embaixo do quadro, escolha a cena, ou use as teclas: 1 Apresentação e câmera ao lado, 2 Câmera flutuante, 3 Moldura de TV, 4 Só a apresentação, 5 Só câmera.',
        'Com convidados: 6 Conversa (quem fala em destaque) e 7 Mesa (todos do mesmo tamanho).',
        'Arraste a câmera e puxe um canto para mudar o tamanho. O botão Enquadrar ajusta o rosto dentro da moldura.',
        'Na engrenagem, no alto, dá para desfocar o fundo.'],
      ve: 'Todos na sala e quem entrou pelo link.', grava: ['sim', 'É o que a gravação mostra.'] },
    { id: 'gente', ic: 'gente', t: 'Convidados e link da sala', r: 'Chame professores e pessoas de fora; você decide quem sobe ao palco.',
      que: 'Até 7 pessoas gravam com você. Quem está fora do palco é visto e ouvido pela sala, mas não pela gravação; no palco (até 4), aparece e é ouvido no vídeo.',
      como: ['No botão Convidar, no alto, chame admins ou professores da Falcon: o convite chega por e-mail.',
        'Para chamar qualquer pessoa, use o "Link da sala": quem tem conta entra com a conta; quem não tem digita o nome e o cargo.',
        'Todo mundo passa pela sala de espera (aba Sala) e entra fora do palco.',
        'O olho, na coluna da esquerda, põe a pessoa no palco. O convidado também pode pedir para subir ou para apresentar a tela dele.'],
      ve: 'Quem dirige decide; a sala vê todos.', grava: ['palco', 'Só quem está no palco entra no vídeo.'], ir: { acao: 'convidar' } },
    { id: 'tp', ic: 'tp', t: 'Teleprompter e notas', r: 'O seu roteiro numa janelinha que só você vê.',
      que: 'Escreva o que vai falar em cada seção ou slide. O teleprompter abre numa janelinha por cima de tudo e acompanha a seção ou o slide no ar.',
      como: ['Na aba Notas, escreva o roteiro de cada seção ou slide.',
        'Com a unidade: "Levar as notas para o teleprompter". Com slides: "Mostrar a nota de cada slide no teleprompter".',
        'Arraste a janelinha para logo abaixo da câmera: assim você olha para a turma enquanto lê. A− e A+ mudam o tamanho da letra.'],
      ve: 'Só você.', grava: ['nao', 'Nunca entra no vídeo.'], ir: { acao: 'tp' } },
    { id: 'rel', ic: 'rel', t: 'Relógio', r: 'Timer ou cronômetro para controlar o tempo da aula.',
      que: 'Um relógio no alto do estúdio e na janelinha do teleprompter. O timer fica âmbar no último minuto e, no zero, vermelho, contando o tempo extra. Não faz som.',
      como: ['Clique no relógio, no alto.',
        'Escolha Cronômetro (sobe) ou Timer (desce, com a duração).',
        'Escolha quando começa: quando você mandar, ou junto com a gravação.'],
      ve: 'Quem dirige e a equipe.', grava: ['nao', 'Nunca entra no vídeo.'], ir: { acao: 'relogio' } },
    { id: 'cap', ic: 'cap', t: 'Capítulos, marcador e Ops', r: 'Marque o vídeo enquanto grava: capítulos, momentos e erros para cortar.',
      que: 'Cada troca de seção ou de slide vira um capítulo do vídeo. Durante a gravação, você marca momentos importantes e erros para cortar depois.',
      como: ['Troque de seção ou de slide pelas setas: o capítulo nasce sozinho.',
        'Tecla M marca um momento; tecla O marca um erro para cortar; P pausa.',
        'Na aba Capítulos, confira e mude os nomes. Os capítulos vão junto para o Vimeo.'],
      ve: 'Quem dirige.', grava: ['nao', 'As marcas não aparecem no vídeo; os capítulos viram o índice dele.'], ir: { aba: 'marcas' } },
    { id: 'vimeo', ic: 'vimeo', t: 'Gravações e Vimeo', r: 'A gravação sobe sozinha; dali vai ao Vimeo, com pasta e capítulos.',
      que: 'A gravação sobe para a Falcon enquanto você grava; se a internet cair, fica guardada no computador e termina de subir depois. Do painel, vai para o Vimeo, que faz a legenda automática em português. O tutor da Falcon passa a conhecer a aula sozinho, sem ninguém clicar em nada.',
      como: ['Clique em "Parar e salvar", dê um título e confira os capítulos.',
        'No botão Gravações, no alto, você assiste e baixa.',
        'No painel (Sala dos professores, aba Estúdio): "Subir no Vimeo", com título, descrição, pasta e capítulos. Depois, "Pôr na unidade" e "Liberar o espaço".'],
      ve: 'Você e a equipe da Falcon.', grava: ['', 'É a própria gravação.'], ir: { acao: 'gravacoes' } },
  ];
  const CONVIDADO = [
    { id: 'palco', ic: 'palco', t: 'Subir ao palco', r: 'Peça para aparecer e ser ouvido na gravação.',
      que: 'Você entra fora do palco: a sala vê e ouve você; a gravação, não. No palco, você aparece e é ouvido no vídeo. O quadro do meio mostra exatamente o que está sendo gravado.',
      como: ['Clique em "Pedir para subir".', 'Quem dirige a gravação decide; quando aceitar, você aparece no quadro.'],
      ve: 'A sala inteira.', grava: ['palco', 'Entra quando você está no palco.'], ex: 'gente' },
    { id: 'tela', ic: 'tela', t: 'Apresentar a sua tela', r: 'Mostre um slide, um site ou um documento do seu computador.',
      que: 'A sua tela vai para o quadro, no lugar da apresentação de quem dirige, enquanto você apresenta.',
      como: ['Clique em "Pedir para apresentar a tela".', 'Quando quem dirige liberar, clique em "Apresentar agora" e escolha a aba, a janela ou a tela.', 'No fim, "Parar de apresentar".'],
      ve: 'A sala inteira.', grava: ['sim', 'Entra no vídeo enquanto estiver no quadro.'] },
    { id: 'enq', ic: 'enq', t: 'Enquadrar a sua câmera', r: 'Ajuste como o seu rosto aparece na moldura.',
      que: 'Mais perto, mais longe, mais para um lado: você ajusta o recorte da sua câmera sem mexer no computador.',
      como: ['Clique no botão de enquadrar, embaixo à direita.', 'Arraste dentro da sua câmera, no quadro, para mostrar mais de um lado ou esconder algo do cenário.', 'Role o mouse, ou use + e −, para aproximar. Fica guardado para as próximas gravações neste computador.'],
      ve: 'A sala inteira.', grava: ['palco', 'Vale para o vídeo quando você está no palco.'], ir: { acao: 'meuEnq' } },
    { id: 'leg', ic: 'leg', t: 'Legenda e caderno da aula', r: 'Leia o que foi dito, na hora ou depois.',
      que: 'Quando quem dirige liga as legendas, a fala de quem está no palco vira texto na base do quadro, e tudo vai para o Caderno da aula.',
      como: ['Na aba Transcrição, ligue ou desligue "Legenda na minha tela": só muda para você.', 'No caderno, role para reler o que foi dito.'],
      ve: 'Todos na sala.', grava: ['nao', 'Não entra no vídeo.'], ir: { aba: 'transcricao' } },
    { id: 'quiz', ic: 'quiz', t: 'Jogar o quiz', r: 'Responda pelo celular quando quem dirige abrir um quiz.',
      que: 'Quem dirige pode lançar um quiz de Certo ou Errado. Você joga com um apelido, sem conta. Não conta no desempenho de ninguém.',
      como: ['No celular, abra ' + ENDERECO + ' e digite o código que aparece no quadro (ou aponte a câmera para o QR).', 'Ou, na aba Quiz, "Jogar nesta tela, numa aba nova".'],
      ve: 'Todos na sala.', grava: ['sim', 'O quadro do quiz entra no vídeo.'], ir: { aba: 'quiz' } },
    { id: 'enquete', ic: 'enquete', t: 'Responder a enquete', r: 'Quando quem dirige lança uma pergunta, você responde aqui, sem código.',
      que: 'Quem dirige pode lançar uma enquete (escolher uma opção) ou uma nuvem de palavras (mandar até 3 palavras). Você responde de dentro do estúdio. O resultado aparece quando quem dirige põe no quadro.',
      como: ['A aba Enquete aparece sozinha quando a pergunta abre.', 'Escolha a opção, ou escreva as palavras, e clique em Enviar.', 'Se quem dirige deixou mudar o voto, aparece "Mudar o voto" até a pergunta encerrar.'],
      ve: 'O resultado: todos, quando quem dirige põe no quadro. A sua resposta não aparece com o seu nome.', grava: ['sim', 'O resultado entra no vídeo quando está no quadro.'], ir: { aba: 'enquete' } },
    { id: 'chat', ic: 'chat', t: 'Chat e perguntas', r: 'Escreva para a sala, mande a sua pergunta e vote nas dos outros.',
      que: 'As abas Chat e Perguntas aparecem quando quem dirige abre a plateia. Lê e escreve quem está na sala, quem entrou pelo link e quem está no celular. As perguntas mais votadas sobem, e quem dirige pode pôr uma no quadro.',
      como: ['Na coluna da direita, aba Chat: escreva e aperte Enter.', 'Na aba Perguntas: escreva a sua, ou clique no número para votar numa que já está lá. Clique de novo para tirar o voto.', 'Quem dirige pode deixar só as perguntas, ou fechar o chat por um tempo.'],
      ve: 'Todos na sala, quem entrou pelo link e quem está no celular.', grava: ['nao', 'O chat não entra no vídeo, mas fica guardado com a aula. A pergunta que vai ao quadro entra, com o nome de quem perguntou.'], ir: { aba: 'chat' } },
    { id: 'sinais', ic: 'sinais', t: 'Mandar um sinal', r: 'Avise quem dirige sem interromper: dúvida, mais devagar, repete, não estou ouvindo.',
      que: 'Com a plateia aberta, os botões Aplauso, Entendi, Dúvida, Mais devagar, Repete e Não estou ouvindo aparecem embaixo do quadro. Ninguém vê quem mandou: quem dirige vê só quantos sinais chegaram no último minuto.',
      como: ['Clique no sinal, embaixo do quadro.', 'Cada botão volta depois de 3 segundos.'],
      ve: 'Só quem dirige, e só a contagem.', grava: ['nao', 'Não entra no vídeo.'] },
  ];

  let api = null, aberto = null;
  const exemplo = function(x){ const e = EX[x.ex || x.ic]; return typeof e === 'function' ? e() : (e || ''); };
  const esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  const $ = function(s, r){ return (r || document).querySelector(s); };

  // o botão do estúdio com esse data-acao que está à vista (o relógio, por exemplo, tem um escondido no alto); nunca um da janela
  function botao(acao){
    const L = document.querySelectorAll('[data-acao="' + acao + '"]');
    for(let i = 0; i < L.length; i++){ const b = L[i]; if(!b.closest('[hidden]') && !b.closest('#janelas') && !b.disabled) return b; }
    return null;
  }
  // o destino existe para esta pessoa agora? (a aba pode estar escondida; o botão Convidar só aparece para quem pode)
  function podeIr(ir){
    if(!ir) return false;
    if(ir.aba){ const b = $('#abas [data-aba="' + ir.aba + '"]'); return !!b && !b.hidden; }
    if(ir.col) return window.innerWidth > 980;
    if(ir.acao) return !!botao(ir.acao);
    return false;
  }
  function item(x, i){
    const ir = podeIr(x.ir) ? x.ir : null, g = x.grava || ['', ''];
    return '<div class="rc-item' + (aberto === x.id ? ' aberto' : '') + '" data-rc="' + x.id + '">'
      + '<button type="button" class="rc-cab" aria-expanded="' + (aberto === x.id) + '" aria-controls="rc-c-' + x.id + '" id="rc-b-' + x.id + '">'
      + '<span class="rc-ic">' + IC[x.ic] + '</span><span class="rc-tx"><b>' + esc(x.t) + '</b><span>' + esc(x.r) + '</span></span><span class="rc-mais">' + IC.mais + '</span></button>'
      + '<div class="rc-corpo" id="rc-c-' + x.id + '" role="region" aria-labelledby="rc-b-' + x.id + '"><div class="rc-dentro"><div class="rc-grade">'
      + '<div class="rc-ex"><span class="rc-ex-t">Exemplo</span>' + exemplo(x) + '</div>'
      + '<div class="rc-info"><p class="rc-que">' + esc(x.que) + '</p>'
      + '<div class="rc-como-t">Como fazer</div><ol class="rc-como">' + x.como.map(function(c){ return '<li>' + esc(c) + '</li>'; }).join('') + '</ol>'
      + '<div class="rc-fatos"><span><b>Quem vê</b>' + esc(x.ve) + '</span><span class="rc-g ' + g[0] + '"><b>Na gravação</b>' + esc(g[1]) + '</span></div>'
      + (ir ? '<button type="button" class="btn btn-sm rc-ir" data-rc-ir="' + i + '">' + IC.seta + 'Abrir agora</button>' : '')
      + '</div></div></div></div></div>';
  }
  let lista = DIRIGE;
  function abrir(){
    if(!api) return;
    const dir = api.dirige();
    lista = dir ? DIRIGE : CONVIDADO;
    if(aberto && !lista.some(function(x){ return x.id === aberto; })) aberto = null;
    api.janela('<span class="lab">Recursos</span><h2>' + (dir ? 'O que dá para fazer no estúdio' : 'O que você pode fazer aqui') + '</h2>'
      + '<p class="sub">Clique num recurso para ver um exemplo e como usar.</p>'
      + '<div class="rc-lista">' + lista.map(item).join('') + '</div>'
      + '<div class="jan-pe"><button class="btn" type="button" data-acao="como">Como funciona a gravação</button><button class="btn btn-primary" type="button" data-fechar="1">Fechar</button></div>', true);
    const j = $('#janelas .janela'); if(j) j.classList.add('rc-janela');
  }
  function alternar(id){
    const j = $('#janelas .rc-janela'); if(!j) return;
    aberto = aberto === id ? null : id;
    j.querySelectorAll('.rc-item').forEach(function(el){
      const on = el.dataset.rc === aberto;
      el.classList.toggle('aberto', on);
      const b = el.querySelector('.rc-cab'); if(b) b.setAttribute('aria-expanded', String(on));
    });
    // o item aberto fica à vista (a janela rola)
    if(aberto){ const el = j.querySelector('.rc-item[data-rc="' + aberto + '"]'); if(el) setTimeout(function(){ el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 260); }
  }
  function ir(x){
    const d = x && x.ir; if(!d) return;
    if(d.acao){
      const b = botao(d.acao);
      api.fechar();
      // os botões do teleprompter e do enquadrar ligam e desligam: já ligados, "Abrir agora" só fecha esta janela
      if(d.acao === 'tp' && api.S.tp && api.S.tp.aberto) return;
      if(d.acao === 'meuEnq' && api.S.enquadrando) return;
      if(b) b.click();   // o botão do próprio estúdio: faz o que ele sempre faz (abre a janela dele, o teleprompter...)
      return;
    }
    api.fechar();
    if(d.col){ api.abrirColuna(d.col); return; }
    if(d.aba){ api.abrirColuna('dir'); api.irAba(d.aba); }
  }

  (window.__estudioExtras = window.__estudioExtras || []).push({
    nome: 'recursos',
    iniciar: function(a){
      api = a;
      document.addEventListener('click', function(e){
        const j = e.target.closest && e.target.closest('.rc-janela'); if(!j) return;
        const cab = e.target.closest('.rc-cab');
        if(cab){ const it = cab.closest('.rc-item'); if(it) alternar(it.dataset.rc); return; }
        const b = e.target.closest('[data-rc-ir]');
        if(b) ir(lista[Number(b.dataset.rcIr)]);
      });
      return {};
    },
  });
  window.EstudioRecursos = { abrir: abrir };
})();
