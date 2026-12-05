"use strict";
const {analyze,inspectJournal,accountSummary,summaryCsv,trialBalance,reportCsv,trialCsv,workingPaper,workpaperCsv}=window.LedgerEngine;
const {statements,statementsCsv,categories}=window.LedgerStatements;
const {normalizeImport,suggest,validateProject}=window.LedgerWorkflow;
const {indicators,compare,comparisonCsv,priorProject,riskFilter}=window.LedgerAnalytics;
const sample="J001\tCash\t1000.00\t\nJ001\tSales revenue\t\t1000.00\nJ002\tOffice supplies\t80.50\t\nJ002\tCash\t\t80.50";
const $=id=>document.getElementById(id);
const money=n=>(n/100).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
let last=null, movements=[], trial=null, decisions=[];
function reset(){clearClassifications();clearWorkpaper();clearTrial();$("flagExport").disabled=true;last=null;movements=[];$("accountRows").replaceChildren();$("accountTotals").replaceChildren();$("accountStatus").textContent="Run a review to see account movements.";$("export").disabled=true;["debit","credit","difference"].forEach(id=>$(id).textContent="—");$("status").textContent="Run a review to see the result.";$("status").className="";$("groupStatus").textContent="";$("flags").replaceChildren();$("output").textContent="No prompt generated.";$("copy").disabled=true;$("copyStatus").textContent="";}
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
 try{const text=new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer());if(id!==fileRequest)return;const value=normalizeImport(text,/\.csv$/i.test(file.name)?"csv":"tsv","journal");$("entries").value=value;$("entries").dispatchEvent(new Event("ledger-import"));review();$("fileStatus").textContent="File loaded locally. Check the review status above.";}
 catch(e){if(id===fileRequest)$("fileStatus").textContent=e.message;}
 finally{if(id===fileRequest)$("file").value="";}
});

