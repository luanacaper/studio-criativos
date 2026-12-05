/* Blocos da marca Negócios Creators para o Studio Criativos.
   Usado pelo editor (menu Adicionar e novo slide) e lido pelo MCP (ferramenta guia_marca).
   Cada slide é um <section class="slide ..."> com HTML comum + classes de temas/nc.css. */
(function () {
  const PLAY = '<svg class="play" viewBox="0 0 100 100" aria-hidden="true"><path style="fill:currentColor" fill-rule="evenodd" d="M50 0A50 50 0 1 1 49.99 0ZM39 29v42l34-21z"/></svg>';
  const pontos = (a = 'var(--terracota)', b = 'var(--mostarda)') =>
    `<svg class="pontos" viewBox="0 0 150 96" style="--a:${a};--b:${b}" aria-hidden="true"><defs><clipPath id="ncA"><circle cx="48" cy="48" r="48"/></clipPath></defs><circle cx="48" cy="48" r="48" style="fill:var(--a)"/><circle cx="102" cy="48" r="48" style="fill:var(--b)"/><circle cx="102" cy="48" r="48" style="fill:#FFFFFF" clip-path="url(#ncA)"/></svg>`;

  /* Combinações oficiais (guia, seção 11): fundo · texto · destaque */
  const COMBOS = {
    noticia:      { nome: 'Notícia',        bg: 'terracota', txt: 'creme',     dest: 'mostarda-clara', apoio: 'chocolate' },
    marca:        { nome: 'Case de marca',  bg: 'chocolate', txt: 'creme',     dest: 'mostarda',       apoio: 'terracota' },
    criador:      { nome: 'Case de criador',bg: 'salvia',    txt: 'chocolate', dest: 'creme',          apoio: 'creme' },
    oportunidade: { nome: 'Oportunidade',   bg: 'mostarda',  txt: 'chocolate', dest: 'creme',          apoio: 'creme' },
    dica:         { nome: 'Dica',           bg: 'creme',     txt: 'chocolate', dest: 'terracota',      apoio: 'terracota' },
  };
  /* Os arquivos de logo têm o nome do FUNDO para o qual foram feitos (logo-chocolate = para fundo chocolate). */
  const logoPara = bg => bg;
  const v = n => `var(--${n})`;
  const rod = (c, dir = 'arrasta pro lado') =>
    `<div class="rodape"><span>@negocioscreators</span><span class="linha-flex" style="gap:14px">${dir}<span style="color:${v(c.dest)}">${PLAY.replace('class="play"', 'class="play" style="width:40px;height:40px"')}</span></span></div>`;

  const LAYOUTS = {
    capa: { nome: 'Capa', html: c => `<section class="slide bg-${c.bg}">
  <div class="circulo" style="width:620px;height:620px;right:-230px;top:-200px;background:${v(c.dest)}"></div>
  <div class="circulo" style="width:150px;height:150px;right:120px;top:330px;background:${v(c.txt)}"></div>
  <span class="rotulo sobre" style="background:${v(c.txt)};color:${v(c.bg)}">${PLAY}${c.nome}</span>
  <div class="espaco"></div>
  <h1 class="manchete sobre">Sua manchete curta com uma <span style="color:${v(c.dest)}">palavra</span> em destaque</h1>
  <p class="sub sobre">Contexto em uma frase, com a fonte quando tiver número.</p>
  ${rod(c)}
</section>` },
    numero: { nome: 'Número grande', html: c => `<section class="slide bg-${c.bg}">
  <span class="rotulo" style="background:${v(c.txt)};color:${v(c.bg)}">${PLAY}${c.nome}</span>
  <div class="espaco"></div>
  <div class="numero" style="color:${v(c.dest)}">01</div>
  <h2 class="titulo">Título do ponto em poucas palavras</h2>
  <p class="corpo">Explique em duas linhas, do jeito que você contaria pra uma amiga do mercado.</p>
  ${rod(c, '')}
</section>` },
    lista: { nome: 'Lista com play', html: c => `<section class="slide bg-${c.bg}">
  <h2 class="titulo">Título da lista com <span style="color:${v(c.dest)}">destaque</span></h2>
  <div class="bloco" style="background:${v(c.txt)};color:${v(c.bg)}">
    <ul class="lista">
      <li><span style="color:${v(c.dest)}">${PLAY}</span><span>Primeiro item da lista</span></li>
      <li><span style="color:${v(c.dest)}">${PLAY}</span><span>Segundo item da lista</span></li>
      <li><span style="color:${v(c.dest)}">${PLAY}</span><span>Terceiro item da lista</span></li>
    </ul>
  </div>
  ${rod(c, '')}
</section>` },
    foto: { nome: 'Foto + manchete', html: c => `<section class="slide bg-chocolate">
  <img class="foto-cheia" src="marca/avatar-terracota.png" alt="">
  <div class="veu"></div>
  <span class="rotulo sobre">${c.nome}</span>
  <div class="espaco"></div>
  <h1 class="manchete sobre t-creme">Manchete sobre a foto com <span class="t-mostarda-clara">destaque</span></h1>
  <div class="rodape t-creme"><img class="logo" style="height:90px" src="marca/logo-sobre-imagem-creme.svg" alt="Negócios Creators"><span>@negocioscreators</span></div>
</section>` },
    citacao: { nome: 'Citação', html: c => `<section class="slide bg-${c.bg}">
  <div style="font-weight:800;font-size:260px;line-height:.6;color:${v(c.dest)}">“</div>
  <p class="titulo">Uma frase forte de quem viveu o case, entre aspas.</p>
  <div class="linha-flex">${pontos(v(c.dest), v(c.txt))}<p class="sub">Nome da pessoa · @perfil</p></div>
  ${rod(c, '')}
</section>` },
    dupla: { nome: 'Duas cores', html: c => `<section class="slide bg-${c.bg}" style="padding:0;gap:0">
  <div class="coluna" style="flex:1;padding:96px 88px 56px;justify-content:flex-end">
    <span class="adesivo" style="background:${v(c.txt)};color:${v(c.bg)};align-self:flex-start">antes</span>
    <h2 class="titulo">Como era <span style="color:${v(c.dest)}">antes</span></h2>
  </div>
  <div class="coluna" style="flex:1;padding:56px 88px 80px;background:${v(c.txt)};color:${v(c.bg)}">
    <h2 class="titulo">Como ficou depois</h2>
    <p class="corpo">Uma linha com o resultado e a fonte.</p>
  </div>
</section>` },
    cta: { nome: 'Chamada final', html: c => `<section class="slide bg-${c.bg} centro" style="justify-content:center">
  <div class="circulo" style="width:300px;height:300px;left:-110px;bottom:-110px;background:${v(c.dest)}"></div>
  <div class="circulo" style="width:180px;height:180px;right:-50px;top:120px;background:${v(c.txt)}"></div>
  <img class="logo sobre" style="height:190px" src="marca/logo-${logoPara(c.bg)}-transparente.svg" alt="Negócios Creators">
  <h2 class="titulo sobre" style="margin-top:40px">Bora dar o <span style="color:${v(c.dest)}">play</span>?</h2>
  <p class="sub sobre">Salva e manda pra quem precisa ver isso.</p>
  <p class="sub sobre" style="font-weight:800">@negocioscreators</p>
</section>` },
    branco: { nome: 'Em branco', html: c => `<section class="slide bg-${c.bg}">
  <h2 class="titulo">Título</h2>
</section>` },
  };

  const ELEMENTOS = {
    manchete: { nome: 'Manchete', html: '<h1 class="manchete livre" style="left:88px;top:420px;width:900px">Manchete nova</h1>' },
    titulo:   { nome: 'Título',   html: '<h2 class="titulo livre" style="left:88px;top:420px;width:900px">Título novo</h2>' },
    sub:      { nome: 'Subtítulo',html: '<p class="sub livre" style="left:88px;top:600px;width:860px">Subtítulo em uma linha</p>' },
    corpo:    { nome: 'Texto',    html: '<p class="corpo livre" style="left:88px;top:700px;width:860px">Texto corrido, com entrelinha confortável.</p>' },
    rotulo:   { nome: 'Rótulo',   html: '<span class="rotulo livre" style="left:88px;top:96px">' + PLAY + 'Editoria</span>' },
    nota:     { nome: 'Notinha (Caveat)', html: '<p class="nota livre t-terracota" style="left:640px;top:180px;transform:rotate(-6deg)">salva esse!</p>' },
    adesivo:  { nome: 'Adesivo',  html: '<span class="adesivo livre" style="left:640px;top:240px;background:var(--mostarda);color:var(--chocolate)">novo</span>' },
    numero:   { nome: 'Número grande', html: '<div class="numero livre t-mostarda" style="left:88px;top:300px">01</div>' },
    play:     { nome: 'Play', html: PLAY.replace('class="play"', 'class="play livre t-terracota" style="left:880px;top:96px"') },
    pontos:   { nome: 'Pontos cruzados', html: pontos().replace('class="pontos" viewBox="0 0 150 96" style="', 'class="pontos livre" viewBox="0 0 150 96" style="left:840px;top:110px;') },
    ponto:    { nome: 'Ponto mostarda', html: '<span class="ponto livre" style="left:88px;top:300px"></span>' },
    circulo:  { nome: 'Círculo', html: '<div class="circulo" style="width:360px;height:360px;right:-120px;top:-120px;background:var(--salvia)"></div>' },
    bloco:    { nome: 'Bloco de cor', html: '<div class="bloco livre" style="left:88px;top:760px;width:904px;background:var(--creme);color:var(--chocolate)"><p class="corpo">Texto dentro do bloco.</p></div>' },
    linha:    { nome: 'Linha', html: '<div class="linha livre t-mostarda" style="left:88px;top:380px"></div>' },
    foto:     { nome: 'Foto', html: '<img class="foto livre" style="left:88px;top:300px;width:600px;height:740px" src="marca/avatar-terracota.png" alt="">' },
  };

  const LOGOS = ['logo-terracota-transparente', 'logo-creme-transparente', 'logo-chocolate-transparente', 'logo-mostarda-transparente', 'logo-salvia-transparente',
    'logo-sem-frase-terracota-transparente', 'logo-sem-frase-creme-transparente', 'logo-sem-frase-chocolate-transparente', 'logo-sem-frase-mostarda-transparente', 'logo-sem-frase-salvia-transparente',
    'simbolo-terracota-transparente', 'simbolo-creme-transparente', 'simbolo-chocolate-transparente', 'simbolo-mostarda-transparente', 'simbolo-salvia-transparente',
    'logo-sobre-imagem-creme', 'simbolo-sobre-imagem-creme'];

  const CORES = [
    ['terracota', '#C8603A'], ['creme', '#F3EBDF'], ['chocolate', '#5A3A2E'],
    ['salvia', '#9CAF88'], ['mostarda', '#C99A2E'], ['mostarda-clara', '#F3D27A'], ['branco', '#FFFFFF'],
  ];

  window.NC_BLOCOS = { PLAY, pontos, COMBOS, LAYOUTS, ELEMENTOS, LOGOS, CORES, logoPara };
})();
