"use strict";
(function(root){
 const engine=typeof module==="object"&&module.exports?require("./engine.js"):root.LedgerEngine;
 const finance=typeof module==="object"&&module.exports?require("./statements.js"):root.LedgerStatements;
 const workflow=typeof module==="object"&&module.exports?require("./workflow.js"):root.LedgerWorkflow;
 const metrics=["Revenue","Gross profit","Operating profit","Net profit","Total assets","Total liabilities","Total equity"];
 function indicators(report){return metrics.map(name=>[name,[...report.income,...report.balance].find(row=>row[0]===name)[1]]);}
 function compare(current,prior){
  const prev=new Map(indicators(prior));
  const amounts=indicators(current).map(([label,value])=>{const base=prev.get(label);return {label,current:value,prior:base,change:value-base,rate:base>0?(value-base)/base:null};});
  const prevRatios=new Map(prior.ratios.map(([label,n])=>[label,n]));
  const ratios=current.ratios.map(([label,value,unit])=>{const base=prevRatios.get(label);return {label,current:value,prior:base,unit,change:value===null||base===null?null:value-base};});
  return {amounts,ratios};
 }
 function comparisonCsv(c){
  const r=n=>n===null?"N/A":n;
  return engine.reportCsv(["Metric","Prior","Current","Change","Change % or unit"],[
   ...c.amounts.map(x=>[x.label,x.prior/100,x.current/100,x.change/100,x.rate===null?"N/A":x.rate*100]),
   ...c.ratios.map(x=>[x.label,r(x.prior===null?null:x.prior*(x.unit==="%"?100:1)),r(x.current===null?null:x.current*(x.unit==="%"?100:1)),r(x.change===null?null:x.change*(x.unit==="%"?100:1)),x.unit==="%"?"percentage points":"x"])
  ]);
 }
 function priorProject(data){
  const p=workflow.validateProject(data);
  return {period:p.period,reference:p.reference,report:finance.statements(p.journal,p.opening,p.mapping)};
 }
 function riskFilter(rule,disposition,query,exception,decision){
  if(rule&&exception.code!==rule)return false;
  if(disposition&&decision.disposition!==disposition)return false;
  const text=[exception.note,exception.id,exception.account,exception.row,exception.relatedRow,decision.comment].join(" ").toLowerCase();
  return text.includes(query.trim().toLowerCase());
 }
 const api=Object.freeze({indicators,compare,comparisonCsv,priorProject,riskFilter});
 if(typeof module==="object"&&module.exports)module.exports=api;else root.LedgerAnalytics=api;
})(typeof globalThis!=="undefined"?globalThis:this);
