"use strict";
(function(root){
function analyze(input){
 return inspectJournal(input).summary;
}
function inspectJournal(input){
 if(typeof input!=="string"||input.length>1048576)throw Error("Journal exceeds the 1 MB text limit.");
 const lines=input.split(/\r?\n/).map((line,i)=>({line,n:i+1})).filter(x=>x.line.trim());
 if(!lines.length||lines.length>500)throw Error("Enter 1–500 rows.");
 const width=lines[0].line.split("\t").length;
 if(width!==3&&width!==4)throw Error("Use 3 columns (Account, Debit, Credit) or 4 (Entry ID, Account, Debit, Credit).");
 const cents=(s,n)=>{s=s.trim();if(!s)return 0;if(!/^\d{1,10}(?:\.\d{1,2})?$/.test(s))throw Error("Row "+n+": enter a non-negative amount with up to two decimal places.");const [a,b=""]=s.split(".");return Number(a)*100+Number((b+"00").slice(0,2));};
 let debit=0,credit=0;const exceptions=[],rows=[],seen=new Map(),groups=new Map();
 const flag=(code,severity,row,id,account,relatedRow,note)=>exceptions.push({code,severity,row,id,account,relatedRow,note});
 for(const {line,n} of lines){
  const p=line.split("\t");if(p.length!==width)throw Error("Row "+n+": inconsistent column count.");
  const id=width===4?p.shift().trim():null;
  if(width===4&&!id)throw Error("Row "+n+": missing entry ID.");
  const name=p[0].trim();if(!name)throw Error("Row "+n+": missing account.");
  if(name.length>200||(id!==null&&id.length>200)||/[\u0000-\u001f\u007f]/.test(name+(id||"")))throw Error("Row "+n+": invalid or overlong account / entry identifier.");
  const d=cents(p[1],n),c=cents(p[2],n);debit+=d;credit+=c;rows.push({row:n,id,account:name,debit:d,credit:c});
  const key=JSON.stringify([id,name.toLowerCase(),d,c]);if(seen.has(key))flag("J02","Review",n,id,name,seen.get(key),"Row "+n+": possible duplicate line.");else seen.set(key,n);
  if(d&&c)flag("J03","Review",n,id,name,null,"Row "+n+": both debit and credit are populated.");
  if(!d&&!c)flag("J04","Review",n,id,name,null,"Row "+n+": zero-value line.");
  if(id!==null){const g=groups.get(id)||{id,debit:0,credit:0,firstRow:n,rows:[]};g.debit+=d;g.credit+=c;g.rows.push(n);groups.set(id,g);}
 }
 const entries=Array.from(groups.values(),g=>({...g,difference:g.debit-g.credit}));
 const unbalanced=entries.filter(g=>g.difference!==0);
 for(const g of unbalanced)flag("J01","High",g.firstRow,g.id,null,null,"Entry starting on row "+g.firstRow+": debit and credit do not balance.");
 const notes=exceptions.map(e=>e.note);
 return {rows,entries,exceptions,summary:{count:lines.length,debit,credit,difference:debit-credit,notes,grouped:width===4,entryCount:entries.length,unbalancedCount:unbalanced.length}};
}
function accountSummary(input){
 const accounts=new Map();
 for(const line of inspectJournal(input).rows){
  const row=accounts.get(line.account)||{name:line.account,debit:0,credit:0,count:0};
  row.debit+=line.debit;row.credit+=line.credit;row.count++;accounts.set(line.account,row);
 }
 return Array.from(accounts.values(),row=>({...row,netDebit:Math.max(0,row.debit-row.credit),netCredit:Math.max(0,row.credit-row.debit)})).sort((a,b)=>a.name.localeCompare(b.name));
}
function workingPaper(journal,opening,metadata,decisions,createdAt){
 const inspected=inspectJournal(journal), s=inspected.summary;
 const trial=opening.trim()?trialBalance(journal,opening):null;
 const controls=[
  ["Batch balance",s.difference===0?"Pass":"Exception"],
  ["Individual entry balance",!s.grouped?"Not performed":s.unbalancedCount?"Exception":"Pass"],
  ["Journal flags",s.notes.length?"Review required":"No flags"],
  ["Opening balance",!trial?"Not performed":trial.openingDifference?"Exception":"Pass"],
  ["Closing balance",!trial?"Not performed":trial.closingDifference?"Exception":"Pass"]
 ];
 const rows=[["Report reference",metadata.reference||""],["Period end",metadata.period||""],["Prepared by (self-reported)",metadata.preparer||""],["Exported at (device UTC)",createdAt],["Tool version","0.5"],["Journal rows",s.count],["Scope","Review of supplied data only; no assurance"]];
 return {metadata:rows,controls,exceptions:inspected.exceptions.map((e,i)=>({...e,disposition:decisions[i]?.disposition||"Open",comment:decisions[i]?.comment||""})),summary:s};
}
function workpaperCsv(paper){
 const rows=[...paper.metadata,[],["Control","Result"],...paper.controls,[],["Rule","Priority","Source row","Entry ID","Account","Related row","Exception","Disposition","Reviewer comment"],...paper.exceptions.map(e=>[e.code,e.severity,e.row,e.id||"",e.account||"",e.relatedRow||"",e.note,e.disposition,e.comment])];
 return reportCsv(["Ledger Lab workpaper",""],rows);
}
function summaryCsv(rows){
 const cell=value=>'"'+String(value).replace(/"/g,'""')+'"';
 const safeName=name=>/^[\s\u0000-\u001f]*[=+\-@＝＋－＠]/u.test(name)?"'"+name:name;
 const amount=cents=>(cents/100).toFixed(2);
 return ["Account,Rows,Debit movement,Credit movement,Net debit movement,Net credit movement",...rows.map(row=>[cell(safeName(row.name)),row.count,amount(row.debit),amount(row.credit),amount(row.netDebit),amount(row.netCredit)].join(","))].join("\r\n")+"\r\n";
}
function trialBalance(journal, opening){
 const movements=accountSummary(journal);
 if(typeof opening!=="string"||opening.length>1048576)throw Error("Opening balance text exceeds the size limit.");
 const lines=opening.split(/\r?\n/).map((s,i)=>({s,n:i+1})).filter(x=>x.s.trim());
 if(!lines.length||lines.length>500)throw Error("Opening balances: enter 1–500 account rows, including explicit zero balances if applicable.");
 const accounts=new Map();
 const parse=(s,n)=>{s=s.trim();if(!s)return 0;if(!/^\d{1,10}(?:\.\d{1,2})?$/.test(s))throw Error("Opening row "+n+": invalid amount.");const [a,b=""]=s.split(".");return Number(a)*100+Number((b+"00").slice(0,2));};
 for(const {s,n} of lines){
  const p=s.split("\t");if(p.length!==3||!p[0].trim())throw Error("Opening row "+n+": expected account, debit, credit.");
  const name=p[0].trim();if(name.length>200||/[\u0000-\u001f\u007f]/.test(name))throw Error("Opening row "+n+": invalid or overlong account.");if(accounts.has(name))throw Error("Opening row "+n+": duplicate account name.");
  const openDebit=parse(p[1],n),openCredit=parse(p[2],n);
  if(openDebit&&openCredit)throw Error("Opening row "+n+": use one balance side only.");
  accounts.set(name,{name,openDebit,openCredit,debit:0,credit:0});
 }
 for(const m of movements){
  const row=accounts.get(m.name)||{name:m.name,openDebit:0,openCredit:0,debit:0,credit:0};
  row.debit=m.debit;row.credit=m.credit;accounts.set(m.name,row);
 }
 const rows=Array.from(accounts.values(),row=>{
  const net=row.openDebit-row.openCredit+row.debit-row.credit;
  return {...row,closeDebit:Math.max(net,0),closeCredit:Math.max(-net,0)};
 }).sort((a,b)=>a.name.localeCompare(b.name));
 const keys=["openDebit","openCredit","debit","credit","closeDebit","closeCredit"];
 const totals=Object.fromEntries(keys.map(k=>[k,rows.reduce((sum,row)=>sum+row[k],0)]));
 return {rows,totals,openingDifference:totals.openDebit-totals.openCredit,closingDifference:totals.closeDebit-totals.closeCredit};
}
function reportCsv(headers, rows){
 const cell=v=>'"'+String(v).replace(/"/g,'""')+'"';
 const safe=v=>/^[\s\u0000-\u001f]*[=+\-@＝＋－＠]/u.test(v)?"'"+v:v;
 return [headers.map(cell).join(","),...rows.map(row=>row.map(v=>cell(typeof v==="string"?safe(v):v)).join(","))].join("\r\n")+"\r\n";
}
function trialCsv(report){
 const keys=["openDebit","openCredit","debit","credit","closeDebit","closeCredit"];
 return reportCsv(["Account","Opening debit","Opening credit","Period debit","Period credit","Closing debit","Closing credit"],[...report.rows.map(row=>[row.name,...keys.map(k=>(row[k]/100).toFixed(2))]),["Total",...keys.map(k=>(report.totals[k]/100).toFixed(2))]]);
}

const api=Object.freeze({analyze,inspectJournal,accountSummary,summaryCsv,trialBalance,reportCsv,trialCsv,workingPaper,workpaperCsv});
if(typeof module==='object'&&module.exports)module.exports=api;else root.LedgerEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
