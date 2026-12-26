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
/* Birthday welcome typewriter: replay whenever page one is opened. */
let birthdayTypingRun=0;
let letterTypingRun=0;
function typeBirthdayWelcome(){
  const hero=document.querySelector('.birthday-hero');
  if(!hero)return;
  const run=++birthdayTypingRun;
  const targets=hero.querySelectorAll('.birthday-ribbon,.birthday-kicker,.birthday-title,.birthday-lead,.birthday-wish,.birthday-celebrate,.birthday-feedback,.birthday-next');
  let letterIndex=0;
  targets.forEach(target=>{
    if(!target.hasAttribute('data-typing-html'))target.setAttribute('data-typing-html',target.innerHTML);
    target.innerHTML=target.getAttribute('data-typing-html');
    const original=target.textContent;
    target.setAttribute('aria-label',original);
    const walker=document.createTreeWalker(target,NodeFilter.SHOW_TEXT);
    const nodes=[];
    while(walker.nextNode())nodes.push(walker.currentNode);
    nodes.forEach(node=>{
      const fragment=document.createDocumentFragment();
      for(const character of node.textContent){
        if(/\s/.test(character)){
          fragment.appendChild(document.createTextNode(character));
          continue;
        }
        const span=document.createElement('span');
        span.className='typing-letter';
        span.textContent=character;
        span.style.setProperty('--type-delay',(letterIndex*34)+'ms');
        letterIndex++;
        fragment.appendChild(span);
      }
      node.replaceWith(fragment);
    });
  });
  hero.classList.remove('typing-ready');
  void hero.offsetWidth;
  if(run===birthdayTypingRun)hero.classList.add('typing-ready');
}
function typeLetterPage(){
  const page=document.querySelector('.page[data-page="1"]');
  const letter=page?.querySelector('.paper');
  if(!page||!letter)return;
  const run=++letterTypingRun;
  // Only the printed letter content is animated; all surrounding page UI stays still.
  const targets=letter.querySelectorAll('h3,p,.sign');
  let letterIndex=0;
  const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.classList.contains('reduce-motion');
  targets.forEach(target=>{
    if(!target.hasAttribute('data-typing-html'))target.setAttribute('data-typing-html',target.innerHTML);
    target.innerHTML=target.getAttribute('data-typing-html');
    target.setAttribute('aria-label',target.textContent);
    const walker=document.createTreeWalker(target,NodeFilter.SHOW_TEXT);
    const nodes=[];
    while(walker.nextNode())nodes.push(walker.currentNode);
    nodes.forEach(node=>{
      const fragment=document.createDocumentFragment();
      for(const character of node.textContent){
        if(/\\s/.test(character)){
          fragment.appendChild(document.createTextNode(character));
          continue;
        }
        const span=document.createElement('span');
        span.className='letter-typing-char';
        span.textContent=character;
        fragment.appendChild(span);
        if(!reduceMotion&&typeof span.animate==='function'){
          span.animate(
            [{opacity:0,transform:'translateY(.28em)',filter:'blur(2px)'},{opacity:1,transform:'translateY(0)',filter:'blur(0)'}],
            {duration:360,delay:letterIndex*26,easing:'cubic-bezier(.2,.75,.25,1)',fill:'both'}
          );
        }else{
          span.style.opacity='1';
        }
        letterIndex++;
      }
      node.replaceWith(fragment);
    });
  });
  page.classList.remove('typing-ready');
  void page.offsetWidth;
  if(run===letterTypingRun)page.classList.add('typing-ready');
}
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
  if(current===0)typeBirthdayWelcome();
  if(current===1)typeLetterPage();
  if(current===3)startGame();else stopGame();
  if(current===5)startHeartGame();else stopHeartGame();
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
  // Always require the visitor to enter the password after opening the intro.
  // A previously issued session cookie must not silently skip the visible password gate.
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
const balloonButtons=[...document.querySelectorAll('.balloon')];
let poppedBalloons=0;
let balloonStreak=0;
let balloonBonus=0;
let balloonPoints=0;
const balloonField=document.getElementById('balloons');
function updateBalloonHud(){
  document.getElementById('balloonScore').textContent=poppedBalloons+' / '+balloonButtons.length;
  document.getElementById('balloonCombo').textContent='×'+balloonStreak;
  document.getElementById('balloonBonus').textContent=balloonBonus;
  document.getElementById('balloonPoints').textContent=balloonPoints;
  document.getElementById('balloonProgress').style.width=(poppedBalloons/balloonButtons.length*100)+'%';
}
function burstConfetti(button){
  const fieldRect=balloonField.getBoundingClientRect();
  const rect=button.getBoundingClientRect();
  const x=rect.left-fieldRect.left+rect.width/2;
  const y=rect.top-fieldRect.top+rect.height/2;
  const symbols=['✦','✧','•','✿','♡','✴'];
  for(let i=0;i<22;i++){
    const bit=document.createElement('span');
    bit.className='balloon-confetti';
    bit.textContent=symbols[i%symbols.length];
    bit.style.left=x+'px';bit.style.top=y+'px';
    bit.style.setProperty('--dx',(Math.cos(i*Math.PI/11)*(48+Math.random()*58))+'px');
    bit.style.setProperty('--dy',(Math.sin(i*Math.PI/11)*(48+Math.random()*58))+'px');
    balloonField.appendChild(bit);
    setTimeout(()=>bit.remove(),900);
  }
}
function showBalloonCelebration(){
  const overlay=document.getElementById('balloonCelebration');
  const layer=document.getElementById('balloonFireworks');
  if(!overlay||!layer)return;
  layer.innerHTML='';
  document.getElementById('balloonFinalScore').textContent='FINAL SCORE · '+balloonPoints+' POINTS';
  overlay.hidden=false;
  for(let burst=0;burst<9;burst++){
    const center=document.createElement('span');
    center.className='firework-burst';
    center.style.left=(10+Math.random()*80)+'%';
    center.style.top=(10+Math.random()*72)+'%';
    center.style.setProperty('--burst-delay',(burst*150)+'ms');
    for(let spark=0;spark<22;spark++){
      const dot=document.createElement('i');
      dot.style.setProperty('--angle',(spark*(360/22))+'deg');
      dot.style.setProperty('--distance',(38+Math.random()*56)+'px');
      center.appendChild(dot);
    }
    layer.appendChild(center);
  }
}
function resetBalloonGame(){
  poppedBalloons=0;balloonStreak=0;balloonBonus=0;balloonPoints=0;
  balloonField.classList.remove('balloon-victory');
  document.getElementById('balloonCelebration').hidden=true;
  document.getElementById('balloonFireworks').innerHTML='';
  balloonButtons.forEach(button=>{button.classList.remove('popped');button.disabled=false;});
  document.getElementById('balloonText').textContent='🎀 The balloons are back! Build a combo and pop them all!';
  document.querySelector('.balloon-stage-note').textContent='✨ Find your rhythm — every third pop earns bonus points!';
  updateBalloonHud();
}
balloonButtons.forEach(button=>button.addEventListener('click',()=>{
  if(button.classList.contains('popped')||poppedBalloons===balloonButtons.length)return;
  button.classList.add('popped');
  button.disabled=true;
  poppedBalloons++;
  balloonStreak++;
  const points=Number(button.dataset.points||10);
  balloonPoints+=points;
  let comboMessage='';
  if(balloonStreak%3===0){
    balloonBonus+=25;
    balloonPoints+=25;
    comboMessage=' ✨ COMBO BONUS +25!';
  }
  updateBalloonHud();
  burstConfetti(button);
  document.querySelector('.balloon-stage-note').textContent='+'+points+' points'+comboMessage;
  document.getElementById('balloonText').textContent=button.dataset.compliment+' 💗'+comboMessage;
  if(poppedBalloons===balloonButtons.length){
    document.getElementById('balloonText').textContent='Every balloon has carried a little joy into the sky. You did it! 🎉';
    document.querySelector('.balloon-stage-note').textContent='🏆 ARCADE CHAMPION — all balloons popped!';
    balloonField.classList.add('balloon-victory');
    showBalloonCelebration();
  }
}));
document.getElementById('balloonReset').addEventListener('click',resetBalloonGame);
document.getElementById('balloonReplay').addEventListener('click',resetBalloonGame);
updateBalloonHud();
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
  const size=82+Math.random()*24;
  const x=8+Math.random()*84;
  rock.style.left=x+'%';
  rock.style.width=size+'px';
  rock.style.height=size+'px';
  rock.innerHTML='<span>✦</span><b class="rock-health">3</b>';
  gameWorld.appendChild(rock);
  rocks.push({el:rock,x:x/100,y:(-size-10)/gameHeight,size,originalSize:size,hp:3,speed:43+Math.random()*28,spin:(Math.random()-.5)*90});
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
const meteorWishes=[
  'May a lovely surprise find you today. ✨',
  'May your dreams keep finding new ways to bloom. 🌸',
  'May every little step bring you somewhere wonderful. 💗',
  'May your days be filled with laughter and bright moments. ☀️',
  'May you always find a reason to believe in yourself. ⭐',
  'May kindness and happiness follow you wherever you go. 🦋',
  'May something beautiful happen when you least expect it. 🌷',
  'May your heart feel light and your hopes feel close. 💫',
  'May today bring you a memory worth keeping. 🎀',
  'May you always have the courage to chase your brightest ideas. 🌈'
];
let meteorWishIndex=0;
function showCompliment(){
  const wish=meteorWishes[meteorWishIndex%meteorWishes.length];
  meteorWishIndex++;
  letterMessage.textContent=wish;
  complimentLetter.hidden=false;
  gameFlash.classList.remove('flash-hit');
  void gameFlash.offsetWidth;
  gameFlash.classList.add('flash-hit');
  frozenUntil=performance.now()+3000;
  gameStatus.textContent='METEOR BROKEN · A WISH FOR WAFA';
  let seconds=3;
  resumeCount.textContent='Back to the stars in 3…';
  const countdown=setInterval(()=>{
    seconds--;
    if(seconds>0)resumeCount.textContent='Back to the stars in '+seconds+'…';
    else{clearInterval(countdown);complimentLetter.hidden=true;if(gameRunning)gameStatus.textContent='AUTO FIRE READY · KEEP MOVING';}
  },1000);
}
function hitRock(rockIndex,bulletIndex){
  const rock=rocks[rockIndex];
  const bullet=bullets.splice(bulletIndex,1)[0];
  bullet.el.remove();
  rock.hp--;
  rock.size=rock.originalSize*(rock.hp/3);
  rock.el.style.width=rock.size+'px';
  rock.el.style.height=rock.size+'px';
  rock.el.style.left=rock.x*100+'%';
  rock.el.classList.remove('rock-hit');
  void rock.el.offsetWidth;
  rock.el.classList.add('rock-hit');
  const health=rock.el.querySelector('.rock-health');
  if(health)health.textContent=String(rock.hp);
  if(rock.hp>0){
    gameStatus.textContent='NICE HIT · METEOR SHRINKING · '+rock.hp+' LEFT';
    return;
  }
  rocks.splice(rockIndex,1);
  rock.el.classList.add('rock-burst');
  setTimeout(()=>rock.el.remove(),420);
  hits++;
  gameScore.textContent='METEORS '+hits;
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
    if(moveDirection){playerX=Math.max(7,Math.min(93,playerX+moveDirection*delta*58));setPlayerPosition();}
    spawnClock+=delta;
    fireClock+=delta;
    if(spawnClock>1.45){spawnClock=0;makeRock();}
    if(fireClock>.38){fireClock=0;fireBullet();}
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
  stopGame();hits=0;meteorWishIndex=0;playerX=50;setPlayerPosition();rocks.forEach(item=>item.el.remove());bullets.forEach(item=>item.el.remove());rocks=[];bullets=[];
  complimentLetter.hidden=true;frozenUntil=0;spawnClock=0;fireClock=0;gameScore.textContent='HITS 0';gameStatus.textContent='AUTO FIRE READY · MOVE TO AIM';startGame();
});
// Three Little Gifts: unwrap-once surprises with a shared progress reveal.
const giftCards=[...document.querySelectorAll('.gift-card')];
const giftProgressText=document.getElementById('giftProgressText');
const giftProgressBar=document.getElementById('giftProgressBar');
const giftCompleteNote=document.getElementById('giftCompleteNote');
function updateGiftProgress(){
  const opened=giftCards.filter(card=>card.classList.contains('opened')).length;
  if(giftProgressText)giftProgressText.textContent=opened+' / 3 OPENED';
  if(giftProgressBar)giftProgressBar.style.width=(opened/3*100)+'%';
  if(giftCompleteNote){
    giftCompleteNote.textContent=opened===3
      ?'THE GIFT VAULT IS COMPLETE ✨ All three little surprises are yours to keep. ♡'
      :opened===0?'Three gifts are waiting. Which one will you open first? ♡'
      :opened+' little surprise'+(opened===1?'':'s')+' opened — '+(3-opened)+' more '+((3-opened)===1?'to go':'to discover')+'! ✨';
    giftCompleteNote.classList.toggle('gift-all-opened',opened===3);
  }
}
function giftSparkBurst(card){
  const symbols=['✦','✧','♡','✳','⋆','✴'];
  for(let i=0;i<12;i++){
    const spark=document.createElement('i');
    spark.className='gift-spark';
    spark.textContent=symbols[i%symbols.length];
    spark.style.setProperty('--gift-angle',(i*30)+'deg');
    spark.style.setProperty('--gift-distance',(45+Math.random()*45)+'px');
    spark.style.setProperty('--gift-delay',(Math.random()*120)+'ms');
    card.appendChild(spark);
    setTimeout(()=>spark.remove(),950);
  }
}
giftCards.forEach(button=>button.addEventListener('click',()=>{
  if(button.classList.contains('opened')||button.classList.contains('opening'))return;
  button.classList.add('opening');
  button.setAttribute('aria-expanded','false');
  button.setAttribute('aria-label',(button.querySelector('b')?.textContent||'Gift')+' is being opened');
  const small=button.querySelector('small');
  if(small)small.textContent='Unwrapping your surprise…';
  const label=button.querySelector('.gift-open-label');
  if(label)label.textContent='A LITTLE MAGIC…';
  // The CSS timeline spins the box, then opens the lid and unfolds all four sides.
  window.setTimeout(()=>{
    button.classList.remove('opening');
    button.classList.add('opened');
    button.setAttribute('aria-expanded','true');
    button.setAttribute('aria-label',(button.querySelector('b')?.textContent||'Gift')+' opened');
    if(small)small.textContent='A wish just for you';
    if(label)label.textContent='WISH UNLOCKED ✨';
    giftSparkBurst(button);
    // 4D-style parallax: the gift responds to the viewer's finger or pointer.
giftCards.forEach(card=>{
  const art=card.querySelector('.gift-box-art');
  if(!art)return;
  const resetTilt=()=>{
    card.style.setProperty('--view-tilt-x','0deg');
    card.style.setProperty('--view-tilt-y','0deg');
    card.style.setProperty('--view-glint-x','50%');
    card.style.setProperty('--view-glint-y','50%');
  };
  card.addEventListener('pointermove',event=>{
    if(card.classList.contains('opening')||card.classList.contains('opened'))return;
    const rect=art.getBoundingClientRect();
    const x=Math.max(-1,Math.min(1,(event.clientX-rect.left)/rect.width-.5)*2);
    const y=Math.max(-1,Math.min(1,(event.clientY-rect.top)/rect.height-.5)*2);
    card.style.setProperty('--view-tilt-x',(-y*12)+'deg');
    card.style.setProperty('--view-tilt-y',(x*16)+'deg');
    card.style.setProperty('--view-glint-x',(50+x*35)+'%');
    card.style.setProperty('--view-glint-y',(50+y*35)+'%');
  });
  card.addEventListener('pointerleave',resetTilt);
  card.addEventListener('pointerup',()=>{if(!card.classList.contains('opening'))resetTilt();});
});
updateGiftProgress();
  },5000);
}));
updateGiftProgress();

