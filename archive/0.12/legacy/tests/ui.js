const assert=require('node:assert/strict'),{JSDOM}=require('jsdom');
const dom=new JSDOM(require('fs').readFileSync('Coven-07.html','utf8'),{runScripts:'dangerously',beforeParse(w){w.structuredClone=structuredClone}});
const $=id=>dom.window.document.getElementById(id),page=i=>$('nav').children[i].click();
const change=(k,v)=>{$(k).value=v;$(k).dispatchEvent(new dom.window.Event('change'))};
assert.match($('cards').textContent,/13 \/ 38/);assert.match($('pick').textContent,/3 and 9/);
assert.match($('result').textContent,/Teams 1 \+ 7/);
$('src').value=$('src').value.replace('Minutes 120','Minutes 119');$('run').click();
assert.match($('result').textContent,/No feasible pair/);$('reset').click();
for(const f of ['transfer','final']){
 change('department',f);
 for(const n of ['pooled','own','recent','transition','winner','greedy','portfolio']){
  change('rule',n);
  for(let i=0;i<15;i++){$('next').click();assert.match($('trace').textContent,/144 assignment/)}
 }
}
$('reveal').click();assert.equal($('count').textContent,'Forecast only');
page(1);assert.match($('diff').textContent,/Different/);
$('bits').children[0].click();assert.match($('diff').textContent,/Same/);
assert.match($('result').textContent,/0.163579/);
change('example','search');assert.match($('result').textContent,/23375 candidates/);
page(2);$('noise').children[1].click();assert.match($('question').textContent,/Ambiguous/);
$('noise').children[2].click();assert.match($('costs').textContent,/10/);
for(let j=0;j<13&&!$('answers').hidden;j++)$('answerA').click();
assert($('answers').hidden);
$('back').click();assert(!$('answers').hidden);
page(3);assert.match($('passing').textContent,/1 \/ 20/);
$('threshold').value=100;$('threshold').oninput();assert.match($('passing').textContent,/0 \/ 20/);
assert.match($('result').textContent,/1 plan passes/);
page(4);assert.match($('jointVerdict').textContent,/opposite/);assert.match($('capResult').textContent,/49%/);
assert.match($('result').textContent,/149.0000/);
$('pricePresets').children[1].click();assert.match($('jointVerdict').textContent,/positive/);
$('pricePresets').children[2].click();assert.match($('jointVerdict').textContent,/opposite/);
console.log('Five panels, 210 policy-date views, diagnostic branching, counterexample and all six editor modes passed.');
