import { money } from '../storage';
import { totals } from './model';
export default function Summary({items,limit}) {
 const {planned,paid,remaining}=totals(items,limit);
 return <div className="budget-summary"><p>Planned: <strong>{money(planned)}</strong></p><p>Paid: <strong>{money(paid)}</strong></p><p>{remaining<0?'Over budget':'Budget remaining'}: <strong>{money(Math.abs(remaining))}</strong></p></div>;
}
