export function calculate(v) {
  const excess = Math.max(0, v.distance - v.days * v.included);
  const base = v.days * v.rate;
  const protection = v.days * v.insurance;
  const total = base + protection + excess * v.extra + v.fee;
  return { difference: v.budget - total, rows: [['Base rental', base], ['Protection charges', protection], ['Excess distance (km)', excess], ['Excess distance charge', excess * v.extra], ['Estimated non-refundable cost', total], ['Cash required with deposit', total + v.deposit], ['Budget remaining', v.budget - total]] };
}
