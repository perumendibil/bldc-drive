// Page motion and the gain bench. The numbers come from sim.js, the same model as the rest of the project.
import { digitalCurrentStep } from './sim.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, e = document) => e.querySelector(s);
const $$ = (s, e = document) => [...e.querySelectorAll(s)];

/* ---- First-order responses, 1 - exp(-t/tau), from 0 to 12 ms. SVG y grows downwards, so the top is 1 ---- */
const response = tau => {
  let d = '';
  for (let k = 0; k <= 120; k++) d += `${k ? 'L' : 'M'}${k} ${(100 * Math.exp(-k / 10 / tau)).toFixed(2)}`;
  return d;
};
$('#response .c-motor').setAttribute('d', response(3.36));
$('#response .c-loop').setAttribute('d', response(1));

/* ---- Gain bench ---- */
{
  const T_END = 10e-3, I_REF = 5, I_MIN = -3, I_MAX = 13;
  const KP_LIMIT = 3.956; // Jury criterion on the sampled loop; the text rounds it to "about 3.9"
  const y = i => 100 * (I_MAX - i) / (I_MAX - I_MIN);
  // Far outside the chart the exact value does not matter, and huge coordinates break the SVG
  const path = pts => pts.map((p, k) => `${k ? 'L' : 'M'}${(p.t / T_END * 100).toFixed(2)} ${Math.min(400, Math.max(-300, y(p.i))).toFixed(2)}`).join('');
  const run = kp => digitalCurrentStep(kp, { tEnd: T_END, iRef: I_REF });

  $('#step .cols').setAttribute('d', Array.from({ length: 21 }, (_, k) => `M${k * 5} 0V100`).join(''));
  $('#step .ref').setAttribute('d', `M0 ${y(I_REF)}H100`);
  $('#step .c-ghost').setAttribute('d', path(run(1.06)));
  $('#refTag').style.top = y(I_REF) + '%';

  const kp = $('#kp'), bench = $('.bench'), presets = $$('.presets button');
  const update = () => {
    const v = +kp.value, pts = run(v), peak = Math.max(...pts.map(p => p.i)), unstable = v >= KP_LIMIT;
    const state = unstable ? 'Unstable' : peak > I_REF * 1.01 ? 'Overshoot' : 'No overshoot';
    $('#stepLine').setAttribute('d', path(pts));
    $('#kpOut').textContent = v.toFixed(2);
    $('#state').textContent = state;
    $('#peak').textContent = unstable ? 'Keeps growing' : `${peak.toFixed(1)}\u00a0A`;
    bench.classList.toggle('unstable', unstable);
    kp.style.setProperty('--fill', `${(v - .5) / 4.5 * 100}%`);
    kp.setAttribute('aria-valuetext', `Kp ${v.toFixed(2)}, ${state.toLowerCase()}`);
    presets.forEach(b => b.setAttribute('aria-pressed', +b.dataset.kp === v));
  };
  kp.addEventListener('input', update);
  presets.forEach(b => b.addEventListener('click', () => { kp.value = b.dataset.kp; update(); }));
  update();
}

/* ---- Hall scene: 30 alternate magnets and 3 sensors, 120 electrical degrees apart (32 mechanical) ---- */
{
  const DEG = Math.PI / 180, SENSORS = [-122, -90, -58];
  const arc = (r0, r1, a0, a1) => {
    const p = (r, a) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
    return `M${p(r1, a0)}A${r1} ${r1} 0 0 1 ${p(r1, a1)}L${p(r0, a1)}A${r0} ${r0} 0 0 0 ${p(r0, a0)}Z`;
  };
  let magnets = '<circle r="188" fill="none" stroke="#3a3a3c" stroke-width="20"/>';
  for (let k = 0; k < 30; k++) magnets += `<path d="${arc(152, 176, (k * 12 + .7) * DEG, (k * 12 + 11.3) * DEG)}" fill="${k % 2 ? '#48484a' : '#d1d1d6'}"/>`;
  $('.turns').innerHTML = magnets + '<path d="M0 -196L-7 -182H7Z" fill="#2997ff"/>';
  $('.still').innerHTML = '<circle r="118" fill="none" stroke="#2c2c2e" stroke-width="2"/>' + SENSORS.map((a, i) =>
    `<g transform="rotate(${a})"><rect x="124" y="-9" width="20" height="18" rx="4" fill="#2997ff"/></g><text x="${100 * Math.cos(a * DEG)}" y="${100 * Math.sin(a * DEG) + 6}" text-anchor="middle" fill="#a1a1a6" font-size="17" font-weight="600">H${i + 1}</text>`).join('');

  // A sensor reads high while a light magnet is in front of it: same geometry as the wheel
  const high = (sensor, turn) => Math.floor((((sensor - turn) % 360 + 360) % 360) / 12 + 1e-9) % 2 === 0;
  $('.waves').innerHTML = SENSORS.map((s, i) => {
    let d = '', last;
    for (let g = 0; g <= 360; g += .5) {
      const v = high(s, g + .01) ? 4 : 36;
      if (last === undefined) d = `M0 ${v}`; else if (v !== last) d += `H${g}V${v}`;
      last = v;
    }
    return `<div class="wave"><span>H${i + 1}</span><svg viewBox="0 0 360 40" preserveAspectRatio="none"><path d="${d}H360" stroke="#2997ff"/></svg></div>`;
  }).join('');
}

/* ---- Reveals: each group once, when it arrives ---- */
$$('[data-group]').forEach(g => $$('[data-piece]', g).forEach((p, i) => p.style.setProperty('--i', Math.min(i, 5))));

// The huge top margin counts everything above the line as seen:
// after a jump (menu link, End key) nothing stays hidden.
const watch = (sel, line) => {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('seen');
    io.unobserve(e.target);
  }), { rootMargin: `1000000px 0px -${Math.round(innerHeight * (1 - line / 100))}px 0px` });
  $$(sel).forEach(e => io.observe(e));
};
watch('[data-group],[data-image]', 85);
watch('[data-play]', 76);

// What sits at the very end of the page may never reach its line
addEventListener('scroll', () => {
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) $$('[data-group],[data-image],[data-play]').forEach(e => e.classList.add('seen'));
}, { passive: true });

/* ---- Browsers without animation-timeline: move the paused CSS animations ---- */
if (!still && !CSS.supports('(animation-timeline: view()) and (animation-range: entry)')) {
  const clamp = v => Math.min(1, Math.max(0, v)), scenes = $$('.scene'), photo = $('.opens');
  const place = () => {
    scenes.forEach(e => { const r = e.getBoundingClientRect(); e.style.setProperty('--p', clamp(-r.top / Math.max(1, r.height - innerHeight))); });
    const r = photo.getBoundingClientRect();
    photo.style.setProperty('--p', clamp((innerHeight - r.top - r.height * .2) / (innerHeight / 2 + r.height * .3)));
  };
  addEventListener('scroll', () => requestAnimationFrame(place), { passive: true });
  addEventListener('resize', place);
  place();
}

/* ---- The 3D motor. If it cannot load (no WebGL, old browser), a still picture takes its place ---- */
import('./motor.js').catch(e => { console.warn('3D motor not available:', e.message); document.documentElement.classList.add('no3d'); });
