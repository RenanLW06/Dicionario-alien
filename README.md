# Dicionário Alien

Enciclopédia de fã com os aliens do Omnitrix (Ben 10, Força Alienígena, Supremacia Alienígena e Omniverse): espécie, planeta natal, corpo, poderes, fraquezas e série de estreia.

Site estático em HTML, CSS e JavaScript puros, sem dependências.

## Rodando

O site lê `data/aliens.json` com `fetch`, então precisa ser aberto por um servidor (abrir o `index.html` direto no navegador não funciona):

```bash
python3 -m http.server 8000
```

Depois acesse http://localhost:8000. Também funciona direto no GitHub Pages.

## Recursos

- Busca por nome (português ou original), espécie ou planeta, ignorando acentos
- Filtro pela série de estreia
- Verbetes em ordem alfabética com atalho por letra
- Ficha detalhada de cada alien, com link próprio (`#heatblast`, `#xlr8`...)

## Dados (`data/aliens.json`)

A base é própria. As APIs públicas de Ben 10 que existiam saíram do ar quando o plano gratuito do Heroku acabou. Espécie, planeta natal, série de estreia e nomes brasileiros foram conferidos no [Ben 10 Fandom Wiki](https://ben10.fandom.com/) (versões em inglês e português); descrições, poderes e fraquezas são resumos próprios.

```json
{
  "id": "heatblast",
  "nome": "Heatblast",
  "nomeBR": "Chama",
  "especie": "Pyronite",
  "planeta": "Pyros",
  "corpo": "...",
  "descricao": "...",
  "poderes": ["..."],
  "fraquezas": ["..."],
  "estreia": "classico",
  "cor": "#ff6a2b",
  "imagem": "https://static.wikia.nocookie.net/ben10/images/...",
  "creditoImagem": "https://ben10.fandom.com/wiki/Heatblast_(Classic)"
}
```

- `nomeBR` é o nome da dublagem brasileira. Quando é `null`, o site mostra o nome original.
- `especie` e `planeta` são `null` quando não são conhecidos. O site mostra "Espécie desconhecida" e "Planeta desconhecido".
- `estreia` aponta para um `id` da lista `series`.
- `imagem` aponta para a arte do alien no Ben 10 Fandom Wiki (as imagens não ficam no repositório). `creditoImagem` é a página de origem, exibida como crédito na ficha. Se a imagem não carregar, a ficha mostra só a inicial do nome.
- O campo opcional `origem` explica casos especiais sem planeta (ex.: Way Big, cuja espécie nasce em tempestades cósmicas).

Para adicionar um alien, inclua um objeto novo em `aliens` seguindo o formato acima.

## Aviso

Projeto de fã sem fins lucrativos. Ben 10, seus personagens e as imagens pertencem aos respectivos detentores de direitos. As imagens são exibidas a partir do Ben 10 Fandom Wiki, com crédito em cada ficha.
