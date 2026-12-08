export const fields = [
  {
    "key": "flight",
    "label": "Flight departure (local time)",
    "type": "datetime-local",
    "initial": ""
  },
  {
    "key": "checkin",
    "label": "Airport arrival buffer (minutes)",
    "type": "number",
    "initial": "120"
  },
  {
    "key": "drive",
    "label": "Travel time (minutes)",
    "type": "number",
    "initial": "45"
  },
  {
    "key": "traffic",
    "label": "Extra traffic buffer (minutes)",
    "type": "number",
    "initial": "20"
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
 if(false)throw Error("Check the permitted input ranges.");
 const flight=new Date(v.flight); if(!Number.isFinite(flight.getTime())) throw Error('Choose a valid flight date and time.');
 const arrive=new Date(flight.getTime()-v.checkin*60000);
 const leave=new Date(arrive.getTime()-(v.drive+v.traffic)*60000);
 return [['Leave accommodation',leave.toLocaleString()],['Arrive at airport',arrive.toLocaleString()],['Total lead time (minutes)',v.checkin+v.drive+v.traffic]];
}
