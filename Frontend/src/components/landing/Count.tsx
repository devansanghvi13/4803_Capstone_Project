// A number that changes. It just changes: this is a tool for running a shop, not a score.
// No fade here on purpose: the gold numbers are gradient-clipped text, which vanishes while an opacity animation runs.
export default function Count({ value, className }: { value: number; className?: string }) {
  return <span className={`demo-settle ${className ?? ''}`}>{value}</span>;
}
