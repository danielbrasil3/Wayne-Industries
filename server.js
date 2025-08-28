require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const fs = require('fs');

const authRouter = require('./src/routes/auth.js');
const recursosRouter = require('./src/routes/recursos.js');
const acessosRouter = require('./src/routes/acessos.js');
const app = express();
const PORT = process.env.PORT || 3000;


// --- Segurança e middlewares básicos ---
app.use(helmet());

// Logging (use 'combined' em produção)
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// CORS: especifique origins em produção via ENV
const allowedOrigins = (process.env.CORS_ORIGIN && process.env.CORS_ORIGIN.split(',')) || ['http://localhost:3000'];
app.use(cors({
  origin: function(origin, callback) {
    // allow requests with no origin (like mobile apps, curl)
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) !== -1) return callback(null, true);
    return callback(new Error('Origin not allowed by CORS'));
  },
  credentials: true
}));

// Body parsers (Express nativo)
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: false }));

// Rate limiter para APIs
const limiter = rateLimit({
  windowMs: 60 * 1000, // 1 minuto
  max: 100, // 100 requisições por IP por minuto
  standardHeaders: true,
  legacyHeaders: false,
});

const LOGS_PATH = path.join(__dirname, 'src/data/logs.json');
const DB_PATH = path.join(__dirname, 'src/data/db.json');

function populateRecursos() {
  const recursos = [];
  const nomes = [
    'Servidor Central', 'Câmera Externa', 'Sensor de Movimento', 'Porta Blindada',
    'Painel Solar', 'Gerador Reserva', 'Terminal de Controle', 'Drone Vigilância',
    'Computador Principal', 'Sistema de Alarmes', 'Portão Automático', 'Cofre Secreto'
  ];
  const statusList = ['ativo', 'manutencao', 'inativo'];
  const tipos = ['Veiculo', 'Equipamento', 'Dispositivo'];
  for (let i = 0; i < nomes.length; i++) {
    recursos.push({
      id: i + 1,
      nome: nomes[i],
      tipo: tipos[Math.floor(Math.random() * tipos.length)],
      status: statusList[Math.floor(Math.random() * statusList.length)],
      atualizado_em: new Date().toISOString()
    });
  }
  // Atualiza o arquivo db.json mantendo outros dados
  let db = {};
  if (fs.existsSync(DB_PATH)) {
    try {
      db = JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
    } catch (e) { db = {}; }
  }
  db.recursos = recursos;
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}


function populateLogs() {
  const logs = [];
  const users = ['Bruce Wayne', 'Alfred Pennyworth', 'Selina Kyle', 'Lucius Fox'];
  const locations = ['Batcaverna', 'Laboratório', 'Garagem', 'Centro de Vigilância'];
  for (let i = 0; i < 12; i++) {
    const daysAgo = Math.floor(Math.random() * 30);
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    logs.push({
      id: i + 1,
      user: users[Math.floor(Math.random() * users.length)],
      action: Math.random() > 0.2 ? 'Acesso Autorizado' : 'Acesso Negado',
      location: locations[Math.floor(Math.random() * locations.length)],
      status: Math.random() > 0.2 ? 'success' : 'fail',
      datetime: date.toISOString(),
      ip: `192.168.1.${100 + i}`,
      alerta: Math.random() > 0.8 ? true : false
    });
  }
  fs.writeFileSync(LOGS_PATH, JSON.stringify(logs, null, 2));
}


app.use('/api/', limiter);

// --- Rotas da API ---
app.use('/api/auth', authRouter);

app.use('/api/recursos', recursosRouter);
app.use('/api/acessos', acessosRouter);

app.use(express.static(path.join(__dirname, 'public')));

// Rotas que servem HTML específicos
app.get('/', (req, res) => {
  populateRecursos();
  populateLogs();
  res.sendFile(path.join(__dirname, 'public', 'loginPage', 'login.html'));
});
app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dashboard', 'dashboard.html'));
});
app.get('/recursos', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'recursos', 'recursos.html'));
});
app.get('/acessos', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'logsAcessos', 'acessos.html'));
});

// 404 handler (rota não encontrada)
app.use((req, res, next) => {
  res.status(404).json({ error: 'Rota não encontrada' });
});

// Error handler centralizado
app.use((err, req, res, next) => {
  console.error(err.stack);
  const status = err.status || 500;
  res.status(status).json({
    error: err.message || 'Erro interno no servidor'
  });
});

// Start
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}  (env: ${process.env.NODE_ENV || 'dev'})`);
});
