function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("role");
  window.location.href = "/";
}

document.getElementById("logout").addEventListener("click", () => {
  logout();
});

document.addEventListener("DOMContentLoaded", () => {
  // Config
  const API_BASE = "/api/recursos"; // ajuste se seu endpoint for diferente
  const token = localStorage.getItem("token");
  const role = (localStorage.getItem("role") || "").toLowerCase();

  // Elementos
  const tbody = document.querySelector(".resources-table tbody");
  const addResourceForm = document.getElementById("addResourceForm");
  const editResourceForm = document.getElementById("editResourceForm");
  const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");
  const addBtn = document.querySelector(".btn-primary");
  const filterType = document.querySelector(".filter-select:first-child");
  const filterStatus = document.querySelector(".filter-select:last-child");

  // Basic auth header helper
  function authHeaders() {
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = "Bearer " + token;
    return headers;
  }

  // Redirect to login if not authenticated
  function ensureAuth() {
    if (!token) {
      alert("Você precisa estar logado para acessar esta página.");
      window.location.href = "/";
      throw new Error("Não autenticado");
    }
  }

  // Small helper: normalize field names (name vs nome)
  function f(obj, ...keys) {
    for (const k of keys) if (obj[k] !== undefined) return obj[k];
    return "";
  }

  // Render resources into the table e atualizar contadores
  function renderResources(resources = []) {
    tbody.innerHTML = "";

    // Atualizar cards de contagem
    updateResourceStats(resources);

    if (!Array.isArray(resources) || resources.length === 0) {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td colspan="6" style="text-align:center; padding:1.5rem; color:#ccc">Nenhum recurso encontrado.</td>`;
      tbody.appendChild(tr);
      return;
    }

    resources.forEach((r) => {
      const id = r.id ?? r.ID ?? "";
      const name = f(r, "name", "nome");
      const type = (f(r, "type", "tipo") || "").toLowerCase();
      let status = (f(r, "status") || "").toLowerCase();
      if (status === 'manutencao') status = 'manutenção';
      const updatedAt = f(r, "updatedAt", "atualizado_em", "criadoEm", "criado_em") || "";

      const tr = document.createElement("tr");
      tr.className = "table-row";
      tr.dataset.id = id;

      tr.innerHTML = `
        <td class="resource-id">${String(id).padStart(3, "0")}</td>
        <td class="resource-name">
          <div class="resource-info">
            <span class="name">${escapeHtml(name)}</span>
          </div>
        </td>
        <td class="resource-type">
          <span class="type-badge ${escapeHtml(type)}">${capitalize(type || "—")}</span>
        </td>
        <td class="resource-status">
          <span class="status-badge ${escapeHtml((status === 'manutenção') ? 'manutencao' : status)}">
            <span class="status-dot"></span>
            ${capitalize(status || "—")}
          </span>
        </td>
        <td class="last-update">${escapeHtml(prettyTime(updatedAt))}</td>
        <td class="actions">
          ${role === "funcionario" ? "" : actionButtonsHtml()}
        </td>
      `;

      // attach listeners for edit/delete
      if (role !== "funcionario") {
        const editBtn = tr.querySelector(".action-btn.edit");
        const deleteBtn = tr.querySelector(".action-btn.delete");

        if (editBtn) {
          editBtn.addEventListener("click", () =>
            openModal("editResourceModal", id, name, type, status)
          );
        }
        if (deleteBtn) {
          deleteBtn.addEventListener("click", () =>
            openModal("deleteResourceModal", name, id)
          );
        }
      }

      tbody.appendChild(tr);
    });

    // apply current filters after render
    filterResources();
  }

  // Atualiza os cards de contagem de recursos ativos e em manutenção
  function updateResourceStats(resources) {
    // Seletores dos cards
    const statCards = document.querySelectorAll('.stat-card');
    if (!statCards || statCards.length < 2) return;
    let ativos = 0;
    let manutencao = 0;
    resources.forEach(r => {
      let status = (f(r, "status") || "").toLowerCase();
      if (status === 'manutencao') status = 'manutenção';
      if (status === 'ativo') ativos++;
      if (status === 'manutenção') manutencao++;
    });
    statCards[0].querySelector('.stat-number').textContent = ativos;
    statCards[1].querySelector('.stat-number').textContent = manutencao;
  }

  // Helpers
  function actionButtonsHtml() {
    return `
      <button class="action-btn edit" title="Editar"><span>✏️</span></button>
      <button class="action-btn delete" title="Remover"><span>🗑️</span></button>
    `;
  }

  function capitalize(s) {
    if (!s) return s;
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function escapeHtml(s) {
    if (!s && s !== 0) return "";
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function prettyTime(dateVal) {
    // If backend gives readable strings, return as-is. If it's empty return '—'
    if (!dateVal) return "—";
    try {
      const d = new Date(dateVal);
      if (isNaN(d.getTime())) return String(dateVal);
      return d.toLocaleString("pt-BR", { hour12: false });
    } catch {
      return String(dateVal);
    }
  }

  // Fetch resources from API
  async function fetchResources() {
    ensureAuth();
    try {
      const res = await fetch(API_BASE, {
        method: "GET",
        headers: authHeaders(),
      });

      if (res.status === 401 || res.status === 403) {
        // not allowed
        alert("Sessão expirada ou você não tem permissão. Faça login novamente.");
        window.location.href = "/";
        return;
      }

      if (!res.ok) throw new Error("Erro ao buscar dados: " + res.status);

      const data = await res.json();
      // Expecting an array. If backend returns object {data: [...]}, handle it.
      const resources = Array.isArray(data) ? data : data.data ?? [];
      renderResources(resources);
    } catch (err) {
      console.error(err);
      alert("Erro ao carregar recursos. Veja o console para detalhes.");
    }
  }

  // CREATE
  if (addResourceForm) {
    addResourceForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      ensureAuth();

      const formData = new FormData(addResourceForm);
      const payload = {
        nome: formData.get("nome"),
        tipo: formData.get("tipo"),
        status: formData.get("status"),
      };
      console.log("Adicionando recurso:", payload);

      // Basic validation
      if (!payload.nome || !payload.tipo || !payload.status) {
        alert("Preencha todos os campos obrigatórios.");
        return;
      }

      try {
        const btn = addResourceForm.querySelector("button[type='submit']");
        btn.disabled = true;
        btn.textContent = "Salvando...";

        const res = await fetch(API_BASE, {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify(payload),
        });

        if (res.status === 401 || res.status === 403) {
          alert("Sem permissão para criar recurso.");
          window.location.href = "/";
          return;
        }

        if (!res.ok) throw new Error("Erro ao criar recurso (" + res.status + ")");

        const created = await res.json();
        console.log("Recurso criado:", created);

        closeModal("addResourceModal");
        addResourceForm.reset();
        await fetchResources();
        alert(`Recurso "${created.name ?? created.nome}" criado com sucesso!`);
      } catch (err) {
        console.error(err);
        alert("Erro ao criar recurso. Veja o console.");
      } finally {
        const btn = addResourceForm.querySelector("button[type='submit']");
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = `<span class="btn-icon">💾</span> Salvar Recurso`;
        }
      }
    });
  }

  // PREPARE EDIT - the modal is populated by openModal already
  if (editResourceForm) {
    editResourceForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      ensureAuth();

      const formData = new FormData(editResourceForm);
      const id = formData.get("id");
      const payload = {
        nome: formData.get("nome"),
        tipo: formData.get("tipo"),
        status: formData.get("status"),
      };

      if (!id) return alert("ID do recurso ausente");

      try {
        const btn = editResourceForm.querySelector("button[type='submit']");
        btn.disabled = true;
        btn.textContent = "Atualizando...";

        const res = await fetch(`${API_BASE}/${id}`, {
          method: "PUT",
          headers: authHeaders(),
          body: JSON.stringify(payload),
        });

        if (res.status === 401 || res.status === 403) {
          alert("Sem permissão para editar recurso.");
          window.location.href = "/";
          return;
        }

        if (!res.ok) throw new Error("Erro ao atualizar recurso (" + res.status + ")");

        const updated = await res.json();
        closeModal("editResourceModal");
        await fetchResources();
        alert(`Recurso "${updated.name ?? updated.nome}" atualizado com sucesso!`);
      } catch (err) {
        console.error(err);
        alert("Erro ao atualizar recurso. Veja o console.");
      } finally {
        const btn = editResourceForm.querySelector("button[type='submit']");
        if (btn) {
          btn.disabled = false;
          btn.innerHTML = `<span class="btn-icon">💾</span> Atualizar Recurso`;
        }
      }
    });
  }

  // DELETE
  if (confirmDeleteBtn) {
    confirmDeleteBtn.addEventListener("click", async () => {
      ensureAuth();
      const resourceName = document.getElementById("deleteResourceName").textContent;
      // find the id of the row with that name
      const rows = Array.from(document.querySelectorAll(".table-row"));
      const targetRow = rows.find((r) => r.querySelector(".resource-info .name").textContent === resourceName);
      const id = targetRow?.dataset?.id;
      if (!id) {
        alert("Não foi possível identificar o recurso a ser removido.");
        closeModal("deleteResourceModal");
        return;
      }

      try {
        confirmDeleteBtn.disabled = true;
        confirmDeleteBtn.textContent = "Removendo...";

        const res = await fetch(`${API_BASE}/${id}`, {
          method: "DELETE",
          headers: authHeaders(),
        });

        if (res.status === 401 || res.status === 403) {
          alert("Sem permissão para remover recurso.");
          window.location.href = "/";
          return;
        }

        if (!res.ok) throw new Error("Erro ao remover recurso (" + res.status + ")");

        await res.json(); // opcional
        closeModal("deleteResourceModal");
        await fetchResources();
        alert(`Recurso "${resourceName}" removido com sucesso!`);
      } catch (err) {
        console.error(err);
        alert("Erro ao remover recurso. Veja o console.");
      } finally {
        confirmDeleteBtn.disabled = false;
        confirmDeleteBtn.innerHTML = `<span class="btn-icon">🗑️</span> Confirmar Exclusão`;
      }
    });
  }

  // Filter functionality (keeps the table visible state)
  function filterResources() {
    const typeFilterVal = (filterType?.value || "").trim().toLowerCase();
    let statusFilterVal = (filterStatus?.value || "").trim().toLowerCase();
    // Corrigir para status 'manutencao' virar 'manutenção' para o filtro funcionar
    if (statusFilterVal === 'manutencao') {
      statusFilterVal = 'manutenção';
    }
    const rows = document.querySelectorAll(".table-row");

    rows.forEach((row) => {
      const typeBadge = row.querySelector(".type-badge");
      const statusBadge = row.querySelector(".status-badge");
      const type = (typeBadge ? typeBadge.textContent : "").toLowerCase();
      let status = (statusBadge ? statusBadge.textContent : "").toLowerCase().trim();
      // Corrigir para status 'manutencao' virar 'manutenção' para o filtro funcionar
      if (status === 'manutencao') status = 'manutenção';

      let show = true;
      if (typeFilterVal && !type.includes(typeFilterVal)) show = false;
      // Filtro de status deve ser exato
      console.log(statusFilterVal, status);
      
      if (statusFilterVal && status !== statusFilterVal) show = false;
      row.style.display = show ? "" : "none";
    });
  }

  // Hook filter selects
  if (filterType) filterType.addEventListener("change", filterResources);
  if (filterStatus) filterStatus.addEventListener("change", filterResources);

  // Role-based UI: hide add button and actions if funcionario
  function applyRoleUI() {
    if (role === "funcionario") {
      // hide add button
      if (addBtn) addBtn.style.display = "none";
    }
  }

  applyRoleUI();

  // Initial load
  fetchResources().catch(() => { /* already handled */ });

  if (addBtn) {
    addBtn.addEventListener("click", () => openModal("addResourceModal"));
  }

  document.querySelectorAll(".modal .modal-close, .modal .btn-secondary").forEach((btn) => {
    const modal = btn.closest(".modal");
    if (modal) {
      btn.addEventListener("click", () => closeModal(modal.id));
    }
  });

  document.querySelectorAll(".modal").forEach((modal) => {
    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        closeModal(modal.id);
      }
    });
  });
});


function openModal(modalId, ...args) {
  const modal = document.getElementById(modalId);
  if (!modal) return;

  if (modalId === "addResourceModal") {
    const form = document.getElementById("addResourceForm");

    if (form) form.reset();
  } else if (modalId === "editResourceModal") {
    const [id, nome, tipo, status] = args;
    document.getElementById("editId").value = id || "";
    document.getElementById("editName").value = nome || "";
    document.getElementById("editType").value = tipo || "";
    document.getElementById("editStatus").value = status || "";
  } else if (modalId === "deleteResourceModal") {
    const [resourceName] = args;
    document.getElementById("deleteResourceName").textContent = resourceName || "";
  }

  modal.classList.add("show");
  document.body.style.overflow = "hidden";
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.classList.remove("show");
  document.body.style.overflow = "";
}
