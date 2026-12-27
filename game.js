const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const W=1200,H=720;
let running=false,paused=false,ended=false,last=0,timeLeft=120,scoreA=0,scoreB=0;
const keys={};
const mouse={x:600,y:360,down:false};
const obstacles=[
 {x:220,y:155,w:210,h:42,t:'wall'}, {x:770,y:155,w:210,h:42,t:'wall'},
 {x:220,y:523,w:210,h:42,t:'wall'}, {x:770,y:523,w:210,h:42,t:'wall'},
 {x:550,y:235,w:100,h:250,t:'wall'},
 {x:80,y:310,w:72,h:72,t:'crate'}, {x:1048,y:310,w:72,h:72,t:'crate'},
 {x:390,y:340,w:58,h:58,t:'crate'}, {x:752,y:340,w:58,h:58,t:'crate'}
];
let player,enemy,bullets,particles,clouds;
function tank(x,y,color){return{x,y,angle:0,turret:0,r:27,health:100,color,cooldown:0,hitFlash:0,track:[]}}
function reset(){
 player=tank(170,360,'green'); enemy=tank(1030,360,'red'); bullets=[];particles=[];clouds=[];
 timeLeft=120;scoreA=0;scoreB=0;updateScore();
 for(let i=0;i<35;i++) clouds.push({x:Math.random()*W,y:Math.random()*H,r:20+Math.random()*80,a:.02+Math.random()*.035});
}
reset();

function updateScore(){document.getElementById('playerScore').textContent=scoreA;document.getElementById('enemyScore').textContent=scoreB}
function rectCollide(x,y,r,o){return x+r>o.x&&x-r<o.x+o.w&&y+r>o.y&&y-r<o.y+o.h}
function canMove(t,nx,ny){
 if(nx-t.r<25||nx+t.r>W-25||ny-t.r<25||ny+t.r>H-25)return false;
 return !obstacles.some(o=>rectCollide(nx,ny,t.r-4,o));
}
function moveTank(t,dx,dy){
 if(canMove(t,t.x+dx,t.y))t.x+=dx;
 if(canMove(t,t.x,t.y+dy))t.y+=dy;
}
function shoot(t,angle,who){
 if(t.cooldown>0)return;
 const speed=540;
 bullets.push({x:t.x+Math.cos(angle)*36,y:t.y+Math.sin(angle)*36,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:1.8,who,r:5});
 t.cooldown=.55;
 burst(t.x+Math.cos(angle)*40,t.y+Math.sin(angle)*40,'#e9c868',5);
}
function burst(x,y,color,n){for(let i=0;i<n;i++){let a=Math.random()*Math.PI*2,s=Math.random()*100+30;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.5+Math.random()*0.35,color,size:3+Math.random()*5})}}
function update(dt){
 if(!running||paused||ended)return;
 timeLeft-=dt;if(timeLeft<=0){finish(scoreA>=scoreB)}
 let dx=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0);
 let dy=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0);
 if(dx||dy){let l=Math.hypot(dx,dy);dx/=l;dy/=l;moveTank(player,dx*210*dt,dy*210*dt);player.angle=Math.atan2(dy,dx)}
 player.turret=Math.atan2(mouse.y-player.y,mouse.x-player.x);
 if(mouse.down)shoot(player,player.turret,'player');

 let ex=player.x-enemy.x,ey=player.y-enemy.y,dist=Math.hypot(ex,ey);enemy.turret=Math.atan2(ey,ex);
 let approach=.55;let side=Math.sin(performance.now()/900)*.7;
 let mx=(ex/dist)*approach+(-ey/dist)*side,my=(ey/dist)*approach+(ex/dist)*side;
 if(dist<260){mx-=ex/dist*.55;my-=ey/dist*.55}
 moveTank(enemy,mx*145*dt,my*145*dt); if(dist<650&&dist>120)shoot(enemy,enemy.turret,'enemy');

 player.cooldown=Math.max(0,player.cooldown-dt);enemy.cooldown=Math.max(0,enemy.cooldown-dt);
 player.hitFlash=Math.max(0,player.hitFlash-dt);enemy.hitFlash=Math.max(0,enemy.hitFlash-dt);
 for(let i=bullets.length-1;i>=0;i--){let b=bullets[i];b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;
   let hit=false;
   if(b.x<20||b.x>W-20||b.y<20||b.y>H-20)hit=true;
   for(const o of obstacles)if(b.x>o.x&&b.x<o.x+o.w&&b.y>o.y&&b.y<o.y+o.h)hit=true;
   const target=b.who==='player'?enemy:player;
   if(Math.hypot(b.x-target.x,b.y-target.y)<target.r){target.health-=34;target.hitFlash=.12;burst(b.x,b.y,'#ffad48',12);hit=true;
     if(target.health<=0){if(target===enemy){scoreA++;updateScore();enemy=tank(1030,360,'red')}else{scoreB++;updateScore();player=tank(170,360,'green')}updateScore();if(scoreA>=3||scoreB>=3)finish(scoreA>scoreB)}
   }
   if(hit||b.life<=0)bullets.splice(i,1);
 }
 for(let i=particles.length-1;i>=0;i--){let p=particles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.96;p.vy*=.96;p.life-=dt;if(p.life<=0)particles.splice(i,1)}
}
function finish(win){ended=true;running=false;document.getElementById('endOverlay').classList.remove('hidden');document.getElementById('endTitle').textContent=win?'VICTORY':'DEFEAT';document.getElementById('endEyebrow').textContent=win?'MISSION COMPLETE':'MISSION FAILED'}

