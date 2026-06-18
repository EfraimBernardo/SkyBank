const { Pool } = require("pg");
const pool = new Pool({
    host: "localhost",
    port: 5432,
    user: "postgres",
    password: "Programator123",
    database: "sgb"
});

pool.connect()
    .then(() => console.log("Conectado ao banco"))
    .catch((err) => console.error("Erro:", err));

module.exports = pool;