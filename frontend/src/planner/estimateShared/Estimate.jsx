import { useState } from 'react';
import { load, save } from '../storage';
import './estimate.css';
export default function Estimate({ slug, title, description, fields, calculate, presets, Guidance }) {
  const defaults = Object.fromEntries(fields.map(field => [field.key, String(field.initial)]));
  const [values, setValues] = useState(() => ({ ...defaults, ...load(`${slug}:inputs`, {}) }));
  const [results, setResults] = useState(null);
  const [message, setMessage] = useState('');
  function update(next) {
    setValues(next);
    setResults(null);
    setMessage('');
  }
  function submit(event) {
    event.preventDefault();
    try {
      const parsed = Object.fromEntries(fields.map(field => {
        const raw = String(values[field.key] ?? '').trim();
        const number = Number(raw);
        if (!raw || !Number.isFinite(number) || number < field.min || number > field.max || (field.integer && !Number.isInteger(number))) {
          throw new Error(`Enter a valid ${field.label.toLowerCase()}.`);
        }
        return [field.key, number];
      }));
      setResults(calculate(parsed));
      setMessage(save(`${slug}:inputs`, values) ? 'Estimate calculated and saved locally.' : 'Estimate calculated; local storage unavailable.');
    } catch (error) {
      setResults(null);
      setMessage(error.message);
    }
  }
  return <section className={`estimate-workspace ${slug}`}>
    <h2>{title}</h2><p>{description}</p>
    <div className="estimate-presets" aria-label="Example scenarios">
      {presets.map(preset => <button key={preset.label} type="button" onClick={() => update({...defaults, ...preset.values})}>{preset.label}</button>)}
      <button type="button" onClick={() => update(defaults)}>Reset inputs</button>
    </div>
    <form onSubmit={submit} className="estimate-inputs">
      {fields.map(field => <label key={field.key}>{field.label}
        <input type="number" required min={field.min} max={field.max} step={field.integer ? 1 : 'any'} value={values[field.key]} onChange={event => update({...values, [field.key]: event.target.value})}/>
      </label>)}
      <button type="submit">Calculate estimate</button>
    </form>
    <p role="status">{message}</p>
    {results && <><dl className="estimate-output">{results.rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{typeof value === 'number' ? new Intl.NumberFormat(undefined, {maximumFractionDigits: 2}).format(value) : value}</dd></div>)}</dl><Guidance result={results}/></>}
    <small>Personal planning estimates only. No provider rates or availability are fetched. Use one consistent currency for all monetary inputs.</small>
  </section>;
}
