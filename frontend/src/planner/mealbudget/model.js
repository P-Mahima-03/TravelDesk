export function calculate(v) {
  if (v.included > v.days) throw new Error('Included breakfasts cannot exceed travel days.');
  const breakfast = (v.days - v.included) * v.people * v.breakfast;
  const other = v.days * v.people * (v.lunch + v.dinner + v.snacks);
  const subtotal = breakfast + other;
  const reserve = subtotal * v.reserve / 100;
  const total = subtotal + reserve;
  return { saved: v.included * v.people * v.breakfast, rows: [['Breakfast cost', breakfast], ['Lunch, dinner and snacks', other], ['Contingency', reserve], ['Total food budget', total], ['Per traveller per day', total / v.people / v.days], ['Included breakfast savings', v.included * v.people * v.breakfast]] };
}
