import {counts} from './model';
export default function Summary({items}) {
  
  return <div className="entry-summary"><p>{items.length} total entries</p><div>{counts(items).map(s=><span key={s.status}>{s.status}: {s.count}</span>)}</div><p>Confirmed costs: USD {items.filter(i=>i.status==='Confirmed').reduce((sum,i)=>sum+Number(i.amount||0),0).toFixed(2)}</p></div>;
}
