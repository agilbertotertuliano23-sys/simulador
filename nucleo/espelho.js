// Espelho plano na linha d'água: a cena vista de baixo para cima, em resolução menor, para a água refletir o que existe de fato.
import * as T from 'three';

export class Espelho {
  constructor({ escala = 0.4 } = {}) {
    this.escala = escala; this.cam = new T.PerspectiveCamera(); this.matriz = new T.Matrix4(); this.w = this.h = 0;
    this.alvo = new T.WebGLRenderTarget(4, 4, { format: T.RGBFormat, type: T.UnsignedInt101111Type, internalFormat: 'R11F_G11F_B10F', minFilter: T.LinearFilter });
    this._p = new T.Vector3(); this._q = new T.Vector3(); this._r = new T.Matrix4(); this._pl = new T.Plane(); this._c = new T.Vector4(); this._k = new T.Vector4();
  }
  /** esconder: objetos que não entram no reflexo. */
  atualizar(app, esconder = []) {
    const { r, camera: c } = app, w = Math.max(4, Math.round(app.pos.w * this.escala)), h = Math.max(4, Math.round(app.pos.h * this.escala)); if (w !== this.w || h !== this.h) { this.alvo.setSize(w, h); this.w = w; this.h = h; }
    const v = this.cam, p = this._p.setFromMatrixPosition(c.matrixWorld), rot = this._r.extractRotation(c.matrixWorld), a = this._q.set(0, 0, -1).applyMatrix4(rot).add(p); a.y *= -1;
    v.position.set(p.x, -p.y, p.z); v.up.set(0, 1, 0).applyMatrix4(rot); v.up.y *= -1; v.lookAt(a); v.near = c.near; v.far = c.far; v.updateMatrixWorld(); v.projectionMatrix.copy(c.projectionMatrix);
    this.matriz.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    // corta o que está abaixo da água, inclinando o plano próximo (Lengyel)
    const pl = this._pl.setComponents(0, 1, 0, 0.05).applyMatrix4(v.matrixWorldInverse), e = v.projectionMatrix.elements, k = this._k.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), q = this._c;
    q.set((Math.sign(k.x) + e[8]) / e[0], (Math.sign(k.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); k.multiplyScalar(2 / k.dot(q)); e[2] = k.x; e[6] = k.y; e[10] = k.z + 1; e[14] = k.w; v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
    const antes = esconder.map((o) => o.visible), au = r.shadowMap.autoUpdate; esconder.forEach((o) => { o.visible = false; }); if (this.n) r.shadowMap.autoUpdate = false; this.n = 1; // na primeira vez deixa o mapa de sombra nascer
    r.setRenderTarget(this.alvo); r.render(app.cena, v); r.setRenderTarget(null); r.shadowMap.autoUpdate = au; esconder.forEach((o, i) => { o.visible = antes[i]; });
  }
}
/** Silhueta de um objeto vista do sol, com borda macia pelos níveis de detalhe: vira sombra dentro da água. */
export class Silhueta {
  constructor(objeto, { lado = 512, raio = 14, camada = 5 } = {}) {
    this.obj = objeto; this.raio = raio; this.alvo = new T.WebGLRenderTarget(lado, lado, { format: T.RedFormat, minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true, depthBuffer: false });
    this.cam = new T.OrthographicCamera(-raio, raio, raio, -raio, 1, 90); this.cam.layers.set(camada); this.camada = camada; this.mat = new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide }); this.matriz = new T.Matrix4(); this.preto = new T.Color(0);
  }
  marcar() { this.obj.traverse((o) => { if (o.isMesh && !o.userData.semSombra) o.layers.enable(this.camada); }); }
  atualizar(app, dir, centro) {
    const { r, cena } = app, c = this.cam; c.position.copy(centro).addScaledVector(dir, 45); c.up.set(0, 1, 0); c.lookAt(centro); c.updateMatrixWorld();
    this.matriz.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    const cor = r.getClearColor(new T.Color()), al = r.getClearAlpha(), au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; cena.overrideMaterial = this.mat; r.setClearColor(this.preto, 0); r.setRenderTarget(this.alvo); r.render(cena, c); r.setRenderTarget(null); r.setClearColor(cor, al); cena.overrideMaterial = null; r.shadowMap.autoUpdate = au;
  }
}
