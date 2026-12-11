export default function Guidance({ result }) {
  return <aside><h3>Planning notes</h3><p>{result.gap > 0 ? 'The fixed-rate option is cheaper.' : result.gap < 0 ? 'The hourly option is cheaper.' : 'Both options cost the same.'}</p><p>Each visit is assumed to fall within one billing day; overnight rules may differ.</p></aside>;
}
