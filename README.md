# Enciclopédia Alien

Enciclopédia de fã com os aliens do Omnitrix (Ben 10, Força Alienígena, Supremacia Alienígena e Omniverse): espécie, planeta natal, corpo, poderes, fraquezas e série de estreia.

Site estático em HTML, CSS e JavaScript puros, sem dependências.

## Rodando

O site lê `data/aliens.json` com `fetch`, então precisa ser aberto por um servidor (abrir o `index.html` direto no navegador não funciona):

```bash
python3 -m http.server 8000
```

Depois acesse http://localhost:8000. Também funciona direto no GitHub Pages.

## Recursos

- **Omnitrix interativo**: gire o seletor com a roda do mouse, arrastando o anel, pelas setas do teclado ou pelos botões. "Transformar!" dispara o clarão verde e abre a ficha; "Aleatório" gira o seletor e sorteia um alien
- **Formas Supremas**: as 8 formas Supremas do Ben (Ultimatrix) entram no ranking com selo dourado; a ficha liga cada alien à sua forma Suprema e vice-versa. Um botão mostra ou esconde as Supremas
- **Ranking de poder**: os aliens ficam divididos nos ranks S+, S, A, B, C, D e E, com o Alien X sozinho no Rank X, acima de todos. Um botão alterna para a ordem alfabética (A–Z)
- **Arquivo de DNA**: cada alien aparece como silhueta; ao passar o mouse, uma varredura revela as cores e o cartão se inclina em 3D (no celular, as cores aparecem ao rolar)
- **Ficha imersiva** com anéis animados na cor do alien, navegação para o anterior e o próximo (inclusive com ← e →) e link próprio (`#heatblast`, `#xlr8`...)
- Busca por nome (português ou original), espécie ou planeta, ignorando acentos, e filtro pela série de estreia; o Omnitrix acompanha os filtros
- Efeitos sonoros opcionais (botão "Som", desligado por padrão). O relógio toca `sons/selecionar.mp3` ao girar e `sons/transformar.mp3` ao transformar; para trocar, basta substituir esses arquivos. O resto da interface usa efeitos sintetizados.
- Respeita a preferência do sistema por menos animação e funciona pelo teclado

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
  "rank": "A",
  "cor": "#ff6a2b",
  "imagem": "https://static.wikia.nocookie.net/ben10/images/...",
  "creditoImagem": "https://ben10.fandom.com/wiki/Heatblast_(Classic)"
}
```

- `nomeBR` é o nome da dublagem brasileira. Quando é `null`, o site mostra o nome original.
- `especie` e `planeta` são `null` quando não são conhecidos. O site mostra "Espécie desconhecida" e "Planeta desconhecido".
- `estreia` aponta para um `id` da lista `series`.
- `suprema: true` marca uma forma Suprema, e `base` aponta para o `id` do alien original.
- `imagemComFundo: true` indica uma imagem que não é recortada (com cenário). Ela aparece colorida no cartão, sem o efeito de silhueta.
- `rank` aponta para um `id` da lista `ranks` (`X`, `S+`, `S`, `A`, `B`, `C`, `D` ou `E`). A lista `ranks` define a ordem, o título, a descrição e a cor de cada faixa. O ranking é uma opinião baseada no poder de cada alien na série: para mudar um alien de faixa, basta trocar o `rank` dele.
- `imagem` aponta para a arte do alien no Ben 10 Fandom Wiki no estilo da série em que ele estreou: Diamante com o traço da série clássica, Eco Eco Supremo com o de Supremacia Alienígena (as imagens não ficam no repositório). `creditoImagem` é a página de origem, exibida como crédito na ficha. Se a imagem não carregar, a ficha mostra só a inicial do nome.
- O campo opcional `origem` explica casos especiais sem planeta (ex.: Way Big, cuja espécie nasce em tempestades cósmicas).

Para adicionar um alien, inclua um objeto novo em `aliens` seguindo o formato acima.

## Aviso

Projeto de fã sem fins lucrativos. Ben 10, seus personagens e as imagens pertencem aos respectivos detentores de direitos. As imagens são exibidas a partir do Ben 10 Fandom Wiki, com crédito em cada ficha.
