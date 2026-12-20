// Tremor demo: your cursor's motion, and what a 4–12 Hz band-pass filter keeps of it.
for (const cv of document.querySelectorAll('.scope')) {
  const c = cv.getContext('2d'), N = 420, FS = 60;
  const raw = new Float32Array(N), out = new Float32Array(N);
  // band-pass biquad centred between 4 and 12 Hz
  const w = 2 * Math.PI * Math.sqrt(4 * 12) / FS, q = Math.sqrt(4 * 12) / (12 - 4), al = Math.sin(w) / (2 * q), a0 = 1 + al;
  const b0 = al / a0, b2 = -al / a0, a1 = -2 * Math.cos(w) / a0, a2 = (1 - al) / a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0, n = 0, x = 0, hand = -1e9, hx = 0, on = false, raf = 0, last = 0, acc = 0;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const zone = cv.closest('.band');
  zone.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); hx = (e.clientX - r.left - r.width / 2) / (r.width / 2); hand = performance.now(); });
  function tick(now) {
    n++;
    const s = n / FS, mine = now - hand < 2500;
    const burst = Math.max(0, Math.sin(s * .55)) ** 2;
    const demo = .42 * Math.sin(s * 1.3) + .16 * Math.sin(s * 2.9) + burst * .2 * Math.sin(s * 2 * Math.PI * 6.2);
    x = mine ? x + (hx * .9 - x) * .75 : x + (demo - x) * (hand > 0 ? .12 + .6 * Math.min(1, (now - hand - 2500) / 2000) : 1);
    const y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y;
    raw.copyWithin(0, 1); raw[N - 1] = x; out.copyWithin(0, 1); out[N - 1] = y;
  }
  function draw() {
    const d = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); }
    c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H);
    c.fillStyle = '#fff'; c.font = '500 18px "Familjen Grotesk",Arial,sans-serif'; c.fillText('Your hand', 0, 18); c.fillText('What the filter keeps, 4 to 12 Hz', 0, H * .56 + 18);
    const plot = (a, mid, amp, lw) => { c.strokeStyle = '#fff'; c.lineWidth = lw; c.lineJoin = 'round'; c.beginPath(); for (let i = 0; i < N; i++) { const X = i / (N - 1) * W, Y = mid - Math.max(-1, Math.min(1, a[i])) * amp; i ? c.lineTo(X, Y) : c.moveTo(X, Y); } c.stroke(); };
    plot(raw, H * .3, H * .2, 2); plot(out, H * .82, H * .17 * 2.2, 5);
  }
  for (let i = 0; i < N; i++) tick(0);
  function frame(now) { raf = 0; acc += Math.min(.1, (now - (last || now)) / 1000); last = now; while (acc > 1 / FS) { tick(now); acc -= 1 / FS; } draw(); if (on) raf = requestAnimationFrame(frame); }
  document.fonts.ready.then(draw); draw();
  if (!still) { const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on && !raf) { last = 0; raf = requestAnimationFrame(frame); } }); io.observe(cv); }
}
const copy = document.getElementById('copy');
if (copy) copy.addEventListener('click', () => {
  const done = t => { copy.textContent = t; setTimeout(() => copy.textContent = 'tanishas@usc.edu', 1400); };
  try { navigator.clipboard.writeText('tanishas@usc.edu').then(() => done('Copied'), () => { location.href = 'mailto:tanishas@usc.edu'; }); } catch (e) { location.href = 'mailto:tanishas@usc.edu'; }
});
