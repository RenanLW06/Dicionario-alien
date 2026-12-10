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

A base é própria. As APIs públicas de Ben 10 que existiam saíram do ar quando o plano gratuito do Heroku acabou.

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
  "cor": "#ff6a2b"
}
```

- `nomeBR` é `null` quando o nome da dublagem brasileira ainda não foi confirmado; nesse caso o site mostra o nome original.
- `estreia` aponta para um `id` da lista `series`.
- `planeta` é `null` quando o planeta natal não é conhecido. O campo opcional `origem` explica casos especiais (ex.: Way Big, cuja espécie nasce em tempestades cósmicas); sem ele, o site mostra "Planeta desconhecido".

Para adicionar um alien, inclua um objeto novo em `aliens` seguindo o formato acima.

## Aviso

Projeto de fã sem fins lucrativos. Ben 10 e seus personagens pertencem aos respectivos detentores de direitos.
