export const day = 86400000;
export const defaults = { deadDays:45, deadUnits:1, excess:10, buffer:14 };
export function seed(now=Date.now()) {
 const products = [
  ['A01','Canvas tote',1200,2900,5,7,4], ['A02','Everyday flask',900,2400,14,7,5],
  ['A03','Desk lamp',3200,5600,24,10,3], ['A04','Linen shirt',2200,4800,42,7,6],
  ['A05','Ceramic bowl',1000,1150,32,5,2], ['A06','New travel mug',1400,3200,20,7,3]
 ].map(([id,name,cost,price,stock,lead,safety],i)=>({id,name,cost,price,stock,lead,safety,created:now-(i===5?12:100)*day,discount:0}));
 const sales=[];
 for(let age=0;age<60;age++){
  for(const [i,product] of products.entries()){
   if(age% (i===3?2:1) || (i===2 || i===4) && age<58 || i===5 && age>=12) continue;
   for(const channel of ['Online','POS']) sales.push({sku:product.id,channel,units:i===0&&channel==='POS'?2:1,time:now-age*day});
  }
 }
 return {products,sales,settings:{...defaults},activity:[],sent:{}};
}
export function analyze(state,now=Date.now()) {
 const {products,sales,settings}=state;
 const channels={Online:0,POS:0};
 const totals=new Map(products.map(p=>[p.id,{recent:0,deadWindow:0,last:p.created}]));
 for(const sale of sales){
  const age=now-sale.time, row=totals.get(sale.sku);
  if(!row || age<0) continue;
  row.last=Math.max(row.last,sale.time);
  if(age<30*day){row.recent+=sale.units;channels[sale.channel]+=sale.units;}
  if(age<settings.deadDays*day)row.deadWindow+=sale.units;
 }
 const items=products.map(p=>{
  const row=totals.get(p.id);
  const velocity=row.recent/30;
  const runway=velocity?p.stock/velocity:null;
  const restock=runway!==null&&runway<=p.lead;
  const quantity=restock?Math.max(0,Math.ceil(velocity*settings.buffer+p.safety-p.stock)):0;
  const age=Math.floor((now-row.last)/day);
  const dead=now-p.created>=settings.deadDays*day&&row.deadWindow<=settings.deadUnits&&p.stock>settings.excess;
  const tier=age>=60?30:age>=52?25:15;
  const floor=Math.ceil(p.cost*110/100);
  const discount=dead?([30,25,15].find(d=>d<=tier&&Math.floor(p.price*(100-d)/100)>=floor)??0):0;
  return {...p,velocity,runway,restock,quantity,dead,discountRecommended:discount,age};
 });
 return {items,channels,value:items.reduce((n,p)=>n+p.stock*p.cost,0),
  trapped:items.filter(p=>p.dead).reduce((n,p)=>n+p.stock*p.cost,0),
  restocks:items.filter(p=>p.restock).length};
}
export function update(state,action,now=Date.now()){
 const {type,id}=action;
 const overview=analyze(state,now);
 const product=state.products.find(p=>p.id===id);
 const result=overview.items.find(p=>p.id===id);
 let message;
 if(type==='simulate'){
  for(const [i,p] of state.products.entries()){
   const units=Math.min(p.stock,i%3===0?2:i%3===1?1:0);
   for(let n=0;n<units;n++)state.sales.push({sku:p.id,channel:n%2?'Online':'POS',units:1,time:now});
   p.stock-=units;
  }
  message='Simulated sales across online and POS';
 }else if(type==='restock'&&result?.quantity>0){
  product.stock+=result.quantity;
  message=`Approved demo restock of ${result.quantity} units for ${product.name}`;
 }else if(type==='discount'&&result?.discountRecommended>0&&product.discount!==result.discountRecommended){
  product.discount=result.discountRecommended;
  message=`Applied ${product.discount}% clearance to ${product.name}`;
 }else throw new Error('This action is unavailable for the selected product.');
 state.activity.unshift({message,time:now});
 state.activity=state.activity.slice(0,100);
}
