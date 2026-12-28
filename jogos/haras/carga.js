// Conta os arquivos pedidos e avisa quando todos chegaram. Precisa ser o primeiro módulo importado do jogo.
import * as T from 'three';
const g = T.DefaultLoadingManager, a = g.itemStart, b = g.itemEnd; let falta = 0; export const falhas = [];
g.itemStart = (u) => { falta++; a(u); }; g.itemEnd = (u) => { falta--; b(u); }; const c = g.itemError; g.itemError = (u) => { falhas.push(u); c(u); };
/** Espera tudo que foi pedido até aqui; desiste depois de 40 s para nunca prender a tela de carga. */
export const carregado = () => new Promise((ok) => { const t0 = Date.now(), v = () => { if (falta <= 0 || Date.now() - t0 > 40000) ok(falhas); else setTimeout(v, 15); }; v(); });
