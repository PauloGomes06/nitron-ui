/* Nitron.ui — modal, confirmar, aviso, carregando e moldura do gadget. O CSS vem embutido (estilo.css). */
(function (N) {
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }

  function conteudo(alvo, c) {
    if (c == null) return;
    if (c instanceof Node) alvo.appendChild(c);
    else alvo.innerHTML = String(c);
  }

  var abertos = [];
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || !abertos.length) return;
    abertos[abertos.length - 1].fecharPorEsc();
  });

  /** Modal único das telas.
      Nitron.ui.modal({
        titulo, descricao, conteudo: "<html>" | Node, tamanho: "p" | "m" | "g",
        botoes: [{ texto, tipo: "primario" | "secundario" | "perigo", acao: async (m) => {...} | "fechar" }],
        aoFechar: () => {}
      })
      → { el, corpo, fechar(), bloquear(bool) }
      Enquanto a ação de um botão roda, o modal fica bloqueado (Esc, X e botões) e o botão mostra carregando.
      Se a ação lançar erro, a mensagem aparece dentro do modal e ele continua aberto. */
  function modal(o) {
    o = o || {};
    var fundo = el("div", "nui-fundo");
    var caixa = el("div", "nui-modal nui-" + (o.tamanho || "m"));
    caixa.setAttribute("role", "dialog");
    caixa.setAttribute("aria-modal", "true");

    var topo = el("div", "nui-topo");
    var tit = el("div", "nui-titulos", '<div class="nui-titulo">' + esc(o.titulo) + "</div>" +
      (o.descricao ? '<div class="nui-descricao">' + esc(o.descricao) + "</div>" : ""));
    var x = el("button", "nui-x", "&times;");
    x.setAttribute("aria-label", "Fechar");
    topo.appendChild(tit);
    topo.appendChild(x);

    var corpo = el("div", "nui-corpo");
    conteudo(corpo, o.conteudo);
    var erro = el("div", "nui-erro");
    erro.hidden = true;

    var rodape = el("div", "nui-rodape");
    var botoes = (o.botoes || [{ texto: "Fechar", tipo: "secundario", acao: "fechar" }]).map(function (b) {
      var bt = el("button", "nui-bt nui-bt-" + (b.tipo || "secundario"), esc(b.texto));
      rodape.appendChild(bt);
      return { def: b, el: bt };
    });

    caixa.appendChild(topo);
    caixa.appendChild(corpo);
    caixa.appendChild(erro);
    if (botoes.length) caixa.appendChild(rodape);
    fundo.appendChild(caixa);

    var bloqueado = false;
    var api = {
      el: caixa,
      corpo: corpo,
      bloquear: function (sim) {
        bloqueado = !!sim;
        x.disabled = bloqueado;
        botoes.forEach(function (b) { b.el.disabled = bloqueado; });
      },
      erro: function (msg) { erro.textContent = msg || ""; erro.hidden = !msg; },
      fechar: function () {
        if (!fundo.parentNode) return;
        fundo.parentNode.removeChild(fundo);
        abertos.splice(abertos.indexOf(api), 1);
        if (o.aoFechar) o.aoFechar();
      },
      fecharPorEsc: function () { if (!bloqueado) api.fechar(); }
    };

    x.onclick = function () { if (!bloqueado) api.fechar(); };
    /* Clique fora nao fecha (quem digitava perdia o que digitou): fecha no X, nos botoes e no Esc. */

    botoes.forEach(function (b) {
      b.el.onclick = async function () {
        if (b.def.acao === "fechar" || !b.def.acao) return api.fechar();
        api.erro("");
        api.bloquear(true);
        b.el.classList.add("nui-girando");
        try {
          var r = await b.def.acao(api);
          if (r !== false) api.fechar();
        } catch (e) {
          api.erro(e && e.message ? e.message : String(e));
        } finally {
          b.el.classList.remove("nui-girando");
          api.bloquear(false);
        }
      };
    });

    document.body.appendChild(fundo);
    abertos.push(api);
    var foco = caixa.querySelector("input,select,textarea") || (botoes.length && botoes[botoes.length - 1].el);
    if (foco) setTimeout(function () { foco.focus(); }, 0);
    return api;
  }

  /** await Nitron.ui.confirmar({ titulo, mensagem, confirmar: "Excluir", perigo: true }) → true/false */
  function confirmar(o) {
    o = o || {};
    return new Promise(function (resolve) {
      var respondeu = false;
      modal({
        titulo: o.titulo || "Confirmar",
        conteudo: '<p class="nui-msg">' + esc(o.mensagem) + "</p>",
        tamanho: "p",
        aoFechar: function () { if (!respondeu) resolve(false); },
        botoes: [
          { texto: o.cancelar || "Cancelar", tipo: "secundario", acao: "fechar" },
          { texto: o.confirmar || "Confirmar", tipo: o.perigo ? "perigo" : "primario", acao: function () { respondeu = true; resolve(true); } }
        ]
      });
    });
  }

  var pilha;
  /** Nitron.ui.avisar("Salvo.", "ok" | "erro" | "atencao", ms) — erro fica até clicar */
  function avisar(msg, tipo, ms) {
    if (!pilha || !pilha.parentNode) { pilha = el("div", "nui-avisos"); document.body.appendChild(pilha); }
    tipo = tipo || "ok";
    var a = el("div", "nui-aviso nui-aviso-" + tipo, esc(msg));
    a.onclick = function () { if (a.parentNode) a.parentNode.removeChild(a); };
    pilha.appendChild(a);
    var tempo = ms != null ? ms : (tipo === "erro" ? 0 : 4000);
    if (tempo) setTimeout(a.onclick, tempo);
    return a;
  }

  /** var fim = Nitron.ui.carregando(elemento?, "Buscando..."); ... fim(); */
  function carregando(alvo, texto) {
    var cobre = el("div", "nui-carregando" + (alvo ? "" : " nui-tela"), '<span class="nui-roda"></span><span>' + esc(texto || "Carregando...") + "</span>");
    var pai = alvo || document.body;
    if (alvo && getComputedStyle(alvo).position === "static") alvo.style.position = "relative";
    pai.appendChild(cobre);
    return function () { if (cobre.parentNode) cobre.parentNode.removeChild(cobre); };
  }

  /** Esconde barras e botões do gadget do Sankhya (reaplica por ~2s para pegar render tardio). */
  function esconderMoldura() {
    function aplica() {
      var $;
      try { $ = window.$ || (window.parent && window.parent.$) || (window.parent.parent && window.parent.parent.$); } catch (e) {}
      if (!$) return;
      var docs = [];
      try { if (window.parent && window.parent.document) docs.push(window.parent.document); } catch (e) {}
      try { if (window.parent.parent && window.parent.parent.document) docs.push(window.parent.parent.document); } catch (e) {}
      docs.forEach(function (doc) {
        try {
          // Painel de filtro do dash pela estrutura: o nome ofuscado do GWT muda a cada versao
          // (4.35 = GI-BUHVBCWC, 4.36 = GLVY3WB...). E o filho do .dyna-gadget com "Esconder ao atualizar".
          $(".dyna-gadget", doc).children().each(function () {
            if (/Esconder ao atualizar/.test(this.textContent || "")) this.style.display = "none";
          });
          $(".GI-BUHVBCWC", doc).css("display", "none");
          $(".GI-BUHVBPVC", doc).css("padding", "0");
          $(".VCompactBar", doc).css("display", "none");
          $(".DashWindow-TopBar", doc).css("display", "none");
          $(".chartConfigButton", doc).css("display", "none");
          $(".DashWindow", doc).css("margin-top", "-22px");
          $(".dyna-gadget", doc).css("padding", "0");
        } catch (e) {}
      });
    }
    aplica();
    var n = 0;
    var t = setInterval(function () { aplica(); if (++n >= 6) clearInterval(t); }, 400);
    botaoComponenteBI();
  }

  /* No lugar do botao da moldura que some acima: a engrenagem que leva a tela de Componentes de BI ja neste
     componente. So para quem tem acesso a tela (PermissaoAcessoSP.reset do recurso, decodificado pela funcao do
     proprio Sankhya, utxt, da janela que hospeda o dash: supervisor ou "C" liberado). O numero do componente vem
     no endereco do dash (nuGdg); a tela abre pelo workspace do Sankhya com a chave NUGDG (GadgetBuilder.loadByPK). */
  var RECURSO_BI = "br.com.sankhya.core.cfg.GadgetBuilder";
  function janelaCom(teste) {
    var l = [];
    try { l.push(window.top); } catch (e) {}
    try { l.push(window.parent.parent); } catch (e) {}
    try { l.push(window.parent); } catch (e) {}
    for (var i = 0; i < l.length; i++) { try { if (l[i] && teste(l[i])) return l[i]; } catch (e) {} }
    return null;
  }
  async function acessoComponentesBI() {
    var w = janelaCom(function (x) { return typeof x.utxt === "function"; });
    if (!w) return false;
    var rb = await N.sankhya.servico("PermissaoAcessoSP.reset", { resource: { id: RECURSO_BI } });
    var cod = rb && rb.authorizationSf && rb.authorizationSf.$;
    if (!cod) return false;
    var doc = new DOMParser().parseFromString(w.utxt(cod), "text/xml");
    var raiz = doc.getElementsByTagName("authorization")[0] || doc.documentElement;
    if (raiz.getAttribute("isSup") === "S") return true;
    var itens = raiz.getElementsByTagName("item");
    for (var i = 0; i < itens.length; i++)
      if (itens[i].getAttribute("name") === "C" && String(itens[i].getAttribute("status")) === "true") return true;
    return false;
  }
  async function botaoComponenteBI() {
    var nuGdg = +(new URLSearchParams(window.location.search).get("nuGdg") || 0);
    if (!nuGdg || document.getElementById("nui-botao-bi") || !(await acessoComponentesBI())) return;
    if (document.getElementById("nui-botao-bi")) return;
    var b = el("button", "nui-bi", '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>');
    b.id = "nui-botao-bi";
    b.type = "button";
    b.title = "Componente de BI " + nuGdg;
    b.setAttribute("aria-label", b.title);
    b.onclick = function () {
      var w = janelaCom(function (x) { return x.workspace && typeof x.workspace.openAppActivity === "function"; });
      if (w) w.workspace.openAppActivity(RECURSO_BI, { NUGDG: nuGdg });
    };
    document.body.appendChild(b);
  }

  /* Ícones dos botões (1.8.0): SVG 16 px na cor do texto do botão, desenhados aqui (traço 2, cantos redondos).
     U.icone("ok") devolve o HTML; nome desconhecido devolve "" (o botão fica só com o texto). Entra por innerHTML/v-html:
     é constante da biblioteca, sem dado de fora. Nada de "+" ou letra fazendo papel de ícone. */
  var ICONES = {
    ok: "M20 6 9 17l-5-5",
    x: "M18 6 6 18|M6 6l12 12",
    editar: "M12 20h9|M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z",
    baixar: "M12 3v12|M7 10l5 5 5-5|M5 21h14",
    caminhao: "M3 6h11v10H3z|M14 10h4l3 3v3h-7|M7 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4z|M17 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
    documento: "M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z|M14 3v5h5|M9 13h6|M9 17h6",
    prancheta: "M9 3h6v4H9z|M9 5H6a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-3|M9 12h6|M9 16h4",
    seta: "M5 12h14|M13 6l6 6-6 6",
    atualizar: "M20 11a8 8 0 1 0-2.3 5.7|M20 4v7h-7",
    refazer: "M4 12a8 8 0 0 1 13.7-5.7L20 8|M20 3v5h-5|M20 12a8 8 0 0 1-13.7 5.7L4 16|M4 21v-5h5",
    cadeado: "M5 11h14v10H5z|M8 11V7a4 4 0 0 1 7.6-1.7",
    arquivar: "M3 4h18v4H3z|M5 8v12h14V8|M10 12h4",
    abrir: "M14 4h6v6|M20 4l-9 9|M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
    clipe: "M21 11.5l-8.6 8.6a5 5 0 0 1-7-7l8.6-8.6a3.3 3.3 0 0 1 4.7 4.7l-8.6 8.6a1.7 1.7 0 0 1-2.4-2.4l7.8-7.8",
    mensagem: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
    verificado: "M9 12l2 2 4-4|M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z",
    lixeira: "M4 7h16|M10 11v6|M14 11v6|M6 7l1 13h10l1-13|M9 7V4h6v3",
    enviar: "M22 2 11 13|M22 2l-7 20-4-9-9-4z",
    imprimir: "M6 9V3h12v6|M6 18H4v-7h16v7h-2|M8 14h8v7H8z",
    buscar: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z|M21 21l-4.3-4.3"
  };
  function icone(nome) {
    var d = ICONES[nome];
    if (!d) return "";
    return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      d.split("|").map(function (p) { return '<path d="' + p + '"/>'; }).join("") + "</svg>";
  }
  icone.nomes = Object.keys(ICONES);

  N.ui = { modal: modal, confirmar: confirmar, avisar: avisar, carregando: carregando, esconderMoldura: esconderMoldura, esc: esc, icone: icone };
})(window.Nitron);
