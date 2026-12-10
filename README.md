# nitron-ui

Biblioteca das telas HTML5 do Sankhya da Nitron: chamadas ao gateway, modal, avisos e formatação.
Um arquivo, sem dependências, com o CSS embutido.

```html
<script>document.write('<script src="https://cdn.jsdelivr.net/gh/Nitronplast/nitron-ui@main/carregar.js?tela=MINHA-TELA&d=' +
  new Date().toISOString().slice(0, 10) + '"></script>');</script>
```

O dash **nunca diz a versão**: carrega o [`carregar.js`](carregar.js) com o nome da tela, e é lá que se decide o que cada
tela recebe (`PADRAO` = "1", a última 1.x; `TELAS` = exceções). Melhoria na 1.x chega em todos os dashes sozinha (o
`?d=` renova o cache do navegador uma vez por dia). Por isso **na 1.x só entra mudança compatível**. Se um dia vier
uma 2.0, muda o `PADRAO` ou põe as telas uma a uma em `TELAS`, sem republicar dash nenhum.
Testar outra versão num navegador só: localStorage `"nitron-ui:versao"` = `"1.5.0"` ou hash de commit.

**Publicar:** mudar `version` no `package.json` → `node build.mjs` → testes → commit → tag `vX.Y.Z` → push do main e da tag →
`curl https://purge.jsdelivr.net/gh/Nitronplast/nitron-ui@1/dist/nitron-ui.js` (sem isso o CDN segura a anterior por até 12 h).
Mexeu no `carregar.js`: push no main e `curl https://purge.jsdelivr.net/gh/Nitronplast/nitron-ui@main/carregar.js`.

**Endereço antigo:** o repositório era `PauloGomes06/nitron-ui` e foi para a organização em 10/12/2026. Telas já publicadas
ainda carregam `gh/PauloGomes06/nitron-ui@...`, que o GitHub e o jsDelivr redirecionam (testado com versão nova publicada
depois da transferência). O cache do jsDelivr é por endereço: até a última tela trocar, faça o purge **também** com
`PauloGomes06` no lugar de `Nitronplast` nos dois comandos acima. Não crie repositório `nitron-ui` na conta do Paulo: isso
mata o redirecionamento e derruba essas telas.
Antes da tag, dá para testar na HML pelo hash do commit (localStorage acima).

## Uso

```js
const S = Nitron.sankhya, U = Nitron.ui, F = Nitron.fmt;

U.esconderMoldura();                                   // tira as barras do gadget

const linhas = await S.loadView("AD_VW_MINHA_VIEW", {
  campos: "NUFIN,DTVENC,VLRDESDOB", where: "SITUACAO = 'LIBERADO'", ordem: "DTVENC", numericos: ["VLRDESDOB"]
});
await S.salvar("Financeiro", { NUFIN: 123 }, { CODCTABCOINT: 55 });   // altera (save nativo, com eventos e permissão)
const [novo] = await S.inserir("Parceiro", { NOMEPARC: "Cliente Exemplo", ATIVO: "S" }, { retornar: ["CODPARC"] });
// novo.CODPARC = código gerado; registro filho: { chavePai: { CODPARC: novo.CODPARC } }
await S.remover("Parceiro", { CODPARC: novo.CODPARC });             // exclui (removeRecord da tela nativa)
const msg = await S.executarAcao(100, { NUFIN: 123 });                // botão Java, dados em P_DADOS

U.modal({ titulo: "Trocar conta", conteudo: "<input id='c'>", botoes: [
  { texto: "Cancelar", acao: "fechar" },
  { texto: "Salvar", tipo: "primario", acao: async (m) => { await S.salvar(/*...*/); U.avisar("Salvo."); } }
]});
if (await U.confirmar({ titulo: "Excluir", mensagem: "Excluir o lançamento?", confirmar: "Excluir", perigo: true })) { /*...*/ }
U.avisar("Falha ao gravar.", "erro");
const fim = U.carregando(document.querySelector("#grade")); /* ... */ fim();

F.data(v); F.hora(v); F.dataHora(v, { curto: true }); F.num(v, { casas: 2 }); F.moeda(v); F.pct(v); F.duracao(min);
```

## Grade (lista de dados)

```js
const g = U.grade(document.querySelector("#lista"), {
  id: "titulos-receber",                       // guarda colunas, ordem e filtros de cada pessoa
  chave: "NUFIN", selecao: true, exportar: "titulos-receber",
  colunas: [
    { campo: "NUMNOTA", titulo: "Nota", tipo: "codigo" },
    { campo: "NOMEPARC", titulo: "Cliente" },
    { campo: "DTVENC", titulo: "Vencimento", tipo: "data" },
    { campo: "VLRDESDOB", titulo: "Valor", tipo: "moeda", total: true },
    { campo: "SITUACAO", titulo: "Situação", tipo: "situacao",
      situacoes: { LIBERADO: { texto: "Liberado", cor: "info" }, ATRASADO: { texto: "Atrasado", cor: "erro" } } },
    { campo: "NUFIN", titulo: "Nº único", tipo: "codigo", oculta: true }
  ],
  acoes: [{ texto: "Trocar conta", tipo: "primario", acao: async (linhas) => { /* ... */ } }]
});
g.dados(await S.loadView("AD_VW_MINHA_VIEW", { campos: "NUFIN,NUMNOTA,NOMEPARC,DTVENC,VLRDESDOB,SITUACAO" }));
```

