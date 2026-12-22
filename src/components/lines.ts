// Trazos de la línea que recorre la página. Todos usan un lienzo de 1440 x 560,
// con la figura centrada en x = 720 y el trazo siguiendo de largo por los costados.
type Pt = [number, number];
const n = (v: number) => +v.toFixed(1);
const poly = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${n(x)} ${n(y)}`).join('');

/** El impulso: la línea toma carrera en vueltas cada vez más grandes y sale disparada. */
export const impulse = (() => {
  const x0 = 430, y0 = 470, turns = 5, step = 96;
  const pts: Pt[] = [[-20, y0]];
  for (let i = 0; i <= turns * 48; i++) {
    const t = (i / 48) * Math.PI * 2;
    const r = 26 + (i / (turns * 48)) * 92;
    pts.push([x0 + (step * i) / 48 + r * Math.sin(t), y0 - r * (1 - Math.cos(t))]);
  }
  const x1 = x0 + step * turns;
  return `${poly(pts)}C${x1 + 210} ${y0} ${x1 + 420} 330 1860 -80`;
})();

const ring = (cx: number, cy: number, r: number) =>
  `A${r} ${r} 0 0 0 ${cx} ${cy - r}A${r} ${r} 0 0 0 ${cx} ${cy + r}`;

/** El volante: la línea llega, da la vuelta completa y sigue su camino. */
export const wheel = `M-20 480H720${ring(720, 280, 200)}C900 480 980 470 1090 400S1330 250 1450 330S1680 420 1860 300`;
/** La ruta que traza la IA: punteada, distinta de la que elige la persona. */
export const wheelGhost = 'M720 480C920 480 1060 520 1200 470S1480 430 1860 470';

/** El acompañamiento: dos caminos que se cruzan hasta ir a la par. */
const strand = (sign: 1 | -1) => {
  const pts: Pt[] = [];
  for (let x = -20; x <= 1860; x += 8) {
    const k = Math.min(1, Math.max(0, (x - 120) / 860));
    const ease = 1 - k * k * (3 - 2 * k);
    pts.push([x, 290 + sign * (5 + 165 * ease * Math.sin((x + 20) / 92))]);
  }
  return poly(pts);
};
export const strandA = strand(1);
export const strandB = strand(-1);

/** La llegada: la línea dibuja la brújula y termina ahí. */
export const arrival = `M-20 330C160 330 210 180 330 200S420 400 330 390S300 230 430 300S600 480 720 480${ring(720, 310, 170)}`;

/** Conectores entre secciones. */
export const drift = 'M-20 420C180 420 260 300 420 300S640 470 560 500S430 400 560 360S900 420 1080 440S1500 380 1860 440';
export const calm = 'M-20 460C240 460 380 400 620 420S1040 500 1240 450S1600 400 1860 430';
