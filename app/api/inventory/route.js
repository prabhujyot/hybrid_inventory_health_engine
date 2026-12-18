import { transaction } from '../../../lib/store.js';
import { analyze, update } from '../../../lib/engine.js';
export const runtime='nodejs';
export const dynamic='force-dynamic';

function response(state){
 return Response.json({...analyze(state),activity:state.activity,monitor:state.monitor||[]});
}

export async function GET(){
 try{return response(transaction());}
 catch(error){console.error(error);return Response.json({error:'Inventory data is unavailable.'},{status:503});}
}

export async function POST(request){
 let action;
 try{action=await request.json();}
 catch{return Response.json({error:'Expected a JSON action.'},{status:400});}
 if(!action||!['simulate','restock','discount'].includes(action.type)){
  return Response.json({error:'Unknown action.'},{status:400});
 }
 try{return response(transaction(state=>update(state,action)));}
 catch(error){
  if(error.message.startsWith('This action'))return Response.json({error:error.message},{status:409});
  console.error(error);
  return Response.json({error:'Inventory changes could not be saved.'},{status:503});
 }
}
