import {fields,statuses} from './model';
export default function EntryList({items,onEdit,onRemove,onStatus}) {
  if(!items.length) return <p>No matching entries.</p>;
  return <div className="entry-list">{items.map(item=><article key={item.id}>
    <h3>{item.title}</h3>
    <dl>{fields.filter(f=>f.key!=='title' && item[f.key]).map(f=><div key={f.key}><dt>{f.label}</dt><dd>{item[f.key]}</dd></div>)}</dl>
    {item.date && item.date < new Date().toLocaleDateString("en-CA") && item.status !== "Done" && <strong>Overdue</strong>}
    <label>Status<select value={item.status} onChange={e=>onStatus(item.id,e.target.value)}>{statuses.map(s=><option key={s}>{s}</option>)}</select></label>
    <div className="entry-actions"><button onClick={()=>onEdit(item)}>Edit</button><button onClick={()=>{if(window.confirm('Remove this entry?')) onRemove(item.id);}}>Remove</button></div>
  </article>)}</div>;
}
