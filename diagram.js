// Block diagram of the drive. The wires are measured on the boxes, so they fit at any width.
// It builds itself once, in the order of the signal, and then the signal goes round twice.
const $$ = (s, e = document) => [...e.querySelectorAll(s)];
const diagram = document.querySelector('.diagram'), wires = diagram.querySelector('.wires');
const narrow = matchMedia('(max-width:900px)');
const node = Object.fromEntries($$('.node', diagram).map(n => [n.dataset.n, n]));

/* ---- Small drawings inside the boxes ---- */
{
  // Hub motor from the front: 30 magnets, alternate
  const p = (r, deg) => `${(r * Math.cos(deg * Math.PI / 180)).toFixed(2)} ${(r * Math.sin(deg * Math.PI / 180)).toFixed(2)}`;
  let ring = '';
  for (let k = 0; k < 30; k++) ring += `<path d="M${p(54, k * 12 + 1.4)}A54 54 0 0 1 ${p(54, k * 12 + 10.6)}L${p(42, k * 12 + 10.6)}A42 42 0 0 0 ${p(42, k * 12 + 1.4)}Z" opacity="${k % 2 ? .28 : 1}"/>`;
  diagram.querySelector('.ring').innerHTML = ring + '<circle r="33" fill="none" stroke="currentColor" stroke-width="2.4"/><circle r="6" fill="currentColor"/>';

  // Noisy signal before the filter. Fixed seed: the drawing is the same on every visit
  let seed = 7, noise = 'M2 32';
  for (let x = 5; x <= 118; x += 3) { seed = (seed * 16807) % 2147483647; noise += `L${x} ${(32 - 18 * Math.min(1, x / 100) + (seed / 2147483647 - .5) * 24).toFixed(1)}`; }
  diagram.querySelector('.noise').setAttribute('d', noise);
}

/* ---- Wires: [from, side, to, side, second when it is drawn, special route]. Sides: l, r, t, b ---- */
const WIRES = {
  wide: [['ref', 'r', 'spi', 'l', .2], ['spi', 'r', 'cpi', 'l', .65], ['cpi', 'r', 'inv', 'l', 1.1], ['inv', 'r', 'motor', 'l', 1.55], ['motor', 'b', 'boards', 't', 2], ['boards', 'l', 'filter', 'r', 2.45, 'level'], ['boards', 'l', 'speed', 'b', 2.45, 'under'], ['filter', 't', 'cpi', 'b', 3.05], ['speed', 't', 'spi', 'b', 3.05]],
  narrow: [['ref', 'b', 'spi', 't', .2], ['spi', 'b', 'cpi', 't', .65], ['cpi', 'b', 'inv', 't', 1.1], ['inv', 'b', 'motor', 't', 1.55], ['motor', 'r', 'boards', 'l', 2], ['boards', 't', 'filter', 'b', 2.45], ['boards', 'r', 'speed', 'r', 2.45, 'around'], ['filter', 'l', 'cpi', 'r', 3.05], ['speed', 'l', 'spi', 'r', 3.05]],
};
const MOMENT = { ref: 0, spi: .45, cpi: .9, inv: 1.35, motor: 1.8, boards: 2.2, filter: 2.7, speed: 2.7 };
for (const n in node) node[n].style.setProperty('--m', MOMENT[n] + 's');

let paths = [];
const wire = () => {
  const box = n => ({ x: n.offsetLeft, y: n.offsetTop, w: n.offsetWidth, h: n.offsetHeight }); // offset*: the build animation does not change it
  const at = (n, side, level) => {
    const b = box(node[n]), c = level ? box(node[level]) : b;
    return side === 'r' ? [b.x + b.w, c.y + c.h / 2] : side === 'l' ? [b.x, c.y + c.h / 2] : side === 't' ? [b.x + b.w / 2, b.y] : [b.x + b.w / 2, b.y + b.h];
  };
  const GAP = { r: [7, 0], l: [-7, 0], t: [0, -7], b: [0, 7] }, TURN = { l: 0, r: 180, t: 90, b: -90 };
  paths = WIRES[narrow.matches ? 'narrow' : 'wide'].map(([from, sideFrom, to, sideTo, m, route]) => {
    const p = at(from, sideFrom, route === 'level' ? to : null), q = at(to, sideTo).map((v, i) => v + GAP[sideTo][i]);
    if (route === 'under') p[1] = diagram.offsetHeight - 14; // below the filter
    const x = Math.max(p[0], q[0]) + 13;
    const d = route === 'under' ? `M${p}H${q[0] + 8}Q${q[0]} ${p[1]} ${q[0]} ${p[1] - 8}V${q[1]}`
      : route === 'around' ? `M${p}H${x - 8}Q${x} ${p[1]} ${x} ${p[1] - 8}V${q[1] + 8}Q${x} ${q[1]} ${x - 8} ${q[1]}H${q[0]}`
      : `M${p}L${q}`;
    return { to, d, svg: `<path class="line" pathLength="1" style="--m:${m}s" d="${d}"/><path class="tip" style="--m:${m}s" transform="translate(${q}) rotate(${TURN[sideTo]})" d="M7 0L-4 -5.5V5.5Z"/>` };
  });
  wires.innerHTML = paths.map(w => w.svg).join('') + '<circle r="9"/><circle r="9"/>';
};
wire();
new ResizeObserver(wire).observe(diagram);
document.fonts?.ready.then(wire);

/* ---- When it is built, the signal goes round twice and stops ---- */
export const runSignal = async () => {
  const wait = ms => new Promise(ok => setTimeout(ok, ms));
  await wait(3900);
  for (let lap = 0; lap < 2; lap++) for (const step of [[0], [1], [2], [3], [4], [5, 6], [7, 8]]) {
    const dots = $$('circle', wires).slice(-2);
    await Promise.all(step.map((i, k) => {
      const offsetPath = `path("${paths[i].d}")`;
      return dots[k].animate([{ offsetPath, offsetDistance: '0%', opacity: 1 }, { offsetPath, offsetDistance: '100%', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.4,0,.6,1)' }).finished
        .then(() => { node[paths[i].to].animate([{ scale: 1 }, { scale: 1.035 }, { scale: 1 }], { duration: 380, easing: 'ease-out' }); });
    }));
    await wait(110);
  }
};
