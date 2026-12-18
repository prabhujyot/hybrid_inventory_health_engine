'use client';
import { useEffect, useRef, useState } from 'react';
const currency=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2});
const money=cents=>currency.format(cents/100);
const tabs=['Inventory','Restock alerts','Dead stock','Activity','Monitoring'];
export default function Dashboard(){
 const [data,setData]=useState(null);
 const [tab,setTab]=useState('Inventory');
 const [query,setQuery]=useState('');
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 const revision=useRef(0);
 async function request(action){
  const version=++revision.current;
  if(action)setBusy(true);
  try{
   const response=await fetch('/api/inventory',action?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(action)}:{cache:'no-store'});
   const result=await response.json();
   if(!response.ok)throw new Error(result.error);
   if(version===revision.current){setData(result);setError('');}
  }catch(err){if(version===revision.current)setError(err.message);}
  finally{if(action)setBusy(false);}
 }
 useEffect(()=>{request();},[]);
 useEffect(()=>{
  if(busy)return;
  const timer=setInterval(()=>request(),15000);
  return ()=>clearInterval(timer);
 },[busy]);
 const useTable=tabs.indexOf(tab)<3;
 const rows=data?.items.filter(p=>(tab==='Inventory'||tab==='Restock alerts'&&p.restock||tab==='Dead stock'&&p.dead)&&p.name.toLowerCase().includes(query.toLowerCase()))||[];
 return <main>
  <header><div className="brand">STOCKROOM <span> / </span> OWNER WORKSPACE</div><span className="demo">Synthetic inventory</span></header>
  <section className="heading"><div><h1>Inventory health</h1><p>Track online and POS demand, replenishment, and clearance.</p></div>
  <button className="primary" disabled={busy||!data} onClick={()=>request({type:'simulate'})}>Simulate daily sales</button></section>
  {error&&<p role="alert" className="error">{error}</p>}
  {!data?<p role="status">{error?'Waiting to retry…':'Loading inventory…'}</p>:<>
   <div className="metrics">
    <article><small>Inventory value</small><strong>{money(data.value)}</strong><span>At cost</span></article>
    <article><small>Urgent restocks</small><strong>{data.restocks}</strong><span>At or below lead time</span></article>
    <article><small>Cash in dead stock</small><strong>{money(data.trapped)}</strong><span>At cost</span></article>
   </div>
   <section className="sales"><h2>Sales by channel</h2><small>Units sold in the last 30 days</small>
    {Object.entries(data.channels).map(([channel,units])=><div className="bar" key={channel}><span>{channel}</span><meter aria-label={channel+' units sold'} value={units} max={Math.max(1,...Object.values(data.channels))}/><b>{units}</b></div>)}
   </section>
   <section className="panel">
    <nav aria-label="Inventory views">{tabs.map(name=><button key={name} aria-pressed={name===tab} onClick={()=>{setTab(name);setQuery('');}}>{name}</button>)}</nav>
    {useTable?<><div className="search"><input aria-label="Search products" placeholder="Search products" value={query} onChange={e=>setQuery(e.target.value)}/></div>
    <div className="table"><table><thead><tr>{['Product','On hand','Units / day','Stock runway','Recommendation'].map(name=><th key={name}>{name}</th>)}</tr></thead>
    <tbody>{rows.map(p=><tr key={p.id}><td><strong>{p.name}</strong><small>{p.id}</small></td><td>{p.stock}</td><td>{p.velocity.toFixed(2)}</td><td>{p.runway===null?'No recent demand':p.runway.toFixed(1)+' days'}<small>{p.lead} day lead time</small></td>
    <td>{p.restock&&p.quantity>0&&<button disabled={busy} onClick={()=>request({type:'restock',id:p.id})}>Approve restock · {p.quantity} units</button>}
    {p.restock&&p.quantity===0&&<span>At lead time · buffer met</span>}
    {p.dead&&(p.discountRecommended>0?<button disabled={busy||p.discount===p.discountRecommended} onClick={()=>request({type:'discount',id:p.id})}>{p.discount===p.discountRecommended?p.discount+'% applied':'Apply '+p.discountRecommended+'% clearance'}</button>:<span>No safe clearance tier</span>)}
    {!p.restock&&!p.dead&&<span>Healthy</span>}</td></tr>)}</tbody></table>{!rows.length&&<p className="entry">No matching products.</p>}</div></>:
    (tab==='Activity'?data.activity:data.monitor).length>0?(tab==='Activity'?data.activity:data.monitor).map((entry,i)=><div className="entry" key={i}><strong>{entry.message||entry.error||`Scan completed · ${entry.alerts} alerts · ${entry.delivered} sent · ${entry.durationMs} ms · ${entry.telegram}`}</strong><small>{new Date(entry.time).toLocaleString()}</small></div>):<p className="entry">{tab==='Activity'?'No inventory actions yet.':'No worker runs recorded yet.'}</p>}
   </section>
  </>}
 </main>;
}
