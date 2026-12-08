import {useState} from 'react';
import {load,save} from '../storage';
import {calculate} from './model';
import CalculatorForm from './CalculatorForm';
import Results from './Results';
import {download} from './export';
import './tool.css';
export default function Page() {
 const [values,setValues]=useState(()=>load('currencyplan:inputs',{a:'100',b:'0.85'}));
 const [rows,setRows]=useState([]);
 const [message,setMessage]=useState('');
 function run() {
  try {
   if([values.a,values.b].some(v=>String(v).trim()===''||!Number.isFinite(Number(v)))) throw Error('Enter two valid numbers.');
   const result=calculate(Number(values.a),Number(values.b));
   setRows(result);setMessage(save('currencyplan:inputs',values)?'Estimate calculated.':'Estimate calculated; inputs could not be saved.');
  }catch(error){setRows([]);setMessage(error.message);}
 }
 return <section className="currencyplan-tool"><h2>Currency planning calculator</h2><p>Use your own exchange rate; no live rates are retrieved.</p>
 <CalculatorForm values={values} onChange={v=>{setValues(v);setRows([]);setMessage('');}} onCalculate={run}/>
 <p role="status">{message}</p><Results rows={rows}/>
 {rows.length>0&&<button onClick={()=>download(rows)}>Export estimate CSV</button>}
 </section>;
}
