import { FILTROS, paramsPadrao } from './catalogo.js';
import { CENAS, desenharCena } from './cenas.js';
import { CANAIS, explicarPixel, numero } from './explicacao.js';
import { aplicarFiltro } from './filtros.js';
import { montarHistogramas } from './histograma.js';

const LADO_MAXIMO = 960;
const el = (id) => document.getElementById(id);
const criar = (tag, props = {}, ...filhos) => {
  const no = Object.assign(document.createElement(tag), props);
  no.append(...filhos);
  return no;
};

const telaOriginal = el('tela-original');
const telaResultado = el('tela-resultado');
const quadro = el('quadro');
const histogramas = montarHistogramas(el('histogramas'), el('tabela-tons'));

const estado = {
  filtro: FILTROS[0],
  params: Object.fromEntries(FILTROS.map((f) => [f.id, paramsPadrao(f)])),
  imagem: null,
  // Último resultado pronto, com o filtro e os controles que o geraram.
  pronto: null,
  x: 0,
  y: 0,
  canal: 1,
};

/* ---------- Processamento no Web Worker ---------- */

const trabalhador = new Worker(new URL('./trabalhador.js', import.meta.url), { type: 'module' });
let emAndamento = null;
let naFila = false;
let imagemEnviada = null;

function processar() {
  // Enquanto uma conta roda, guarda só o pedido mais recente.
  if (emAndamento) {
    naFila = true;
    return;
  }
  const { filtro, imagem } = estado;
  emAndamento = { filtro, imagem, params: structuredClone(estado.params[filtro.id]) };
  trabalhador.postMessage({
    filtro: filtro.id,
    params: emAndamento.params,
    imagem: imagem === imagemEnviada ? null : imagem,
  });
  imagemEnviada = imagem;
}

trabalhador.addEventListener('message', ({ data }) => {
  const pedido = emAndamento;
  emAndamento = null;
  if (pedido.imagem === estado.imagem) {
    estado.pronto = { ...pedido, ...data };
    mostrarResultado();
  }
  if (naFila) {
    naFila = false;
    processar();
  }
});
trabalhador.addEventListener('error', () => {
  emAndamento = null;
  avisar('Não foi possível aplicar o filtro. Recarregue a página e tente de novo.');
});

function mostrarResultado() {
  const { resultado, filtro } = estado.pronto;
  telaResultado.width = resultado.width;
  telaResultado.height = resultado.height;
  telaResultado.getContext('2d').putImageData(new ImageData(resultado.data, resultado.width, resultado.height), 0, 0);
  telaResultado.setAttribute('aria-label', `Foto com o filtro ${filtro.nome}`);
  histogramas.resultado(resultado);
  mostrarPixel();
}

/* ---------- Imagem ---------- */

function avisar(texto) {
  el('aviso').textContent = texto;
  el('aviso').hidden = !texto;
}

function usarImagem(imagem) {
  const { width, height } = imagem;
  estado.imagem = imagem;
  estado.pronto = null;
  estado.x = Math.round(width * 0.769);
  estado.y = Math.round(height * 0.384);
  for (const tela of [telaOriginal, telaResultado]) {
    tela.width = width;
    tela.height = height;
  }
  telaOriginal.getContext('2d').putImageData(imagem, 0, 0);
  quadro.style.setProperty('--proporcao', width / height);
  el('coluna').max = width - 1;
  el('linha').max = height - 1;
  histogramas.original(imagem);
  atualizarMiniaturas();
  processar();
}

async function abrirArquivo(arquivo) {
  if (!arquivo) return;
  let bitmap;
  try {
    if (!arquivo.type.startsWith('image/')) throw new Error('não é imagem');
    bitmap = await createImageBitmap(arquivo);
  } catch {
    avisar('Não consegui abrir esse arquivo. Escolha uma imagem JPG, PNG ou WebP.');
    return;
  }
  avisar('');
  const escala = Math.min(1, LADO_MAXIMO / Math.max(bitmap.width, bitmap.height));
  const tela = criar('canvas', {
    width: Math.max(1, Math.round(bitmap.width * escala)),
    height: Math.max(1, Math.round(bitmap.height * escala)),
  });
  const ctx = tela.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff'; // fundo para imagens com transparência
  ctx.fillRect(0, 0, tela.width, tela.height);
  ctx.drawImage(bitmap, 0, 0, tela.width, tela.height);
  bitmap.close();
  document.querySelectorAll('[name=exemplo]').forEach((opcao) => { opcao.checked = false; });
  usarImagem(ctx.getImageData(0, 0, tela.width, tela.height));
}

/* ---------- Filtros e controles ---------- */

const miniaturas = new Map();

