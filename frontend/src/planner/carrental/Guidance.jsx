export default function Guidance({ result }) {
  return <aside><h3>Planning notes</h3><p>{result.difference < 0 ? 'The estimated cost exceeds your limit.' : 'The estimated cost fits your limit.'} Fuel, tolls and any damage charges are not included. A refundable deposit still affects cash availability.</p></aside>;
}
