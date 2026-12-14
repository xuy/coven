'use strict';
const C=req('company'),B=req('brief'),$=id=>document.getElementById(id),money=C.cash;
let s=B.initial(),b=B.create(src.juniper,s),out='Jules',file='live',draft=null,answer='';
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pages=['brief','handoff','purchase','deadline','backup','questions','sources','code'];
const page=()=>pages.includes(location.hash.slice(1))?location.hash.slice(1):'brief';
const arr=n=>Array.from({length:n},(_,i)=>i+1);
const label={Renew:'Harbor renewal',Import:'Data move',Verify:'Data check',Train:'Client training',GoLive:'Go live'};
const day=d=>(d>5?'next ':'')+['Monday','Tuesday','Wednesday','Thursday','Friday'][(d-1)%5];
const chip=(v,title)=>'<span class="chip '+v+'">'+(title||({pass:'Ready',unknown:'Confirm',blocked:'Blocked'})[v])+'</span>';
const dot=v=>'<i class="dot '+(v==='pass'?'ok':v)+'"></i>';
const jump=(k,t)=>'<a class="inline" href="#'+k+'">'+t+' →</a>';
const act=(id,t,cls='')=>'<button data-act="'+id+'" class="'+cls+'">'+t+'</button>';
const heading=(version,title)=>'<div class="cap">'+version+'</div><h2>'+title+'</h2>';
const table=(head,rows,extra='')=>'<div class="wide"><table class="'+extra+'"><thead><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>typeof v==='object'?'<td class="'+v.cls+'">'+v.value+'</td>':'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const details=(t,c)=>'<details><summary>'+t+'</summary>'+c+'</details>';
const note=(t,status='')=>'<div class="note padtop '+status+'">'+t+'</div>';
const card=(a,d=false)=>'<section class="'+(d?'dark':'card')+'">'+a+'</section>';
const pair=(a,d)=>'<div class="grid">'+card(a)+card(d)+'</div>';
const status=x=>x?'pass':'blocked';
const field=(id,prompt,options)=>'<label class="control"><span>'+prompt+'</span><select id="f-'+id+'" data-field="'+id+'">'+options.map(([value,text])=>'<option value="'+value+'" '+(String(s[id])===String(value)?'selected':'')+'>'+text+'</option>').join('')+'</select></label>';
const choices=(key,rows,sel)=>'<div class="choices">'+rows.map(([v,t])=>'<button class="'+(v===sel?'pick':'')+'" aria-pressed="'+(v===sel)+'" data-key="'+key+'" data-value="'+v+'">'+t+'</button>').join('')+'</div>';
function training(){
 return field('training','Training plan',Object.entries(B.modes).map(([k,t])=>[k,t+(b.options[k]?' · '+b.options[k].hours+'h':' · impossible')]))
}
const hours=()=>field('budget','Training hours available before Monday',[0,2,4,8,10,12,14,16,18,24].map(t=>[t,t+' hours']));
function handoffText(){
 const x=b.handoff.first;
 if(!x)return 'Maya owns Monday and Tuesday. Eli takes over on Wednesday.';
 return x.status==='gap'?'Nobody owns '+day(x.d)+'.':x.status==='unknown'?'Eli’s start date is unconfirmed.':x.known.join(' and ')+' both own '+day(x.d)+'.'
}
function purchaseText(){
 const z=b.order,errors=[];
 if(z.who==='Maya')errors.push('Maya requested it');
 if(z.limit<z.amount)errors.push(z.who+'’s limit is '+money(z.limit));
 if(z.amount>z.available)errors.push('only '+money(z.available)+' is free');
 if(z.checks[3].status!=='pass')errors.push(z.bids===null?'confirm the bid count':(z.required-z.bids)+' more bid'+(z.required-z.bids>1?'s':'')+' needed');
 if(!errors.length)return z.who+' can sign under the modeled rules.';
 return errors.map(t=>t[0].toUpperCase()+t.slice(1)+'.').join(' ')
}
const when=x=>x.earliest?'Earliest finish is '+day(x.earliest)+'.':'No finish in the next ten workdays.';
function why(x){
 const r=x.reason;
 if(!r)return 'This calendar keeps Harbor’s renewal on time and meets Juniper’s deadline.';
 if(r.kind==='capacity')return r.pool.join(' and ')+' need'+(r.pool.length===1?'s':'')+' '+r.demand+' workdays by '+day(r.cutoff)+', with only '+r.supply+' available. The conflicting tasks are '+r.tasks.map(k=>label[k]).join(' and ')+'.';
 if(r.kind==='qualification')return 'Nobody available is trained for '+label[r.task].toLowerCase()+'.';
 if(r.kind==='sequence')return 'Even with unlimited staffing, the launch takes '+x.dependencyOnly+' working days in sequence. Adding a backup cannot make it fit in five.';
 return 'No assignment fits the available dates and skills by Friday.'
}
const roster=p=>p?p+' away':'Full team';
function coverageText(){
 if(!b.selected)return 'No plan of this kind can meet the deadline. Showing untrained staff.';
 if(!b.budgetOK)return 'Requires '+(b.selected.hours-s.budget)+' more training hours.';
 if(!b.missed.length)return 'All four individual absences are covered.';
 if(b.missed.length===5)return 'Even full staffing misses Friday.';
 const names=b.missed.map(x=>x.who).filter(Boolean);
 return names.length===4?'Every absence breaks the schedule.':'Friday slips if '+names.join(' or ')+' is out.'
}
const four=()=>[b.handoff.status,b.order.status,status(b.schedule.status==='pass'&&b.budgetOK),status(!b.missed.length&&b.budgetOK)];
function home(){
 const sections=[
 ['handoff','Who owns Juniper each day?',handoffText()],
 ['purchase','Who can sign the '+money(b.order.amount)+' order?',purchaseText()],
 ['deadline','Can we deliver without bumping Harbor?',when(b.schedule)+(b.budgetOK?'':' Check the training budget.')],
 ['backup','What if one person is out?',coverageText()]];
 const left=heading('Decision brief','Four checks before we commit')+sections.map(([key,t,a],i)=>'<a class="linkrow" href="#'+key+'"><span class="index">0'+(i+1)+'</span><span><b>'+t+'</b><small>'+a+'</small></span>'+chip(four()[i])+'</a>').join('');
 const opt=b.options;
 const right=heading('What would it take?',b.all?'A conditional yes':b.normal?'Ready with the full team':!b.options.quick?'Friday is out of reach':'A path to Friday')+
 '<p>Before Monday, confirm the handoff, collect any missing bids, get a valid signature and finish the chosen training.</p>'+
 '<div class="line"><h3>With everyone present</h3><p>'+(opt.quick?'At least '+opt.quick.hours+' training hours.':'No training package meets Friday.')+'</p></div>'+
 '<div class="line"><h3>With any one person out</h3><p>'+(opt.robust?'At least '+opt.robust.hours+' training hours across the team.':'No package covers every absence.')+'</p></div>'+
 '<div class="line"><p class="muted">“Preview a fix” changes the handoff, assumes two bids and Nia’s signature, and tries the least training that covers all four absences. It keeps your amounts, staffing limits and deadlines.</p></div>';
 return '<div class="grid">'+card(left)+card(right,true)+'</div><div class="padtop">'+card('<div class="row between"><div><h3>What would you ask in your own company?</h3><p class="muted">Ten questions about customers, money, people and commitments, with the records to check.</p></div>'+jump('questions','Open the guide')+'</div>')+'</div>'
}
let sheet='Account,Owner,Start,End\nJuniper,Maya,Mon,Tue\nJuniper,Eli,Thu,Fri\nHarbor,Maya,Mon,Fri\nCedar,Jo,Mon,Wed\nCedar,Lee,Wed,Fri';
function sheetResult(){
 try{
  const x=req('roster').inspectSheet(sheet);
  const attention=x.reports.filter(r=>r.status!=='pass').length;
  return '<p><b>'+attention+' of '+x.reports.length+' accounts need attention.</b></p>'+table(['Account','Mon','Tue','Wed','Thu','Fri'],x.reports.map((r,i)=>[esc(x.accounts[i]),...r.days.map(t=>t.status==='covered'?esc(x.people[t.known[0]]):chip(t.status==='unknown'?'unknown':'blocked',({unknown:'Check',overlap:'Overlap',gap:'Gap'})[t.status]))]))+
  '<p class="muted padtop">Only the accounts you listed were checked. Exported source replaces labels with numbered IDs in order of first appearance.</p><div class="padtop">'+act('export-sheet','Save coded roster')+'</div>'
 }catch(e){return note('No verdict · '+esc(e.message),'blocked')}
}
function sheetView(){
 return '<div class="padtop" id="weekly">'+card(heading('Try your own week','Does every account have one owner?')+
 '<p>Paste four columns from a spreadsheet using tabs or commas. Use one row per account and owner. Include every in-scope account. This separate check stays in your browser and leaves the launch example unchanged.</p>'+
 '<label class="control"><span>Account, Owner, Start, End</span><textarea id="sheet" spellcheck="false" autocomplete="off">'+esc(sheet)+'</textarea></label>'+
 '<p class="muted">Dates include both endpoints. Use Mon through Fri, or ? for an unconfirmed start. To include an account with no owner enter its name followed by ,-,Mon,Fri. Labels are case sensitive. Use up to 40 people. Avoid sensitive information.</p>'+
 '<div class="row padtop">'+act('sheet','Check the week','primary')+act('clear','Clear data')+'</div><div class="padtop" id="sheet-result">'+sheetResult()+'</div>')+'</div>'
}

