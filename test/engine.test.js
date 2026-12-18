import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze, day, seed, update } from '../lib/engine.js';
const now=Date.UTC(2026,11,17);

test('both channels contribute to velocity and a seasonal spike raises the restock quantity',()=>{
 const state=seed(now);
 const initial=analyze(state,now);
 const tote=initial.items[0];
 assert.equal(tote.velocity,3);
 assert.equal(tote.quantity,41);
 assert.ok(initial.channels.Online>0&&initial.channels.POS>0);
 state.sales.push({sku:tote.id,channel:'Online',units:30,time:now});
 const spike=analyze(state,now).items[0];
 assert.equal(spike.velocity,4);
 assert.ok(spike.quantity>tote.quantity);
});

test('new arrivals are protected and clearance never falls below 110% of cost',()=>{
 const state=seed(now);
 state.sales=state.sales.filter(s=>s.sku!=='A06');
 const items=analyze(state,now).items;
 assert.equal(items.find(p=>p.id==='A06').dead,false);
 const bowl=items.find(p=>p.id==='A05');
 assert.equal(bowl.dead,true);
 assert.equal(bowl.discountRecommended,0);
 for(const p of items.filter(p=>p.discountRecommended>0)){
  assert.ok(Math.floor(p.price*(100-p.discountRecommended)/100)>=Math.ceil(p.cost*1.10));
 }
});

test('sales exactly 30 days old are excluded and zero velocity has no runway',()=>{
 const state=seed(now);
 state.sales=[{sku:'A01',channel:'POS',units:3,time:now-30*day}];
 assert.equal(analyze(state,now).items[0].runway,null);
});

test('simulation changes both channels and restock approvals update stock',()=>{
 const state=seed(now);
 const before=analyze(state,now);
 update(state,{type:'simulate'},now);
 const after=analyze(state,now);
 assert.ok(after.channels.Online>before.channels.Online&&after.channels.POS>before.channels.POS);
 update(state,{type:'restock',id:'A01'},now);
 assert.equal(analyze(state,now).items[0].restock,false);
});
