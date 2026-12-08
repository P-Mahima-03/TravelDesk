export const categories = ['Transport','Accommodation','Food','Activities','Insurance','Other'];
export function totals(items, limit) {
 const planned = items.reduce((sum,item)=>sum+item.amount,0);
 const paid = items.filter(item=>item.paid).reduce((sum,item)=>sum+item.amount,0);
 return {planned,paid,remaining:limit-planned};
}
export function validAmount(value) { return value.trim() !== '' && Number.isFinite(Number(value)) && Number(value)>0; }
