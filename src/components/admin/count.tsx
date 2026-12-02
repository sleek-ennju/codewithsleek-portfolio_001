/**
 * A number that counts up from 0 when the page loads (CSS only: an animated integer custom property drives a
 * counter, so it works in server components). Screen readers get the real number once; the moving one is hidden.
 */
export function Count({ value, delay = 0 }: { value: number; delay?: number }) {
  return (
    <>
      <span className="adm-sr-only">{value}</span>
      <span
        className="adm-count"
        aria-hidden="true"
        style={{ "--to": Math.round(value), "--delay": `${delay}ms` } as React.CSSProperties}
      />
    </>
  );
}
