export const catalog = [
  {id:'bali', name:'Tropical Bali Escape', destination:'Bali', country:'Indonesia', days:5, price:599, type:'Beach'},
  {id:'greece', name:'Greek Island Discovery', destination:'Santorini', country:'Greece', days:7, price:899, type:'Culture'},
  {id:'swiss', name:'Swiss Mountain Adventure', destination:'Swiss Alps', country:'Switzerland', days:6, price:1099, type:'Adventure'},
];
export function searchTrips(query, ceiling, type) {
  const term = query.trim().toLowerCase();
  return catalog.filter(t => `${t.name} ${t.destination} ${t.country}`.toLowerCase().includes(term)
    && (!ceiling || t.price <= Number(ceiling)) && (!type || t.type === type));
}
