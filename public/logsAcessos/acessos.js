
// Variável global para armazenar os logs atuais
let currentLogs = [];

// Autenticação ao carregar
(async function(){
  const token = localStorage.getItem('token');
  if (!token) return window.location.href = '/';
  const res = await fetch('/api/auth/me', {
    headers: { 'Authorization': 'Bearer ' + token }
  });
  if (!res.ok) {
    localStorage.removeItem('token');
    return window.location.href = '/';
  }
})();

function logout() {
  localStorage.removeItem("token")
  localStorage.removeItem("role")
  window.location.href = "/"
}

// Carrega logs e estatísticas da API e renderiza na página
async function loadLogsAndStats() {
  try {
    // Buscar logs
    const logsRes = await fetch('/api/acessos');
    const logs = await logsRes.json();
    renderLogsTable(logs);

    // Buscar estatísticas
    const statsRes = await fetch('/api/acessos/stats');
    const stats = await statsRes.json();
    renderStats(stats);
  } catch (err) {
    console.error('Erro ao carregar logs ou estatísticas:', err);
  }
}

// Renderiza a tabela de logs
function renderLogsTable(logs) {
  currentLogs = logs;
  const tbody = document.getElementById('logsTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';
  logs.forEach((log) => {
    const tr = document.createElement('tr');
    tr.dataset.user = (log.user || '').toLowerCase().replace(/ /g, '.');
    tr.dataset.status = log.status;
    tr.dataset.location = log.location;
    tr.innerHTML = `
      <td>
        <div class="user-info">
          <div class="user-avatar">${getInitials(log.user)}</div>
          <span>${log.user}</span>
        </div>
      </td>
      <td>${log.action}</td>
      <td><span class="location-badge">${log.location}</span></td>
      <td><span class="status-badge ${log.status}">${log.status === 'success' ? 'Sucesso' : 'Falha'}</span></td>
      <td>${formatDateTime(log.datetime)}</td>
      <td>${log.ip}</td>
      <td><button class="btn-details" data-log-id="${log.id}">Ver</button></td>
    `;
    tbody.appendChild(tr);
  });
  // Adiciona listeners aos botões de detalhes
  tbody.querySelectorAll('.btn-details').forEach(btn => {
    btn.addEventListener('click', function() {
      const id = this.getAttribute('data-log-id');
      showDetails(id);
    });
  });
  applyFilters();
}

// Renderiza os cards de estatísticas
function renderStats(stats) {
  const statCards = document.querySelectorAll('.stat-card');
  if (!statCards || statCards.length < 4) return;
  statCards[0].querySelector('h3').textContent = stats.autorizados || 0;
  statCards[1].querySelector('h3').textContent = stats.negados || 0;
  statCards[2].querySelector('h3').textContent = stats.alertas || 0;
  statCards[3].querySelector('h3').textContent = stats.usuarios || 0;
}

// Utilitário para pegar iniciais do nome
function getInitials(name) {
  if (!name) return '';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0,2);
}

