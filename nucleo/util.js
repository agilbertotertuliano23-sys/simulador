export const limitar = (v, a, b) => (v < a ? a : v > b ? b : v);
export const mistura = (a, b, t) => a + (b - a) * t;
export const suave = (a, b, v) => { const t = limitar((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** Aproximação exponencial que não depende da taxa de quadros. */
export const seguir = (atual, alvo, k, dt) => atual + (alvo - atual) * (1 - Math.exp(-k * dt));
/** Tabela por posição: linhas [p, v1, v2...]; devolve os valores interpolados com suavidade. */
export function tabela(linhas) {
  const n = linhas[0].length - 1, s = new Array(n);
  return (p) => {
    let i = 0; while (i < linhas.length - 2 && p > linhas[i + 1][0]) i++;
    const a = linhas[i], b = linhas[i + 1], t = suave(a[0], b[0], p);
    for (let j = 0; j < n; j++) s[j] = a[j + 1] + (b[j + 1] - a[j + 1]) * t;
    return s;
  };
}
export const tempo = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`;
