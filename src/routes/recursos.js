const express = require('express');
const path = require('path');
const fs = require('fs');

const router = express.Router();
const filePath = path.join(__dirname, '../data/db.json');

// Função auxiliar para ler os dados do arquivo
function readDB() {
  const data = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(data);
}

// Função auxiliar para salvar os dados no arquivo
function writeDB(data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

// CREATE - adicionar recurso
router.post("/", (req, res) => {
  const db = readDB();
  const { nome, tipo, status } = req.body;

  const novoRecurso = {
    id: db.recursos.length ? db.recursos[db.recursos.length - 1].id + 1 : 1,
    nome,
    tipo,
    status: status || "ativo",
    atualizado_em: new Date().toISOString()
  };

  db.recursos.push(novoRecurso);
  writeDB(db);

  res.status(201).json(novoRecurso);
});

// READ - listar todos recursos
router.get("/", (req, res) => {
  const db = readDB();
  res.json(db.recursos);
});

// READ - buscar recurso por ID
router.get("/:id", (req, res) => {
  const db = readDB();
  const recurso = db.recursos.find(r => r.id === Number(req.params.id));

  if (!recurso) {
    return res.status(404).json({ error: "Recurso não encontrado" });
  }
  res.json(recurso);
});

// UPDATE - editar recurso
router.put("/:id", (req, res) => {
  const db = readDB();
  const index = db.recursos.findIndex(r => r.id === Number(req.params.id));

  if (index === -1) {
    return res.status(404).json({ error: "Recurso não encontrado" });
  }

  db.recursos[index] = { ...db.recursos[index], ...req.body, atualizado_em: new Date().toISOString() };
  writeDB(db);

  res.json(db.recursos[index]);
});

// DELETE - remover recurso
router.delete("/:id", (req, res) => {
  const db = readDB();
  const index = db.recursos.findIndex(r => r.id === Number(req.params.id));
  
  if (index === -1) {
    return res.status(404).json({ error: "Recurso não encontrado" });
  }

  const removido = db.recursos.splice(index, 1);
  writeDB(db);

  res.json({ message: "Recurso removido com sucesso", removido });
});

module.exports = router;