function drawTank(t,enemySide=false){
 ctx.save();ctx.translate(t.x,t.y);ctx.rotate(t.angle);
 ctx.fillStyle='rgba(0,0,0,.32)';ctx.fillRect(-28,-22,56,44);
 ctx.fillStyle=t.hitFlash>0?'#fff4a8':(enemySide?'#9b4a32':'#596e43');ctx.fillRect(-24,-25,48,50);
 ctx.fillStyle='#2c3326';ctx.fillRect(-30,-29,10,58);ctx.fillRect(20,-29,10,58);
 ctx.fillStyle='#6a6e58';for(let i=-22;i<23;i+=12){ctx.fillRect(-27,i,4,7);ctx.fillRect(23,i,4,7)}
 ctx.strokeStyle='#25291f';ctx.lineWidth=2;ctx.strokeRect(-24,-25,48,50);ctx.restore();
 ctx.save();ctx.translate(t.x,t.y);ctx.rotate(t.turret);
 ctx.fillStyle=t.hitFlash>0?'#fff4a8':(enemySide?'#b85d3b':'#728056');ctx.beginPath();ctx.arc(0,0,17,0,Math.PI*2);ctx.fill();ctx.fillStyle='#34382d';ctx.fillRect(4,-5,40,10);ctx.fillStyle='#1d211b';ctx.fillRect(38,-3,12,6);ctx.restore();
 ctx.strokeStyle='#25291f';ctx.lineWidth=2;ctx.beginPath();ctx.arc(t.x,t.y,17,0,Math.PI*2);ctx.stroke();
}
function draw(){
 ctx.clearRect(0,0,W,H);
 let grd=ctx.createLinearGradient(0,0,W,H);grd.addColorStop(0,'#85835f');grd.addColorStop(.5,'#777956');grd.addColorStop(1,'#686d50');ctx.fillStyle=grd;ctx.fillRect(0,0,W,H);
 ctx.globalAlpha=.12;ctx.fillStyle='#17190f';for(let y=0;y<H;y+=32)for(let x=(y/32%2)*16;x<W;x+=32){ctx.beginPath();ctx.arc(x,y,1.4,0,7);ctx.fill()}ctx.globalAlpha=1;
 ctx.strokeStyle='rgba(52,56,39,.32)';ctx.lineWidth=2;
 for(let x=0;x<W;x+=100){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()}for(let y=0;y<H;y+=100){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
 for(const c of clouds){ctx.fillStyle=`rgba(40,42,30,${c.a})`;ctx.beginPath();ctx.ellipse(c.x,c.y,c.r*1.5,c.r*.5,0,0,7);ctx.fill()}
 ctx.fillStyle='rgba(24,28,18,.22)';ctx.fillRect(22,22,W-44,H-44);
 for(const o of obstacles){ctx.fillStyle=o.t==='crate'?'#8a7a50':'#666d4f';ctx.fillRect(o.x,o.y,o.w,o.h);ctx.strokeStyle='#454936';ctx.lineWidth=4;ctx.strokeRect(o.x,o.y,o.w,o.h);ctx.fillStyle='rgba(220,210,160,.12)';ctx.fillRect(o.x+5,o.y+5,o.w-10,8);if(o.t==='crate'){ctx.strokeStyle='#554d35';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(o.x,o.y);ctx.lineTo(o.x+o.w,o.y+o.h);ctx.moveTo(o.x+o.w,o.y);ctx.lineTo(o.x,o.y+o.h);ctx.stroke()}}
 for(const b of bullets){ctx.fillStyle='#ffe39a';ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,7);ctx.fill();ctx.fillStyle='rgba(255,180,70,.25)';ctx.beginPath();ctx.arc(b.x-b.vx*.035,b.y-b.vy*.035,9,0,7);ctx.fill()}
 for(const p of particles){ctx.globalAlpha=Math.max(0,p.life*1.5);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,p.size,p.size)}ctx.globalAlpha=1;
 drawTank(enemy,true);drawTank(player,false);
 drawHealth(player,170,40,'YOU', '#75a45d');drawHealth(enemy,1030,40,'ENEMY','#c26143');
}
function drawHealth(t,x,y,label,color){ctx.fillStyle='rgba(18,21,14,.75)';ctx.fillRect(x-55,y-15,110,30);ctx.fillStyle='#30342a';ctx.fillRect(x-48,y+5,96,5);ctx.fillStyle=color;ctx.fillRect(x-48,y+5,96*Math.max(0,t.health)/100,5);ctx.fillStyle='#ddd';ctx.font='700 11px Barlow Condensed';ctx.textAlign='center';ctx.fillText(label,x,y)}
function loop(now){let dt=Math.min(.033,(now-last)/1000||0);last=now;update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);

