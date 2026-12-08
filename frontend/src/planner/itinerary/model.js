export function ordered(items) {return [...items].sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));}
export function groupDays(items) {return ordered(items).reduce((groups,item)=>{(groups[item.date]??=[]).push(item);return groups;},{});}
