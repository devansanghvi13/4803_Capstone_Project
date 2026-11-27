// The Stocksavvy name. The final dot is its own span so it can take an accent color.
export default function Wordmark({ label }: { label?: string }) {
  return (
    <span className="wordmark" aria-label={label}>
      StockSavvy<span>.</span>
    </span>
  );
}
