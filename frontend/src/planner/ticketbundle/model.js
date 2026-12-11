export function calculate(v) {
  if (v.adults + v.children === 0) throw new Error('Enter at least one traveller.');
  const individual = v.sites * (v.adults * v.adult + v.children * v.child);
  const bundle = v.adults * v.passAdult + v.children * v.passChild + v.fees;
  return { gap: individual - bundle, rows: [['Individual tickets', individual], ['Bundle total', bundle], ['Individual cost per traveller', individual / (v.adults + v.children)], ['Bundle cost per traveller', bundle / (v.adults + v.children)], ['Potential savings', Math.abs(individual - bundle)]] };
}