function handoff(){
 const days=b.handoff.days.map(t=>'<div class="day '+t.status+'"><small>'+t.day+'</small><b>'+({gap:'Nobody',covered:t.known[0],overlap:'Both',unknown:'Check'})[t.status]+'</b></div>').join('');
 const text=heading('0.9 · Ownership','If Juniper calls on Wednesday, who answers?')+
 '<p>Maya is responsible through Tuesday. Eli will take over the account. We need exactly one person accountable on each workday.</p><div class="daygrid">'+days+'</div>'+
 note(handoffText(),b.handoff.status)+
 '<p class="muted padtop">Multiple people can help. The owner makes sure the customer gets an answer.</p>'+
 details('Why check every day?','<p>If Eli starts Thursday, a Friday-only check passes. A customer escalation on Wednesday would have no accountable owner. Starting Tuesday instead creates overlapping responsibility.</p>');
 return pair(text,'<h3>Move the handoff</h3>'+field('start','Eli takes responsibility starting',[[1,'Monday'],[2,'Tuesday'],[3,'Wednesday'],[4,'Thursday'],[5,'Friday'],['?','Not confirmed']])+
 '<p class="muted">“Not confirmed” means the roster is incomplete. We need evidence before calling that a gap.</p><div class="padtop">'+act('owner','Try Wednesday','primary')+'</div><div class="line">'+jump('purchase','Check the purchase')+'</div><div class="line">'+act('open-sheet','Check your own roster ↓')+'</div>')+sheetView()
}
function purchase(){
 const z=b.order;
 const text=heading('0.10 · Spending','Can '+s.by+' sign this order?')+
 '<p>One supplier quoted two line items for Juniper. Our policy applies to the entire commitment.</p>'+
 '<div class="space">'+table(['Setup','Training','Total commitment'],[[money(18000),money(s.amount),'<b>'+money(z.amount)+'</b>']])+'</div>'+
 table(['Check','Evidence','Result'],z.checks.map(x=>[x.name,x.message,chip(x.status,x.status==='pass'?'Pass':undefined)]))+
 note(purchaseText(),z.status)+
 '<p class="muted padtop">'+(z.individual&&z.amount>z.limit?'Each line fits '+s.by+'’s limit alone. The combined order does not. ':'')+'Eligible independent signers — '+(z.signers.join(', ')||'no one')+'. A passing check does not execute a purchase.</p>'+
 details('Which rules are we applying?','<p>The supplier order needs two bids at $25,000 or more. Maya requested it, so she cannot sign. Ava’s limit is $20,000. Nia’s is $50,000. The services fund starts with $50,000. We deduct existing reservations before checking this one order.</p>');
 const controls='<h3>Test another approval</h3>'+field('by','Proposed signer',[['Ava','Ava · manager'],['Nia','Nia · director'],['Maya','Maya · requester']])+
 field('bids','Vendor bids on file',[[0,'None'],[1,'One'],[2,'Two'],['?','Not confirmed']])+
 field('amount','Supplier training quote',[1000,2000,6999,7000,12000,24000,35000].map(v=>[v,money(v)]))+
 field('hold','Money reserved for other work',[0,10000,20000,25000,35000].map(v=>[v,money(v)]))+
 act('buy','Try Nia and two bids','primary')+
 '<div class="line">'+jump('deadline','See the calendar')+'</div>';
 return pair(text,controls)
}
function calendar(x){
 if(!x.plan)return '';
 const last=Math.max(5,...x.plan.map(v=>v.end));
 return table(['Work',...arr(last).map(i=>C.day(i))],x.plan.slice().sort((a,b)=>(b.task==='Renew')-(a.task==='Renew')||a.start-b.start).map(t=>
 ['<b>'+label[t.task]+'</b><small>'+t.worker+'</small>',...arr(last).map(d=>{
  const busy=d>=t.start&&d<=t.end;
  return {cls:busy?'busy '+(t.task==='Renew'?'renew':d>5?'late':''):(d===5?'due':''),value:busy?t.worker:'·'}
 })]),'calendar');
}
function deadline(){
 const x=b.schedule;
 const text=heading('0.11 · Delivery',when(x))+
 '<p>Juniper needs a data move, a check, client training and a launch, in that order. Harbor’s renewal must be done by Tuesday. Each person can work on one task at a time.</p>'+
 note(why(x),x.status)+'<div class="padtop">'+calendar(x)+'</div>'+
 '<p class="muted padtop">The calendar shows the earliest workable finish, even when it runs late. Blue marks Harbor. We assume the supplier is cleared and training is complete before Monday.</p>'+
 details('Why the dependency list is insufficient','<p>The Juniper tasks alone take '+x.dependencyOnly+' days. Coven also checks who is free to do each task. It holds Harbor’s deadline fixed while finding the earliest Juniper finish.</p>');
 const controls='<h3>Change the work</h3>'+
 field('length','Data move duration',[[1,'One day'],[2,'Two days'],[3,'Three days']])+training()+hours()+
 '<p class="muted">'+(b.options.quick?'The cheapest way to make Friday with everyone present costs '+b.options.quick.hours+' hours.':'No course combination makes a six-day sequence fit in five days.')+'</p>'+
 '<div class="padtop">'+act('quick','Try the cheapest full-team plan','primary')+'</div>'+
 (!b.budgetOK?note(coverageText(),'blocked'):'')+'<div class="line">'+jump('backup','Check for absences')+'</div>';
 return pair(text,controls)
}
function courses(t){
 if(!t)return '<p>There is no such training plan for this calendar. Showing the untrained roster.</p>';
 if(!t.ids.length)return '<p>No one has been cross-trained.</p>';
 return table(['Train','New skill','Hours'],t.ids.map(id=>{const c=b.original.courses[id];return [c.worker,label[c.task],c.hours]}))
}
function backup(){
 const r=b.r,person=b.coverage.find(x=>x.who===out),x=person.schedule;
 const changes=b.repair&&r.cheapest?b.repair.hours-r.cheapest.hours:0;
 const title=r.cheapest?'Cover all four absences in '+r.cheapest.hours+' training hours.':'Training alone cannot save Friday.';
 const list=Object.keys(B.modes).map(k=>{
  let v=b.options[k];
  if(!v)return [B.modes[k],'—','Impossible','—'];
  let z=r.ledger.find(y=>y.ids.join()===v.ids.join());
  return [B.modes[k]+(k===s.training?' ✓':''),v.hours,z.passed+' / '+r.total,z.failed.map(x=>x==='(full)'?'full team':x).join(', ')||'None']
 });
 const left=heading('0.12 · Continuity',title)+
 '<p>Choose training before the week starts. On Monday morning, the team learns who is out and can rearrange the work. Test each person separately.</p>'+
 '<div class="space">'+table(['Plan','Hours','Cases passed','Cases that fail'],list)+'</div>'+
 '<p class="muted">Five cases include the full team and four single absences. These are checks of the delivery calendar. The hour budget and other approvals are separate.</p>'+
 (changes>0?note('Buying the two-names plan first and adding courses later takes at least <b>'+b.repair.hours+' hours</b>. Choosing the right mix upfront saves '+changes+' hours.'):'')+
 '<div class="line"><h3>Replay the selected plan</h3>'+choices('out',b.coverage.map(v=>[v.who||'full',roster(v.who)]),out||'full')+
 note('<b>'+roster(out)+' · '+when(x)+'</b> '+why(x),x.status)+calendar(x)+'</div>'+
 details('Inspect the search','<p>Coven checked '+r.ledger.length+' combinations across '+b.stats.checks+' calendars. '+r.robust+' combinations cover all five cases. '+r.affordable+' fit your training budget and cover all five. The solver backtracked '+b.stats.backtracks+' times inside the calendars.</p><p>'+act('log','Save the comparison table')+'</p>');
 const right='<h3>Which backup is worth it?</h3>'+training()+hours()+field('capacity','Rae’s total time available',[[10,'Available throughout'],[1,'One day only']])+
 '<div class="choices">'+act('double','Test two names')+act('robust','Test full coverage','primary')+'</div>'+
 note(coverageText(),four()[3])+'<div class="line"><h4>Selected training</h4>'+courses(b.selected)+'</div>'+
 '<div class="line">'+jump('brief','Review the decision')+'</div>';
 return pair(left,right)
}
function questions(){
 const rows=[
 ['Who owns a customer after a handoff?','A renewal is at risk during a reorganization. List every day between the old and new assignments. Flag dates with no clear owner.','Customer list, outgoing and incoming owners, effective dates and leave.','handoff'],
 ['Who can say yes to a purchase?','A supplier sends a split quote. Check the whole commitment against the signer’s authority, independence and remaining budget.','Quote, requester, approval limits, reserved spend and bid records.','purchase'],
 ['Can Sales promise a delivery date?','Work backward from a launch. Can the same people still meet their earlier promises?','Job durations, deadlines, dependencies, skills and availability.','deadline'],
 ['What breaks if someone is out?','Try each absence separately. Can another qualified person actually do the work on the right day?','Coverage roster, available days and other assigned work.','backup'],
 ['Where would a hire or extra help matter?','Remove one constraint at a time. If the data move takes three days, a second specialist cannot shorten the six-day sequence to Friday under these rules. Model a candidate explicitly to test capacity.','Qualified staff, duration estimates and which work can be split. Hiring lead time and cost need a separate evaluation.','deadline'],
 ['Which responsibility should we duplicate first?','Compare the cheapest training for an ordinary week with training that also works during leave. Check whether two jobs depend on the same backup.','Courses, skills gained, training time and deadlines.','backup'],
 ['Which commitments would a reorganization put at risk?','Compare owner gaps, qualified staff and delivery dates before and after a change. Actual adoption of the new responsibilities needs follow-up.','Effective dates, live commitments and a proposed roster.','handoff'],
 ['Which team is waiting on whom?','Use dependencies to identify the next required handoff. Measuring actual waiting time needs arrival, ready, start and completion events.','Workflow and event timestamps. The current planner provides a schedule, not a historical delay diagnosis.','deadline'],
 ['Are we counting the same budget twice?','Subtract approved reservations from the budget before considering a new order. Checking a live portfolio also requires a complete ledger and consistent order identifiers.','Fund balance, reservations and open commitments.','purchase'],
 ['Which project should we stop?','First identify the promises in conflict. To choose between them, compare customer impact, penalties and strategic value. Coven preserves both deadlines here. It cannot decide whose interests should come first.','Decision rights, customer contracts, value estimates and explicit priorities.',null]
 ];
 return card(heading('Manager’s guide','Ten questions worth asking')+'<p>Open any question to see what to check and where Coven can help. I chose these for practical consequences and ease of verification. The order reflects those choices, not survey results.</p><div class="padtop">'+rows.map(([q,a,e,k],i)=>'<details '+(i===0?'open':'')+'><summary>'+(i+1)+'. '+q+'</summary><p>'+a+'</p><p><b>Records to gather</b><br>'+e+'</p><p>'+(k?jump(k,i<4?'Test this question':'Explore part of the question'):'Requires a management judgment beyond the current model.')+'</p></details>').join('')+'</div>')+
 '<div class="padtop">'+card(heading('Beyond the launch','What else belongs on the executive agenda?')+
 '<p>These four questions require evidence beyond the launch example.</p>'+
 details('Are we funding our stated priorities?','<p>Map project spending and staffing to the top three objectives. Start with the largest project that has no matching objective. Ask what obligation or outcome justifies keeping it.</p>')+
 details('What happens if our biggest customer or supplier leaves?','<p>List the revenue, margin, replacement time, contractual terms and downstream commitments that depend on that relationship. Try a delay as well as a complete loss.</p>')+
 details('Are our incentives rewarding the wrong outcome?','<p>If support tickets close faster, check reopened cases and repeat contacts too. Rising closures alone cannot tell you whether customer problems were solved.</p>')+
 details('Who can authorize an emergency exception?','<p>Identify who can request, approve and independently review an exception. Check when it expires and whether someone actually reviewed the last one.</p>'))+'</div>'
}
function sources(){
 const external=(url,t)=>'<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+t+' ↗</a>';
 return card(heading('Model boundaries','What came from practice?')+
 '<p>Juniper and Harbor, the people, deadlines, quotes, job durations and training costs are fictional. The program uses the following public rules and worked examples as checks.</p>'+
 '<h3 class="padtop">One accountable owner</h3><p>'+external('https://handbook.gitlab.com/handbook/people-group/directly-responsible-individuals/','GitLab’s DRI guide')+' describes one accountable individual and cases needing additional approvals. We chose one named owner per workday. An unknown start date requires confirmation.</p>'+
 '<h3 class="padtop">Buying rules</h3><p>'+external('https://handbook.gitlab.com/handbook/finance/procurement/','GitLab’s procurement guide')+' lists a two-bid requirement for new spend in its $25K–$100K quick-bid band. We use the two lowest bands as an illustration and choose our own signers, amounts, aggregation and budget rules. A passing check covers only the listed conditions.</p>'+
 '<h3 class="padtop">Calendar arithmetic</h3><p>'+external('https://www.pmi.org/learning/library/critical-path-method-calculations-scheduling-8040','Kramer and Jenkins, Exhibit 5')+' gives six activities and a 16-day project. Coven reproduces the duration and path A, B, D, F. In our launch, workers also have limited time. Tasks use consecutive working days and one qualified person. No interruptions, overtime, funding delays or duration uncertainty are inferred.</p>'+
 '<h3 class="padtop">Staffing and fallback</h3><p>'+external('https://sre.google/sre-book/being-on-call/','Google’s Being On-Call')+' derives a minimum of eight for two simultaneous duties at a 25% individual limit. Coven checks a four-week version. The launch uses separate staffing assumptions. Training occurs before Monday. Each listed course is assumed sufficient. The delivery team learns of one absence before work starts.</p>'+
 '<h3 class="padtop">What a pass means</h3><p>The stated rules permit the plan. They cannot establish actual customer consent, enforce authority, prove competence or guarantee delivery. No change leaves this page. Keep the funding, ownership and calendar checks together before making a promise.</p><div class="line">'+jump('code','Inspect the programs')+'</div>')
}
const sourceText=()=>file==='live'?b.source:src[file];
function execute(text){
 try{
  const r=C.run(text);
  return r.scenarios.map(t=>t.id+' · '+t.status.toUpperCase()+'\n'+t.reports.map(x=>{
   const prefix='  '+x.op+' '+x.name+' · '+x.status+'\n';
   switch(x.op){
    case 'inspect':return prefix+x.days.map(d=>'    '+d.day+' · '+d.status+' '+d.known.join(', ')).join('\n');
    case 'check':return prefix+'    '+money(x.amount)+' · '+x.who+'\n'+x.checks.map(y=>'    '+y.status+' · '+y.message).join('\n');
    case 'schedule':return prefix+'    Earliest slot '+(x.earliest||'unavailable')+' · due '+x.by+'\n'+(x.reason?'    '+JSON.stringify(x.reason)+'\n':'')+(x.plan||[]).map(a=>'    '+a.task+' · '+a.worker+' · '+a.start+'–'+a.end).join('\n');
    case 'protect':return prefix+'    '+x.robust+' of '+x.ledger.length+' plans cover all cases.\n    '+(x.cheapest?'Minimum '+x.cheapest.hours+'h · '+x.cheapest.ids.join(', '):'No solution.');
   }
  }).join('\n')).join('\n\n')
 }catch(e){return 'No verdict · '+e.message}
}
function code(){
 const names={live:'Your current launch plan',juniper:'Original launch and alternatives',handoff:'Account handoff',approvals:'Signing rules',project:'Published project schedule',rotation:'Published staffing example'};
 const text=draft??sourceText();
 return heading('Workbench','Run an organization program')+'<p>The controls generate executable scenarios. The Compare scenario searches for training plans. AsPlanned runs your selection. Each scenario starts fresh. Changing the code here only affects this run.</p>'+
 '<div class="grid equal padtop">'+card('<div class="row"><select aria-label="Example" id="file">'+Object.entries(names).map(([k,v])=>'<option value="'+k+'" '+(file===k?'selected':'')+'>'+v+'</option>').join('')+'</select>'+act('restore','Restore')+'</div><textarea aria-label="Program" id="source" spellcheck="false">'+esc(text)+'</textarea><div class="row">'+act('run','Run program','primary')+act('save','Save source')+'</div>')+
 card('<h3>Result</h3><pre id="result">'+esc(answer||execute(text))+'</pre><p class="muted">A blocked example is a valid result. A syntax error or exhausted search yields no verdict. Use small, trusted inputs.</p>')+'</div>'+
 details('How was this checked?','<p>We checked '+tests.ownership.cases+' handoff configurations and '+tests.spend.cases+' purchase cases. A separate scheduler checked '+tests.schedule.cases+' calendars plus '+(tests.coverage.regular.passed+tests.coverage.restricted.passed)+' backup scenarios. These are correctness checks on modeled worlds. The kit includes the source, comparisons, reference cases and documentation.</p>')
}
function render(){
 const p=page(),business=pages.indexOf(p)<5;
 $('heading').hidden=!business;
 $('nav').innerHTML=pages.slice(0,5).map((k,j)=>'<a href="#'+k+'" '+(k===p?'class="current" aria-current="page"':'')+'>'+(j?dot(four()[j-1]):'')+['Brief','Handoff','Purchase','Deadline','Backup'][j]+'</a>').join('');
 $('banner').className=b.all?'ok':'';
 $('banner').innerHTML=b.all?'<b>Conditional yes.</b><span>The plan covers all five staffing cases if the approvals and training happen before Monday.</span>':b.normal?'<b>Yes with the full team.</b><span>'+coverageText()+'</span>':'<b>Don’t promise Friday yet.</b><span>'+[b.handoff.status!=='pass'?'Confirm the handoff.':'',b.order.status!=='pass'?'Resolve the supplier order.':'',b.schedule.status!=='pass'?'The work runs past Friday.':'',!b.budgetOK?coverageText():''].filter(Boolean).join(' ')+'</span>';
 $('panel').innerHTML=({brief:home,handoff,purchase,deadline,backup,questions,sources,code})[p]();
}
const download=(name,text)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)};
function update(change,focus){
 Object.assign(s,change);b=B.create(src.juniper,s);
 if(file==='live'&&draft===null)answer='';
 render();if(focus)$(focus)?.focus({preventScroll:true})
}
$('reset').onclick=()=>{out='Jules';update(B.initial())};
$('repair').onclick=()=>update({start:3,by:'Nia',bids:2,training:'robust'});
$('panel').oninput=e=>{if(e.target.id==='sheet'){sheet=e.target.value;$('sheet-result').textContent='Press Check the week to refresh.'}if(e.target.id==='source'){draft=e.target.value;answer='Edited. Run again to refresh.';$('result').textContent=answer}};
$('panel').onchange=e=>{
 const t=e.target,id=t.dataset.field;
 if(id)update({[id]:Number.isNaN(Number(t.value))?t.value:+t.value},t.id);
 if(t.id==='file'){file=t.value;draft=null;answer='';render()}
};
$('panel').onclick=e=>{
 const t=e.target.closest('button');if(!t)return;
 const {act:a,key,value}=t.dataset;
 if(key==='out'){out=value==='full'?null:value;render();return}
 if(a==='open-sheet')$('weekly').scrollIntoView();
 if(a==='sheet')$('sheet-result').innerHTML=sheetResult();
 if(a==='clear'){sheet='';$('sheet').value='';$('sheet-result').replaceChildren()}
 if(a==='export-sheet')download('roster.coven',req('roster').inspectSheet(sheet).program);
 if(['quick','double','robust'].includes(a)){update({training:a});return}
 if(a==='owner')update({start:3});
 if(a==='buy')update({by:'Nia',bids:2});
 if(a==='restore'){draft=null;answer='';render()}
 if(a==='run')$('result').textContent=answer=execute($('source').value);
 if(a==='save')download(file+'.coven',$('source').value);
 if(a==='log')download('training.csv',['hours,passed,fails,training',...b.r.ledger.map(x=>[x.hours,x.passed,x.failed.join(' '),x.ids.join(' ')].join(','))].join('\n'))
};
if(location.protocol==='file:'||location.pathname.endsWith('Coven-012.html'))$('kit').hidden=true;
window.onhashchange=()=>{render();window.scrollTo(0,0)};
render();
