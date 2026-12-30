'use strict';
// All money is in cents. The "reading" below stands in for the AI step; every check is ordinary code.
// `rep` is the replacement the vendor sends if you ask for one. It is simulated, like the reading.
const amt = n=>[840,416+54*n,115,40], totalBox=n=>[770,428+54*n,185,44];
const POL = {jan:{name:'January 2026',limit:200000,tol:10,img:'B3_policy_jan'},aug:{name:'August 2026',limit:100000,tol:2,img:'B4_policy_aug'}};
const PO = {no:'PO-1187',total:168000,qty:400,unit:420,img:'B2_purchase_order'};
const INV = [
 {id:'A2',vendor:'Northgate Courier',no:'NC-7785',date:'05 Dec 2026',due:'04 Jan 2027',total:31240,img:'A2_invoice',lines:[['Same-day delivery',8,3150],['Fuel surcharge',1,6040]]},
 {id:'A1',vendor:'Brightline Office Supplies',no:'INV-2041',date:'02 Dec 2026',due:'01 Jan 2027',total:48600,img:'A1_invoice',lines:[['A4 copy paper, box',12,2400],['Printer toner, black',3,6600]]},
 {id:'A3',vendor:'Brightline Supplies',no:'2041',date:'04 Dec 2026',due:'01 Jan 2027',total:48600,img:'A3_invoice',lines:[['Paper A4 (boxes)',12,2400],['Toner cartridge BLK',3,6600]]},
 {id:'A5',vendor:'Meridian IT Support',no:'MIT-3307',date:'10 Dec 2026',due:'09 Jan 2027',total:105500,img:'A5_invoice',lines:[['Helpdesk support, monthly',1,64000],['Laptop repair',2,11000],['Cable and adaptor kit',1,9500]],
  rep:{no:'MIT-3307-R',date:'30 Dec 2026',total:95500,img:'A5R_invoice'}},
 {id:'B1',vendor:'Halden Packaging',no:'HP-3390',date:'14 Dec 2026',due:'28 Dec 2026',total:184000,img:'B1_invoice',po:true,lines:[['Printed shipping cartons',400,460]],
  rep:{no:'HP-3390-R',date:'30 Dec 2026',due:'13 Jan 2027',total:168000,img:'B1R_invoice',lines:[['Printed shipping cartons',400,420]]}},
 {id:'A4',vendor:'Kestrel Cleaning Services',no:'KC-0519',date:'08 Dec 2026',due:'07 Jan 2027',total:null,img:'A4_invoice',lines:null,
  rep:{total:79000,img:'A4R_invoice',lines:[['Office cleaning, December',4,14500],['Deep clean, kitchen',1,21000]]}}
];
const NAMES={sum:'Lines add up to the total',dup:'Not a duplicate',po:'Matches the purchase order',lim:'Within approval limit'}, SHORT={sum:'Total',dup:'Duplicate',po:'PO',lim:'Limit'};
const ROLE={ops:'Ops Manager',fd:'Finance Director'}, KEY='countersign-v3';
const $=s=>document.querySelector(s), byId=id=>INV.find(i=>i.id===id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const usd=c=>'$'+(c/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const usd0=c=>'$'+(c/100).toLocaleString('en-US');
const fresh=()=>({started:false,role:'ops',policy:null,seen:{},guide:true,t0:0,inv:Object.fromEntries(INV.map(i=>[i.id,{status:'open',total:null,acc:null,dup:null,rep:false,ask:null}])),log:[]});
let S=fresh(); try{const x=JSON.parse(localStorage.getItem(KEY)); if(x&&x.inv&&x.log) S={...fresh(),...x}}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
let ui={doc:null,box:null,form:null,err:''};
const NOGUIDE=/[?&]guide=off/.test(location.search); // for usability tests: add ?guide=off to the address
// The sample batch is fixed in time, so due dates always read the same way.
const ASOF='30 Dec 2026', daysLeft=i=>Math.round((Date.parse(V(i).due+' UTC')-Date.parse(ASOF+' UTC'))/864e5);
const late=i=>{const d=-daysLeft(i);return d>0?`${d} ${d===1?'day':'days'} overdue`:''};

// st = what the person decided. V = the invoice version in use (the replacement, once it arrives).
const st=i=>S.inv[i.id], V=i=>st(i).rep?{...i,...i.rep}:i;
const total=i=>st(i).total??V(i).total;
const sumOf=v=>v.lines?v.lines.reduce((s,l)=>s+l[1]*l[2],0):null, lineSum=i=>sumOf(V(i));
const digits=s=>s.replace(/\D/g,''), brand=v=>v.toLowerCase().split(' ')[0];
const items=i=>V(i).lines?V(i).lines.map(l=>l[1]+'x'+l[2]).sort().join():null;
// Possible duplicate: same first word of the vendor name, plus at least 2 of number, total and items.
const alike=(a,b)=>[['invoice number',digits(V(a).no)===digits(V(b).no)],['total',total(a)!==null&&total(a)===total(b)],['items',items(a)!==null&&items(a)===items(b)]].filter(x=>x[1]).map(x=>x[0]);
const numNote=(i,o)=>{const a=V(i).no,b=V(o).no,p=[a,b].map(x=>x.replace(/\d.*$/,'')).find(Boolean);return a===b?`Both have the number ${a}.`:`Both invoice numbers contain ${digits(a)}.${p?` One includes the prefix ${p}`:''}${p?'.':''}`};
const dupText=(i,o)=>{const k=alike(i,o),m=k.filter(x=>x!=='invoice number');return`${m.length?`Same ${m.join(' and ')} as ${o.vendor} ${V(o).no}.`:`Looks like ${o.vendor} ${V(o).no}.`}${k.includes('invoice number')?` ${numNote(i,o)}`:''}`};
const twin=i=>INV.find(o=>o!==i&&st(o).status!=='rejected'&&brand(o.vendor)===brand(i.vendor)&&alike(i,o).length>1);
// Purchase order: quantity, unit price and total are compared separately.
function poDiff(i){const l=V(i).lines[0],d={q:l[1]-PO.qty,unit:l[2],u:(l[2]-PO.unit)/PO.unit*100,t:(total(i)-PO.total)/PO.total*100};d.worst=Math.max(Math.abs(d.u),Math.abs(d.t));return d}
const gap=i=>{const t=total(i)-PO.total;return`${usd(Math.abs(t))} (${Math.abs(poDiff(i).t).toFixed(1)}%) ${t<0?'under':'over'} ${PO.no}`};

const pol=()=>S.policy==='jan'?POL.jan:POL.aug; // "I'm not sure" uses the stricter one
function perPolicy(test){ // result under the chosen policy, or 'conflict' when the two policies give different answers
  const j=test(POL.jan),a=test(POL.aug);
  if(j===a) return {ok:j};
  if(!S.policy) return {conflict:true};
  return {ok:S.policy==='jan'?j:a};
}
const limTest=i=>perPolicy(p=>total(i)<=p.limit), poTest=i=>perPolicy(p=>poDiff(i).q===0&&poDiff(i).worst<=p.tol);
const diffText=i=>{const L=lineSum(i),T=total(i),P=V(i).total;return`${P===T?`The invoice shows ${usd(P)}, and that amount was accepted.`:`The invoice shows ${usd(P)}. The accepted amount is ${usd(T)}.`} The lines add up to ${usd(L)}. A ${usd(Math.abs(T-L))} difference remains.`};
// Check states: pass, needs (a person must act), over (a person accepted the problem), unknown (couldn't check), na (nothing to compare).
// Accepting a problem never turns it into a pass.
function checks(i){
  const t=total(i), sum=lineSum(i), P=V(i).total, c={};
  if(sum===null) c.sum=['unknown',t===null?'The amounts are too blurred to read.':'The line amounts are too blurred to add up.'];
  else if(sum===t) c.sum=['pass',P===t?`The lines add up to ${usd(sum)}, the same as the total.`:`The lines add up to ${usd(sum)}, the same as the corrected total. The invoice shows ${usd(P)}.`];
  else if(st(i).acc===t) c.sum=['over',diffText(i)];
  else c.sum=['needs',P===t?`The lines add up to ${usd(sum)}, but the total says ${usd(t)}.`:`The lines add up to ${usd(sum)} and the invoice shows ${usd(P)}. ${usd(t)} matches neither.`];
  const tw=twin(i);
  if(t===null) c.dup=['unknown','We need the total to compare it with other invoices.'];
  else if(tw) c.dup=st(i).dup==='separate'?['over',`${dupText(i,tw)} It was marked as a separate order.`]:['needs',dupText(i,tw)];
  else c.dup=['pass','No other invoice in this batch matches it.'];
  if(!i.po) c.po=['na','No PO to compare. Nothing on the invoice refers to one.'];
  else{
    const d=poDiff(i),r=poTest(i),x=`${d.q?`Quantity is ${PO.qty+d.q} against ${PO.qty} ordered.`:'Quantity matches.'} Unit price is ${usd(d.unit)} against ${usd(PO.unit)}. The total is ${gap(i)}.`;
    c.po=!d.q&&!d.worst?['pass',`Quantity, unit price and total all match ${PO.no}.`]:r.conflict?['needs',`${x} Your policies disagree on whether that is allowed.`]:r.ok?['pass',`${x} That is within the ${pol().tol}% your ${pol().name} policy accepts.`]:['needs',`${x} ${d.q?'The vendor needs to explain it.':S.policy==='jan'?`That is above the ${POL.jan.tol}% your January 2026 policy accepts.`:`Your August 2026 policy sends price differences above ${POL.aug.tol}% back to the vendor.`}`];
  }
  if(t===null) c.lim=['unknown','We need the total to compare it with your limit.'];
  else{
    const r=limTest(i);
    c.lim=r.conflict?['needs','Your policies disagree on whether you can approve this.']:r.ok?['pass',`Under your ${usd0(S.policy==='jan'?POL.jan.limit:POL.aug.limit)} limit.`]:st(i).status==='approved'?['pass',`Above the Ops Manager's ${usd0(pol().limit)} limit. The Finance Director approved it.`]:['needs',`Above your ${usd0(pol().limit)} limit. It needs the Finance Director.`];
  }
  return c;
}
const conflict=i=>!S.policy&&total(i)!==null&&(limTest(i).conflict||(i.po&&poTest(i).conflict));
const having=(i,...states)=>Object.entries(checks(i)).filter(([,v])=>states.includes(v[0]));
const open=i=>having(i,'needs','unknown');
const exceptions=i=>having(i,'over','unknown').map(([k,v])=>v[0]==='over'?v[1]:k==='sum'?`The lines couldn't be checked. ${usd(total(i))} was typed in by hand.`:v[1]);
// The one gate every approval goes through. Only the approval limit can be cleared by a Finance Director.
const blockers=i=>total(i)===null?['sum']:having(i,'needs').map(([k])=>k).filter(k=>!(k==='lim'&&S.role==='fd'&&st(i).status==='fd'&&!conflict(i)));
function group(i){const s=st(i).status; if(s==='fd')return'wait'; if(s==='vendor')return'vendor'; if(s!=='open')return'done'; if(total(i)===null)return'cant'; return open(i).length?'needs':having(i,'over').length?'exc':'ready'}
const inGroup=k=>INV.filter(i=>group(i)===k).sort((a,b)=>daysLeft(a)-daysLeft(b));
const nextFor=i=>(S.role==='fd'?inGroup('wait'):[...inGroup('needs'),...inGroup('cant'),...inGroup('exc'),...inGroup('ready')]).find(o=>o!==i);
const decided=()=>INV.filter(i=>group(i)==='done').length, idle=()=>INV.every(i=>['done','wait','vendor'].includes(group(i)));
function keptOut(){ // money the vendor asked for that was not approved
  return INV.flatMap(i=>{const s=st(i),t=total(i);
    if(s.status==='rejected'&&t!==null){const e=[...S.log].reverse().find(x=>x.id===i.id&&!x.undone&&x.action==='Rejected');return[[`${i.vendor} ${V(i).no}, rejected${e&&e.reason?`: ${e.reason.toLowerCase()}`:''}`,t]]}
    if(s.status==='approved'&&i.total!==null&&i.total>t)return[[`${i.vendor} ${V(i).no}, ${s.rep?'corrected by the vendor':'total corrected'}`,i.total-t]];
    return[]});
}
const passed=i=>{const n=having(i,'pass').length;return`${n} ${n===1?'check':'checks'} passed`};
function why(i){ // one line of detail for the queue
  const g=group(i),c=checks(i); if(g==='done'||g==='wait')return'';
  if(g==='vendor')return st(i).ask.why;
  if(total(i)===null)return c.sum[1];
  for(const k of['dup','sum','po','lim'])if(c[k][0]==='needs')return c[k][1];
  if(c.sum[0]==='unknown')return c.sum[1];
  if(g==='exc')return exceptions(i).join(' ');
  return c.po[0]==='na'?'No purchase order to compare.':'';
}
function headline(i){
  const s=st(i),c=checks(i);
  if(s.status==='approved')return`Approved at ${usd(total(i))}${exceptions(i).length?', with an exception':''}`;
  if(s.status==='rejected')return'Rejected';
  if(s.status==='fd')return'Waiting for Finance Director';
  if(s.status==='vendor')return`Waiting for ${i.vendor}`;
  if(total(i)===null)return"We can't read the total on this invoice.";
  if(c.dup[0]==='needs')return'This may be a duplicate.';
  if(c.sum[0]==='needs')return"The total doesn't match the lines.";
  if(conflict(i))return'Your two policies disagree.';
  if(c.po[0]==='needs')return'This must go back to the vendor first.';
  if(c.lim[0]==='needs')return'This needs your Finance Director.';
  if(c.sum[0]==='unknown')return"We couldn't check the lines.";
  if(having(i,'over').length)return'Ready, with an exception you accepted.';
  return passed(i)+'.';
}

// Log. record() stores a snapshot, so a decision can be undone without erasing history. note() is for events that change nothing.
const polName=()=>!S.policy?'both policies agree':S.policy==='unsure'?'August 2026 (stricter one, not confirmed)':POL[S.policy].name;
const chkText=i=>[['pass','Passed'],['over','Overridden'],['needs','Still open'],['unknown',"Couldn't check"],['na','Nothing to compare']].map(([s,n])=>{const k=having(i,s).map(([k])=>SHORT[k]);return k.length?`${n}: ${k.join(', ')}`:''}).filter(Boolean).join('. ')+`. Policy: ${polName()}.`;
// Each entry keeps the exact document it was about, so a replacement is never confused with the first version.
const about=i=>i?{no:V(i).no,ver:st(i).rep?'Replacement':'First version',amt:total(i)}:{no:'',ver:'',amt:null};
const push=e=>S.log.push({t:Date.now(),who:S.role,reason:'',fb:[],before:'',ctx:'',pol:'',undone:false,...about(e.id&&byId(e.id)),...e});
function record(i,action,detail,reason,fb,change,ctx){
  const before=JSON.stringify({inv:S.inv,policy:S.policy});
  change();
  push({id:i?i.id:null,action,detail,reason:reason||'',fb:fb||[],before,ctx:ctx?chkText(i):'',pol:ctx?polName():''});
  ui.form=null; ui.err=''; ui.copied=false; ui.doc=ui.box=null; save();
}
const note=(i,action,detail)=>{push({id:i.id,action,detail});save()};
// A flag is one problem on one version of an invoice. However many steps it takes to settle, it counts once, by its last answer.
const flags=()=>{const m={}; S.log.filter(e=>!e.undone).forEach(e=>e.fb.forEach(([k,a])=>{m[`${k}|${k==='dup'?brand(byId(e.id).vendor):e.id}|${e.ver}`]=[k,a]})); return Object.values(m)};
const track=()=>{const r={sum:[0,0],dup:[0,0],po:[0,0],lim:[0,0]}; flags().forEach(([k,a])=>{r[k][1]++; if(a)r[k][0]++}); return r};
const trackLine=k=>{const[a,n]=track()[k];return`${SHORT[k]} check: you agreed with ${a} of ${n} ${n===1?'flag':'flags'}.`};
let tt; const toast=m=>{const e=$('#toast');e.textContent=m;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),5000)};

