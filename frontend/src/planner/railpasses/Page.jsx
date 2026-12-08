import {useState} from 'react';
import {load,save} from '../storage';
import {fields,calculate} from './model';
import InputForm from './InputForm';
import Results from './Results';
import {download} from './export';
import './tool.css';
const defaults=Object.fromEntries(fields.map(f=>[f.key,f.initial]));
export default function Page(){
 const [values,setValues]=useState(()=>load('railpasses:inputs',defaults));
 const [rows,setRows]=useState([]);
 const [message,setMessage]=useState('');
 function run(){try{setRows(calculate(values));setMessage(save('railpasses:inputs',values)?'Estimate ready.':'Estimate ready; local saving unavailable.');}catch(error){setRows([]);setMessage(error.message);}}
 return <section className="railpasses-tool"><h2>Rail pass comparison</h2><p>Compare a rail pass with individual ticket purchases.</p>
 <InputForm values={values} onChange={v=>{setValues(v);setRows([]);setMessage('');}} onSubmit={run}/>
 <p role="status">{message}</p><Results rows={rows}/>
 {rows.length>0&&<button onClick={()=>download(rows)}>Export estimate CSV</button>}
 <p>Planning estimates only. Enter your own provider prices and allowances where applicable.</p></section>;
}
