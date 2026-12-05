"use strict";
const {analyze,inspectJournal,accountSummary,summaryCsv,trialBalance,reportCsv,trialCsv,workingPaper,workpaperCsv}=window.LedgerEngine;
const {statements,statementsCsv,categories}=window.LedgerStatements;
const sample="J001\tCash\t1000.00\t\nJ001\tSales revenue\t\t1000.00\nJ002\tOffice supplies\t80.50\t\nJ002\tCash\t\t80.50";
const $=id=>document.getElementById(id);
const money=n=>(n/100).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
let last=null, movements=[], trial=null, decisions=[];
function reset(){clearWorkpaper();clearTrial();$("flagExport").disabled=true;last=null;movements=[];$("accountRows").replaceChildren();$("accountTotals").replaceChildren();$("accountStatus").textContent="Run a review to see account movements.";$("export").disabled=true;["debit","credit","difference"].forEach(id=>$(id).textContent="—");$("status").textContent="Run a review to see the result.";$("status").className="";$("groupStatus").textContent="";$("flags").replaceChildren();$("output").textContent="No prompt generated.";$("copy").disabled=true;$("copyStatus").textContent="";}
function review(){reset();try{last=analyze($("entries").value);movements=accountSummary($("entries").value);renderAccounts();renderWorkpaper();$("flagExport").disabled=false;for(const id of ["debit","credit","difference"])$(id).textContent=money(last[id]);$("status").textContent=last.count+" rows · "+(last.difference===0?"Batch balances":"Batch is out of balance");$("status").className=last.difference===0&&last.unbalancedCount===0&&last.grouped&&!last.notes.length?"good":"bad";$("groupStatus").textContent=last.grouped?last.entryCount+" journal entries · "+last.unbalancedCount+" unbalanced entries":"Batch-only review — supply entry IDs to check individual transactions.";for(const n of last.notes.length?last.notes:["No simple exception flags."]){const li=document.createElement("li");li.textContent=n;$("flags").append(li);}}catch(e){$("status").textContent=e.message;$("status").className="bad";}}
$("entries").addEventListener("input",reset);$("run").onclick=review;$("sample").onclick=()=>{$("entries").value=sample;review();};$("clear").onclick=()=>{$("entries").value="";reset();};$("prompt").onclick=()=>{if(!last)review();if(!last)return;$("output").textContent="Act as an accounting tutor. Review this journal batch based only on the aggregate results. Rows: "+last.count+"; total debit: "+money(last.debit)+"; total credit: "+money(last.credit)+"; difference: "+money(last.difference)+". Entry-level review: "+(last.grouped?last.entryCount+" entries, "+last.unbalancedCount+" unbalanced":"not performed")+". Flags: "+(last.notes.join(" ")||"None")+". Explain possible causes, what evidence to inspect, and the limits of these checks. Do not invent transaction details or assume the entries are correct.";$("copy").disabled=false;};$("copy").onclick=async()=>{try{await navigator.clipboard.writeText($("output").textContent);$("copyStatus").textContent="Copied.";}catch{$("copyStatus").textContent="Select and copy the prompt manually.";}};const exceptionSample="J001\tCash\t100\t\nJ002\tSales revenue\t\t100\nJ003\tOffice supplies\t0\t0";
function renderAccounts(){
 const appendRow=(target,values,heading=false)=>{
  const tr=document.createElement("tr");
  values.forEach((value,i)=>{const td=document.createElement(heading&&i===0?"th":"td");if(heading&&i===0)td.scope="row";td.textContent=value;tr.append(td);});
  target.append(tr);
 };
 let netDebit=0,netCredit=0;
 for(const row of movements){netDebit+=row.netDebit;netCredit+=row.netCredit;appendRow($("accountRows"),[row.name,row.count,money(row.debit),money(row.credit),money(row.netDebit),money(row.netCredit)]);}
 appendRow($("accountTotals"),["Total",last.count,money(last.debit),money(last.credit),money(netDebit),money(netCredit)],true);
 $("accountStatus").textContent=movements.length+" accounts";
 $("export").disabled=false;
}
$("export").onclick=()=>{if(!last)return;const blob=new Blob(["\ufeff",summaryCsv(movements)],{type:"text/csv;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="ledger-account-movements.csv";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);};
$("sampleIssues").onclick=()=>{$("entries").value=exceptionSample;review();};
let fileRequest=0;
function cancelImport(){fileRequest++;$("fileStatus").textContent="";$("file").value="";}
$("entries").addEventListener("input",cancelImport);
for(const id of ["sample","sampleIssues","clear"])$(id).addEventListener("click",cancelImport);
$("file").addEventListener("change",async()=>{
 const file=$("file").files[0],id=++fileRequest;if(!file)return;
 if(file.size>1024*1024){$("fileStatus").textContent="File exceeds the 1 MB limit.";$("file").value="";return;}
 try{const value=new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer());if(id!==fileRequest)return;$("entries").value=value;$("entries").dispatchEvent(new Event("ledger-import"));review();$("fileStatus").textContent="File loaded locally. Check the review status above.";}
 catch{if(id===fileRequest)$("fileStatus").textContent="Could not read a UTF-8 text file.";}
 finally{if(id===fileRequest)$("file").value="";}
});

function clearTrial(){clearStatements();trial=null;$("trialRows").replaceChildren();$("trialTotals").replaceChildren();$("trialExport").disabled=true;$("trialStatus").textContent="";$("trialStatus").className="";}
function downloadReport(filename,content){const blob=new Blob(["\ufeff",content],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function buildTrial(){
 clearTrial();
 try{
  if(!last)review();if(!last)return;
  trial=trialBalance($("entries").value,$("opening").value);
  const keys=["openDebit","openCredit","debit","credit","closeDebit","closeCredit"];
  const render=(target,name,row)=>{const tr=document.createElement("tr");for(const value of [name,...keys.map(k=>money(row[k]))]){const td=document.createElement("td");td.textContent=value;tr.append(td);}target.append(tr);};
  for(const row of trial.rows)render($("trialRows"),row.name,row);
  render($("trialTotals"),"Total",trial.totals);
  const clean=trial.openingDifference===0&&trial.closingDifference===0&&last.difference===0&&last.grouped&&last.unbalancedCount===0;
  $("trialStatus").textContent="Opening difference: "+money(trial.openingDifference)+" · Closing difference: "+money(trial.closingDifference)+(clean?" · Balance checks passed":last.grouped?" · Review balance exceptions":" · Individual entries not checked")+(last.notes.length?" · "+last.notes.length+" journal flags":"");
  $("trialStatus").className=clean?"good":"bad";$("trialExport").disabled=false;
 }catch(e){$("trialStatus").textContent=e.message;$("trialStatus").className="bad";}
}
$("opening").addEventListener("input",clearTrial);
$("openSample").onclick=()=>{$("opening").value="Cash\t5000\t\nCapital\t\t5000";clearTrial();};
$("buildTrial").onclick=buildTrial;
$("trialExport").onclick=()=>{if(trial)downloadReport("ledger-trial-balance.csv",trialCsv(trial));};
$("flagExport").onclick=()=>{if(last)downloadReport("ledger-exceptions.csv",reportCsv(["Source","Exception"],last.notes.map(note=>["Journal",note])));};
$("clear").addEventListener("click",()=>{$("opening").value="";clearTrial();for(const id of ["reference","period","preparer"])$(id).value="";});


function clearWorkpaper(){
 decisions=[];$("workRows").replaceChildren();$("workStatus").textContent="Review journal entries to populate exceptions.";$("paperExport").disabled=true;
}
function renderWorkpaper(){
 const {exceptions}=inspectJournal($("entries").value);
 decisions=exceptions.map(()=>({disposition:"Open",comment:""}));
 const update=()=>{$("workStatus").textContent=exceptions.length+" flagged items · "+decisions.filter(d=>d.disposition==="Open").length+" open · dispositions do not alter calculation results";};
 exceptions.forEach((e,i)=>{
  const tr=document.createElement("tr");
  for(const value of [e.code+" / "+e.severity,"Row "+e.row+(e.id?" · "+e.id:"")+(e.account?" · "+e.account:"")+(e.relatedRow?" · related row "+e.relatedRow:""),e.note]){
   const td=document.createElement("td");td.textContent=value;tr.append(td);
  }
  const td=document.createElement("td"),select=document.createElement("select");
  select.setAttribute("aria-label","Disposition for "+e.code+" row "+e.row);
  for(const value of ["Open","Follow-up required","Explained","Correction proposed"]){const option=document.createElement("option");option.value=value;option.textContent=value;select.append(option);}
  select.addEventListener("change",()=>{decisions[i].disposition=select.value;update();});td.append(select);tr.append(td);
  const noteCell=document.createElement("td"),note=document.createElement("input");note.maxLength=500;note.placeholder="Evidence / follow-up";note.setAttribute("aria-label","Review note for "+e.code+" row "+e.row);
  note.addEventListener("input",()=>{decisions[i].comment=note.value;});noteCell.append(note);tr.append(noteCell);$("workRows").append(tr);
 });
 update();$("paperExport").disabled=false;
}
$("paperExport").onclick=()=>{
 if(!last)return;
 try{
  if(decisions.some(d=>d.disposition!=="Open"&&!d.comment.trim()))throw Error("Add a review note for every non-open disposition before exporting.");
  const paper=workingPaper($("entries").value,$("opening").value,{reference:$("reference").value.trim(),period:$("period").value,preparer:$("preparer").value.trim()},decisions,new Date().toISOString());
  downloadReport("ledger-review-workpaper.csv",workpaperCsv(paper));
 }catch(e){$("workStatus").textContent=e.message;}
};


let statementReport=null;
function clearStatements(){
 statementReport=null;
 $("statementIncome").replaceChildren();$("statementBalance").replaceChildren();$("ratios").replaceChildren();
 $("statementStatus").textContent="Build statements after reviewing the journal, opening balances and account classifications.";
 $("statementStatus").className="muted";$("statementExport").disabled=true;
}
function renderStatementTable(target,rows){
 for(const [label,value] of rows){
  const tr=document.createElement("tr"),th=document.createElement("th"),td=document.createElement("td");
  th.scope="row";th.textContent=label;td.textContent=money(value);
  if(/^(Total |Gross profit|Operating profit|Profit before tax|Net profit|Liabilities and equity|Reconciliation difference)/.test(label))tr.className="statement-total";
  tr.append(th,td);target.append(tr);
 }
}
$("mapping").addEventListener("input",clearStatements);
$("mapTemplate").onclick=()=>{
 clearStatements();
 try{
  const t=trialBalance($("entries").value,$("opening").value);
  const previous=new Map($("mapping").value.split(/\r?\n/).filter(l=>l.includes("\t")).map(l=>{const p=l.split("\t");return [p[0].trim(),p[1].trim()];}));
  $("mapping").value=t.rows.map(r=>r.name+"\t"+(categories.includes(previous.get(r.name))?previous.get(r.name):"")).join("\n");
  $("statementStatus").textContent="Template created. Assign a valid category to every account.";
 }catch(e){$("statementStatus").textContent=e.message;$("statementStatus").className="bad";}
};
$("mapExample").onclick=()=>{
 clearStatements();
 $("mapping").value="Cash\tcurrent_asset\nCapital\tequity\nOffice supplies\toperating_expense\nSales revenue\trevenue";
 $("statementStatus").textContent="Example mapping loaded for the balanced journal and example openings. Verify classifications against your data.";
};
$("buildStatements").onclick=()=>{
 clearStatements();
 try{
  statementReport=statements($("entries").value,$("opening").value,$("mapping").value);
  renderStatementTable($("statementIncome"),statementReport.income);renderStatementTable($("statementBalance"),statementReport.balance);
  for(const [label,value,unit] of statementReport.ratios){
   const item=document.createElement("div"),name=document.createElement("span"),number=document.createElement("strong");
   name.textContent=label;number.textContent=value===null?"N/A":(value*(unit==="%"?100:1)).toFixed(2)+(unit==="%"?"%":"×");
   item.append(name,number);$("ratios").append(item);
  }
  $("statementStatus").textContent="Statements reconcile to zero."+(statementReport.warnings?" Review "+statementReport.warnings+" journal flags before use.":" Review classifications and completeness before use.");
  $("statementStatus").className=statementReport.warnings?"bad":"good";$("statementExport").disabled=false;
 }catch(e){$("statementStatus").textContent=e.message;$("statementStatus").className="bad";}
};
$("statementExport").onclick=()=>{if(statementReport)downloadReport("ledger-financial-statements.csv",statementsCsv(statementReport));};
$("clear").addEventListener("click",()=>{$("mapping").value="";clearStatements();});

$("sample").click();

if(location.origin==="http://127.0.0.1:8765"){
 $("grokPanel").hidden=false;$("grokLocal").hidden=true;
 let requestId=0;
 const clearGrok=()=>{requestId++;$("grokResult").textContent="No request sent.";};
 $("entries").addEventListener("input",clearGrok);$("entries").addEventListener("ledger-import",clearGrok);
 for(const id of ["sample","sampleIssues","clear","run"])$(id).addEventListener("click",clearGrok);
 $("grokRun").onclick=async()=>{
  if(!last)review();if(!last)return;
  if(!confirm("Send only the calculated totals and exception flags to the Grok API? Charges may apply."))return;
  const id=++requestId;$("grokRun").disabled=true;$("grokResult").textContent="Requesting review…";
  try{
   const response=await fetch("/api/review",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(last)});
   const data=await response.json();
   if(!response.ok)throw Error(data.error||"API request failed");
   if(id===requestId)$("grokResult").textContent=data.answer;
  }catch(e){if(id===requestId)$("grokResult").textContent=e.message;}
  finally{$("grokRun").disabled=false;}
 };
}
