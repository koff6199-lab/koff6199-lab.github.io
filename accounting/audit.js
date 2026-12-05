"use strict";
(function(root){
 const engine=typeof module==="object"&&module.exports?require("./engine.js"):root.LedgerEngine;
 const workflow=typeof module==="object"&&module.exports?require("./workflow.js"):root.LedgerWorkflow;
 const HEADERS=Object.freeze(["Entry ID","Posting date","Posted at","Account","Debit","Credit","Prepared by","Vendor","Invoice","Payment ref","Payment amount"]);
 const codes=Object.freeze({A01:"Large entry",A02:"Near period end",A03:"Outside configured hours",A04:"Outside reporting period",A05:"Potential duplicate payment",A06:"Configured account combination",A07:"Unbalanced entry",A08:"Repeated payment reference"});
 const day=86400000;
 function date(s){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||s.slice(0,4)<"1900"||s.slice(0,4)>"9999")throw Error("Use a valid date (YYYY-MM-DD).");
  const n=Date.parse(s+"T00:00:00Z");if(!Number.isFinite(n)||new Date(n).toISOString().slice(0,10)!==s)throw Error("Use a valid calendar date.");return n;
 }
 function amount(s,allowBlank=true){
  if(!s&&allowBlank)return 0;
  if(!/^\d{1,10}(?:\.\d{1,2})?$/.test(s))throw Error("Use non-negative amounts with up to two decimal places.");
  const [a,b=""]=s.split(".");return Number(a)*100+Number((b+"00").slice(0,2));
 }
 function parse(text,format="tsv"){
  if(typeof text!=="string"||text.length>1048576)throw Error("Audit data exceeds the 1 MB text limit.");
  let rows=format==="csv"?workflow.csvRows(text):text.replace(/^\uFEFF/,"").split(/\r?\n/).filter(l=>l.trim()).map(l=>l.split("\t"));
  if(rows[0]?.length===HEADERS.length&&rows[0].every((v,i)=>v.trim().toLowerCase()===HEADERS[i].toLowerCase()))rows.shift();
  if(!rows.length||rows.length>5000)throw Error("Enter 1–5,000 audit data records.");
  const entries=new Map();let totalDebit=0,totalCredit=0;
  for(const [i,raw] of rows.entries()){
   const row=i+1;
   try{
    if(raw.length!==11)throw Error("Expected 11 columns in template order.");
    const p=raw.map(s=>s.trim());
    if(p.some(s=>s.length>200||/[\u0000-\u001f\u007f]/.test(s)))throw Error("Invalid or overlong field.");
    const [id,posting,postedAt,account,dr,cr,preparer,vendor,invoice,paymentRef,payment]=p;
    if(!id||!account)throw Error("Entry ID and account are required.");
    date(posting);
    if(postedAt){if(!/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/.test(postedAt))throw Error("Posted at must be YYYY-MM-DDTHH:MM (source local time).");date(postedAt.slice(0,10));}
    const debit=amount(dr),credit=amount(cr),paymentAmount=payment?amount(payment,false):null;
    if(debit&&credit)throw Error("Use only one amount side per line.");
    totalDebit+=debit;totalCredit+=credit;
    let e=entries.get(id);
    if(!e){e={id,posting,postedAt:"",preparer:"",vendor:"",invoice:"",paymentRef:"",paymentAmount:null,debit:0,credit:0,lines:[]};entries.set(id,e);}
    if(e.posting!==posting)throw Error("Conflicting posting dates for entry "+id+".");
    for(const [key,value] of Object.entries({postedAt,preparer,vendor,invoice,paymentRef,paymentAmount})){
     if(value===""||value===null)continue;
     if(e[key]!==""&&e[key]!==null&&e[key]!==value)throw Error("Conflicting "+key+" for entry "+id+".");
     e[key]=value;
    }
    e.debit+=debit;e.credit+=credit;e.lines.push({row,account,debit,credit});
   }catch(e){throw Error("Data record "+row+": "+e.message);}
  }
  return {entries:[...entries.values()].map(e=>({...e,value:Math.max(e.debit,e.credit),difference:e.debit-e.credit})),rowCount:rows.length,totalDebit,totalCredit};
 }
 function options(raw){
  const start=date(raw.start),end=date(raw.end);if(start>end)throw Error("Period start must precede or equal period end.");
  const threshold=amount(String(raw.threshold),false);if(threshold<=0)throw Error("Large-entry threshold must be positive.");
  const days=Number(raw.days);if(!Number.isInteger(days)||days<1||days>90)throw Error("Period-end window must be 1–90 days.");
  const time=s=>{if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s))throw Error("Use HH:MM for working hours.");return Number(s.slice(0,2))*60+Number(s.slice(3));};
  const from=time(raw.from),to=time(raw.to);if(from>=to)throw Error("Working hours must be a same-day interval.");
  const pairs=String(raw.pairs||"").split(/\r?\n/).filter(l=>l.trim()).map(l=>{const p=l.split("\t").map(s=>s.trim().toLowerCase());if(p.length!==2||!p[0]||!p[1]||p[0]===p[1])throw Error("Account combinations require two different account names separated by a tab.");return p;});
  if(pairs.length>50)throw Error("Use at most 50 account combinations.");
  return {start,end,threshold,days,from,to,pairs};
 }
 function screen(pop,raw){
  const o=options(raw),flags=[],groups=new Map(),refs=new Map();
  const coverage={timestamp:0,payment:0,reference:0,pairRules:o.pairs.length};
  const flag=(code,e,reason,related=[])=>flags.push({code,label:codes[code],id:e.id,date:e.posting,value:e.value,rows:e.lines.map(l=>l.row),reason,related});
  const key=s=>s.trim().toLowerCase();
  for(const e of pop.entries){
   const d=date(e.posting);
   if(e.value>=o.threshold)flag("A01",e,"Entry value (larger of debit/credit total) meets configured threshold.");
   if(d>=o.start&&d<=o.end&&d>=o.end-(o.days-1)*day)flag("A02",e,"Posting date falls within the final "+o.days+" calendar days.");
   if(d<o.start||d>o.end)flag("A04",e,"Posting date falls outside selected period.");
   if(e.difference)flag("A07",e,"Debit and credit totals differ.");
   if(e.postedAt){coverage.timestamp++;const d=date(e.postedAt.slice(0,10)),weekday=new Date(d).getUTCDay(),t=Number(e.postedAt.slice(11,13))*60+Number(e.postedAt.slice(14,16));
    if(weekday===0||weekday===6||t<o.from||t>=o.to)flag("A03",e,"Source-local timestamp is on a weekend or outside configured hours.");
   }
   if(e.paymentRef){coverage.reference++;const k=key(e.paymentRef);const a=refs.get(k)||[];a.push(e);refs.set(k,a);}
   if(e.vendor&&e.invoice&&e.paymentRef&&e.paymentAmount!==null&&e.paymentAmount>0){
    coverage.payment++;const k=JSON.stringify([key(e.vendor),key(e.invoice),e.paymentAmount]);const a=groups.get(k)||[];a.push(e);groups.set(k,a);
   }
   const debit=new Set(e.lines.filter(l=>l.debit>0).map(l=>key(l.account))),credit=new Set(e.lines.filter(l=>l.credit>0).map(l=>key(l.account)));
   const matched=o.pairs.filter(([a,b])=>(debit.has(a)&&credit.has(b))||(debit.has(b)&&credit.has(a)));
   if(matched.length)flag("A06",e,"Opposite-side account names match configured pair(s): "+matched.map(p=>p.join(" / ")).join("; ")+".");
  }
  for(const a of groups.values()){
   if(new Set(a.map(e=>key(e.paymentRef))).size<2)continue;
   const firstByRef=new Map();for(const e of a)if(!firstByRef.has(key(e.paymentRef)))firstByRef.set(key(e.paymentRef),e.id);
   const preview=[...firstByRef.entries()].slice(0,11);
   for(const e of a)flag("A05",e,"Same vendor, invoice and explicit payment amount across "+firstByRef.size+" distinct payment references; related IDs are a preview (up to 10).",preview.filter(([k])=>k!==key(e.paymentRef)).slice(0,10).map(([,id])=>id));
  }
  for(const a of refs.values())if(a.length>1){const preview=a.slice(0,11);for(const e of a)flag("A08",e,"Payment reference appears in "+a.length+" entries; may represent split or duplicate postings. Related IDs preview (up to 10).",preview.filter(x=>x.id!==e.id).slice(0,10).map(x=>x.id));}
  return {flags,coverage,flaggedCount:new Set(flags.map(f=>f.id)).size,options:o};
 }
 function sample(pop,count,seed,method){
  if(!Number.isInteger(count)||count<1||count>pop.entries.length)throw Error("Sample size must be between 1 and population entry count.");
  if(!["random","largest"].includes(method))throw Error("Invalid sample method.");
  const a=[...pop.entries].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  if(method==="largest")return a.sort((a,b)=>b.value-a.value).slice(0,count);
  if(!/^\d{1,10}$/.test(String(seed))||Number(seed)>4294967295)throw Error("Seed must be a 32-bit unsigned integer.");
  let state=Number(seed)>>>0;
  const next=()=>{state=(state+0x6D2B79F5)>>>0;let t=state;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return (t^(t>>>14))>>>0;};
  for(let i=a.length-1;i>0;i--){const range=i+1,limit=Math.floor(4294967296/range)*range;let r;do{r=next();}while(r>=limit);const j=r%range;[a[i],a[j]]=[a[j],a[i]];}
  return a.slice(0,count);
 }
 function exportPaper(pop,result,raw,selected,method,seed,notes,metadata){
  const rows=[["Reference",metadata.reference||""],["Prepared by (self-reported)",metadata.preparer||""],["Exported at UTC",metadata.createdAt],["Version","0.8"],["Scope","Screening indicators only; no audit assurance"],["Source record numbering","Nonblank data records, excluding header"],["Source file or label",metadata.source||""],["Period start",raw.start],["Period end",raw.end],["Large entry threshold",result.options.threshold/100],["Period-end days",result.options.days],["Working hours",raw.from+"–"+raw.to],["Configured account pairs",raw.pairs||""],["Data records",pop.rowCount],["Population entries",pop.entries.length],["Total debit",pop.totalDebit/100],["Total credit",pop.totalCredit/100],["Batch difference",(pop.totalDebit-pop.totalCredit)/100],["Flagged entries",result.flaggedCount],["Timestamp-covered entries",result.coverage.timestamp],["Complete payment metadata entries",result.coverage.payment],["Payment-reference-covered entries",result.coverage.reference],["Selection method",method||"Not performed"],["Seed (random only)",method==="random"?seed:""],["Selected entries",selected.length],[],["Rule","Entry ID","Posting date","Entry value","Source records","Related entry IDs","Reason","Reviewer note"]];
  result.flags.forEach((f,i)=>rows.push([f.code,f.id,f.date,f.value/100,f.rows.join(", "),f.related.join(", "),f.reason,notes[i]||""]));
  rows.push([],["Selected entry ID","Posting date","Entry value","Source records","Flags","Preparer"]);
  const codes=new Map();for(const f of result.flags){const a=codes.get(f.id)||[];a.push(f.code);codes.set(f.id,a);}
  for(const e of selected)rows.push([e.id,e.posting,e.value/100,e.lines.map(l=>l.row).join(", "), (codes.get(e.id)||[]).join(", "),e.preparer]);
  return engine.reportCsv(["Ledger Lab audit screening workpaper",""],rows);
 }
 const api=Object.freeze({HEADERS,codes,parse,screen,sample,exportPaper});
 if(typeof module==="object"&&module.exports)module.exports=api;else root.LedgerAudit=api;
})(typeof globalThis!=="undefined"?globalThis:this);
