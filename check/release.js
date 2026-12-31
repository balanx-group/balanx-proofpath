import {compare, forget} from './evidence.js';
const el=id=>document.getElementById(id);
let pending, report;
function invalidate(){
  pending?.abort();
  pending=null;
  report=null;
  el('asset').replaceChildren();
  el('compare').hidden=el('proof').hidden=true;
  el('record').textContent='';
  el('view').removeAttribute('href');
  el('run').disabled=false;
  forget();
  show('Waiting for a check','Check the public record before relying on a release.');
}
function show(title,reason){
  el('outcome').textContent=title;
  el('reason').textContent=reason;
}
function validTag(t){
  return typeof t==='string'&&/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(t)&&!t.includes('..');
}
async function read(url,signal){
  const r=await fetch(url,{credentials:'omit',cache:'no-store',redirect:'error',
    referrerPolicy:'no-referrer',signal,headers:{Accept:'application/vnd.github+json'}});
  if(!r.ok){
    await r.body?.cancel();
    throw Error(r.status===404?'No accessible record found. Check the public name or tag.':
      'GitHub returned HTTP '+r.status+'. The release is unverified. Check again later.');
  }
  if(!r.headers.get('content-type')?.startsWith('application/json')||!r.body)throw Error();
  let body='',size=0;
  const reader=r.body.getReader(), decoder=new TextDecoder('utf-8',{fatal:true});
  try {
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>1048576)throw Error();
      body+=decoder.decode(value,{stream:true});
    }
    return JSON.parse(body+decoder.decode());
  } finally {await reader.cancel().catch(()=>{});}
}

el('lookup').oninput=invalidate;
el('asset').onchange=()=>{
  el('expected').value=el('asset').value;
  compare();
};
el('lookup').onsubmit=async event=>{
  event.preventDefault();
  invalidate();
  const repo=el('repo').value.trim(), tag=el('tag').value.trim();
  if(!/^[a-z\d][a-z\d-]{0,38}\/[a-z\d][a-z\d._-]{0,99}$/i.test(repo)||repo.includes('..')||(tag&&!validTag(tag))){
    show('Check the name','Use owner/repository and an optional simple tag. Links, private data and tokens are out of scope.');return;
  }
  const current=pending=new AbortController();
  el('run').disabled=true;
  const timer=setTimeout(()=>current.abort(),15000);
  try{
    show('Checking GitHub…','Reading public repository and release metadata.');
    const api='https://api.github.com/repos/'+repo;
    const info=await read(api,current.signal);
    if(info.private!==false||info.visibility!=='public'||info.full_name?.toLowerCase()!==repo.toLowerCase())throw Error();
    const source=api+'/releases/'+(tag?'tags/'+tag:'latest');
    const r=await read(source,current.signal);
    if(current!==pending)return;
    if(r.draft!==false||typeof r.prerelease!=='boolean'||!validTag(r.tag_name)||(tag&&tag!==r.tag_name)||
       !Number.isSafeInteger(r.id)||r.id<=0||typeof r.published_at!=='string'||!Number.isFinite(Date.parse(r.published_at))||
       !Array.isArray(r.assets))throw Error();
    const assets=r.assets.filter(a=>a?.state==='uploaded'&&/^sha256:[a-f0-9]{64}$/.test(a.digest)&&
        Number.isSafeInteger(a.size)&&a.size>=0&&typeof a.name==='string'&&/^[a-z0-9][a-z0-9 ._-]{0,160}$/i.test(a.name))
       .map(a=>({name:a.name,bytes:a.size,sha256:a.digest.slice(7)}));
    report={schema:'ProofPath/public-release/1',observed_at:new Date().toISOString(),repository:info.full_name,
      repository_url:api,release_url:source,release_id:r.id,tag:r.tag_name,published_at:r.published_at,
      prerelease:r.prerelease,assets,scope:'Public GitHub metadata. Local file comparisons are separate.'};
    el('view').href='https://github.com/'+repo+'/releases/tag/'+r.tag_name;
    el('record').textContent=[info.full_name,r.tag_name,'Published '+r.published_at,'Checked '+report.observed_at,
      ...assets.map(a=>a.name+' · '+a.bytes+' bytes\n'+a.sha256)].join('\n');
    el('proof').hidden=false;
    show(r.prerelease?'Prerelease found':'Published release found',assets.length?
      'Choose a local copy to check the exact file bytes.':'No comparable published SHA-256 was found for these assets.');
    if(assets.length){
      assets.forEach(a=>el('asset').add(new Option(a.name,a.sha256)));
      el('asset').onchange();
      el('compare').hidden=false;
      el('compare').open=true;
    }
  }catch(error){
    if(pending===current){
      const reason=/^(No accessible record found\.|GitHub returned HTTP \d{3}\.)/.test(error.message)?error.message:
        'No usable response. Check connectivity, repository visibility and the tag.';
      invalidate();
      show('Release unverified',reason);
    }
  }finally{
    clearTimeout(timer);
    if(pending===current)el('run').disabled=false;
  }
};
el('export').onclick=()=>{
  if(!report)return;
  const a=document.createElement('a');
  const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
  a.download='ProofPath-release-'+report.release_id+'.json';
  a.href=url;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
};
window.addEventListener('pageshow',e=>{if(e.persisted)invalidate();});