// Heart Catcher: falling hearts, pointer-drag basket, combo scoring and milestone notes.
const heartWorld=document.getElementById('heartGameWorld');
const heartBasket=document.getElementById('heartBasket');
const heartScoreEl=document.getElementById('heartScore');
const heartComboEl=document.getElementById('heartCombo');
const heartLivesEl=document.getElementById('heartLives');
const heartStatus=document.getElementById('heartGameStatus');
const heartMilestone=document.getElementById('heartMilestone');
const milestoneMessage=document.getElementById('milestoneMessage');
const milestoneCountdown=document.getElementById('milestoneCountdown');
const heartCompliments=[
  'Your kindness is a quiet kind of magic. Keep sharing it with the world.',
  'You deserve days filled with peaceful moments and reasons to smile.',
  'Your ideas, hopes and dreams are worth giving a chance.',
  'You have your own beautiful way of making ordinary moments memorable.',
  'Keep growing at your own pace. There is no need to rush your story.',
  'You deserve the same care and encouragement you give to others.'
];
let heartGameActive=false,heartFrame=0,heartLast=0,heartSpawn=0,heartScore=0,heartCombo=0,heartLives=5,heartPlayerX=.5,heartDirection=0,heartDrops=[],heartSpawned=0,heartMilestoneTimer=0,heartMilestoneUntil=0,heartPointerDown=false;
const heartMilestonesShown=new Set();
function positionBasket(){heartBasket.style.left=(heartPlayerX*100)+'%';}
function spawnFallingHeart(){
  const golden=(heartSpawned+1)%8===0;
  const size=golden?34:24+Math.random()*15;
  const el=document.createElement('span');
  el.className='falling-heart'+(golden?' golden-heart':'');
  el.textContent=golden?'♥':['♥','♡','💗'][Math.floor(Math.random()*3)];
  el.style.fontSize=size+'px';
  heartWorld.appendChild(el);
  heartDrops.push({el,x:22+Math.random()*(heartWorld.clientWidth-44),y:-40,size,speed:62+Math.random()*42,golden});
  heartSpawned++;
}
function updateHeartHud(){
  heartScoreEl.textContent=heartScore;
  heartComboEl.textContent='×'+heartCombo;
  heartLivesEl.textContent='♥ '.repeat(heartLives).trim()||'0';
}
function showHeartMilestone(){
  const msg=heartCompliments[Math.floor((heartScore/10-1)%heartCompliments.length)];
  milestoneMessage.textContent=msg;
  heartMilestone.hidden=false;
  heartMilestoneUntil=performance.now()+3000;
  let seconds=3;
  milestoneCountdown.textContent='Back to the game in 3…';
  clearInterval(heartMilestoneTimer);
  heartMilestoneTimer=setInterval(()=>{
    seconds--;
    if(seconds>0)milestoneCountdown.textContent='Back to the game in '+seconds+'…';
    else{clearInterval(heartMilestoneTimer);heartMilestone.hidden=true;if(heartGameActive)heartStatus.textContent='KEEP CATCHING · YOU ARE DOING GREAT';}
  },1000);
  heartStatus.textContent='MILESTONE UNLOCKED · A NOTE FOR WAFA';
}
function catchFallingHeart(index){
  const heart=heartDrops.splice(index,1)[0];
  heart.el.classList.add('heart-caught');
  setTimeout(()=>heart.el.remove(),300);
  heartCombo++;
  heartScore+=heart.golden?5:1;
  updateHeartHud();
  heartStatus.textContent=heart.golden?'GOLDEN HEART! +5 POINTS ✨':'NICE CATCH! COMBO ×'+heartCombo;
  if([10,25,50].includes(heartScore)||([10,25,50].some(n=>heartScore>n&&heartScore-heartCombo<n))){
    showHeartMilestone();
  }
}
function moveHeartBasketTo(clientX){
  const rect=heartWorld.getBoundingClientRect();
  heartPlayerX=Math.max(.09,Math.min(.91,(clientX-rect.left)/rect.width));
  positionBasket();
}
function heartGameLoop(now){
  if(!heartGameActive)return;
  if(!heartWorld.isConnected||!heartWorld.closest('.page').classList.contains('active')){stopHeartGame();return;}
  const dt=Math.min((now-heartLast)/1000,.04);heartLast=now;
  const width=heartWorld.clientWidth,height=heartWorld.clientHeight;
  const paused=now<heartMilestoneUntil;
  if(!paused){
    if(heartDirection){heartPlayerX=Math.max(.09,Math.min(.91,heartPlayerX+heartDirection*dt*.72));positionBasket();}
    heartSpawn+=dt;
    if(heartSpawn>1.02){heartSpawn=0;spawnFallingHeart();}
    const basketCenter=heartPlayerX*width,basketY=height-48;
    for(let i=heartDrops.length-1;i>=0;i--){
      const heart=heartDrops[i];heart.y+=heart.speed*dt;
      heart.el.style.left=heart.x+'px';heart.el.style.top=heart.y+'px';
      heart.el.style.transform='translate(-50%,-50%) rotate('+(Math.sin(now/240+i)*12)+'deg)';
      if(heart.y>=basketY-5&&heart.y<=basketY+22&&Math.abs(heart.x-basketCenter)<76){catchFallingHeart(i);continue;}
      if(heart.y>height+28){heart.el.remove();heartDrops.splice(i,1);heartCombo=0;heartLives=Math.max(0,heartLives-1);updateHeartHud();
        if(heartLives===0){heartStatus.textContent='GENTLE RESET · YOU CAN KEEP PLAYING!';heartLives=5;heartCombo=0;updateHeartHud();heartStatus.textContent='NO WORRIES — FIVE MORE CHANCES! 💗';}
      }
    }
  }
  heartFrame=requestAnimationFrame(heartGameLoop);
}
function startHeartGame(){
  if(heartGameActive)return;
  heartGameActive=true;heartLast=performance.now();heartStatus.textContent='CATCH THE HEARTS · GOLDEN ONES ARE RARE';
  heartFrame=requestAnimationFrame(heartGameLoop);
}
function stopHeartGame(){
  heartGameActive=false;cancelAnimationFrame(heartFrame);heartDirection=0;heartPointerDown=false;
}
function resetHeartGame(){
  stopHeartGame();clearInterval(heartMilestoneTimer);heartMilestone.hidden=true;heartMilestoneUntil=0;
  heartDrops.forEach(h=>h.el.remove());heartDrops=[];heartScore=0;heartCombo=0;heartLives=3;heartSpawn=0;heartSpawned=0;heartMilestonesShown.clear();heartPlayerX=.5;positionBasket();updateHeartHud();startHeartGame();
}
function bindHeartMove(id,direction){
  const button=document.getElementById(id);
  button.addEventListener('pointerdown',event=>{event.preventDefault();heartDirection=direction;button.setPointerCapture(event.pointerId);heartPlayerX=Math.max(.09,Math.min(.91,heartPlayerX+direction*.08));positionBasket();});
  ['pointerup','pointercancel','lostpointercapture'].forEach(type=>button.addEventListener(type,()=>{if(heartDirection===direction)heartDirection=0;}));
}
bindHeartMove('heartLeft',-1);bindHeartMove('heartRight',1);
window.addEventListener('keydown',event=>{if(current!==5)return;if(event.key==='ArrowLeft'||event.key.toLowerCase()==='a'){event.preventDefault();heartDirection=-1;}if(event.key==='ArrowRight'||event.key.toLowerCase()==='d'){event.preventDefault();heartDirection=1;}});
window.addEventListener('keyup',event=>{if(['ArrowLeft','ArrowRight','a','d'].includes(event.key))heartDirection=0;});
heartWorld.addEventListener('pointerdown',event=>{heartPointerDown=true;moveHeartBasketTo(event.clientX);});
heartWorld.addEventListener('pointermove',event=>{if(heartPointerDown)moveHeartBasketTo(event.clientX);});
['pointerup','pointercancel','pointerleave'].forEach(type=>heartWorld.addEventListener(type,()=>{heartPointerDown=false;}));
document.getElementById('heartRestart').addEventListener('click',resetHeartGame);
document.getElementById('nextReason').addEventListener('click',()=>{
  const list=["Your curiosity makes the world feel bigger.","You notice little details others might miss.","Your laugh can turn a regular moment into a memory.","You have ideas that are uniquely yours.","You keep learning, even when something feels new.","Your kindness can make someone feel welcome.","You bring your own colour into every room.","You deserve time to rest and recharge.","You can make simple things feel special.","Your perspective matters.","You have the courage to try again.","You are allowed to take things at your own pace.","You can find beauty in unexpected places.","Your creativity deserves space to grow.","You make memories in your own special way.","You have a voice worth hearing.","You can be proud of small steps.","You deserve friends who cheer you on.","Your hopes are worth taking seriously.","You make the world a little more interesting.","You are more than one difficult day.","You can learn something from every chapter.","Your enthusiasm is contagious.","You deserve to feel appreciated.","You have your own kind of sparkle.","You can choose a fresh start.","Your questions help you discover new things.","You bring warmth to ordinary conversations.","You are allowed to be a work in progress.","You can turn ideas into something real.","You deserve peaceful mornings.","Your determination can take you far.","You have so many stories still to write.","You can make someone feel included.","Your individuality is worth celebrating.","You are allowed to say no when you need to.","Your future has room for wonderful surprises.","You deserve encouragement, especially from yourself.","You can find strength in asking for help.","Your small wins count.","You make thoughtful moments matter.","You can grow without comparing your journey.","Your imagination has no tiny limits.","You deserve laughter that feels effortless.","You can make a difference in quiet ways.","Your patience can become a superpower.","You bring a fresh point of view.","You are worthy of respect on every kind of day.","You can be both brave and gentle.","You deserve to be celebrated just as you are.","You can turn a page whenever you are ready.","Your dreams can evolve with you.","You have the ability to surprise yourself.","You can make room for joy today.","Your effort matters, even when unseen.","You deserve people who listen.","You can create traditions that feel like you.","Your presence can be reassuring.","You can learn at your own rhythm.","Your next chapter is still unwritten.","You deserve moments of calm.","You have a lot left to discover.","Your kindness can travel further than you know.","You can make ordinary days memorable.","Your ideas deserve a chance.","You are allowed to change your mind.","You can celebrate someone else and still shine.","You deserve honest and gentle words.","You can find a little magic in the everyday.","Your interests make life richer.","You can keep going one step at a time.","You deserve to feel safe being yourself.","Your perspective can open new doors.","You have the power to make thoughtful choices.","Your future self will thank you for trying.","You can bring hope into a hard moment.","You deserve a break without guilt.","Your talents can grow with practice.","You can make something beautiful from an idea.","Your story belongs to you.","You can be proud of how far you have come.","You deserve a day that feels like sunshine.","Your smile is worth sharing when it comes naturally.","You can keep your sense of wonder.","Your goals are worth taking one step toward.","You deserve supportive people around you.","You can find joy in small discoveries.","Your honesty is valuable.","You can be gentle with yourself while growing.","Your dreams deserve a little space.","You make this world more colourful by being yourself.","You deserve kindness in every season.","You can always begin with one small step.","There are still countless lovely moments ahead.","You are worth celebrating today and every day.","You deserve to feel hopeful about what comes next.","You can make a little corner of the world feel brighter.","Your journey is meaningful even when it looks different from others.","You are allowed to enjoy the moment you are in.","And most of all, because being yourself is already a lovely reason."];
  const count=Number(document.getElementById('reasonNumber').dataset.count||0);
  if(count>=100){document.getElementById('reasonCard').textContent='And reason number 100: simply because you are you. Keep that close. ♡';return;}
  const next=count+1;
  document.getElementById('reasonNumber').innerHTML=String(next).padStart(2,'0')+' <span>/ 100</span>';
  document.getElementById('reasonNumber').dataset.count=String(next);
  document.getElementById('reasonCard').textContent=list[(next-1)%list.length];
  document.getElementById('reasonProgress').style.width=next+'%';
  document.getElementById('nextReason').textContent=next===100?'You found all 100 ♡':'Reveal a reason ♡';
});
const wishes=['May today bring you one lovely surprise.','May you feel proud of a little thing you do today.','May you find time for something that makes you happy.','May a kind word find its way to you.','May your plans unfold at a pace that feels right.','May you discover something that makes you curious.','May you get a peaceful moment just for yourself.','May you remember how much you have already learned.','May laughter find you in an unexpected moment.','May tomorrow bring a fresh reason to hope.'];
let wishIndex=0;
document.getElementById('drawWish').addEventListener('click',()=>{
  const wish=wishes[wishIndex%wishes.length];wishIndex++;
  document.getElementById('wishNote').textContent=wish;
  document.getElementById('wishCount').textContent=(wishes.length-wishIndex%wishes.length)+' little wishes left in this round';
});
const gardenFlowers=['🌷','🌼','🌸','🌺','🪻','🌻','🌹','🪷'];
const garden=document.getElementById('flowerGarden');
function updateGardenCount(){
  const sprouts=garden.querySelectorAll('.planted-flower').length;
  const blooms=garden.querySelectorAll('.planted-flower.bloomed').length;
  document.getElementById('gardenCount').textContent=blooms+' blooming · '+(sprouts-blooms)+' growing';
}
document.getElementById('plantFlower').addEventListener('click',()=>{
  const hint=garden.querySelector('.garden-hint');if(hint)hint.remove();
  const flower=document.createElement('span');flower.className='planted-flower garden-sprout';
  flower.innerHTML='<i class="flower-stem"></i><b>🌱</b><i class="flower-leaf"></i>';
  flower.style.left=(5+Math.random()*86)+'%';flower.style.bottom=(12+Math.random()*35)+'%';
  flower.style.setProperty('--flower-delay',(Math.random()*.25)+'s');
  flower.style.setProperty('--flower-size',(27+Math.random()*15)+'px');
  garden.appendChild(flower);garden.classList.add('garden-awake');
  updateGardenCount();
  document.getElementById('gardenMood').textContent='A tiny seed is resting in the soil. Give it some water! 💧';
});
document.getElementById('waterGarden').addEventListener('click',()=>{
  const waiting=[...garden.querySelectorAll('.planted-flower:not(.bloomed)')];
  if(!waiting.length){
    document.getElementById('gardenMood').textContent='Plant a seed first — then give it a drink! 🌱';
    garden.classList.add('garden-watered');setTimeout(()=>garden.classList.remove('garden-watered'),900);return;
  }
  waiting.forEach((flower,index)=>{
    flower.classList.add('bloomed');
    flower.querySelector('b').textContent=gardenFlowers[Math.floor(Math.random()*gardenFlowers.length)];
    flower.style.setProperty('--bloom-delay',(index*.12)+'s');
  });
  for(let i=0;i<12;i++){
    const drop=document.createElement('i');drop.className='garden-water-drop';
    drop.style.left=(8+Math.random()*84)+'%';drop.style.top=(12+Math.random()*48)+'%';
    drop.style.setProperty('--drop-delay',(Math.random()*.35)+'s');garden.appendChild(drop);
    setTimeout(()=>drop.remove(),1150);
  }
  garden.classList.add('garden-watered');setTimeout(()=>garden.classList.remove('garden-watered'),1000);
  updateGardenCount();
  const blooms=garden.querySelectorAll('.planted-flower.bloomed').length;
  document.getElementById('gardenMood').textContent=blooms>=12?'A flourishing meadow, full of colour! 🌸':blooms>=5?'Look at your lovely little garden! ✨':'Your seeds are waking up and blooming! 🌷';
});
document.getElementById('gardenButterflies').addEventListener('click',()=>{
  for(let i=0;i<6;i++){
    const butterfly=document.createElement('span');butterfly.className='garden-butterfly';butterfly.textContent='🦋';
    butterfly.style.left=(5+i*15+Math.random()*7)+'%';butterfly.style.top=(18+Math.random()*42)+'%';
    butterfly.style.setProperty('--flight-delay',(i*.32)+'s');garden.appendChild(butterfly);
    setTimeout(()=>butterfly.remove(),6500);
  }
  document.getElementById('gardenMood').textContent='Butterflies are fluttering through your meadow! 🦋';
});

