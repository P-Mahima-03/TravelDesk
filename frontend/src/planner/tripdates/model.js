export const fields = [
  {
    "key": "start",
    "label": "Arrival date",
    "type": "date",
    "initial": ""
  },
  {
    "key": "end",
    "label": "Departure date",
    "type": "date",
    "initial": ""
  },
  {
    "key": "arrival",
    "label": "Arrival day usable hours",
    "type": "number",
    "initial": "4"
  },
  {
    "key": "departure",
    "label": "Departure day usable hours",
    "type": "number",
    "initial": "3"
  },
  {
    "key": "daily",
    "label": "Full day usable hours",
    "type": "number",
    "initial": "8"
  }
];
export function calculate(raw) {
 const v={};
 for(const field of fields){
  const input=String(raw[field.key]??'').trim();
  if(!input) throw Error(`Enter ${field.label.toLowerCase()}.`);
  v[field.key]=field.type==='number'?Number(input):input;
  if(field.type==='number'&&(!Number.isFinite(v[field.key])||v[field.key]<0))throw Error(`Invalid ${field.label.toLowerCase()}.`);
 }
 if(v.arrival>24||v.departure>24||v.daily>24)throw Error("Check the permitted input ranges.");
 const a=Date.parse(v.start),b=Date.parse(v.end);if(!Number.isFinite(a)||!Number.isFinite(b)||b<a)throw Error('Choose dates in chronological order.');
 const nights=(b-a)/86400000;const full=Math.max(0,nights-1);
 return [['Nights',nights],['Calendar days',nights+1],['Full days',full],['Estimated usable hours',nights===0?Math.min(24,v.arrival+v.departure):full*v.daily+v.arrival+v.departure]];
}
