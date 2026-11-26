require("dotenv").config();
const mysql = require("mysql2");

// Pool de conexões: várias requisições concorrentes reaproveitam conexões TCP.
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

/**
 * Versão promisificada de pool.query, usada pelos serviços (login, cadastro).
 * O pool continua expondo o callback original para o restante do controller.
 */
function queryAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    pool.query(sql, params, (err, results) => {
      if (err) return reject(err);
      resolve(results);
    });
  });
}

pool.getConnection((err, connection) => {
  if (err) {
    console.error("Erro ao conectar ao banco:", err.message);
    return;
  }
  console.log("Conectado ao MySQL");
  connection.release();
});

module.exports = pool;
module.exports.queryAsync = queryAsync;