function clearTrial(){clearStatements();trial=null;$("trialRows").replaceChildren();$("trialTotals").replaceChildren();$("trialExport").disabled=true;$("trialStatus").textContent="";$("trialStatus").className="";}
function downloadReport(filename,content){const json=filename.endsWith(".json");const blob=new Blob(json?[content]:["\ufeff",content],{type:json?"application/json":"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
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
$("opening").addEventListener("input",()=>{clearTrial();clearClassifications();openingRequest++;});
$("openSample").onclick=()=>{$("opening").value="Cash\t5000\t\nCapital\t\t5000";clearTrial();clearClassifications();openingRequest++;};
$("buildTrial").onclick=buildTrial;
$("trialExport").onclick=()=>{if(trial)downloadReport("ledger-trial-balance.csv",trialCsv(trial));};
$("flagExport").onclick=()=>{if(last)downloadReport("ledger-exceptions.csv",reportCsv(["Source","Exception"],last.notes.map(note=>["Journal",note])));};
$("clear").addEventListener("click",()=>{$("opening").value="";clearTrial();for(const id of ["reference","period","preparer"])$(id).value="";});


function clearWorkpaper(){
 decisions=[];workExceptions=[];$("filterStatus").textContent="";$("workRows").replaceChildren();$("workStatus").textContent="Review journal entries to populate exceptions.";$("paperExport").disabled=true;
}
function renderWorkpaper(){
 const {exceptions}=inspectJournal($("entries").value);workExceptions=exceptions;
 decisions=exceptions.map(()=>({disposition:"Open",comment:""}));
 const update=()=>{$("workStatus").textContent=exceptions.length+" flagged items · "+decisions.filter(d=>d.disposition==="Open").length+" open · dispositions do not alter calculation results";filterExceptions();};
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
  note.addEventListener("input",()=>{decisions[i].comment=note.value;filterExceptions();});noteCell.append(note);tr.append(noteCell);$("workRows").append(tr);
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
 clearAnalytics();statementReport=null;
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
$("mapping").addEventListener("input",()=>{clearStatements();clearClassifications();});
$("mapTemplate").onclick=()=>{
 clearStatements();
 try{
  const t=trialBalance($("entries").value,$("opening").value);
  const previous=new Map($("mapping").value.split(/\r?\n/).filter(l=>l.includes("\t")).map(l=>{const p=l.split("\t");return [p[0].trim(),p[1].trim()];}));
  $("mapping").value=t.rows.map(r=>r.name+"\t"+(categories.includes(previous.get(r.name))?previous.get(r.name):"")).join("\n");
  $("statementStatus").textContent="Template created. Assign a valid category to every account.";$("advancedMap").open=true;
 }catch(e){$("statementStatus").textContent=e.message;$("statementStatus").className="bad";}
};
$("mapExample").onclick=()=>{
 clearStatements();
 $("mapping").value="Cash\tcurrent_asset\nCapital\tequity\nOffice supplies\toperating_expense\nSales revenue\trevenue";
 $("statementStatus").textContent="Example mapping loaded for the balanced journal and example openings. Verify classifications against your data.";$("advancedMap").open=true;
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
  $("statementStatus").className=statementReport.warnings?"bad":"good";$("statementExport").disabled=false;renderAnalytics();
 }catch(e){$("statementStatus").textContent=e.message;$("statementStatus").className="bad";}
};
$("statementExport").onclick=()=>{if(statementReport)downloadReport("ledger-financial-statements.csv",statementsCsv(statementReport));};
$("clear").addEventListener("click",()=>{$("mapping").value="";clearStatements();});


let openingRequest=0,projectRequest=0;
function clearClassifications(){
 $("classRows").replaceChildren();$("applySuggestions").disabled=true;
 $("classStatus").textContent="Prepare classifications to select account categories.";
}
const labels=["Current assets","Non-current assets","Current liabilities","Non-current liabilities","Equity","Revenue","Cost of sales","Operating expenses","Other income","Other expenses","Income tax"];
function prepareClassifications(){
 clearClassifications();
 try{
  const t=trialBalance($("entries").value,$("opening").value);
  const saved=new Map($("mapping").value.split(/\r?\n/).filter(l=>l.includes("\t")).map(l=>{const p=l.split("\t");return [p[0].trim(),p[1].trim()];}));
  for(const r of t.rows){
   const tr=document.createElement("tr"),name=document.createElement("td"),proposal=document.createElement("td"),cell=document.createElement("td"),select=document.createElement("select");
   name.textContent=r.name;proposal.textContent=suggest(r.name)?labels[categories.indexOf(suggest(r.name))]:"No suggestion";
   select.setAttribute("aria-label","Category for "+r.name);
   for(const [value,label] of [["","Choose category"],...categories.map((v,i)=>[v,labels[i]])]){const opt=document.createElement("option");opt.value=value;opt.textContent=label;select.append(opt);}
   select.value=categories.includes(saved.get(r.name))?saved.get(r.name):"";
   select.addEventListener("change",syncClassifications);cell.append(select);tr.append(name,proposal,cell);$("classRows").append(tr);
  }
  syncClassifications();$("applySuggestions").disabled=false;
 }catch(e){$("classStatus").textContent=e.message;}
}
function syncClassifications(){
 const rows=Array.from($("classRows").children);
 $("mapping").value=rows.filter(tr=>tr.querySelector("select").value).map(tr=>tr.cells[0].textContent+"\t"+tr.querySelector("select").value).join("\n");
 const remaining=rows.filter(tr=>!tr.querySelector("select").value).length;
 $("classStatus").textContent=remaining+" of "+rows.length+" accounts need classification. Confirm categories against the chart of accounts.";
 clearStatements();
}
$("classify").onclick=prepareClassifications;
$("applySuggestions").onclick=()=>{
 for(const tr of $("classRows").children){const select=tr.querySelector("select");if(!select.value)select.value=suggest(tr.cells[0].textContent);}
 syncClassifications();
};
$("openingFile").addEventListener("change",async()=>{
 const file=$("openingFile").files[0],id=++openingRequest;if(!file)return;
 try{if(file.size>1048576)throw Error("File exceeds the 1 MB limit.");const text=new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer());if(id!==openingRequest)return;
 $("opening").value=normalizeImport(text,/\.csv$/i.test(file.name)?"csv":"tsv","opening");clearTrial();clearClassifications();$("openingFileStatus").textContent="Opening balances loaded.";
 }catch(e){if(id===openingRequest)$("openingFileStatus").textContent=e.message;}finally{if(id===openingRequest)$("openingFile").value="";}
});
function generateAll(){
 $("workflowStatus").textContent="";
 if(!last)review();
 if(!last){$("workflowStatus").textContent="Correct journal input before generating reports.";return;}
 buildTrial();
 if(!trial){$("workflowStatus").textContent="Enter valid opening balances first.";return;}
 $("buildStatements").click();
 if(!statementReport){$("workflowStatus").textContent="Trial balance ready. Review balance exceptions or confirm classifications before generating statements.";prepareClassifications();return;}
 $("workflowStatus").textContent="Reports generated. Review exceptions and export the required reports.";
}
$("generateAll").onclick=generateAll;
$("fullExample").onclick=()=>{
 $("clear").click();$("sample").click();$("openSample").click();$("mapExample").click();prepareClassifications();generateAll();
};
const projectFields={journal:"entries",opening:"opening",mapping:"mapping",reference:"reference",period:"period",preparer:"preparer"};
$("saveProject").onclick=()=>{
 try{
  const data={schema:1,decisions:decisions.map(d=>({...d}))};
  for(const [k,id] of Object.entries(projectFields))data[k]=$(id).value;
  validateProject(data);downloadReport("ledger-project.json",JSON.stringify(data,null,2));$("workflowStatus").textContent="Project exported. Keep the unencrypted file in a secure location.";
 }catch(e){$("workflowStatus").textContent=e.message;}
};
$("projectFile").addEventListener("change",async()=>{
 const file=$("projectFile").files[0],id=++projectRequest;if(!file)return;
 try{
  if(file.size>5*1048576)throw Error("Project exceeds the 5 MB limit.");
  const data=validateProject(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer())));
  if(id!==projectRequest)return;
  if(!confirm("Replace current workspace with this project? Save your current project first if needed."))return;
  cancelImport();openingRequest++;$("openingFile").value="";
  for(const [k,field] of Object.entries(projectFields))$(field).value=data[k];
  $("entries").dispatchEvent(new Event("ledger-import"));reset();
  if(data.journal.trim()){
   review();
   data.decisions.forEach((d,i)=>{const row=$("workRows").children[i];if(!row)return;const select=row.querySelector("select"),input=row.querySelector("input");select.value=d.disposition;select.dispatchEvent(new Event("change"));input.value=d.comment;input.dispatchEvent(new Event("input"));});
  }
  if(data.opening.trim()&&last){buildTrial();if(data.mapping.trim())$("buildStatements").click();}
  $("workflowStatus").textContent="Project restored. Review the calculated results before exporting.";
 }catch(e){$("workflowStatus").textContent=e.message;}finally{if(id===projectRequest)$("projectFile").value="";}
});
$("clear").addEventListener("click",()=>{openingRequest++;projectRequest++;$("openingFile").value="";$("openingFileStatus").textContent="";$("workflowStatus").textContent="Workspace cleared.";clearClassifications();});


