"use strict";
(function(){
 const A=window.LedgerAudit,$=id=>document.getElementById(id);
 const money=n=>(n/100).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
 const controls={start:"auditStart",end:"auditEnd",threshold:"auditThreshold",days:"auditDays",from:"auditFrom",to:"auditTo",pairs:"auditPairs"};
 let pop=null,result=null,selected=[],method="",seed="",notes=[],format="tsv",source="",request=0,filtered=[],page=0;
 const pageSize=50;
 const data=[
 ["P001","2026-12-28","2026-12-28T21:15","Inventory","12000","","A. Chen","Vendor A","INV-101","PAY-001","12000"],
 ["P001","2026-12-28","","Bank","","12000","","","","",""],
 ["P002","2026-12-29","2026-12-29T10:30","Inventory","12000","","A. Chen","Vendor A","INV-101","PAY-002","12000"],
 ["P002","2026-12-29","","Bank","","12000","","","","",""],
 ["J003","2026-07-15","2026-07-15T11:00","Cash","1000","","B. Li","","","",""],
 ["J003","2026-07-15","","Sales revenue","","1000","","","","",""],
 ["J004","2026-12-31","","Office supplies","80","","B. Li","","","",""],
 ["J004","2026-12-31","","Cash","","80","","","","",""],
 ["J005","2027-01-01","","Expense","40","","","","","",""],
 ["J005","2027-01-01","","Cash","","30","","","","",""]
 ];
 function raw(){return Object.fromEntries(Object.entries(controls).map(([k,id])=>[k,$(id).value.trim()]));}
 function download(name,content){
  const url=URL.createObjectURL(new Blob(["\ufeff",content],{type:"text/csv;charset=utf-8"})),a=document.createElement("a");
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 function td(tr,v){const cell=document.createElement("td");cell.textContent=v;tr.append(cell);return cell;}
 function clearSelection(){selected=[];method="";seed="";$("auditSampleRows").replaceChildren();$("auditSampleStatus").textContent="";}
 function invalidate(){
  pop=null;result=null;notes=[];filtered=[];page=0;clearSelection();$("auditMetrics").replaceChildren();$("auditRows").replaceChildren();$("auditCoverage").textContent="";$("auditFilterStatus").textContent="";$("auditStatus").textContent="Run screening to refresh results.";$("auditExport").disabled=true;$("auditSample").disabled=true;$("auditPrev").disabled=true;$("auditNext").disabled=true;
 }
 function showPage(){
  $("auditRows").replaceChildren();
  for(const i of filtered.slice(page*pageSize,(page+1)*pageSize)){
   const f=result.flags[i],tr=document.createElement("tr");
   td(tr,f.code+" · "+f.label);td(tr,f.id+" · "+f.date);td(tr,money(f.value));td(tr,f.rows.join(", "));td(tr,f.reason+(f.related.length?" Related: "+f.related.join(", "):""));
   const cell=td(tr,""),input=document.createElement("input");input.value=notes[i]||"";input.maxLength=500;input.placeholder="Evidence / follow-up";input.setAttribute("aria-label","Review note for "+f.code+" "+f.id);input.addEventListener("input",()=>{notes[i]=input.value;});cell.append(input);$("auditRows").append(tr);
  }
  const count=filtered.length,pages=Math.max(1,Math.ceil(count/pageSize));
  $("auditFilterStatus").textContent=count+" of "+result.flags.length+" indicators · page "+(page+1)+" / "+pages+" · export includes all indicators";
  $("auditPrev").disabled=page===0;$("auditNext").disabled=page+1>=pages;
 }
 function filter(){
  if(!result)return;
  const q=$("auditSearch").value.trim().toLowerCase(),rule=$("auditRule").value;
  filtered=result.flags.map((f,i)=>i).filter(i=>{const f=result.flags[i];return (!rule||f.code===rule)&&[f.id,f.date,f.label,f.reason,f.related.join(" "),f.rows.join(" ")].join(" ").toLowerCase().includes(q);});page=0;showPage();
 }
 function metric(label,value){const card=document.createElement("div"),name=document.createElement("span"),n=document.createElement("strong");card.className="dashboard-card";name.textContent=label;n.textContent=value;card.append(name,n);$("auditMetrics").append(card);}
 function run(){
  invalidate();
  try{
   pop=A.parse($("auditData").value,format);result=A.screen(pop,raw());notes=result.flags.map(()=>"");
   metric("Data records",pop.rowCount);metric("Entries",pop.entries.length);metric("Flagged entries",result.flaggedCount);metric("Risk indicators",result.flags.length);metric("Total debit",money(pop.totalDebit));metric("Total credit",money(pop.totalCredit));metric("Batch difference",money(pop.totalDebit-pop.totalCredit));
   const n=pop.entries.length,c=result.coverage;
   $("auditCoverage").textContent="Coverage: timestamps "+c.timestamp+"/"+n+"; complete payment metadata "+c.payment+"/"+n+"; payment references "+c.reference+"/"+n+"; configured account pairs "+c.pairRules+". Missing data means those tests are not performed on the affected entries.";
   $("auditStatus").textContent="Screening complete. Review flagged entries and data coverage.";filter();$("auditSize").max=n;$("auditSample").disabled=false;$("auditExport").disabled=false;
  }catch(e){invalidate();$("auditStatus").textContent=e.message;}
 }
 for(const [value,label] of Object.entries(A.codes)){const opt=document.createElement("option");opt.value=value;opt.textContent=value+" · "+label;$("auditRule").append(opt);}
 $("auditFormat").addEventListener("change",()=>{request++;format=$("auditFormat").value;invalidate();});
 for(const id of Object.values(controls))$(id).addEventListener("input",invalidate);
 $("auditData").addEventListener("input",()=>{request++;source="Pasted data";invalidate();});
 for(const id of ["auditMethod","auditSize","auditSeed"])$(id).addEventListener("input",clearSelection);
 for(const id of ["auditRule","auditSearch"])$(id).addEventListener("input",filter);
 $("auditPrev").onclick=()=>{if(result&&page>0){page--;showPage();}};
 $("auditNext").onclick=()=>{if(result&&(page+1)*pageSize<filtered.length){page++;showPage();}};
 $("auditRun").onclick=run;
 $("auditExample").onclick=()=>{
  request++;format="tsv";$("auditFormat").value=format;source="Synthetic audit example";$("auditData").value=data.map(r=>r.join("\t")).join("\n");
  $("auditStart").value="2026-01-01";$("auditEnd").value="2026-12-31";$("auditThreshold").value="10000";$("auditDays").value="7";$("auditFrom").value="09:00";$("auditTo").value="18:00";$("auditPairs").value="";$("auditRule").value="";$("auditSearch").value="";$("auditFileStatus").textContent="Synthetic example loaded.";run();
 };
 $("auditTemplate").onclick=()=>download("ledger-audit-template.csv",window.LedgerEngine.reportCsv(A.HEADERS,[]));
 $("auditClear").onclick=()=>{request++;format="tsv";$("auditFormat").value=format;source="";$("auditData").value="";$("auditFile").value="";$("auditFileStatus").textContent="";invalidate();};
 $("auditFile").addEventListener("change",async()=>{
  const file=$("auditFile").files[0],id=++request;if(!file)return;
  try{
   if(file.size>1048576)throw Error("File exceeds 1 MB.");const text=new TextDecoder("utf-8",{fatal:true}).decode(await file.arrayBuffer());
   if(id!==request)return;const nextFormat=/\.csv$/i.test(file.name)?"csv":"tsv";A.parse(text,nextFormat);
   format=nextFormat;$("auditFormat").value=format;source=file.name;$("auditData").value=text;$("auditFileStatus").textContent="Loaded "+file.name+" ("+format.toUpperCase()+").";run();
  }catch(e){if(id===request)$("auditFileStatus").textContent=e.message+" Previous data unchanged.";}finally{if(id===request)$("auditFile").value="";}
 });
 $("auditSample").onclick=()=>{
  clearSelection();if(!pop||!result)return;
  try{
   method=$("auditMethod").value;seed=$("auditSeed").value.trim();selected=A.sample(pop,Number($("auditSize").value),seed,method);
   const flags=new Map();for(const f of result.flags){const a=flags.get(f.id)||[];a.push(f.code);flags.set(f.id,a);}
   // The exported workpaper includes the entire selected sample; the screen previews 100 entries.
   for(const e of selected.slice(0,100)){const tr=document.createElement("tr");for(const v of [e.id,e.posting,money(e.value),e.lines.map(l=>l.row).join(", "),(flags.get(e.id)||[]).join(", ")||"—"])td(tr,v);$("auditSampleRows").append(tr);}
   $("auditSampleStatus").textContent=selected.length+" of "+pop.entries.length+" entries selected"+(selected.length>100?" (first 100 shown; export includes all)":"")+".";
  }catch(e){clearSelection();$("auditSampleStatus").textContent=e.message;}
 };
 $("auditExport").onclick=()=>{if(result&&pop)download("ledger-audit-workpaper.csv",A.exportPaper(pop,result,raw(),selected,method,seed,notes,{reference:$("auditReference").value,preparer:$("auditPreparer").value,source,createdAt:new Date().toISOString()}));};
 invalidate();
})();
