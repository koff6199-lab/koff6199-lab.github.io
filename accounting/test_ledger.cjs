const assert = require("node:assert/strict");
const { test } = require("node:test");

const {analyze,accountSummary,summaryCsv,trialBalance,trialCsv,reportCsv,inspectJournal,workingPaper,workpaperCsv}=require("./engine.js");
const tsv = (...rows) => rows.map(row => row.join("\t")).join("\n");

test("balanced grouped entries", () => {
 const a = analyze(tsv(["A","Cash","1000",""],["A","Sales","","1000"],["B","Expense","80.50",""],["B","Cash","","80.50"]));
 assert.equal(a.debit,108050); assert.equal(a.credit,108050);
 assert.equal(a.entryCount,2); assert.equal(a.unbalancedCount,0);
});
test("offsetting transaction errors", () => {
 const a = analyze(tsv(["A","Cash","100",""],["B","Revenue","","100"]));
 assert.equal(a.difference,0); assert.equal(a.unbalancedCount,2);
});
test("noncontiguous entry lines", () => {
 const a = analyze(tsv(["A","Cash","10",""],["B","Cash","5",""],["A","Revenue","","10"],["B","Revenue","","5"]));
 assert.equal(a.entryCount,2); assert.equal(a.unbalancedCount,0);
});
test("legacy three-column format", () => {
 const a = analyze(tsv(["Cash","10",""],["Revenue","","10"]));
 assert.equal(a.grouped,false); assert.equal(a.difference,0);
});
test("exact decimal arithmetic", () => {
 assert.equal(analyze(tsv(["Cash","0.10",""],["Revenue","","0.1"])).difference,0);
});
test("duplicate checks scoped to entry ID", () => {
 const a = analyze(tsv(["A","Cash","1",""],["B","Cash","1",""],["B","Cash","1",""]));
 assert.equal(a.notes.filter(n=>n.includes("duplicate")).length,1);
});
test("two-sided and zero rows", () => {
 assert.equal(analyze(tsv(["Cash","1","1"],["Other","",""])).notes.length,2);
});
test("physical row number", () => {
 assert.match(analyze("\nCash\t1\t1").notes[0],/^Row 2:/);
});
test("unbalanced batch", () => {
 assert.equal(analyze("Cash\t10\t").difference,1000);
});
test("CRLF and blank debit or credit", () => {
 assert.equal(analyze("Cash\t1\t\r\nSales\t\t1\r\n").difference,0);
});
test("500 rows accepted", () => {
 assert.equal(analyze(Array(500).fill("Cash\t1\t0").join("\n")).count,500);
});
for (const [name,input] of [
 ["empty",""], ["negative","Cash\t-1\t0"], ["excess decimals","Cash\t1.001\t0"],
 ["mixed width","A\tCash\t1\t\nCash\t1\t0"], ["missing ID","\tCash\t1\t0"],
 ["missing account","\t1\t0"], ["exponent","Cash\t1e3\t0"],
 ["comma","Cash\t1,000\t0"], ["too many rows",Array(501).fill("Cash\t1\t0").join("\n")]
]) test("reject "+name,()=>assert.throws(()=>analyze(input)));

test("aggregate recurring account movements", () => {
 const rows=accountSummary(tsv(["A","Cash","100",""],["A","Sales","","100"],["B","Expense","25",""],["B","Cash","","25"]));
 const cash=rows.find(r=>r.name==="Cash");
 assert.equal(cash.debit,10000); assert.equal(cash.credit,2500);
 assert.equal(cash.netDebit,7500); assert.equal(cash.netCredit,0); assert.equal(cash.count,2);
});
test("credit net movement and zero movement",()=>{
 const rows=accountSummary(tsv(["Revenue","","100"],["Revenue","20",""],["Cash","5","5"]));
 assert.equal(rows.find(r=>r.name==="Revenue").netCredit,8000);
 assert.equal(rows.find(r=>r.name==="Cash").netDebit,0);
 assert.equal(rows.find(r=>r.name==="Cash").netCredit,0);
});
test("account labels are exact and trimmed",()=>{
 const rows=accountSummary(tsv([" Cash ","10",""],["Cash","","5"],["cash","","5"]));
 assert.equal(rows.length,2);assert.equal(rows.find(r=>r.name==="Cash").count,2);
});
test("account totals reconcile to journal totals",()=>{
 const input=tsv(["Cash","10",""],["Revenue","","5"],["Cash","","2"]);
 const rows=accountSummary(input), a=analyze(input);
 assert.equal(rows.reduce((n,r)=>n+r.debit,0),a.debit);
 assert.equal(rows.reduce((n,r)=>n+r.credit,0),a.credit);
 assert.equal(rows.reduce((n,r)=>n+r.netDebit-r.netCredit,0),a.difference);
});
test("invalid journal cannot generate an account report",()=>{
 assert.throws(()=>accountSummary("Cash\t-1\t0"));
});
test("CSV preserves decimal places and escapes quotes",()=>{
 const csv=summaryCsv(accountSummary(tsv(['Office, "A"',"1.2",""])));
 assert.match(csv,/"Office, ""A""",1,1\.20,0\.00,1\.20,0\.00/);
});
test("CSV neutralizes formula-like account names",()=>{
 const csv=summaryCsv(accountSummary(tsv(["=SUM(1)","1",""],["+test","2",""],["@abc","3",""],["-a","4",""])));
 for(const name of ["=SUM(1)","+test","@abc","-a"]) assert.equal(csv.includes("\"'"+name+"\""),true);
});
test("summary sent to backend excludes account names",()=>{
 const a=analyze("Secret account\t10\t0");
 assert.equal(JSON.stringify(a).includes("Secret account"),false);
});

