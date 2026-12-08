export const fields = [{"key": "title", "label": "Preparation task", "type": "text", "required": true}, {"key": "date", "label": "Due date", "type": "date", "required": true}, {"key": "note", "label": "Details (optional)", "type": "textarea", "required": false}];
export const statuses = ["Pending", "In progress", "Done"];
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
