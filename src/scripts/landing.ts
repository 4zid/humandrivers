// Movimiento de la landing: una sola lectura del scroll, suavizada, mueve todo.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wide = matchMedia('(min-width: 900px)');
const root = document.documentElement;
const $$ = <T extends Element>(s: string, el: ParentNode = document) => [...el.querySelectorAll<T>(s)];
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
const smooth = (p: number) => p * p * (3 - 2 * p);
const num = (el: Element, k: string) => parseFloat((el as SVGElement).dataset[k] ?? '0');

const mark = document.querySelector<HTMLElement>('[data-mark]')!;
const hero = document.querySelector<HTMLElement>('[data-hero]')!;
const outro = document.querySelector<HTMLElement>('[data-outro]')!;
const heroPath = hero.querySelector<SVGPathElement>('path')!;
const LOGO_RATIO = 1093 / 2087;

const scenes = $$<HTMLElement>('[data-scene]').map((el) => ({
  el, top: 0, h: 0, last: -1,
  draws: $$<SVGGeometryElement>('[data-draw]', el).map((path) => {
    let head: SVGCircleElement | null = null;
    if (path.hasAttribute('data-head')) {
      head = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      head.setAttribute('r', '10');
      head.setAttribute('class', 'head');
      path.after(head);
    }
    return { path, head, from: num(path, 'from'), to: num(path, 'to'), len: head ? path.getTotalLength() : 0 };
  }),
  fades: $$<SVGElement>('[data-fade]', el),
  turn: el.querySelector<SVGGElement>('[data-turn]'),
  needle: el.querySelector<SVGGElement>('[data-needle]'),
}));
const panels = $$<HTMLElement>('[data-panel]').map((el) => ({ el, top: 0, h: 0 }));
const passes = $$<HTMLElement>('[data-pass]').map((el) => ({ el, top: 0, h: 0 }));
const themes = $$<HTMLElement>('body [data-theme]').map((el) => ({ el, top: 0 }));

let W = 0, H = 0, outroTop = 0;
let big = { x: 0, y: 0, w: 0 }, small = { x: 0, y: 0, w: 0 };
let endY = 0, endRange = 0.5; // cierre: en mobile el logo crece en su lugar, sin cruzar el texto

function measure() {
  W = root.clientWidth;
  H = hero.offsetHeight; // 100svh: no salta con la barra del navegador en mobile
  const y0 = scrollY;
  const top = (el: Element) => el.getBoundingClientRect().top + y0;
  scenes.forEach((s) => { s.top = top(s.el); s.h = s.el.offsetHeight; s.last = -1; });
  [...panels, ...passes].forEach((b) => { b.top = top(b.el); b.h = b.el.offsetHeight; });
  themes.forEach((b) => (b.top = top(b.el)));
  outroTop = top(outro);

  const pad = wide.matches ? Math.max(32, W * 0.033) : 20;
  const w = wide.matches ? Math.min(W * 0.64, (H - 330) / LOGO_RATIO + 60) : W - pad * 2;
  big = { x: pad, y: H - w * LOGO_RATIO - pad, w };
  small = { x: pad, y: wide.matches ? 22 : 16, w: wide.matches ? 108 : 86 };

  endY = wide.matches ? big.y : 96;
  endRange = wide.matches ? 0.5 : 0.16;

  // La línea del hero entra por la izquierda, da una vuelta y termina en la brújula del logo
  const cx = big.x + w * 0.9985, cy = big.y + w * LOGO_RATIO * 0.852;
  const mid = mix(84, big.y, 0.48), R = Math.min(W * 0.07, (big.y - 84) * 0.34), lx = W * 0.32, base = mid + R;
  const bend = Math.min(W - 6, cx + Math.max(18, W * 0.13)), half = mix(base, cy, 0.5);
  heroPath.setAttribute('d',
    `M-20 ${mid + R * 0.3}C${lx * 0.4} ${mid + R * 0.3} ${lx * 0.6} ${base} ${lx} ${base}` +
    `A${R} ${R} 0 0 0 ${lx} ${mid - R}A${R} ${R} 0 0 0 ${lx} ${base}` +
    `C${mix(lx, bend, 0.6)} ${base} ${bend} ${mix(base, half, 0.1)} ${bend} ${half}` +
    `C${bend} ${mix(half, cy, 0.75)} ${mix(cx, bend, 0.75)} ${cy} ${cx} ${cy}`);
}

let y = scrollY, intro = reduce ? 1 : 0, start = 0, theme = '';

