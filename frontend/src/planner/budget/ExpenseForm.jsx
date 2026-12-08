import { useState } from 'react';
import { categories, validAmount } from './model';
export default function ExpenseForm({onAdd}) {
 const [name,setName]=useState(''); const [amount,setAmount]=useState(''); const [category,setCategory]=useState(categories[0]);
 return <form onSubmit={e=>{e.preventDefault();if(!name.trim()||!validAmount(amount))return;onAdd({name:name.trim(),amount:Number(amount),category,paid:false});setName('');setAmount('');}}>
 <label>Expense <input required maxLength={80} value={name} onChange={e=>setName(e.target.value)}/></label>
 <label>USD <input required type="number" min="0.01" step="0.01" value={amount} onChange={e=>setAmount(e.target.value)}/></label>
 <label>Category <select value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label><button>Add expense</button></form>;
}
