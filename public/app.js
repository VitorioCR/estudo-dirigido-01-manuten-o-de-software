/**
 * public/app.js — Lógica do cliente do Bug Tracker
 *
 * CORREÇÕES APLICADAS:
 * - B1: Separado do main.js (código de cliente não pertence ao servidor Node.js)
 * - B8: addEventListener agora conectado corretamente ao formulário
 * - B9: fetchIssues() chamada via DOMContentLoaded em vez de onload em <main>
 * - B6: Campo Project agora usa id="issueProjectInput" correto
 *
 * NOVAS FUNCIONALIDADES:
 * - Suporte a Markdown na descrição (usando marked.js)
 * - Campo de projeto e responsável funcionais
 * - Data de criação e fechamento de cada issue
 * - Indicador de "tempo atrás" relativo
 * - Sistema de filtros por severidade, status e projeto
 * - Relatório com contadores e barra de progresso
 */

// ===========================================================
// INICIALIZAÇÃO
// ===========================================================

document.addEventListener("DOMContentLoaded", function () {
  // Conectar eventos
  const form = document.getElementById("issueInputForm");
  if (form) {
    form.addEventListener("submit", saveIssue);
  }

  // Conectar filtros
  document.getElementById("filterSeverity").addEventListener("change", renderIssues);
  document.getElementById("filterStatus").addEventListener("change", renderIssues);
  document.getElementById("filterProject").addEventListener("input", renderIssues);
  document.getElementById("searchInput").addEventListener("input", renderIssues);

  // Renderizar lista e relatório iniciais
  fetchIssues();
  renderReport();
});

// ===========================================================
// FUNÇÕES DE DADOS
// ===========================================================

/**
 * Retorna todos os issues do localStorage.
 * @returns {Array} Lista de issues
 */
function getIssues() {
  return JSON.parse(localStorage.getItem("issues")) || [];
}

/**
 * Salva a lista de issues no localStorage.
 * @param {Array} issues
 */
function saveIssues(issues) {
  localStorage.setItem("issues", JSON.stringify(issues));
}

/**
 * Salva um novo issue. Chamada pelo submit do formulário.
 * @param {Event} e
 */
function saveIssue(e) {
  e.preventDefault();

  const desc = document.getElementById("issueDescInput").value.trim();
  const severity = document.getElementById("issueSeverityInput").value;
  const assignedTo = document.getElementById("issueAssignedToInput").value.trim();
  const project = document.getElementById("issueProjectInput").value.trim();

  // Validação básica
  if (!desc) {
    showToast("Por favor, insira uma descrição.", "warning");
    return;
  }

  const issue = {
    id: generateId(),
    description: desc,
    severity: severity,
    assignedTo: assignedTo || "Não atribuído",
    project: project || "Geral",
    status: "Open",
    createdAt: new Date().toISOString(),
    closedAt: null,
  };

  const issues = getIssues();
  issues.push(issue);
  saveIssues(issues);

  document.getElementById("issueInputForm").reset();
  showToast("Issue criado com sucesso!", "success");
  fetchIssues();
  renderReport();
}

/**
 * Marca um issue como "Closed" e registra a data de fechamento.
 * @param {string} id
 */
function setStatusClosed(id) {
  const issues = getIssues();
  for (let i = 0; i < issues.length; i++) {
    if (issues[i].id === id) {
      issues[i].status = "Closed";
      issues[i].closedAt = new Date().toISOString();
    }
  }
  saveIssues(issues);
  fetchIssues();
  renderReport();
  showToast("Issue fechado.", "info");
}

/**
 * Remove um issue pelo ID.
 * @param {string} id
 */
function deleteIssue(id) {
  if (!confirm("Tem certeza que deseja excluir este issue?")) return;

  let issues = getIssues();
  issues = issues.filter((issue) => issue.id !== id);
  saveIssues(issues);
  fetchIssues();
  renderReport();
  showToast("Issue excluído.", "danger");
}

// ===========================================================
// RENDERIZAÇÃO
// ===========================================================

/**
 * Busca e aplica os filtros, então renderiza a lista de issues.
 */
function fetchIssues() {
  const filterSeverity = document.getElementById("filterSeverity").value;
  const filterStatus = document.getElementById("filterStatus").value;
  const filterProject = document.getElementById("filterProject").value.toLowerCase();
  const searchText = document.getElementById("searchInput").value.toLowerCase();

  let issues = getIssues();

  // Aplicar filtros
  if (filterSeverity) issues = issues.filter((i) => i.severity === filterSeverity);
  if (filterStatus) issues = issues.filter((i) => i.status === filterStatus);
  if (filterProject) issues = issues.filter((i) => i.project && i.project.toLowerCase().includes(filterProject));
  if (searchText) issues = issues.filter((i) => i.description.toLowerCase().includes(searchText));

  // Ordenar: mais recentes primeiro
  issues.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  renderIssuesList(issues);
}

// Alias para uso nos event listeners dos filtros
function renderIssues() {
  fetchIssues();
}

/**
 * Renderiza o HTML da lista de issues.
 * @param {Array} issues
 */
