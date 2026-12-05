"use strict";
(function(root){
 const engine=typeof module==="object"&&module.exports?require("./engine.js"):root.LedgerEngine;
 const categories=Object.freeze(["current_asset","noncurrent_asset","current_liability","noncurrent_liability","equity","revenue","cost_of_sales","operating_expense","other_income","other_expense","income_tax"]);
 const nominal=new Set(categories.slice(5));
 function statements(journal,opening,mapping){
  const summary=engine.analyze(journal), trial=engine.trialBalance(journal,opening);
  if(!summary.grouped||summary.unbalancedCount||summary.difference||trial.openingDifference||trial.closingDifference)throw Error("Statements require balanced opening and closing totals and individually balanced entries with IDs.");
  if(typeof mapping!=="string"||mapping.length>1048576)throw Error("Account mapping exceeds size limit.");
  const map=new Map(), names=new Set(trial.rows.map(r=>r.name));
  for(const [i,line] of mapping.split(/\r?\n/).entries()){
   if(!line.trim())continue;
   const p=line.split("\t"),name=p[0].trim(),category=(p[1]||"").trim();
   if(p.length!==2||!names.has(name)||!categories.includes(category))throw Error("Mapping row "+(i+1)+": unknown account or classification.");
   if(map.has(name))throw Error("Mapping row "+(i+1)+": duplicate account.");
   map.set(name,category);
  }
  const missing=trial.rows.filter(r=>!map.has(r.name));
  if(missing.length)throw Error("Classify every account ("+missing.length+" missing). Use the mapping template.");
  const v=Object.fromEntries(categories.map(k=>[k,0]));
  for(const r of trial.rows){
   const c=map.get(r.name), net=r.closeDebit-r.closeCredit;
   if(nominal.has(c)&&(r.openDebit||r.openCredit))throw Error("Income and expense accounts must have zero opening balances; use an unclosed current-period ledger.");
   v[c]+=["current_asset","noncurrent_asset","cost_of_sales","operating_expense","other_expense","income_tax"].includes(c)?net:-net;
  }
  const gross=v.revenue-v.cost_of_sales, operating=gross-v.operating_expense, pretax=operating+v.other_income-v.other_expense, profit=pretax-v.income_tax;
  const assets=v.current_asset+v.noncurrent_asset, liabilities=v.current_liability+v.noncurrent_liability, equity=v.equity+profit;
  const difference=assets-liabilities-equity;
  if(difference!==0)throw Error("Statement reconciliation failed.");
  const ratio=(a,b)=>b>0?a/b:null;
  return {income:[["Revenue",v.revenue],["Cost of sales",v.cost_of_sales],["Gross profit",gross],["Operating expenses",v.operating_expense],["Operating profit",operating],["Other income",v.other_income],["Other expenses",v.other_expense],["Profit before tax",pretax],["Income tax",v.income_tax],["Net profit",profit]],balance:[["Current assets",v.current_asset],["Non-current assets",v.noncurrent_asset],["Total assets",assets],["Current liabilities",v.current_liability],["Non-current liabilities",v.noncurrent_liability],["Total liabilities",liabilities],["Equity before current profit",v.equity],["Current-period profit",profit],["Total equity",equity],["Liabilities and equity",liabilities+equity],["Reconciliation difference",difference]],ratios:[["Current ratio",ratio(v.current_asset,v.current_liability),"x"],["Debt-to-assets",ratio(liabilities,assets),"%"],["Debt-to-equity",ratio(liabilities,equity),"x"],["Gross margin",ratio(gross,v.revenue),"%"],["Operating margin",ratio(operating,v.revenue),"%"],["Net margin",ratio(profit,v.revenue),"%"]],warnings:summary.notes.length};
 }
 function statementsCsv(report){
  const amount=n=>(n/100).toFixed(2);
  return engine.reportCsv(["Section","Metric","Amount or ratio"],[...report.income.map(([k,n])=>["Income statement",k,amount(n)]),...report.balance.map(([k,n])=>["Balance sheet",k,amount(n)]),...report.ratios.map(([k,n,unit])=>["Ratios",k,n===null?"N/A":(n*(unit==="%"?100:1)).toFixed(2)+unit])]);
 }
 const api=Object.freeze({categories,statements,statementsCsv});
 if(typeof module==="object"&&module.exports)module.exports=api;else root.LedgerStatements=api;
})(typeof globalThis!=="undefined"?globalThis:this);
