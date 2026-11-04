/**
 * The glass look for small controls, done in CSS: a soft blur of what is
 * behind, a light rim and a top highlight. A refracting SVG lens on every
 * button redrew on each scroll frame (18 of them took Home from 73 to 26 fps,
 * measured), and at button size the bend is not visible anyway.
 */
const base =
  '[backdrop-filter:blur(14px)_saturate(170%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.38),inset_0_0_0_1px_rgba(255,255,255,0.13),0_8px_22px_rgba(0,0,0,0.38)]';

/** Neutral glass: arrows and round buttons. */
export const glassNeutral = `bg-white/14 ${base}`;
