import {counts} from './model';
export default function Summary({items}) {
  
  return <div className="entry-summary"><p>{items.length} total entries</p><div>{counts(items).map(s=><span key={s.status}>{s.status}: {s.count}</span>)}</div><p>{items.filter(i=>i.status==='Joining').length} confirmed companions</p></div>;
}
