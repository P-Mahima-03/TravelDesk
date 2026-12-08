export default function CalculatorForm({values,onChange,onCalculate}) {
 return <form onSubmit={e=>{e.preventDefault();onCalculate();}}>
 <label>Home currency amount<input type="number" step="any" required value={values.a} onChange={e=>onChange({...values,a:e.target.value})}/></label>
 <label>Destination units per home unit<input type="number" step="any" required value={values.b} onChange={e=>onChange({...values,b:e.target.value})}/></label>
 <button type="submit">Calculate</button></form>;
}
