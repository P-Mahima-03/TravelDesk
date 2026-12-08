export const fields = [
  {
    "key": "days",
    "label": "Travel days",
    "type": "number",
    "initial": "7"
  },
  {
    "key": "daily",
    "label": "Daily data use (GB)",
    "type": "number",
    "initial": "1"
  },
  {
    "key": "extra",
    "label": "Reserve percentage",
    "type": "number",
    "initial": "20"
  },
  {
    "key": "bundle",
    "label": "Data per bundle (GB)",
    "type": "number",
    "initial": "5"
  },
  {
    "key": "price",
    "label": "Bundle price",
    "type": "number",
    "initial": "10"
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
 if(v.days<1||!Number.isInteger(v.days)||v.bundle<=0)throw Error("Check the permitted input ranges.");
 const need=v.days*v.daily*(1+v.extra/100);const count=Math.ceil(need/v.bundle);
 return [['Estimated data (GB)',need],['Bundles needed',count],['Total purchased data (GB)',count*v.bundle],['Estimated bundle cost',count*v.price],['Unused data (GB)',count*v.bundle-need]];
}
