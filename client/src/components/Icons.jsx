export function LeafIcon({ className = "leaf-icon", fill = "#3f7d3a", ...rest }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" {...rest}>
      <path d="M4 20c8-1 14-7 15-15C11 6 5 12 4 20Z" fill={fill} />
    </svg>
  );
}

export function HeartIcon() {
  return (
    <svg viewBox="0 0 24 24">
      <path d="M12 21s-7.5-4.6-10-9.3C.4 8.1 2.4 4.5 6 4.1c2-.2 3.7.8 6 3 2.3-2.2 4-3.2 6-3 3.6.4 5.6 4 4 7.6C19.5 16.4 12 21 12 21z" />
    </svg>
  );
}

/* Leaf illustration used when a plant image is missing or fails to load. */
export function PlantSVG({ color = "#3f7d3a" }) {
  return (
    <svg viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <ellipse cx="100" cy="175" rx="55" ry="10" fill={color} opacity="0.15" />
      <path d="M100 170 L100 90" stroke={color} strokeWidth="6" strokeLinecap="round" />
      <path d="M100 130 C60 120 40 80 55 40 C90 55 110 90 100 130 Z" fill={color} opacity="0.9" />
      <path d="M100 110 C140 100 160 65 148 30 C112 42 95 78 100 110 Z" fill={color} opacity="0.7" />
      <path d="M100 150 C70 148 48 120 52 90 C82 96 100 118 100 150 Z" fill={color} opacity="0.55" />
    </svg>
  );
}
