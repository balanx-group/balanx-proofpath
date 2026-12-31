export const checks = [
  ['Permission', 'Confirm who can authorize this action and its scope.'],
  ['Current evidence', 'Check the latest version and resolve any conflicting records.'],
  ['Necessary information only', 'Remove any fields the recipient does not need.']
];

export const examples = {
  send: ['Send the approved quote to the buyer', 'Buyer acknowledges the correct version', 'QUOTE-17'],
  book: ['Reserve one appointment for Tuesday at 2 pm', 'Confirmed time and booking number', 'BOOK-24'],
  ship: ['Deploy the reviewed build to staging', 'Deployment ID, matching commit and passing health check', 'BUILD-42'],
  order: ['Order two replacement parts', 'Seller confirms quantity, total and order number', 'PARTS-12'],
  handoff: ['Transfer the evening shift to the next lead', 'The next lead acknowledges the open items', 'SHIFT-09']
};

export function evaluate(task) {
  const gaps = checks.filter((_,i)=>task.checks[i] !== 'yes').map(([,hint])=>hint);
  if (task.attempt === 'done' && task.receipt.trim()) {
    return {title:'Use the existing receipt', reason:'You reported a matching confirmation. Keep it with this task and avoid repeating the action.', gaps:[]};
  }
  if (task.attempt === 'done' || task.attempt === 'pending' || task.attempt === 'unknown') {
    return {title:'Check for a receipt', reason:'Look up the task reference in the receiving system before trying again. A timeout can hide a successful action.', gaps};
  }
  if (task.attempt !== 'new' || gaps.length || task.checks.length !== checks.length)
    return {title:'Hold this task',reason:'Resolve the open checks before proceeding.',gaps};
  return {title:'Ready for one attempt',reason:'Your checks are complete. Perform the action in the original system, then return with the receipt.',gaps};
}

export function validate(t) {
  const validString = (v,n) => typeof v === 'string' && v.length <= n && !/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(v);
  if (!t || Object.keys(t).sort().join() !== 'action,attempt,checks,goal,receipt,ref' ||
      ![t.action,t.goal,t.ref].every(x=>validString(x,160)&&x.trim()) || t.ref.length>80 ||
      !validString(t.receipt,145) || (t.attempt==='done')!==Boolean(t.receipt.trim()) ||
      !['unknown','new','pending','done'].includes(t.attempt) ||
      !Array.isArray(t.checks) || t.checks.length!==checks.length ||
      !t.checks.every(x=>['unknown','no','yes'].includes(x))) throw Error('Invalid task');
  return t;
}

export async function fingerprint(task) {
  validate(task);
  const bytes=new TextEncoder().encode(JSON.stringify(['ProofPath/1',task.action,task.goal,task.ref,task.checks,task.attempt,task.receipt]));
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
}
