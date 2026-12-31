import {checks, examples, evaluate, validate, fingerprint} from './policy.mjs';
const $=id=>document.getElementById(id);
const fields=['action','goal','ref'];
const gates=checks.map(([title],i)=>{
  const label=document.createElement('label'), input=document.createElement('select');
  label.textContent=title;
  input.id='gate'+i;
  input.add(new Option('Needs review','unknown'));
  input.add(new Option('Confirmed','yes'));
  input.add(new Option('Issue found','no'));
  label.append(input);
  $('criteria').append(label);
  return input;
});
let record, generation=0;
function resetReview() {
  generation++;
  record=undefined;
  $('notes').hidden=true;
  $('note').textContent='';
  $('status').textContent='Review pending';
  $('why').textContent='Review your current answers to see the next step.';
  $('gaps').replaceChildren();
  $('message').textContent='';
  $('receiptLabel').hidden=$('attempt').value!=='done';
  $('receipt').required=!$('receiptLabel').hidden;
  if ($('receiptLabel').hidden) $('receipt').value='';
}
function clearChecks() {
  gates.forEach(input=>input.value='unknown');
  $('attempt').value='unknown';
  $('receipt').value='';
  resetReview();
}
function start(name='') {
  $('task').reset();
  $('template').value=name;
  fields.forEach((id,i)=>$(id).value=examples[name]?.[i]||'');
  clearChecks();
  $('action').focus();
}
$('template').onchange=()=>start($('template').value);
$('clear').onclick=()=>start();
$('task').oninput=e=>{
  if (fields.includes(e.target.id)) {
    $('template').value='';
    clearChecks();
  } else resetReview();
};
$('task').onchange=e=>{if(e.target.tagName==='SELECT') resetReview();};
function review(task) {
  const r=evaluate(task);
  $('status').textContent=r.title;
  $('why').textContent=r.reason;
  $('gaps').replaceChildren(...r.gaps.map(hint=>{
    const li=document.createElement('li');
    li.textContent=hint;
    return li;
  }));
  $('note').textContent=[task.ref+' · '+task.action,'Expected proof: '+task.goal,
    'Next step: '+r.title,r.reason,...r.gaps,
    ...(task.receipt?['Reported receipt: '+task.receipt]:[]),
    'Based on user entries. No external action performed by ProofPath.'].join('\n');
  record=task;
  $('notes').hidden=false;
}
$('task').onsubmit=e=>{
  e.preventDefault();
  try {
    const [action,goal,ref]=fields.map(id=>$(id).value.trim());
    review(validate({action,goal,ref,checks:gates.map(el=>el.value),
      attempt:$('attempt').value,receipt:$('receipt').value.trim()}));
    if(matchMedia('(max-width:760px)').matches) $('status').scrollIntoView({block:'center'});
  } catch { $('message').textContent='Use visible text for each required field.'; }
};
$('save').onclick=async()=>{
  const task=record;
  if (!task) return;
  try {
    const sha256=await fingerprint(task);
    if(task!==record)return;
    const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,task,sha256},null,2)],{type:'application/json'}));
    const link=document.createElement('a');
    link.href=url;
    link.download='ProofPath-'+sha256.slice(0,12)+'.json';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),2000);
    $('message').textContent='Record prepared. Keep this file private.';
  } catch { $('message').textContent='Save requires a secure browser context. Copy the note instead.'; }
};
$('copy').onclick=async()=>{
  try {
    await navigator.clipboard.writeText($('note').textContent);
    $('message').textContent='Note copied.';
  } catch { $('message').textContent='Select the note and copy it manually.'; }
};
$('open').onchange=async()=>{
  const f=$('open').files[0];
  $('open').value='';
  if (!f)return;
  const revision=++generation;
  try {
    if(f.size>16384)throw Error();
    const data=JSON.parse(await f.text());
    if(data.version!==1||Object.keys(data).sort().join()!=='sha256,task,version'||
       await fingerprint(data.task)!==data.sha256)throw Error();
    if(revision!==generation)return;
    const t=data.task;
    start();
    for(const id of fields)$(id).value=t[id];
    // Never silently carry approval forward, or forget an unresolved attempt.
    $('attempt').value=t.attempt==='new'?'unknown':t.attempt;
    $('receipt').value=t.receipt;
    resetReview();
    review({...t,attempt:$('attempt').value,checks:gates.map(g=>g.value)});
    $('message').textContent='Checksum matched. Recheck current conditions. Any reported receipt is retained.';
  } catch {
    if(revision===generation)$('message').textContent='Cannot open this record. Check its format and checksum. Your task is intact.';
  }
};
window.addEventListener('pageshow',e=>{if(e.persisted)clearChecks();});
