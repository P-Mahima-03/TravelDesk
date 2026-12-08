import {catalog} from '../catalog';
export default function TripPicker({selected,onToggle}){return <fieldset><legend>Choose packages to compare</legend>{catalog.map(t=><label key={t.id}><input type="checkbox" checked={selected.includes(t.id)} onChange={()=>onToggle(t.id)}/> {t.name}</label>)}</fieldset>;}
