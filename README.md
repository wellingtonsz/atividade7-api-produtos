# Projeto Prático 2 - API de Produtos

Aplicação web em **Node.js** com **Express.js** que consome a API externa
[DummyJSON](https://dummyjson.com/products) e permite consultar, pesquisar,
filtrar, ordenar e paginar produtos.

O consumo da API externa é feito com a **Fetch API**, utilizando
`async`/`await`, tratamento das respostas HTTP com `response.ok` e
`response.status`, interpretação dos dados com `response.json()` e
tratamento de exceções com `try`/`catch`.

## Como rodar

```bash
npm install
npm start
```

O servidor sobe em `http://localhost:3000`.

## Estrutura

- `app.js` — cria a aplicação Express e inicia o servidor
- `router.js` — define todas as rotas da API

## Endpoints

| Método | Rota | Descrição |
| ------ | ---- | --------- |
| GET | `/api/produtos` | Lista produtos com paginação, filtros e ordenação |
| GET | `/api/produtos/:id` | Retorna um produto pelo id |
| GET | `/api/produtos/buscar?nome=phone` | Pesquisa produtos pelo nome |
| GET | `/api/produtos?categoria=beauty` | Filtra produtos por categoria |
| GET | `/api/categorias` | Lista as categorias disponíveis |

### Parâmetros de consulta

- `page` — página atual (padrão: `1`)
- `limit` — itens por página, de 1 a 100 (padrão: `10`)
- `categoria` — filtra pela categoria (ex.: `beauty`)
- `nome` — pesquisa pelo nome (ex.: `phone`)
- `ordenarPor` — `titulo` ou `preco`
- `ordem` — `asc` (crescente) ou `desc` (decrescente)

Os parâmetros podem ser combinados, por exemplo:

```
GET /api/produtos?categoria=beauty&ordenarPor=preco&ordem=desc&page=1&limit=5
```

### Resposta das listagens

Retorna apenas os atributos `id`, `titulo`, `descricao`, `preco`,
`categoria`, `estoque` e `imagem`, junto com os metadados da paginação:

```json
{
  "produtos": [
    {
      "id": 1,
      "titulo": "Essence Mascara Lash Princess",
      "descricao": "...",
      "preco": 9.99,
      "categoria": "beauty",
      "estoque": 99,
      "imagem": "https://cdn.dummyjson.com/..."
    }
  ],
  "paginacao": {
    "paginaAtual": 1,
    "itensPorPagina": 10,
    "totalItens": 194,
    "totalPaginas": 20
  }
}
```

Parâmetros inválidos retornam `400`, produto inexistente retorna `404`
e falhas na consulta à API externa retornam `500`, sempre com uma
mensagem de erro em JSON.
