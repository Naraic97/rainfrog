// Something leafy that stands right between you and him thins out just over him, so that he can be seen. Only there, only as far as he is big,
// and only when it really is in front: everything else about it stays solid. Drawing only; the frog cannot change this file.
const at = { value: { x: 0, y: 0, z: 0, w: 1 } }, size = { value: 0.3 };
let eye = null;
// where he is on the screen, how far off, and how big he looks from here
export function aimPeep(THREE, camera, p) {
  eye = eye || new THREE.Vector3(); eye.set(p.x, p.y + 0.78, p.z).applyMatrix4(camera.matrixWorldInverse); const far = -eye.z; eye.applyMatrix4(camera.projectionMatrix);
  Object.assign(at.value, { x: eye.x, y: eye.y, z: far > 0 && far < 40 ? far : -9, w: camera.aspect || 1 }); size.value = Math.min(0.7, (0.98 * camera.projectionMatrix.elements[5]) / Math.max(1, far));
}
// from: how much nearer than him a thing has to be before it counts as in the way (more for a bush, which he can be standing in)
export function seeThrough(mat, from = 0.8) {
  const k = from.toFixed(2), k2 = (from + 0.9).toFixed(2);
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uPeep = at; sh.uniforms.uPeepR = size;
    sh.vertexShader = `varying vec4 vPeep;\n${sh.vertexShader}`.replace('#include <project_vertex>', '#include <project_vertex>\n vPeep = gl_Position;');
    sh.fragmentShader = `varying vec4 vPeep;\nuniform vec4 uPeep;\nuniform float uPeepR;\n${sh.fragmentShader}`.replace('void main() {', `void main() {
      { vec2 pd = (vPeep.xy / vPeep.w - uPeep.xy) * vec2(uPeep.w, 1.0); float hole = (1.0 - smoothstep(uPeepR * 0.72, uPeepR * 1.3, length(pd))) * smoothstep(${k}, ${k2}, uPeep.z - vPeep.w) * 0.8;
        float grain = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))); if (hole > grain) discard; }`);
  };
  mat.customProgramCacheKey = () => `peep${k}`; return mat;
}
