export const fields = [
  {
    "key": "weight",
    "label": "Total baggage weight (kg)",
    "type": "number",
    "initial": "23"
  },
  {
    "key": "allowance",
    "label": "Included weight (kg)",
    "type": "number",
    "initial": "20"
  },
  {
    "key": "rate",
    "label": "Excess charge per kg",
    "type": "number",
    "initial": "12"
  },
  {
    "key": "bags",
    "label": "Number of bags",
    "type": "number",
    "initial": "1"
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
 if(v.bags<1||!Number.isInteger(v.bags))throw Error("Check the permitted input ranges.");
 const excess=Math.max(0,v.weight-v.allowance*v.bags);
 return [['Included weight (kg)',v.allowance*v.bags],['Excess weight (kg)',excess],['Estimated extra charge',excess*v.rate],['Average weight per bag (kg)',v.weight/v.bags]];
}
