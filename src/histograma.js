// Gráficos de tons e a tabela equivalente.
import { histograma } from './filtros.js';

const SVG = 'http://www.w3.org/2000/svg';
const FAIXAS = 64;
const porcento = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 });

function criarGrafico(titulo, classe) {
  const figura = document.createElement('figure');
  figura.className = `histograma ${classe}`;
  const legenda = document.createElement('figcaption');
  const nome = document.createElement('strong');
  nome.textContent = titulo;
  const leitura = document.createElement('span');
  legenda.append(nome, leitura);
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', `0 0 ${FAIXAS} 100`);
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  const barras = Array.from({ length: FAIXAS }, (_, i) => {
    const barra = document.createElementNS(SVG, 'rect');
    barra.setAttribute('x', i + 0.1);
    barra.setAttribute('width', 0.8);
    svg.append(barra);
    return barra;
  });
  figura.append(legenda, svg);

  let partes = [];
  let foco = null;
  const limpar = () => {
    foco?.classList.remove('foco');
    foco = null;
    leitura.textContent = '';
  };
  svg.addEventListener('pointermove', (evento) => {
    limpar();
    const area = svg.getBoundingClientRect();
    const i = Math.min(FAIXAS - 1, Math.max(0, Math.floor(((evento.clientX - area.left) / area.width) * FAIXAS)));
    foco = barras[i];
    foco.classList.add('foco');
    leitura.textContent = `Tons ${i * 4} a ${i * 4 + 3}: ${porcento.format(partes[i])}`;
  });
  svg.addEventListener('pointerleave', limpar);

  return {
    figura,
    atualizar(imagem) {
      limpar();
      const contagem = histograma(imagem, FAIXAS);
      const total = imagem.width * imagem.height;
      const pico = Math.max(...contagem);
      partes = contagem.map((n) => n / total);
      barras.forEach((barra, i) => {
        const altura = (contagem[i] / pico) * 100;
        barra.setAttribute('y', 100 - altura);
        barra.setAttribute('height', altura);
      });
      return partes;
    },
  };
}

export function montarHistogramas(lugar, tabela) {
  const antes = criarGrafico('Original', 'antes');
  const depois = criarGrafico('Com o filtro', 'depois');
  lugar.append(antes.figura, depois.figura);
  let partesAntes = [];

  return {
    original(imagem) {
      partesAntes = antes.atualizar(imagem);
    },
    resultado(imagem) {
      const partesDepois = depois.atualizar(imagem);
      const grupo = (partes, i) => porcento.format(partes.slice(i * 8, i * 8 + 8).reduce((a, b) => a + b, 0));
      tabela.replaceChildren(...Array.from({ length: 8 }, (_, i) => {
        const linha = document.createElement('tr');
        const titulo = document.createElement('th');
        titulo.scope = 'row';
        titulo.textContent = `${i * 32} a ${i * 32 + 31}`;
        linha.append(titulo);
        for (const partes of [partesAntes, partesDepois]) linha.insertCell().textContent = grupo(partes, i);
        return linha;
      }));
    },
  };
}