Vem pronto: busca (sem acento), **Filtros** em modal montado pelas colunas (contém, de/até, marcar valores),
**filtros salvos com nome**, escolha e **ordem das Colunas** (arrastar o cabeçalho, ou no modal: arrastar a linha, ⤒ para o topo, setas de um em um), ordenação no cabeçalho, total no rodapé sobre o filtrado (a pessoa escolhe em Colunas → "Somar" quais colunas de valor somam; `total: true` é só o padrão; o Excel sai com a linha de total em SUBTOTAL), drill-down com `expandir` (clica abre abaixo da linha, clica fecha),
**paginação** (50/100/200 por página, guardado por pessoa; total e Excel sempre sobre tudo), seleção em massa com ações, e **Exportar Excel** (.xlsx com número, data e R$ de verdade, do que está na tela;
o gerador só é baixado no clique, e se falhar sai CSV).

Linha que não pode ser marcada: `selecionavel: (l) => l.NOSSONUM ? "Já tem boleto" : true` (não-`true` trava a caixinha;
texto vira a dica; "marcar todas" pula as travadas). Filtro de fora da grade (cards, abas): `g.filtrar(fn)` /
`g.filtrar(null)`, soma com busca e filtros; `g.semFiltroExterno()` devolve o que passa só nos filtros da grade (para
contar os cards) e `aoAtualizar: (g) => ...` avisa a cada mudança. Célula com HTML: `html: (v, l) => "..."` na coluna
(quem monta escapa); busca, filtro, ordem e Excel continuam no texto (`formatar` ou o tipo).

Tipos de coluna: `texto` · `codigo` (nº de nota/título, sem separador de milhar) · `num` · `moeda` · `pct` ·
`data` · `dataHora` · `situacao`. `formatar(v, linha)` sobrescreve a exibição.

**Onde ficam as preferências:** por padrão, no navegador (por computador). Para acompanhar a pessoa em qualquer
máquina, chame `Nitron.pref.usarSankhya()` antes de montar a grade: lê a view `AD_VW_NITPREF` (só as linhas do usuário
logado) e grava na tabela `AD_NITPREF` (usuário, chave, conteúdo JSON até 4000) pelo save nativo, uma gravação por chave
depois de 1,5 s parada. O navegador continua como cópia: sem a tabela, a tela segue só no navegador; gravação que falha
avisa uma vez. Quem ainda não tem nada no Sankhya começa com o que já tinha no navegador. Outro armazenamento:
`Nitron.pref.usar({ ler: async (chave) => ..., gravar: async (chave, obj) => ... })`.

