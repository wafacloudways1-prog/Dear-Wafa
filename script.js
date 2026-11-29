/* Dear Wafa — visitor experience foundation.
   Password verification is intentionally server-side. No password is stored in this file. */
const AUTH_ENDPOINT='/api/auth/unlock';
const SESSION_ENDPOINT='/api/auth/session';
const introScreen=document.getElementById('introScreen');
const authScreen=document.getElementById('authScreen');
const siteShell=document.getElementById('siteShell');
const authMessage=document.getElementById('authMessage');
const unlockButton=document.getElementById('unlockButton');
const passwordInput=document.getElementById('passwordInput');
const pages=[...document.querySelectorAll('.page')];
let current=0;
let unlocked=false;
function showPage(n){
  if(!unlocked)return;
  current=Math.max(0,Math.min(pages.length-1,n));
  pages.forEach((page,i)=>{page.classList.toggle('active',i===current);page.setAttribute('aria-hidden',String(i!==current));});
  const count=String(pages.length).padStart(2,'0');
  document.getElementById('counter').textContent=String(current+1).padStart(2,'0')+' / '+count;
  document.getElementById('pageSelect').value=String(current);
  document.getElementById('backButton').disabled=current===0;
  document.getElementById('forwardButton').textContent=current===pages.length-1?'Restart ↻':'Next →';
  const percent=Math.round(((current+1)/pages.length)*100);
  document.getElementById('progressFill').style.width=percent+'%';
  document.getElementById('progressPercent').textContent=percent+'%';
  document.getElementById('progressLabel').textContent=current===pages.length-1?'You reached the final page':'A little journey, just for you';
  window.scrollTo({top:0,behavior:document.body.classList.contains('reduce-motion')?'auto':'smooth'});
}
function enterSite(){
  unlocked=true;introScreen.hidden=true;authScreen.hidden=true;siteShell.hidden=false;
  showPage(0);
}
async function checkExistingSession(){
  try{
    const response=await fetch(SESSION_ENDPOINT,{method:'GET',credentials:'same-origin',headers:{Accept:'application/json'}});
    if(!response.ok)return false;
    const data=await response.json();
    return data.authenticated===true;
  }catch{return false;}
}
document.getElementById('introContinue').addEventListener('click',async()=>{
  introScreen.hidden=true;
  authScreen.hidden=false;
  authMessage.textContent='Checking your private access…';
  if(await checkExistingSession()){enterSite();return;}
  authMessage.textContent='';
  passwordInput.focus();
});
document.getElementById('unlockForm').addEventListener('submit',async event=>{
  event.preventDefault();
  const password=passwordInput.value;
  if(!password){authMessage.textContent='Please enter the password to continue.';return;}
  unlockButton.disabled=true;unlockButton.textContent='Checking…';
  authMessage.textContent='';
  try{
    const response=await fetch(AUTH_ENDPOINT,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({password})});
    const data=await response.json().catch(()=>({}));
    if(response.ok&&data.authenticated===true){passwordInput.value='';enterSite();}
    else{authMessage.textContent=data.message||'That password could not unlock the surprise. Please try again.';passwordInput.select();}
  }catch{
    authMessage.textContent='Secure access is not connected yet. The website backend must be configured before private access can work.';
  }finally{unlockButton.disabled=false;unlockButton.innerHTML='Unlock the surprise <span>♡</span>';}
});
function move(delta){showPage(current+delta);}
document.querySelectorAll('.next').forEach(button=>button.addEventListener('click',()=>move(1)));
document.getElementById('backButton').addEventListener('click',()=>move(-1));
document.getElementById('forwardButton').addEventListener('click',()=>current===pages.length-1?showPage(0):move(1));
document.getElementById('pageSelect').addEventListener('change',event=>showPage(Number(event.target.value)));
document.getElementById('homeLink').addEventListener('click',event=>{event.preventDefault();showPage(0);});
document.getElementById('restart').addEventListener('click',()=>showPage(0));
document.getElementById('settingsToggle').addEventListener('click',()=>{
  const panel=document.getElementById('settingsPanel');panel.hidden=!panel.hidden;
});
document.getElementById('textSize').addEventListener('change',event=>{
  document.body.classList.remove('text-large','text-larger');
  if(event.target.value==='large')document.body.classList.add('text-large');
  if(event.target.value==='larger')document.body.classList.add('text-larger');
});
document.getElementById('reduceMotion').addEventListener('change',event=>document.body.classList.toggle('reduce-motion',event.target.checked));
document.getElementById('highContrast').addEventListener('change',event=>document.body.classList.toggle('high-contrast',event.target.checked));
document.querySelectorAll('.balloon').forEach(button=>button.addEventListener('click',()=>{
  if(button.classList.contains('popped')||button.style.visibility==='hidden')return;
  document.getElementById('balloonText').textContent=button.dataset.compliment+' 💗';
  button.classList.add('popped');setTimeout(()=>{button.classList.remove('popped');button.style.visibility='hidden';},260);
}));
let hits=0;
const compliments=['You have a lovely way of making people feel seen. 💗','Your smile deserves its own sunshine. ☀️','You are one of a kind, never forget that. 🌷','Your caring heart is something special. 🦋','You make little moments feel magical. ✨'];
function shoot(){
  const text=document.getElementById('hitText');const rocks=[...document.querySelectorAll('.rock')];const rock=rocks[hits%rocks.length];
  rock.style.animation='none';rock.style.top='42%';rock.style.transform='scale(1.5)';
  text.textContent=compliments[hits%compliments.length];hits++;
  document.getElementById('score').textContent='Hits: '+hits;
  setTimeout(()=>{rock.style.animation='';rock.style.top='-50px';rock.style.transform='';},450);
}
document.getElementById('shoot').addEventListener('click',shoot);
document.getElementById('cannon').addEventListener('click',shoot);
document.getElementById('resetGame').addEventListener('click',()=>{
  hits=0;document.getElementById('score').textContent='Hits: 0';document.getElementById('hitText').textContent='Ready, aim, compliment!';
  document.querySelectorAll('.rock').forEach(rock=>{rock.style.animation='';rock.style.top='-50px';rock.style.transform='';});
});
document.getElementById('loveButton').addEventListener('click',()=>{
  document.getElementById('loveResult').textContent='More than all the stars in the sky… and still growing. ♡';
  const box=document.getElementById('heartRain');
  for(let i=0;i<22;i++){const heart=document.createElement('span');heart.className='heart';heart.textContent=['💗','♡','💖','✨'][i%4];heart.style.left=Math.random()*95+'%';heart.style.bottom='5px';heart.style.fontSize=(16+Math.random()*20)+'px';box.appendChild(heart);setTimeout(()=>heart.remove(),2200);}
});