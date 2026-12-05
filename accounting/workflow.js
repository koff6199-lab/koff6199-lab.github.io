"use strict";
(function(root){
 const engine=typeof module==="object"&&module.exports?require("./engine.js"):root.LedgerEngine;
 const finance=typeof module==="object"&&module.exports?require("./statements.js"):root.LedgerStatements;
 function csvRows(text){
  if(typeof text!=="string"||text.length>1048576)throw Error("File exceeds the text limit.");
  text=text.replace(/^\uFEFF/,"");const rows=[];let row=[],cell="",quoted=false,closed=false;
  const push=()=>{row.push(cell);cell="";closed=false;};
  const end=()=>{push();if(row.some(v=>v.trim()))rows.push(row);row=[];};
  for(let i=0;i<text.length;i++){
   const c=text[i];
   if(quoted){if(c==='"'){if(text[i+1]==='"'){cell+='"';i++;}else{quoted=false;closed=true;}}else cell+=c;continue;}
   if(c===","){push();continue;}
   if(c==="\n"||c==="\r"){if(c==="\r"&&text[i+1]==="\n")i++;end();continue;}
   if(closed)throw Error("Unexpected text after a quoted CSV field.");
   if(c==='"'){if(cell!=="")throw Error("Unexpected CSV quote.");quoted=true;}else cell+=c;
  }
  if(quoted)throw Error("Unclosed CSV quote.");end();return rows;
 }
 const headerAliases=[["entry id","journal id","entry","凭证号","分录编号"],["account","account name","科目","会计科目"],["debit","借方","借方金额","opening debit","期初借方"],["credit","贷方","贷方金额","opening credit","期初贷方"]];
 function normalizeImport(text,format,kind){
  if(typeof text!=="string"||text.length>1048576)throw Error("File exceeds the text limit.");
  let rows=format==="csv"?csvRows(text):text.replace(/^\uFEFF/,"").split(/\r?\n/).filter(l=>l.trim()).map(l=>l.split("\t"));
  if(!rows.length)throw Error("No data rows.");
  const width=rows[0].length, expected=kind==="opening"?[3]:[3,4];
  if(!expected.includes(width))throw Error("Unexpected column count. Use the supplied template.");
  const aliases=width===4?headerAliases:headerAliases.slice(1);
  if(rows[0].every((v,i)=>aliases[i].includes(v.trim().toLowerCase())))rows.shift();
  if(!rows.length||rows.length>500)throw Error("Enter 1–500 data rows.");
  if(rows.some(r=>r.length!==width||r.some(v=>/[\t\r\n]/.test(v))))throw Error("Inconsistent columns or multiline fields.");
  const result=rows.map(r=>r.join("\t")).join("\n");
  if(kind==="opening")engine.trialBalance("CHECK\tPlaceholder\t0\t0",result);else engine.analyze(result);
  return result;
 }
 const suggestions=new Map(Object.entries({
  "cash":"current_asset","bank":"current_asset","bank deposits":"current_asset","accounts receivable":"current_asset","inventory":"current_asset","prepaid expenses":"current_asset","equipment":"noncurrent_asset","property plant and equipment":"noncurrent_asset","accumulated depreciation":"noncurrent_asset","accounts payable":"current_liability","short-term loans":"current_liability","long-term loans":"noncurrent_liability","capital":"equity","share capital":"equity","retained earnings":"equity","sales revenue":"revenue","revenue":"revenue","cost of sales":"cost_of_sales","cost of goods sold":"cost_of_sales","office supplies":"operating_expense","rent expense":"operating_expense","depreciation expense":"operating_expense","income tax expense":"income_tax",
  "库存现金":"current_asset","银行存款":"current_asset","应收账款":"current_asset","存货":"current_asset","固定资产":"noncurrent_asset","累计折旧":"noncurrent_asset","应付账款":"current_liability","短期借款":"current_liability","长期借款":"noncurrent_liability","实收资本":"equity","未分配利润":"equity","主营业务收入":"revenue","主营业务成本":"cost_of_sales","管理费用":"operating_expense","销售费用":"operating_expense","所得税费用":"income_tax"
 }));
 function suggest(name){return suggestions.get(name.trim().toLowerCase())||"";}
 function validateProject(p){
  if(!p||p.schema!==1)throw Error("Unsupported project file.");
  for(const k of ["journal","opening","mapping","reference","period","preparer"]){if(typeof p[k]!=="string"||p[k].length>(["journal","opening","mapping"].includes(k)?1048576:200))throw Error("Invalid project field: "+k);}
  if(!Array.isArray(p.decisions)||p.decisions.length>1500||p.decisions.some(d=>!d||!["Open","Follow-up required","Explained","Correction proposed"].includes(d.disposition)||typeof d.comment!=="string"||d.comment.length>500))throw Error("Invalid review notes.");
  if(p.journal.trim()){
   const n=engine.inspectJournal(p.journal).exceptions.length;
   if(p.decisions.length!==0&&p.decisions.length!==n)throw Error("Review notes do not match the journal.");
  }else if(p.decisions.length)throw Error("Review notes require journal data.");
  if(p.opening.trim())engine.trialBalance("CHECK\tPlaceholder\t0\t0",p.opening);
  if(p.period&&!/^\d{4}-\d{2}-\d{2}$/.test(p.period))throw Error("Invalid reporting period.");
  if(p.mapping.trim())for(const l of p.mapping.split(/\r?\n/)){if(!l.trim())continue;const fields=l.split("\t");if(fields.length!==2||!fields[0].trim()||!(fields[1]===""||finance.categories.includes(fields[1].trim())))throw Error("Invalid project mapping.");}
  return p;
 }
 const api=Object.freeze({csvRows,normalizeImport,suggest,validateProject});
 if(typeof module==="object"&&module.exports)module.exports=api;else root.LedgerWorkflow=api;
})(typeof globalThis!=="undefined"?globalThis:this);
