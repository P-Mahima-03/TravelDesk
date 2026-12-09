export default function Guidance({ result }) {
  return <aside><h3>Planning notes</h3><p>{result.gap > 0 ? 'Plan B has lower modeled out-of-pocket costs.' : result.gap < 0 ? 'Plan A has lower modeled out-of-pocket costs.' : 'Modeled costs are equal.'}</p><p>Assumes both policies cover the same eligible amounts in full above the excess. Does not compare coverage limits, exclusions or eligibility.</p></aside>;
}
