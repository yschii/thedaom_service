// 달력의 접속 기록과 체크 수를 저장하는 Supabase Edge Function.
// 함수 이름: dalryeok / "Verify JWT" 끄기 / Secret: SITE_PASSWORD(달력 비밀번호), ADMIN_PASSWORD(접속 기록 보기)
import {createClient} from 'npm:@supabase/supabase-js@2';

const ORIGIN='https://yschii.github.io';
const KEEP_DAYS=90;

const env=k=>Deno.env.get(k);
const key=()=>JSON.parse(env('SUPABASE_SECRET_KEYS')||'{}').default||env('SUPABASE_SERVICE_ROLE_KEY');

const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{
  'content-type':'application/json;charset=utf-8','access-control-allow-origin':ORIGIN,'cache-control':'no-store'}});

async function same(a,b){
  if(!a||!b)return false;
  const h=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(String(s).normalize('NFC'))));
  const[x,y]=await Promise.all([h(a),h(b)]);
  return x.reduce((d,v,i)=>d|(v^y[i]),0)===0;
}

const ok=r=>{if(r.error)throw r.error;return r.data};
// 명단(dal_members)이 비어 있으면 누구나, 한 명이라도 있으면 명단의 이름만 통과한다.
const clean=s=>String(s).normalize('NFC').trim();
const member=async(db,name)=>{const list=ok(await db.from('dal_members').select('name'));return !list.length||list.some(m=>clean(m.name)===clean(name))};
const checks=async(db,name)=>ok(await db.rpc('dal_counts',{p_name:name})).map(r=>[r.item,Number(r.n),r.mine]);

async function handle(req){
  if(req.method!=='POST')return reply({error:'method'},405);
  let q;try{q=await req.json()}catch(e){return reply({error:'body'},400)}
  if(!await same(q?.pw,env('SITE_PASSWORD')))return reply({error:'password'},401);
  const name=String(q.name||'').trim().slice(0,20);
  if(!name)return reply({error:'name'},400);
  const db=createClient(env('SUPABASE_URL'),key(),{auth:{persistSession:false}});
  if(!await member(db,name))return reply({error:'member'},403);

  if(q.action==='visit'){
    const ip=(req.headers.get('x-forwarded-for')||'').split(',')[0].trim();
    ok(await db.from('dal_visits').insert({name,ip,agent:(req.headers.get('user-agent')||'').slice(0,200)}));
    ok(await db.from('dal_visits').delete().lt('at',new Date(Date.now()-KEEP_DAYS*864e5).toISOString()));
    return reply({checks:await checks(db,name)});
  }
  if(q.action==='check'){
    const item=String(q.item||'').slice(0,500);
    if(!item)return reply({error:'item'},400);
    ok(q.on?await db.from('dal_checks').upsert({item,name},{ignoreDuplicates:true})
           :await db.from('dal_checks').delete().match({item,name}));
    return reply({checks:await checks(db,name)});
  }
  if(q.action==='log'){
    if(!await same(q.admin,env('ADMIN_PASSWORD')))return reply({error:'admin'},403);
    const visits=ok(await db.from('dal_visits').select('at,name,ip,agent').order('at',{ascending:false}).limit(200));
    return reply({visits});
  }
  return reply({error:'action'},400);
}

Deno.serve(req=>handle(req).catch(e=>{console.error(e);return reply({error:'server'},500)}));
