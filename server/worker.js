// 달력의 접속 기록과 체크 수를 저장하는 Cloudflare Worker.
// 필요한 설정: D1 바인딩 DB, 비밀값 SITE_PASSWORD(달력 비밀번호), ADMIN_PASSWORD(접속 기록 보기)
const ORIGIN='https://yschii.github.io';
const KEEP_DAYS=90;

const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{
  'content-type':'application/json;charset=utf-8','access-control-allow-origin':ORIGIN,'cache-control':'no-store'}});

async function same(a,b){
  if(!a||!b)return false;
  const h=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(String(s).normalize('NFC'))));
  const[x,y]=await Promise.all([h(a),h(b)]);
  return x.reduce((d,v,i)=>d|(v^y[i]),0)===0;
}

async function checks(db,name){
  const{results}=await db.prepare('SELECT item,COUNT(*) AS n,MAX(name=?1) AS mine FROM checks GROUP BY item').bind(name).all();
  return results.map(r=>[r.item,r.n,r.mine]);
}

export default{
  async fetch(req,env){
    if(req.method!=='POST')return reply({error:'method'},405);
    let q;try{q=await req.json()}catch(e){return reply({error:'body'},400)}
    if(!await same(q.pw,env.SITE_PASSWORD))return reply({error:'password'},401);
    const name=String(q.name||'').trim().slice(0,20);
    if(!name)return reply({error:'name'},400);
    const db=env.DB;
    await db.batch([
      db.prepare('CREATE TABLE IF NOT EXISTS visits(at TEXT,name TEXT,ip TEXT,agent TEXT)'),
      db.prepare('CREATE TABLE IF NOT EXISTS checks(item TEXT,name TEXT,PRIMARY KEY(item,name))'),
    ]);
    if(q.action==='visit'){
      await db.batch([
        db.prepare("INSERT INTO visits VALUES(datetime('now'),?1,?2,?3)")
          .bind(name,req.headers.get('cf-connecting-ip')||'',(req.headers.get('user-agent')||'').slice(0,200)),
        db.prepare("DELETE FROM visits WHERE at<datetime('now',?1)").bind('-'+KEEP_DAYS+' days'),
      ]);
      return reply({checks:await checks(db,name)});
    }
    if(q.action==='check'){
      const item=String(q.item||'').slice(0,500);
      if(!item)return reply({error:'item'},400);
      await db.prepare(q.on?'INSERT OR IGNORE INTO checks VALUES(?1,?2)':'DELETE FROM checks WHERE item=?1 AND name=?2').bind(item,name).run();
      return reply({checks:await checks(db,name)});
    }
    if(q.action==='log'){
      if(!await same(q.admin,env.ADMIN_PASSWORD))return reply({error:'admin'},403);
      const{results}=await db.prepare('SELECT at,name,ip,agent FROM visits ORDER BY at DESC LIMIT 200').all();
      return reply({visits:results});
    }
    return reply({error:'action'},400);
  }
};