const btn=(act,label,cls='',arg='')=>`<button class="btn ${cls}" data-act="${act}" data-arg="${esc(arg)}">${label}</button>`;
const crop=(img,b,k,hot)=>`<span class="crop${hot?' hot':''}" style="width:${b[2]*k}px;height:${b[3]*k}px;background-image:url(img/${img}.png);background-size:${1000*k}px;background-position:${-b[0]*k}px ${-b[1]*k}px"></span>`;
const snip=(img,box,name,hot,b=box)=>`<button class="src snip" data-act="show" data-arg="${img}|${box.join(',')}" aria-label="Show source: ${esc(name)}" title="Show source">${crop(img,b,.62,hot)}</button>`;
const totBox=v=>v.lines?totalBox(v.lines.length):[600,505,370,85], totCrop=v=>v.lines?totBox(v):[785,522,185,48];
function autoMarks(img){ // what to highlight before the user clicks anything
  for(const i of INV)for(const v of[i,{...i,...i.rep}])if(v.img===img)return v.lines&&sumOf(v)!==v.total?[[830,416,125,54*(v.lines.length-1)+40],totBox(v)]:v.po&&v.lines[0][2]!==PO.unit?[[690,416,95,40],totBox(v)]:[totBox(v)];
  if(img===PO.img)return[[690,416,95,40],totalBox(1)];
  return here()&&here().po?[[52,194,532,38],[52,298,745,38]]:[[52,194,532,38]];
}
const nextBtn=i=>{const n=nextFor(i);return n?`<a class="btn main" href="#/inv/${n.id}">Next: ${esc(n.vendor)}</a>`:S.role==='fd'?btn('as','Switch back to Ops Manager','main','ops'):`<a class="btn main" href="#/queue">${idle()?'See your batch summary':'Back to invoices'}</a>`};
const err=()=>ui.err?`<span class="err" id="err" role="alert">${esc(ui.err)}</span>`:'';
const BANK="<p>This records your approval. It doesn't pay the vendor. Once it's paid from your bank, undoing it here won't bring the money back.</p>";
const evidence=i=>{const v=V(i);return v.lines?`<p class="sum num"><span>${v.lines.map(l=>usd(l[1]*l[2])).join(' + ')}${v.lines.length>1?` = <b>${usd(lineSum(i))}</b>`:''}</span><span>The invoice says ${snip(v.img,totBox(v),'total',v.total!==lineSum(i))}</span></p>`:''};
const excBox=i=>{const e=exceptions(i);return e.length?`<p><strong>${e.length===1?'Exception':'Exceptions'}:</strong> ${esc(e.join(' '))}</p>`:''};

