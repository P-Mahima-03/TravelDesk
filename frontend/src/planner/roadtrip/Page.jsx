import {useState} from 'react';
import {load,save} from '../storage';
import {calculate} from './model';
import CalculatorForm from './CalculatorForm';
import Results from './Results';
import {download} from './export';
import './tool.css';
export default function Page() {
 const [values,setValues]=useState(()=>load('roadtrip:inputs',{a:'300',b:'15'}));
 const [rows,setRows]=useState([]);
 const [message,setMessage]=useState('');
 function run() {
  try {
   if([values.a,values.b].some(v=>String(v).trim()===''||!Number.isFinite(Number(v)))) throw Error('Enter two valid numbers.');
   const result=calculate(Number(values.a),Number(values.b));
   setRows(result);setMessage(save('roadtrip:inputs',values)?'Estimate calculated.':'Estimate calculated; inputs could not be saved.');
  }catch(error){setRows([]);setMessage(error.message);}
 }
 return <section className="roadtrip-tool"><h2>Road trip fuel estimate</h2><p>Estimate fuel requirements and expenses for a planned drive.</p>
 <CalculatorForm values={values} onChange={v=>{setValues(v);setRows([]);setMessage('');}} onCalculate={run}/>
 <p role="status">{message}</p><Results rows={rows}/>
 {rows.length>0&&<button onClick={()=>download(rows)}>Export estimate CSV</button>}
 </section>;
}
