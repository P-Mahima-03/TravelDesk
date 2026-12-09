export default function Guidance({ result }) {
  return <aside><h3>Planning notes</h3><p>{result.gap > 0 ? 'The bundle costs less for these visits.' : result.gap < 0 ? 'Individual tickets cost less.' : 'Both options cost the same.'}</p><p>Assumes every selected attraction is included and the same admission categories apply.</p></aside>;
}