| Função | Serviço do Sankhya |
|---|---|
| `loadView` | `CRUDServiceProvider.loadView` |
| `loadRecords` | `CRUDServiceProvider.loadRecords` |
| `salvar` (altera) e `inserir` (inclui) | `DatasetSP.save`, conforme a [documentação oficial](https://developer.sankhya.com.br/reference/post_salve) |
| `remover` | `DatasetSP.removeRecord`, o mesmo da tela nativa (não está na documentação; testado em homologação) |
| `executarAcao` | `ActionButtonsSP.executeJava` (botão de ação Java) |
| `servico(nome, corpo, { modulo })` | qualquer outro serviço, com a mesma fila e tratamento de erro |

Já resolvido aqui, para nenhuma tela repetir:
- **Uma chamada por vez** na sessão (o Sankhya cancela concorrentes).
- Resposta em **ISO-8859-1** com os acentos certos.
- `loadView` com `fields` no formato que o gateway respeita (lista em array é ignorada em silêncio).
- **Sessão da janela** (`mgeSession`) em toda chamada: sem ela o Sankhya 4.36 recusa gravação de serviço de outro módulo ("Não autorizado").
- Erro do ERP **sem HTML** e sem "Regra Personalizada:"; dentro do modal, aparece no próprio modal.
- Datas no **fuso de São Paulo** (aceita o `DD/MM/AAAA HH:MM:SS` do Sankhya); vazio = `—`.
- O Modal fecha com Esc, não fecha ao clicar fora e fica **bloqueado enquanto salva**.

Configuração opcional: `S.configurar({ lote: 30, tamParam: 0, mgeSession: false })` (`false` desliga o envio da sessão; um texto fixa o valor).

## Padrão de UX (1.6.0)

Catálogo vivo em [`demo/ux.html`](demo/ux.html): toda tela nova (HTML5 ou add-on) monta o visual com estas classes, e o CSS
da tela fica só com o que é exclusivo dela. Só classes **novas**: telas antigas não mudam.

- **Invólucro** `.nui-pagina`: leitura em 15 px, rótulo em 12 px (`--nui-t-leitura`, `--nui-t-rotulo`), grade em 14 px,
  `[hidden]` funcionando (o CSS do Sankhya vence o atributo) e `box-sizing`.
- **Cabeçalho e filtros**: `.nui-cabeca` + `.nui-nome-tela`, `.nui-barra` (campos, `.nui-espaco`, `.nui-status`),
  `.nui-abas` / `.nui-aba.sel`.
- **Resumo**: `.nui-cartoes` > `.nui-cartao` (`-ok`, `-atencao`, `-erro`).
- **Botões em níveis (1.8.0)**, cada um com cara própria para ação nunca parecer filtro:
  `.nui-bt-primario` (cheio, **um só** por grupo: a ação do momento) · `.nui-bt-acao` (contorno + ícone azul: outra decisão,
  ex. recusar) · `.nui-bt-consulta` (só texto azul: abrir nota, abrir portal, anexar) · `.nui-bt-perigo-leve` (texto
  vermelho, vai sozinho para o fim de `.nui-acoes`: fechar, excluir) · `.nui-bt-neutro` (cinza claro: atualizar, cancelar,
  tentar de novo). `.nui-bt-secundario` fica para filtro, colunas e exportar (o da grade). A ação da página (ex. "Novo
  caso") vai no `.nui-cabeca`, à direita do título, não na barra de filtros. Ícone no começo do botão com
  `U.icone(nome)` (`U.icone.nomes` lista os 20: ok, x, editar, baixar, caminhao, documento, prancheta, seta, atualizar,
  refazer, cadeado, arquivar, abrir, clipe, mensagem, verificado, lixeira, enviar, imprimir, buscar). Nada de "+" ou
  letra fazendo papel de ícone. No Vue: `<button class="nui-bt nui-bt-acao"><span class="nui-ico" v-html="icone('x')"></span>
  <span>Recusar</span></button>`, com `icone: U.icone` no `setup`. Tela que usa: `&min=1.8.0`.
- **Ações e formulário**: `.nui-acoes` (um único `.nui-bt-primario`; o resto pelos níveis acima), `.nui-painel` > `h2` +
  `.nui-ajuda` + `.nui-campo`, `.nui-par` (dois por linha, um abaixo de 560 px).
- **Detalhe**: `.nui-detalhe` > `.nui-duas-colunas` (uma abaixo de 1300 px), `.nui-secao`, `.nui-bloco`, `.nui-texto-pre`.
- **Mensagens**: `.nui-info` (`-ok`, `-atencao`, `-erro`) para o que precisa ficar visível; `U.avisar` para o que some.
- **Estados**: `.nui-estado` (`-erro`, `-sem-acesso`) com `<b>` o que aconteceu, `<p>` o motivo e o botão do próximo passo.
  Nenhum estado mudo: vazio diz por quê, erro diz a causa, sem acesso diz onde liberar.
- **Tela que depende desta versão** põe `&min=1.6.0` no endereço da nitron-ui: endereço novo não tem cache, então ela não
  pega a 1.5.x guardada do mesmo dia (o `?d=` só renova uma vez por dia).
- **Cores** só pelas variáveis `--nui-*`, sempre em par cor + fundo (`--nui-ok` / `--nui-ok-fundo`…). Número com `.nui-num`.

## Campo de pesquisa (1.7.0)

Todo campo de escolha (natureza, centro de resultado, TOP, produto...) usa pesquisa, como no Sankhya: ninguém sabe código de cabeça.

```js
const nat = U.pesquisa(document.querySelector("#natureza"), {
  tipo: "natureza",                 // natureza · centroResultado · tipoNegociacao · top · produto · parceiro · empresa
  filtro: null,                     // soma ao filtro do tipo, ex.: top com "this.TIPMOV = 'O'"
  valor: 3010105,                   // código inicial (opcional)
  aoEscolher: (codigo, registro) => { estado.codNat = codigo; }   // null quando limpa ou o código não existe
});
nat.valor(); nat.definir(3010104); nat.valido(); nat.destruir();
```

Digita código ou parte do nome e aparece a lista (setas + Enter); a lupa ou **F3** abre a pesquisa completa; ao sair do campo
o código é conferido e, se não existe ou está inativo, fica vermelho com o motivo (`valido() === false`: a tela não deve gravar).
Os dados vêm do `loadRecords` da entidade, com a permissão de quem está logado; natureza e centro de resultado só analíticos e
ativos; TGFTPV e TGFTOP só a última versão (DHALTER) ativa; a busca ignora acento ("producao" acha "Produção", 1.7.1). Tipo próprio: `{ entidade, codigo, descricao, where, extra, versionada, tabela }`.
**Em tela Vue**, passe um elemento vazio do template (o campo nasce dentro dele, e o Vue não mexe em filho que não criou), grave o
código no estado pelo `aoEscolher` e chame `destruir()` quando o painel fechar (a lista de sugestões fica no `body`).

## Desenvolver

`src/` → `node build.mjs` → `dist/nitron-ui.js`. Testes: `node teste/format.test.mjs`, `node teste/pref.test.mjs` e `demo/index.html`
(Sankhya simulado). Nova versão: ver **Publicar** no topo.
