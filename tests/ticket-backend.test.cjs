const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const esbuild=require('esbuild');
async function client({demo=false,fetch:fetcher,storage=null}={}) {
 const result=await esbuild.build({stdin:{contents:'export {ticketService} from "./src/services/ticketService"; export * from "./src/services/ticketBackend";',resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'cjs',define:{'import.meta.env.VITE_SUPABASE_URL':JSON.stringify('https://example.supabase.co'),'import.meta.env.VITE_SUPABASE_ANON_KEY':JSON.stringify('sb_publishable_test')}});
 const exports={};let saved=storage;
 const context={module:{exports},exports,require,console,Event,AbortSignal,setTimeout,clearTimeout,window:{location:{search:demo?'?demo=1':''},dispatchEvent(){}},localStorage:{getItem(){return saved},setItem(_key,value){saved=value}},URLSearchParams,fetch:fetcher};
 vm.runInNewContext(result.outputFiles[0].text,context);
 return context.module.exports;
}
const fixture={ticket_id:'TUG-2026-0900',category:'Roads / Potholes',status:'Submitted / Pending',lat:17.61,lng:121.72,barangay_id:201529010,barangay_name:'Centro 8',confirmation_count:1,reporter_device_id:'device-test',before_photo_url:'data:image/png;base64,test',after_photo_url:null,after_photo_approved:false,primary_office_id:null,primary_office_name:null,rejection_reason:null,est_sla_label:'5 days',created_at:'2026-12-09T00:00:00Z',resolved_at:null,is_proxy_submission:false,history:[]};
const response=data=>({ok:true,json:async()=>data});
test('database mode never seeds local demo data; refresh loads shared tickets and locations',async()=>{
 const api=await client({fetch:async()=>response([structuredClone(fixture)])});
 assert.equal(api.ticketService.listAllTickets().length,0);
 await api.refreshRemoteTickets();
 assert.equal(api.ticketService.listAllTickets()[0].ticket_id,fixture.ticket_id);
 assert.deepEqual(Array.from(api.getRemoteTickets()[0].ticket_location.coordinates),[121.72,17.61]);
});
test('status changes send a delta and one history entry; failed writes preserve cached status',async()=>{
 let fail=false,captured;
 const api=await client({fetch:async(_url,options)=>{captured=JSON.parse(options.body);if(fail)return {ok:false,status:409,json:async()=>({message:'Conflict'})};return response({...fixture,...captured.p_changes,history:captured.p_history});}});
 api.setRemoteTickets([structuredClone(fixture)]);
 await api.ticketService.verifyTicket(fixture.ticket_id);
 assert.equal(captured.p_changes.status,'Verified');
 assert.equal(captured.p_expected.status,'Submitted / Pending');
 assert.equal(captured.p_history.length,1);
 assert.equal('ticket_id' in captured.p_changes,false);
 fail=true;
 await assert.rejects(()=>api.ticketService.rejectTicket(fixture.ticket_id,'test'),/Conflict/);
 assert.equal(api.getRemoteTickets()[0].status,'Verified');
});
test('new reports use the server ID and do not send a browser-generated ID',async()=>{
 let captured;
 const api=await client({fetch:async(_url,options)=>{captured=JSON.parse(options.body);return response({...fixture,...captured.p_changes,ticket_id:'TUG-2026-0999',history:captured.p_history});}});
 const saved=await api.ticketService.submitTicket({category:fixture.category,lat:fixture.lat,lng:fixture.lng,barangay_id:fixture.barangay_id,barangay_name:fixture.barangay_name,before_photo_url:fixture.before_photo_url,mobile_number:'test-only',device_id:'device-test'});
 assert.equal(captured.p_ticket_id,null);
 assert.equal('ticket_id' in captured.p_changes,false);
 assert.equal(saved.ticket_id,'TUG-2026-0999');
});
test('confirmation uses the atomic counter RPC',async()=>{
 let path;
 const api=await client({fetch:async url=>{path=url;return response([{confirmation_count:12}]);}});
 api.setRemoteTickets([structuredClone(fixture)]);
 const saved=await api.ticketService.upvoteTicket('device-test',fixture.ticket_id);
 assert.match(path,/rpc\/increment_ticket_confirmation$/);
 assert.equal(saved.confirmation_count,12);
});
test('a slow refresh cannot replace a successful local mutation',async()=>{
 let resolve;
 const api=await client({fetch:()=>new Promise(done=>{resolve=done;})});
 api.setRemoteTickets([structuredClone(fixture)]);
 const loading=api.refreshRemoteTickets();
 api.setRemoteTickets([{...fixture,status:'Verified'}]);
 resolve(response([structuredClone(fixture)]));
 await loading;
 assert.equal(api.getRemoteTickets()[0].status,'Verified');
});
test('demo mode saves locally and never calls Supabase',async()=>{
 const api=await client({demo:true,fetch:async()=>{throw new Error('Unexpected network request')},storage:JSON.stringify([fixture])});
 assert.equal(api.databaseEnabled,false);
 await api.refreshRemoteTickets();
 const saved=await api.ticketService.verifyTicket(fixture.ticket_id);
 assert.equal(saved.status,'Verified');
});
