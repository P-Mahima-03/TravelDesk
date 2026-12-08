import {useState} from 'react';
import {load,save,id} from '../storage';
import {visibleItems,statuses} from './model';
import EntryForm from './EntryForm';
import EntryList from './EntryList';
import Summary from './Summary';
import './tool.css';
export default function Page() {
  const [items,setItems]=useState(()=>{const stored=load('companions',[]);return Array.isArray(stored)?stored:[];});
  const [editing,setEditing]=useState(null);
  const [query,setQuery]=useState('');
  const [status,setStatus]=useState('');
  const [error,setError]=useState('');
  function update(next) {setItems(next);setError(save('companions',next)?'':'Unable to save to this browser.');}
  function submit(values) {
    update(editing?items.map(item=>item.id===editing.id?{...values,id:item.id}:item):[...items,{...values,id:id()}]);
    setEditing(null);
  }
  return <section className="companions-tool"><h2>Travel companions</h2><p>Keep a local roster and coordinate responsibilities. Avoid entering sensitive personal details.</p>
    <Summary items={items}/>
    <EntryForm key={editing?.id || 'new'} initial={editing} onSave={submit} onCancel={()=>setEditing(null)}/>
    <div className="entry-filters"><label>Search<input value={query} onChange={e=>setQuery(e.target.value)}/></label><label>Filter by status<select value={status} onChange={e=>setStatus(e.target.value)}><option value="">All</option>{statuses.map(s=><option key={s}>{s}</option>)}</select></label></div>
    <EntryList items={visibleItems(items,query,status)} onEdit={setEditing} onRemove={key=>{update(items.filter(i=>i.id!==key));if(editing?.id===key)setEditing(null);}} onStatus={(key,status)=>{update(items.map(i=>i.id===key?{...i,status}:i));if(editing?.id===key)setEditing(null);}}/>
    <p role="status">{error}</p>
  </section>;
}
