export const fields = [{"key": "title", "label": "Display name", "type": "text", "required": true}, {"key": "role", "label": "Trip responsibility", "type": "text", "required": true}, {"key": "note", "label": "Dietary or accessibility notes (optional)", "type": "text", "required": false}];
export const statuses = ["Invited", "Joining", "Unavailable"];
export function validate(values) {
  for (const field of fields) {
    const value = String(values[field.key] ?? '').trim();
    if (field.required && !value) return `${field.label} is required.`;
    if (value && field.type === 'number' && (!Number.isFinite(Number(value)) || Number(value) < 0)) return 'Enter a valid non-negative cost.';
    if (value.length > 2000) return 'Please shorten your entry.';
  }
  return '';
}
export function visibleItems(items, query, status) {
  const term = query.trim().toLowerCase();
  return items.filter(item => (!status || item.status === status) && fields.some(field => String(item[field.key] ?? '').toLowerCase().includes(term)));
}
export function counts(items) {
  return statuses.map(status => ({status, count: items.filter(item => item.status === status).length}));
}
