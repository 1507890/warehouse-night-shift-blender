const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const m=html.match(/\/\*SIM-START\*\/([\s\S]*?)\/\*SIM-END\*\//);
if(!m){console.error('SIM markers not found');process.exit(2);}
const sim=new Function(m[1]+';return {createState,stepSim,botInput,PLATFORMS,MOVERS,COINS,GEMS,SPIKES,SPRING,ENEMIES,GOAL_X,CHECKPOINT,PHYS};')();
console.log('plats',sim.PLATFORMS.length,'movers',sim.MOVERS.length,'coins',sim.COINS.length,'gems',sim.GEMS.length,'enemies',sim.ENEMIES.length);
let s=sim.createState();const trace=[];const ev=[];
while(s.status==='playing'&&s.frames<60*120){
  sim.stepSim(s,sim.botInput(s),1/60);
  for(const e of s.events.splice(0))ev.push(e.type);
  if(s.frames%2===0)trace.push({f:s.frames,t:+s.t.toFixed(3),x:+s.player.x.toFixed(1),y:+s.player.y.toFixed(1),
    vx:+s.player.vx.toFixed(1),vy:+s.player.vy.toFixed(1),face:s.player.face,ground:s.player.grounded?1:0,
    coins:s.coinCount,gems:s.gemCount,hearts:s.hearts,score:s.score,mode:s.status,
    coin_got:s.coins.map(c=>c.taken?1:0),gem_got:s.gems.map(g=>g.taken?1:0),
    enemies:s.enemies.map(e=>[+e.x.toFixed(1),e.y,e.alive?1:0]),checkpoint:s.checkpointOn?1:0,
    movers:s.movers.map(mv=>[+mv.x.toFixed(1),+mv.y.toFixed(1),mv.w])});
}
console.log(`status=${s.status} frames=${s.frames} time=${s.t.toFixed(2)}s coins=${s.coinCount}/5 gems=${s.gemCount} kills=${s.kills} deaths=${s.deaths} hearts=${s.hearts} score=${s.score}`);
console.log('events',ev.join(','));
fs.writeFileSync(process.argv[3],JSON.stringify(trace));
fs.writeFileSync(process.argv[4],JSON.stringify({PLATS:sim.PLATFORMS.map(p=>[p.x,p.y,p.w]),
 COINS:sim.COINS.map(c=>[c.x,c.y]),GEMS:sim.GEMS.map(g=>[g.x,g.y]),
 SPIKES:[[sim.SPIKES.x,sim.SPIKES.y,sim.SPIKES.w]],SPRINGS:[[sim.SPRING.x,sim.SPRING.y]],
 FLAG_X:sim.GOAL_X,CHECK_X:sim.CHECKPOINT.x,CHECK_Y:sim.CHECKPOINT.y}));
process.exit(s.status==='won'&&s.coinCount===5?0:1);
