export default function Guidance({ result }) {
  return <aside><h3>Planning notes</h3><p>Included breakfasts reduce the estimated cost by {result.saved.toFixed(2)}. Check whether hotel breakfasts cover every traveller before counting the saving.</p></aside>;
}
