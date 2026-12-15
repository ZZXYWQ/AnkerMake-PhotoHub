const path=require('node:path'), fs=require('node:fs');
const folder=__dirname;
const read=file=>fs.readFileSync(path.join(folder,file),'utf8').replace(/^\uFEFF/,'');
function compile(){
  const dictionary=new Map();
  const placeholders=text=>(text.match(/\{\d+\}/g)||[]).sort().join(',');
  for (const name of ['base','editor','relief','ink','extra']) {
    const rows=JSON.parse(read(name+'.json'));
    for(const [i,row] of rows.entries()){
      if(!Array.isArray(row)||row.length!==13||row.some(s=>typeof s!=='string'||!s.trim()))
        throw Error(name+' row '+(i+1)+' must contain 13 non-empty strings: '+JSON.stringify(row[0]));
      if(row.some(s=>placeholders(s)!==placeholders(row[0])))throw Error(name+' placeholder mismatch: '+row[0]);
      if(!dictionary.has(row[0])) dictionary.set(row[0],row);
    }
  }
  return read('ui.js').trimEnd().concat('\n').replace('__PHRASES__',()=>JSON.stringify([...dictionary.values()])).replace('__LANGUAGE_CSS__',()=>JSON.stringify(read('layout.css').replace(/\r\n/g,'\n')));
}
module.exports={compile};
