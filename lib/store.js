import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { seed } from './engine.js';

let database;
function connect(){
 if(database)return database;
 const path=resolve(process.env.INVENTORY_DB||'data/inventory.db');
 mkdirSync(dirname(path),{recursive:true});
 database=new DatabaseSync(path);
 database.exec("PRAGMA busy_timeout = 5000; CREATE TABLE IF NOT EXISTS workspace (id INTEGER PRIMARY KEY, json TEXT NOT NULL)");
 database.prepare("INSERT OR IGNORE INTO workspace VALUES (1, ?)").run(JSON.stringify(seed()));
 return database;
}

export function transaction(change){
 const db=connect();
 if(change)db.exec('BEGIN IMMEDIATE');
 try{
  const state=JSON.parse(db.prepare('SELECT json FROM workspace WHERE id=1').get().json);
  for(const [key,variable] of Object.entries({deadDays:'DEAD_STOCK_DAYS',deadUnits:'DEAD_STOCK_MAX_SALES',excess:'DEAD_STOCK_MIN_EXCESS',buffer:'RESTOCK_BUFFER_DAYS'})){
   const raw=process.env[variable];
   if(raw===undefined||raw==='')continue;
   const value=Number(raw);
   if(!Number.isSafeInteger(value)||value<(key==='deadDays'||key==='buffer'?1:0))throw new Error('Invalid '+variable);
   state.settings[key]=value;
  }
  if(change){
   change(state);
   db.prepare('UPDATE workspace SET json=? WHERE id=1').run(JSON.stringify(state));
   db.exec('COMMIT');
  }
  return state;
 }catch(error){
  if(change)db.exec('ROLLBACK');
  throw error;
 }
}
