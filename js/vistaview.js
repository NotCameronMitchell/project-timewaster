const VistaView = (() => {
  const v = {scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(36, 1, .1, 200)};
  v.init = () => { v.scene.background = new THREE.Color(0x102038); }; v.sync = () => {}; v.opts = () => ({}); return v;
})();
