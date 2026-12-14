// Strict numeric CSV for columns without quoting or missing observations.
module.exports=function parse(text){
 const [head,...rows]=text.trim().split(/\r?\n/);
 const cols=head.split(',');
 if(cols.some(k=>!/^\w+$/.test(k))||new Set(cols).size!==cols.length)throw Error('Invalid columns');
 const out=Object.fromEntries(cols.map(x=>[x,[]]));
 for(const line of rows){
  const cells=line.split(',');
  if(cells.length!==cols.length||cells.some(c=>!c.trim()||!Number.isFinite(+c)))throw Error('Invalid numeric row');
  cols.forEach((k,i)=>out[k].push(+cells[i]))
 }
 return out
}