let prior=null,comparison=null,priorRequest=0,workExceptions=[];
function clearAnalytics(){
 comparison=null;$("dashboard").replaceChildren();$("compareRows").replaceChildren();$("compareExport").disabled=true;$("printReport").disabled=true;$("printArea").replaceChildren();$("comparable").checked=false;
 $("comparisonStatus").textContent=prior?"Prior project loaded. Generate current statements and confirm comparability.":"No prior project loaded.";
}
function renderAnalytics(){
 $("dashboard").replaceChildren();
 const values=indicators(statementReport);
 const max=Math.max(1,...values.map(([,n])=>Math.abs(n)));
 for(const [label,n] of values){
  const card=document.createElement("div"),name=document.createElement("span"),value=document.createElement("strong"),track=document.createElement("div"),bar=document.createElement("i");
  card.className="dashboard-card";name.textContent=label;value.textContent=money(n);track.className="mini-track";track.setAttribute("aria-hidden","true");bar.style.width=(Math.abs(n)/max*100)+"%";if(n<0)bar.className="negative";track.append(bar);card.append(name,value,track);$("dashboard").append(card);
 }
 $("printReport").disabled=false;renderComparison();
}
const ratioText=(n,unit)=>n===null?"N/A":(n*(unit==="%"?100:1)).toFixed(2)+(unit==="%"?"%":"×");
function renderComparison(){
 comparison=null;$("compareRows").replaceChildren();$("compareExport").disabled=true;
 if(!prior){$("comparisonStatus").textContent="No prior project loaded.";return;}
 const priorLabel=prior.period||prior.reference||"undated project";
 if(!statementReport||!$("comparable").checked){$("comparisonStatus").textContent="Prior: "+priorLabel+". Generate current statements and confirm comparability.";return;}
 if(prior.period&&$("period").value&&prior.period>=$("period").value){$("comparisonStatus").textContent="Prior period end must precede current period end.";return;}
 comparison=compare(statementReport,prior.report);
 const add=values=>{const tr=document.createElement("tr");for(const [i,v] of values.entries()){const td=document.createElement(i===0?"th":"td");if(i===0)td.scope="row";td.textContent=v;tr.append(td);} $("compareRows").append(tr);};
 for(const x of comparison.amounts)add([x.label,money(x.prior),money(x.current),money(x.change),x.rate===null?"N/A":(100*x.rate).toFixed(2)+"%"]);
 for(const x of comparison.ratios)add([x.label,ratioText(x.prior,x.unit),ratioText(x.current,x.unit),x.change===null?"N/A":(x.change*(x.unit==="%"?100:1)).toFixed(2)+(x.unit==="%"?" pp":"×"),"—"]);
 $("comparisonStatus").textContent="Prior: "+priorLabel+" · Current: "+($("period").value||$("reference").value||"undated workspace")+(prior.report.warnings||statementReport.warnings?" · Review journal exceptions in both periods.":"");
 $("compareExport").disabled=false;
}
$("priorFile").addEventListener("change",async()=>{
 const file=$("priorFile").files[0],id=++priorRequest;if(!file)return;
 try{
  if(file.size>5*1048576)throw Error("Project exceeds the 5 MB limit.");
  const data=priorProject(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer())));
  if(id!==priorRequest)return;
  prior=data;$("comparable").checked=false;$("clearPrior").disabled=false;renderComparison();
 }catch(e){if(id===priorRequest)$("comparisonStatus").textContent=e.message+" Existing comparison, if any, is unchanged.";}
 finally{if(id===priorRequest)$("priorFile").value="";}
});
function removePrior(){priorRequest++;prior=null;$("priorFile").value="";$("clearPrior").disabled=true;$("comparable").checked=false;renderComparison();}
$("clearPrior").onclick=removePrior;$("comparable").onchange=renderComparison;
for(const id of ["period","reference"])$(id).addEventListener("input",()=>{$("comparable").checked=false;renderComparison();});
$("compareExport").onclick=()=>{if(comparison)downloadReport("ledger-period-comparison.csv",comparisonCsv(comparison));};
$("journalTemplate").onclick=()=>downloadReport("ledger-journal-template.csv","Entry ID,Account,Debit,Credit\r\nJ001,Cash,100,\r\nJ001,Capital,,100\r\n");
$("openingTemplate").onclick=()=>downloadReport("ledger-opening-template.csv","Account,Debit,Credit\r\nCash,5000,\r\nCapital,,5000\r\n");
function filterExceptions(){
 let count=0;for(const [i,tr] of Array.from($("workRows").children).entries()){
  const show=riskFilter($("ruleFilter").value,$("dispositionFilter").value,$("exceptionSearch").value,workExceptions[i],decisions[i]);
  tr.hidden=!show;if(show)count++;
 }
 $("filterStatus").textContent=count+" of "+workExceptions.length+" exceptions shown. Exports include all exceptions.";
}
for(const id of ["ruleFilter","dispositionFilter","exceptionSearch"])$(id).addEventListener("input",filterExceptions);
function printContent(){
 const area=$("printArea");area.replaceChildren();if(!statementReport){area.textContent="Generate financial statements before printing a report.";return;}
 const node=(tag,value)=>{const el=document.createElement(tag);el.textContent=value;area.append(el);return el;};
 node("h1","Ledger Lab | Financial analysis");
 node("p","Reference: "+($("reference").value||"Not supplied")+" · Period end: "+($("period").value||"Not supplied"));
 node("p","Prepared by: "+($("preparer").value||"Not supplied")+" · Generated: "+new Date().toISOString());
 node("p","Journal rows: "+last.count+" · Journal flags: "+last.notes.length+" · Single currency, as supplied.");
 const table=(title,rows,headers)=>{node("h2",title);const t=document.createElement("table"),head=document.createElement("thead"),body=document.createElement("tbody");
 const tr=document.createElement("tr");for(const v of headers){const th=document.createElement("th");th.textContent=v;tr.append(th);}head.append(tr);t.append(head,body);
 for(const row of rows){const tr=document.createElement("tr");for(const v of row){const td=document.createElement("td");td.textContent=v;tr.append(td);}body.append(tr);}area.append(t);};
 table("Income statement",statementReport.income.map(([k,n])=>[k,money(n)]),["Metric","Amount"]);
 table("Balance sheet",statementReport.balance.map(([k,n])=>[k,money(n)]),["Metric","Amount"]);
 table("Financial ratios",statementReport.ratios.map(([k,n,u])=>[k,ratioText(n,u)]),["Metric","Value"]);
 if(comparison){node("p","Prior period: "+(prior.period||prior.reference||"Not supplied")+" · Comparability confirmed by preparer.");table("Period comparison",comparison.amounts.map(x=>[x.label,money(x.prior),money(x.current),money(x.change),x.rate===null?"N/A":(x.rate*100).toFixed(2)+"%"]),["Metric","Prior","Current","Change","Change %"]);table("Ratio comparison",comparison.ratios.map(x=>[x.label,ratioText(x.prior,x.unit),ratioText(x.current,x.unit),x.change===null?"N/A":(x.change*(x.unit==="%"?100:1)).toFixed(2)+(x.unit==="%"?" pp":"×")]),["Ratio","Prior","Current","Change"]);}
 const note=node("p","Simplified management report. Arithmetic reconciliation does not establish completeness, appropriate classification, reporting compliance or audit assurance. Review all source data and exceptions before relying on this report.");note.className="print-note";
}
$("printReport").onclick=()=>{if(statementReport){printContent();window.print();}};
window.addEventListener("beforeprint",printContent);
$("clear").addEventListener("click",()=>{removePrior();for(const id of ["ruleFilter","dispositionFilter","exceptionSearch"])$(id).value="";});
$("projectFile").addEventListener("change",()=>{$("comparable").checked=false;renderComparison();});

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
