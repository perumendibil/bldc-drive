// The hub motor in 3D. The scroll decides how far it is open: if the scroll stops, the motor stops.
// Illustrative drawing: 30 magnets and 3 Hall sensors are real; the number of stator teeth is not.
import * as THREE from './vendor/three.module.min.js';

const section = document.querySelector('#top');
const canvas = document.querySelector('#stage');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(26, 1, .1, 60);

/* ---- Studio: light panels, visible only as reflections on the metal ---- */
{
  const studio = new THREE.Scene();
  const panel = (w, h, x, y, z, power) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color().setScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
  };
  panel(9, 2.2, 0, 7, 2, 9);
  panel(2, 8, -8, 1, 3, 6);
  panel(1.4, 8, 8, 0, 4, 7);
  panel(6, 1.2, 2, -6, 5, 1.6);
  panel(5, 5, 0, 1, 11, .34);
  const g = new THREE.PMREMGenerator(renderer);
  scene.environment = g.fromScene(studio, .035).texture;
}
const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-3, 5, 6); scene.add(key);
const rim = new THREE.DirectionalLight(0xbfd4ff, 1.4); rim.position.set(4, 3, -5); scene.add(rim);

/* ---- Parts. Motor axis = Z axis ---- */
const lamp = new THREE.PointLight(0xffffff, 0, 1.5, 1.2); // lights the inside of the rotor when the text is about the magnets

const material = (color, metalness, roughness) => {
  const m = new THREE.MeshStandardMaterial({ color, metalness, roughness });
  m.userData.color = m.color.clone();
  return m;
};
const motor = new THREE.Group(); scene.add(motor); motor.add(lamp);
const part = () => { const g = new THREE.Group(); motor.add(g); return g; };
const lathe = (points, mat, steps = 128) => {
  const m = new THREE.Mesh(new THREE.LatheGeometry(points.map(p => new THREE.Vector2(p[0], p[1])), steps), mat);
  m.rotation.x = Math.PI / 2; return m;
};
const extrude = (shape, depth, mat, bevel = .008, segments = 48) => {
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: segments });
  geo.translate(0, 0, -depth / 2);
  return new THREE.Mesh(geo, mat);
};

// Rotor: tyre, steel ring and 30 magnets inside
const rotor = part();
{
  const rubber = material(0x1b1b1d, 0, .62), steel = material(0x9a9da5, 1, .3);
  const w = .31, profile = [[.97, -w], [1.12, -w], [1.2, -w * .92], [1.27, -w * .62]];
  for (const z of [-.09, 0, .09]) profile.push([1.3, z - .03], [1.302, z - .012], [1.275, z - .008], [1.275, z + .008], [1.302, z + .012], [1.3, z + .03]);
  profile.push([1.27, w * .62], [1.2, w * .92], [1.12, w], [.97, w]);
  rotor.add(lathe(profile, rubber));
  rotor.add(lathe([[.875, -.285], [.955, -.285], [.97, -.27], [.97, .27], [.955, .285], [.875, .285], [.865, .275], [.865, -.275], [.875, -.285]], steel));
  const light = material(0xe3e5ea, .5, .34), dark = material(0x4a4d56, .5, .4); // half metallic, so they pick up the lamp
  for (let k = 0; k < 30; k++) {
    const a0 = (k * 12 + .8) * Math.PI / 180, a1 = (k * 12 + 11.2) * Math.PI / 180, f = new THREE.Shape();
    f.absarc(0, 0, .862, a0, a1, false); f.absarc(0, 0, .815, a1, a0, true);
    rotor.add(extrude(f, .4, k % 2 ? dark : light, .004, 6));
  }
}

