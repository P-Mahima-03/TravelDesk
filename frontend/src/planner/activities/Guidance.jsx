export default function Guidance({ result }) {
  return <aside><h3>Planning notes</h3><p>{result.planned > result.capacity ? 'Some activities may need rescheduling.' : 'The activities fit the average daily window.'} Individual opening hours and uneven travel times can still cause conflicts.</p></aside>;
}