// Formata data/hora
function formatDateTime(dt) {
  if (!dt) return '';
  const d = new Date(dt);
  if (isNaN(d.getTime())) return dt;
  return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

// Show details modal
function showDetails(id) {
  const modal = document.getElementById("detailsModal")
  const modalBody = document.getElementById("modalBody")
  const log = currentLogs.find(l => String(l.id) === String(id));
  if (!log) {
    modalBody.innerHTML = '<div>Detalhes não disponíveis</div>';
    modal.style.display = "block";
    return;
  }
  modalBody.innerHTML = `
    <div style="display: grid; gap: 1rem;">
      <div><strong>Usuário:</strong> ${log.user}</div>
      <div><strong>Ação:</strong> ${log.action}</div>
      <div><strong>Local:</strong> ${log.location}</div>
      <div><strong>Endereço IP:</strong> ${log.ip}</div>
      <div><strong>Data/Hora:</strong> ${formatDateTime(log.datetime)}</div>
      <div><strong>Status:</strong> ${log.status === 'success' ? 'Sucesso' : 'Falha'}</div>
      <div><strong>Alerta:</strong> ${log.alerta ? 'Sim' : 'Não'}</div>
    </div>
  `;
  modal.style.display = "block";
}

// Close modal
function closeModal() {
  document.getElementById("detailsModal").style.display = "none"
}

// Close modal when clicking outside
window.onclick = (event) => {
  const modal = document.getElementById("detailsModal")
  if (event.target === modal) {
    modal.style.display = "none"
  }
}

// Export logs functionality
function exportLogs() {
  const rows = Array.from(document.querySelectorAll('#logsTableBody tr'));
  let csv = 'Usuário,Ação,Local,Status,Data/Hora,IP\n';
  let count = 0;
  rows.forEach((row) => {
    if (row.style.display === 'none') return;
    const cells = Array.from(row.querySelectorAll('td'));
    if (cells.length < 6) return;
    const rowData = cells.slice(0, 6).map(cell => cell.textContent.trim().replace(/\s+/g, ' ')).join(',');
    csv += rowData + '\n';
    count++;
  });
  if (count === 0) {
    alert('Nenhum dado para exportar!');
    return;
  }
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `wayne_access_logs_${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
}

// Refresh logs functionality
function refreshLogs(e) {
  const button = e.target;
  const originalText = button.textContent;
  button.textContent = "🔄 Atualizando...";
  button.disabled = true;
  loadLogsAndStats().then(() => {
    button.textContent = originalText;
    button.disabled = false;
    if (typeof startRealTimeUpdates === 'function') {
      startRealTimeUpdates(true);
    }
  });
}

// Real-time updates simulation
// let realTimeInterval = null;
function startRealTimeUpdates(force) {
  const activityList = document.getElementById("activityList");
  if (!activityList) return;
  activityList.innerHTML = '';
  if (realTimeInterval) clearInterval(realTimeInterval);
  function updateFeed() {
    fetch('/api/acessos')
      .then(res => res.json())
      .then(logs => {
        activityList.innerHTML = '';
        logs.slice(-5).reverse().forEach(log => {
          const div = document.createElement('div');
          let icon = '✓', iconClass = 'success';
          if ((log.status || '').toLowerCase() === 'fail') { icon = '✗'; iconClass = 'danger'; }
          if ((log.status || '').toLowerCase().includes('manut')) { icon = '⚠'; iconClass = 'warning'; }
          div.className = `activity-item ${iconClass}`;
          div.innerHTML = `
            <div class="activity-time">${formatDateTime(log.datetime || log.dataHora)}</div>
            <div class="activity-content">
              <strong>${log.user || log.usuario || 'Usuário'}</strong> ${log.action || log.acao || 'Ação'}
            </div>
          `;
          div.style.opacity = "0";
          div.style.transform = "translateX(-20px)";
          activityList.appendChild(div);
          setTimeout(() => {
            div.style.transition = "all 0.5s ease";
            div.style.opacity = "1";
            div.style.transform = "translateX(0)";
          }, 100);
        });
      });
  }
  updateFeed();
  realTimeInterval = setInterval(updateFeed, 30000);
}

// Filter functionality
function setupFilters() {
  const userFilter = document.getElementById("userFilter")
  const statusFilter = document.getElementById("statusFilter")
  const locationFilter = document.getElementById("locationFilter")
  ;[userFilter, statusFilter, locationFilter].forEach((filter) => {
    filter.addEventListener("change", applyFilters)
  })
}

function applyFilters() {
  const userFilter = document.getElementById("userFilter").value.toLowerCase()
  const statusFilter = document.getElementById("statusFilter").value.toLowerCase()
  const locationFilter = document.getElementById("locationFilter").value.toLowerCase()

  const rows = document.querySelectorAll("#logsTableBody tr")

  rows.forEach((row) => {
    const user = row.dataset.user.toLowerCase()
    const status = row.dataset.status.toLowerCase()
    const location = row.dataset.location.toLowerCase()

    const userMatch = !userFilter || user.includes(userFilter)
    const statusMatch = !statusFilter || status === statusFilter
    const locationMatch = !locationFilter || location.includes(locationFilter)

    if (userMatch && statusMatch && locationMatch) {
      row.style.display = ""
    } else {
      row.style.display = "none"
    }
  })
}

// Add new log entry (simulation)
function addNewLogEntry() {
  const tableBody = document.getElementById("logsTableBody")
  const newRow = document.createElement("tr")

  const currentTime = new Date().toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })

  newRow.innerHTML = `
    <td>
      <div class="user-info">
        <div class="user-avatar">SY</div>
        <span>Sistema</span>
      </div>
    </td>
    <td>Verificação Automática</td>
    <td><span class="location-badge lab">Sistema Central</span></td>
    <td><span class="status-badge success">Sucesso</span></td>
    <td>${currentTime}</td>
    <td>192.168.1.1</td>
    <td><button class="btn-details" onclick="showDetails(999)">Ver</button></td>
  `

  newRow.dataset.user = "sistema"
  newRow.dataset.status = "success"
  newRow.dataset.location = "sistema central"

  // Add animation
  newRow.style.opacity = "0"
  newRow.style.transform = "translateY(-20px)"

  tableBody.insertBefore(newRow, tableBody.firstChild)

  // Animate in
  setTimeout(() => {
    newRow.style.transition = "all 0.5s ease"
    newRow.style.opacity = "1"
    newRow.style.transform = "translateY(0)"
  }, 100)
}

// Event listeners
document.addEventListener("DOMContentLoaded", () => {
  // Logout button
  document.getElementById("logout").addEventListener("click", (e) => {
    e.preventDefault()
    logout()
  })

  // Export button
  document.getElementById("exportLogs").addEventListener("click", (e) => {
    e.preventDefault();
    exportLogs();
  });

  // Refresh button
  document.getElementById("refreshLogs").addEventListener("click", (e) => {
    e.preventDefault();
    refreshLogs(e);
  });

  
  document.querySelectorAll(".modal .modal-close").forEach((btn) => {
    const modal = btn.closest(".modal");
    if (modal) {
      btn.addEventListener("click", () => closeModal(modal.id));
    }
  });

  // Carregar logs e estatísticas ao iniciar
  loadLogsAndStats()

  // Filter functionality
  setupFilters()

  // Initialize real-time updates
  startRealTimeUpdates()
});

// Filter functionality
function setupFilters() {
  const userFilter = document.getElementById("userFilter")
  const statusFilter = document.getElementById("statusFilter")
  const locationFilter = document.getElementById("locationFilter")
  ;[userFilter, statusFilter, locationFilter].forEach((filter) => {
    filter.addEventListener("change", applyFilters)
  })
}

function applyFilters() {
  const userFilter = document.getElementById("userFilter").value.toLowerCase()
  const statusFilter = document.getElementById("statusFilter").value.toLowerCase()
  const locationFilter = document.getElementById("locationFilter").value.toLowerCase()

  const rows = document.querySelectorAll("#logsTableBody tr")

  rows.forEach((row) => {
    const user = row.dataset.user.toLowerCase()
    const status = row.dataset.status.toLowerCase()
    const location = row.dataset.location.toLowerCase()

    const userMatch = !userFilter || user.includes(userFilter)
    const statusMatch = !statusFilter || status === statusFilter
    const locationMatch = !locationFilter || location.includes(locationFilter)

    if (userMatch && statusMatch && locationMatch) {
      row.style.display = ""
    } else {
      row.style.display = "none"
    }
  })
}

// Export logs functionality
function exportLogs() {
  const rows = Array.from(document.querySelectorAll('#logsTableBody tr'));
  let csv = 'Usuário,Ação,Local,Status,Data/Hora,IP\n';
  let count = 0;
  rows.forEach((row) => {
    if (row.style.display === 'none') return;
    const cells = Array.from(row.querySelectorAll('td'));
    if (cells.length < 6) return;
    const rowData = cells.slice(0, 6).map(cell => cell.textContent.trim().replace(/\s+/g, ' ')).join(',');
    csv += rowData + '\n';
    count++;
  });
  if (count === 0) {
    alert('Nenhum dado para exportar!');
    return;
  }
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `wayne_access_logs_${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
}

// Refresh logs functionality
function refreshLogs(e) {
  const button = e.target;
  const originalText = button.textContent;
  button.textContent = "🔄 Atualizando...";
  button.disabled = true;
  loadLogsAndStats().then(() => {
    button.textContent = originalText;
    button.disabled = false;
    if (typeof startRealTimeUpdates === 'function') {
      startRealTimeUpdates(true);
    }
  });
}

// Add new log entry (simulation)
function addNewLogEntry() {
  const tableBody = document.getElementById("logsTableBody")
  const newRow = document.createElement("tr")

  const currentTime = new Date().toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })

  newRow.innerHTML = `
    <td>
      <div class="user-info">
        <div class="user-avatar">SY</div>
        <span>Sistema</span>
      </div>
    </td>
    <td>Verificação Automática</td>
    <td><span class="location-badge lab">Sistema Central</span></td>
    <td><span class="status-badge success">Sucesso</span></td>
    <td>${currentTime}</td>
    <td>192.168.1.1</td>
    <td><button class="btn-details" onclick="showDetails(999)">Ver</button></td>
  `

  newRow.dataset.user = "sistema"
  newRow.dataset.status = "success"
  newRow.dataset.location = "sistema central"

  // Add animation
  newRow.style.opacity = "0"
  newRow.style.transform = "translateY(-20px)"

  tableBody.insertBefore(newRow, tableBody.firstChild)

  // Animate in
  setTimeout(() => {
    newRow.style.transition = "all 0.5s ease"
    newRow.style.opacity = "1"
    newRow.style.transform = "translateY(0)"
  }, 100)
}