// Stator: laminations with 27 teeth (illustrative number) and a copper coil on each one
const stator = part();
{
  const N = 27, iron = material(0x74777f, 1, .42), f = new THREE.Shape(), P = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
  const pitch = 2 * Math.PI / N, shoe = pitch * .4;
  for (let k = 0; k < N; k++) {
    const a = k * pitch, d = r => Math.asin(.03 / r);
    const pts = [[.5, a - d(.5)], [.755, a - d(.755)], [.78, a - shoe], [.8, a - shoe], [.803, a], [.8, a + shoe], [.78, a + shoe], [.755, a + d(.755)], [.5, a + d(.5)]];
    pts.forEach(([r, b], i) => { const [x, y] = P(r, b); (k === 0 && i === 0) ? f.moveTo(x, y) : f.lineTo(x, y); });
  }
  f.closePath();
  const bore = new THREE.Path(); bore.absarc(0, 0, .4, 0, Math.PI * 2, true); f.holes.push(bore);
  stator.add(extrude(f, .26, iron, .006, 64));

  const copper = material(0xe08048, 1, .26), a = .047, b = .165, c = .03;
  const loop = new THREE.CurvePath(), v = (y, z) => new THREE.Vector3(0, y, z);
  const line = (p, q) => loop.add(new THREE.LineCurve3(p, q)), corner = (p, q, r) => loop.add(new THREE.QuadraticBezierCurve3(p, q, r));
  line(v(a, -b + c), v(a, b - c)); corner(v(a, b - c), v(a, b), v(a - c, b)); line(v(a - c, b), v(-a + c, b)); corner(v(-a + c, b), v(-a, b), v(-a, b - c));
  line(v(-a, b - c), v(-a, -b + c)); corner(v(-a, -b + c), v(-a, -b), v(-a + c, -b)); line(v(-a + c, -b), v(a - c, -b)); corner(v(a - c, -b), v(a, -b), v(a, -b + c));
  const turn = new THREE.TubeGeometry(loop, 56, .0118, 7, true), layers = 10;
  const coils = new THREE.InstancedMesh(turn, copper, N * layers), m = new THREE.Matrix4(), t = new THREE.Matrix4();
  for (let k = 0; k < N; k++) for (let j = 0; j < layers; j++) {
    m.makeRotationZ(k * pitch); t.makeTranslation(.525 + j * .0235, 0, 0);
    coils.setMatrixAt(k * layers + j, m.multiply(t));
  }
  stator.add(coils);

  const hub = material(0xc9ccd3, 1, .34);
  stator.add(lathe([[.1, -.1], [.36, -.1], [.4, -.12], [.4, .12], [.36, .1], [.1, .1]], hub));
  const shaft = material(0xd9dbe0, 1, .2);
  stator.add(lathe([[0, -.78], [.075, -.78], [.085, -.77], [.085, -.4], [.12, -.38], [.12, .38], [.085, .4], [.085, .77], [.075, .78], [0, .78]], shaft, 64));
}

// Board with the three Hall sensors
const hall = part();
{
  const board = material(0x12694c, .15, .42), black = material(0x232326, .1, .35), pin = material(0xe8e9ee, 1, .25), gold = material(0xe8b75a, 1, .3);
  const f = new THREE.Shape(), a0 = 40 * Math.PI / 180, a1 = 140 * Math.PI / 180;
  f.absarc(0, 0, .77, a0, a1, false); f.absarc(0, 0, .47, a1, a0, true);
  hall.add(extrude(f, .018, board, .004, 48));
  for (const g of [58, 90, 122]) {
    const s = new THREE.Group(), body = new THREE.Mesh(new THREE.BoxGeometry(.085, .1, .045), black);
    body.position.set(.69, 0, .035); s.add(body);
    for (const y of [-.027, 0, .027]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(.075, .01, .01), pin); p.position.set(.615, y, .025); s.add(p);
      const o = new THREE.Mesh(new THREE.CylinderGeometry(.012, .012, .008, 16), gold); o.rotation.x = Math.PI / 2; o.position.set(.57, y, .015); s.add(o);
    }
    s.rotation.z = g * Math.PI / 180; hall.add(s);
  }
}

// Aluminium covers
const cover = side => {
  const g = part(), aluminium = material(0xd4d6db, 1, .3), bolt = material(0x8d9098, 1, .28);
  const p = [[.125, .06], [.2, .06], [.215, .05], [.23, .015], [.5, 0], [.52, -.012], [.76, -.026], [.78, -.02], [.945, -.02], [.96, -.035], [.96, -.06], [.125, -.06], [.125, .06]];
  g.add(lathe(side > 0 ? p : p.map(([r, z]) => [r, -z]).reverse(), aluminium));
  for (let k = 0; k < 12; k++) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(.026, .026, .022, 6), bolt), a = (k + .5) * Math.PI / 6;
    t.rotation.x = Math.PI / 2; t.position.set(.865 * Math.cos(a), .865 * Math.sin(a), side * -.008); g.add(t);
  }
  return g;
};
const front = cover(1), back = cover(-1);

/* ---- Script: what happens at each point of the travel ---- */
const clamp = x => Math.min(1, Math.max(0, x));
const smooth = (p, a, b) => { const x = clamp((p - a) / (b - a)); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a, b, t) => a + (b - a) * t;

const closed = { front: .32, hall: .19, stator: 0, rotor: 0, back: -.32 };
const opened = { front: 2.35, hall: 1.3, stator: .4, rotor: -.95, back: -2.2 };
const parts = { front, hall, stator, rotor, back };

