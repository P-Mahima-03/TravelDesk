export default function CalculatorForm({values,onChange,onCalculate}) {
 return <form onSubmit={e=>{e.preventDefault();onCalculate();}}>
 <label>Total trip budget<input type="number" step="any" required value={values.a} onChange={e=>onChange({...values,a:e.target.value})}/></label>
 <label>Number of days<input type="number" step="any" required value={values.b} onChange={e=>onChange({...values,b:e.target.value})}/></label>
 <button type="submit">Calculate</button></form>;
}