window.addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.code==='Space'){e.preventDefault();mouse.down=true;if(running&&!paused&&!ended)shoot(player,player.turret,'player')}});
window.addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;if(e.code==='Space')mouse.down=false});
function pointerPos(e){const r=canvas.getBoundingClientRect(),sX=W/r.width,sY=H/r.height;return{x:(e.clientX-r.left)*sX,y:(e.clientY-r.top)*sY}}
canvas.addEventListener('pointermove',e=>{const p=pointerPos(e);mouse.x=p.x;mouse.y=p.y});
canvas.addEventListener('pointerdown',e=>{mouse.down=true;const p=pointerPos(e);mouse.x=p.x;mouse.y=p.y});canvas.addEventListener('pointerup',()=>mouse.down=false);canvas.addEventListener('pointerleave',()=>mouse.down=false);

document.querySelectorAll('.dpad button').forEach(b=>{const k=b.dataset.key;const key=k==='ArrowUp'?'w':k==='ArrowDown'?'s':k==='ArrowLeft'?'a':'d';b.addEventListener('pointerdown',e=>{e.preventDefault();keys[key]=true});b.addEventListener('pointerup',()=>keys[key]=false);b.addEventListener('pointerleave',()=>keys[key]=false)});
document.getElementById('touchFire').addEventListener('pointerdown',()=>mouse.down=true);document.getElementById('touchFire').addEventListener('pointerup',()=>mouse.down=false);
function start(){reset();running=true;paused=false;ended=false;last=performance.now();document.getElementById('startOverlay').classList.add('hidden');document.getElementById('pauseOverlay').classList.add('hidden');document.getElementById('endOverlay').classList.add('hidden')}
document.getElementById('startBtn').addEventListener('click',start);document.getElementById('restartBtn').addEventListener('click',start);document.getElementById('restartPauseBtn').addEventListener('click',start);
document.getElementById('pauseBtn').addEventListener('click',()=>{if(!running)return;paused=!paused;document.getElementById('pauseOverlay').classList.toggle('hidden',!paused)});document.getElementById('resumeBtn').addEventListener('click',()=>{paused=false;document.getElementById('pauseOverlay').classList.add('hidden')});
setInterval(()=>{if(running&&!paused&&!ended){let m=Math.floor(timeLeft/60),s=Math.floor(timeLeft%60);document.getElementById('timer').textContent=String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')}},250);