// Show details modal
function showDetails(id) {
  const modal = document.getElementById("detailsModal")
  const modalBody = document.getElementById("modalBody")
  const log = currentLogs.find(l => String(l.id) === String(id));
  if (!log) {
    modalBody.innerHTML = '<div>Detalhes não disponíveis</div>';
    modal.style.display = "block";
    return;
  }
  modalBody.innerHTML = `
    <div style="display: grid; gap: 1rem;">
      <div><strong>Usuário:</strong> ${log.user}</div>
      <div><strong>Ação:</strong> ${log.action}</div>
      <div><strong>Local:</strong> ${log.location}</div>
      <div><strong>Endereço IP:</strong> ${log.ip}</div>
      <div><strong>Data/Hora:</strong> ${formatDateTime(log.datetime)}</div>
      <div><strong>Status:</strong> ${log.status === 'success' ? 'Sucesso' : 'Falha'}</div>
      <div><strong>Alerta:</strong> ${log.alerta ? 'Sim' : 'Não'}</div>
    </div>
  `;
  modal.style.display = "block";
}

// Close modal
function closeModal() {
  document.getElementById("detailsModal").style.display = "none"
}

// Close modal when clicking outside
window.onclick = (event) => {
  const modal = document.getElementById("detailsModal")
  if (event.target === modal) {
    modal.style.display = "none"
  }
}

