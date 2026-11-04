import markPng from '@/assets/logo-mark.png';

// SlickChord's app icon, shown square at the height the old wide mark had.
export function LogoMark({ size = 20, className }: { size?: number; className?: string }) {
  const side = (size * 484) / 730;
  return (
    <img
      aria-hidden="true"
      alt=""
      src={markPng}
      className={className}
      style={{ display: 'inline-flex', width: side, height: side }}
    />
  );
}
