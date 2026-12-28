/* 《霓虹道场》可执行测试程序 —— Node 零依赖，预设输入序列断言。
   运行：node tests/test_fight.js   （全部通过退出码 0） */
'use strict';
const assert = require('assert');
const L = require('../game/logic.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log('  ok - ' + name);
}
function fresh(dist) {
  const m = L.createMatch();
  m.fighters[0].x = 400;
  m.fighters[1].x = 400 + (dist == null ? 80 : dist);
  return m;
}
function run(m, n, in1, in2) {
  for (let i = 0; i < n; i++) L.step(m, [in1 || {}, in2 || {}]);
}

console.log('帧数据与命中');
check('轻攻：前摇内不命中，判定帧命中且扣血=帧数据表(6)', () => {
  const m = fresh();
  L.step(m, [{ light: true }, {}]);       // 出手 tick（elapsed=0）
  run(m, 3);                              // elapsed 1..3，仍在前摇
  assert.strictEqual(m.fighters[1].hp, 100, '前摇内不应掉血');
  L.step(m, [{}, {}]);                    // elapsed=4 = startup，判定帧
  assert.strictEqual(m.fighters[1].hp, 100 - L.MOVES.light.damage);
  assert.strictEqual(L.MOVES.light.damage, 6);
  assert.strictEqual(m.fighters[1].state, 'hitstun');
});
check('重攻：前摇 10 帧内不命中，判定帧命中扣 14', () => {
  const m = fresh();
  L.step(m, [{ heavy: true }, {}]);
  run(m, 9);
  assert.strictEqual(m.fighters[1].hp, 100);
  L.step(m, [{}, {}]);
  assert.strictEqual(m.fighters[1].hp, 100 - 14);
});
check('距离外挥空不扣血', () => {
  const m = fresh(300);
  L.step(m, [{ light: true }, {}]);
  run(m, 20);
  assert.strictEqual(m.fighters[1].hp, 100);
});
check('跳到高处躲开地面攻击', () => {
  const m = fresh();
  m.fighters[1].y = 120;
  L.step(m, [{ light: true }, {}]);
  run(m, 8);
  assert.strictEqual(m.fighters[1].hp, 100);
});

console.log('格挡与破防');
check('格挡轻攻只受削血 ceil(6×10%)=1，进 blockstun 不进 hitstun', () => {
  const m = fresh();
  L.step(m, [{ light: true }, { block: true }]);
  run(m, 4, {}, { block: true });
  assert.strictEqual(m.fighters[1].hp, 99);
  assert.strictEqual(m.fighters[1].state, 'blockstun');
  assert.strictEqual(L.chipDamage(L.MOVES.light), 1);
});
check('格挡重攻削血 ceil(14×10%)=2，格挡槽扣 35', () => {
  const m = fresh();
  L.step(m, [{ heavy: true }, { block: true }]);
  run(m, 10, {}, { block: true });
  assert.strictEqual(m.fighters[1].hp, 98);
  assert.ok(Math.abs(m.fighters[1].guard - 65) < 1, 'guard=' + m.fighters[1].guard);
});
check('格挡槽耗尽被重攻破防：全额 14 伤害 + guardbreak 长硬直', () => {
  const m = fresh();
  m.fighters[1].guard = 30; // 低于重攻格挡槽伤害 35
  L.step(m, [{ heavy: true }, { block: true }]);
  run(m, 10, {}, { block: true });
  assert.strictEqual(m.fighters[1].hp, 100 - 14);
  assert.strictEqual(m.fighters[1].state, 'guardbreak');
  assert.ok(m.events.some(e => e.type === 'guardbreak'));
});

console.log('连段');
check('连续两记轻攻连段计数 1→2', () => {
  const m = fresh();
  L.step(m, [{ light: true }, {}]);
  run(m, 4);
  assert.strictEqual(m.fighters[0].combo, 1);
  run(m, 8);                               // 等攻击者收招结束（对手仍在 hitstun 内）
  m.fighters[1].x = m.fighters[0].x + 80;  // 击退后拉回判定距离（模拟追击走位）
  L.step(m, [{ light: true }, {}]);
  run(m, 4);
  assert.strictEqual(m.fighters[0].combo, 2);
  assert.strictEqual(m.fighters[0].maxCombo, 2);
  assert.strictEqual(m.fighters[1].hp, 100 - 12);
});
check('连段窗口超时后计数清零', () => {
  const m = fresh();
  L.step(m, [{ light: true }, {}]);
  run(m, 4);
  assert.strictEqual(m.fighters[0].combo, 1);
  run(m, L.COMBO_WINDOW + 5);
  assert.strictEqual(m.fighters[0].combo, 0);
  assert.strictEqual(m.fighters[0].maxCombo, 1, '峰值保留');
});

