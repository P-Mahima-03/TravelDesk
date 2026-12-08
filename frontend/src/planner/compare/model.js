export function comparison(trips,people){return trips.map(t=>({...t,total:t.price*people,perDay:t.price/t.days}));}
export function validPeople(value){return Number.isInteger(value)&&value>=1&&value<=20;}
