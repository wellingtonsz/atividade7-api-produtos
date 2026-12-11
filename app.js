const express = require('express');
const router = require('./router');

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(router);

// Qualquer rota que não exista retorna 404
app.use((req, res) => {
  res.status(404).json({ erro: 'Rota não encontrada.' });
});

app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
