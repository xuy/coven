'use strict';
const F=req('firm'),R=req('rewrite'),C=req('charter'),P=req('protocol');
const $=s=>document.getElementById(s),esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const usd=x=>'$'+x.toLocaleString('en-US'),short=x=>'$'+(x/1000)+'k',winner=x=>x.bundle[0].slice(4);
const forms=R.variants(ex.press);
const examples={...ex,delegated:forms.delegated,joined:forms.joined,private:F.adjust(ex.press,{messages:'outcome'}),missing:ex.refunds.replace('view Warehouse sees returned','view Warehouse sees -')};
const tag=t=>'<div class="tag">'+t+'</div>',box=(c,d=false)=>'<section class="'+(d?'dark':'box')+'">'+c+'</section>';
const grid=(a,b,more='')=>'<div class="grid '+more+'">'+box(a)+box(b,true)+'</div>';
const hero=(k,title,sub)=>'<div class="hero">'+tag(k)+'<h1>'+title+'</h1><p class="lead">'+sub+'</p></div>';
const note=(t,tone='')=>'<div class="note '+tone+'">'+t+'</div>';
const details=(title,t)=>'<details><summary>'+title+'</summary>'+t+'</details>';
const link=(id,t)=>'<a class="next" href="#'+id+'">'+t+' →</a>';
const row=(a,b)=>'<div class="row spread">'+a+b+'</div>';
const stat=(label,x,hint)=>'<div>'+tag(label)+'<div class="number">'+x+'</div><small>'+hint+'</small></div>';
const pills=(key,opts,value)=>'<div class="pills">'+opts.map(([v,label])=>'<button data-key="'+key+'" data-value="'+v+'" aria-pressed="'+(value===v)+'" class="'+(value===v?'sel':'')+'">'+label+'</button>').join('')+'</div>';
const button=(v,t,primary=false)=>'<button class="'+(primary?'primary':'')+'" data-action="'+v+'">'+t+'</button>';
const table=(h,rows)=>'<div class="wide"><table><thead><tr>'+h.map(k=>'<th>'+k+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const setting={mode:'registry',id:10,depth:3,privacy:'open',copies:1000,version:'loyalty',offer:6000,renewed:1};
const layoutNames={registry:'Separate registry',delegated:'Delegate closing',joined:'Combine the bids'};
const explanations={
 registry:'Only a neutral registry may commit. It sees no raw bid, only public answers.',
 delegated:'Either bidding context can close using its own private bid and public answers.',
 joined:'One authorized context can read both bids and close. It needs no public questions.'
};
function sketch(i){
 return '<svg aria-hidden="true" width="48" height="37" viewBox="0 0 48 37" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="7" cy="7" r="5"/><circle cx="7" cy="30" r="5"/>'+
 ['<path d="M12 7h6v11h12M12 30h6V18"/><rect x="30" y="12" width="13" height="13" rx="2"/>',
  '<path d="M12 7h20M12 30h20M7 12v13" stroke-dasharray="3 2"/><rect x="31" y="2" width="11" height="11" rx="2"/><rect x="31" y="24" width="11" height="11" rx="2"/>',
  '<path d="M12 7h5l10 10M12 30h5l10-10"/><circle cx="34" cy="18" r="9"/><path d="M30 18l3 3 5-6"/>'][i]+'</svg>'
}
function modes(){
 const sub=['Only a neutral agent can commit.','Either sales agent can commit.','One trusted agent sees both bids.'];
 return '<div class="models">'+Object.entries(layoutNames).map(([k,v],i)=>'<button class="'+(setting.mode===k?'sel':'')+'" data-key="mode" data-value="'+k+'" aria-pressed="'+(setting.mode===k)+'">'+sketch(i)+'<span><strong>'+v+'</strong><small>'+sub[i]+'</small></span></button>').join('')+'</div>'
}
const firmSrc=()=>F.adjust(forms[setting.mode],{messages:setting.privacy});
function matrix(m,f){
 const btn=w=>{
  const a=f?.audit?.cases[w.id],who=a?winner(a):'—',bad=a?.loss>0,sel=setting.id===w.id;
  const title='North '+usd(w.input.north)+', South '+usd(w.input.south)+' · '+(a?who+' wins, '+usd(a.loss)+' missed':'no protocol');
  return '<button aria-label="'+title+'" title="'+title+'" aria-pressed="'+sel+'" data-key="id" data-value="'+w.id+'" class="cell '+(bad?'bad':a?who.toLowerCase():'unknown')+(sel?' chosen':'')+'">'+(bad?'−'+short(a.loss):who)+'</button>'
 };
 return '<div class="matrix"><span></span>'+m.facts.south.map(x=>'<span class="axis">'+short(x)+'</span>').join('')+
 m.facts.north.map((x,i)=>'<span class="axis">'+short(x)+'</span>'+m.worlds.slice(i*4,i*4+4).map(btn).join('')).join('')+'</div>'
}
const caption=w=>'North '+usd(w.input.north)+' · South '+usd(w.input.south);
function result(m,r,f){
 const w=m.worlds[setting.id],rec=f?.audit?.cases[w.id];
 if(!rec)return tag('No admissible protocol')+'<h2>The first question already reveals too much.</h2><p>We tried all '+r.blocked.length+' distinct first splits, after removing equivalent reversals. Each distinguishes two cases with the same winner.</p><div class="line"><h3>One counterexample</h3><p>South offers $8,000. North might offer $1,000 or $3,000. South wins either way.</p><p>Asking “Is North’s bid $1,000?” would expose a difference the winner alone never reveals.</p></div><div class="line"><p class="small">This applies to ordinary public questions in this language. A trusted joint comparison changes who has access.</p>'+button('join','Try a joint comparison',true)+'</div>';
 const steps=rec.path.filter(x=>x.op==='ask');
 return '<div class="stats">'+stat('Answers needed',r.exact,'Worst case for a perfect choice')+stat('Missed revenue',usd(f.loss),'Worst loss at the chosen limit')+'</div>'+
 '<div class="line">'+tag('One deal · decision trace')+'<h3>'+caption(w)+'</h3>'+
 (steps.length?steps.map((x,i)=>'<div class="step"><i>0'+(i+1)+'</i><span>'+x.view+' bid is '+x.yes.map(t=>usd(+t)).join(' or ')+'?</span><b>'+(x.answer?'YES':'NO')+'</b></div>').join(''):'<p class="small mb">'+(setting.mode==='joined'?'The joint context compares the two bids privately.':'No public answer is used on this path.')+'</p>')+
 '<div class="decision"><strong>'+winner(rec)+' gets the cover for '+usd(rec.value)+'.</strong><br><small>'+rec.path.at(-1).view+' commits · '+(rec.loss?usd(rec.loss)+' below best':'best offer secured')+'</small></div></div>'+
 '<div class="line"><p class="small">'+explanations[setting.mode]+'</p>'+link('code','See the generated program')+'</div>'
}
function firm(){
 const {m,r}=F.evaluate(firmSrc()),f=r.frontier[setting.depth],strict=setting.privacy==='outcome';
 const left=row(tag('All 16 deals'),'<span class="small">Choose any square</span>')+'<h2>Who gets the cover?</h2>'+
 '<p class="small">North bids down the left. South bids across the top. Each cell shows the winner or the value lost by choosing the lower offer.</p>'+matrix(m,f)+
 '<div><span class="key"><i class="north"></i>North</span><span class="key"><i class="south"></i>South</span><span class="key"><i style="background:#ffc5ac"></i>Missed revenue</span></div>'+
 '<div class="line">'+row('<b>Public answer limit</b>',pills('depth',[0,1,2,3].map(n=>[n,n]),setting.depth))+
 '<p class="small mt">Each answer is a public yes or no. The final sale is always announced. The simulator can see the full grid. Agents see only their permitted inputs.</p></div>';
 const bottom=row('<div><h3>What may the public record reveal?</h3><p class="small">Winner only requires the same public conversation for any two deals with the same winner.</p></div>',pills('privacy',[['open','Allow questions'],['outcome','Winner only']],setting.privacy));
 return hero('Coven 0.13 · An agent-run publisher','One cover. Unlimited agents.','Two agents bring private offers for one exclusive sponsorship. Both can be copied for free. What is the least they must tell each other to always take the better offer?')+
 modes()+grid(left,result(m,r,f))+'<div class="mt">'+box(bottom+
 (strict?note(r.exact===null?'Even unlimited public replies cannot solve this version. No informative first question is allowed.':'The comparison is private to the joint context. Outsiders see only the winning side.',r.exact===null?'warn':'good'):note('Under these rules a neutral registry needs three answers in the worst case. Delegation needs two. One joint computation needs zero. The cost of joining is access to both private offers.'))+
 details('What exactly is being counted?','<p>Each public reply is one bit. Everyone knows the program, so the next question follows from earlier answers. The final binding choice, input collection, execution time and the cost of granting access are excluded. A perfect choice takes the higher of the two fixed offers. Neither side is bargaining or misreporting.</p>')+
 link('search','Explore 120 designs')+link('copies','Replace every agent'))+'</div>'
}
function copies(){
 const {m,r}=F.evaluate(ex.press),exact=r.frontier[3].program,draft=r.frontier[0].program,w=m.worlds[setting.id];
 const office=P.office(m,draft,w.input),old=office.prepare();office.replace(exact);
 const late=office.publish(old),requests=Array.from({length:setting.copies},()=>office.prepare(x=>P.worker(x)));
 const stats={committed:0,replay:0};requests.reverse().forEach(ticket=>stats[office.publish(ticket).status]++);
 office.replace(draft);const final=office.publish(office.prepare()),snap=office.snapshot();
 const left=tag('One shared commitment')+'<h2>Run the same deal again</h2><p>'+caption(w)+'. Every copy of the generated program starts from the same facts. The firm stores the right to this cover and the receipt.</p><div class="mt">'+pills('copies',[1,2,10,1000].map(x=>[x,x.toLocaleString('en-US')+' '+(x===1?'copy':'copies')]),setting.copies)+'</div><div class="mt">'+
 table(['Event','Result'],[['Replace the first decision program','A pending proposal is '+late.status+'.'],['Start '+requests.length.toLocaleString('en-US')+' fresh copies','Each produces a closing proposal.'],['Commit proposals in reverse order',stats.committed+' new sale · '+stats.replay+' repeats'],['Replace every worker and retry','Original receipt for '+final.receipt.bundle[0].slice(4)],['Remaining covers',snap.balance.Cover]])+'</div>'+
 note('We simulated one atomic ledger. If every worker independently sent a binding order, the same input could produce '+requests.length.toLocaleString('en-US')+' separate submissions.','good');
 const right=tag('The firm after replacement')+'<div class="stats mt">'+stat('Workers kept','0','New execution for every step')+stat('Sales kept',stats.committed,'One durable receipt')+'</div>'+
 '<div class="line"><h2>The promise survives.</h2><p>Workers can disappear. The next worker still finds the prior sale. Copying the decision program cannot copy the right to sell the same cover.</p><p class="small">This simulation keeps a single ledger in memory. It does not send orders or provide real payment guarantees.</p></div>'+link('change','Try rewriting the contract');
 return hero('Replacement test','What belongs to the firm?','Take away the entire workforce, including the model that made the decision. Leave the record of the company’s commitments intact.')+
 grid(left,right)+'<div class="mt">'+box(tag('Replay of Coven 0.12')+'<h2>The old staffing result changes</h2><p>Jules used to be the only person who could move data and handle a renewal. Give the company free copies with the same skills. Keep the original task lengths and sequence fixed.</p><div class="mt">'+table(['Work time for data move','1 instance','2 instances','4 instances','16 instances'],[2,3].map(d=>[d+' days',...prior.filter(x=>x.days===d).map(x=>({5:'Friday',6:'Next Monday',7:'Next Tuesday'})[x.earliest])]))+'</div><p class="small mt">Calendar only. The original purchase and handoff require separate checks. If the work itself becomes instantaneous, this duration limit also disappears. Nothing in the new core requires those durations.</p>')+'</div>'
}
function change(){
 const first=Number(req('threshold').extend(ex.reserved,ex.loyalty,'offer').first);
 const extended=setting.offer>6000;
 const add=src=>extended?src.replace('500 3000 6000','500 3000 6000 '+setting.offer):src;
 const old=add(ex.reserved),proposal=old.replace(/^owe .*$/m,''),loyalty=add(ex.loyalty);
 const fix=R.repair(old,loyalty);
 const candidate=({original:old,proposal,loyalty,repaired:fix.source})[setting.version];
 const audit=R.audit(old,candidate),model=F.evaluate(candidate),w=model.m.worlds.find(w=>w.input.renewed===setting.renewed&&w.input.offer===setting.offer);
 const best=model.r.frontier.at(-1).audit.cases[w.id],prior=F.evaluate(old).r.frontier.at(-1).audit.cases[w.id];
 const bad=audit.winners.some(v=>v.world===w.id);
 const sale=t=>t.bundle[0]==='Incumbent'?'Existing customer':'New customer';
 const revenue=t=>t.bundle[0]==='Incumbent'?1000:setting.offer;
 const left=tag('Test a proposed rewrite')+'<h2>What if we pay agents to be loyal?</h2><p>Our sponsor has the right to renew for $1,000. A new program deletes that right and awards 10,000 points for keeping the sponsor. Each dollar from a new deal earns one point.</p>'+
 '<div class="line">'+pills('version',[['original','Original'],['proposal','Revenue only'],['loyalty','Reward loyalty'],['repaired','Auto-repair']],setting.version)+'</div>'+
 '<div class="line">'+row('<b>Renewal exercised?</b>',pills('renewed',[[1,'Yes'],[0,'No']],setting.renewed))+'</div>'+
 '<div class="line">'+row('<b>New offer</b>',pills('offer',[500,3000,6000,first,12000].map(n=>[n,usd(n)]),setting.offer))+'</div>'+
 '<div class="mt">'+table(['Policy','Selected deal','Revenue'],[['Original',sale(prior),usd(revenue(prior))],['Selected',sale(best),usd(revenue(best))]])+'</div>'+
 note(bad?'The extra '+usd(revenue(best)-revenue(prior))+' comes from breaking a promise. The proposed rule fails.':audit.ok?'The existing right is preserved across all '+audit.worlds+' cases.':!audit.changed.length?'All six deals look identical. The customer could still lose their right. Try '+usd(first)+'.':'This deal happens to honor the old promise, but the new rules allow a breach.',audit.ok?'good':'warn');
 const right=tag('Audit · '+audit.worlds+' input combinations')+'<h2>'+(audit.ok?'Promise preserved.':'Reject the rewrite.')+'</h2><div class="stats mt">'+
 stat('Changed deals',audit.changed.length,'Decisions differ from the original')+stat('New violations',audit.violations.length,'Decisions now permitted that violate the original rules')+'</div>'+
 '<div class="line"><p>The auditor compares every decision the new rules permit with the earlier commitment. The most profitable decision can change when a bigger offer arrives.</p><pre>'+esc(audit.ok?'owe Incumbent when renewed == 1':'# renewal obligation removed')+'</pre>'+
 '<p class="small">Auto-repair keeps the loyalty score and restores the smallest sufficient set of omitted rules. The search finds one required line.</p><div class="mt">'+button('repair','Restore the promise',true)+'</div></div>';
 return hero('Autonomous reorganization','Is a reward as good as a promise?','Give the agents permission to rewrite how they work. Which obligations must survive after every agent and decision rule has been replaced?')+
 grid(left,right)+'<div class="mt">'+box(tag('A bid that was never in the test cases')+'<h2>The first breach is at '+usd(first)+'.</h2><p>The original examples stop at $6,000. Coven compares both scoring formulas for every nonnegative whole-dollar offer. The incumbent wins ties. The first bid that beats the loyalty score is '+usd(first)+'. Restoring the obligation removes the breach at every price.</p><div class="mt">'+button('threshold','Try the first breach',true)+'</div><h3 class="line">What the check protects</h3><p>Selecting a higher bid adds two new cases, with and without renewal. The previous six cases stay in the test. We compare charters with identical facts, resources and action meanings. This does not authorize a change of ownership or establish what the parties legally agreed to.</p>'+link('code','Read the charters'))+'</div>'
}
function search(){
 const rows=designs.results,ok=rows.filter(r=>r.exact!==null),accessible=ok.filter(r=>r.messages==='outcome'&&r.joins===0);
 const left=tag('Organizational design')+'<h2>Start with the goal, then generate the roles.</h2><p>Vary who may answer, who may close and whether public replies may reveal more than the winner. A joint context is optional. No headcount, job names or reporting lines enter the search.</p>'+
 '<div class="mt">'+table(['Arrangement','0 replies','1','2','3'],Object.entries(forms).map(([k,v])=>[layoutNames[k],...F.evaluate(v).r.frontier.slice(0,4).map(x=>x.loss?'−'+short(x.loss):'$0')]))+'</div><p class="small mt">Worst missed revenue over all 16 deals at each answer limit. A lower loss is better. Messages are open in this table.</p>'+
 note('With one reply, a neutral registry can still leave $3,000 on the table. At two replies, moving closing authority to the informed side removes the remaining loss.');
 const right=tag('No human in the loop')+'<div class="stats mt">'+stat('Designs checked',rows.length,'4 speaking sets × 15 closing sets × 2 record rules')+stat('Exact designs',ok.length,'Perfect allocation with at most four replies')+'</div>'+
 '<div class="line"><h2>'+accessible.length+' private solutions without a joint view.</h2><p>When the public conversation must reveal only the winner, every workable design gives a trusted context access to both bids.</p><p class="small">A different architecture could allow confidential computation. This language tests deterministic public conversations and explicitly approved joint access only.</p></div><div class="mt">'+button('experiment','Try winner only',true)+'</div>';
 const body=tag('Inspect the alternatives')+'<h2>What must we grant?</h2><p>The search keeps alternatives where no other exact design under the same record rule uses fewer or equal joins, added closing permissions, replies and speakers, with at least one strictly better. Different grants can have the same scores.</p><div class="mt">'+
 table(['Public record','Can answer','Can close','Worst replies'],designs.efficient.map(d=>[d.messages==='open'?'Open':'Winner only',d.speak.join(', ')||'None',d.seal.join(', '),d.exact]))+'</div>'+details('How was the result checked?','<p>Each speaking context can ask any binary question about its permitted input. The solver considers every useful split, backtracks on failure and checks the emitted program on all inputs. A separate Python solver matched every design and 160 further price grids. These are finite model checks, not evidence about how real bidders behave.</p>')+
 '<div class="mt">'+button('csv','Download 120 designs')+'</div>';
 return hero('Search results','Which organization is necessary?','We kept the same goal and bids. The compiler searched over the instructions agents could follow and the permissions they would require.')+grid(left,right)+'<div class="mt">'+box(body)+'</div>'
}
let editor='active',draft=null,last=null;
const source=()=>draft??(editor==='active'?firmSrc():examples[editor]);
const labels={active:'Publisher · active rules',press:'Neutral registry',delegated:'Delegated closing',joined:'Joint access',private:'Winner only',refunds:'Refund obligation',missing:'Refund with missing evidence',reserved:'Renewal rights',loyalty:'Loyalty points instead',copies:'Unlimited digital deliveries',portfolio:'Shared resource pool'};
function code(){
 return hero('Editable lab','Write the company’s rules.','Choose an example or edit its source. Compile to generate a program. Then edit the generated instructions and verify them against every listed input.')+
 '<div class="grid equal">'+box(row(tag('01 / Company charter'),'<select id="file" aria-label="Example">'+Object.entries(labels).map(([k,v])=>'<option value="'+k+'" '+(editor===k?'selected':'')+'>'+v+'</option>').join('')+'</select>')+
 '<textarea id="charter" aria-label="Charter source" spellcheck="false">'+esc(source())+'</textarea><div class="row">'+button('compile','Compile',true)+button('restore','Restore')+button('save','Save charter')+'</div>')+
 box(row(tag('02 / Generated program'),'<select id="level" aria-label="Answer limit"></select>')+
 '<textarea id="program" aria-label="Protocol source" spellcheck="false"></textarea><div class="row">'+button('verify','Verify',true)+button('saveProgram','Save program')+'</div>')+'</div><div id="answer" aria-live="polite"></div>'+
 '<div class="mt">'+box('<h3>How to read it</h3><p><b>fact</b> lists possible inputs. <b>view</b> says which facts an invocation can see. <b>asset</b> gives limited stock. <b>effect</b> consumes stock. In a decision, a selected effect has value 1 and an unselected effect has value 0. <b>require</b> and <b>owe</b> impose hard constraints before <b>maximize</b> compares legal outcomes.</p><p><b>ask</b> tests whether a local tuple belongs to a list. Follow the first branch for yes and the second for no. <b>seal</b> selects a legal bundle using a closing context’s local table. An asterisk means no private input. A dash means no effect.</p><p class="small">This editor is independent of the other pages. Files stay local. Use small, trusted programs only.</p>')+'</div>'
}
function answer(text,tone){$('answer').innerHTML=note(esc(text),tone)}
function checkProgram(){
 try{
  const m=C.compile($('charter').value);const d=+$('level').value;
  const ast=P.parse({...m,depth:d},$('program').value),v=P.verify(m,ast);
  answer('Legal on '+v.cases.length+' inputs. Worst foregone value '+v.worst+'. At most '+v.depth+' public replies.'+(v.leak?' Some deals with the same result have different public conversations.':''),v.worst?'warn':'good')
 }catch(e){answer('No certificate. '+e.message,'warn')}
}
function level(){
 const f=last.r.frontier[+$('level').value];$('program').value=f?.program||'';
 if(f?.program)checkProgram();
 else answer((last.r.reason||'No legal solution at this answer limit.')+(last.r.witness?' Example '+JSON.stringify(last.r.witness):''),'warn')
}
function compile(){
 try{
  last=F.evaluate($('charter').value);
  const def=editor==='active'&&draft===null?setting.depth:(last.r.exact??last.m.depth);
  $('level').innerHTML=last.r.frontier.map(x=>'<option value="'+x.budget+'" '+(x.budget===def?'selected':'')+'>'+x.budget+' replies · '+(x.loss===null?'impossible':'loss '+x.loss)+'</option>').join('');
  level()
 }catch(e){last=null;$('level').replaceChildren();$('program').value='';answer('No certificate. '+e.message,'warn')}
}
function scope(){
 const cite=(doi,name)=>'<a href="https://doi.org/'+doi+'" target="_blank" rel="noreferrer">'+name+'</a>';
 return hero('Model boundaries','What has actually been established?','These are consequences of small, executable assumptions. There are no employees, external model calls or real sales in this simulation.')+
 box('<h2>What is the company?</h2><p>A charter defines facts, permissions, resources, promises and value. A compiler invents communication rules. The company also owns a ledger. Workers execute small, replaceable pieces of the compiled rules. The same underlying model could run every piece, provided the information boundaries are enforced.</p>'+
 '<h3 class="line">What does free intelligence mean?</h3><p>The model grants perfect local computation, truthful inputs and free copies. A fork receives the same permitted facts. It cannot independently observe missing facts. No worker has private goals or a motive to lie. These are strong assumptions. The results do not demonstrate that live AI systems have these properties.</p>'+
 '<h3 class="line">What counts as a message?</h3><p>A public coordinator starts without bids. Every question is a predetermined function of prior answers. Each speaking view can return a single yes or no per step, using its private input. The final decision is always public. Only the winning side is announced in the model. Prices shown to you are for inspection. Input collection, timing, side channels and payment processing are outside this calculation.</p>'+
 '<h3 class="line">Why can’t private questions solve it?</h3><p>At the first step, any nonconstant question to North distinguishes two North bids. Hold South at $8,000. South wins for every North bid. Likewise a first question to South can distinguish two bids even when North is fixed at $1,000 and South always wins. The other side’s bid can change the winner, so neither view can close perfectly by itself. A joint view changes the premise. Confidential channels and secure computation are outside the tested language.</p>'+
 '<h3 class="line">What was checked?</h3><p>Each selected protocol was parsed back and run on every listed input. The independent solver checks the bid results. The receipt demonstration serializes commits to one in-memory service. It cannot guarantee exactly-once delivery by a real external service. The rewrite test checks declared constraints on an unchanged interface. It cannot validate the truth of the charter or the authority to change it.</p>')+
 '<div class="mt">'+box('<h2>Research behind the design</h2><p>'+cite('10.1214/aoms/1177704455','Radner, Team Decision Problems')+' motivates a common objective with unequal local information. '+cite('10.1086/262063','Aghion and Tirole, Formal and Real Authority')+' motivates separating who can decide from who knows enough to decide.</p><p>'+cite('10.1145/800135.804414','Yao on communication complexity')+' motivates measuring communication with local work treated as free. '+cite('10.1257/aer.20240579','Haupt and Hitzig, Contextually Private Mechanisms')+' motivates asking what the conversation reveals. Our winner-only test is a particularly strong condition on the public transcript. The numerical examples and implementation are new.</p>'+link('code','Inspect the source'))+'</div>'
}
const pages={firm,copies,change,search,code,scope};
function render(){
 const p=location.hash.slice(1),which=Object.hasOwn(pages,p)?p:'firm';
 document.querySelectorAll('nav a').forEach(a=>{const on=a.hash==='#'+which;a.classList.toggle('active',on);if(on)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 $('app').innerHTML=pages[which]();if(which==='code')compile()
}
function save(name,text){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'text/plain'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
$('app').onclick=e=>{
 const el=e.target.closest('button');if(!el)return;
 const {action,key,value}=el.dataset;
 if(key){setting[key]=typeof setting[key]==='number'?+value:value;render();document.querySelector('[data-key="'+key+'"][data-value="'+value+'"]')?.focus({preventScroll:true});return}
 switch(action){
 case 'compile':compile();break;
 case 'save':save('company.coven',$('charter').value);break;
 case 'saveProgram':if($('program').value)save('company.protocol',$('program').value);else answer('There is no program to save.','warn');break;
 case 'verify':checkProgram();break;
 case 'restore':draft=null;render();break;
 case 'join':setting.mode='joined';render();break;
 case 'threshold':setting.offer=Number(req('threshold').extend(ex.reserved,ex.loyalty,'offer').first);setting.version='loyalty';setting.renewed=1;render();break;
 case 'repair':setting.version='repaired';render();break;
 case 'experiment':setting.mode='registry';setting.privacy='outcome';location.hash='firm';break;
 case 'csv':save('designs.csv',['record,speaking,closing,joined,added_permissions,exact_depth,loss',...designs.results.map(r=>[r.messages,r.speak.join(' '),r.seal.join(' '),r.joins,r.extra,r.exact??'none',r.loss??'infeasible'].join(','))].join('\n'));break;
 }
};
$('app').oninput=e=>{
 if(e.target.id==='charter'){draft=e.target.value;last=null;$('level').replaceChildren();$('program').value='';answer('Edited. Compile the new charter.','')}
 if(e.target.id==='program')answer('Edited. Verify the new instructions.','')
};
$('app').onchange=e=>{
 if(e.target.id==='file'){editor=e.target.value;draft=null;render()}
 if(e.target.id==='level'&&last)level()
};
window.onhashchange=()=>{render();window.scrollTo(0,0)};
if(location.protocol==='file:'||location.pathname.endsWith('Coven-013.html'))$('kit').hidden=true;
render();
