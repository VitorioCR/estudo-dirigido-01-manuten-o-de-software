/**
 * main.js — Servidor Express do Bug Tracker
 *
 * CORREÇÕES APLICADAS:
 * - B1: Removido código de cliente (localStorage, document) que estava neste arquivo
 * - B2: Corrigido app.listen para usar PORT em vez de NODE_ENV
 * - B11: Corrigido app.engine com extname definido
 * - B12: Removido pg Client duplicado (db.js já cuida da conexão)
 */

const express = require("express");
const cookieSession = require("cookie-session");
const app = express();
const db = require("./utils/db"); // Conexão com PostgreSQL (utils/db.js)
const helmet = require("helmet");
const hb = require("express-handlebars");

const PORT = process.env.PORT || 8080;

// ===========================================================
// VIEW ENGINE
// ===========================================================

// Corrigido B11: definir extname evita conflito no express-handlebars v3+
app.engine(
  "handlebars",
  hb({
    extname: ".handlebars",
    defaultLayout: "main",
  })
);
app.set("view engine", "handlebars");

// ===========================================================
// MIDDLEWARE
// ===========================================================

// Arquivos estáticos (CSS, JS do cliente)
app.use(express.static("./public"));

// Parse de form data
app.use(
  express.urlencoded({
    extended: false,
  })
);

// Cookie session
app.use(
  cookieSession({
    secret: "bug-tracker-secret-key",
    maxAge: 1000 * 60 * 60 * 24 * 14, // 14 dias
  })
);

// Segurança via Helmet
// Nota: CSP relaxado para permitir CDNs (marked.js, Google Fonts)
app.use(
  helmet({
    contentSecurityPolicy: false,
  })
);

// ===========================================================
// ROTAS
// ===========================================================

/**
 * GET / — Página principal do tracker
 */
app.get("/", function (req, res) {
  res.render("tracker", {
    layout: "main",
  });
});

/**
 * GET /logout — Encerra a sessão
 */
app.get("/logout", function (req, res) {
  console.log("Encerrando sessão.");
  req.session = null; // Limpar cookie session (corrigido: req.logout() é do Passport)
  res.redirect("/");
});

// ===========================================================
// INICIALIZAÇÃO DO SERVIDOR
// ===========================================================

// Corrigido B2: usar PORT em vez de NODE_ENV
app.listen(PORT, () =>
  console.log(`🚀 Bug Tracker rodando em http://localhost:${PORT}`)
);