const journal = tsv(["A","Cash","100",""],["A","Revenue","","100"]);
test("opening balances roll forward to closing",()=>{
 const t=trialBalance(journal,tsv(["Cash","500",""],["Capital","","500"]));
 assert.equal(t.rows.find(r=>r.name==="Cash").closeDebit,60000);
 assert.equal(t.rows.find(r=>r.name==="Revenue").closeCredit,10000);
 assert.equal(t.rows.find(r=>r.name==="Capital").closeCredit,50000);
 assert.equal(t.openingDifference,0);assert.equal(t.closingDifference,0);
});
test("closing balance can cross from debit to credit",()=>{
 const t=trialBalance(tsv(["A","Cash","","100"],["A","Expense","100",""]),tsv(["Cash","20",""],["Capital","","20"]));
 const cash=t.rows.find(r=>r.name==="Cash");
 assert.equal(cash.closeDebit,0);assert.equal(cash.closeCredit,8000);
});
test("opening-only accounts and new accounts included",()=>{
 const t=trialBalance(journal,tsv(["Inventory","20",""],["Capital","","20"]));
 assert.equal(t.rows.length,4);
 assert.equal(t.rows.find(r=>r.name==="Inventory").closeDebit,2000);
});
test("opening imbalance propagates",()=>{
 const t=trialBalance(journal,"Cash\t20\t");
 assert.equal(t.openingDifference,2000);assert.equal(t.closingDifference,2000);
});
test("closing difference equals opening plus journal difference",()=>{
 const t=trialBalance("Cash\t2\t","Cash\t20\t");
 assert.equal(t.closingDifference,t.openingDifference+200);
});
test("explicit zero openings accepted",()=>{
 const t=trialBalance(journal,"Cash\t0\t0");
 assert.equal(t.openingDifference,0);assert.equal(t.closingDifference,0);
});
for(const [name,opening] of [["missing",""],["duplicate","Cash\t1\t\nCash\t2\t"],["two-sided","Cash\t1\t2"],["negative","Cash\t-1\t"],["missing account","\t1\t"],["wrong width","Cash\t1"],["excess decimal","Cash\t0.001\t"]]){
 test("reject "+name+" opening",()=>assert.throws(()=>trialBalance(journal,opening)));
}
test("trial CSV contains closing totals",()=>{
 const t=trialBalance(journal,tsv(["Cash","500",""],["Capital","","500"]));
 assert.match(trialCsv(t),/"Total","500\.00","500\.00","100\.00","100\.00","600\.00","600\.00"/);
});
test("trial export protects formula-like account names",()=>{
 const t=trialBalance(journal,"=1+1\t0\t0");
 assert.equal(trialCsv(t).includes("\"'=1+1\""),true);
});
test("exception export escapes embedded quotes",()=>{
 assert.match(reportCsv(["Source","Exception"],[["Journal",'Row "1"']]),/"Journal","Row ""1"""/);
});

