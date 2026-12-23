# Laboratório de imagens

Filtros de visão computacional que rodam no navegador, com a conta de cada pixel à mostra.

Escolha um filtro, compare com a foto original e toque em qualquer ponto da imagem. O painel mostra os pixels vizinhos, o peso de cada um e como a soma vira a cor final.

![Tela do projeto no computador: farol ao pôr do sol, com metade da imagem original e metade com as bordas detectadas](capturas/computador.webp)

## O que dá para fazer

- Aplicar oito filtros: bordas (Sobel), contornos (Canny), desfoque, nitidez, preto e branco, tons de cinza, relevo e um filtro criado por você.
- Ajustar os controles e ver o resultado na hora.
- Comparar o antes e o depois na mesma imagem.
- Acompanhar os tons da imagem em gráfico ou em tabela.
- Abrir, arrastar ou colar uma foto sua e baixar o resultado em PNG.

A foto não sai do aparelho: todo o processamento acontece no navegador, e a página bloqueia o envio de dados para outros sites. Fotos grandes são reduzidas para até 960 pixels no maior lado.

## Mais telas

| Documento em preto e branco | Tema escuro |
| --- | --- |
| ![Folha de papel fotografada, com o texto separado do fundo](capturas/documento.webp) | ![Cidade à noite com o filtro de desfoque, no tema escuro](capturas/tema-escuro.webp) |

<img src="capturas/celular.webp" alt="Projeto aberto no celular, com a imagem no topo e os filtros logo abaixo" width="300">

## Tecnologias

- HTML, CSS e JavaScript puro, sem bibliotecas
- Canvas para ler e desenhar os pixels
- Web Worker para aplicar os filtros sem travar a página
- Testes com o próprio Node.js

## Como rodar

Você precisa do [Node.js](https://nodejs.org) 20 ou mais novo. Não há nada para instalar além dele.

```bash
npm start
```

Depois, abra <http://localhost:5173>.

Para rodar os testes:

```bash
npm test
```

Um dos testes compara, pixel por pixel, a conta mostrada no painel com o resultado de todos os filtros.

## Como o código está organizado

| Arquivo | Função |
| --- | --- |
| `src/filtros.js` | Os filtros, escritos do zero |
| `src/explicacao.js` | A conta de um único pixel, passo a passo |
| `src/catalogo.js` | Textos e controles de cada filtro |
| `src/cenas.js` | Imagens de exemplo desenhadas por código |
| `src/trabalhador.js` | Processamento em segundo plano |
| `src/histograma.js` | Gráficos e tabela de tons |
| `src/app.js` | Interface e eventos |

## Acessibilidade

- Todos os controles funcionam pelo teclado, inclusive a escolha do pixel.
- O resultado do pixel é anunciado para leitores de tela.
- O tema claro ou escuro segue a preferência do sistema.
- A tela se adapta do celular ao computador.
