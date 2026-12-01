interface ActionArrowProps {
  diagonal?: boolean;
  className?: string;
}

export default function Arrow({ diagonal = false, className = '' }: ActionArrowProps) {
  // Select the correct SVG path based on the diagonal prop
  const pathData = diagonal
    ? 'M7 17L17 7M7 7h10v10' // 45-degree diagonal explore arrow
    : 'M4 12h15m-6-6 6 6-6 6'; // Standard horizontal get started arrow

  // Adjust hover translation: horizontal slide vs. diagonal pop
  const hoverAnimation = diagonal
    ? 'group-hover:translate-x-1 group-hover:-translate-y-1'
    : 'group-hover:translate-x-1.5';

  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`transition-transform duration-300 ease-out ${hoverAnimation} ${className}`}
    >
      <path
        d={pathData}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