test("duplicate references original physical row",()=>{
 const r=inspectJournal("\nA\tCash\t10\t\n\nA\tCash\t10\t");
 const flag=r.exceptions.find(e=>e.code==="J02");
 assert.equal(flag.row,4);assert.equal(flag.relatedRow,2);assert.equal(flag.id,"A");
});
test("entry detail tracks noncontiguous source rows",()=>{
 const r=inspectJournal(tsv(["A","Cash","10",""],["B","Cash","5",""],["A","Sales","","10"]));
 assert.equal(r.entries.find(e=>e.id==="A").rows.join(","),"1,3");
 assert.equal(r.exceptions.find(e=>e.code==="J01").id,"B");
});
test("structured exceptions excluded from API summary",()=>{
 const r=inspectJournal("PRIVATE-ID\tPRIVATE-ACCOUNT\t10\t");
 assert.equal(JSON.stringify(r.summary).includes("PRIVATE"),false);
 assert.equal(r.exceptions[0].severity,"High");
 assert.equal(Object.keys(r.summary).sort().join(","),"count,credit,debit,difference,entryCount,grouped,notes,unbalancedCount");
});
test("identifier length and control characters rejected",()=>{
 assert.throws(()=>analyze("x".repeat(201)+"\t1\t0"));
 assert.throws(()=>analyze("A\u0000B\t1\t0"));
});
test("oversized journal rejected",()=>assert.throws(()=>analyze("x".repeat(1048577))));
test("workpaper distinguishes unchecked controls",()=>{
 const p=workingPaper("Cash\t10\t\nSales\t\t10","",{},[],"2026-12-05T00:00:00Z");
 assert.equal(p.controls.find(c=>c[0]==="Individual entry balance")[1],"Not performed");
 assert.equal(p.controls.find(c=>c[0]==="Closing balance")[1],"Not performed");
});
test("workpaper reports offsetting errors despite balanced total",()=>{
 const p=workingPaper("A\tCash\t10\t\nB\tSales\t\t10","Cash\t0\t0",{},[],"2026-12-05T00:00:00Z");
 assert.equal(p.controls.find(c=>c[0]==="Batch balance")[1],"Pass");
 assert.equal(p.controls.find(c=>c[0]==="Individual entry balance")[1],"Exception");
 assert.equal(p.controls.find(c=>c[0]==="Closing balance")[1],"Pass");
});
test("review disposition never changes arithmetic control",()=>{
 const p=workingPaper("A\tCash\t10\t","",{reference:"GL-001"},[{disposition:"Explained",comment:"Check source"}],"2026-12-05T00:00:00Z");
 assert.equal(p.exceptions[0].disposition,"Explained");
 assert.equal(p.controls[0][1],"Exception");
 assert.match(workpaperCsv(p),/GL-001/);assert.match(workpaperCsv(p),/Check source/);
});
test("workpaper defaults to open and rejects invalid opening",()=>{
 const p=workingPaper("A\tCash\t10\t","",{},[],"2026-12-05T00:00:00Z");
 assert.equal(p.exceptions[0].disposition,"Open");
 assert.throws(()=>workingPaper("Cash\t10\t","Cash\t-1\t0",{},[],""));
});
test("workpaper export neutralizes spreadsheet formulas",()=>{
 const p=workingPaper("A\tCash\t10\t","",{reference:"=1+1"},[{comment:"@formula"}],"2026-12-05T00:00:00Z");
 assert.equal(workpaperCsv(p).includes("\"'=1+1\""),true);
 assert.equal(workpaperCsv(p).includes("\"'@formula\""),true);
});

