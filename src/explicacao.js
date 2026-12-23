// Refaz a conta de um único pixel, passo a passo, para mostrar na tela.
import { CLASSE, SOBEL_X, SOBEL_Y, luminosidade, matrizDoFiltro } from './filtros.js';

export const CANAIS = ['Vermelho', 'Verde', 'Azul'];

const formato = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
export const numero = (valor) => formato.format(valor).replace('-', '−');
const aoQuadrado = (valor) => (valor < 0 ? `(${numero(valor)})²` : `${numero(valor)}²`);
const paraTom = (valor) => Math.min(255, Math.max(0, Math.round(valor)));

function vizinhanca({ width, height }, x, y, lado, ler) {
  const raio = (lado - 1) / 2;
  const valores = [];
  for (let j = -raio; j <= raio; j++) {
    for (let i = -raio; i <= raio; i++) {
      const px = Math.min(width - 1, Math.max(0, x + i));
      const py = Math.min(height - 1, Math.max(0, y + j));
      valores.push(ler((py * width + px) * 4));
    }
  }
  return valores;
}

const somaPonderada = (valores, pesos) => valores.reduce((soma, v, i) => soma + v * pesos[i], 0);

/**
 * Devolve { grades, passos, tom, usaCanal }.
 * grades: vizinhos e pesos lado a lado. passos: [rótulo, conta]. tom: resultado de 0 a 255.
 */
export function explicarPixel(id, params, imagem, extra, x, y, canal) {
  const { width, data } = imagem;
  const p = (y * width + x) * 4;
  const [r, g, b] = [data[p], data[p + 1], data[p + 2]];
  const matriz = matrizDoFiltro(id, params);

  if (matriz) {
    const valores = vizinhanca(imagem, x, y, matriz.lado, (i) => data[i + canal]);
    const soma = somaPonderada(valores, matriz.pesos);
    const final = soma / matriz.divisor;
    const passos = [['Soma de pixel × peso', numero(soma)]];
    if (matriz.divisor !== 1) {
      passos.push([`Dividido por ${numero(matriz.divisor)}, a soma dos pesos`, numero(final)]);
    }
    if (final < 0 || final > 255) passos.push(['Ajustado para caber entre 0 e 255', numero(paraTom(final))]);
    return { grades: [{ lado: matriz.lado, valores, pesos: matriz.pesos }], passos, tom: paraTom(final), usaCanal: true };
  }

  const cinza = luminosidade(r, g, b);
  const contaCinza = `0,299 × ${r} + 0,587 × ${g} + 0,114 × ${b} = ${numero(cinza)}`;

  if (id === 'cinza') {
    return { grades: [], passos: [['Vermelho, verde e azul com seus pesos', contaCinza]], tom: paraTom(cinza) };
  }

  if (id === 'limiar') {
    const branco = cinza >= extra.limiar;
    return {
      grades: [],
      passos: [
        ['Tom de cinza', contaCinza],
        ['Comparação com o corte', `${numero(cinza)} ${branco ? '≥' : '<'} ${extra.limiar}, então vira ${branco ? 'branco' : 'preto'}`],
      ],
      tom: branco ? 255 : 0,
    };
  }

  if (id === 'sobel') {
    const valores = vizinhanca(imagem, x, y, 3, (i) => luminosidade(data[i], data[i + 1], data[i + 2]));
    const gx = somaPonderada(valores, SOBEL_X);
    const gy = somaPonderada(valores, SOBEL_Y);
    const forca = Math.hypot(gx, gy);
    return {
      grades: [
        { nome: 'Esquerda e direita', lado: 3, valores, pesos: SOBEL_X },
        { nome: 'Cima e baixo', lado: 3, valores, pesos: SOBEL_Y },
      ],
      passos: [
        ['Diferença entre esquerda e direita', numero(gx)],
        ['Diferença entre cima e baixo', numero(gy)],
        ['Força da borda', `√(${aoQuadrado(gx)} + ${aoQuadrado(gy)}) = ${numero(forca)}`],
      ],
      tom: paraTom(forca),
    };
  }

  // Canny
  const i = y * width + x;
  const forca = extra.forca[i];
  const classe = extra.classe[i];
  const decisao = {
    [CLASSE.nada]: `Abaixo de ${extra.minimo}: não é borda`,
    [CLASSE.afinada]: 'Um vizinho muda mais: sai para afinar a linha',
    [CLASSE.descartada]: 'Fraca e longe de uma borda forte: sai',
    [CLASSE.ligada]: 'Fraca, mas ligada a uma borda forte: fica',
    [CLASSE.forte]: `A partir de ${extra.maximo}: borda forte, fica`,
  }[classe];
  return {
    grades: [],
    passos: [
      ['Força da mudança de tom, após suavizar', numero(forca)],
      ['Decisão', decisao],
    ],
    tom: classe >= CLASSE.ligada ? 255 : 0,
  };
}
