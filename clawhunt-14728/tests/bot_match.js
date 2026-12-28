/* 机器人自动对战：AI(困难) vs AI(普通) 完整一局，种子固定可复现。
   运行：node tests/bot_match.js */
'use strict';
const L = require('../game/logic.js');

const m = L.createMatch();
const rngs = [L.seededRng(20261228), L.seededRng(14728)];
const mems = [{ ticksSinceDecision: 999, current: {} }, { ticksSinceDecision: 999, current: {} }];
const levels = ['hard', 'normal'];
let guard = 0;
while (m.phase !== 'matchEnd' && guard < 60000) {
  const inputs = [
    L.decideAI(m, 0, levels[0], rngs[0], mems[0]),
    L.decideAI(m, 1, levels[1], rngs[1], mems[1])
  ];
  L.step(m, inputs);
  guard += 1;
}
const hits = m.events.filter(e => e.type === 'hit');
const blocked = m.events.filter(e => e.type === 'blocked');
const breaks = m.events.filter(e => e.type === 'guardbreak');
const rounds = m.events.filter(e => e.type === 'roundEnd');
console.log('机器人对战：P1=AI困难 vs P2=AI普通（种子 20261228 / 14728）');
rounds.forEach((r, i) => console.log(
  '  第' + (i + 1) + '局结束 tick=' + r.tick + ' 胜者=' +
  (r.winner < 0 ? '平局' : 'P' + (r.winner + 1)) + ' 原因=' + r.reason +
  ' 比分=' + r.wins[0] + ':' + r.wins[1]));
console.log('  总 tick=' + m.tick + '（约 ' + (m.tick / 60).toFixed(1) + ' 秒游戏时间）');
console.log('  干净命中=' + hits.length + ' 格挡=' + blocked.length + ' 破防=' + breaks.length);
console.log('  连段峰值 P1=' + m.fighters[0].maxCombo + ' P2=' + m.fighters[1].maxCombo);
console.log('  最终比分 P1 ' + m.fighters[0].wins + ' : ' + m.fighters[1].wins + ' P2');
console.log('  整场胜者=' + (m.winner >= 0 ? 'P' + (m.winner + 1) : '未分出（超时保护触发）'));
if (m.phase !== 'matchEnd') { console.error('FAIL: 未在 tick 上限内打完'); process.exit(1); }
console.log('BOT_MATCH_OK');
