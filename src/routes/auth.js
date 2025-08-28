const express = require('express');
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');

const router = express.Router();

// SECRET via env
const SECRET = process.env.JWT_SECRET;
const TOKEN_EXP = process.env.JWT_EXPIRES_IN;


// caminho para o db.json
const DB_PATH = path.join(__dirname, '../data/db.json');


function readDb() {
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    console.error("Erro ao ler DB:", err);
    return { users: [] };
  }
}


function authMiddleware(req, res, next) {
  const authHeader = req.headers["authorization"];
  if (!authHeader) return res.status(401).json({ error: "Token não fornecido" });

  const token = authHeader.replace("Bearer ", "");
  try {
    const decoded = jwt.verify(token, SECRET);
    req.user = decoded;
    return next();
  } catch (err) {
    return res.status(401).json({ error: "Token inválido" });
  }
}


function roleRequired(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Sem permissão" });
    }
    next();
  };
}


router.post("/login", async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: "username e password são obrigatórios" });
  }

  const db = readDb();
  const user = db.users.find(u => String(u.username) === String(username));

  if (!user) {
    return res.status(401).json({ erro: "❌ Credenciais inválidas" });
  }


  // Suporta:
//  - senha salva em texto simples no db.json: compara diretamente
//  - senha salva como hash bcrypt: usa bcrypt.compare
  const stored = user.password || user.senha || "";
  let passwordMatches = false;

  try {
    if (typeof stored === 'string' && stored.startsWith('$2')) {
      // bcrypt hash detectado
      passwordMatches = await bcrypt.compare(password, stored);
    } else {
      // comparação direta
      passwordMatches = password === stored;
    }
  } catch (err) {
    console.error("Erro ao verificar senha:", err);
    return res.status(500).json({ error: "Erro interno ao verificar credenciais" });
  }

  if (!passwordMatches) {
    return res.status(401).json({ erro: "❌ Credenciais inválidas" });
  }

  // Sucesso: cria token
  const payload = {
    id: user.id,
    username: user.username,
    role: user.role
  };

  const token = jwt.sign(payload, SECRET, { expiresIn: TOKEN_EXP });

  return res.json({ token, role: user.role, username: user.username });
});

router.get('/me', authMiddleware, (req, res) => {
  return res.json({
    id: req.user.id,
    username: req.user.username,
    role: req.user.role
  });
});

module.exports = router;
