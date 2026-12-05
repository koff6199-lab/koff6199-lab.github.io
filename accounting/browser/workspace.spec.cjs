const {test,expect}=require('@playwright/test');
test.beforeEach(async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/accounting/');
 await expect(page.locator('#debit')).toHaveText('1,080.50');
 await expect(page.locator('#difference')).toHaveText('0.00');
 expect(errors).toEqual([]);
});
test('review, trial balance, statements and export',async({page})=>{
 await page.locator('#openSample').click();
 await page.locator('#buildTrial').click();
 await expect(page.locator('#trialStatus')).toContainText('Closing difference: 0.00');
 await page.locator('#mapExample').click();
 await page.locator('#buildStatements').click();
 await expect(page.locator('#statementStatus')).toContainText('Statements reconcile to zero');
 await expect(page.locator('#statementIncome tr').filter({hasText:'Net profit'})).toContainText('919.50');
 await expect(page.locator('#statementBalance tr').filter({hasText:'Total assets'})).toContainText('5,919.50');
 const downloaded=page.waitForEvent('download');
 await page.locator('#statementExport').click();
 expect((await downloaded).suggestedFilename()).toBe('ledger-financial-statements.csv');
 await page.locator('#opening').fill('Cash\t1\t0');
 await expect(page.locator('#statementExport')).toBeDisabled();
 await expect(page.locator('#trialExport')).toBeDisabled();
});
test('exception workpaper and stale results invalidation',async({page})=>{
 await page.locator('#sampleIssues').click();
 await expect(page.locator('#groupStatus')).toContainText('2 unbalanced entries');
 await expect(page.locator('#workRows tr')).toHaveCount(3);
 await page.locator('#workRows select').first().selectOption('Explained');
 await page.locator('#paperExport').click();
 await expect(page.locator('#workStatus')).toContainText('Add a review note');
 await page.locator('#workRows input').first().fill('Follow up with source ledger');
 const download=page.waitForEvent('download');
 await page.locator('#paperExport').click();
 expect((await download).suggestedFilename()).toBe('ledger-review-workpaper.csv');
 await page.locator('#entries').fill('Cash\t-1\t0');
 await expect(page.locator('#paperExport')).toBeDisabled();
 await page.locator('#run').click();
 await expect(page.locator('#status')).toContainText('non-negative');
});
test('file import, classification validation and clear',async({page})=>{
 await page.locator('#file').setInputFiles({name:'sample.tsv',mimeType:'text/tab-separated-values',buffer:Buffer.from('A\tCash\t20\t\nA\tCapital\t\t20')});
 await expect(page.locator('#debit')).toHaveText('20.00');
 await page.locator('#opening').fill('Cash\t0\t0');
 await page.locator('#mapTemplate').click();
 await expect(page.locator('#mapping')).toHaveValue(/Capital\t/);
 await page.locator('#buildStatements').click();
 await expect(page.locator('#statementExport')).toBeDisabled();
 await page.locator('#mapping').fill('Cash\tcurrent_asset\nCapital\tequity');
 await page.locator('#buildStatements').click();
 await expect(page.locator('#statementStatus')).toContainText('Statements reconcile to zero');
 await page.locator('#clear').click();
 await expect(page.locator('#entries')).toBeEmpty();
 await expect(page.locator('#opening')).toBeEmpty();
 await expect(page.locator('#mapping')).toBeEmpty();
 await expect(page.locator('#statementExport')).toBeDisabled();
});
test('responsive layout and local prompt',async({page})=>{
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1)).toBe(true);
 await page.locator('#prompt').click();
 await expect(page.locator('#output')).toContainText('1,080.50');
 await expect(page.locator('#output')).not.toContainText('Cash');
});

