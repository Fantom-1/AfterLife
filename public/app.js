import {products,getProduct} from './catalog.js';
import {evaluate,selectRecovery,validateProfile,proposal} from './core.js';
const $=s=>document.querySelector(s),cfg=await fetch('./site-config.json').then(r=>r.json());
const e=(tag,value,cls)=>{const n=document.createElement(tag);if(value!==undefined)n.textContent=value;if(cls)n.className=cls;return n};
const names={passport:'Afterlife',manufacturer:'NovaWorks',donor:'Genesis',repair:'SecondLife'},purposes={passport:'Product identity',manufacturer:'Specifications',donor:'Recovered components',repair:'Service estimates'};
const money=n=>'₹'+Number(n).toLocaleString('en-IN');
let product=getProduct(new URLSearchParams(location.search).get('product'))||getProduct(localStorage.getItem('afterlife-product'))||products[0];
const positions=['0 0','50% 0','100% 0','0 100%','50% 100%','100% 100%'];
let speechEnabled=false,liveBooted=false,booting=false,recognition=null,busy=false,liveMode=false;
$('#site-label').textContent=cfg.title;$('#site-mode').textContent=cfg.demo?'Demo ecosystem':'Publisher profile';if(!cfg.demo)$('#footer-note').textContent='· Public publisher-provided records; verify sources before relying on them.';
const voice=$('#voice'),voiceEngine=$('#voice-engine'),voiceNote=$('#voice-note'),stopVoice=$('#stop-voice');
let audio=null,audioUrl=null,voiceRequest=null,voiceGeneration=0,audioContext=null,analyser=null,raf=0;
const cloudVoice=()=>product?.avatar==='bloom'?'Magpie-Multilingual.EN-US.Mia':'Magpie-Multilingual.EN-US.Aria';
function stopSpeech(reset=true){
  voiceGeneration++;voiceRequest?.abort();voiceRequest=null;
  window.speechSynthesis?.cancel();if(audio){audio.pause();audio.src='';audio=null}if(audioUrl){URL.revokeObjectURL(audioUrl);audioUrl=null}
  cancelAnimationFrame(raf);audioContext?.close().catch(()=>{});audioContext=null;analyser=null;
  $('#avatar')?.style.removeProperty('--voice-level');if(stopVoice)stopVoice.disabled=true;if(reset)status('idle');
}
function animateAudio(el){
  if(!window.AudioContext)return;
  try{audioContext=new AudioContext();analyser=audioContext.createAnalyser();analyser.fftSize=256;const source=audioContext.createMediaElementSource(el);source.connect(analyser);analyser.connect(audioContext.destination);audioContext.resume().catch(()=>{});const data=new Uint8Array(analyser.fftSize);
    const frame=()=>{if(!analyser||el.paused)return;analyser.getByteTimeDomainData(data);let sum=0;for(const x of data)sum+=((x-128)/128)**2;$('#avatar')?.style.setProperty('--voice-level',String(Math.min(1,Math.sqrt(sum/data.length)*7)));raf=requestAnimationFrame(frame)};raf=requestAnimationFrame(frame);
  }catch{/* CSS speaking animation remains available */}
}

