"use strict";
(function(){
 const $=id=>document.getElementById(id);
 const views={
 overview:["Overview","Audit screening, reconciliation and financial reporting."],
 audit:["Audit screening","Import a population, configure risk indicators and select entries for review."],
 journal:["Journal review","Inspect individual entries and verify debit and credit totals."],
 movements:["Account movements","Review and export period movements grouped by account."],
 trial:["Trial balance","Reconcile opening balances, journal movements and closing balances."],
 statements:["Financial statements","Confirm classifications and generate simplified management statements."],
 analytics:["Financial analysis","Review key indicators and compare comparable reporting periods."],
 workpaper:["Review workpapers","Document exceptions and export the supporting review record."],
 review:["Review assistance","Prepare an optional summary for independent review."]
 };
 const nav=[...document.querySelectorAll("[data-view]")];
 function renderView(focus=false){
  const requested=location.hash.slice(1),key=Object.hasOwn(views,requested)?requested:"overview";
  for(const id of Object.keys(views))$(id).hidden=id!==key;
  for(const a of nav){if(a.dataset.view===key)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");}
  $("pageTitle").textContent=views[key][0];$("breadcrumbCurrent").textContent=views[key][0];$("pageDescription").textContent=views[key][1];
  $("financialToolbar").hidden=key==="audit"||key==="review";
  document.title=views[key][0]+" · Ledger Lab";
  document.body.dataset.currentView=key;
  if(focus){window.scrollTo(0,0);$("mainContent").focus({preventScroll:true});}
 }
 function status(){
  const cards=[...$("auditMetrics").querySelectorAll(".dashboard-card")];
  const find=(label)=>cards.find(c=>c.querySelector("span")?.textContent===label)?.querySelector("strong")?.textContent;
  $("overviewAudit").textContent=find("Entries")?find("Entries")+" entries":"Not screened";
  $("overviewRisk").textContent=find("Risk indicators")?find("Risk indicators")+" risk indicators":"Import a journal extract";
  const s=$("status").textContent,reviewed=$("debit").textContent!=="—";
  $("overviewJournal").textContent=reviewed?($("difference").textContent==="0.00"?"Batch balanced":"Review required"):"Not reviewed";
  $("overviewBalance").textContent=reviewed?s:"Review journal entries";
  const report=$("statementExport").disabled===false;
  $("overviewStatements").textContent=report?"Generated":"Not generated";
  const profit=[...$("statementIncome").querySelectorAll("tr")].find(r=>r.firstElementChild?.textContent==="Net profit");
  $("overviewProfit").textContent=report&&profit?"Net profit "+profit.lastElementChild.textContent:"Classify and reconcile accounts";
 }
 window.addEventListener("hashchange",()=>{if(location.hash==="#mainContent")return;renderView(true);});
 document.addEventListener("click",e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;const id=a.getAttribute("href").slice(1);if(Object.hasOwn(views,id)&&location.hash==="#"+id){e.preventDefault();renderView(true);}});
 const observer=new MutationObserver(status);
 for(const id of ["auditMetrics","status","debit","difference","statementIncome","statementExport"]){observer.observe($(id),{childList:true,subtree:true,characterData:true,attributes:id==="statementExport"});}
 status();renderView(false);
})();