const {statements,statementsCsv}=require("./statements.js");
const sampleJournal=tsv(["A","Cash","1000",""],["A","Sales revenue","","1000"],["B","Office supplies","80.50",""],["B","Cash","","80.50"]);
const sampleOpening=tsv(["Cash","5000",""],["Capital","","5000"]);
const sampleMapping=tsv(["Cash","current_asset"],["Capital","equity"],["Office supplies","operating_expense"],["Sales revenue","revenue"]);
const metric=(rows,name)=>rows.find(r=>r[0]===name)[1];
test("income statement and balance sheet reconcile",()=>{
 const s=statements(sampleJournal,sampleOpening,sampleMapping);
 assert.equal(metric(s.income,"Net profit"),91950);
 assert.equal(metric(s.balance,"Total assets"),591950);
 assert.equal(metric(s.balance,"Total equity"),591950);
 assert.equal(metric(s.balance,"Reconciliation difference"),0);
 assert.equal(metric(s.ratios,"Net margin"),.9195);
});
test("zero current liabilities gives unavailable current ratio",()=>{
 assert.equal(metric(statements(sampleJournal,sampleOpening,sampleMapping).ratios,"Current ratio"),null);
});
test("missing, duplicate and unknown mapping rejected",()=>{
 for(const map of ["Cash\tcurrent_asset",sampleMapping+"\nCash\tcurrent_asset",sampleMapping+"\nUnknown\tequity",sampleMapping.replace("current_asset","asset")])assert.throws(()=>statements(sampleJournal,sampleOpening,map));
});
test("unbalanced individual entries cannot generate statements",()=>{
 assert.throws(()=>statements("A\tCash\t1\t\nB\tCapital\t\t1",sampleOpening,"Cash\tcurrent_asset\nCapital\tequity"));
});
test("unbalanced opening and ungrouped journal rejected",()=>{
 assert.throws(()=>statements(sampleJournal,"Cash\t100\t",sampleMapping));
 assert.throws(()=>statements("Cash\t1\t\nCapital\t\t1",sampleOpening,"Cash\tcurrent_asset\nCapital\tequity"));
});
test("nominal opening balances rejected",()=>{
 assert.throws(()=>statements(sampleJournal,sampleOpening+"\nOffice supplies\t1\t\nSales revenue\t\t1",sampleMapping));
});
test("contra asset signs reduce assets and loss reduces equity",()=>{
 const j=tsv(["A","Expense","50",""],["A","Accum depreciation","","50"]);
 const o=tsv(["Equipment","100",""],["Capital","","100"]);
 const m=tsv(["Expense","operating_expense"],["Accum depreciation","noncurrent_asset"],["Equipment","noncurrent_asset"],["Capital","equity"]);
 const s=statements(j,o,m);
 assert.equal(metric(s.income,"Net profit"),-5000);assert.equal(metric(s.balance,"Total assets"),5000);assert.equal(metric(s.balance,"Total equity"),5000);
 assert.match(statementsCsv(s),/"Income statement","Net profit","-50"/);
});
test("liability and gross margin ratios",()=>{
 const j=tsv(["A","Cash","100",""],["A","Revenue","","100"],["B","COGS","40",""],["B","Cash","","40"]);
 const o=tsv(["Cash","100",""],["Payable","","50"],["Capital","","50"]);
 const m=tsv(["Cash","current_asset"],["Payable","current_liability"],["Capital","equity"],["Revenue","revenue"],["COGS","cost_of_sales"]);
 const s=statements(j,o,m);
 assert.equal(metric(s.ratios,"Current ratio"),3.2);assert.equal(metric(s.ratios,"Gross margin"),.6);
});

const {csvRows,normalizeImport,suggest,validateProject}=require("./workflow.js");
test("CSV import supports headers and quoted account names",()=>{
 const input=normalizeImport('Entry ID,Account,Debit,Credit\r\nA,"Cash, bank",100,\r\nA,Capital,,100','csv','journal');
 assert.equal(analyze(input).difference,0);
 assert.equal(inspectJournal(input).rows[0].account,"Cash, bank");
});
test("Chinese header and UTF-8 BOM",()=>{
 const input=normalizeImport("\uFEFF凭证号,会计科目,借方,贷方\nA,银行存款,100,\nA,实收资本,,100","csv","journal");
 assert.equal(analyze(input).debit,10000);
});
test("opening import validates debit and credit sides",()=>{
 assert.throws(()=>normalizeImport("Account,Debit,Credit\nCash,1,2","csv","opening"));
 assert.equal(normalizeImport("Account,Debit,Credit\nCash,100,\nCapital,,100","csv","opening"),"Cash\t100\t\nCapital\t\t100");
});
test("malformed CSV is rejected",()=>{
 for(const s of ['"unclosed','a,"x"oops,c','a,b"c,d'])assert.throws(()=>csvRows(s));
});
test("ambiguous categories remain unassigned",()=>{
 assert.equal(suggest("银行存款"),"current_asset");assert.equal(suggest("Cash"),"current_asset");assert.equal(suggest("Other account"),"");
});
const projectExample={schema:1,journal:"A\tCash\t10\t",opening:"",mapping:"",reference:"GL",period:"",preparer:"",decisions:[{disposition:"Explained",comment:"Review"}]};
test("project format validates exception notes",()=>{
 assert.equal(validateProject(projectExample).reference,"GL");
 assert.throws(()=>validateProject({...projectExample,decisions:[...projectExample.decisions,...projectExample.decisions]}));
 assert.throws(()=>validateProject({...projectExample,schema:2}));
});
test("project rejects malformed financial input",()=>{
 assert.throws(()=>validateProject({...projectExample,journal:"Cash\t-1\t0"}));
 assert.throws(()=>validateProject({...projectExample,opening:"Cash\t1\t2"}));
});

