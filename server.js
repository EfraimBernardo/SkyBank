const express = require("express");
const pool = require("./config/db");
const app = express();

const PORT = 10000;

app.use(express.json());
app.use(express.static("./public"));

app.get("/", (req, res) =>{
    res.sendFile(__dirname, + "index.html");
});

app.listen(PORT, () => {
    console.log(`Rodando em http://localhost:${PORT}`);
});