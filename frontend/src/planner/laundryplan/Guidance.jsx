export default function Guidance({ result }) {
  return <aside><h3>Planning notes</h3><p>{result.gap > 0 ? 'Self-service washing costs less.' : result.gap < 0 ? 'Hotel laundry costs less.' : 'Estimated costs are equal.'}</p><p>This estimates total clothing uses, not the timing of wash cycles. Allow time for drying.</p></aside>;
}
