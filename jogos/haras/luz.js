// Fim de tarde: sol baixo e dourado. Duas sombras multiplicadas: a do cenário inteiro, desenhada uma vez, e a dos cavalos, a cada quadro.
import * as T from 'three';

export const SOL = new T.Vector3(-0.64, 0.50, -0.58).normalize();
{ // o segundo sol não ilumina: só empresta o mapa de sombra dele ao primeiro
  const n = 'lights_fragment_begin', c = T.ShaderChunk[n], i = c.indexOf('DirectionalLight directionalLight;'), a = c.slice(0, i); let b = c.slice(i); const sombra = (k) => `getShadow( directionalShadowMap[ ${k} ], directionalLightShadows[ ${k} ].shadowMapSize, directionalLightShadows[ ${k} ].shadowIntensity, directionalLightShadows[ ${k} ].shadowBias, directionalLightShadows[ ${k} ].shadowRadius, vDirectionalShadowCoord[ ${k} ] )`;
  b = b.replace(/directLight\.color \*= \( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap[^;]*;/, `\n#if UNROLLED_LOOP_INDEX == 0 && NUM_DIR_LIGHT_SHADOWS > 1\n if ( directLight.visible && receiveShadow ) directLight.color *= ${sombra(0)} * ${sombra(1)};\n#endif\n`)
    .replace('RE_Direct( directLight,', '\n#if UNROLLED_LOOP_INDEX < 1\nRE_Direct( directLight,').replace('material, reflectedLight );', 'material, reflectedLight );\n#endif\n'); T.ShaderChunk[n] = a + b;
  // névoa que acende na direção do sol
  T.ShaderChunk.fog_fragment = `#ifdef USE_FOG
    float fD=vFogDepth*fogDensity, fogFactor=1.-exp(-pow(max(fD,0.),1.3)); vec3 fCor=fogColor;
    #if NUM_DIR_LIGHTS > 0 && ( defined( LAMBERT ) || defined( STANDARD ) )
      float fM=max(dot(-normalize(vViewPosition),directionalLights[0].direction),0.); fCor+=directionalLights[0].color*(pow(fM,5.)*.050+pow(fM,24.)*.050);
    #endif
    gl_FragColor.rgb=mix(gl_FragColor.rgb,fCor,fogFactor);
  #endif`;
}

export function criarLuz(cena, amb) {
  const c3 = (u, a, b, c) => u.value.setRGB(a, b, c); amb.uSolDir.value.copy(SOL); c3(amb.uSolCor, 1.0, 0.66, 0.34); c3(amb.uZenite, 0.085, 0.235, 0.54); c3(amb.uHorizonte, 0.86, 0.66, 0.44); c3(amb.uNevoaCor, 0.60, 0.50, 0.36); c3(amb.uNuvemLuz, 1.15, 0.92, 0.70); c3(amb.uNuvemSombra, 0.50, 0.46, 0.52); amb.uNuvens.value = 0.46;
  const cor = new T.Color(1.0, 0.72, 0.42), sol = new T.DirectionalLight(cor, 5.4), perto = new T.DirectionalLight(cor, 0), hemi = new T.HemisphereLight(new T.Color(0.62, 0.74, 0.95), new T.Color(0.34, 0.27, 0.13), 1.55);
  sol.castShadow = perto.castShadow = true; sol.shadow.mapSize.set(2048, 2048); Object.assign(sol.shadow.camera, { left: -165, right: 165, top: 120, bottom: -120, near: 10, far: 620 }); sol.shadow.bias = -0.0009; sol.shadow.normalBias = 0.25; sol.shadow.radius = 1.6; sol.target.position.set(-22, 0, -30); sol.position.copy(sol.target.position).addScaledVector(SOL, 300);
  perto.shadow.mapSize.set(1024, 1024); Object.assign(perto.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 2, far: 60 }); perto.shadow.bias = -0.0012; perto.shadow.normalBias = 0.03; perto.shadow.radius = 1.8;
  cena.add(sol, sol.target, perto, perto.target, hemi); cena.fog = new T.FogExp2(0xffffff, 0.0018); cena.fog.color.copy(amb.uNevoaCor.value);
  return { sol, perto, hemi,
    /** Acompanha quem joga: a sombra fina cobre só a volta dele. */
    seguir(x, y, z) { const e = 22 / 1024; perto.target.position.set(Math.round(x / e) * e, y, Math.round(z / e) * e); perto.position.copy(perto.target.position).addScaledVector(SOL, 30); },
    /** Desenha a sombra do cenário uma única vez; depois dela as peças fixas deixam de projetar. */
    assar(r, cena, moveis) {
      const v = moveis.map((o) => o.visible); moveis.forEach((o) => { o.visible = false; }); const cam = new T.PerspectiveCamera(1, 1, 0.01, 0.02), alvo = new T.WebGLRenderTarget(4, 4), soltos = []; cam.position.y = 900; cam.lookAt(cam.position.x, 2000, 0.01); cam.updateMatrixWorld(); cena.traverse((o) => { if ((o.isMesh || o.isPoints) && !o.castShadow && !o.frustumCulled && o.visible) { soltos.push(o); o.visible = false; } });
      sol.shadow.autoUpdate = false; sol.shadow.needsUpdate = true; r.setRenderTarget(alvo); r.render(cena, cam); r.setRenderTarget(null); alvo.dispose(); soltos.forEach((o) => { o.visible = true; }); cena.traverse((o) => { if (o.castShadow && o.isMesh) o.castShadow = false; }); moveis.forEach((o, i) => { o.visible = v[i]; o.traverse((q) => { if (q.isMesh) q.castShadow = true; }); });
    } };
}
