export function calculate(v) {
  const passengers = v.people * v.fare * v.crossings;
  const extras = (v.vehicle + v.cabin) * v.crossings;
  const total = passengers + extras + v.fee;
  return { gap: v.limit - total, rows: [['Passenger fares', passengers], ['Vehicle and cabin', extras], ['Total ferry cost', total], ['Cost per passenger', total / v.people], ['Budget remaining', v.limit - total]] };
}