console.log('回合与胜负');
check('KO 结算：胜场+1，90 tick 后进入下一局且血量重置', () => {
  const m = fresh();
  m.fighters[1].hp = 6;
  L.step(m, [{ light: true }, {}]);
  run(m, 4);
  assert.strictEqual(m.phase, 'roundEnd');
  assert.strictEqual(m.fighters[0].wins, 1);
  run(m, 90);
  assert.strictEqual(m.phase, 'fight');
  assert.strictEqual(m.round, 2);
  assert.strictEqual(m.fighters[1].hp, 100);
});
check('先胜 2 局结束整场，winner 正确', () => {
  const m = fresh();
  for (let r = 0; r < 2; r++) {
    m.fighters[0].x = 400; m.fighters[1].x = 480; m.fighters[1].hp = 6;
    L.step(m, [{ light: true }, {}]);
    run(m, 4 + 90);
  }
  assert.strictEqual(m.phase, 'matchEnd');
  assert.strictEqual(m.winner, 0);
  assert.strictEqual(m.fighters[0].wins, 2);
});
check('回合超时血多者胜', () => {
  const m = fresh(300);
  m.fighters[1].hp = 50;
  m.roundTick = L.ROUND_TICKS - 1;
  L.step(m, [{}, {}]);
  assert.strictEqual(m.phase, 'roundEnd');
  assert.strictEqual(m.roundWinner, 0);
});

console.log('边界');
check('双方同时轻攻互打（trade）：双方都扣 6', () => {
  const m = fresh();
  L.step(m, [{ light: true }, { light: true }]);
  run(m, 4);
  assert.strictEqual(m.fighters[0].hp, 94);
  assert.strictEqual(m.fighters[1].hp, 94);
});
check('双方同时攻击双 KO：判平局，双方胜场都不加', () => {
  const m = fresh();
  m.fighters[0].hp = 6; m.fighters[1].hp = 6;
  L.step(m, [{ light: true }, { light: true }]);
  run(m, 4);
  assert.strictEqual(m.fighters[0].hp, 0);
  assert.strictEqual(m.fighters[1].hp, 0);
  assert.strictEqual(m.roundWinner, -1);
  assert.strictEqual(m.fighters[0].wins + m.fighters[1].wins, 0);
});
check('被打中时攻击被打断（重攻前摇中吃轻攻）', () => {
  const m = fresh();
  L.step(m, [{ light: true }, { heavy: true }]); // 轻攻先判定
  run(m, 4);
  assert.strictEqual(m.fighters[1].hp, 94);
  assert.strictEqual(m.fighters[0].hp, 100, '重攻未出判定帧即被打断');
  run(m, 20);
  assert.strictEqual(m.fighters[0].hp, 100);
});
check('移动与跳跃物理：走速 4px/tick，跳跃落地回 idle', () => {
  const m = fresh(300);
  run(m, 10, { right: true }, {});
  assert.strictEqual(m.fighters[0].x, 440);
  L.step(m, [{ jump: true }, {}]);
  assert.ok(m.fighters[0].y > 0);
  run(m, 60);
  assert.strictEqual(m.fighters[0].y, 0);
  assert.strictEqual(m.fighters[0].state, 'idle');
});

console.log('AI 三档');
check('三档参数单调：反应更快、进攻/格挡/重攻倾向更高', () => {
  const e = L.AI_LEVELS.easy, n = L.AI_LEVELS.normal, h = L.AI_LEVELS.hard;
  assert.ok(e.reactionTicks > n.reactionTicks && n.reactionTicks > h.reactionTicks);
  assert.ok(e.aggression < n.aggression && n.aggression < h.aggression);
  assert.ok(e.blockChance < n.blockChance && n.blockChance < h.blockChance);
  assert.ok(e.heavyChance < n.heavyChance && n.heavyChance < h.heavyChance);
});
check('AI 决策间隔门控：简单档在 reactionTicks 内保持旧输入', () => {
  const m = fresh(300);
  const mem = { ticksSinceDecision: 999, current: {} };
  const rng = L.seededRng(42);
  const first = L.decideAI(m, 1, 'easy', rng, mem);
  for (let i = 0; i < L.AI_LEVELS.easy.reactionTicks - 1; i++) {
    assert.strictEqual(L.decideAI(m, 1, 'easy', rng, mem), first);
  }
});
check('AI 会主动接近远处对手', () => {
  const m = fresh(400);
  const mem = { ticksSinceDecision: 999, current: {} };
  const inp = L.decideAI(m, 1, 'hard', L.seededRng(7), mem);
  assert.strictEqual(inp.left, true, 'P2 在右侧应向左接近');
});

console.log('\n全部 ' + passed + ' 项断言组通过。');
