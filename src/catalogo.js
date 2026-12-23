// Textos e controles de cada filtro. A interface é montada a partir desta lista.
export const FILTROS = [
  {
    id: 'sobel',
    nome: 'Bordas (Sobel)',
    texto: 'Compara os dois lados de cada pixel. Quanto maior a diferença de tom, mais claro o resultado.',
    uso: 'É a base de muitos detectores de borda e lembra o que as primeiras camadas de uma rede neural aprendem.',
    controles: [],
  },
  {
    id: 'canny',
    nome: 'Contornos (Canny)',
    texto: 'Suaviza a foto, mede onde o tom muda, afina as linhas e guarda só as bordas confiáveis.',
    uso: 'Usado para encontrar o contorno de objetos, faixas de estrada e páginas digitalizadas.',
    controles: [
      { id: 'minimo', tipo: 'faixa', nome: 'Borda fraca a partir de', min: 10, max: 300, passo: 5, padrao: 60 },
      { id: 'maximo', tipo: 'faixa', nome: 'Borda forte a partir de', min: 10, max: 400, passo: 5, padrao: 140 },
    ],
  },
  {
    id: 'desfoque',
    nome: 'Desfoque',
    texto: 'Troca cada pixel pela média dos vizinhos, com mais peso para os que estão perto.',
    uso: 'Reduz o ruído antes de outras etapas, como a detecção de contornos.',
    controles: [{ id: 'lado', tipo: 'faixa', nome: 'Tamanho da matriz', min: 3, max: 7, passo: 2, padrao: 5 }],
  },
  {
    id: 'nitidez',
    nome: 'Nitidez',
    texto: 'Reforça o pixel do centro e subtrai os vizinhos, o que destaca os detalhes.',
    uso: 'Melhora fotos levemente borradas e textos pouco legíveis.',
    controles: [{ id: 'forca', tipo: 'faixa', nome: 'Força', min: 0.5, max: 3, passo: 0.5, padrao: 1 }],
  },
  {
    id: 'limiar',
    nome: 'Preto e branco',
    texto: 'Escolhe um tom de corte: o que for mais claro vira branco e o resto vira preto.',
    uso: 'Separa texto e fundo antes de um programa ler o documento.',
    controles: [
      { id: 'automatico', tipo: 'chave', nome: 'Escolher o corte sozinho (método de Otsu)', padrao: true },
      { id: 'limiar', tipo: 'faixa', nome: 'Tom de corte', min: 1, max: 255, passo: 1, padrao: 128 },
    ],
  },
  {
    id: 'cinza',
    nome: 'Tons de cinza',
    texto: 'Junta vermelho, verde e azul em um só valor. O verde pesa mais porque o olho é mais sensível a ele.',
    uso: 'Deixa a imagem com um canal em vez de três e simplifica as próximas contas.',
    controles: [],
  },
  {
    id: 'relevo',
    nome: 'Relevo',
    texto: 'Subtrai um canto e soma o canto oposto, como se uma luz batesse de lado na foto.',
    uso: 'Ajuda a enxergar textura e a entender como a posição dos pesos muda o resultado.',
    controles: [],
  },
  {
    id: 'propria',
    nome: 'Crie o seu',
    texto: 'Escreva os nove pesos e veja o que acontece. Se a soma for positiva, o resultado é dividido por ela.',
    uso: 'Comece por −1 em volta e 8 no centro e depois troque o 8 por 9.',
    controles: [{ id: 'pesos', tipo: 'matriz', nome: 'Pesos', padrao: [-1, -1, -1, -1, 8, -1, -1, -1, -1] }],
  },
];

export const paramsPadrao = (filtro) =>
  Object.fromEntries(filtro.controles.map((c) => [c.id, structuredClone(c.padrao)]));
