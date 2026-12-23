// Filtros de imagem escritos do zero. Este arquivo não usa nada do navegador,
// então roda igual na página, no Web Worker e nos testes.
// Uma imagem é { width, height, data }, com data em RGBA (como ImageData).

const limitar = (valor, minimo, maximo) => Math.min(maximo, Math.max(minimo, valor));

export const luminosidade = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

export const SOBEL_X = [-1, 0, 1, -2, 0, 2, -1, 0, 1];
export const SOBEL_Y = [-1, -2, -1, 0, 0, 0, 1, 2, 1];

const LINHAS_GAUSSIANAS = {
  3: [1, 2, 1],
  5: [1, 4, 6, 4, 1],
  7: [1, 6, 15, 20, 15, 6, 1],
};

/** Matriz gaussiana com pesos inteiros. O divisor é a soma dos pesos. */
export function matrizGaussiana(lado) {
  const linha = LINHAS_GAUSSIANAS[lado];
  const pesos = linha.flatMap((a) => linha.map((b) => a * b));
  return { lado, pesos, divisor: pesos.reduce((soma, peso) => soma + peso, 0) };
}

/** Devolve a matriz de um filtro de convolução, ou null se ele não usar uma. */
export function matrizDoFiltro(id, params) {
  if (id === 'desfoque') return matrizGaussiana(params.lado);
  if (id === 'nitidez') {
    const f = params.forca;
    return { lado: 3, pesos: [0, -f, 0, -f, 1 + 4 * f, -f, 0, -f, 0], divisor: 1 };
  }
  if (id === 'relevo') return { lado: 3, pesos: [-2, -1, 0, -1, 1, 1, 0, 1, 2], divisor: 1 };
  if (id === 'propria') {
    const soma = params.pesos.reduce((total, peso) => total + peso, 0);
    return { lado: 3, pesos: params.pesos, divisor: soma > 0 ? soma : 1 };
  }
  return null;
}

// Nas bordas da imagem, repete o pixel mais próximo.
function indicesComBorda(tamanho, raio) {
  return Int32Array.from({ length: tamanho + 2 * raio }, (_, i) => limitar(i - raio, 0, tamanho - 1));
}

export function convoluir(imagem, { lado, pesos, divisor }) {
  const { width, height, data } = imagem;
  const raio = (lado - 1) / 2;
  const colunas = indicesComBorda(width, raio);
  const linhas = indicesComBorda(height, raio);
  const saida = new Uint8ClampedArray(data.length);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let k = 0;
      for (let j = 0; j < lado; j++) {
        const inicio = linhas[y + j] * width;
        for (let i = 0; i < lado; i++) {
          const peso = pesos[k++];
          const p = (inicio + colunas[x + i]) * 4;
          r += data[p] * peso;
          g += data[p + 1] * peso;
          b += data[p + 2] * peso;
        }
      }
      const destino = (y * width + x) * 4;
      saida[destino] = r / divisor;
      saida[destino + 1] = g / divisor;
      saida[destino + 2] = b / divisor;
      saida[destino + 3] = 255;
    }
  }
  return { width, height, data: saida };
}

export function paraCinza({ width, height, data }) {
  const cinza = new Float32Array(width * height);
  for (let i = 0; i < cinza.length; i++) {
    cinza[i] = luminosidade(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
  }
  return cinza;
}

function deCinza(cinza, width, height) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < cinza.length; i++) {
    data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = cinza[i];
    data[i * 4 + 3] = 255;
  }
  return { width, height, data };
}

/** Força (magnitude) e direção da mudança de tom em cada pixel. */
export function gradiente(cinza, width, height) {
  const colunas = indicesComBorda(width, 1);
  const linhas = indicesComBorda(height, 1);
  const gx = new Float32Array(cinza.length);
  const gy = new Float32Array(cinza.length);
  const forca = new Float32Array(cinza.length);

  for (let y = 0; y < height; y++) {
    const acima = linhas[y] * width;
    const meio = y * width;
    const abaixo = linhas[y + 2] * width;
    for (let x = 0; x < width; x++) {
      const esq = colunas[x];
      const dir = colunas[x + 2];
      const i = meio + x;
      gx[i] = cinza[acima + dir] - cinza[acima + esq]
        + 2 * (cinza[meio + dir] - cinza[meio + esq])
        + cinza[abaixo + dir] - cinza[abaixo + esq];
      gy[i] = cinza[abaixo + esq] - cinza[acima + esq]
        + 2 * (cinza[abaixo + x] - cinza[acima + x])
        + cinza[abaixo + dir] - cinza[acima + dir];
      forca[i] = Math.hypot(gx[i], gy[i]);
    }
  }
  return { gx, gy, forca };
}

