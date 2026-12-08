export const templates={Essentials:['Passport or ID','Travel tickets','Phone charger','Medication','Water bottle'],Beach:['Sunscreen','Swimwear','Beach towel'],Hiking:['Walking shoes','Rain jacket','First aid kit']};
export function missingTemplate(items,names){const existing=new Set(items.map(i=>i.name.toLowerCase()));return names.filter(n=>!existing.has(n.toLowerCase()));}