function montarFiltros() {
  el('filtros').append(...FILTROS.map((filtro) => {
    const tela = criar('canvas', { width: 144, height: 108 });
    tela.setAttribute('aria-hidden', 'true');
    miniaturas.set(filtro.id, tela);
    const opcao = criar('input', { type: 'radio', name: 'filtro', value: filtro.id, checked: filtro === estado.filtro });
    opcao.addEventListener('change', () => {
      estado.filtro = filtro;
      mostrarFiltro();
      processar();
    });
    return criar('label', { className: 'filtro' }, opcao, criar('span', {}, tela, filtro.nome));
  }));
}

function atualizarMiniaturas() {
  const base = criar('canvas', { width: 144, height: 108 });
  const ctx = base.getContext('2d', { willReadFrequently: true });
  const { width, height } = telaOriginal;
  const escala = Math.max(144 / width, 108 / height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(telaOriginal, (144 - width * escala) * 0.9, (108 - height * escala) / 2, width * escala, height * escala);
  const pequena = ctx.getImageData(0, 0, 144, 108);
  for (const filtro of FILTROS) {
    const { imagem } = aplicarFiltro(filtro.id, pequena, paramsPadrao(filtro));
    miniaturas.get(filtro.id).getContext('2d').putImageData(new ImageData(imagem.data, 144, 108), 0, 0);
  }
}

function criarControle(controle, params) {
  if (controle.tipo === 'chave') {
    const caixa = criar('input', { type: 'checkbox', checked: params[controle.id] });
    caixa.addEventListener('change', () => {
      params[controle.id] = caixa.checked;
      mostrarFiltro();
      el('controles').querySelector('[type=checkbox]').focus();
      processar();
    });
    return criar('label', { className: 'chave' }, caixa, controle.nome);
  }

  if (controle.tipo === 'matriz') {
    const campos = params[controle.id].map((peso, i) => {
      const campo = criar('input', { type: 'number', step: 'any', min: -99, max: 99, value: peso });
      campo.setAttribute('aria-label', `Peso da linha ${Math.floor(i / 3) + 1}, coluna ${(i % 3) + 1}`);
      campo.addEventListener('input', () => {
        const valor = Number.isFinite(campo.valueAsNumber) ? campo.valueAsNumber : 0;
        params[controle.id][i] = Math.min(99, Math.max(-99, valor));
        processar();
      });
      return campo;
    });
    return criar('fieldset', { className: 'pesos' }, criar('legend', { textContent: controle.nome }), ...campos);
  }

  const faixa = criar('input', { type: 'range', min: controle.min, max: controle.max, step: controle.passo, value: params[controle.id] });
  const mostrar = () => (controle.id === 'lado' ? `${faixa.value} × ${faixa.value}` : numero(faixa.valueAsNumber));
  const valor = criar('output', { textContent: mostrar() });
  faixa.addEventListener('input', () => {
    params[controle.id] = faixa.valueAsNumber;
    valor.textContent = mostrar();
    processar();
  });
  return criar('label', { className: 'faixa' }, controle.nome, valor, faixa);
}

function mostrarFiltro() {
  const { filtro } = estado;
  const params = estado.params[filtro.id];
  el('nome-filtro').textContent = filtro.nome;
  el('texto-filtro').textContent = filtro.texto;
  el('uso-filtro').textContent = filtro.uso;
  el('controles').replaceChildren(...filtro.controles
    .filter((controle) => !(controle.id === 'limiar' && params.automatico))
    .map((controle) => criarControle(controle, params)));
}

/* ---------- Conta do pixel ---------- */

function criarGrade({ nome, lado, valores, pesos }) {
  const tabela = criar('table', { className: `grade lado-${lado}` });
  if (nome) tabela.createCaption().textContent = nome;
  for (let j = 0; j < lado; j++) {
    const linha = tabela.insertRow();
    for (let i = 0; i < lado; i++) {
      const k = j * lado + i;
      const tom = Math.round(valores[k]);
      const pixel = criar('span', { textContent: tom });
      pixel.style.background = `rgb(${tom} ${tom} ${tom})`;
      pixel.style.color = tom > 117 ? '#000' : '#fff';
      const celula = linha.insertCell();
      celula.className = pesos[k] > 0 ? 'mais' : pesos[k] < 0 ? 'menos' : '';
      if (k === (lado * lado - 1) / 2) celula.classList.add('centro');
      celula.append(pixel, criar('span', { textContent: `×${numero(pesos[k])}` }));
    }
  }
  return tabela;
}

let esperaLeitura;

function mostrarPixel() {
  const { x, y, canal, imagem, pronto } = estado;
  el('mira').style.left = `${((x + 0.5) / imagem.width) * 100}%`;
  el('mira').style.top = `${((y + 0.5) / imagem.height) * 100}%`;
  el('coluna').value = x;
  el('linha').value = y;
  el('valor-coluna').textContent = x;
  el('valor-linha').textContent = y;
  if (!pronto) return;

  const conta = explicarPixel(pronto.filtro.id, pronto.params, imagem, pronto.extra, x, y, canal);
  el('canais').hidden = !conta.usaCanal;
  el('legenda-grade').hidden = !conta.grades.length;
  el('grades').replaceChildren(...conta.grades.map(criarGrade));
  el('passos').replaceChildren(...conta.passos.map(([rotulo, texto]) =>
    criar('div', {}, criar('dt', { textContent: rotulo }), criar('dd', { textContent: texto }))));
  const p = (y * imagem.width + x) * 4;
  const [r, g, b] = pronto.resultado.data.subarray(p, p + 3);
  el('amostra').style.background = `rgb(${r} ${g} ${b})`;
  el('tom').textContent = conta.usaCanal ? `${CANAIS[canal].toLowerCase()} ${conta.tom}` : conta.tom;

  // Leitores de tela ouvem o resultado só quando o movimento para.
  clearTimeout(esperaLeitura);
  esperaLeitura = setTimeout(() => {
    el('leitura').textContent = `${pronto.filtro.nome}, coluna ${x}, linha ${y}: resultado ${el('tom').textContent}.`;
  }, 600);
}

function moverPara(x, y) {
  estado.x = Math.min(estado.imagem.width - 1, Math.max(0, x));
  estado.y = Math.min(estado.imagem.height - 1, Math.max(0, y));
  mostrarPixel();
}

/* ---------- Eventos ---------- */

function apontar(evento) {
  const area = quadro.getBoundingClientRect();
  moverPara(
    Math.floor(((evento.clientX - area.left) / area.width) * estado.imagem.width),
    Math.floor(((evento.clientY - area.top) / area.height) * estado.imagem.height),
  );
}
quadro.addEventListener('pointerdown', (evento) => {
  if (evento.button !== 0) return;
  quadro.setPointerCapture(evento.pointerId);
  apontar(evento);
});
quadro.addEventListener('pointermove', (evento) => {
  if (quadro.hasPointerCapture(evento.pointerId)) apontar(evento);
});

el('coluna').addEventListener('input', (e) => moverPara(e.target.valueAsNumber, estado.y));
el('linha').addEventListener('input', (e) => moverPara(estado.x, e.target.valueAsNumber));

const comparar = el('comparar');
function mostrarComparacao() {
  quadro.style.setProperty('--corte', `${comparar.value}%`);
  comparar.setAttribute('aria-valuetext', `${comparar.value}% original, ${100 - comparar.value}% com filtro`);
}
comparar.addEventListener('input', mostrarComparacao);

el('abrir').addEventListener('click', () => el('arquivo').click());
el('arquivo').addEventListener('change', (e) => {
  abrirArquivo(e.target.files[0]);
  e.target.value = '';
});

const palco = el('palco');
document.addEventListener('dragover', (e) => {
  e.preventDefault();
  palco.classList.add('soltar');
});
document.addEventListener('dragleave', (e) => {
  if (!e.relatedTarget) palco.classList.remove('soltar');
});
document.addEventListener('drop', (e) => {
  e.preventDefault();
  palco.classList.remove('soltar');
  abrirArquivo(e.dataTransfer.files[0]);
});
document.addEventListener('paste', (e) => abrirArquivo(e.clipboardData.files[0]));

el('baixar').addEventListener('click', () => {
  if (!estado.pronto) return;
  const nome = `laboratorio-${estado.pronto.filtro.id}.png`;
  telaResultado.toBlob((blob) => {
    const link = criar('a', { href: URL.createObjectURL(blob), download: nome });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }, 'image/png');
});

/* ---------- Início ---------- */

montarFiltros();
el('exemplos').append(...CENAS.map((cena, i) => {
  const opcao = criar('input', { type: 'radio', name: 'exemplo', value: cena.id, checked: i === 0 });
  opcao.addEventListener('change', () => {
    avisar('');
    usarImagem(desenharCena(cena.id));
  });
  return criar('label', {}, opcao, criar('span', { textContent: cena.nome }));
}));
el('canais').append(...CANAIS.map((nome, i) => {
  const opcao = criar('input', { type: 'radio', name: 'canal', checked: i === estado.canal });
  opcao.addEventListener('change', () => {
    estado.canal = i;
    mostrarPixel();
  });
  return criar('label', {}, opcao, criar('span', { textContent: nome }));
}));
mostrarFiltro();
mostrarComparacao();
usarImagem(desenharCena(CENAS[0].id));