const dim = (group, k) => group.traverse(o => { if (o.material) o.material.color.copy(o.material.userData.color).multiplyScalar(k); });

let width = 1, height = 1, vertical = false, coverEnd = .5, lastEnd = .35;
const coverText = section.querySelector('.cover'), lastText = section.querySelector('.label.last');
const resize = () => {
  const r = canvas.getBoundingClientRect();
  width = Math.max(1, r.width); height = Math.max(1, r.height); vertical = width < height * .85;
  renderer.setSize(width, height, false);
  camera.aspect = width / height; camera.updateProjectionMatrix();
  // Where the text ends (0 = top, 1 = bottom), so the wheel can start below it on any screen
  coverEnd = (coverText.offsetTop + coverText.offsetHeight) / height;
  lastEnd = (lastText.offsetTop + lastText.offsetHeight) / height;
};

function draw(p, intro) {
  const open = smooth(p, .06, .27) - smooth(p, .80, .93);
  const onRotor = smooth(p, .24, .31) - smooth(p, .42, .48), onStator = smooth(p, .42, .48) - smooth(p, .60, .66), onHall = smooth(p, .60, .66) - smooth(p, .78, .83);
  const any = onRotor + onStator + onHall;

  for (const n in parts) parts[n].position.z = mix(closed[n], opened[n], open);
  dim(rotor, mix(1, .16, any - onRotor)); dim(stator, mix(1, .16, any - onStator)); dim(hall, mix(1, .16, any - onHall));
  dim(front, mix(1, .13, any)); dim(back, mix(1, .13, any));

  // Spin: the wheel brakes on load and turns again when it closes
  const spin = -7 * (1 - intro) + p * 1.2 + smooth(p, .84, 1) * 5;
  for (const g of [rotor, front, back]) g.rotation.z = spin;

  if (vertical) motor.rotation.set(mix(.12, -1.02, open), mix(-.55, -.18, open), 0);
  else motor.rotation.set(mix(.1, .2, open), mix(-.62, -1.0, open) + p * .12 + onRotor * .16, 0);

  lamp.position.set(0, 0, rotor.position.z + .12); lamp.intensity = onRotor * 7;

  // The camera moves closer to the part the text is about
  const z = onRotor * opened.rotor + onStator * opened.stator + onHall * opened.hall;
  const centre = new THREE.Vector3(0, 0, z).applyEuler(motor.rotation);
  const end = smooth(p, .80, .94);
  const distance = vertical ? mix(10.4, 14.5, open) : mix(mix(7.2, 8.6, end), 9.6, open);
  camera.position.set(centre.x * .75, centre.y * .75, distance - any * (vertical ? 4.2 : 2.6) - onHall * 1.6);
  // The motor makes room for the text: low on the cover and at the end, high with the labels
  const below = textEnd => distance * Math.tan(camera.fov * Math.PI / 360) * (1 - 2 * textEnd) - 1.45;
  const drop = mix(below(p < .5 ? coverEnd : lastEnd), vertical ? .58 : .42, open);
  motor.position.set(0, drop + onHall * -.32, 0);
  motor.scale.setScalar(mix(.94, 1, intro));
  renderer.render(scene, camera);
}

/* ---- Loop: it only works while the section is visible and something changes ---- */
let visible = false, running = false, current = -1, start = 0, before = 0;
const target = () => { const r = section.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };
const frame = t => {
  if (!visible) { running = false; return; }
  const dt = Math.min(.05, (t - before) / 1000); before = t;
  start ||= t;
  const x = clamp((t - start) / 2200), intro = 1 - (1 - x) ** 4, goal = target();
  const next = current < 0 ? goal : current + (goal - current) * (1 - Math.exp(-dt * 14));
  current = Math.abs(goal - next) < 1e-5 ? goal : next; draw(current, intro);
  if (x === 1 && current === goal) { running = false; return; } // nothing moves: sleep until the next scroll
  requestAnimationFrame(frame);
};
const wake = () => { if (running) return; running = true; before = performance.now(); requestAnimationFrame(frame); };

resize();
if (still) draw(.2, 1); // reduced motion: one picture, with the motor open
new ResizeObserver(() => { resize(); still ? draw(.2, 1) : current >= 0 && draw(current, 1); }).observe(canvas);
if (!still) {
  if (matchMedia('(prefers-reduced-motion: no-preference)').matches) canvas.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: 'ease-out' });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); }).observe(section);
  addEventListener('scroll', () => { if (visible) wake(); }, { passive: true });
}

document.fonts?.ready.then(() => { resize(); still ? draw(.2, 1) : current >= 0 && draw(current, 1); }); // the web font changes where the text ends