function status(state){const avatar=$('#avatar'),label=$('#agent-status');if(avatar){avatar.dataset.state=state;label.textContent={idle:'Tap to talk',listening:'Listening... Tap to finish',thinking:'Checking my records',speaking:'Tap to interrupt'}[state]||state;$('#talk').setAttribute('aria-label',label.textContent)}}
function voices(){if(!window.speechSynthesis||!voice)return;const prev=voice.value;voice.replaceChildren(new Option('Device default',''));for(const v of speechSynthesis.getVoices())voice.add(new Option(v.name+' · '+v.lang,v.voiceURI));voice.value=prev}
function deviceSpeak(text,generation){
 if(!window.speechSynthesis||generation!==voiceGeneration){status('idle');return}
 const u=new SpeechSynthesisUtterance(text.slice(0,2500)),v=speechSynthesis.getVoices().find(v=>v.voiceURI===voice?.value);
 if(v)u.voice=v;u.rate=product.avatar==='bloom'?.88:product.avatar==='halo'?.91:.97;
 u.onstart=()=>{if(generation===voiceGeneration){status('speaking');stopVoice.disabled=false}};
 u.onend=u.onerror=()=>{if(generation===voiceGeneration){status('idle');stopVoice.disabled=true}};
 speechSynthesis.speak(u);
}
async function speak(text){
 if(!speechEnabled)return;stopSpeech(false);const generation=voiceGeneration;
 const clean=text.replace(/[#*`]/g,'').trim();if(!clean)return;stopVoice.disabled=false;
 if(voiceEngine?.value==='magpie'&&cfg.inference?.voiceGateway){
   voiceNote.textContent='Generating NVIDIA Magpie voice…';voiceRequest=new AbortController();
   try{
     const res=await fetch(cfg.inference.voiceGateway,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:clean.slice(0,500),voice:cloudVoice()}),signal:AbortSignal.any([voiceRequest.signal,AbortSignal.timeout(8000)])});
     if(!res.ok)throw Error('Cloud speech unavailable');
     const blob=await res.blob();if(generation!==voiceGeneration)return;
     audioUrl=URL.createObjectURL(blob);audio=new Audio(audioUrl);const el=audio;
     el.onplaying=()=>{if(generation===voiceGeneration){status('speaking');voiceNote.textContent='NVIDIA Magpie · '+cloudVoice().split('.').at(-1);animateAudio(el)}};
     el.onended=()=>{if(generation===voiceGeneration){stopSpeech();voiceNote.textContent='NVIDIA Magpie ready'}};
     await el.play();return;
   }catch{if(generation!==voiceGeneration)return;stopSpeech(false);voiceNote.textContent='Cloud speech unavailable; using device voice.';deviceSpeak(clean,voiceGeneration);return}
 }
 voiceNote.textContent='Device voice · browser speech synthesis';deviceSpeak(clean,generation);
}
function message(text,who='bot'){document.body.classList.add('chatting');$('#reset').hidden=false;const m=e('div',text,'msg '+who);$('#messages').append(m);$('#messages').scrollTop=$('#messages').scrollHeight;if(who==='bot')speak(text)}
function fact(name,value){const f=e('div',undefined,'fact');f.append(e('small',name),e('strong',value));$('#facts').append(f)}
function render(){
  $('#product-name').textContent=product.name;$('#product-id').textContent=product.id+' · '+product.model+' / '+product.revision;$('#condition').textContent=product.condition;
  $('#opening').textContent='Hi, I\u2019m '+product.name+'.';
  $('#record-name').textContent=product.name;
  document.body.dataset.kind=product.category==='Furniture'?'chair':'laptop';
  $('#intro').textContent=cfg.demo&&product.id==='AF-F01-018'?'My seat needs fixing. Can you help me out?':cfg.demo&&product.id==='AF-N14-042'?'My screen went dark. Can we give it a second life?':product.summary;
  $('#reset').hidden=true;document.body.classList.remove('chatting');
  $('#category').textContent=product.category;
  $('.recovery-action').hidden=!product.need;
  const index=products.indexOf(product);
  const style=cfg.demo&&index<6?'object':product.avatar;
  $('#avatar-choice').querySelector('[value=object]').disabled=!cfg.demo;$('#avatar').dataset.style=style;$('#avatar-choice').value=style;
  document.body.style.setProperty('--pos',positions[index]||'0 0');
  if(cfg.demo&&!$('.mini'))$('.chooser').prepend(e('span',undefined,'mini'));
  for(const b of document.querySelectorAll('.skip'))b.hidden=products.length<2;
  $('#materials').textContent=product.materials.join(' / ');
  $('#services').textContent=product.services.join(' / ');
  $('#care').textContent=product.care.join(' ');
  $('#evidence').replaceChildren();
  for(const a of document.querySelectorAll('#network a'))setResult(a.dataset.provider,'Not checked','idle');
  $('#facts').replaceChildren();[['Manufacturer',product.manufacturer],['Manufactured',product.made],['Origin',product.origin],['Revision',product.revision]].forEach(([a,b])=>fact(a,b));if(product.need)fact('Required part',product.need.part);
  $('#components').replaceChildren();for(const c of product.components){const row=e('div',undefined,'component');row.append(e('strong',c.name),e('span',c.state,c.state==='Failed'?'bad':c.state==='Tested working'?'good':''));$('#components').append(row)}
  $('#events').replaceChildren();for(const event of product.events){const r=e('div',undefined,'event'),d=e('div');d.append(e('strong',event.type),e('small',event.source));r.append(d,e('small',event.date));$('#events').append(r)}
  $('#messages').replaceChildren();$('#plan').replaceChildren();
}
function renderNetwork(container){const entries=Object.entries(cfg.peers);if(!entries.length){container.append(e('p','No external providers connected to this publisher profile.','sub'));return}for(const [role,url] of entries){if(role===cfg.role)continue;const a=e('a');a.dataset.provider=role;a.append(e('em','Not checked'));a.href=url;a.target='_blank';a.rel='noopener';a.append(e('strong',names[role]),e('span',purposes[role]),e('small',new URL(url).host));container.append(a)}}
function download(data,name){const a=e('a');const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function trace(text,failed=false){const row=$('#recovery-trace');if(row)row.append(e('span',text,failed?'error':''))}
function setResult(role,label,state){
 const a=document.querySelector('#network a[data-provider="'+role+'"]');
 if(a){a.dataset.result=state;a.querySelector('em').textContent=label}
}
async function records(role,purpose){
 try{
  setResult(role,'Checking','checking');
  const data=await readProvider(role,purpose);
  if(role==='repair'?(!data||typeof data!=='object'||Array.isArray(data)):!Array.isArray(data))throw Error('Invalid provider records');
  setResult(role,'Retrieved','verified');return data;
 }catch(error){setResult(role,error.message.startsWith('You declined')?'Declined':'Unavailable','failed');throw error}
}
async function readProvider(role,purpose){const origin=cfg.peers[role];if(!origin)throw Error('No '+role+' provider connected');if(!confirm('Allow Afterlife to contact '+origin+'?\nPurpose: '+purpose+'\nOnly public records will be requested.')){trace(names[role]+' · denied',true);throw Error('You declined contact with '+names[role])}const r=await fetch(origin+'/public-records.json',{credentials:'omit',signal:AbortSignal.timeout(7000)});if(!r.ok){trace(names[role]+' · unavailable',true);throw Error(names[role]+' is unavailable')}trace(names[role]+' · retrieved');return r.json()}
async function recover(){
  if(!product.need)return 'I have no documented failed component. A qualified professional can inspect me if needed.';
  if(!cfg.peers.manufacturer||!cfg.peers.donor||!cfg.peers.repair)return 'I have no connected recovery providers yet. My documented services are '+product.services.join(', ')+'.';
  const p=product;const heading=e('h3','Recovery investigation');const tr=e('div',undefined,'trace');tr.id='recovery-trace';$('#plan').replaceChildren(heading,tr);
  const spec=(await records('manufacturer','Read exact product revision and required part')).find(x=>x.id===p.id);if(!spec)throw Error('Manufacturer has no matching product');
  if(!spec.need||spec.need.part!==p.need.part||spec.need.revision!==p.need.revision||spec.need.type!==p.need.type){trace('Passport/spec mismatch',true);return 'My passport and manufacturer specification disagree. I will not propose a component until the records are reconciled.'}
  const candidates=(await records('donor','Find inspected donor components')).filter(c=>c.type===p.need.type);
  const eligible=selectRecovery(p.need,candidates);
  for(const c of candidates){const v=evaluate(p.need,c),row=e('div',undefined,'candidate '+(v.eligible?'ok':'no')),d=e('div');d.append(e('strong',c.id+' · '+c.part),e('small',v.reason+' · '+(c.evidence||'No inspection evidence')));row.append(d,e('strong',money(c.price)));$('#plan').append(row)}
  if(!eligible.length)return 'I found no eligible recovered component. I won’t recommend an unverified option.';
  const c=eligible[0],fees=await records('repair','Get a non-binding estimate');if(!Number.isFinite(fees[p.need.type]))return 'I identified a matching part, but the repair centre has no applicable estimate.';
  const receipt=proposal(p,c,fees[p.need.type]);const card=e('section',undefined,'receipt');card.append(e('h3','Proposed second life'),e('div',money(receipt.total),'total'),e('p','Recovered '+p.need.type+' · '+money(c.price)+' part + '+money(receipt.labor)+' labor. Donor: '+receipt.donor+' · inspection '+receipt.evidence+'. Demonstration only; no reservation, booking or repair performed.'));const save=e('button','Export recovery receipt','small-btn');save.onclick=()=>download(receipt,'afterlife-recovery.json');card.append(save);$('#plan').append(card);
  $('#evidence').textContent='Last guided estimate for '+p.name+'\n'+p.need.part+' matched '+c.id+' from '+c.donor+'\nInspection '+c.evidence+'\n'+money(c.price)+' part + '+money(receipt.labor)+' service = '+money(receipt.total);
  $('#recovery').showModal();$('#recovery').scrollTop=0;
  return 'I found a compatible '+p.need.type+' from donor '+c.donor+'. My required part and revision match, and '+c.evidence+' documents its working inspection. My illustrative repair estimate is '+money(receipt.total)+'. I rejected any incompatible or uninspected options. A technician must confirm physical suitability.';
}
async function ask(q){if(!q.trim()||busy)return;cancelMic();stopSpeech();busy=true;$('#product').disabled=true;message(q,'user');status('thinking');try{let a,t=q.toLowerCase();if(/repair|recover|donor|replace|resurrect|fix|how much|cost|second life/.test(t))a=await recover();else if(/connection|provider|network/.test(t)){a='My passport shows the source of each record. You choose who I contact.';showSection('peers')}else if(/made of|material|composition/.test(t))a='My documented materials are '+product.materials.join(', ')+'.';else if(/care|maintain|clean/.test(t))a=product.care.join(' ');else if(/history|legacy|age/.test(t))a=product.events.map(x=>x.date+' — '+x.type+' ('+x.source+')').join('\n');else if(/manufacturer|made|manufactur|origin|factory|who are/.test(t))a='I was manufactured by '+product.manufacturer+' in '+product.made+' at '+product.origin+'. My model is '+product.model+', revision '+product.revision+'.';else if(/service|support/.test(t))a='My documented service options are '+product.services.join(', ')+'. No real booking is supported.';else if(/component|health|wrong|failed|working|works|problem/.test(t))a=product.components.map(x=>x.name+': '+x.state).join('\n');else a='Try asking what still works, who made me or what a repair would cost.';status('idle');message(a)}catch(err){status('idle');message('I could not complete that request: '+err.message+'. Nothing has been changed.')}finally{busy=false;$('#product').disabled=false}}
async function bootLive(){if(liveBooted||booting)return;booting=true;const target=$('#official-chat');target.textContent='Starting the official agent runtime…';try{const {boot}=await import('./runtime/index.js');await boot(target,{originUrl:location.origin});liveBooted=true;let last='';const observer=new MutationObserver(()=>{if(!liveMode)return;if(target.querySelector('#ns-msgs .user')){document.body.classList.add('chatting');$('#reset').hidden=false}const active=target.querySelector('.ns-inputbar[data-turn-active="true"]');if(active){status('thinking');return}const latest=[...target.querySelectorAll('.ns-msg.bot:not(.ns-consent):not(.ns-linker):not(.ns-turn-status):not(.ns-private-note)')].at(-1)?.textContent?.trim();if(target.querySelector('#ns-msgs .user')&&latest&&latest!==last){last=latest;status('idle');speak(latest)}});observer.observe(target,{subtree:true,childList:true,attributes:true,characterData:true});}catch(err){target.textContent='Live runtime could not start: '+err.message+'. Guided preview remains available.';console.error(err)}finally{booting=false}}
function cancelMic(){
 const r=recognition;recognition=null;r?.abort();if(r)status('idle');
}
function listen(live=liveMode){
 if(recognition){recognition.stop();return}
 if(busy||live&&$('#official-chat .ns-inputbar[data-turn-active="true"]'))return;
 stopSpeech();
 const input=$('#question');
 const R=window.SpeechRecognition||window.webkitSpeechRecognition;
 const hint=text=>{status('idle');$('#agent-status').textContent=text;input?.focus()};
 if(!input)return hint('Waiting for live chat');
 if(!R)return hint('Mic unavailable here. Type below.');
 if(input.value.trim())return hint('Send or clear your draft first');
 try{
  const r=new R();recognition=r;r.lang='en-IN';r.interimResults=true;
  input.addEventListener('keydown',()=>{if(recognition===r)cancelMic()},{once:true});
  r.onstart=()=>{if(recognition===r)status('listening')};
  r.onerror=event=>{
   if(recognition!==r)return;
   recognition=null;
   hint(event.error==='not-allowed'?'Allow microphone access or type':'No speech captured. Try again or type.');
  };
  r.onend=()=>{if(recognition===r){recognition=null;hint('Tap to try again')}};
  r.onresult=event=>{
   if(recognition!==r)return;
   const results=Array.from(event.results);
   const text=results.map(x=>x[0].transcript).join(' ').trim();
   if(!text)return;
   if(!results.every(x=>x.isFinal)){$('#agent-status').textContent=text.slice(-48);return}
   recognition=null;status('idle');
   if(!input.isConnected||input.value.trim())return;
   input.value=text;input.dispatchEvent(new Event('input',{bubbles:true}));
   if(!$('#voice-toggle').disabled)setVoice(true);
   $('#ask').requestSubmit();
  };
  r.start();
 }catch{recognition=null;hint('Mic unavailable. Type below.')}
}
function setVoice(on){
 speechEnabled=on;
 const button=$('#voice-toggle');
 button.title=on?'Mute replies':'Read replies aloud';
 button.setAttribute('aria-pressed',String(on));
 if(!on)stopSpeech();
}
function initPublisher(){const source=$('#profile-input'),errors=$('#profile-errors'),btn=$('#download-profile');let valid=null;$('#publisher-open').onclick=()=>$('#publisher').showModal();$('#publisher-close').onclick=()=>$('#publisher').close();$('#template').onclick=()=>download(products[0],'afterlife-product-template.json');source.oninput=()=>{valid=null;btn.disabled=true;errors.textContent=''};$('#validate-profile').onclick=()=>{try{const p=JSON.parse(source.value),issues=validateProfile(p);if(issues.length)throw Error(issues.join('; '));valid=p;errors.textContent='Profile valid. Export it and run the publisher CLI.';btn.disabled=false}catch(err){valid=null;btn.disabled=true;errors.textContent=err.message}};btn.onclick=()=>{if(valid)download(valid,'afterlife-product.json')}}
if(cfg.role!=='passport'){
 const main=$('#main');main.replaceChildren();main.className='operator';
 const role=cfg.role;
 $('.brand').href=cfg.peers.passport||'./';
 main.append(e('p',purposes[role],'overline'),e('h1',names[role]),e('p','Fictional public records for the Afterlife demonstration.','sub'));
 const search=e('input');search.type='search';search.placeholder='Search these records';search.setAttribute('aria-label',search.placeholder);
 const panel=e('section','Loading records...','inventory');
 main.append(search,panel);
 try{
  const response=await fetch('./public-records.json');if(!response.ok)throw Error();
  const data=await response.json();
  const items=role==='repair'?Object.entries(data).map(([type,labor])=>({type,labor})):data;
  function showRecords(){
   panel.replaceChildren();
   for(const item of items){
    const p=products.find(p=>role==='manufacturer'?p.id===item.id:p.need?.type===item.type);
    const q=search.value.trim().toLowerCase();
    if(!JSON.stringify([item,p?.name]).toLowerCase().includes(q))continue;
    const row=e('article'),label=e('div');
    if(p){
     const thumb=e('span',undefined,'mini');thumb.style.setProperty('--pos',positions[products.indexOf(p)]);row.append(thumb);
    }
    if(role==='manufacturer'){
     label.append(e('strong',p?.name||item.model),e('small',item.id+' / Revision '+item.revision));
     row.append(label,e('strong',item.need?.part||'No part needed'));
    }else if(role==='donor'){
     label.append(e('strong',item.id+' / '+item.part),e('small',item.donor+' / '+(item.evidence||'No inspection record')));
     row.append(label,e('strong',money(item.price)));
    }else{
     label.append(e('strong',item.type),e('small','Labour estimate'));
     row.append(label,e('strong',money(item.labor)));
    }
    panel.append(row);
   }
   if(!panel.children.length)panel.append(e('p','No matching records.'));
  }
  showRecords();search.oninput=showRecords;
 }catch{panel.textContent='Records unavailable.'}
 const raw=e('a','View original records');raw.href='./public-records.json';raw.target='_blank';raw.rel='noopener';main.append(raw);
 const network=e('div',undefined,'network');renderNetwork(network);main.append(network);
 const agent=e('details',undefined,'panel');agent.append(e('summary','Ask this provider'));
 const chat=e('div');chat.id='official-chat';agent.append(chat);main.append(agent);agent.ontoggle=()=>{if(agent.open)bootLive()};

}else{
 for(const p of products)$('#product').add(new Option(p.name,p.id));$('#product').value=product.id;localStorage.setItem('afterlife-product',product.id);
 $('#product').onchange=event=>{cancelMic();stopSpeech();$('#question').value='';product=getProduct(event.target.value);localStorage.setItem('afterlife-product',product.id);const u=new URL(location.href);u.searchParams.set('product',product.id);history.replaceState(null,'',u);render();if(liveBooted)location.reload()};
 $('#avatar-choice').onchange=event=>$('#avatar').dataset.style=event.target.value;
 $('#talk').onclick=()=>listen();
 for(const button of document.querySelectorAll('.dismiss'))button.onclick=()=>button.closest('dialog').close();
 for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('click',ev=>{
  if(ev.target!==dialog)return;const r=dialog.getBoundingClientRect();
  if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)dialog.close();
 });
 $('#settings-open').onclick=$('#mode-switch').onclick=()=>$('#settings').showModal();
 function showSection(id){
  for(const b of document.querySelectorAll('[data-section]')){
   $('#'+b.dataset.section).hidden=b.dataset.section!==id;
   b.setAttribute('aria-pressed',String(b.dataset.section===id));
  }
  if(!$('#records').open)$('#records').showModal();
  $('#records').scrollTop=0;
 }
 for(const b of document.querySelectorAll('[data-section]'))b.onclick=()=>showSection(b.dataset.section);
 $('#records-open').onclick=()=>showSection('info');
 $('#connections-open').onclick=()=>showSection('peers');
 $('#check-services').hidden=!Object.keys(cfg.peers).length;
 $('#check-services').onclick=async()=>{
  if(busy)return;busy=true;$('#product').disabled=true;$('#check-services').disabled=true;
  try{for(const role of ['manufacturer','donor','repair']){
   if(!cfg.peers[role])continue;
   try{await records(role,purposes[role])}catch{/* each provider has an individual result */}
  }}finally{busy=false;$('#product').disabled=false;$('#check-services').disabled=false}
 };
 for(const b of document.querySelectorAll('.skip'))b.onclick=()=>{
  if(busy||$('#product').disabled)return;
  const n=products.length;$('#product').value=products[(products.indexOf(product)+(b.classList.contains('next')?1:-1)+n)%n].id;
  $('#product').dispatchEvent(new Event('change'));
 };

 $('#reset').onclick=()=>{if(busy)return;cancelMic();stopSpeech();$('#question').value='';$('#ns-newchat')?.click();render()};
 $('#voice-toggle').onclick=()=>{
  cancelMic();setVoice(!speechEnabled);
  if(speechEnabled)speak($(liveMode?'#official-chat .ns-msg.bot:last-of-type':'#messages .bot:last-of-type')?.textContent||$('#intro').textContent);
 };
 $('#sample').onclick=()=>{cancelMic();setVoice(true);speak('Hi, I am '+product.name+'. What would you like to know?')};
 if(cfg.inference?.voiceGateway){const option=voiceEngine.querySelector('[value=magpie]');option.disabled=false;option.textContent='NVIDIA Magpie';}
 voiceEngine.onchange=()=>{stopSpeech();voiceNote.textContent=voiceEngine.value==='magpie'?'Selected text is sent to NVIDIA for speech synthesis. Avoid private information.':'Device voice uses your browser speech service.';voice.disabled=voiceEngine.value==='magpie';};
 stopVoice.onclick=()=>stopSpeech();
 if(window.speechSynthesis){voices();speechSynthesis.addEventListener('voiceschanged',voices)}else if(!cfg.inference?.voiceGateway)$('#voice-toggle').disabled=true;
 if(!window.speechSynthesis&&cfg.inference?.voiceGateway){voiceEngine.value='magpie';voiceEngine.onchange()}
 function submitQuestion(text){
  const q=text.trim();if(!q||busy)return false;
  if(!liveMode){ask(q);return true}
  const input=$('#official-chat #ns-input'),send=$('#official-chat #ns-send');
  if(!input||!send||$('#official-chat .ns-inputbar[data-turn-active="true"]')){status('Please wait for the agent');return false}
  cancelMic();stopSpeech();input.value=q;input.dispatchEvent(new Event('input',{bubbles:true}));
  if(send.disabled){status('Check AI model settings');return false}
  send.click();return true;
 }
 $('#ask').onsubmit=event=>{event.preventDefault();if(submitQuestion($('#question').value))$('#question').value=''};
 for(const b of document.querySelectorAll('[data-query]'))b.onclick=()=>{
  submitQuestion(b.dataset.query);
 };
 $('#mic').onclick=()=>listen();
 function switchMode(live){
  $('#settings').close();$('#mode-switch span').textContent=live?(cfg.inference?.publisherFunded?'NVIDIA live':'Live agent'):'Guided demo';
  const active=live?!!$('#ns-msgs .user'):!!$('#messages .user');
  document.body.classList.toggle('chatting',active);$('#reset').hidden=!active;
 }
 $('#live-mode').onclick=()=>{if(busy)return;cancelMic();stopSpeech();liveMode=true;switchMode(true);$('#preview').hidden=true;$('#live').hidden=false;$('#live-mode').classList.add('selected');$('#preview-mode').classList.remove('selected');$('#mode-note').textContent=cfg.inference?.publisherFunded?'NVIDIA · '+cfg.inference.model+'':'Official Cognizant runtime. Configure a supported provider in AI model settings. Peer contacts require approval.';bootLive()};
 $('#preview-mode').onclick=()=>{cancelMic();stopSpeech();liveMode=false;switchMode(false);$('#live').hidden=true;$('#preview').hidden=false;$('#preview-mode').classList.add('selected');$('#live-mode').classList.remove('selected');$('#mode-note').textContent=cfg.demo?'Fictional demo records':'No key needed. Deterministic preview using publisher-provided data.';status('idle')};
 $('#qr-open').onclick=()=>{const u=new URL(location.href);u.searchParams.set('product',product.id);const qr=window.qrcode(0,'M');qr.addData(u.href);qr.make();const canvas=$('#qr-canvas'),ctx=canvas.getContext('2d'),n=qr.getModuleCount(),s=Math.floor(canvas.width/(n+8)),offset=Math.floor((canvas.width-s*n)/2);ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#17281e';for(let row=0;row<n;row++)for(let col=0;col<n;col++)if(qr.isDark(row,col))ctx.fillRect(offset+col*s,offset+row*s,s,s);$('#qr-link').textContent=u.href;$('#qr-dialog').showModal()};$('#qr-close').onclick=()=>$('#qr-dialog').close();$('#qr-copy').onclick=async()=>{try{await navigator.clipboard.writeText($('#qr-link').textContent);$('#qr-copy').textContent='Copied'}catch{$('#qr-copy').textContent='Copy the visible link'}};
 if(!cfg.demo)$('#mode-note').textContent='No key needed. Deterministic preview using publisher-provided data.';
 renderNetwork($('#network'));render();initPublisher();if(cfg.inference?.publisherFunded)$('#live-mode').click();
}
