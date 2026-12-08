export default function Results({rows}) {
 if(!rows.length)return null;
 return <dl className="estimate-results">{rows.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{typeof value==='number'?new Intl.NumberFormat(undefined,{maximumFractionDigits:2}).format(value):value}</dd></div>)}</dl>;
}