function render(now: number) {
  start ||= now;
  if (intro < 1) intro = clamp((now - start - 250) / 2600);

  // Fondo: manda la sección que ya pasó la mitad de la pantalla
  let next = 'verde';
  for (const b of themes) if (b.top - scrollY < H * 0.55) next = b.el.dataset.theme!;
  if (next !== theme) root.dataset.theme = theme = next;

  // Logo: gigante al abrir, chico durante la lectura, gigante otra vez al cerrar
  const open = 1 - smooth(clamp(y / (H * 0.8))), close = smooth(1 - clamp((outroTop - y) / (H * endRange)));
  const p = Math.max(open, close);
  const w = mix(small.w, big.w, p);
  mark.style.width = `${w}px`;
  mark.style.transform = `translate3d(${mix(small.x, big.x, p)}px, ${mix(small.y, close > open ? endY : big.y, p)}px, 0)`;
  const out = 1 - clamp(y / (H * 0.55));
  heroPath.style.strokeDashoffset = String(1 - smooth(intro) * out);
  heroPath.style.visibility = intro * out > 0.002 ? 'visible' : 'hidden';

  for (const s of scenes) {
    const raw = wide.matches ? (H * 0.7 - (s.top - y)) / (s.h - H * 0.3) : (H * 0.8 - (s.top - y)) / (s.h * 0.95);
    const q = reduce ? 1 : clamp(raw);
    if (Math.abs(q - s.last) < 0.0002) continue;
    s.last = q;
    for (const d of s.draws) {
      const k = clamp((q - d.from) / (d.to - d.from));
      d.path.style.strokeDashoffset = String(1 - k);
      d.path.style.visibility = k > 0.001 ? 'visible' : 'hidden';
      if (d.head) {
        const pt = d.path.getPointAtLength(d.len * k);
        d.head.setAttribute('cx', String(pt.x));
        d.head.setAttribute('cy', String(pt.y));
        d.head.style.opacity = String(clamp(k * 20));
      }
    }
    for (const f of s.fades) f.style.opacity = String(clamp((q - num(f, 'from')) / (num(f, 'to') - num(f, 'from'))));
    if (s.turn) s.turn.style.transform = `rotate(${mix(-num(s.turn, 'turn'), 0, smooth(q))}deg)`;
    if (s.needle) {
      const k = smooth(clamp((q - 0.55) / 0.45));
      s.needle.style.opacity = String(clamp(k * 2));
      s.needle.style.transform = `rotate(${mix(-150, 42, k)}deg)`;
    }
  }

  // En cada panel la ruta naranja se revela de izquierda a derecha
  for (const b of panels) {
    const q = reduce ? 1 : clamp((H * 0.75 - (b.top - y)) / (H * 0.85));
    b.el.style.setProperty('--reveal', `${((1 - q) * 100).toFixed(2)}%`);
  }
  // Los párrafos aparecen al subir y se apagan antes de tocar la barra
  if (!reduce) for (const b of passes) {
    const t = b.top - y;
    const o = Math.min(clamp((H * 0.98 - t) / (H * 0.22)), clamp((t + b.h - 70) / (H * 0.16)));
    b.el.style.opacity = o.toFixed(3);
  }
}

let busy = false, before = 0;
function tick(now: number) {
  // suavizado por tiempo, no por cuadro: se siente igual en cualquier pantalla
  const dt = before ? Math.min(now - before, 200) : 16;
  before = now;
  const d = scrollY - y;
  y = reduce || Math.abs(d) < 0.3 ? scrollY : y + d * (1 - Math.exp(-dt / 95));
  render(now);
  if (y !== scrollY || intro < 1) requestAnimationFrame(tick);
  else { busy = false; before = 0; }
}
const wake = () => { if (!busy) { busy = true; requestAnimationFrame(tick); } };

const refresh = () => { measure(); wake(); };
measure();
root.classList.add('is-ready');
wake();
addEventListener('scroll', wake, { passive: true });
new ResizeObserver(refresh).observe(document.body);
addEventListener('resize', refresh, { passive: true });
document.fonts?.ready.then(refresh);

const io = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
}), { rootMargin: '0px 0px -12% 0px' });
$$('[data-rise]').forEach((el) => io.observe(el));

$$<HTMLAnchorElement>('[data-lang]').forEach((a) => a.addEventListener('click', () => {
  document.cookie = `hd_lang=${a.dataset.lang}; path=/; max-age=31536000; samesite=lax`;
}));
$$<HTMLFormElement>('[data-form]').forEach((f) => f.addEventListener('submit', (e) => {
  if (!f.getAttribute('action')) e.preventDefault(); // sin endpoint todavía
}));

// Cursor de marca: el punto naranja de la línea sigue al mouse al instante y un aro del color del tramo lo acompaña con retardo suave.
// Solo con mouse (no en táctiles); en campos de texto vuelve el cursor del sistema.
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const ring = document.createElement('div');
  const dot = document.createElement('div');
  ring.className = 'cur cur--ring';
  dot.className = 'cur cur--dot';
  ring.setAttribute('aria-hidden', 'true');
  dot.setAttribute('aria-hidden', 'true');
  document.body.append(ring, dot);
  root.classList.add('has-cur');

  let mx = -100, my = -100, rx = -100, ry = -100, raf = 0, shown = false;
  const k = reduce ? 1 : 0.2;
  const loop = () => {
    rx += (mx - rx) * k;
    ry += (my - ry) * k;
    ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
    raf = Math.abs(mx - rx) + Math.abs(my - ry) > 0.1 ? requestAnimationFrame(loop) : 0;
  };
  const interactive = 'a, button, [role="button"], label, summary, select';
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    mx = e.clientX; my = e.clientY;
    dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
    if (!shown) { rx = mx; ry = my; shown = true; root.classList.add('cur-on'); }
    const t = e.target as Element;
    root.classList.toggle('cur-link', !!t.closest?.(interactive));
    root.classList.toggle('cur-text', !!t.closest?.('input, textarea, [contenteditable]'));
    if (!raf) raf = requestAnimationFrame(loop);
  }, { passive: true });
  addEventListener('pointerdown', () => root.classList.add('cur-down'), { passive: true });
  addEventListener('pointerup', () => root.classList.remove('cur-down'), { passive: true });
  document.documentElement.addEventListener('mouseleave', () => { root.classList.remove('cur-on'); shown = false; });
}
