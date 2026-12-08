export default function Results({rows}) {
 if(!rows.length)return <p>Enter values to calculate an estimate.</p>;
 return <dl>{rows.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}
