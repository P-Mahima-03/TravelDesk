function cell(value){const text=String(value);return '"'+text.replaceAll('"','""')+'"';}
export function download(rows){
 const csv=[['Metric','Estimate'],...rows].map(row=>row.map(cell).join(',')).join('\r\n');
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='railpasses-estimate.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
