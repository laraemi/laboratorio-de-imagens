// Aplica os filtros fora da linha principal, para a página não travar.
import { aplicarFiltro } from './filtros.js';

let imagem = null;

self.addEventListener('message', ({ data: pedido }) => {
  if (pedido.imagem) imagem = pedido.imagem;
  const { imagem: resultado, extra } = aplicarFiltro(pedido.filtro, imagem, pedido.params);
  const transferir = [resultado.data.buffer];
  if (extra.forca) transferir.push(extra.forca.buffer, extra.classe.buffer);
  self.postMessage({ resultado, extra }, transferir);
});
