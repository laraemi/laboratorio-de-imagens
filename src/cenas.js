// Imagens de exemplo desenhadas por código: sem arquivos pesados e sem direitos autorais.
const L = 960;
const A = 640;

function sorteador(semente) {
  let s = semente;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function degrade(ctx, x0, y0, x1, y1, paradas) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  paradas.forEach(([posicao, cor]) => g.addColorStop(posicao, cor));
  return g;
}

function poligono(ctx, cor, pontos) {
  ctx.fillStyle = cor;
  ctx.beginPath();
  pontos.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.closePath();
  ctx.fill();
}

// Um pouco de ruído, como em uma câmera de verdade.
function granular(ctx, sorte, forca) {
  const imagem = ctx.getImageData(0, 0, L, A);
  for (let i = 0; i < imagem.data.length; i += 4) {
    const n = (sorte() - 0.5) * forca;
    imagem.data[i] += n;
    imagem.data[i + 1] += n;
    imagem.data[i + 2] += n;
  }
  ctx.putImageData(imagem, 0, 0);
}

function farol(ctx) {
  const sorte = sorteador(42);
  ctx.fillStyle = degrade(ctx, 0, 0, 0, 430, [[0, '#1d3a63'], [0.55, '#7a7fa6'], [0.85, '#eeb08c'], [1, '#f8d3a0']]);
  ctx.fillRect(0, 0, L, 430);

  ctx.fillStyle = '#fff0cf';
  ctx.beginPath();
  ctx.arc(255, 372, 42, 0, Math.PI * 2);
  ctx.fill();

  for (const [cx, cy, escala] of [[190, 150, 1], [450, 235, 0.7], [860, 120, 0.9]]) {
    ctx.fillStyle = 'rgb(246 214 200 / 55%)';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.ellipse(cx + (i - 2.5) * 38 * escala, cy + Math.sin(i * 2) * 9, 44 * escala, 13 * escala, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = degrade(ctx, 0, 415, 0, A, [[0, '#b98f8b'], [0.25, '#4d6888'], [1, '#12283f']]);
  ctx.fillRect(0, 415, L, A - 415);
  for (let i = 0; i < 230; i++) {
    const y = 420 + sorte() ** 1.6 * 215;
    const perto = (y - 415) / 225;
    const noSol = sorte() < 0.35;
    ctx.fillStyle = noSol ? 'rgb(255 226 178 / 60%)' : 'rgb(20 44 72 / 40%)';
    ctx.fillRect(noSol ? 255 + (sorte() - 0.5) * (90 + 160 * perto) : sorte() * L, y, 18 + 60 * perto * sorte(), 1.5 + 3 * perto);
  }

  poligono(ctx, '#2c3540', [[520, A], [560, 540], [612, 505], [640, 452], [720, 428], [850, 420], [L, 398], [L, A]]);
  poligono(ctx, '#4b5a52', [[640, 452], [720, 428], [850, 420], [L, 398], [L, 432], [850, 450], [735, 462]]);
  for (let i = 0; i < 26; i++) {
    const x = 590 + sorte() * 350;
    const y = 490 + sorte() * 140;
    poligono(ctx, sorte() > 0.5 ? '#3b4652' : '#212931', [[x, y], [x + 30 + sorte() * 26, y - 14], [x + 58, y + 14], [x + 14, y + 24]]);
  }

  // Torre
  const largura = (y) => 27 + ((y - 170) / 265) * 19;
  for (let i = 0; i < 5; i++) {
    const topo = 170 + i * 53;
    const base = topo + 53;
    poligono(ctx, i % 2 ? '#f3ece1' : '#b8322c', [
      [770 - largura(topo), topo], [770 + largura(topo), topo], [770 + largura(base), base], [770 - largura(base), base]]);
  }
  poligono(ctx, 'rgb(20 26 40 / 32%)', [[778, 170], [797, 170], [816, 435], [785, 435]]);
  ctx.fillStyle = '#232a33';
  ctx.fillRect(732, 160, 76, 11);
  ctx.fillRect(750, 112, 40, 6);
  poligono(ctx, '#8f2622', [[744, 114], [770, 84], [796, 114]]);
  ctx.fillStyle = '#ffe9a6';
  ctx.fillRect(753, 118, 34, 42);
  ctx.fillStyle = '#232a33';
  for (const x of [752, 768, 785]) ctx.fillRect(x, 118, 3, 42);
  ctx.fillRect(762, 246, 14, 22);
  ctx.fillRect(762, 332, 14, 22);

  // Casa
  ctx.fillStyle = '#e9e1d4';
  ctx.fillRect(846, 368, 92, 52);
  poligono(ctx, '#7c3b30', [[836, 370], [862, 336], [922, 336], [948, 370]]);
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(858, 384, 18, 18);
  ctx.fillRect(908, 384, 18, 18);
  ctx.fillStyle = '#3a4653';
  ctx.fillRect(884, 386, 15, 34);

  ctx.strokeStyle = '#26303c';
  ctx.lineWidth = 3;
  for (const [x, y, t] of [[380, 130, 15], [425, 160, 11], [345, 178, 10]]) {
    ctx.beginPath();
    ctx.arc(x - t, y, t, Math.PI * 1.15, Math.PI * 1.95);
    ctx.arc(x + t, y, t, Math.PI * 1.05, Math.PI * 1.85);
    ctx.stroke();
  }
  granular(ctx, sorte, 14);
}

function cidade(ctx) {
  const sorte = sorteador(7);
  ctx.fillStyle = degrade(ctx, 0, 0, 0, A, [[0, '#0c1430'], [0.6, '#3b3a68'], [1, '#a35f6e']]);
  ctx.fillRect(0, 0, L, A);
  ctx.fillStyle = '#e8e6d8';
  for (let i = 0; i < 70; i++) ctx.fillRect(sorte() * L, sorte() * 260, 2, 2);
  ctx.beginPath();
  ctx.arc(720, 120, 46, 0, Math.PI * 2);
  ctx.fill();

  for (const [cor, base, variacao, janela] of [['#2f335c', 250, 110, 0], ['#1d2244', 330, 130, 1], ['#0f1430', 430, 110, 2]]) {
    for (let x = -20; x < L;) {
      const w = 70 + sorte() * 70;
      const topo = base + (sorte() - 0.5) * variacao;
      ctx.fillStyle = cor;
      ctx.fillRect(x, topo, w, A - topo);
      if (sorte() > 0.6) ctx.fillRect(x + w / 2 - 2, topo - 34, 4, 34);
      for (let jy = topo + 14; janela && jy < A; jy += 24) {
        for (let jx = x + 11; jx < x + w - 14; jx += 20) {
          const acesa = sorte();
          if (acesa < 0.45) continue;
          ctx.fillStyle = acesa > 0.9 ? '#9fd0e6' : janela === 1 ? '#c9925a' : '#ffcf7a';
          ctx.fillRect(jx, jy, 10, 13);
        }
      }
      x += w + 5;
    }
  }
  granular(ctx, sorte, 22);
}

function documento(ctx) {
  const sorte = sorteador(19);
  ctx.fillStyle = '#6a4a35';
  ctx.fillRect(0, 0, L, A);
  for (let y = 0; y < A; y += 5) {
    ctx.fillStyle = `rgb(35 20 12 / ${sorte() * 28}%)`;
    ctx.fillRect(0, y, L, 2 + sorte() * 4);
  }
  ctx.save();
  ctx.translate(480, 340);
  ctx.rotate(-0.07);
  ctx.fillStyle = 'rgb(20 10 5 / 45%)';
  ctx.fillRect(-322, -268, 660, 620);
  ctx.fillStyle = '#f4f0e6';
  ctx.fillRect(-335, -282, 660, 620);
  ctx.fillStyle = '#23262b';
  ctx.font = '700 44px Georgia, serif';
  ctx.fillText('Como o computador vê', -285, -205);
  ctx.font = '25px Georgia, serif';
  [
    'Para uma máquina, a foto é uma tabela de números.',
    'Cada número diz se aquele ponto é claro ou escuro.',
    'Um filtro lê o ponto, olha os vizinhos ao redor',
    'e escreve um número novo no lugar.',
    '',
    'Repetindo essa conta milhares de vezes, surgem',
    'linhas, contornos e, por fim, objetos.',
  ].forEach((linha, i) => ctx.fillText(linha, -285, -145 + i * 40));
  ctx.strokeStyle = '#2c4f9e';
  ctx.lineWidth = 5;
  ctx.strokeRect(-283, 150, 110, 90);
  ctx.beginPath();
  ctx.arc(-80, 195, 47, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(20, 240);
  ctx.lineTo(75, 148);
  ctx.lineTo(130, 240);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
  // Luz desigual, o caso difícil para separar texto e fundo.
  ctx.fillStyle = degrade(ctx, 0, 0, L, A, [[0, 'rgb(255 240 210 / 18%)'], [0.45, 'rgb(0 0 0 / 0%)'], [1, 'rgb(12 10 25 / 52%)']]);
  ctx.fillRect(0, 0, L, A);
  granular(ctx, sorte, 16);
}

export const CENAS = [
  { id: 'farol', nome: 'Farol', desenhar: farol },
  { id: 'cidade', nome: 'Cidade', desenhar: cidade },
  { id: 'documento', nome: 'Documento', desenhar: documento },
];

export function desenharCena(id) {
  const tela = document.createElement('canvas');
  tela.width = L;
  tela.height = A;
  const ctx = tela.getContext('2d', { willReadFrequently: true });
  CENAS.find((cena) => cena.id === id).desenhar(ctx);
  return ctx.getImageData(0, 0, L, A);
}
