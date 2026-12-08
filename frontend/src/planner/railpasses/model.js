export const fields = [
  {
    "key": "rides",
    "label": "Number of journeys",
    "type": "number",
    "initial": "5"
  },
  {
    "key": "ticket",
    "label": "Average ticket cost",
    "type": "number",
    "initial": "35"
  },
  {
    "key": "pass",
    "label": "Rail pass price",
    "type": "number",
    "initial": "140"
  },
  {
    "key": "fees",
    "label": "Reservation fee per journey",
    "type": "number",
    "initial": "5"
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
 if(v.rides<1||!Number.isInteger(v.rides))throw Error("Check the permitted input ranges.");
 const tickets=v.rides*v.ticket;const pass=v.pass+v.rides*v.fees;
 return [['Individual tickets',tickets],['Rail pass including fees',pass],['Difference',Math.abs(tickets-pass)],['Lower estimated cost',tickets===pass?'Equal':tickets<pass?'Individual tickets':'Rail pass']];
}
