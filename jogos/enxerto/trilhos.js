// Trilhos de animação: chaves no tempo com passagem contínua, e poses descritas por frente e topo.
import * as T from 'three';

const V = (a) => new T.Vector3(a[0], a[1], a[2]);
/** Chaves [t, número ou lista]. Devolve f(t) → lista, com velocidade contínua (Hermite de intervalos desiguais). */
export function trilho(ch) {
  const K = ch.map(([t, v]) => [t, Array.isArray(v) ? v : [v]]), n = K[0][1].length, out = new Array(n), m = K.map((k, i) => k[1].map((v, e) => { if (!i || i === K.length - 1) return 0; const [a, b] = [K[i - 1], K[i + 1]], h0 = k[0] - a[0], h1 = b[0] - k[0], d0 = (v - a[1][e]) / h0, d1 = (b[1][e] - v) / h1; return d0 * d1 <= 0 ? 0 : (d0 * h1 + d1 * h0) / (h0 + h1); }));
  return (t) => { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const [a, b] = [K[i], K[i + 1] || K[i]], h = b[0] - a[0] || 1, u = Math.min(1, Math.max(0, (t - a[0]) / h)), u2 = u * u, u3 = u2 * u; for (let e = 0; e < n; e++) out[e] = (2 * u3 - 3 * u2 + 1) * a[1][e] + (u3 - 2 * u2 + u) * h * m[i][e] + (3 * u2 - 2 * u3) * b[1][e] + (u3 - u2) * h * (m[i + 1]?.[e] ?? 0); return out; };
}
const m4 = new T.Matrix4(), x = new T.Vector3(), y = new T.Vector3(), z = new T.Vector3();
/** Giro que põe -Z em f e +Y o mais perto possível de u. */
export function giro(q, f, u) { z.set(-f[0], -f[1], -f[2]).normalize(); y.set(u[0], u[1], u[2]); y.addScaledVector(z, -y.dot(z)).normalize(); x.copy(y).cross(z); return q.setFromRotationMatrix(m4.makeBasis(x, y, z)); }
/** Trilho de poses [t, p, f, u] → grava em { p, q }. */
export function trilhoPose(ch) { const f = trilho(ch.map(([t, p, d, u]) => [t, [...p, ...V(d).normalize().toArray(), ...V(u).normalize().toArray()]])); return (t, o) => { const v = f(t); o.p.set(v[0], v[1], v[2]); giro(o.q, [v[3], v[4], v[5]], [v[6], v[7], v[8]]); return o; }; }
export const pose = () => ({ p: new T.Vector3(), q: new T.Quaternion() });
/** a ∘ b: a pose b, dada no espaço de a, levada para o espaço de fora. */
export function compor(o, a, b) { const px = b.p.x, py = b.p.y, pz = b.p.z; o.q.copy(a.q).multiply(b.q); o.p.set(px, py, pz).applyQuaternion(a.q).add(a.p); return o; }
const qi = new T.Quaternion(), v3 = new T.Vector3();
/** A pose w (de fora) vista de dentro de a. */
export function dentro(o, a, w) { qi.copy(a.q).invert(); v3.copy(w.p).sub(a.p).applyQuaternion(qi); o.q.copy(qi).multiply(w.q); o.p.copy(v3); return o; }
export function misturar(o, a, b, k) { o.p.lerpVectors(a.p, b.p, k); o.q.slerpQuaternions(a.q, b.q, k); return o; }
