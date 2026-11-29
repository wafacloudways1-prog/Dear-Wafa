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
  if(current===3)startGame();else stopGame();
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
const gameWorld=document.getElementById('gameWorld');
const playerCannon=document.getElementById('playerCannon');
const gameStatus=document.getElementById('gameStatus');
const gameScore=document.getElementById('score');
const complimentLetter=document.getElementById('complimentLetter');
const letterMessage=document.getElementById('letterMessage');
const resumeCount=document.getElementById('resumeCount');
const gameFlash=document.getElementById('gameFlash');
const compliments=[
  'You bring a little extra light into ordinary days. Never forget how special your spark is.',
  'Your kindness is powerful in the quietest, loveliest way. The world needs more of it.',
  'There is something wonderfully unique about the way you see the world. Keep that magic.',
  'You deserve the same patience, care and encouragement that you so freely give others.',
  'Your smile is a lovely reminder that small moments can hold so much happiness.',
  'You are growing, learning and becoming more yourself every day. That is worth celebrating.',
  'Your ideas, your laughter and your little quirks make you wonderfully one of a kind.',
  'Even on an ordinary day, you are someone worth cheering for. Keep shining, Wafa.',
  'You have your own kind of sparkle. No comparison needed, just keep being you.',
  'May you always find reasons to feel proud of how far you have come.'
];
let gameRunning=false;
let gameFrame=0;
let lastFrame=0;
let spawnClock=0;
let fireClock=0;
let frozenUntil=0;
let playerX=50;
let moveDirection=0;
let rocks=[];
let bullets=[];
let gameWidth=0;
let gameHeight=0;
let gameStarted=false;
function makeRock(){
  const rock=document.createElement('div');
  rock.className='falling-rock';
  const size=30+Math.random()*17;
  const x=6+Math.random()*88;
  rock.style.left=x+'%';
  rock.style.width=size+'px';
  rock.style.height=size+'px';
  rock.innerHTML='<span>✦</span>';
  gameWorld.appendChild(rock);
  rocks.push({el:rock,x:x/100,y:(-size-10)/gameHeight,size,speed:65+Math.random()*55,spin:(Math.random()-.5)*130});
}
function fireBullet(){
  const bullet=document.createElement('div');
  bullet.className='auto-bullet';
  gameWorld.appendChild(bullet);
  bullets.push({el:bullet,x:playerX,y:gameHeight-62,speed:390});
}
function setPlayerPosition(){
  playerCannon.style.left=playerX+'%';
}
function showCompliment(){
  const message=compliments[(hits-1)%compliments.length];
  letterMessage.textContent=message;
  complimentLetter.hidden=false;
  gameFlash.classList.remove('flash-hit');
  void gameFlash.offsetWidth;
  gameFlash.classList.add('flash-hit');
  frozenUntil=performance.now()+3000;
  gameStatus.textContent='DIRECT HIT · A NOTE JUST FOR WAFA';
  let seconds=3;
  resumeCount.textContent='Back to the stars in 3…';
  const countdown=setInterval(()=>{
    seconds--;
    if(seconds>0)resumeCount.textContent='Back to the stars in '+seconds+'…';
    else{clearInterval(countdown);complimentLetter.hidden=true;if(gameRunning)gameStatus.textContent='AUTO FIRE READY · KEEP MOVING';}
  },1000);
}
function hitRock(rockIndex,bulletIndex){
  const rock=rocks.splice(rockIndex,1)[0];
  const bullet=bullets.splice(bulletIndex,1)[0];
  rock.el.classList.add('rock-burst');
  bullet.el.remove();
  setTimeout(()=>rock.el.remove(),420);
  hits++;
  gameScore.textContent='HITS '+hits;
  showCompliment();
}
function gameLoop(now){
  if(!gameRunning)return;
  if(!gameWorld.isConnected||!document.getElementById('arcade').closest('.page').classList.contains('active')){
    stopGame();return;
  }
  const delta=Math.min((now-lastFrame)/1000,.04);
  lastFrame=now;
  gameWidth=gameWorld.clientWidth;
  gameHeight=gameWorld.clientHeight;
  const frozen=now<frozenUntil;
  if(!frozen){
    if(moveDirection){playerX=Math.max(7,Math.min(93,playerX+moveDirection*delta*48));setPlayerPosition();}
    spawnClock+=delta;
    fireClock+=delta;
    if(spawnClock>1.15){spawnClock=0;makeRock();}
    if(fireClock>.52){fireClock=0;fireBullet();}
    bullets.forEach((bullet,index)=>{
      bullet.y-=bullet.speed*delta;
      bullet.el.style.left=bullet.x+'%';
      bullet.el.style.bottom=(gameHeight-bullet.y)+'px';
      if(bullet.y< -10){bullet.el.remove();bullets.splice(index,1);}
    });
    rocks.forEach((rock,index)=>{
      if(performance.now()<frozenUntil)return;
      rock.y+=rock.speed*delta/gameHeight;
      rock.el.style.top=(rock.y*gameHeight)+'px';
      rock.el.style.transform='rotate('+(now/1000*rock.spin)+'deg)';
      if(rock.y*gameHeight>gameHeight-rock.size-8){rock.el.remove();rocks.splice(index,1);return;}
      const rockCenterX=rock.x*gameWidth;
      const rockCenterY=rock.y*gameHeight+rock.size/2;
      for(let bi=bullets.length-1;bi>=0;bi--){
        const bullet=bullets[bi];
        const bulletX=bullet.x/100*gameWidth;
        if(Math.abs(rockCenterX-bulletX)<(rock.size/2+8)&&Math.abs(rockCenterY-bullet.y)<(rock.size/2+12)){
          hitRock(index,bi);break;
        }
      }
    });
  }
  gameFrame=requestAnimationFrame(gameLoop);
}
function startGame(){
  if(gameRunning)return;
  gameRunning=true;gameStarted=true;lastFrame=performance.now();
  gameStatus.textContent='AUTO FIRE READY · MOVE TO AIM';
  gameFrame=requestAnimationFrame(gameLoop);
}
function stopGame(){
  gameRunning=false;
  cancelAnimationFrame(gameFrame);
  moveDirection=0;
}
function setMove(direction){moveDirection=direction;}
function bindMovement(id,direction){
  const button=document.getElementById(id);
  button.addEventListener('pointerdown',event=>{event.preventDefault();setMove(direction);button.setPointerCapture(event.pointerId);playerX=Math.max(7,Math.min(93,playerX+direction*5));setPlayerPosition();});
  ['pointerup','pointercancel','lostpointercapture'].forEach(name=>button.addEventListener(name,()=>{if(moveDirection===direction)setMove(0);}));
}
bindMovement('moveLeft',-1);
bindMovement('moveRight',1);
window.addEventListener('keydown',event=>{
  if(current!==3)return;
  if(event.key==='ArrowLeft'||event.key.toLowerCase()==='a'){event.preventDefault();setMove(-1);}
  if(event.key==='ArrowRight'||event.key.toLowerCase()==='d'){event.preventDefault();setMove(1);}
});
window.addEventListener('keyup',event=>{
  if(event.key==='ArrowLeft'||event.key.toLowerCase()==='a'||event.key==='ArrowRight'||event.key.toLowerCase()==='d')setMove(0);
});
document.getElementById('resetGame').addEventListener('click',()=>{
  stopGame();hits=0;playerX=50;setPlayerPosition();rocks.forEach(item=>item.el.remove());bullets.forEach(item=>item.el.remove());rocks=[];bullets=[];
  complimentLetter.hidden=true;frozenUntil=0;spawnClock=0;fireClock=0;gameScore.textContent='HITS 0';gameStatus.textContent='AUTO FIRE READY · MOVE TO AIM';startGame();
});
document.querySelectorAll('.gift-card').forEach(button=>button.addEventListener('click',()=>{
  const isOpen=button.classList.toggle('opened');
  button.setAttribute('aria-expanded',String(isOpen));
  button.querySelector('small').textContent=isOpen?'A little note for you':'Tap to open';
}));
document.getElementById('loveButton').addEventListener('click',()=>{
  document.getElementById('loveResult').textContent='More than all the stars in the sky… and still growing. ♡';
  const box=document.getElementById('heartRain');
  for(let i=0;i<22;i++){const heart=document.createElement('span');heart.className='heart';heart.textContent=['💗','♡','💖','✨'][i%4];heart.style.left=Math.random()*95+'%';heart.style.bottom='5px';heart.style.fontSize=(16+Math.random()*20)+'px';box.appendChild(heart);setTimeout(()=>heart.remove(),2200);}
});