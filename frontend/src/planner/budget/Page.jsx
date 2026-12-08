import { useState } from 'react';
import {load,save,id} from '../storage';
import ExpenseForm from './ExpenseForm';import ExpenseList from './ExpenseList';import Summary from './Summary';import './budget.css';
export default function Budget(){
 const [data,setData]=useState(()=>load('budget',{limit:1000,items:[]}));const [error,setError]=useState('');
 function update(next){setData(next);setError(save('budget',next)?'':'Changes could not be saved to this browser.');}
 return <section className="budget-tool"><h2>Trip budget</h2><p>Personal estimates in USD, saved on this device.</p><label>Budget limit <input type="number" min="0" value={data.limit} onChange={e=>update({...data,limit:Math.max(0,Number(e.target.value))})}/></label><Summary items={data.items} limit={data.limit}/><ExpenseForm onAdd={item=>update({...data,items:[...data.items,{...item,id:id()}]})}/><ExpenseList items={data.items} onToggle={key=>update({...data,items:data.items.map(i=>i.id===key?{...i,paid:!i.paid}:i)})} onRemove={key=>update({...data,items:data.items.filter(i=>i.id!==key)})}/><p role="status">{error}</p></section>;
}
