// Login demonstrativo, baseado no código original da Letícia.
const demoLoginKey = "nexo-demo-authenticated";
if (document.body.dataset.requiresLogin === "true" && sessionStorage.getItem(demoLoginKey) !== "true") {
  window.location.replace("index.html");
}
const loginForm = document.querySelector("#loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", function(event) {
    event.preventDefault();
    const usuario = document.getElementById("email").value.trim();
    const senha = document.getElementById("senha").value;
    if (usuario !== "admin" || senha !== "admin") {
      document.getElementById("loginErro").hidden = false;
      return;
    }
    sessionStorage.setItem(demoLoginKey, "true");
    window.location.assign("inicio.html");
  });
}
const logoutLink = document.querySelector("#logout");
if (logoutLink) {
  logoutLink.addEventListener("click", function(event) {
    event.preventDefault();
    sessionStorage.removeItem(demoLoginKey);
    window.location.assign("index.html");
  });
}
// Registro e acompanhamento. A lista fica no navegador, não em um servidor.
const form = document.querySelector("#ocorrenciaForm");
if (form) {
  const chave = "nexo-ocorrencias-demo-v1";
  let ocorrencias = JSON.parse(localStorage.getItem(chave) || "[]");
  const campo = function(id) { return document.getElementById(id); };
  const setoresDisponiveis = Array.from(campo("setor").options).map(function(opcao) { return opcao.value; }).filter(Boolean);
  const categorias = {"Físico":"fisico", "Químico":"quimico", "Biológico":"biologico", "Ergonômico":"ergonomico", "Psicossocial":"ergonomico", "Mecânico / Acidentes":"acidente", "Não classificado":"sem-categoria"};
  const departamentosDisponiveis = ["Manutenção Mecânica", "Manutenção Elétrica", "Manutenção Predial", "Segurança do Trabalho", "Liderança", "Engenharia e Processos", "Qualidade", "Logística", "Almoxarifado", "Compras", "RH e Treinamento", "Serviço Social", "CIPA e Brigada", "TI"];
  const etapas = ["Encaminhada", "Em atendimento", "Aguardando verificação", "Encerrada"];
  function dataHoje() {
    const hoje = new Date();
    return hoje.getFullYear() + "-" + String(hoje.getMonth() + 1).padStart(2, "0") + "-" + String(hoje.getDate()).padStart(2, "0");
  }
  campo("data").value = dataHoje();
  // Uma página de painel, com seções alternadas pelo menu.
  const secoes = ["inicio", "registro", "painel", "relatorios"];
  function mostrarAba() {
    let aba = location.hash.slice(1);
    if (!secoes.includes(aba)) aba = "inicio";
    for (const id of secoes) campo(id).hidden = id !== aba;
    for (const link of document.querySelectorAll(".menu a[href^='#']")) {
      const ativo = link.getAttribute("href") === "#" + aba;
      link.classList.toggle("ativa", ativo);
      if (ativo) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
  }
  window.addEventListener("hashchange", mostrarAba);
  mostrarAba();
  function criarApoios(container, selecionados, principal) {
    container.textContent = "";
    for (const departamento of departamentosDisponiveis) {
      const label = document.createElement("label");
      const check = document.createElement("input");
      check.type = "checkbox";
      check.value = departamento;
      check.disabled = departamento === principal;
      check.checked = !check.disabled && selecionados.includes(departamento);
      label.appendChild(check);
      label.appendChild(document.createTextNode(departamento));
      container.appendChild(label);
    }
  }
  function lerApoios(container) {
    return Array.from(container.querySelectorAll("input:checked:not(:disabled)")).map(function(check) { return check.value; });
  }
  const apoiosRegistro = campo("apoiosRegistro");
  criarApoios(apoiosRegistro, [], "");
  campo("responsavel").addEventListener("change", function() {
    criarApoios(apoiosRegistro, lerApoios(apoiosRegistro), this.value);
  });
  function cienciaDe(item) {
    return ["Segurança do Trabalho", "Liderança"].filter(function(area) {
      return area !== item.responsavel && !(item.apoios || []).includes(area);
    }).join(" e ") || "—";
  }
  function horario() { return new Date().toLocaleString("pt-BR"); }
  function normalizar(texto) { return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
  campo("limparDados").addEventListener("click", function() {
    if (!confirm("Apagar todos os registros de demonstração deste navegador?")) return;
    ocorrencias = [];
    salvar();
    campo("mensagem").textContent = "";
    exibir();
  });

  function salvar() {
    localStorage.setItem(chave, JSON.stringify(ocorrencias));
  }
  function adicionarTexto(elemento, tag, texto) {
    const item = document.createElement(tag);
    item.textContent = texto; // Evita interpretar textos digitados como HTML.
    elemento.appendChild(item);
  }
  function categoriaDe(item) {
    // Compatibilidade com registros das versões anteriores.
    return item.categoria === "Acidente" ? "Mecânico / Acidentes" : (item.categoria || "Não classificado");
  }
  function resumoSetores(itens) {
    return setoresDisponiveis.map(function(setor) {
      const registros = itens.filter(function(item) { return item.setor === setor; });
      return {setor: setor, registros: registros, total: registros.length, abertas: registros.filter(function(item) { return item.status !== "Encerrada"; }).length};
    });
  }
  function barraResumo(container, nome, quantidade, maximo, cor) {
    const linha = document.createElement("div");
    linha.className = "barra-rel";
    adicionarTexto(linha, "span", nome);
    const barra = document.createElement("progress");
    barra.max = maximo || 1;
    barra.value = quantidade;
    barra.setAttribute("aria-label", nome + ": " + quantidade);
    if (cor) barra.classList.add("risco-" + cor);
    linha.appendChild(barra);
    adicionarTexto(linha, "strong", String(quantidade));
    container.appendChild(linha);
  }
  // Relatório calculado a partir dos registros, sem depender dos filtros do painel.
  function atualizarRelatorio() {
    const total = ocorrencias.length;
    const encerradas = ocorrencias.filter(function(item) { return item.status === "Encerrada"; }).length;
    campo("relTotal").textContent = total;
    campo("relAbertas").textContent = total - encerradas;
    campo("relEncerradas").textContent = encerradas;
    campo("relTaxa").textContent = total ? Math.round(encerradas / total * 100) + "%" : "—";
    const tipos = campo("relTipos");
    tipos.textContent = "";
    for (const tipo of ["Acidente", "Incidente", "Quase acidente", "Condição insegura"]) {
      const quantidade = ocorrencias.filter(function(item) { return item.tipo === tipo; }).length;
      const linha = document.createElement("div");
      linha.className = "barra-rel";
      adicionarTexto(linha, "span", tipo);
      const barra = document.createElement("progress");
      barra.max = total || 1;
      barra.value = quantidade;
      barra.setAttribute("aria-label", tipo + ": " + quantidade);
      linha.appendChild(barra);
      adicionarTexto(linha, "strong", String(quantidade));
      tipos.appendChild(linha);
    }
    const relSetores = campo("relSetores");
    relSetores.textContent = "";
    const setoresOrdenados = resumoSetores(ocorrencias).filter(function(area) { return area.total > 0; }).sort(function(a,b) { return b.total - a.total || a.setor.localeCompare(b.setor, "pt-BR"); });
    for (const area of setoresOrdenados) barraResumo(relSetores, area.setor, area.total, setoresOrdenados[0].total);
    if (!setoresOrdenados.length) adicionarTexto(relSetores, "p", "Nenhum registro.");
    const relCategorias = campo("relCategorias");
    relCategorias.textContent = "";
    for (const categoria of Object.keys(categorias)) barraResumo(relCategorias, categoria, ocorrencias.filter(function(item) { return categoriaDe(item) === categoria; }).length, total, categorias[categoria]);
    const tabela = campo("relDepartamentos");
    tabela.textContent = "";
    const departamentos = [...new Set(ocorrencias.map(function(item) { return item.responsavel; }))].sort();
    for (const departamento of departamentos) {
      const itens = ocorrencias.filter(function(item) { return item.responsavel === departamento; });
      const fechados = itens.filter(function(item) { return item.status === "Encerrada"; }).length;
      const linha = document.createElement("tr");
      for (const valor of [departamento, itens.length, itens.length - fechados, fechados]) {
        adicionarTexto(linha, "td", String(valor));
      }
      tabela.appendChild(linha);
    }
    if (!departamentos.length) {
      const linha = document.createElement("tr");
      const celula = document.createElement("td");
      celula.colSpan = 4;
      celula.textContent = "Nenhuma ocorrência registrada.";
      linha.appendChild(celula);
      tabela.appendChild(linha);
    }
  }
  campo("imprimirRelatorio").addEventListener("click", function() { window.print(); });
  function exibir() {
    const lista = campo("lista");
    lista.textContent = "";
    let pendentes = 0, urgentes = 0, encerradas = 0;
    for (const item of ocorrencias) {
      if (item.status === "Encerrada") { encerradas++; }
      else {
        pendentes++;
        if (item.prioridade === "Alta" || item.prioridade === "Urgente") { urgentes++; }
      }
      if (campo("filtroStatus").value && item.status !== campo("filtroStatus").value) { continue; }
      if (campo("filtroPrioridade").value && item.prioridade !== campo("filtroPrioridade").value) { continue; }
      if (campo("filtroSetor").value && item.setor !== campo("filtroSetor").value) continue;
      const textoBusca = [item.protocolo, item.setor, item.responsavel, ...(item.apoios || [])].join(" ");
      if (!normalizar(textoBusca).includes(normalizar(campo("busca").value.trim()))) continue;
      const card = document.createElement("article");
      card.className = "ocorrencia " + item.prioridade.toLowerCase();
      adicionarTexto(card, "h3", item.protocolo + " — " + item.tipo);
      adicionarTexto(card, "p", "Local: " + item.setor + " | Data: " + item.data.split("-").reverse().join("/"));
      adicionarTexto(card, "p", "Categoria de risco: " + categoriaDe(item));
      adicionarTexto(card, "p", "Descrição: " + item.descricao);
      adicionarTexto(card, "p", "Prioridade: " + item.prioridade + " | Situação: " + item.status);
      adicionarTexto(card, "p", "Responsável pela solução: " + item.responsavel);
      adicionarTexto(card, "p", "Departamentos de apoio: " + ((item.apoios || []).join(", ") || "Nenhum"));
      adicionarTexto(card, "p", "Ciência simulada: " + cienciaDe(item));
      for (const etapa of etapas) {
        if (item.horarios && item.horarios[etapa]) adicionarTexto(card, "p", etapa + ": " + item.horarios[etapa]);
      }
      const progresso = document.createElement("ol");
      progresso.className = "etapas";
      for (const etapa of etapas) {
        const li = document.createElement("li");
        const indice = etapas.indexOf(etapa);
        const atual = etapas.indexOf(item.status);
        li.textContent = (indice < atual ? "✓ " : indice === atual ? "● " : "○ ") + etapa;
        if (indice <= atual) li.className = "atingida";
        progresso.appendChild(li);
      }
      card.appendChild(progresso);
      if (item.status === "Encaminhada" || item.status === "Em atendimento") {
        const painelApoio = document.createElement("details");
        adicionarTexto(painelApoio, "summary", "Alterar departamentos de apoio");
        const checks = document.createElement("div");
        checks.className = "apoios";
        criarApoios(checks, item.apoios || [], item.responsavel);
        painelApoio.appendChild(checks);
        const guardar = document.createElement("button");
        guardar.type = "button";
        guardar.textContent = "Salvar departamentos de apoio";
        guardar.addEventListener("click", function() {
          item.apoios = lerApoios(checks);
          item.ciencia = cienciaDe(item);
          salvar(); exibir();
        });
        painelApoio.appendChild(guardar);
        card.appendChild(painelApoio);
      }
      if (item.acao) { adicionarTexto(card, "p", "Providência: " + item.acao); }
      const passo = etapas.indexOf(item.status);
      if (item.status === "Encerrada") {
        adicionarTexto(card, "p", "✓ OK — Ocorrência finalizada e verificada (simulação).");
        if (item.verificacao) { adicionarTexto(card, "p", "Verificação: " + item.verificacao); }
        card.classList.add("finalizada");
      }
      if (passo >= 0 && passo < etapas.length - 1) {
        let providencia;
        if (passo === 1) {
          const label = document.createElement("label");
          label.textContent = "Providência realizada (fictícia)";
          providencia = document.createElement("textarea");
          providencia.rows = 2;
          providencia.maxLength = 400;
          providencia.placeholder = "Ex.: proteção reinstalada e fixação conferida.";
          label.appendChild(providencia);
          card.appendChild(label);
        }
        const botao = document.createElement("button");
        botao.type = "button";
        botao.textContent = ["Iniciar atendimento", "Registrar providência e enviar à verificação", "✓ Dar OK e finalizar"][passo];
        botao.addEventListener("click", function() {
          if (passo === 1) {
            const acao = providencia.value.trim();
            if (!acao) { providencia.setCustomValidity("Informe a providência realizada."); providencia.reportValidity(); providencia.setCustomValidity(""); return; }
            item.acao = acao;
          }
          if (passo === 2 && !window.confirm("Simular confirmação da Segurança do Trabalho de que a solução foi verificada?")) { return; }
          if (passo === 2) { item.verificacao = "Segurança do Trabalho (simulada) — " + new Date().toLocaleString("pt-BR"); }
          item.status = etapas[passo + 1];
          if (!item.horarios) item.horarios = {};
          item.horarios[item.status] = horario();
          salvar();
          exibir();
        });
        card.appendChild(botao);
      }
      lista.appendChild(card);
    }
    if (!lista.children.length) { adicionarTexto(lista, "p", "Nenhuma ocorrência para exibir."); }
    campo("total").textContent = ocorrencias.length;
    campo("pendentes").textContent = pendentes;
    campo("urgentes").textContent = urgentes;
    campo("encerradas").textContent = encerradas;
    campo("homeTotal").textContent = ocorrencias.length;
    campo("homeAbertas").textContent = pendentes;
    campo("homeUrgentes").textContent = urgentes;
    campo("homeEncerradas").textContent = encerradas;
    atualizarRelatorio();
  }
  form.addEventListener("submit", function(event) {
    event.preventDefault();
    const responsavel = campo("responsavel").value;
    const setor = campo("setor").value.trim();
    const descricao = campo("descricao").value.trim();
    if (!setor || !descricao) { campo("mensagem").textContent = "Preencha o local e a descrição."; return; }
    const ciencia = ["Segurança do Trabalho", "Liderança"].filter(function(area) { return area !== responsavel; });
    const item = {
      protocolo: "NX-" + String(ocorrencias.length + 1).padStart(3, "0"),
      tipo: campo("tipo").value, categoria: campo("categoria").value, setor: setor, data: campo("data").value,
      prioridade: campo("prioridade").value, responsavel: responsavel,
      descricao: descricao, ciencia: ciencia.join(" e "), status: "Encaminhada", acao: "",
      apoios: lerApoios(apoiosRegistro), horarios: {"Encaminhada": horario()}
    };
    item.ciencia = cienciaDe(item);
    ocorrencias.unshift(item);
    salvar();
    form.reset();
    criarApoios(apoiosRegistro, [], "");
    campo("busca").value = "";
    campo("filtroSetor").value = "";
    campo("data").value = dataHoje();
    campo("filtroStatus").value = "";
    campo("filtroPrioridade").value = "";
    campo("mensagem").textContent = "Registro fictício criado: " + item.protocolo;
    exibir();
  });
  campo("busca").addEventListener("input", exibir);
  campo("filtroSetor").addEventListener("change", exibir);
  campo("filtroStatus").addEventListener("change", exibir);
  campo("filtroPrioridade").addEventListener("change", exibir);
  exibir();
}

// Controles da tela de acesso do banner.
const mostrarSenha = document.getElementById("mostrarSenha");
if (mostrarSenha) {
  mostrarSenha.addEventListener("click", function() {
    const senha = document.getElementById("senha");
    const mostrar = senha.type === "password";
    senha.type = mostrar ? "text" : "password";
    mostrarSenha.setAttribute("aria-label", mostrar ? "Ocultar senha" : "Mostrar senha");
    mostrarSenha.setAttribute("aria-pressed", String(mostrar));
  });
}
const recuperarSenha = document.getElementById("recuperarSenha");
if (recuperarSenha) {
  recuperarSenha.addEventListener("click", function() {
    alert("Este é um protótipo acadêmico. Não há recuperação de senha real. Usuário: admin. Senha: admin.");
  });
}