// Real-time updates simulation
let realTimeInterval = null;
function startRealTimeUpdates(force) {
  const activityList = document.getElementById("activityList");
  if (!activityList) return;
  activityList.innerHTML = '';
  if (realTimeInterval) clearInterval(realTimeInterval);
  function updateFeed() {
    fetch('/api/acessos')
      .then(res => res.json())
      .then(logs => {
        activityList.innerHTML = '';
        logs.slice(-5).reverse().forEach(log => {
          const div = document.createElement('div');
          let icon = '✓', iconClass = 'success';
          if ((log.status || '').toLowerCase() === 'fail') { icon = '✗'; iconClass = 'danger'; }
          if ((log.status || '').toLowerCase().includes('manut')) { icon = '⚠'; iconClass = 'warning'; }
          div.className = `activity-item ${iconClass}`;
          div.innerHTML = `
            <div class="activity-time">${formatDateTime(log.datetime || log.dataHora)}</div>
            <div class="activity-content">
              <strong>${log.user || log.usuario || 'Usuário'}</strong> ${log.action || log.acao || 'Ação'}
            </div>
          `;
          div.style.opacity = "0";
          div.style.transform = "translateX(-20px)";
          activityList.appendChild(div);
          setTimeout(() => {
            div.style.transition = "all 0.5s ease";
            div.style.opacity = "1";
            div.style.transform = "translateX(0)";
          }, 100);
        });
      });
  }
  updateFeed();
  realTimeInterval = setInterval(updateFeed, 30000);
}