const {indicators,compare,comparisonCsv,priorProject,riskFilter}=require("./analytics.js");
test("dashboard uses statement metrics",()=>{
 const report=statements(sampleJournal,sampleOpening,sampleMapping);
 assert.equal(metric(indicators(report),"Net profit"),91950);
 assert.equal(metric(indicators(report),"Total assets"),591950);
});
test("period comparisons preserve amount differences and growth rates",()=>{
 const old=statements(sampleJournal.replaceAll("1000","500"),sampleOpening,sampleMapping);
 const now=statements(sampleJournal,sampleOpening,sampleMapping);
 const c=compare(now,old);
 const revenue=c.amounts.find(x=>x.label==="Revenue");
 assert.equal(revenue.prior,50000);assert.equal(revenue.current,100000);
 assert.equal(revenue.change,50000);assert.equal(revenue.rate,1);
 assert.equal(c.ratios.find(x=>x.label==="Current ratio").change,null);
 assert.equal(Math.round(c.ratios.find(x=>x.label==="Net margin").change*10000),805);
});
test("growth is undefined with zero or negative prior amount",()=>{
 const report=statements(sampleJournal,sampleOpening,sampleMapping);
 for(const base of [0,-100]){
  const old={...report,income:report.income.map(r=>r[0]==="Revenue"?[r[0],base]:r)};
  assert.equal(compare(report,old).amounts.find(x=>x.label==="Revenue").rate,null);
 }
});
test("prior project is recalculated and validated",()=>{
 const p={...projectExample,journal:sampleJournal,opening:sampleOpening,mapping:sampleMapping,decisions:[],period:"2025-12-31"};
 const prior=priorProject(p);assert.equal(prior.period,"2025-12-31");
 assert.equal(metric(prior.report.income,"Net profit"),91950);
 assert.throws(()=>priorProject({...p,mapping:""}));
});
test("comparison export retains unavailable ratios and signed changes",()=>{
 const a=statements(sampleJournal,sampleOpening,sampleMapping);
 const csv=comparisonCsv(compare(a,a));
 assert.match(csv,/"Revenue","1000","1000","0","0"/);
 assert.match(csv,/"Current ratio","N\/A","N\/A","N\/A","x"/);
});
test("exception filtering combines rule disposition and search",()=>{
 const e={code:"J01",note:"Entry mismatch",id:"A",account:"Cash",row:2,relatedRow:1};
 const d={disposition:"Open",comment:"Check supporting invoice"};
 assert.equal(riskFilter("J01","Open","cash",e,d),true);
 assert.equal(riskFilter("J01","Open","INVOICE",e,d),true);
 assert.equal(riskFilter("J02","","",e,d),false);
 assert.equal(riskFilter("","Explained","",e,d),false);
});

