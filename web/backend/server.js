<<<<<<< HEAD
require("dotenv").config();

const crypto = require("crypto");
const express = require("express");
const path = require("path");
const compression = require("compression");
const session = require("express-session");

const app = express();
app.disable("x-powered-by");

// Comprime respostas (gzip/brotli) — reduz HTML/CSS/JSON enviados ao navegador.
app.use(compression());

app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(express.json({ limit: "1mb" }));

// Identificador de requisição usado pelo tratador de erros padronizado.
app.use((req, res, next) => {
  req.logRequestId = req.headers["x-request-id"] || crypto.randomUUID();
  res.setHeader("X-Request-Id", req.logRequestId);
  next();
});

const caminhoFrontend = path.join(__dirname, "../Frontend");
const caminhoUploads = path.join(__dirname, "../uploads");

const opcoesEstaticos = {
  etag: true,
  maxAge: "30d", // cache do navegador para imagens/CSS/JS versionáveis
  setHeaders(res, filePath) {
    // HTML muda com frequência: nunca deve ficar 30 dias em cache.
    if (filePath.endsWith(".html")) {
      res.setHeader("Cache-Control", "no-cache");
    }
  },
};

app.use(express.static(caminhoFrontend, opcoesEstaticos));
app.use("/uploads", express.static(caminhoUploads, opcoesEstaticos));

app.use(
  session({
    secret: process.env.SESSION_SECRET || "segredo-ifce-eventos-trocar-em-producao",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 1000 * 60 * 60 * 8, // 8 horas
    },
  }),
);

app.get("/", (req, res) => {
  res.sendFile(path.join(caminhoFrontend, "login.html"));
});

const controller = require("./controller");
app.use("/", controller);

// Tratador de erros padronizado — deve ser o ÚLTIMO middleware.
const { tratadorDeErros } = require("./middlewares/erros");
app.use(tratadorDeErros);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});
=======
const express = require('express');
const path = require('path');
const app = express();

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(express.static(path.join(__dirname, '../Frontend')));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

const controller = require('./controller');
app.use('/', controller);

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../Frontend/login.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});
>>>>>>> 1b9079c94cba0cd4a2c7874dd3ad2f8820fedc06
