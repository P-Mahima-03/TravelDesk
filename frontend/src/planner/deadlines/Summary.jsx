import {counts} from './model';
export default function Summary({items}) {
  const now=new Date(); const today=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  return <div className="entry-summary"><p>{items.length} total entries</p><div>{counts(items).map(s=><span key={s.status}>{s.status}: {s.count}</span>)}</div><p>{items.filter(i=>i.date && i.date < today && i.status!=='Done').length} overdue tasks</p></div>;
}