function reasonForm(i,kind){
  const t=usd(total(i)||0),v=esc(i.vendor);
  const opt={reject:['Not our order','Wrong amount','Duplicate','Unreadable document','Missing evidence','Breaks our policy','Other'],anyway:['Agreed with the vendor','Checked it myself','Other'],sumok:['Extra charge agreed with the vendor','Checked it myself','Other'],fdok:[...(i.po?['Matches the purchase order']:[]),'Checked the documents','Other']}[kind];
  const title={reject:'Reject this invoice?',anyway:`Approve ${t} with an exception?`,sumok:`Keep ${t}?`,fdok:`Approve ${t} to ${v}?`}[kind];
  const go={reject:'Reject invoice',anyway:`Approve ${t}`,sumok:`Keep ${t}`,fdok:`Approve ${t} to ${v}`}[kind];
  return`<div class="box warn"><h2>${title}</h2>${kind==='fdok'?excBox(i)+BANK:kind==='anyway'?excBox(i):kind==='sumok'?`<p>The lines add up to ${usd(lineSum(i))}. We'll keep showing the ${usd(Math.abs(total(i)-lineSum(i)))} difference as an exception, here and in the log.</p>`:''}
  <div class="field"><label for="reason">Reason</label><select id="reason"><option value="">Choose one</option>${opt.map(o=>`<option>${o}</option>`).join('')}</select><div id="otherbox" hidden><label for="other">What happened?</label><input id="other" maxlength="120" autocomplete="off"></div>${err()}</div>
  <div class="acts">${btn('do-'+kind,go,'main')}${btn('cancel','Go back')}</div></div>`;
}
const amtField=label=>`<div class="field"><label for="amt">${label}</label><input id="amt" inputmode="decimal" autocomplete="off" placeholder="0.00" ${ui.err?'aria-describedby="err" aria-invalid="true"':''}>${err()}</div>`;
// Messages. The app never sends anything, so copying and sending are separate steps and separate log entries.
const unread=i=>!V(i).lines;
const askWhy=i=>unread(i)?(total(i)===null?"We can't read the amounts":"We can't read the line amounts"):checks(i).sum[0]==='needs'?`The total and the lines differ by ${usd(Math.abs(V(i).total-lineSum(i)))}`:`The total is ${gap(i)}`;
function message(i,kind){
  const v=V(i),t=total(i),end='\n\nThank you,\nTidewell Goods';
  if(kind==='tofd')return`${i.vendor} ${v.no}: ${usd(t)}, due ${v.due}.\n${Object.entries(checks(i)).filter(([k,x])=>x[0]!=='na').map(([k,x])=>`${NAMES[k]}: ${x[1]}`).join('\n')}\nPlease approve or reject.`;
  if(kind==='remind')return`Hello,\n\nA reminder about invoice ${v.no}. ${st(i).ask.why}. It is on hold until we hear from you.${end}`;
  if(unread(i))return`Hello,\n\nWe can't read the ${t===null?'amounts':'line amounts'} on invoice ${v.no}, dated ${v.date}. Could you send a clearer copy?${end}`;
  if(checks(i).sum[0]==='needs')return`Hello,\n\nInvoice ${v.no} has a total of ${usd(v.total)}, but its lines add up to ${usd(lineSum(i))}. Could you confirm the right amount or send a corrected invoice?${end}`;
  return`Hello,\n\nInvoice ${v.no} charges ${usd(poDiff(i).unit)} each, but ${PO.no} was for ${usd(PO.unit)}. The total is ${usd(t)} instead of ${usd(PO.total)}. Could you explain the difference or send a corrected invoice?${end}`;
}
function handoff(i,kind){
  const h={vendor:`Ask ${esc(i.vendor)}`,tofd:'Send to the Finance Director',remind:`Remind ${esc(i.vendor)}`}[kind],c=ui.copied;
  return`<div class="box warn"><h2>${h}</h2><p>This app doesn't send messages. Copy it, send it yourself${kind==='remind'?'.':', then mark it as sent.'}</p>
  <div class="field wide"><label for="msg">Message</label><textarea id="msg" rows="8" readonly>${esc(message(i,kind))}</textarea></div>
  <div class="acts">${btn('copy','Copy message',c?'':'main',kind)}${kind==='remind'?'':btn('sent',"I've sent it",c?'main':'',kind)}${btn('cancel','Go back')}</div></div>`;
}
function policyForm(k){ // a policy changes the rules for the whole batch, so say so before applying it
  const p=k==='jan'?POL.jan:POL.aug,hit=INV.filter(i=>st(i).status==='open'&&conflict(i)).map(i=>esc(i.vendor));
  return`<div class="box warn"><h2>${k==='unsure'?'Use the stricter policy for now?':`Apply the ${p.name} policy to this batch?`}</h2>
  ${k==='unsure'?`<p>That is ${p.name}. The log will say it wasn't confirmed.</p>`:''}<ul class="steps"><li>Ops Managers can approve up to ${usd0(p.limit)}.</li><li>${k==='jan'?`Price differences up to ${p.tol}% are allowed.`:`Price differences above ${p.tol}% go back to the vendor.`}</li></ul>
  <p>It applies to every invoice that isn't decided yet, and we check them all again. The two policies give different answers for: ${hit.join(', ')}.</p>
  ${k==='jan'?'<p><strong>This is the older policy, and it allows more.</strong> In the real product, the Finance Director would have to confirm it. In this demo you can go on.</p>':''}
  <div class="acts">${btn('policy','Apply to this batch','main',k)}${btn('cancel','Go back')}</div></div>`;
}
const cmpRow=(n,a,b,same=a===b)=>`<tr${n==='Vendor'?'':' class="nw"'}><th scope="row">${n}</th><td>${a}</td><td>${b}</td><td class="r"><span class="tag ${same?'na':'needs'}">${same?'Same':'Differs'}</span></td></tr>`;
const poTable=i=>`<table class="facts num cmp"><thead><tr><th></th><th scope="col">${V(i).no}</th><th scope="col">${PO.no}</th><th></th></tr></thead><tbody>${cmpRow('Quantity',V(i).lines[0][1],PO.qty)}${cmpRow('Unit price',usd(V(i).lines[0][2]),usd(PO.unit))}${cmpRow('Total',usd(total(i)),usd(PO.total))}</tbody></table>`;

function panel(i){
  const s=st(i),v=V(i),c=checks(i),t=total(i),f=ui.form,n=nextFor(i),rej=btn('form','Reject','danger','reject'),ask=(label='Ask the vendor',cls='')=>btn('form',label,cls,'vendor');
  if(s.status==='approved'||s.status==='rejected')return`<div class="box">${s.status==='approved'?excBox(i):''}<p>${s.status==='approved'?"This is recorded in the log. It hasn't been paid.":'This is recorded in the log and left out of every total.'}</p><div class="acts">${nextBtn(i)}<a class="btn" href="#/log">See the log</a></div></div>`;
  if(S.role==='fd'&&s.status!=='fd')return`<div class="box"><p>${s.status==='vendor'?'The Ops Manager is waiting for the vendor. It reaches you only once that is settled.':'The Ops Manager reviews this first. It reaches you only if it is above their limit.'}</p><div class="acts">${nextBtn(i)}</div></div>`;
  if(f&&['vendor','tofd','remind'].includes(f.kind))return handoff(i,f.kind);
  if(s.status==='fd'&&S.role==='ops')return`<div class="box"><p>The Finance Director needs to decide. Nothing is paid while it waits.</p><p class="small soft">In this demo you can play both roles.</p><div class="acts">${btn('as','Switch to Finance Director','main','fd')}${n?`<a class="btn" href="#/inv/${n.id}">Next: ${esc(n.vendor)}</a>`:''}</div></div>`;
  if(f&&f.kind==='amount')return`<div class="box warn"><h2>Correct the total</h2><p>Type the amount you expect to pay. The checks will run again.</p>${amtField('Correct total, in dollars')}<div class="acts">${btn('do-amount','Save and check again','main')}${btn('cancel','Go back')}</div></div>`;
  if(f&&f.kind==='big')return`<div class="box warn"><h2>Approve ${usd(t)} to ${esc(i.vendor)}?</h2><p>This is above $1,000, so please check the amount and the vendor once more.</p>${excBox(i)}${BANK}<div class="acts">${btn('do-approve',`Approve ${usd(t)} to ${esc(i.vendor)}`,'main')}${btn('cancel','Go back')}</div></div>`;
  if(f&&f.kind==='sep')return`<div class="box warn"><h2>What did we get wrong?</h2><p>We'll treat these as two separate invoices. Your answer won't change future checks automatically.</p><div class="field"><label for="reason">Reason (optional)</label><select id="reason"><option value="">Skip this</option><option>Separate orders</option><option>Wrong vendor match</option><option>Other</option></select></div><div class="acts">${btn('separate','Save as separate invoices','main')}${btn('cancel','Go back')}</div></div>`;
  if(f&&f.kind.startsWith('pol-'))return policyForm(f.kind.slice(4));
  if(f)return reasonForm(i,f.kind);
  if(s.status==='vendor')return`<div class="box warn"><p>It stays on hold until they answer. It isn't rejected, and it isn't in any approved total.</p>
    <table class="facts num"><tbody><tr><td>Why we asked</td><td class="r wrap">${esc(s.ask.why)}</td></tr><tr><td>Asked on</td><td class="r">${new Date(s.ask.t).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})}</td></tr><tr><td>Amount on hold</td><td class="r">${t===null?'Unknown':usd(t)}</td></tr></tbody></table>
    <div class="acts">${btn('reply','Demo: show the vendor\'s reply','main')}${btn('form','Copy a reminder','','remind')}${n?`<a class="btn" href="#/inv/${n.id}">Next: ${esc(n.vendor)}</a>`:''}${rej}</div></div>`;
  if(s.status==='fd')return`<div class="box warn"><h2>Your decision</h2><p>${usd(t)} to ${esc(i.vendor)}. It is above the Ops Manager's ${usd0(pol().limit)} limit.</p>${evidence(i)}${i.po?poTable(i):''}${excBox(i)}<div class="acts">${btn('form','Review and approve','main','fdok')}${rej}</div></div>`;
  if(t===null)return`<div class="box warn"><p>It isn't included in any total. Type the amount from the original, or ask Kestrel for a clearer copy.</p>${amtField('Total on the original, in dollars')}
    <div class="acts">${btn('do-amount','Enter amount','main')}${ask('Ask for a clearer copy')}${rej}</div></div>`;
  if(c.dup[0]==='needs'){const o=twin(i),q=x=>V(x).lines.map(l=>`<span class="nw">${l[1]} × ${usd(l[2])}</span>`).join('<br>'),r=(n,a,b)=>cmpRow(n,a,b).replace(/tag \w+/,a===b?'tag needs':'tag na');
    return`<div class="box warn"><h2>Same items, quantities, prices and due date</h2><p>${numNote(i,o)} The vendor name and date are different.</p>
    <table class="facts num cmp"><tbody>${r('Total',usd(t),usd(total(o)))}${r('Items',q(i),q(o))}${r('Due',v.due,V(o).due)}${r('Number',v.no,V(o).no)}${r('Vendor',esc(i.vendor),esc(o.vendor))}${r('Date',v.date,V(o).date)}</tbody></table>
    <div class="acts">${btn('keep',`Keep ${v.no}, reject ${V(o).no}`,'main',i.id+'|'+o.id)}${btn('keep',`Keep ${V(o).no}, reject ${v.no}`,'',o.id+'|'+i.id)}${btn('form','These are separate orders','','sep')}</div></div>`}
  if(c.sum[0]==='needs'){const L=lineSum(i),d=usd(Math.abs(t-L)),own=t!==v.total;
    return`<div class="box warn"><h2>${own?`You entered ${usd(t)}, which is ${d}`:`The invoice asks for ${d}`} ${t>L?'more':'less'} than its lines</h2>${evidence(i)}
    <p>The lines support ${usd(L)}. If a charge might be missing from them, ask the vendor before you approve.</p>
    <div class="acts">${btn('use-lines',`Correct the total to ${usd(L)}`,'main')}${btn('form','Enter another amount','','amount')}${btn('form',`Keep ${usd(t)}`,'','sumok')}${ask()}${rej}</div></div>`}
  if(conflict(i)){const row=p=>`<div><b>${p.name}</b><p class="small">You can approve up to ${usd0(p.limit)}.${i.po?`<br>${p===POL.jan?`Price differences up to ${p.tol}% are allowed.`:`Price differences above ${p.tol}% go back to the vendor.`}`:''}</p><button class="src" data-act="show" data-arg="${p.img}|auto">See the policy</button></div>`;
    return`<div class="box warn"><p>This invoice is ${usd(t)}${i.po?`, ${poDiff(i).t.toFixed(1)}% over the purchase order`:''}. Which policy is in force?</p><div class="pair">${row(POL.jan)}${row(POL.aug)}</div>
    <div class="acts">${btn('form','Use August 2026','main','pol-aug')}${btn('form','Use January 2026','','pol-jan')}${btn('form',"I'm not sure",'','pol-unsure')}</div></div>`}
  const unsure=S.policy==='unsure'?"<p>You weren't sure which policy applies, so we used the stricter one.</p>":'';
  if(c.po[0]==='needs')return`<div class="box warn"><p>${usd(t)} is ${gap(i)}.${c.lim[0]==='needs'?` It is also above your ${usd0(pol().limit)} limit.`:''}</p>${poTable(i)}
    <ol class="steps"><li><b>Now:</b> the vendor explains the difference or sends a corrected invoice.</li><li>We check the new amount.</li><li>If it is still above your limit, the Finance Director decides.</li></ol><p>Nobody can approve it before step 1, including the Finance Director.</p>${unsure}<div class="acts">${ask('Ask the vendor','main')}${rej}</div></div>`;
  if(c.lim[0]==='needs')return`<div class="box warn"><p>${usd(t)} to ${esc(i.vendor)} is above your ${usd0(pol().limit)} limit.</p>${evidence(i)}${excBox(i)}${unsure}<div class="acts">${btn('form','Send to Finance Director','main','tofd')}${rej}</div></div>`;
  if(open(i).length)return`<div class="box warn"><p>${open(i).map(([,x])=>x[1]).join(' ')} You can still approve it if you have checked it yourself.</p><div class="acts">${btn('form',`Approve ${usd(t)} anyway`,'main','anyway')}${ask('Ask for a clearer copy')}${btn('form','Correct the total','','amount')}${rej}</div></div>`;
  const x=excBox(i);
  return`<div class="box ${x?'warn':'ok'}">${x||`<p>Nothing needs your attention.${c.po[0]==='na'?' There was no purchase order to compare.':''}</p>`}${x?'':evidence(i)}<p class="small soft">Approving records your decision. It doesn't pay the vendor.</p><div class="acts">${btn('approve',`Approve ${usd(t)}${x?' with an exception':''}`,'main')}${btn('form','Correct the total','','amount')}${rej}</div></div>`;
}
function docs(i){ // [tab label, image]. Recomputed from the current amount, so a policy is there whenever it matters.
  const v=V(i),d=[[st(i).rep?'Replacement':i.po?'Invoice':v.no,v.img]],o=INV.find(x=>x!==i&&brand(x.vendor)===brand(i.vendor));
  if(st(i).rep)d.push(['First version',i.img]);
  if(o)d.push([V(o).no,V(o).img]); if(i.po)d.push([PO.no,PO.img]);
  if(i.po||total(i)>POL.aug.limit)d.push(['January policy',POL.jan.img],['August policy',POL.aug.img]);
  return d;
}
function viewInv(i){
  const v=V(i),c=checks(i),D=docs(i),t=total(i),cur=D.find(d=>d[1]===ui.doc)||D[0],T=track(),nx=nextFor(i),bad=v.lines&&v.total!==lineSum(i),s=st(i).status;
  const L={pass:'Passed',needs:s==='open'||s==='fd'?'Needs you':'Flagged',over:'Overridden',unknown:"Couldn't check",na:'No PO'},marks=ui.box?[ui.box]:autoMarks(cur[1]);
  const done=s==='approved'||s==='rejected',fold=(h,x)=>done?`<details class="box"><summary>${h}</summary>${x}</details>`:`<div class="box"><h2>${h}</h2>${x}</div>`;
  return`<div class="crumbs"><a href="#/queue">Back to invoices</a>${nx&&s==='open'&&S.role==='ops'?`<a href="#/inv/${nx.id}">Skip to ${esc(nx.vendor)}</a>`:''}</div><div class="detail"><section class="doc" id="doc" aria-label="Source document">
   ${D.length>1?`<div class="tabs">${D.map(d=>`<button data-act="tab" data-arg="${d[1]}" aria-pressed="${d===cur}">${esc(d[0])}</button>`).join('')}</div>`:''}
   <div class="page"><img src="img/${cur[1]}.png" width="1000" height="1000" alt="Source document: ${esc(cur[0])}">${marks.map(b=>`<div class="mark${ui.box?' hit':''}" style="left:${b[0]/10}%;top:${b[1]/10}%;width:${b[2]/10}%;height:${b[3]/10}%"></div>`).join('')}</div>
   <p class="small under"><a href="img/${cur[1]}.png" target="_blank" rel="noopener">Open full size</a></p></section>
  <section><p class="soft">${esc(i.vendor)}, ${esc(v.no)}${v.no!==i.no?`, replaces ${esc(i.no)}`:''}${late(i)&&group(i)!=='done'?` <span class="tag needs">${late(i)}</span>`:''}${st(i).rep?' <span class="tag na">Replacement, simulated</span>':''}</p><h1 tabindex="-1">${headline(i)}</h1>${panel(i)}
   ${fold('Checks we ran',`<ul class="checks">${Object.entries(c).map(([k,x])=>`<li><span class="tag ${x[0]}">${L[x[0]]}</span><div><b>${NAMES[k]}</b><br>${esc(x[1])}${T[k][1]?`<br><span class="soft small">Track record: you agreed with ${T[k][0]} of ${T[k][1]} ${T[k][1]===1?'flag':'flags'}.</span>`:''}</div></li>`).join('')}</ul>`)}
   ${fold('What we read, and where',`<p class="soft small">Each picture is cut from the document. Select one to see it on the page.</p><table class="facts num read"><tbody>
    ${v.lines?v.lines.map((l,k)=>`<tr><td>${esc(l[0])}<br><span class="soft small">${l[1]} × ${usd(l[2])}</span></td><td class="r">${usd(l[1]*l[2])}</td><td class="r">${snip(v.img,amt(k),l[0])}</td></tr>`).join(''):`<tr><td colspan="2">Line amounts</td><td class="r">Unreadable</td></tr>`}
    <tr><th scope="row">Total${st(i).total!==null?`<br><span class="soft small">Entered by you${v.total!==null?`. The invoice shows ${usd(v.total)}`:''}</span>`:''}</th><th class="r">${t===null?'Unreadable':usd(t)}</th><td class="r">${snip(v.img,totBox(v),v.total===null?'blurred total':'total',bad||v.total===null,totCrop(v))}</td></tr>
    ${i.po?`<tr><td>${PO.no} unit price</td><td class="r">${usd(PO.unit)}</td><td class="r">${snip(PO.img,[690,416,95,40],PO.no+' unit price')}</td></tr><tr><td>${PO.no} total</td><td class="r">${usd(PO.total)}</td><td class="r">${snip(PO.img,totalBox(1),PO.no+' total')}</td></tr>`:''}
    <tr><td>Due${late(i)?`<br><span class="soft small">${late(i)}</span>`:''}</td><td class="r">${v.due}</td><td class="r">${v.img==='A4_invoice'?snip(v.img,[770,216,190,42],'due date'):snip(v.img,[600,228,355,34],'due date',false,[770,228,185,34])}</td></tr>
   </tbody></table>`)}</section></div>`;
}
const span=ms=>{const s=Math.round(ms/1000);return s<60?`${s} s`:`${Math.floor(s/60)} min ${s%60} s`};
function viewSummary(){
  const ok=INV.filter(i=>st(i).status==='approved'),k=keptOut(),w=[...inGroup('vendor'),...inGroup('wait')],sum=a=>a.reduce((s,v)=>s+v,0),ms=Math.max(...S.log.map(e=>e.t))-S.t0;
  const no=flags().filter(f=>!f[1]).length,x=ok.filter(i=>exceptions(i).length).length;
  return`<section class="done"><div class="figs num"><div><span>Approved, ${ok.length} ${ok.length===1?'invoice':'invoices'}</span><b>${usd(sum(ok.map(total)))}</b></div><div class="kept"><span>Kept out of payment</span><b>${usd(sum(k.map(x=>x[1])))}</b></div>${w.length?`<div><span>On hold, ${w.length} waiting</span><b>${usd(sum(w.map(i=>total(i)||0)))}${w.some(i=>total(i)===null)?' + unknown':''}</b></div>`:S.t0&&ms>0&&ms<36e5?`<div><span>First result to last decision</span><b>${span(ms)}</b></div>`:''}</div>
   ${k.length?`<table class="facts num"><tbody>${k.map(x=>`<tr><td>${esc(x[0])}</td><td class="r">${usd(x[1])}</td></tr>`).join('')}</tbody></table>`:''}
   <p>${x?`${x} ${x===1?'invoice was':'invoices were'} approved with an exception. `:''}${no?`You disagreed with ${no} ${no===1?'flag':'flags'}. `:''}Every decision is in the log. Nothing has been paid.</p>
   <div class="acts"><a class="btn main" href="#/log">See the log</a>${btn('csv','Download as CSV')}${btn('restart','Start over')}</div></section>`;
}
const ORDER=['ready','exc','needs','cant','vendor','wait','done'];
const progress=()=>{const o=['done','wait','vendor','exc','ready','needs','cant'],a=INV.map(group).sort((x,y)=>o.indexOf(x)-o.indexOf(y));return`<div class="prog"><span class="num">${decided()} of ${INV.length} decided</span><div aria-hidden="true">${a.map(g=>`<i class="p-${g}"></i>`).join('')}</div></div>`};
function viewQueue(){
  const g={}; for(const k of ORDER)g[k]=inGroup(k); const sum=a=>a.reduce((s,i)=>s+(total(i)||0),0),hold=a=>a.some(i=>total(i)===null)?(sum(a)?usd(sum(a))+' + unknown':'Amount unknown'):usd(sum(a))+' on hold',all=decided()===INV.length;
  const H={ready:['Ready to approve',a=>usd(sum(a))],exc:['Ready, with an exception',a=>usd(sum(a))],needs:['Needs you',hold],cant:["Can't read",()=>'Not in any total'],vendor:['Waiting for vendor',hold],wait:['Waiting for Finance Director',hold],done:['Decided',a=>usd(sum(a.filter(i=>st(i).status==='approved')))+' approved']};
  const n=g.needs.length+g.cant.length,r=g.ready.length+g.exc.length,w=g.vendor.length+g.wait.length, h=S.role==='fd'?(g.wait.length?`${g.wait.length} ${g.wait.length===1?'invoice needs':'invoices need'} your decision`:'Nothing is waiting for you'):all?'Every invoice is decided':n?`${n} of ${INV.length} invoices ${n===1?'needs':'need'} you`:r?`${r} ${r===1?'invoice is':'invoices are'} ready to approve`:`Nothing left for you to do. ${w} ${w===1?'invoice is':'invoices are'} waiting.`;
  const order=S.role==='fd'?['wait',...ORDER.filter(k=>k!=='wait')]:ORDER;
  return`<div class="top"><div><h1 tabindex="-1">${h}</h1><p class="soft" style="margin-top:6px">${all?`Batch checked as of ${ASOF}.`:`Sample batch, as of ${ASOF}. We filled it with problems on purpose.<br>Doubtful amounts are never added to the ready total.`}</p></div>${progress()}</div>${S.role==='ops'&&idle()&&g.wait.length?`<div class="acts">${btn('as','Switch to Finance Director','main','fd')}</div>`:S.role==='fd'&&!g.wait.length&&!all?`<div class="acts">${btn('as','Switch back to Ops Manager','main','ops')}</div>`:''}${all||(S.role==='ops'&&idle())?viewSummary():''}${all?'':'<div class="row cols small soft" aria-hidden="true"><span>Vendor</span><span>What we found</span><span>On the invoice</span><span>What we read</span></div>'}`+order.filter(k=>g[k].length||(k==='ready'&&!idle())).map(k=>`<section class="group g-${k}"><div class="ghead"><h2>${H[k][0]} (${g[k].length})</h2><strong class="num">${H[k][1](g[k])}</strong></div>
   ${g[k].map(i=>`<a class="row" href="#/inv/${i.id}"><span><b>${esc(i.vendor)}</b><span class="soft small">${esc(V(i).no)}</span>${late(i)&&k!=='done'?` <span class="tag needs">${late(i)}</span>`:''}</span><span class="why"><b>${headline(i)}</b>${why(i)?`<span class="soft small">${esc(why(i))}</span>`:''}</span><span class="cut" aria-hidden="true">${crop(V(i).img,totCrop(V(i)),.62,checks(i).sum[0]==='needs'&&k!=='done')}</span><span class="amt num${st(i).status==='rejected'?' no':''}">${total(i)===null?'Unknown':usd(total(i))}</span></a>`).join('')||'<p class="empty soft">Nothing here right now.</p>'}</section>`).join('');
}
function viewLog(){
  const T=track(),last=[...S.log].reverse().find(e=>!e.undone&&e.before);
  return`<div class="top"><h1 tabindex="-1">Decision log</h1>${S.log.length?btn('csv','Download as CSV'):''}</div>
  ${last?`<div class="last-decision"><div><span class="small soft">Last decision</span><p><strong>${esc(last.action)}</strong> &middot; ${last.id?esc(byId(last.id).vendor)+' '+esc(last.no):esc(last.detail)}${last.amt===null?'':' &middot; '+usd(last.amt)}</p></div>${btn('undo','Undo last decision')}</div>`:''}
  <h2 style="margin-top:24px">How each check is doing</h2><p class="soft">Each problem counts once, by your final answer, however many steps it took.</p>
  <div class="track">${Object.keys(NAMES).map(k=>`<div><span class="small">${NAMES[k]}</span><b class="num">${T[k][1]?`You agreed with ${T[k][0]} of ${T[k][1]}`:'No flags decided yet'}</b></div>`).join('')}</div>
  <h2 style="margin-top:28px">Decisions</h2>${S.log.length?`<div class="group scroll" style="margin-top:12px"><table class="log"><thead><tr><th>When</th><th>Who</th><th>Invoice</th><th>What happened</th><th>Reason</th><th>Checks and policy then</th></tr></thead><tbody>
  ${[...S.log].reverse().map(e=>{const i=e.id&&byId(e.id);return`<tr class="${e.undone?'undone':''}"><td class="num">${new Date(e.t).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</td><td>${ROLE[e.who]}</td><td>${i?`${esc(i.vendor)}<br><span class="small">${esc(e.no)}${e.ver==='Replacement'?`<br>${e.no===i.no?'Replacement copy':`Replaces ${i.no}`}`:''}</span>`:'All undecided invoices'}</td><td><b>${e.undone?'Undone &middot; ':''}${esc(e.action)}</b><br>${esc(e.detail)}</td><td>${esc(e.reason||(e.before?'None given':''))}</td><td class="small">${esc(e.ctx)}</td></tr>`}).join('')}</tbody></table></div><p class="soft small" style="margin-top:10px">Undoing adds a new entry. Nothing is erased.</p>`:`<div class="box"><p>No decisions yet. Approve, correct or reject an invoice and it will appear here.</p><div class="acts"><a class="btn main" href="#/queue">Go to invoices</a></div></div>`}`;
}
const viewStart=()=>`<div class="hero"><div class="start"><h1 tabindex="-1">See which invoices are safe to approve</h1><p>Add a batch of invoices. We check each one, show you where every number came from, and tell you which ones need you.</p>
  <div class="acts">${btn('begin','Try 6 sample invoices','main')}<button class="btn" disabled aria-describedby="upnote">Upload invoices</button></div><p class="small soft" id="upnote">Uploading your own files isn't available in this demo. The samples need no setup.</p></div>
  <figure class="peek"><div class="peekdoc"><img src="img/A5_invoice.png" alt="Part of an invoice with lines of $640.00, $220.00 and $95.00, and a printed total of $1,055.00"><div class="mark" style="left:79.3%;top:81.7%;width:20.1%;height:14.7%"></div></div>
  <figcaption><span class="tag needs">Needs you</span> <span>The lines add up to $955.00, but the total says $1,055.00.</span></figcaption></figure></div>`;
