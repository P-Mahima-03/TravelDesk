import {counts} from './model';
export default function Summary({items}) {
  
  return <div className="entry-summary"><p>{items.length} total entries</p><div>{counts(items).map(s=><span key={s.status}>{s.status}: {s.count}</span>)}</div><p>{items.reduce((sum,i)=>sum+String(i.note||'').trim().split(/\s+/).filter(Boolean).length,0)} words recorded</p></div>;
}
