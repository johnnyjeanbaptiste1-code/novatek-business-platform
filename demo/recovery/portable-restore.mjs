import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {unseal,from64} from '../worker/private-cases.js';import {restoreBundle} from './restore-check.mjs';
export async function restorePortable(envelope,privatePem,destination){
 if(envelope?.format!=='novatek-portable-recovery-v1'||typeof envelope.wrappedKey!=='string'||typeof envelope.payload!=='string')throw Error('Invalid portable recovery file');
 if(fs.existsSync(destination))throw Error('Recovery destination must not exist');
 const der=from64(privatePem.replace(/-----[^-]+-----/g,'').replace(/\s/g,''));
 const privateKey=await crypto.subtle.importKey('pkcs8',der,{name:'RSA-OAEP',hash:'SHA-256'},false,['decrypt']);
 const bytes=new Uint8Array(await crypto.subtle.decrypt({name:'RSA-OAEP'},privateKey,from64(envelope.wrappedKey)));
 if(bytes.length!==32)throw Error('Invalid recovery key');
 const recoveryKey=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');bytes.fill(0);
 const bundle=await unseal({CASE_VAULT_KEY:recoveryKey},envelope.payload,envelope.format);
 const report=await restoreBundle(bundle,destination,recoveryKey);
 fs.writeFileSync(path.join(destination,'restored-vault-key.txt'),recoveryKey,{flag:'wx',mode:0o600});
 return report;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){try{const [input,keyFile,destination]=process.argv.slice(2);if(!input||!keyFile||!destination)throw Error('Supply portable backup, private key file and a NEW recovery directory');console.log(JSON.stringify(await restorePortable(JSON.parse(fs.readFileSync(input,'utf8')),fs.readFileSync(keyFile,'utf8'),path.resolve(destination)),null,2))}catch{console.error('Portable restore failed. Check the backup, matching private key and unused destination.');process.exitCode=1}}
