// Everything modelled in Blender (see /art) comes in through here.
import * as THREE from '../vendor/three.module.js';
import { GLTFLoader } from '../vendor/jsm/loaders/GLTFLoader.js';
const loader = new GLTFLoader(), url = f => new URL('../assets/' + f, import.meta.url).href;
export const props = {}, THUMBS = {};
export let GRIMP = null;
async function loadGrimp() {
  const [m, bin, body, head] = await Promise.all([fetch(url('grimp.json')).then(r => r.json()), fetch(url('grimp.bin')).then(r => r.arrayBuffer()), ...['body', 'head'].map(n => new THREE.TextureLoader().loadAsync(url(`grimp_${n}.jpg`)))]); const get = ([o, n], T) => new T(bin, o, n);
  for (const [k, map] of [['body', body], ['head', head]]) { const p = m.parts[k], g = new THREE.InstancedBufferGeometry(), at = (n, T, s, norm) => g.setAttribute({ joints: 'skinIndex', weights: 'skinWeight' }[n] || n, new THREE.BufferAttribute(get(p[n], T), s, norm)); at('position', Float32Array, 3); at('normal', Float32Array, 3); at('uv', Float32Array, 2); at('joints', Uint8Array, 4); at('weights', Float32Array, 4); g.setIndex(new THREE.BufferAttribute(get(p.index, Uint16Array), 1)); g.instanceCount = 5; map.anisotropy = 4; m.parts[k] = { geometry: g, map }; }
  GRIMP = m;
}
export const loadProps = async () => { const [g] = await Promise.all([loader.loadAsync(url('props.glb')), loadGrimp()]); for (const o of [...g.scene.children]) { props[o.name] = o; if (o.material) { o.material.vertexColors = true; o.material.envMapIntensity = 0.7; } } props.web.material = props.web.material.clone(); props.web.material.side = THREE.DoubleSide; };
const maps = {};
export const loadMap = id => (maps[id] ??= Promise.all([loader.loadAsync(url(id + '.glb')), fetch(url(id + '.json')).then(r => r.json())]).then(([g, info]) => ({ nodes: g.scene.children, info })).catch(e => { delete maps[id]; throw e; }));
export const loadThumbs = () => Promise.all(['pool', 'garage', 'diner'].map(id => new Promise(r => { const i = new Image(); i.onload = () => { THUMBS[id] = i; r(); }; i.onerror = r; i.src = url(id + '.jpg'); })));
// one tinted copy of a material per colour
const tints = new Map();
export function tinted(name, color) { const o = props[name], k = o.material.uuid + color; if (!tints.has(k)) { const m = o.material.clone(); m.color.set(color); tints.set(k, m); } const m = new THREE.Mesh(o.geometry, tints.get(k)); m.name = name; return m; }
export const piece = name => new THREE.Mesh(props[name].geometry, props[name].material);
export const group = prefix => { const g = new THREE.Group(); for (const k in props) if (k.startsWith(prefix + '_') && k.length === prefix.length + 2) g.add(piece(k)); return g; };
