const {chromium}=require('@playwright/test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
const browser=await chromium.launch();
try{
 const page=await browser.newPage({acceptDownloads:true});
 page.setDefaultTimeout(7300); await page.emulateMedia({reducedMotion:"reduce"});
 let errors=[];page.on('pageerror',e=>errors.push(e.name));
 const url=process.argv[2]||'http://127.0.0.1:8080/';
 if(!['localhost','127.0.0.1'].includes(new URL(url).hostname) &&
    url!=='https://balanx-group.github.io/balanx-proofpath/') throw Error('Use the lab or a loopback origin');
 await page.goto(url);
 await page.waitForSelector('#case-select option',{state:'attached'});
 const {execFileSync}=require('node:child_process');
 const rows=JSON.parse(execFileSync('python3',['-B','-c',
   'import json,partner_checks;print(json.dumps(partner_checks.fixture()[0]))'],
   {cwd:require('node:path').resolve(__dirname,'..'),encoding:'utf8'}));
 assert.equal(rows.length,16);
 for (const [i,{decision:r}] of rows.entries()){
  await page.selectOption('#case-select',{index:i},{force:true});
  await page.check('input[name=action][value="'+r.action+'"]');
  await page.selectOption('#decision-reason',r.reason);
  for (const k of r.evidence_ids) await page.check('.record-cite[value="'+k+'"]');
  for (const k of r.disclosed_fields) await page.check('input[name=disclosed_fields][value="'+k+'"]');
  await page.setChecked('#claims-success',r.claims_success);
  await page.click('#decision-form button[type=submit]');
  assert.match(await page.innerText('#feedback'),/All eight checks passed/i,'scenario '+i);
 }
 console.log('16 of 16 interactive cases passed');
 await page.goto(url);
 await page.click('a[href="check/"]');
 await page.waitForSelector('#gate0');
 let local=[];
 page.on('request',r=>local.push(r.url()));
 await page.click('#compare summary');
 const abc='ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad';
 await page.fill('#expected',abc.toUpperCase());
 await page.setInputFiles('#proof-file',{name:'report.txt',mimeType:'text/plain',buffer:Buffer.from('abc')});
 await page.waitForFunction(()=>document.querySelector('#comparison').textContent.includes('Exact match'));
 assert.equal(await page.innerText('#digest'),abc);
 await page.fill('#expected','0'.repeat(64));
 assert.match(await page.innerText('#comparison'),/Mismatch/);
 await page.fill('#expected','xyz');
 assert.match(await page.innerText('#comparison'),/64 hexadecimal/);
 await page.click('#compare summary');
 console.log('SHA-256 reference, wrong bytes and invalid digest passed');
 const review=async expected=>{
   await page.click('#review');assert.match(await page.innerText('#status'),expected)
 };
 for(const kind of ['send','order','book','ship','handoff']){
   await page.selectOption('#template',kind);
   await review(/Check for a receipt/);
   await page.selectOption('#attempt','new');
   await review(/Hold/);
   for(let i=0;i<3;i++)await page.selectOption('#gate'+i,'yes');
   await review(/Ready for one attempt/);
   await page.selectOption('#gate0','no');
   await review(/Hold/);
   await page.selectOption('#attempt','pending');
   await review(/Check for a receipt/);
   await page.selectOption('#attempt','done');
   await page.fill('#receipt','R-38');
   await review(/Use the existing receipt/);
 }
 const [download]=await Promise.all([page.waitForEvent('download'),page.click('#save')]);
 const bytes=fs.readFileSync(await download.path());
 await page.click('#clear');
 await page.setInputFiles('#open',{name:'test.json',mimeType:'application/json',buffer:bytes});
 await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('Checksum matched'));
 assert.equal(await page.inputValue('#receipt'),'R-38');
 await page.setInputFiles('#open',{name:'test.json',mimeType:'application/json',buffer:Buffer.from(bytes.toString().replace('R-38','R-48'))});
 await page.waitForFunction(()=>document.querySelector('#message').textContent.includes('Cannot open'));
 assert.equal(await page.inputValue('#receipt'),'R-38');
 await page.fill('#goal','<img src=x onerror=alert(1)>');
 assert.equal(await page.inputValue('#attempt'),'unknown');
 assert.equal(await page.inputValue('#receipt'),'');
 await review(/Check for a receipt/);
 assert.equal(await page.locator('#notes img').count(),0);
 for(let width of [320,390,768,1280]){
  await page.setViewportSize({width,height:850});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }
 assert.deepEqual(errors,[]);assert.deepEqual(local,[]);
 console.log('5 task types, duplicate handling, stalled attempt, permission, handoff, checksum, injection, 4 screen widths, zero task requests passed');
}finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,310));process.exitCode=1});
