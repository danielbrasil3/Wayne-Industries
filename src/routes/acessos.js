const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');

// Caminho do arquivo de logs (simulação)
const LOGS_PATH = path.join(__dirname, '../data/logs.json');

// Utilitário para ler logs do arquivo
function readLogs() {
  if (!fs.existsSync(LOGS_PATH)) return [];
  try {
    const data = fs.readFileSync(LOGS_PATH, 'utf-8');
    return JSON.parse(data);
  } catch (e) {
    return [];
  }
}


// GET /api/acessos - lista de logs de acesso
router.get('/', (req, res) => {
  const logs = readLogs();
  res.json(logs);
});

// GET /api/acessos/stats - estatísticas para os cards
router.get('/stats', (req, res) => {
  const logs = readLogs();
  const stats = {
    autorizados: logs.filter(l => l.status === 'success').length,
    negados: logs.filter(l => l.status === 'fail').length,
    alertas: logs.filter(l => l.alerta === true).length,
    usuarios: new Set(logs.map(l => l.user)).size
  };
  res.json(stats);
});


module.exports = router;
