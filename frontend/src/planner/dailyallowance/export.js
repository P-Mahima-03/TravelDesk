export function download(rows) {
 const escape=value=>'"'+String(value).replaceAll('"','""')+'"';
 const csv=[['Metric','Value'],...rows].map(row=>row.map(escape).join(',')).join('\r\n');
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
 const link=document.createElement('a');link.href=url;link.download='dailyallowance.csv';
 document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
