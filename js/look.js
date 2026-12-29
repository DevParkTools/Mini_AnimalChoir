'use strict';
const Look = (() => {
  const skyFx = GFX.sky(renderer, scene);
  const blur = GFX.radial(renderer);
  scene.background = null;
  skyFx.bake({ top: '#3f9fdc', bottom: '#fff0bd', sunColor: '#ffdf9a', sun: [0.3, 0.5, -1], cover: 0.52 });
  skyFx.turn(0);
  const flare = GFX.flare(scene, skyFx.dir, 0xffe6a0, 0.6);
  const base = new THREE.Color(CONFIG.tierColors[0].bg);
  const hm = GFX.heightMap(64, 777, 4);
  const mat = GFX.triplanar(new THREE.MeshLambertMaterial({ color: 0x7cc24e, fog: false }), 0.07, 0.4);
  const hills = new THREE.Mesh(GFX.terrain(200, 60, 60, 18, (x, z) => (1.5 + hm(x / 100 + 0.5, z / 60 + 0.5) * 15) * THREE.MathUtils.smoothstep(30 - z, 0, 34) * (0.5 + 0.5 * Math.min(1, Math.abs(x) / 40)) + 0.02), mat);
  sideMat.fog = false;
  hills.position.set(0, 0, -70);
  scene.add(hills);
  let fever = false, turn = 0;
  const mix = (a, b) => 1 + (Math.min(1.6, a / Math.max(b, 0.05)) - 1) * 0.55;
  return {
    step(dt) {
      const lv = GFX.level(), tint = skyFx.mat.uniforms.uTint.value, bg = curTheme.bg;
      turn += dt * 0.0006;
      skyFx.turn(turn);
      tint.setRGB(mix(bg.r, base.r), mix(bg.g, base.g), mix(bg.b, base.b));
      flare.mesh.visible = lv < 2;
      if (G.feverOn && !fever) blur.kick(1);
      fever = G.feverOn;
      blur.step(dt);
    },
    post() { if (SET.shake) blur.full(blur.k, 0.5, 0.6); }
  };
})();
