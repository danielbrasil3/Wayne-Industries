// Atualiza os gráficos do dashboard (sem feed de atividades)
let acessosCache = [];
let periodoAtual = '24h';
async function updateDashboardChartsAndFeed(periodo) {
  try {
    if (periodo) periodoAtual = periodo;
    // --- Status dos Recursos (Donut) ---
    const recursosRes = await fetch('/api/recursos');
    const recursos = await recursosRes.json();
    let ativos = 0, manutencao = 0;
    let total = 0;
    let statusCount = {};
    if (Array.isArray(recursos)) {
      recursos.forEach(r => {
        let status = (r.status || r.Status || r.status_recurso || '').toLowerCase();
        if (status === 'manutencao' || status === 'manutenção') manutencao++;
        else if (status === 'ativo') ativos++;
        statusCount[status] = (statusCount[status] || 0) + 1;
        total++;
      });
    } else if (recursos.data) {
      recursos.data.forEach(r => {
        let status = (r.status || r.Status || r.status_recurso || '').toLowerCase();
        if (status === 'manutencao' || status === 'manutenção') manutencao++;
        else if (status === 'ativo') ativos++;
        statusCount[status] = (statusCount[status] || 0) + 1;
        total++;
      });
    }
    // Atualiza donut
    const donutPercent = total > 0 ? Math.round((ativos / total) * 100) : 0;
    document.querySelector('.donut-percentage').textContent = donutPercent + '%';
    document.querySelector('.donut-label').textContent = donutPercent >= 90 ? 'Operacional' : 'Atenção';
    const donutChart = document.querySelector('.donut-chart'); // Use o seletor correto para o seu gráfico

    // Atualiza a propriedade de estilo com a porcentagem
    if (donutChart) {
      donutChart.style.setProperty('--percentage', `${donutPercent}%`);
    }
    // Atualiza legenda
    document.querySelector('.legend-item .legend-color.active').nextElementSibling.textContent = `Ativo (${ativos})`;
    document.querySelector('.legend-item .legend-color.maintenance').nextElementSibling.textContent = `Manutenção (${manutencao})`;

    // --- Acessos por Área (Barras) ---
    let acessos = acessosCache;
    if (!acessosCache.length) {
      const acessosRes = await fetch('/api/acessos');
      acessos = await acessosRes.json();
      acessosCache = acessos;
    }
    // Filtro por período
    const agora = new Date();
    let limite = new Date();
    if (periodoAtual === '24h') limite.setHours(agora.getHours() - 24);
    else if (periodoAtual === '7d') limite.setDate(agora.getDate() - 7);
    else if (periodoAtual === '30d') limite.setDate(agora.getDate() - 30);
    const acessosFiltrados = acessos.filter(a => {
      const dt = new Date(a.datetime || a.dataHora);
      return dt >= limite && dt <= agora;
    });
    // Contar por área
    const areaCount = {};
    acessosFiltrados.forEach(a => {
      let area = (a.location || a.local || a.area || 'Outro').toLowerCase();
      areaCount[area] = (areaCount[area] || 0) + 1;
    });
    // Ordenar áreas por quantidade
    const sortedAreas = Object.entries(areaCount).sort((a, b) => b[1] - a[1]);
    // Atualiza as barras (com espaçamento maior)
    const bars = document.querySelectorAll('.chart-bars .bar');
    sortedAreas.slice(0, bars.length).forEach(([area, count], idx) => {
      const max = sortedAreas[0][1] || 1;
      bars[idx].style.height = Math.round((count / max) * 100) + '%';
      bars[idx].style.marginRight = '32px';
      bars[idx].querySelector('span').textContent = area.charAt(0).toUpperCase() + area.slice(1);
    });
    // Zera barras não usadas
    for (let i = sortedAreas.length; i < bars.length; i++) {
      bars[i].style.height = '0%';
      bars[i].style.marginRight = '32px';
      bars[i].querySelector('span').textContent = '';
    }
    // (Feed de atividades removido)
  } catch (err) {
    console.error('Erro ao atualizar gráficos:', err);
  }
}

// Utilitário para tempo relativo
function formatarTempo(data) {
  if (!data) return '';
  const d = new Date(data);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return 'agora mesmo';
  if (diff < 3600) return Math.floor(diff/60) + ' min atrás';
  if (diff < 86400) return Math.floor(diff/3600) + ' h atrás';
  return d.toLocaleDateString('pt-BR');
}

// Botões de período dos gráficos
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.chart-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      document.querySelectorAll('.chart-btn').forEach(b => b.classList.remove('active'));
      this.classList.add('active');
      updateDashboardChartsAndFeed(this.textContent.trim());
    });
  });
});

// Atualizar ao carregar a página
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => updateDashboardChartsAndFeed(periodoAtual));
} else {
  updateDashboardChartsAndFeed(periodoAtual);
}

// Utilitário para tempo relativo
function formatarTempo(data) {
  if (!data) return '';
  const d = new Date(data);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return 'agora mesmo';
  if (diff < 3600) return Math.floor(diff/60) + ' min atrás';
  if (diff < 86400) return Math.floor(diff/3600) + ' h atrás';
  return d.toLocaleDateString('pt-BR');
}

// Atualizar ao carregar a página
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', updateDashboardChartsAndFeed);
} else {
  updateDashboardChartsAndFeed();
}
function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("role");
  window.location.href = "/";
}


document.getElementById("logout").addEventListener("click", () => {
  logout();
});

// Atualiza os cards do dashboard dinamicamente
async function updateDashboardCards() {
  try {
    // Recursos
    const recursosRes = await fetch('/api/recursos');
    const recursos = await recursosRes.json();
    const totalRecursos = Array.isArray(recursos) ? recursos.length : (recursos.data ? recursos.data.length : 0);
    let emManutencao = 0;
    if (Array.isArray(recursos)) {
      emManutencao = recursos.filter(r => {
        let status = (r.status || r.Status || r.status_recurso || '').toLowerCase();
        return status === 'manutencao' || status === 'manutenção';
      }).length;
    } else if (recursos.data) {
      emManutencao = recursos.data.filter(r => {
        let status = (r.status || r.Status || r.status_recurso || '').toLowerCase();
        return status === 'manutencao' || status === 'manutenção';
      }).length;
    }
    document.getElementById('totalRecursos').textContent = totalRecursos;
    document.getElementById('emManutencao').textContent = emManutencao;

    // Acessos
    const acessosStatsRes = await fetch('/api/acessos/stats');
    const stats = await acessosStatsRes.json();
    document.getElementById('totalAcessos').textContent = stats.autorizados || 0;
    document.getElementById('negativas').textContent = stats.negados || 0;
  } catch (err) {
    // Se der erro, não altera os cards
    console.error('Erro ao atualizar cards do dashboard:', err);
  }
}

// Atualizar ao carregar a página
document.addEventListener('DOMContentLoaded', updateDashboardCards);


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


    
