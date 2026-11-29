import {authHeaders} from './auth-client.js';
const status=document.querySelector('#status');
async function run(path,input={}) {
  const response=await fetch(path,{method:'POST',cache:'no-store',headers:{...await authHeaders(),'Content-Type':'application/json'},body:JSON.stringify(input)});
  const data=await response.json();if(!response.ok)throw Error(data.error||'Unable to complete this request.');return data;
}
async function action(button,fn){button.disabled=true;try{await fn()}catch(e){status.textContent=e.message}finally{button.disabled=false}}
document.querySelector('#approve').addEventListener('submit',event=>{event.preventDefault();action(event.submitter,async()=>{
  const data=await run('/api/voice/authorize',{code:document.querySelector('#code').value.trim().toUpperCase(),consent:document.querySelector('#consent').checked});
  status.textContent='Access approved until '+new Date(data.expiresAt).toLocaleTimeString()+'. Tell Nova you are ready.';
  document.querySelector('#code').value='';document.querySelector('#consent').checked=false;
})});
document.querySelector('#revoke').addEventListener('click',event=>action(event.target,async()=>{await run('/api/voice/revoke');status.textContent='Voice account access stopped.'}));
document.querySelector('#load').addEventListener('click',event=>action(event.target,async()=>{
  const data=await run('/api/voice/my-requests'),list=document.querySelector('#requests');list.replaceChildren();
  for(const request of data.requests){const article=document.createElement('article');for(const text of [request.subject,request.status+' · '+new Date(request.created).toLocaleString(),request.summary,request.id]){const p=document.createElement('p');p.textContent=text;article.append(p)}list.append(article)}
  if(!data.requests.length)list.textContent='No voice support requests yet.';
  status.textContent='Support requests loaded.';
}));