const STEPS=['Reading 6 invoices, 1 purchase order and 2 policies','Adding up the lines','Looking for duplicates','Comparing with your purchase order and limits'];
const viewReading=()=>`<div class="start"><h1 tabindex="-1">Checking your invoices</h1><ul class="reading" role="status">${STEPS.map((s,k)=>`<li class="${k===ui.step?'on':''}">${k<ui.step?'Done: ':''}${s}</li>`).join('')}</ul><div class="thumbs" aria-hidden="true">${INV.map((i,k)=>`<img src="img/${i.img}.png" alt="" style="opacity:${ui.step>0||k===0?1:.45}">`).join('')}</div></div>`;
// Guide for reviewers. It is part of the prototype, not the product.
const moved=id=>st(byId(id)).status!=='open';
const GUIDE=[['Clean invoice','#/inv/A2',()=>S.seen.A2],["Scan we can't read",'#/inv/A4',()=>st(byId('A4')).total!==null||st(byId('A4')).rep||moved('A4')],['Duplicate','#/inv/A1',()=>!!st(byId('A1')).dup||moved('A1')||moved('A3')],['Policies that disagree','#/inv/B1',()=>!!S.policy||moved('B1')],['Correct, then approve','#/inv/A5',()=>st(byId('A5')).status==='approved'],['Decision log','#/log',()=>S.seen.log]];
const viewGuide=()=>`<div class="gbar"><b>Prototype guide</b><ol>${GUIDE.map(([n,h,d],k)=>`<li><a href="${h}"${location.hash===h?' aria-current="page"':''}><span class="n${d()?' ok':''}">${d()?'✓':k+1}</span>${n}${d()?'<span class="vh"> (done)</span>':''}</a></li>`).join('')}</ol><button class="link small" data-act="restart">Start over</button><button class="link small" data-act="guide">Hide</button></div>`;