/* Interactive birthday cake studio */
let candlesLit=false;
const cakeStage=document.getElementById('cakeStage');
const cakeMessage=document.getElementById('cakeMessage');
function cakeSparkle(){
  cakeStage.classList.remove('cake-sparkle');void cakeStage.offsetWidth;cakeStage.classList.add('cake-sparkle');
  const layer=document.getElementById('cakeConfetti');
  for(let i=0;i<22;i++){
    const bit=document.createElement('i');bit.textContent=['✦','♡','✧','•'][i%4];
    bit.style.left=(8+Math.random()*84)+'%';bit.style.top=(25+Math.random()*45)+'%';
    bit.style.setProperty('--confetti-delay',(Math.random()*.35)+'s');layer.appendChild(bit);
    setTimeout(()=>bit.remove(),1500);
  }
}
document.querySelectorAll('.cake-swatch').forEach(swatch=>swatch.addEventListener('click',()=>{
  cakeStage.dataset.frosting=swatch.dataset.frosting;
  document.querySelectorAll('.cake-swatch').forEach(item=>{const active=item===swatch;item.classList.toggle('selected',active);item.setAttribute('aria-pressed',String(active));});
  cakeMessage.textContent='Fresh frosting, freshly whipped! Your cake is getting beautiful. ♡';cakeSparkle();
}));
document.querySelectorAll('.cake-decor-options button[data-decor]').forEach(button=>button.addEventListener('click',()=>{
  document.getElementById('cakeDecoration').textContent=button.dataset.decor;
  cakeMessage.textContent='A little handmade detail makes it extra special! ✨';cakeSparkle();
}));
document.querySelectorAll('.topper-options button').forEach(button=>button.addEventListener('click',()=>{
  document.getElementById('cakeTopper').textContent=button.dataset.topper;
  cakeMessage.textContent='The perfect topper for Wafa’s celebration! 👑';cakeSparkle();
}));
document.getElementById('addSprinkles').addEventListener('click',()=>{
  const layer=document.getElementById('cakeSprinkles');layer.innerHTML='';
  const colours=['#fff','#ffe36e','#f28fbd','#9be3d0','#a9a1f5','#ffad75'];
  for(let i=0;i<46;i++){
    const sprinkle=document.createElement('i');sprinkle.style.left=(4+Math.random()*92)+'%';sprinkle.style.top=(8+Math.random()*80)+'%';
    sprinkle.style.background=colours[i%colours.length];sprinkle.style.setProperty('--sprinkle-tilt',(Math.random()*130-65)+'deg');layer.appendChild(sprinkle);
  }
  cakeMessage.textContent='Rainbow sprinkles everywhere! The sweetest finishing touch. 🌈';cakeSparkle();
});
document.getElementById('surpriseCake').addEventListener('click',()=>{
  const colours=['pink','lavender','peach','mint','blue','choco'];const toppers=['♡','👑','🦋','🌙'];
  cakeStage.dataset.frosting=colours[Math.floor(Math.random()*colours.length)];
  document.getElementById('cakeTopper').textContent=toppers[Math.floor(Math.random()*toppers.length)];
  document.getElementById('cakeDecoration').textContent=['✿　♡　✿','🍓　✦　🍓','🦋　✧　🦋','💎　♡　💎'][Math.floor(Math.random()*4)];
  document.querySelectorAll('.cake-swatch').forEach(item=>{const active=item.dataset.frosting===cakeStage.dataset.frosting;item.classList.toggle('selected',active);item.setAttribute('aria-pressed',String(active));});
  cakeMessage.textContent='Ta-da! A one-of-a-kind birthday cake design! 🎀';cakeSparkle();
});
document.getElementById('lightCandles').addEventListener('click',()=>{
  candlesLit=true;cakeStage.classList.add('candles-lit');cakeStage.classList.remove('candles-out');
  cakeMessage.textContent='The candle flames are dancing! Make a little birthday wish, Wafa. ✨';cakeSparkle();
});
document.getElementById('blowCandles').addEventListener('click',()=>{
  if(!candlesLit){cakeMessage.textContent='Light the candles first, then blow them out! ♡';return;}
  candlesLit=false;cakeStage.classList.remove('candles-lit');cakeStage.classList.add('candles-out','cake-sparkle');
  cakeMessage.textContent='Wish made! May your year be filled with lovely surprises. 💗';
});
document.getElementById('starMap').querySelectorAll('.message-star').forEach(star=>star.addEventListener('click',()=>{
  document.getElementById('starMessage').textContent=star.dataset.message;star.classList.add('star-chosen');
}));

