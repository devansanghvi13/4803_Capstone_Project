// Anything we don't know yet shows as TBD. The note (visible on hover) records
// what still needs an answer, so nothing on a legal page reads as a finished claim.
export default function TBD({ note }: { note: string }) {
  return (
    <mark className="todo" title={`To confirm: ${note}`}>
      TBD
    </mark>
  );
}