test('guided workflow creates all reports',async({page})=>{
 await page.locator('#fullExample').click();
 await expect(page.locator('#workflowStatus')).toContainText('Reports generated');
 await expect(page.locator('#statementIncome tr').filter({hasText:'Net profit'})).toContainText('919.50');
 await expect(page.locator('#classRows select')).toHaveCount(4);
 await expect(page.locator('#statementExport')).toBeEnabled();
});
test('CSV imports and category suggestions',async({page})=>{
 await page.locator('#file').setInputFiles({name:'journal.csv',mimeType:'text/csv',buffer:Buffer.from('Entry ID,Account,Debit,Credit\nA,Cash,20,\nA,Capital,,20')});
 await expect(page.locator('#debit')).toHaveText('20.00');
 await page.locator('#openingFile').setInputFiles({name:'opening.csv',mimeType:'text/csv',buffer:Buffer.from('Account,Debit,Credit\nCash,0,0')});
 await expect(page.locator('#openingFileStatus')).toContainText('Opening balances loaded');
 await page.locator('#classify').click();
 await page.locator('#applySuggestions').click();
 await expect(page.locator('#classStatus')).toContainText('0 of 2');
 await page.locator('#generateAll').click();
 await expect(page.locator('#workflowStatus')).toContainText('Reports generated');
});
test('project save and restore',async({page})=>{
 await page.locator('#fullExample').click();
 const downloaded=page.waitForEvent('download');
 await page.locator('#saveProject').click();
 const file=await downloaded;
 expect(file.suggestedFilename()).toBe('ledger-project.json');
 const path=await file.path();
 await page.locator('#clear').click();
 page.once('dialog',d=>d.accept());
 await page.locator('#projectFile').setInputFiles(path);
 await expect(page.locator('#workflowStatus')).toContainText('Project restored');
 await expect(page.locator('#statementIncome tr').filter({hasText:'Net profit'})).toContainText('919.50');
});

test('dashboard, comparable periods and export',async({page})=>{
 await page.locator('#fullExample').click();
 await expect(page.locator('#dashboard .dashboard-card')).toHaveCount(7);
 await expect(page.locator('#dashboard .dashboard-card').filter({hasText:'Net profit'})).toContainText('919.50');
 await page.locator('#period').fill('2026-12-31');
 const prior={schema:1,journal:'J001\tCash\t500\t\nJ001\tSales revenue\t\t500\nJ002\tOffice supplies\t80.50\t\nJ002\tCash\t\t80.50',opening:'Cash\t5000\t\nCapital\t\t5000',mapping:'Cash\tcurrent_asset\nCapital\tequity\nOffice supplies\toperating_expense\nSales revenue\trevenue',reference:'Prior',period:'2025-12-31',preparer:'',decisions:[]};
 await page.locator('#priorFile').setInputFiles({name:'prior.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(prior))});
 await expect(page.locator('#comparisonStatus')).toContainText('2025-12-31');
 await expect(page.locator('#compareExport')).toBeDisabled();
 await page.locator('#comparable').check();
 await expect(page.locator('#compareRows tr').filter({has:page.getByRole('rowheader',{name:'Revenue',exact:true})})).toContainText('100.00%');
 const downloaded=page.waitForEvent('download');
 await page.locator('#compareExport').click();
 expect((await downloaded).suggestedFilename()).toBe('ledger-period-comparison.csv');
 await page.locator('#opening').fill('Cash\t1\t0');
 await expect(page.locator('#compareExport')).toBeDisabled();
 await expect(page.locator('#printReport')).toBeDisabled();
});
test('exception filters and printable report',async({page})=>{
 await page.locator('#sampleIssues').click();
 await page.locator('#ruleFilter').selectOption('J01');
 await expect(page.locator('#workRows tr:visible')).toHaveCount(2);
 await page.locator('#exceptionSearch').fill('no matching account');
 await expect(page.locator('#workRows tr:visible')).toHaveCount(0);
 await page.locator('#fullExample').click();
 await page.evaluate(()=>{window.print=()=>{}});
 await page.locator('#printReport').click();
 await expect(page.locator('#printArea')).toContainText('Income statement');
 await expect(page.locator('#printArea')).toContainText('919.50');
});
test('CSV template downloads',async({page})=>{
 const downloaded=page.waitForEvent('download');
 await page.locator('#journalTemplate').click();
 expect((await downloaded).suggestedFilename()).toBe('ledger-journal-template.csv');
});
