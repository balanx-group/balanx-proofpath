// Files never leave this page. A changed reference invalidates a previous match.
const file=document.getElementById('proof-file');
const expected=document.getElementById('expected');
const verdict=document.getElementById('comparison');
const code=document.getElementById('digest');
let epoch=0;
function compare(){
  const pin=expected.value.trim().toLowerCase();
  verdict.textContent=!code.textContent?'Choose a file to calculate its SHA-256.':
    !pin?'Fingerprint calculated. Compare with a trusted source.':
    !/^[0-9a-f]{64}$/.test(pin)?'Enter exactly 64 hexadecimal characters.':
    pin===code.textContent?'Exact match. The bytes match the supplied fingerprint.':
    'Mismatch. Check the file version and the reference before using it.';
}
expected.oninput=compare;
function forget(){
  epoch++;
  code.textContent='';
  file.value=expected.value='';
  compare();
}
document.getElementById('clear')?.addEventListener('click',forget);
document.getElementById('open')?.addEventListener('change',forget);
window.addEventListener('pageshow',e=>{if(e.persisted)forget();});
file.onchange=async()=>{
  const source=file.files[0],revision=++epoch;
  code.textContent='';
  if(!source)return compare();
  if(source.size>32*1024*1024){verdict.textContent='Select a file up to 32 MiB.';return;}
  verdict.textContent='Calculating locally…';
  try{
    const result=await crypto.subtle.digest('SHA-256',await source.arrayBuffer());
    if(revision!==epoch)return;
    code.textContent=Array.from(new Uint8Array(result),b=>b.toString(16).padStart(2,'0')).join('');
    compare();
  }catch{
    if(revision===epoch)verdict.textContent='Cannot calculate a fingerprint. Use HTTPS or localhost and select the file again.';
  }
};
export {compare, forget};