/** Escolhe o corte que melhor separa claro e escuro (método de Otsu). */
export function limiarOtsu(cinza) {
  const contagem = new Array(256).fill(0);
  let somaTotal = 0;
  for (const tom of cinza) {
    const t = Math.round(tom);
    contagem[t]++;
    somaTotal += t;
  }
  let melhor = 128;
  let maiorSeparacao = 0;
  let escuros = 0;
  let somaEscuros = 0;
  for (let t = 0; t < 255; t++) {
    escuros += contagem[t];
    somaEscuros += t * contagem[t];
    const claros = cinza.length - escuros;
    if (!escuros || !claros) continue;
    const diferenca = somaEscuros / escuros - (somaTotal - somaEscuros) / claros;
    const separacao = escuros * claros * diferenca * diferenca;
    if (separacao > maiorSeparacao) {
      maiorSeparacao = separacao;
      melhor = t + 1;
    }
  }
  return melhor;
}

export const CLASSE = { nada: 0, afinada: 1, descartada: 2, ligada: 3, forte: 4 };

/** Canny: suaviza, mede o gradiente, afina as linhas e liga as bordas fracas às fortes. */
export function canny(imagem, minimo, maximo) {
  const { width, height } = imagem;
  const suave = convoluir(imagem, matrizGaussiana(5));
  const { gx, gy, forca } = gradiente(paraCinza(suave), width, height);
  const classe = new Uint8Array(forca.length);
  const pilha = [];

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const f = forca[i];
      if (f < minimo) continue;
      // Compara com os dois vizinhos na direção em que o tom muda.
      const angulo = ((Math.atan2(gy[i], gx[i]) * 180) / Math.PI + 180) % 180;
      let dx = 1;
      let dy = 0;
      if (angulo >= 22.5 && angulo < 67.5) dy = 1;
      else if (angulo >= 67.5 && angulo < 112.5) [dx, dy] = [0, 1];
      else if (angulo >= 112.5 && angulo < 157.5) [dx, dy] = [-1, 1];
      const em = (px, py) => (px < 0 || py < 0 || px >= width || py >= height ? 0 : forca[py * width + px]);
      if (f <= em(x - dx, y - dy) || f < em(x + dx, y + dy)) {
        classe[i] = CLASSE.afinada;
      } else if (f >= maximo) {
        classe[i] = CLASSE.forte;
        pilha.push(i);
      } else {
        classe[i] = CLASSE.descartada;
      }
    }
  }

  // Uma borda fraca só fica se encostar em uma forte.
  while (pilha.length) {
    const i = pilha.pop();
    const x = i % width;
    const y = (i - x) / width;
    for (let ny = Math.max(0, y - 1); ny <= Math.min(height - 1, y + 1); ny++) {
      for (let nx = Math.max(0, x - 1); nx <= Math.min(width - 1, x + 1); nx++) {
        const vizinho = ny * width + nx;
        if (classe[vizinho] === CLASSE.descartada) {
          classe[vizinho] = CLASSE.ligada;
          pilha.push(vizinho);
        }
      }
    }
  }
  const bordas = classe.map((c) => (c >= CLASSE.ligada ? 255 : 0));
  return { imagem: deCinza(bordas, width, height), extra: { forca, classe, minimo, maximo } };
}

/** Aplica um filtro. `extra` leva dados intermediários usados na explicação. */
export function aplicarFiltro(id, imagem, params) {
  const { width, height } = imagem;
  const matriz = matrizDoFiltro(id, params);
  if (matriz) return { imagem: convoluir(imagem, matriz), extra: {} };

  if (id === 'canny') {
    // Se a pessoa cruzar os dois controles, o menor vale como mínimo.
    const [minimo, maximo] = [params.minimo, params.maximo].sort((a, b) => a - b);
    return canny(imagem, minimo, maximo);
  }

  const cinza = paraCinza(imagem);
  if (id === 'cinza') return { imagem: deCinza(cinza, width, height), extra: {} };
  if (id === 'sobel') {
    return { imagem: deCinza(gradiente(cinza, width, height).forca, width, height), extra: {} };
  }
  if (id === 'limiar') {
    const limiar = params.automatico ? limiarOtsu(cinza) : params.limiar;
    return {
      imagem: deCinza(cinza.map((tom) => (tom >= limiar ? 255 : 0)), width, height),
      extra: { limiar },
    };
  }
  throw new Error(`Filtro desconhecido: ${id}`);
}

/** Quantos pixels existem em cada faixa de tom. */
export function histograma(imagem, faixas = 64) {
  const contagem = new Array(faixas).fill(0);
  for (const tom of paraCinza(imagem)) {
    contagem[Math.min(faixas - 1, Math.floor((tom / 256) * faixas))]++;
  }
  return contagem;
}
