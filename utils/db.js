// utils/db.js — Conexão com o banco de dados PostgreSQL
// Corrigido: string de conexão malformada (B3)
// Corrigido: adicionado db.connect() e exportação correta (B12)

const { Pool } = require("pg");

// Usa Pool em vez de Client para melhor gerenciamento de conexões
const db = new Pool({
  connectionString:
    process.env.DATABASE_URL ||
    "postgresql://postgres:postgres@localhost:5432/bug-tracker",
});

db.connect()
  .then(() => console.log("Conectado ao banco de dados PostgreSQL"))
  .catch((err) =>
    console.warn(
      "Aviso: Banco de dados não disponível, usando localStorage no cliente.",
      err.message
    )
  );

module.exports = db;
