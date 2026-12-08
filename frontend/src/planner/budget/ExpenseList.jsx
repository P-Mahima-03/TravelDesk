import { money } from '../storage';
export default function ExpenseList({items,onToggle,onRemove}) {
 return items.length?<ul>{items.map(i=><li key={i.id}><label><input type="checkbox" checked={i.paid} onChange={()=>onToggle(i.id)}/> Paid</label> {i.name} · {i.category} · {money(i.amount)} <button onClick={()=>onRemove(i.id)} aria-label={`Remove ${i.name}`}>Remove</button></li>)}</ul>:<p>No expenses yet.</p>;
}
