export default function CalculatorForm({values,onChange,onCalculate}) {
 return <form onSubmit={e=>{e.preventDefault();onCalculate();}}>
 <label>Number of nights<input type="number" step="any" required value={values.a} onChange={e=>onChange({...values,a:e.target.value})}/></label>
 <label>Nightly room rate<input type="number" step="any" required value={values.b} onChange={e=>onChange({...values,b:e.target.value})}/></label>
 <button type="submit">Calculate</button></form>;
}
