import { test } from 'node:test';import assert from 'node:assert/strict';import { readFileSync } from 'node:fs';
await import('../public/goals.js');const { groups, fromPhoto, fromText } = yilimGoals, g=t=>fromText(t).goals[0];
test('modeldeki her grubun hedefi var',()=>{const k=new Set(JSON.parse(readFileSync(new URL('../public/model/goals.json',import.meta.url))));k.delete('none');assert.deepEqual([...k].sort(),Object.keys(groups).sort());
  for(const x of Object.values(groups)){assert.ok(x.goals.length===1||x.ask);for(const y of x.goals)assert.ok(y.kind==='steps'?y.steps.length>2:y.target>0)}});
test('eminse tek hedef, değilse soru',()=>{let r=fromPhoto({book:.95,none:.01});assert.ok(r.sure>=.75&&r.goals.length===1);r=fromPhoto({city:.95});assert.ok(r.sure<.75&&r.goals.length===3&&r.question);r=fromPhoto({book:.4,cafe:.3,home:.2});assert.equal(r.goals.length,3);r=fromPhoto({city:.7,none:.2,ball:.01});assert.ok(r.goals.length===3&&r.goals[0].title==='Bu şehre git');r=fromPhoto({none:.9,book:.05});assert.equal(r.goals.length,0);assert.ok(r.question)});
test('cümleden sayı ve sıklık çıkar',()=>{
  let x=g('2027’de 24 kitap okumak istiyorum');assert.deepEqual([x.kind,x.target,x.unit],['count',24,'kitap']);x=g('haftada üç gün koşuya çıkmak');assert.deepEqual([x.kind,x.target],['habit',3]);
  x=g('50.000 lira biriktirmek');assert.deepEqual([x.target,x.unit],[50000,'lira']);x=g('10 bin tl biriktir');assert.deepEqual([x.target,x.unit],[10000,'lira']);x=g('her gün korece çalış');assert.equal(x.target,7);
  x=g('Yeni bir iş bulmak');assert.equal(x.kind,'steps');assert.ok(x.steps.length);assert.equal(x.title,'Yeni bir iş bulmak');x=g('Sadece mutlu olmak');assert.deepEqual([x.kind,x.steps],['steps',[]]);assert.equal(fromText('  ').goals.length,0)});
