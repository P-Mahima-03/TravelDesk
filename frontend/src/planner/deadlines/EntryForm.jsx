import {useState} from 'react';
import {fields, statuses, validate} from './model';
export default function EntryForm({onSave, initial, onCancel}) {
  const [values,setValues]=useState(initial || {});
  const [error,setError]=useState('');
  function submit(event) {
    event.preventDefault();
    const message=validate(values);
    setError(message);
    if(message) return;
    const clean=Object.fromEntries(fields.map(field=>[field.key,String(values[field.key] ?? '').trim()]));
    onSave({...clean,status:values.status || statuses[0]});
    setValues({});
  }
  return <form onSubmit={submit} className="entry-form">
    {fields.map(field=><label key={field.key}>{field.label}
      {field.type==='textarea'?<textarea required={field.required} maxLength={2000} value={values[field.key] || ''} onChange={e=>setValues({...values,[field.key]:e.target.value})}/>:<input type={field.type} required={field.required} min={field.type==='number'?0:undefined} step={field.type==='number'?'0.01':undefined} value={values[field.key] || ''} onChange={e=>setValues({...values,[field.key]:e.target.value})}/>}
    </label>)}
    <label>Status<select value={values.status || statuses[0]} onChange={e=>setValues({...values,status:e.target.value})}>{statuses.map(s=><option key={s}>{s}</option>)}</select></label>
    <button type="submit">{initial?'Save changes':'Add entry'}</button>{initial && <button type="button" onClick={onCancel}>Cancel</button>}
    {error && <p role="alert">{error}</p>}
  </form>;
}
