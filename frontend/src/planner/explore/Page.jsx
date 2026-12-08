import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { searchTrips } from '../catalog';
import { money } from '../storage';
export default function Explore() {
 const [params] = useSearchParams();
 const [query,setQuery] = useState(params.get('q') || '');
 const [budget,setBudget] = useState('');
 const [type,setType] = useState('');
 const [sort,setSort] = useState('price');
 const trips = searchTrips(query,budget,type).sort((a,b)=>sort==='days'?a.days-b.days:a.price-b.price);
 return <section><h2>Explore sample packages</h2><p>Indicative prices per person, not live availability.</p>
 <p>{params.get('date') ? `Preferred departure: ${params.get('date')}` : ''} {params.get('travellers') || ''}</p>
 <label>Destination <input value={query} onChange={e=>setQuery(e.target.value)} /></label>{' '}
 <label>Maximum USD <input type="number" min="0" value={budget} onChange={e=>setBudget(e.target.value)} /></label>{' '}
 <label>Style <select value={type} onChange={e=>setType(e.target.value)}><option value="">All</option>{['Beach','Culture','Adventure'].map(t=><option key={t}>{t}</option>)}</select></label>{' '}
 <label>Sort <select value={sort} onChange={e=>setSort(e.target.value)}><option value="price">Price</option><option value="days">Duration</option></select></label>
 <p role="status">{trips.length} matching trips</p>
 {trips.map(t=><article key={t.id}><h3>{t.name}</h3><p>{t.country} · {t.days} days · {money(t.price)} per person</p></article>)}
 {!trips.length && <button onClick={()=>{setQuery('');setBudget('');setType('');}}>Clear filters</button>}</section>;
}