/* Photo gallery slideshow, captions and swipe navigation */
const photoViewer=document.getElementById('photoViewer');
const photoViewerImage=document.getElementById('photoViewerImage');
const photoViewerParagraph=document.getElementById('photoViewerParagraph');
const photoViewerCount=document.getElementById('photoViewerCount');
const galleryButtons=[...document.querySelectorAll('.gallery-photo')];
const galleryCaptions=[
  "A photograph can hold a whole little feeling. This one is here as a reminder that ordinary moments can become the ones we are happiest to look back on. ♡",
  "Some pictures do not need a big explanation. They simply deserve a place where they can be revisited whenever a little smile is needed.",
  "A tiny pause in the middle of a busy day: look back, enjoy the moment, and remember that there is always something lovely worth appreciating.",
  "Every picture adds its own colour to this little collection. I hope this one brings a calm, happy feeling whenever you see it.",
  "Not every special moment needs a perfect caption. Sometimes keeping the picture safe and giving it a little space is more than enough.",
  "Here is another page in this small collection of moments. May it remind you to notice the good things, even the simple ones.",
  "A snapshot is a little time-capsule. Whenever you return to it, you can pause for a second and enjoy the feeling of that moment again.",
  "This gallery is made of little pieces, not grand stories. Each photo has a place here because it belongs to a collection worth keeping.",
  "A gentle reminder to celebrate the small things: a good day, a quiet moment, a new memory, or simply being yourself.",
  "Some moments are best kept just as they are. No extra words can improve them; this little paragraph is only here to say they matter.",
  "One more picture, one more reason to slow down and appreciate the present. I hope it makes this page feel a little brighter.",
  "A memory does not have to be loud to be meaningful. Sometimes a simple photograph is enough to make a day feel special.",
  "This is a little corner of the website made for looking back without rushing. Take your time with every photo and enjoy the collection.",
  "A lovely collection is built one small moment at a time. This picture is another little piece of that collection.",
  "Whenever life feels busy, let this be a reminder to pause, breathe, and make room for the moments that bring you happiness.",
  "Every photo has a different feeling, and that is what makes looking through them special. I hope this one adds a little joy to your day.",
  "A small reminder that you deserve days filled with kindness, laughter, peaceful moments, and things that make you feel proud.",
  "Keep this moment in the gallery and carry the good feeling into whatever comes next. There are always new memories waiting to be made.",
  "And here is the last photo in this little set. Thank you for taking the time to explore every page of this collection. ♡"
];
let activeGalleryIndex=0;
function showGalleryPhoto(index){
  if(!galleryButtons.length)return;
  activeGalleryIndex=(index+galleryButtons.length)%galleryButtons.length;
  const button=galleryButtons[activeGalleryIndex];
  photoViewerImage.src=button.dataset.photo;
  photoViewerImage.alt='Gallery photo '+(activeGalleryIndex+1);
  photoViewerParagraph.textContent=galleryCaptions[activeGalleryIndex]||"A little moment worth keeping. ♡";
  photoViewerCount.textContent=String(activeGalleryIndex+1).padStart(2,'0')+' / '+String(galleryButtons.length).padStart(2,'0');
}
galleryButtons.forEach((button,index)=>button.addEventListener('click',()=>{
  showGalleryPhoto(index);
  if(typeof photoViewer.showModal==='function')photoViewer.showModal();
  else photoViewer.setAttribute('open','');
}));
document.getElementById('photoViewerPrev').addEventListener('click',()=>showGalleryPhoto(activeGalleryIndex-1));
document.getElementById('photoViewerNext').addEventListener('click',()=>showGalleryPhoto(activeGalleryIndex+1));
function closePhotoViewer(){
  if(typeof photoViewer.close==='function')photoViewer.close();
  else photoViewer.removeAttribute('open');
}
document.getElementById('photoViewerClose').addEventListener('click',closePhotoViewer);
photoViewer.addEventListener('click',event=>{if(event.target===photoViewer)closePhotoViewer();});
let galleryTouchStartX=0;
photoViewer.addEventListener('touchstart',event=>{galleryTouchStartX=event.changedTouches[0].screenX;},{passive:true});
photoViewer.addEventListener('touchend',event=>{
  const delta=event.changedTouches[0].screenX-galleryTouchStartX;
  if(Math.abs(delta)>45)showGalleryPhoto(activeGalleryIndex+(delta<0?1:-1));
},{passive:true});
document.addEventListener('keydown',event=>{
  if(!photoViewer.open)return;
  if(event.key==='ArrowRight')showGalleryPhoto(activeGalleryIndex+1);
  if(event.key==='ArrowLeft')showGalleryPhoto(activeGalleryIndex-1);
});

/* Birthday welcome celebration interaction */
document.getElementById('birthdayCelebrate')?.addEventListener('click',()=>{
  const page=document.querySelector('.birthday-hero');
  const feedback=document.getElementById('birthdayFeedback');
  page.classList.remove('celebrating');void page.offsetWidth;page.classList.add('celebrating');
  feedback.textContent='Make a wish, Wafa — may this year bring bright and beautiful things. ✨';
  const symbols=['✦','✧','♡','✿','•','✨'];
  for(let i=0;i<34;i++){
    const bit=document.createElement('span');bit.className='birthday-confetti';bit.textContent=symbols[i%symbols.length];
    bit.style.setProperty('--dx',(Math.random()*360-180)+'px');
    bit.style.setProperty('--dy',(Math.random()*-260-45)+'px');
    bit.style.left=(50+Math.random()*24-12)+'%';bit.style.top=(42+Math.random()*18-9)+'%';
    page.appendChild(bit);setTimeout(()=>bit.remove(),1900);
  }
  setTimeout(()=>page.classList.remove('celebrating'),1500);
});
