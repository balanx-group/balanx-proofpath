const {chromium}=require('@playwright/test');
const assert=require('node:assert/strict');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({viewport:{width:340,height:790}});
  const base=process.argv[2]||'http://127.0.0.1:8080/';
  if(!['localhost','127.0.0.1'].includes(new URL(base).hostname)&&base!=='https://balanx-group.github.io/balanx-proofpath/')throw Error('Use the lab or loopback');
  const faults=[], seen=[];
  page.on('pageerror',e=>faults.push(e.name));
  page.on('request',r=>{if(r.url().startsWith('https://api.github.com/'))seen.push(r.url())});
  await page.goto(new URL('check/release.html',base).href);
  await page.waitForLoadState('networkidle');
  assert.deepEqual(seen,[]);
  async function run(){
    await page.click('#run');
    await page.waitForFunction(()=>!document.querySelector('#run').disabled);
    return page.innerText('#outcome')
  }
  await page.fill('#repo','https://private.invalid/path');
  assert.match(await run(),/Check the name/);
  assert.equal(seen.length,0);
  await page.fill('#repo','balanx-group/balanx-proofpath');
  await page.fill('#tag','v0.1.1');
  assert.match(await run(),/Published release found/);
  await page.setInputFiles('#proof-file',path.resolve(__dirname,'../balanx-proofpath-lab-0.1.1.zip'));
  await page.waitForFunction(()=>document.querySelector('#comparison').textContent.includes('Exact match'),null,{timeout:5000});
  assert.equal(seen.length,2);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  console.log('Public repository, matching published release and ZIP digest passed');
  const [dl]=await Promise.all([page.waitForEvent('download'),page.click('#export')]);
  const receipt=JSON.parse(require('node:fs').readFileSync(await dl.path()));
  assert.equal(receipt.tag,'v0.1.1');
  assert.equal(receipt.assets[0].sha256,await page.innerText('#digest'));
  await page.fill('#tag','');
  assert(await page.isHidden('#proof'));
  assert.equal(await page.innerText('#digest'),'');
  await page.route('https://api.github.com/**',r=>r.fulfill({status:403,body:'denied'}));
  assert.match(await run(),/unverified/);
  assert(await page.isHidden('#proof'));
  await page.route('https://api.github.com/**',r=>r.fulfill({json:{private:true,full_name:'balanx-group/balanx-proofpath'}}));
  assert.match(await run(),/unverified/);
  assert(await page.isHidden('#proof'));
  assert.deepEqual(faults,[]);
  console.log('Invalid origin, proof invalidation, download, 403 and private metadata passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,240));process.exitCode=1});
