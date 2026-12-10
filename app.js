// A regra do programa: entrada, leitura, cadastro, correção, busca e filtro.
// Na aula ninguém mexe aqui. O que é do seu escritório fica no config.js.
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };
  var COLUNAS_FIXAS = ["id", "titulo", "area", "tipo", "link", "criado_em", "criado_por", "arquivo_nome"];
  var LIMITE = 10 * 1024 * 1024; // o mesmo limite está no banco.sql
  var FORMATOS = {
    pdf: "application/pdf",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    odt: "application/vnd.oasis.opendocument.text",
  };
  var config = window.BIBLIOTECA;
  var banco = null;
  var usuario = null;
  var modelos = [];
  var areaAtiva = "";
  var emEdicao = null;
  var extras = [];
  var relogioRecado = null;
  var baseArquivos = ""; // endereço interno dos arquivos enviados
  var enviado = null; // arquivo que já subiu, mas cujo cadastro ainda não foi salvo
  var ocupado = false;

  // ---------- Ajudas ----------

  // Cria um elemento sempre com texto puro: HTML digitado por alguém nunca é executado.
  function criar(tag, classe, texto) {
    var el = document.createElement(tag);
    if (classe) el.className = classe;
    if (texto !== undefined && texto !== null) el.textContent = texto;
    return el;
  }

  function mostrarErro(id, texto) {
    $(id).textContent = texto || "";
    $(id).hidden = !texto;
  }

  function mostrarTela(id) {
    ["tela-aviso", "tela-entrada", "tela-lista"].forEach(function (t) { $(t).hidden = t !== id; });
    $("sair").hidden = id !== "tela-lista";
  }

  function recado(texto) {
    $("recado").textContent = texto;
    $("recado").hidden = false;
    clearTimeout(relogioRecado);
    relogioRecado = setTimeout(function () { $("recado").hidden = true; }, 4000);
  }

  function simplificar(texto) {
    return String(texto || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  }

  function linkSeguro(texto) {
    if (!/^https:\/\/\S+$/.test(texto || "")) return false;
    try { return new URL(texto).protocol === "https:"; } catch (e) { return false; }
  }

  // Nos arquivos enviados, o link guardado é o endereço interno e fechado do Supabase.
  function caminhoDoArquivo(m) {
    return m && m.link && m.link.indexOf(baseArquivos) === 0 ? m.link.slice(baseArquivos.length) : "";
  }

  function listaDeTextos(valor) {
    return Array.isArray(valor) ? valor.filter(function (v) { return typeof v === "string" && v.trim(); }) : [];
  }

  // Junta as opções do config.js com as já usadas no banco, sem repetir.
  function juntar(doConfig, coluna) {
    var usadas = modelos.map(function (m) { return m[coluna]; }).sort(function (a, b) { return a.localeCompare(b, "pt-BR"); });
    return Array.from(new Set(listaDeTextos(doConfig).concat(usadas)));
  }

  // ---------- Aparência vinda do config.js ----------

  function aplicarAparencia() {
    var nome = typeof config.nome === "string" && config.nome.trim() ? config.nome.trim() : "Biblioteca de modelos";
    $("nome").textContent = nome;
    document.title = nome;
    aplicarCor("principal", config.corPrincipal);
    aplicarCor("destaque", config.corDestaque);
  }

  function aplicarCor(papel, cor) {
    if (typeof cor !== "string" || !CSS.supports("color", cor)) return; // fica a cor padrão
    var tela = document.createElement("canvas").getContext("2d");
    tela.fillStyle = cor;
    tela.fillRect(0, 0, 1, 1);
    var p = tela.getImageData(0, 0, 1, 1).data;
    if (p[3] < 255) return;
    var luz = [0.2126, 0.7152, 0.0722].reduce(function (soma, peso, i) {
      var c = p[i] / 255;
      return soma + peso * (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
    }, 0);
    // Texto claro ou escuro, o que tiver mais contraste com a cor escolhida.
    var sobre = 1.05 / (luz + 0.05) >= (luz + 0.05) / 0.0625 ? "#ffffff" : "#14201c";
    document.documentElement.style.setProperty("--" + papel, cor);
    document.documentElement.style.setProperty("--sobre-" + papel, sobre);
  }

  // ---------- Conferência do config.js ----------

  function parar(titulo, texto, passos) {
    $("aviso-titulo").textContent = titulo;
    $("aviso-texto").textContent = texto;
    $("aviso-passos").replaceChildren.apply($("aviso-passos"), (passos || []).map(function (p) { return criar("li", "", p); }));
    mostrarTela("tela-aviso");
  }

  function temChaveSecreta(texto) {
    if (/sb_secret_/i.test(texto)) return true;
    // Chave antiga (começa com "eyJ"): o miolo diz se é a secreta.
    return (texto.match(/eyJ[\w-]+\.[\w-]+/g) || []).some(function (chave) {
      try {
        var miolo = atob(chave.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"));
        return JSON.parse(miolo).role !== "anon";
      } catch (e) { return false; }
    });
  }

  function conferirConfig() {
    if (!config || typeof config !== "object") {
      parar("O config.js está com um erro de digitação", "O programa não conseguiu ler o arquivo. Quase sempre é uma aspa ou uma vírgula apagada sem querer.", [
        "Abra o config.js no GitHub.",
        "Confira se todo texto está entre aspas e se cada linha termina com vírgula.",
        "Se não achar, clique em History, abra a versão anterior e copie o conteúdo dela.",
      ]);
      return null;
    }
    aplicarAparencia();

    if (temChaveSecreta(JSON.stringify(config))) {
      parar("Pare: essa é a chave secreta", "O config.js está com uma chave que ignora todas as proteções do banco. O programa não vai funcionar com ela.", [
        "No Supabase, abra Settings, depois API Keys, e apague essa chave secreta. Apagar só do arquivo não basta: ela fica no histórico do GitHub.",
        "Copie a chave que começa com sb_publishable_.",
        "Cole no config.js, no lugar da secreta, e confirme.",
      ]);
      return null;
    }

    // Aceita espaços ou sobras em volta do que foi colado.
    var endereco = String(config.endereco || "").match(/https:\/\/[a-z0-9-]+\.supabase\.co/i);
    var chave = String(config.chave || "").match(/sb_publishable_[\w-]+/);
    if (!endereco || !chave) {
      var falta = !endereco && !chave ? "o endereço e a chave" : !endereco ? "o endereço" : "a chave publishable";
      parar("Falta preencher o config.js", "A página está no ar. Para funcionar, ela ainda precisa saber onde fica o banco: falta " + falta + ".", [
        "No Supabase, abra a página inicial do seu projeto e clique em Copy, ao lado do endereço.",
        "Copie o Project URL (termina em .supabase.co) e a Publishable key (começa com sb_publishable_).",
        "No GitHub, abra o config.js, clique no lápis e cole cada um entre as aspas.",
        "Clique em Commit changes, espere um minuto e recarregue esta página.",
      ]);
      return null;
    }
    return { endereco: endereco[0].toLowerCase(), chave: chave[0] };
  }

  function lerExtras() {
    return (Array.isArray(config.camposExtras) ? config.camposExtras : []).filter(function (c) {
      var serve = c && /^[a-z_][a-z0-9_]*$/.test(c.coluna || "") && COLUNAS_FIXAS.indexOf(c.coluna) === -1;
      if (!serve) console.warn("Campo extra ignorado: a coluna deve ter só minúsculas, sem acento nem espaço.", c);
      return serve;
    });
  }

  // ---------- Faixa de segurança ----------

  async function conferirCadastroAberto(acesso) {
    var faixa = $("faixa");
    try {
      var resposta = await fetch(acesso.endereco + "/auth/v1/settings", { headers: { apikey: acesso.chave }, cache: "no-store" });
      if (!resposta.ok) throw new Error(resposta.status);
      var ajustes = await resposta.json();
      if (ajustes.disable_signup === true) { faixa.hidden = true; return; }
      faixa.textContent = "Cadastro aberto: qualquer pessoa consegue criar uma conta e ver a biblioteca. No Supabase, em Authentication, Sign In / Providers, desligue “Allow new users to sign up”, salve e recarregue esta página.";
    } catch (e) {
      faixa.textContent = "Não consegui conferir se o cadastro está fechado. Veja se o endereço e a chave do config.js estão certos e se o projeto está ativo no Supabase.";
    }
    faixa.hidden = false;
  }

  // ---------- Erros em português ----------

  function explicar(erro) {
    var codigo = erro && (erro.code || "");
    var texto = (erro && erro.message) || "";
    if (codigo === "invalid_credentials") return "E-mail ou senha não conferem.";
    if (codigo === "email_not_confirmed") return "Este e-mail ainda não foi confirmado. No Supabase, apague o usuário e crie de novo com “Auto confirm user?” marcado.";
    if (codigo === "user_banned") return "Este acesso está bloqueado.";
    if (/rate_limit/.test(codigo)) return "Muitas tentativas seguidas. Espere um minuto e tente de novo.";
    if (codigo === "PGRST205" || codigo === "42P01") return "A tabela ainda não existe no banco. Cole o banco.sql no SQL Editor do Supabase e clique em Run.";
    if (codigo === "PGRST204" && /arquivo_nome/.test(texto)) return "O banco ainda não tem lugar para arquivos. Cole o banco.sql no SQL Editor do Supabase e clique em Run.";
    if (codigo === "PGRST204" || codigo === "42703") return "O banco ainda não tem um dos campos extras do config.js. Cole o campo-novo.sql no SQL Editor do Supabase, clique em Run e tente de novo.";
    if (codigo === "42501") return "O banco não deu permissão. Cole o banco.sql no SQL Editor do Supabase, clique em Run e tente de novo.";
    if (codigo === "23514" || codigo === "23502") return "O banco recusou o cadastro: confira se tudo foi preenchido e se o link começa com https://.";
    if (codigo === "PGRST301" || codigo === "PGRST303") return "Sua entrada venceu. Clique em Sair e entre de novo.";
    if (/invalid api key/i.test(texto)) return "A chave do config.js não é deste projeto. Copie de novo a chave publishable no Supabase.";
    if (/fetch|network|load failed/i.test(texto)) return "O banco não respondeu. Confira a internet. Se a biblioteca ficou dias sem uso, o Supabase pode ter pausado o projeto: abra o painel e retome.";
    console.error(erro);
    return "Algo não funcionou. Recarregue a página e tente de novo." + (codigo ? " (código " + codigo + ")" : "");
  }

  function explicarEnvio(erro) {
    var texto = (erro && erro.message) || "";
    var codigo = String((erro && (erro.statusCode || erro.status)) || "");
    if (codigo === "413" || /maximum allowed size|too large/i.test(texto)) return "O arquivo passa de 10 MB. Reduza o tamanho ou cole um link.";
    if (codigo === "415" || /mime type/i.test(texto)) return "Esse tipo de arquivo não é aceito. Envie Word, PDF ou ODT.";
    if (/bucket not found/i.test(texto)) return "O banco ainda não tem lugar para arquivos. Cole o banco.sql no SQL Editor do Supabase e clique em Run.";
    if (/row-level security/i.test(texto)) return "O banco não deu permissão para o arquivo. Cole o banco.sql no SQL Editor do Supabase e clique em Run.";
    if (/jwt|token/i.test(texto)) return "Sua entrada venceu. Clique em Sair e entre de novo.";
    if (/object not found/i.test(texto)) return "O arquivo não está mais no Supabase. Corrija o modelo e envie de novo.";
    return explicar(erro);
  }

  // ---------- Leitura ----------

  async function carregar() {
    mostrarErro("erro-lista", "");
    $("contagem").textContent = "Carregando...";
    var todos = [];
    var passo = 1000; // o Supabase entrega até mil linhas por vez
    for (var inicio = 0; ; inicio += passo) {
      var r = await banco.from("modelos").select("*").order("criado_em", { ascending: false }).order("id").range(inicio, inicio + passo - 1);
      if (r.error) {
        $("contagem").textContent = "";
        $("vazio").hidden = true;
        mostrarErro("erro-lista", explicar(r.error));
        return;
      }
      todos = todos.concat(r.data);
      if (r.data.length < passo) break;
    }
    modelos = todos;
    desenhar();
  }

  // ---------- Lista, busca e filtros ----------

  function preencherSelect(select, opcoes, primeira, escolhida) {
    select.replaceChildren();
    var inicial = criar("option", "", primeira);
    inicial.value = "";
    select.append(inicial);
    opcoes.forEach(function (o) {
      var op = criar("option", "", o);
      op.value = o;
      select.append(op);
    });
    select.value = opcoes.indexOf(escolhida) >= 0 ? escolhida : "";
  }

  function desenhar() {
    var areas = juntar(config.areas, "area");
    if (areas.indexOf(areaAtiva) === -1) areaAtiva = "";
    preencherSelect($("filtro-tipo"), juntar(config.tipos, "tipo"), "Todos os tipos", $("filtro-tipo").value);

    $("abas").replaceChildren.apply($("abas"), [""].concat(areas).map(function (a) {
      var aba = criar("button", "aba", a || "Todas");
      aba.type = "button";
      aba.setAttribute("aria-pressed", String(a === areaAtiva));
      aba.addEventListener("click", function () {
        areaAtiva = a;
        $("abas").querySelectorAll(".aba").forEach(function (b) { b.setAttribute("aria-pressed", String(b === aba)); });
        desenharLista();
      });
      return aba;
    }));
    desenharLista();
  }

  function desenharLista() {
    var palavras = simplificar($("busca").value).split(/\s+/).filter(Boolean);
    var tipo = $("filtro-tipo").value;
    var achados = modelos.filter(function (m) {
      if (areaAtiva && m.area !== areaAtiva) return false;
      if (tipo && m.tipo !== tipo) return false;
      var tudo = simplificar([m.titulo, m.area, m.tipo].concat(extras.map(function (c) { return m[c.coluna]; })).join(" "));
      return palavras.every(function (p) { return tudo.indexOf(p) >= 0; });
    });

    $("lista").replaceChildren.apply($("lista"), achados.map(linha));
    $("contagem").textContent = achados.length === 1 ? "1 modelo" : achados.length + " modelos";
    $("contagem").hidden = !achados.length;
    $("vazio").hidden = achados.length > 0;
    $("vazio-texto").textContent = modelos.length ? "Nenhum modelo com essa busca." : "A biblioteca está vazia. Cadastre o primeiro modelo.";
    $("vazio-botao").textContent = modelos.length ? "Limpar busca e filtros" : "Cadastrar modelo";
  }

  function linha(m) {
    var item = criar("li", "modelo");
    var corpo = criar("div", "modelo-corpo");
    corpo.append(criar("h3", "", m.titulo));
    corpo.append(criar("p", "modelo-dados", m.area + " · " + m.tipo + " · cadastrado em " + new Date(m.criado_em).toLocaleDateString("pt-BR")));
    extras.forEach(function (c) {
      if (!m[c.coluna]) return;
      var p = criar("p", "modelo-extra");
      p.append(criar("b", "", (c.nome || c.coluna) + ": "), String(m[c.coluna]));
      corpo.append(p);
    });

    var acoes = criar("div", "modelo-acoes");
    if (caminhoDoArquivo(m)) {
      var baixar = criar("button", "botao-simples", "Abrir arquivo");
      baixar.type = "button";
      baixar.setAttribute("aria-label", "Abrir arquivo: " + m.titulo);
      baixar.addEventListener("click", function () { abrirArquivo(m, baixar); });
      acoes.append(baixar);
    } else if (linkSeguro(m.link)) {
      var abrir = criar("a", "botao-simples", "Abrir arquivo");
      abrir.href = m.link;
      abrir.target = "_blank";
      abrir.rel = "noopener noreferrer";
      abrir.setAttribute("aria-label", "Abrir arquivo: " + m.titulo);
      acoes.append(abrir);
    }
    var corrigir = criar("button", "botao-texto", "Corrigir");
    corrigir.type = "button";
    corrigir.setAttribute("aria-label", "Corrigir: " + m.titulo);
    corrigir.addEventListener("click", function () { abrirJanela(m); });
    acoes.append(corrigir);
    item.append(corpo, acoes);
    return item;
  }

  // ---------- Arquivos enviados ----------

  // Pede ao Supabase um endereço que vale por um minuto e baixa com o nome original.
  async function abrirArquivo(m, botao) {
    botao.disabled = true;
    mostrarErro("erro-lista", "");
    var r = await banco.storage.from("modelos").createSignedUrl(caminhoDoArquivo(m), 60);
    botao.disabled = false;
    if (r.error) {
      mostrarErro("erro-lista", explicarEnvio(r.error));
      $("erro-lista").scrollIntoView({ block: "center" });
      return;
    }
    location.href = r.data.signedUrl + "&download=" + encodeURIComponent(m.arquivo_nome || caminhoDoArquivo(m));
  }

  function formatoDe(arquivo) {
    return (arquivo.name.match(/\.([a-z]+)$/i) || ["", ""])[1].toLowerCase();
  }

  function problemaNoArquivo(arquivo) {
    if (!FORMATOS.hasOwnProperty(formatoDe(arquivo))) return "Esse tipo de arquivo não é aceito. Envie Word (.doc ou .docx), PDF ou ODT.";
    if (arquivo.size > LIMITE) return "O arquivo tem " + (arquivo.size / 1048576).toFixed(1).replace(".", ",") + " MB e o limite é 10 MB. Reduza o tamanho ou cole um link.";
    if (!arquivo.size) return "O arquivo está vazio. Confira se escolheu o certo.";
    return "";
  }

  // Guarda com um código único; o nome original fica só no cadastro.
  async function enviarArquivo(arquivo) {
    var formato = formatoDe(arquivo);
    var caminho = crypto.randomUUID() + "." + formato;
    var r = await banco.storage.from("modelos").upload(caminho, new Blob([arquivo], { type: FORMATOS[formato] }));
    if (r.error) throw r.error;
    return { arquivo: arquivo, link: baseArquivos + caminho };
  }

  function mostrarOrigem() {
    $("bloco-arquivo").hidden = !$("origem-arquivo").checked;
    $("bloco-link").hidden = $("origem-arquivo").checked;
    mostrarErro("erro-modelo", "");
  }

  function ocupar(texto) {
    ocupado = !!texto;
    $("andamento").textContent = texto || "";
    $("andamento").hidden = !texto;
    $("form-modelo").querySelectorAll("input, select, button").forEach(function (c) { c.disabled = ocupado; });
  }

  // ---------- Cadastro e correção ----------

  function abrirJanela(m) {
    emEdicao = m || null;
    $("janela-titulo").textContent = m ? "Corrigir modelo" : "Cadastrar modelo";
    $("salvar").textContent = m ? "Salvar correção" : "Salvar modelo";
    $("titulo").value = m ? m.titulo : "";
    var caminho = caminhoDoArquivo(m);
    enviado = null;
    $("arquivo").value = "";
    $("link").value = m && !caminho ? m.link : "";
    $("origem-arquivo").checked = !m || !!caminho;
    $("origem-link").checked = !$("origem-arquivo").checked;
    $("arquivo-atual").hidden = !caminho;
    $("arquivo-atual").textContent = caminho ? "Arquivo atual: " + (m.arquivo_nome || "sem nome") + ". Escolha outro só se quiser trocar." : "";
    mostrarOrigem();
    preencherSelect($("area"), juntar(config.areas, "area"), "Escolha", m ? m.area : areaAtiva);
    preencherSelect($("tipo"), juntar(config.tipos, "tipo"), "Escolha", m ? m.tipo : "");
    extras.forEach(function (c) { $("extra-" + c.coluna).value = (m && m[c.coluna]) || ""; });
    mostrarErro("erro-modelo", "");
    $("janela").showModal();
    $("titulo").focus();
  }

  function montarExtras() {
    extras.forEach(function (c) {
      var rotulo = criar("label", "", (c.nome || c.coluna) + " (opcional)");
      rotulo.htmlFor = "extra-" + c.coluna;
      var campo = criar("input");
      campo.type = "text";
      campo.id = "extra-" + c.coluna;
      campo.autocomplete = "off";
      $("extras").append(rotulo, campo);
    });
  }

  async function salvar(evento) {
    evento.preventDefault();
    if (ocupado) return;
    var comArquivo = $("origem-arquivo").checked;
    var arquivo = comArquivo ? $("arquivo").files[0] : null;
    var mantem = comArquivo && !arquivo && caminhoDoArquivo(emEdicao);
    var dados = { titulo: $("titulo").value.trim(), area: $("area").value, tipo: $("tipo").value };
    if (!comArquivo) dados.link = $("link").value.trim();
    var faltando = ["titulo", "area", "tipo"].concat(comArquivo ? [] : "link").filter(function (c) { return !dados[c]; })[0];
    if (!faltando && comArquivo && !arquivo && !mantem) faltando = "arquivo";
    if (faltando) {
      mostrarErro("erro-modelo", { titulo: "Escreva o título.", area: "Escolha a área.", tipo: "Escolha o tipo de peça.", link: "Cole o link do arquivo.", arquivo: "Escolha o arquivo no seu computador." }[faltando]);
      $(faltando).focus();
      return;
    }
    var problema = arquivo ? problemaNoArquivo(arquivo) : "";
    if (problema) {
      mostrarErro("erro-modelo", problema);
      $("arquivo").focus();
      return;
    }
    if (!comArquivo && !linkSeguro(dados.link)) {
      mostrarErro("erro-modelo", "O link precisa começar com https:// e não ter espaços.");
      $("link").focus();
      return;
    }
    extras.forEach(function (c) { dados[c.coluna] = $("extra-" + c.coluna).value.trim() || null; });

    mostrarErro("erro-modelo", "");
    if (arquivo) {
      // Se o arquivo já subiu e só o cadastro falhou, não envia outra vez.
      if (!enviado || enviado.arquivo !== arquivo) {
        ocupar("Enviando o arquivo... Não feche esta janela.");
        try {
          enviado = await enviarArquivo(arquivo);
        } catch (erro) {
          ocupar("");
          mostrarErro("erro-modelo", "O arquivo não foi enviado e nada foi cadastrado. " + explicarEnvio(erro));
          return;
        }
      }
      dados.link = enviado.link;
      dados.arquivo_nome = arquivo.name;
    } else if (!comArquivo && caminhoDoArquivo(emEdicao)) {
      dados.arquivo_nome = null;
    }

    ocupar("Salvando...");
    var pedido = emEdicao ? banco.from("modelos").update(dados).eq("id", emEdicao.id) : banco.from("modelos").insert(dados);
    var r = await pedido.select().single();
    ocupar("");
    if (r.error) {
      mostrarErro("erro-modelo", (arquivo ? "O arquivo foi enviado, mas o cadastro não foi salvo. Clique em salvar de novo: ele não será enviado outra vez. " : "") + explicar(r.error));
      return;
    }
    enviado = null;

    if (emEdicao) modelos = modelos.map(function (m) { return m.id === r.data.id ? r.data : m; });
    else { modelos = [r.data].concat(modelos); limparFiltros(); }
    $("janela").close();
    desenhar();
    recado(emEdicao ? "Correção salva." : "Modelo cadastrado.");
  }

  function limparFiltros() {
    $("busca").value = "";
    $("filtro-tipo").value = "";
    areaAtiva = "";
  }

  // ---------- Entrada e saída ----------

  async function entrar(evento) {
    evento.preventDefault();
    var botao = evento.target.querySelector("button");
    botao.disabled = true;
    mostrarErro("erro-entrada", "");
    var r = await banco.auth.signInWithPassword({ email: $("email").value.trim(), password: $("senha").value });
    botao.disabled = false;
    if (r.error) mostrarErro("erro-entrada", explicar(r.error));
    else $("senha").value = "";
  }

  function trocarUsuario(sessao) {
    var novo = sessao ? sessao.user.id : null;
    if (novo && novo === usuario) return; // só renovou a entrada
    usuario = novo;
    modelos = [];
    $("lista").replaceChildren();
    if (!novo) {
      if ($("janela").open) $("janela").close();
      mostrarTela("tela-entrada");
      return;
    }
    limparFiltros();
    mostrarTela("tela-lista");
    carregar();
  }

  // ---------- Início ----------

  var acesso = conferirConfig();
  if (!acesso) return;
  extras = lerExtras();
  montarExtras();
  baseArquivos = acesso.endereco + "/storage/v1/object/authenticated/modelos/";
  banco = window.supabase.createClient(acesso.endereco, acesso.chave);

  $("form-entrada").addEventListener("submit", entrar);
  $("form-modelo").addEventListener("submit", salvar);
  $("sair").addEventListener("click", function () { banco.auth.signOut({ scope: "local" }); });
  $("novo").addEventListener("click", function () { abrirJanela(null); });
  $("cancelar").addEventListener("click", function () { $("janela").close(); });
  $("janela").addEventListener("cancel", function (e) { if (ocupado) e.preventDefault(); });
  $("origem-arquivo").addEventListener("change", mostrarOrigem);
  $("origem-link").addEventListener("change", mostrarOrigem);
  $("busca").addEventListener("input", desenharLista);
  $("filtro-tipo").addEventListener("change", desenharLista);
  $("vazio-botao").addEventListener("click", function () {
    if (!modelos.length) { abrirJanela(null); return; }
    limparFiltros();
    desenhar();
  });

  conferirCadastroAberto(acesso);
  // O setTimeout evita travar a biblioteca do Supabase enquanto ela avisa da entrada.
  banco.auth.onAuthStateChange(function (_evento, sessao) { setTimeout(trocarUsuario, 0, sessao); });
})();
