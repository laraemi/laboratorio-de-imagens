// Servidor local mínimo, sem dependências. Uso: npm start
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('.', import.meta.url));
const PORTA = Number(process.env.PORT) || 5173;
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

createServer(async (pedido, resposta) => {
  try {
    const caminho = decodeURIComponent(new URL(pedido.url, 'http://localhost').pathname);
    const arquivo = normalize(join(RAIZ, caminho.endsWith('/') ? `${caminho}index.html` : caminho));
    const tipo = TIPOS[extname(arquivo)];
    const oculto = arquivo.slice(RAIZ.length).split(sep).some((parte) => parte.startsWith('.'));
    if (!arquivo.startsWith(RAIZ) || oculto || !tipo) throw new Error('fora do projeto');
    const conteudo = await readFile(arquivo);
    resposta.writeHead(200, { 'Content-Type': tipo, 'Cache-Control': 'no-store' });
    resposta.end(conteudo);
  } catch {
    resposta.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    resposta.end('Página não encontrada');
  }
}).listen(PORTA, '127.0.0.1', () => {
  console.log(`Laboratório aberto em http://localhost:${PORTA}`);
});
