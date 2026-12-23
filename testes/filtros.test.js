import test from 'node:test';
import assert from 'node:assert/strict';
import { FILTROS, paramsPadrao } from '../src/catalogo.js';
import { explicarPixel } from '../src/explicacao.js';
import { CLASSE, aplicarFiltro, histograma, limiarOtsu, matrizGaussiana } from '../src/filtros.js';

function criar(width, height, cor) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) data.set([...cor(x, y), 255], (y * width + x) * 4);
  }
  return { width, height, data };
}
const tom = (imagem, x, y) => imagem.data[(y * imagem.width + x) * 4];
const liso = criar(8, 8, () => [90, 120, 200]);
const degrau = criar(16, 12, (x) => (x < 8 ? [20, 20, 20] : [220, 220, 220]));
// Imagem variada e fixa, para comparar resultado e explicação.
const variada = criar(13, 11, (x, y) => [(x * 37 + y * 91) % 256, (x * 73 + y * 17) % 256, (x * y * 29) % 256]);

test('tons de cinza usa os pesos de luminosidade', () => {
  assert.equal(tom(aplicarFiltro('cinza', liso, {}).imagem, 3, 3), 120); // 26,91 + 70,44 + 22,8
});

test('matrizes gaussianas são simétricas e o divisor é a soma', () => {
  for (const lado of [3, 5, 7]) {
    const { pesos, divisor } = matrizGaussiana(lado);
    assert.equal(pesos.length, lado * lado);
    assert.deepEqual(pesos, [...pesos].reverse());
    assert.equal(divisor, 4 ** (lado - 1));
  }
});

test('desfoque, nitidez e relevo não mudam uma cor lisa, nem nas bordas', () => {
  for (const [id, params] of [['desfoque', { lado: 7 }], ['nitidez', { forca: 2 }], ['relevo', {}]]) {
    assert.deepEqual(aplicarFiltro(id, liso, params).imagem.data, liso.data, id);
  }
});

test('Sobel é zero em área lisa e forte na divisa', () => {
  const { imagem } = aplicarFiltro('sobel', degrau, {});
  assert.equal(tom(imagem, 2, 5), 0);
  assert.equal(tom(imagem, 7, 5), 255);
});

test('Canny desenha uma única linha fina na divisa', () => {
  const { imagem, extra } = aplicarFiltro('canny', degrau, { minimo: 60, maximo: 140 });
  for (let y = 0; y < degrau.height; y++) {
    const acesos = Array.from({ length: degrau.width }, (_, x) => tom(imagem, x, y)).filter(Boolean);
    assert.equal(acesos.length, 1, `linha ${y}`);
  }
  assert.ok(extra.classe.includes(CLASSE.forte));
});

test('Canny aceita os controles invertidos', () => {
  const a = aplicarFiltro('canny', variada, { minimo: 60, maximo: 140 });
  const b = aplicarFiltro('canny', variada, { minimo: 140, maximo: 60 });
  assert.deepEqual(a.imagem.data, b.imagem.data);
});

test('Otsu encontra um corte entre os dois tons', () => {
  const corte = limiarOtsu(Float32Array.from([20, 20, 20, 220, 220]));
  assert.ok(corte > 20 && corte <= 220);
});

test('preto e branco respeita o corte manual', () => {
  const { imagem } = aplicarFiltro('limiar', degrau, { automatico: false, limiar: 221 });
  assert.equal(tom(imagem, 12, 5), 0);
});

test('histograma conta todos os pixels', () => {
  assert.equal(histograma(variada).reduce((a, b) => a + b, 0), 13 * 11);
});

test('a explicação chega ao mesmo valor da imagem, em todos os pixels e filtros', () => {
  for (const filtro of FILTROS) {
    const params = paramsPadrao(filtro);
    const { imagem, extra } = aplicarFiltro(filtro.id, variada, params);
    for (let y = 0; y < variada.height; y++) {
      for (let x = 0; x < variada.width; x++) {
        for (let canal = 0; canal < 3; canal++) {
          const { tom: explicado } = explicarPixel(filtro.id, params, variada, extra, x, y, canal);
          const real = imagem.data[(y * variada.width + x) * 4 + canal];
          assert.ok(Math.abs(explicado - real) <= 1, `${filtro.id} em ${x},${y}: ${explicado} e ${real}`);
        }
      }
    }
  }
});