function render(focus){
  const h=location.hash||'#/queue',m=h.match(/^#\/inv\/(\w+)$/),i=m&&byId(m[1]);
  if(S.started&&ui.step===undefined){const k=i?i.id:h==='#/log'&&S.log.length?'log':'';if(k&&!S.seen[k]){S.seen[k]=1;save()}}
  $('#app').innerHTML=ui.step!==undefined?viewReading():!S.started?viewStart():i?viewInv(i):h==='#/log'?viewLog():viewQueue();
  $('#guide').innerHTML=S.started&&S.guide&&!NOGUIDE&&ui.step===undefined?viewGuide():'';$('#role').value=S.role; document.querySelectorAll('[data-nav]').forEach(a=>a.dataset.nav===(h==='#/log'?'log':'queue')?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  if(focus){const e=$('#app h1');if(e)e.focus({preventScroll:true})}
}
function begin(then){ui.step=0;render(true);const go=()=>{ui.step++;if(ui.step<STEPS.length){render();setTimeout(go,650)}else{delete ui.step;S.started=true;S.t0=Date.now();save();if(then)location.hash=then;render(true)}};setTimeout(go,900)}
const here=()=>{const m=location.hash.match(/^#\/inv\/(\w+)$/);return m&&byId(m[1])};
const needReason=()=>{const v=$('#reason').value,o=v==='Other'&&$('#other').value.trim();if(v&&(v!=='Other'||o))return o?`Other: ${o}`:v;ui.err=v?'Add a few words, so the log makes sense later.':'Choose a reason so the log makes sense later.';render();if(v){$('#reason').value=v;showOther();$('#other').focus()}else $('#reason').focus();return''};
const showOther=()=>{const b=$('#otherbox');if(b)b.hidden=$('#reason').value!=='Other'};
function amountError(message){
  const raw=$('#amt').value;
  ui.err=message;
  render();
  const input=$('#amt');
  input.value=raw;
  input.focus();
  return null;
}
function cents(){
  const raw=$('#amt').value.trim().replace(/^\$/,'');
  // Validate grouping before stripping commas. A decimal comma could change the amount by 100x.
  const valid=/^(?:\d{1,7}|\d{1,3}(?:,\d{3}){1,2})(?:\.\d{1,2})?$/.test(raw);
  const value=Number(raw.replace(/,/g,''));
  if(!valid||value<=0||value>=10000000)return amountError('Enter a positive dollar amount up to $9,999,999.99. Use a decimal point for cents, like 7.90.');
  return Math.round(value*100);
}
function approve(i,reason){
  const b=blockers(i);if(b.length){ui.form=null;render(true);toast(`This can't be approved yet: ${b.map(k=>NAMES[k].toLowerCase()).join(', ')}.`);return}
  const x=exceptions(i);
  record(i,x.length?'Approved with an exception':'Approved',[usd(total(i))+' to '+i.vendor+'.',...x].join(' '),reason,[],()=>{st(i).status='approved'},true);
  toast(`${usd(total(i))} approved and saved to the log.`);render(true);
}
// A rejection only counts as agreeing with a flag when the reason is about that flag.
const REJECT_FB={'Wrong amount':['sum','po'],'Duplicate':['dup'],'Breaks our policy':['po','lim']};

const ACT={
  begin(){begin(/^#\/inv\//.test(location.hash)?null:'#/queue')},
  restart(){const n=S.log.filter(e=>!e.undone&&e.before).length;if(!n)return ACT.reset();$('#resetnote').textContent=`This clears ${n===1?'your 1 decision':`all ${n} decisions`} and the log. It can't be undone.`;$('#reset').showModal()},
  keepgoing(){$('#reset').close()},
  reset(){if($('#reset').open)$('#reset').close();S=fresh();ui={doc:null,box:null,form:null,err:''};save();location.hash='#/queue';render(true);toast('Everything is reset.')},
  show(a){const[d,b]=a.split('|');if(!docs(here()).some(x=>x[1]===d)){toast("We can't show that source for this invoice.");return}
    ui.doc=d;ui.box=b==='auto'?null:b.split(',').map(Number);render();if(matchMedia('(max-width:820px)').matches)$('#doc').scrollIntoView({block:'start'});else{const e=document.querySelector(`[data-act=show][data-arg="${a}"]`);if(e)e.focus({preventScroll:true})}},
  tab(a){ui.doc=a;ui.box=null;render();const e=document.querySelector(`.tabs [data-arg="${a}"]`);if(e)e.focus({preventScroll:true})},
  form(a){const i=here();if(a==='fdok'&&!S.log.some(e=>e.id===i.id&&e.action==='Opened for review'&&!e.undone))note(i,'Opened for review',`${usd(total(i))}, by the Finance Director.`);
    ui.form={kind:a};ui.err='';ui.copied=false;render();const e=$('#reason,#amt');if(e)e.focus()},
  guide(){S.guide=!S.guide;save();render()},
  as(a){S.role=a;ui.form=null;save();render(true);scrollTo(0,0)},
  cancel(){ui.form=null;ui.err='';render(true)},
  async copy(k){const i=here(),m=message(i,k);try{await navigator.clipboard.writeText(m);note(i,'Copied a message',{vendor:'Question for the vendor.',tofd:'Summary for the Finance Director.',remind:'Reminder for the vendor.'}[k]+' Copying is not sending.');ui.copied=true;render();toast(k==='remind'?'Copied.':'Copied. Send it, then mark it as sent.')}catch(e){const t=$('#msg');if(t){t.focus();t.select()}toast("Your browser didn't allow copying. The text is selected, so copy it yourself.")}},
  sent(k){const i=here(),by=`Marked as sent by the ${ROLE[S.role]}. This app didn't send it.`;
    if(k==='tofd'){if(blockers(i).some(b=>b!=='lim'))return;record(i,'Submitted to Finance Director',`${usd(total(i))}. ${by}`,'Above approval limit',[['lim',true]],()=>{st(i).status='fd'},true);toast('Now waiting for the Finance Director.')}
    else{const w=askWhy(i),c=checks(i);record(i,'Waiting for vendor',`${w}. ${by}`,'Needs the vendor to answer',['sum','po'].filter(x=>c[x][0]==='needs').map(x=>[x,true]),()=>{st(i).status='vendor';st(i).ask={why:w,t:Date.now()}},true);toast('On hold until the vendor answers.')}
    render(true)},
  reply(){const i=here(),was=total(i),r={...i,...i.rep};record(i,'Received a replacement invoice',`${r.no===i.no?`A clearer copy of ${i.no}`:`${r.no} replaces ${i.no}`}. Total: ${was===null?'unreadable':usd(was)} to ${usd(r.total)}. The vendor's reply is simulated.`,'Sent by the vendor',[],()=>{Object.assign(st(i),{status:'open',rep:true,total:null,acc:null})});toast('Replacement received. All the checks ran again.');render(true)},
  approve(){const i=here();if(total(i)>100000&&!blockers(i).length){ui.form={kind:'big'};render(true)}else approve(i,'')},
  'do-approve'(){approve(here(),'')},
  'do-anyway'(){const r=needReason();if(r)approve(here(),r)},
  'do-fdok'(){const r=needReason();if(r)approve(here(),r)},
  'do-reject'(){const i=here(),r=needReason();if(!r)return;record(i,'Rejected',total(i)===null?'Amount unreadable.':usd(total(i))+'.',r,having(i,'needs').map(([k])=>k).filter(k=>(REJECT_FB[r]||[]).includes(k)).map(k=>[k,true]),()=>{st(i).status='rejected'},true);toast('Rejected and saved to the log.');render(true)},
  'do-sumok'(){const i=here(),r=needReason();if(!r)return;const t=total(i);record(i,'Accepted a difference',`The invoice shows ${usd(V(i).total)}, the lines add up to ${usd(lineSum(i))}, and ${usd(t)} was accepted. ${usd(Math.abs(t-lineSum(i)))} is unexplained.`,r,[['sum',false]],()=>{st(i).acc=t});toast('Saved as an exception. '+trackLine('sum'));render(true)},
  'do-amount'(){const i=here(),v=cents();if(v===null)return;ACT.setTotal(i,v)},
  'use-lines'(){const i=here();ACT.setTotal(i,lineSum(i))},
  setTotal(i,v){const was=total(i),bad=checks(i).sum[0]==='needs';if(v===was)return amountError('That is already the total. Enter a different amount.')
    record(i,'Changed the total',`${was===null?'Unreadable':usd(was)} to ${usd(v)}.${V(i).total!==null?` The invoice shows ${usd(V(i).total)}.`:''}`,was===null?'Read from the original':v===lineSum(i)?'Matches the lines':'Entered by hand',bad&&was===V(i).total?[['sum',true]]:[],()=>{st(i).total=v;st(i).acc=null});toast('Saved, and the checks ran again.'+(bad?' '+trackLine('sum'):''));render(true)},
  keep(a){const[k,r]=a.split('|').map(byId);record(r,'Rejected',`${usd(total(r))}. Duplicate of ${V(k).no}.`,'Duplicate',[['dup',true]],()=>{st(r).status='rejected'},true);toast('Saved. '+trackLine('dup'));if(here()!==k)location.hash='#/inv/'+k.id;else render(true)},
  separate(){const i=here(),o=twin(i),r=$('#reason').value;record(i,'Marked as separate orders',`${V(i).no} and ${V(o).no}. The duplicate flag stays visible as overridden.`,r,[['dup',false]],()=>{st(i).dup=st(o).dup='separate'});toast("Got it. We'll treat these as two separate invoices.");render(true)},
  policy(a){record(null,'Chose a policy',a==='unsure'?'Not sure, so the stricter August 2026 policy applies.':`${POL[a].name} is in force.`,a==='unsure'?'Not sure which is current':a==='jan'?'Older policy, chosen by the Ops Manager in this demo':'Confirmed by the Ops Manager',[],()=>{S.policy=a});toast('Policy saved. The checks ran again.');render(true)},
  undo(){const e=[...S.log].reverse().find(x=>!x.undone&&x.before);if(!e)return;const b=JSON.parse(e.before);S.inv=b.inv;S.policy=b.policy;e.undone=true;push({id:e.id,no:e.no,ver:e.ver,amt:e.amt,action:'Undone',detail:`${e.action}: ${e.detail}`});save();toast('Undone. Both entries stay in the log.');render(true)},
  csv(){const q=v=>{v=String(v);if(/^[=+\-@]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};const rows=[['When','Who','Vendor','Invoice','Version','Original invoice','Amount','What happened','Detail','Reason','Policy','Checks and policy then','Undone']].concat(S.log.map(e=>{const i=e.id&&byId(e.id);return[new Date(e.t).toISOString(),ROLE[e.who],i?i.vendor:'All undecided',e.no,e.ver,i?i.no:'',e.amt===null?'':(e.amt/100).toFixed(2),e.action,e.detail,e.reason,e.pol,e.ctx,e.undone?'Yes':'No']}));
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(q).join(',')).join('\r\n')],{type:'text/csv'}));a.download='decision-log.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast('Log downloaded.')}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(b&&ACT[b.dataset.act])ACT[b.dataset.act](b.dataset.arg)});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='amt')ACT['do-amount']()});
document.addEventListener('change',e=>{if(e.target.id==='reason')showOther()});
$('#role').addEventListener('change',e=>{S.role=e.target.value;ui.form=null;save();render()});
addEventListener('hashchange',()=>{ui.doc=ui.box=ui.form=null;ui.err='';render(true);scrollTo(0,0)});
render();