const audit=require("./audit.js");
const auditOptions={start:"2026-01-01",end:"2026-12-31",threshold:"10000",days:"7",from:"09:00",to:"18:00",pairs:""};
const auditLine=(id,posting,account,dr,cr,meta={})=>[id,posting,meta.time||"",account,dr,cr,meta.preparer||"",meta.vendor||"",meta.invoice||"",meta.ref||"",meta.payment||""].join("\t");
const auditPair=(id,posting,value,meta={})=>[auditLine(id,posting,"Expense",value,"",meta),auditLine(id,posting,"Bank","",value)].join("\n");
const auditInput=[auditPair("A","2026-12-25","10000",{time:"2026-12-25T18:00",vendor:"Vendor",invoice:"INV",ref:"P1",payment:"10000"}),auditPair("B","2026-12-24","10000",{time:"2026-12-24T09:00",vendor:"vendor",invoice:"inv",ref:"P2",payment:"10000"}),auditPair("C","2027-01-01","20")].join("\n");
test("audit population aggregates journal entries and traces records",()=>{
 const p=audit.parse(auditInput);assert.equal(p.rowCount,6);assert.equal(p.entries.length,3);assert.equal(p.totalDebit,2002000);assert.equal(p.totalCredit,2002000);assert.equal(p.entries[1].lines[0].row,3);
});
test("audit validates real calendar dates and amount precision",()=>{
 for(const s of [auditPair("A","2026-02-29","1"),auditPair("A","2026-12-01","1.001"),auditPair("A","2026-12-01","-1")])assert.throws(()=>audit.parse(s));
});
test("audit rejects contradictory metadata",()=>{
 assert.throws(()=>audit.parse([auditLine("A","2026-01-01","Expense","5","",{vendor:"A"}),auditLine("A","2026-01-01","Bank","","5",{vendor:"B"})].join("\n")));
 assert.throws(()=>audit.parse([auditLine("A","2026-01-01","Expense","5",""),auditLine("A","2026-01-02","Bank","","5")].join("\n")));
});
test("audit screening includes threshold, cutoff, timestamp, payment and period",()=>{
 const r=audit.screen(audit.parse(auditInput),auditOptions);
 const has=(id,code)=>r.flags.some(f=>f.id===id&&f.code===code);
 assert.equal(has("A","A01"),true);assert.equal(has("A","A02"),true);assert.equal(has("B","A02"),false);
 assert.equal(has("A","A03"),true);assert.equal(has("B","A03"),false);assert.equal(has("C","A04"),true);
 assert.equal(has("A","A05"),true);assert.equal(has("B","A05"),true);assert.equal(r.coverage.timestamp,2);assert.equal(r.coverage.payment,2);assert.equal(r.flaggedCount,3);
});
test("audit weekend and half-open working hours",()=>{
 const p=audit.parse(auditPair("A","2026-12-26","1",{time:"2026-12-26T12:00"}));
 assert.equal(audit.screen(p,auditOptions).flags.some(f=>f.code==="A03"),true);
});
test("duplicate payment needs complete metadata and separate payment references",()=>{
 const m={vendor:"Vendor",invoice:"INV",ref:"P1",payment:"100"};
 const p=audit.parse([auditPair("A","2026-01-01","100",m),auditPair("B","2026-01-02","100",m),auditPair("C","2026-01-03","100",{vendor:"Vendor",invoice:"INV",ref:"P2"})].join("\n"));
 const r=audit.screen(p,auditOptions);
 assert.equal(r.flags.filter(f=>f.code==="A05").length,0);assert.equal(r.flags.filter(f=>f.code==="A08").length,2);assert.equal(r.coverage.payment,2);
});
test("configured account pairing requires opposite sides and imbalance is separate",()=>{
 const p=audit.parse([auditLine("A","2026-01-01","Expense","10",""),auditLine("A","2026-01-01","Bank","","9")].join("\n"));
 const r=audit.screen(p,{...auditOptions,pairs:"Expense\tBank"});
 assert.equal(r.flags.some(f=>f.code==="A06"),true);assert.equal(r.flags.some(f=>f.code==="A07"),true);
 assert.equal(audit.screen(p,{...auditOptions,pairs:"Expense\tCash"}).flags.some(f=>f.code==="A06"),false);
});
test("invalid audit rule parameters are rejected",()=>{
 const p=audit.parse(auditInput);
 for(const o of [{days:"0"},{threshold:"0"},{start:"2027-01-01"},{from:"20:00"},{pairs:"Expense"}])assert.throws(()=>audit.screen(p,{...auditOptions,...o}));
});
test("seeded sample is reproducible regardless of population order",()=>{
 const p=audit.parse(auditInput),a=audit.sample(p,2,"2026","random").map(e=>e.id).join(",");
 const b=audit.sample({...p,entries:[...p.entries].reverse()},2,"2026","random").map(e=>e.id).join(",");
 assert.equal(a,b);assert.equal(new Set(a.split(",")).size,2);
 assert.throws(()=>audit.sample(p,4,"1","random"));assert.throws(()=>audit.sample(p,1,"4294967296","random"));
 assert.equal(audit.sample(p,1,"","largest")[0].id,"A");
});
test("audit CSV header and source record numbering",()=>{
 const csv=audit.HEADERS.join(",")+"\nA,2026-12-01,,Expense,10,,,,,,\nA,2026-12-01,,Bank,,10,,,,,";
 const p=audit.parse(csv,"csv");assert.equal(p.rowCount,2);assert.equal(p.entries[0].lines[0].row,1);
});
test("audit export records scope, all flags and selection",()=>{
 const p=audit.parse(auditInput),r=audit.screen(p,auditOptions),s=audit.sample(p,2,"2026","random");
 const csv=audit.exportPaper(p,r,auditOptions,s,"random","2026",["=formula"],{reference:"GL",createdAt:"2026-12-05T00:00:00Z"});
 assert.match(csv,/Seed \(random only\)/);assert.match(csv,/Selected entry ID/);assert.match(csv,/A05/);assert.match(csv,/"'=formula"/);
});
