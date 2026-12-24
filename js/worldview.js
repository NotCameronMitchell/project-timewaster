const WorldView = (() => {
  const v = {scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(32, 1, .5, 90)}; let him;
  v.init = () => { const g = new THREE.Mesh(new THREE.PlaneGeometry(60, 52), new THREE.MeshStandardMaterial({color: 0x8899aa})); g.rotation.x = -Math.PI / 2; g.position.set(30, 0, 26); g.receiveShadow = true; v.scene.add(g, new THREE.AmbientLight(0x3355aa, 1)); him = Stage.figure(ART.people.hero.down[0]); v.lamp = new THREE.PointLight(0xffa040, 12, 9); v.lamp.castShadow = true; v.scene.add(him, v.lamp); };
  v.sync = () => { const x = (hero.px + 8) / 16, z = (hero.py + 14) / 16; him.position.set(x, 0, z); v.lamp.position.set(x + .3, .8, z + .4); v.camera.position.set(x, 8, z + 10); v.camera.lookAt(x, .5, z); };
  v.opts = () => ({focus: 12.5, range: 2.5}); return v;
})();
