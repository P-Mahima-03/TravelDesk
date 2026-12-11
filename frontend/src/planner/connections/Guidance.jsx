export default function Guidance({ result }) {
  return <aside><h3>Planning notes</h3><p>{result.margin < 0 ? 'The connection is short by ' + Math.abs(result.margin) + ' minutes.' : result.margin < result.buffer ? 'The connection fits the entered estimates but misses your safety buffer.' : 'The entered estimates leave your requested buffer.'} Confirm actual minimum connection times with your carrier.</p></aside>;
}
