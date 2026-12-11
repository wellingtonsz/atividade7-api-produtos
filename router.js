const express = require('express');
const router = express.Router();

// API externa de produtos (DummyJSON)
const API_URL = 'https://dummyjson.com';

// Seleciona apenas os atributos pedidos no enunciado,
// já traduzindo os nomes dos campos para português.
function formatarProduto(produto) {
  return {
    id: produto.id,
    titulo: produto.title,
    descricao: produto.description,
    preco: produto.price,
    categoria: produto.category,
    estoque: produto.stock,
    imagem: produto.thumbnail
  };
}

// Consome a API externa utilizando a Fetch API com async/await.
// Trata as respostas HTTP com response.ok e response.status
// e interpreta os dados recebidos com response.json().
async function buscarNaApi(caminho) {
  const response = await fetch(`${API_URL}${caminho}`);

  if (!response.ok) {
    const erro = new Error(`Erro ao consultar a API externa (status ${response.status})`);
    erro.status = response.status;
    throw erro;
  }

  return response.json();
}

// Valida e interpreta os parâmetros de paginação e ordenação.
// Retorna { erro } quando algum parâmetro é inválido.
function lerParametros(query) {
  const pagina = query.page === undefined ? 1 : Number(query.page);
  const limite = query.limit === undefined ? 10 : Number(query.limit);
  const ordenarPor = query.ordenarPor; // 'titulo' ou 'preco'
  const ordem = query.ordem || 'asc'; // 'asc' (crescente) ou 'desc' (decrescente)

  if (!Number.isInteger(pagina) || pagina < 1) {
    return { erro: 'O parâmetro "page" deve ser um número inteiro maior que zero.' };
  }
  if (!Number.isInteger(limite) || limite < 1 || limite > 100) {
    return { erro: 'O parâmetro "limit" deve ser um número inteiro entre 1 e 100.' };
  }
  if (ordenarPor !== undefined && !['titulo', 'preco'].includes(ordenarPor)) {
    return { erro: 'O parâmetro "ordenarPor" deve ser "titulo" ou "preco".' };
  }
  if (!['asc', 'desc'].includes(ordem)) {
    return { erro: 'O parâmetro "ordem" deve ser "asc" ou "desc".' };
  }

  return { pagina, limite, ordenarPor, ordem };
}

// Aplica a ordenação e a paginação sobre a lista de produtos
// e monta a resposta com os metadados da paginação.
function montarResposta(produtos, { pagina, limite, ordenarPor, ordem }) {
  const lista = [...produtos];

  if (ordenarPor === 'titulo') {
    lista.sort((a, b) => a.titulo.localeCompare(b.titulo));
  } else if (ordenarPor === 'preco') {
    lista.sort((a, b) => a.preco - b.preco);
  }
  if (ordenarPor && ordem === 'desc') {
    lista.reverse();
  }

  const totalItens = lista.length;
  const totalPaginas = Math.ceil(totalItens / limite);
  const inicio = (pagina - 1) * limite;
  const produtosDaPagina = lista.slice(inicio, inicio + limite);

  return {
    produtos: produtosDaPagina,
    paginacao: {
      paginaAtual: pagina,
      itensPorPagina: limite,
      totalItens,
      totalPaginas
    }
  };
}

// GET /api/produtos
// Lista produtos com paginação, filtro por categoria, pesquisa por nome
// e ordenação por título ou preço (crescente ou decrescente), combináveis.
// Exemplos:
//   /api/produtos?page=2&limit=5
//   /api/produtos?categoria=beauty
//   /api/produtos?categoria=beauty&ordenarPor=preco&ordem=desc
router.get('/api/produtos', async (req, res) => {
  try {
    const parametros = lerParametros(req.query);
    if (parametros.erro) {
      return res.status(400).json({ erro: parametros.erro });
    }

    const { categoria, nome } = req.query;

    // Escolhe o endpoint da API externa de acordo com o filtro recebido.
    // O parâmetro limit=0 faz a DummyJSON retornar todos os produtos
    // correspondentes, para combinarmos filtro, ordenação e paginação aqui.
    let caminho = '/products?limit=0';
    if (nome) {
      caminho = `/products/search?q=${encodeURIComponent(nome)}&limit=0`;
    } else if (categoria) {
      caminho = `/products/category/${encodeURIComponent(categoria)}?limit=0`;
    }

    const dados = await buscarNaApi(caminho);
    let produtos = dados.products.map(formatarProduto);

    // Se vieram nome E categoria, o segundo filtro é aplicado aqui.
    if (nome && categoria) {
      produtos = produtos.filter((produto) => produto.categoria === categoria);
    }

    return res.json(montarResposta(produtos, parametros));
  } catch (erro) {
    console.error(erro);
    return res.status(500).json({ erro: 'Erro interno ao consultar os produtos.' });
  }
});

// GET /api/produtos/buscar?nome=phone
// Pesquisa produtos pelo nome. Também aceita paginação e ordenação.
// (Definida antes de /api/produtos/:id para "buscar" não ser lido como id.)
router.get('/api/produtos/buscar', async (req, res) => {
  try {
    const { nome } = req.query;
    if (!nome || !nome.trim()) {
      return res.status(400).json({
        erro: 'Informe o parâmetro "nome" para pesquisar. Exemplo: /api/produtos/buscar?nome=phone'
      });
    }

    const parametros = lerParametros(req.query);
    if (parametros.erro) {
      return res.status(400).json({ erro: parametros.erro });
    }

    const dados = await buscarNaApi(
      `/products/search?q=${encodeURIComponent(nome)}&limit=0`
    );
    const produtos = dados.products.map(formatarProduto);

    return res.json(montarResposta(produtos, parametros));
  } catch (erro) {
    console.error(erro);
    return res.status(500).json({ erro: 'Erro interno ao pesquisar os produtos.' });
  }
});

// GET /api/produtos/:id
// Retorna um produto específico pelo id.
router.get('/api/produtos/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({
        erro: 'O id do produto deve ser um número inteiro maior que zero.'
      });
    }

    const produto = await buscarNaApi(`/products/${id}`);
    return res.json(formatarProduto(produto));
  } catch (erro) {
    if (erro.status === 404) {
      return res.status(404).json({ erro: 'Produto não encontrado.' });
    }
    console.error(erro);
    return res.status(500).json({ erro: 'Erro interno ao consultar o produto.' });
  }
});

// GET /api/categorias
// Lista as categorias de produtos disponíveis na API externa.
router.get('/api/categorias', async (req, res) => {
  try {
    const categorias = await buscarNaApi('/products/categories');
    const resultado = categorias.map((categoria) => ({
      slug: categoria.slug,
      nome: categoria.name
    }));
    return res.json(resultado);
  } catch (erro) {
    console.error(erro);
    return res.status(500).json({ erro: 'Erro interno ao consultar as categorias.' });
  }
});

module.exports = router;
