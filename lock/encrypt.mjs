// 사용: AI_PASSWORD=... node lock/encrypt.mjs <원본 폴더> [출력 파일]
// 원본 폴더의 data/plan/all/board/ai.js 를 묶어 암호화한다. 원본은 저장소에 올리지 않는다.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {webcrypto as c} from 'node:crypto';
import {Script} from 'node:vm';

const [dir,out='enc.js']=process.argv.slice(2);
const pw=(process.env.AI_PASSWORD||'').normalize('NFC');
if(!dir){console.error('원본 폴더를 지정하세요.');process.exit(1)}
if(pw.length<14){console.error('AI_PASSWORD 가 없거나 14자보다 짧습니다. 아무것도 쓰지 않았습니다.');process.exit(1)}
const src=['data.js','plan.js','all.js','board.js','ai.js'].map(f=>{
  const s=readFileSync(join(dir,f),'utf8');
  // 문법만 확인하고 실행하지는 않는다
  try{new Script(s,{filename:f})}catch(e){console.error(f+' 문법 오류. 아무것도 쓰지 않았습니다.');process.exit(1)}
  return s;
}).join('\n;\n');
const salt=c.getRandomValues(new Uint8Array(16)),iv=c.getRandomValues(new Uint8Array(12)),iter=600000;
const base=await c.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);
const k=await c.subtle.deriveKey({name:'PBKDF2',salt,iterations:iter,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt']);
const data=await c.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(src));
const b=x=>Buffer.from(x).toString('base64');
writeFileSync(out,'window.ENC='+JSON.stringify({iter,salt:b(salt),iv:b(iv),data:b(data)})+';\n');
console.log('암호화 완료:',out);
