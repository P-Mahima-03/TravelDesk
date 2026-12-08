import {fields} from './model';
export default function InputForm({values,onChange,onSubmit}) {
 return <form onSubmit={e=>{e.preventDefault();onSubmit();}} className="estimate-form">
 {fields.map(f=><label key={f.key}>{f.label}<input required type={f.type} min={f.type==='number'?0:undefined} step={f.type==='number'?'any':undefined} value={values[f.key]??''} onChange={e=>onChange({...values,[f.key]:e.target.value})}/></label>)}
 <button type="submit">Calculate</button></form>;
}
