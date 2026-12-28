/* 《霓虹道场》起始骨架 —— 契约版，函数体待实现（见同目录 README 清单）。
   规格数值与 docs/帧数据表.md 一致；实现目标：tests/test_fight.js 全绿。 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FightLogic = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MAX_HP = 100, MAX_GUARD = 100, WINS_NEEDED = 2, ROUND_TICKS = 99 * 60;
  var MOVES = {
    light: { startup: 4, active: 3, recovery: 5, damage: 6, range: 64,
             hitstun: 16, blockstun: 6, pushback: 6, guardDamage: 10 },
    heavy: { startup: 10, active: 4, recovery: 12, damage: 14, range: 72,
             hitstun: 24, blockstun: 10, pushback: 12, guardDamage: 35 }
  };
  var AI_LEVELS = {
    easy:   { reactionTicks: 24, aggression: 0.25, blockChance: 0.15, heavyChance: 0.15 },
    normal: { reactionTicks: 12, aggression: 0.50, blockChance: 0.40, heavyChance: 0.30 },
    hard:   { reactionTicks: 5,  aggression: 0.80, blockChance: 0.70, heavyChance: 0.45 }
  };

  function todo(name) { throw new Error('TODO: implement ' + name); }

  return {
    MAX_HP: MAX_HP, MAX_GUARD: MAX_GUARD, WINS_NEEDED: WINS_NEEDED,
    ROUND_TICKS: ROUND_TICKS, MOVES: MOVES, AI_LEVELS: AI_LEVELS,
    chipDamage: function () { todo('chipDamage: ceil(damage*0.1)'); },
    createMatch: function () { todo('createMatch'); },
    step: function () { todo('step(match, [p1Input, p2Input])'); },
    decideAI: function () { todo('decideAI(match, side, level, rng, memory)'); },
    seededRng: function () { todo('seededRng(seed) -> [0,1) function'); }
  };
});