function renderIssuesList(issues) {
  const container = document.getElementById("issuesList");
  container.innerHTML = "";

  if (issues.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🔍</div>
        <h4>Nenhum issue encontrado</h4>
        <p>Tente ajustar os filtros ou crie um novo issue acima.</p>
      </div>`;
    return;
  }

  issues.forEach((issue) => {
    const severityClass = getSeverityClass(issue.severity);
    const statusClass = issue.status === "Open" ? "status-open" : "status-closed";
    const timeAgo = getTimeAgo(issue.createdAt);
    const closedInfo = issue.closedAt
      ? `<span class="closed-time">Fechado ${getTimeAgo(issue.closedAt)}</span>`
      : "";

    // Renderizar markdown na descrição (se marked.js estiver disponível)
    const renderedDesc =
      typeof marked !== "undefined"
        ? marked.parse(issue.description)
        : escapeHtml(issue.description);

    const card = document.createElement("div");
    card.className = `issue-card ${issue.status === "Closed" ? "issue-closed" : ""}`;
    card.dataset.id = issue.id;
    card.innerHTML = `
      <div class="issue-card-header">
        <div class="issue-meta">
          <span class="badge badge-severity ${severityClass}">${issue.severity}</span>
          <span class="badge badge-status ${statusClass}">${issue.status}</span>
          <span class="issue-project">📁 ${escapeHtml(issue.project)}</span>
        </div>
        <div class="issue-actions">
          ${
            issue.status === "Open"
              ? `<button class="btn-action btn-close-issue" onclick="setStatusClosed('${issue.id}')" title="Fechar issue">
                  ✓ Fechar
                </button>`
              : ""
          }
          <button class="btn-action btn-delete-issue" onclick="deleteIssue('${issue.id}')" title="Excluir issue">
            🗑 Excluir
          </button>
        </div>
      </div>
      <div class="issue-description">${renderedDesc}</div>
      <div class="issue-card-footer">
        <span class="issue-assignee">👤 ${escapeHtml(issue.assignedTo)}</span>
        <span class="issue-time">🕐 Criado ${timeAgo}</span>
        ${closedInfo}
        <span class="issue-id">ID: ${issue.id.substring(0, 8)}...</span>
      </div>`;
    container.appendChild(card);
  });
}

/**
 * Renderiza o painel de relatório com estatísticas.
 */
function renderReport() {
  const issues = getIssues();
  const total = issues.length;
  const open = issues.filter((i) => i.status === "Open").length;
  const closed = issues.filter((i) => i.status === "Closed").length;
  const high = issues.filter((i) => i.severity === "High").length;
  const medium = issues.filter((i) => i.severity === "Medium").length;
  const low = issues.filter((i) => i.severity === "Low").length;

  const closedPct = total > 0 ? Math.round((closed / total) * 100) : 0;

  document.getElementById("stat-total").textContent = total;
  document.getElementById("stat-open").textContent = open;
  document.getElementById("stat-closed").textContent = closed;
  document.getElementById("stat-high").textContent = high;
  document.getElementById("stat-medium").textContent = medium;
  document.getElementById("stat-low").textContent = low;

  const bar = document.getElementById("progress-bar");
  bar.style.width = closedPct + "%";
  bar.textContent = closedPct + "%";
  bar.setAttribute("aria-valuenow", closedPct);

  // Projetos únicos
  const projects = [...new Set(issues.map((i) => i.project).filter(Boolean))];
  const projectList = document.getElementById("project-list");
  if (projectList) {
    if (projects.length === 0) {
      projectList.innerHTML = "<li class='no-projects'>Nenhum projeto cadastrado</li>";
    } else {
      projectList.innerHTML = projects
        .map((p) => {
          const count = issues.filter((i) => i.project === p).length;
          const projectOpen = issues.filter((i) => i.project === p && i.status === "Open").length;
          return `<li class="project-item">
            <span class="project-name">📁 ${escapeHtml(p)}</span>
            <span class="project-count">${projectOpen} aberto(s) / ${count} total</span>
          </li>`;
        })
        .join("");
    }
  }
}

// ===========================================================
// UTILITÁRIOS
// ===========================================================

/**
 * Gera um ID único simples (UUID-like).
 * @returns {string}
 */
function generateId() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Retorna a classe CSS de severidade.
 * @param {string} severity
 * @returns {string}
 */
function getSeverityClass(severity) {
  switch (severity) {
    case "High":
      return "severity-high";
    case "Medium":
      return "severity-medium";
    case "Low":
      return "severity-low";
    default:
      return "";
  }
}

/**
 * Retorna uma string de tempo relativo (ex: "há 3 dias").
 * @param {string} dateStr ISO date string
 * @returns {string}
 */
function getTimeAgo(dateStr) {
  if (!dateStr) return "—";
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now - date;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 60) return "agora mesmo";
  if (diffMin < 60) return `há ${diffMin} min`;
  if (diffHour < 24) return `há ${diffHour}h`;
  if (diffDay === 1) return "há 1 dia";
  if (diffDay < 30) return `há ${diffDay} dias`;
  return date.toLocaleDateString("pt-BR");
}

/**
 * Escapa HTML para prevenção de XSS.
 * @param {string} text
 * @returns {string}
 */
function escapeHtml(text) {
  if (!text) return "";
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Exibe uma notificação toast temporária.
 * @param {string} message
 * @param {string} type success | warning | danger | info
 */
function showToast(message, type) {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast-msg toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  // Remover após 3 segundos
  setTimeout(() => {
    toast.classList.add("toast-fade");
    setTimeout(() => toast.remove(), 400);
  }, 3000);
}
