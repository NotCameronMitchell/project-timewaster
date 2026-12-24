const FightView = (() => {
  const v = {scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(36, 1, .1, 60)}; let foe;
  v.init = () => { v.scene.add(new THREE.AmbientLight(0x4466aa, 1)); const l = new THREE.PointLight(0xffa040, 20, 20); l.position.set(-2, 1.5, 3); v.scene.add(l); foe = Stage.figure(ART.creatures.cat); v.scene.add(foe); v.camera.position.set(0, 1.6, 7); };
  v.sync = () => { foe.show(ART.creatures[fight.id]); fight.fx.splice(0); }; v.opts = () => ({focus: 7}); return v;
})();
