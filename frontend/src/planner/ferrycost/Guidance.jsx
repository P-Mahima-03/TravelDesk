export default function Guidance({ result }) {
  return <aside><h3>Planning notes</h3><p>{result.gap < 0 ? 'The ferry estimate exceeds your budget.' : 'The estimated crossing fits your budget.'}</p><p>Check whether fares include port fees and whether vehicle charges apply to each crossing.</p></aside>;
}
