export function calculate(v) {
  const demand = v.days * v.people * v.items;
  const needed = Math.max(0, demand - v.packed);
  const loads = Math.ceil(needed / v.capacity);
  const self = loads * (v.wash + v.dry);
  const hotel = needed * v.hotel;
  return { gap: hotel - self, rows: [['Clothing uses', demand], ['Items requiring washing', needed], ['Estimated wash loads', loads], ['Self-service cost', self], ['Hotel laundry cost', hotel], ['Cost difference', Math.abs(hotel - self)]] };
}
