export default function BrandGlyph({ className = 'brand-glyph' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 44 37"
      width="40"
      height="34"
      aria-hidden="true"
      focusable="false"
    >
      <path fill="currentColor" d="M4.7 5.9h19.2l2.5 3.5-15.7 15.7h9.8l-3.5 5H1.6V27q0-1.1.8-1.9L16.5 11H1.6V9q0-3.1 3.1-3.1Z" />
      <path fill="var(--accent, currentColor)" d="m19.1 16.7 3.8-4 4.9 5.5 8.1-11.5q.7-1.1 2.3-1.1H42L30.6 22.2l-2.3 10.2h-5.7l2.3-9.6Z" />
    </svg>
  )
}
