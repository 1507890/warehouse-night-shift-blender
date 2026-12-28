/* 《霓虹道场》纯战斗逻辑 —— 浏览器与 Node 共用同一份，零依赖。
   固定 60 tick/秒。所有帧数据以 tick 为单位，与 docs/帧数据表.md 一致。 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.FightLogic = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var STAGE = { width: 960, minX: 60, maxX: 900, groundY: 0 };
  var MAX_HP = 100;
  var MAX_GUARD = 100;
  var ROUND_TICKS = 99 * 60;      // 99 秒回合时限
  var WINS_NEEDED = 2;            // 先胜 2 局
  var COMBO_WINDOW = 50;          // 命中后连段计数保留 tick 数
  var WALK_SPEED = 4;             // px/tick
  var JUMP_VY = 14;
  var GRAVITY = 0.8;
  var BODY_HALF = 28;             // 身体半宽，判定距离含此值

  /* 帧数据表（唯一数据源，文档与测试都以此为准） */
  var MOVES = {
    light: {
      name: '轻攻击', startup: 4, active: 3, recovery: 5,
      damage: 6, range: 64, hitstun: 16, blockstun: 6,
      pushback: 6, guardDamage: 10
    },
    heavy: {
      name: '重攻击', startup: 10, active: 4, recovery: 12,
      damage: 14, range: 72, hitstun: 24, blockstun: 10,
      pushback: 12, guardDamage: 35
    }
  };
  /* 格挡减伤：只受 ceil(伤害×10%) 的削血（轻攻 1、重攻 2） */
  var BLOCK_CHIP_RATIO = 0.1;
  function chipDamage(move) { return Math.ceil(move.damage * BLOCK_CHIP_RATIO); }

  /* AI 三档：反应间隔越小越快，进攻/格挡/重攻倾向越高 */
  var AI_LEVELS = {
    easy:   { label: '简单', reactionTicks: 24, aggression: 0.25, blockChance: 0.15, heavyChance: 0.15 },
    normal: { label: '普通', reactionTicks: 12, aggression: 0.50, blockChance: 0.40, heavyChance: 0.30 },
    hard:   { label: '困难', reactionTicks: 5,  aggression: 0.80, blockChance: 0.70, heavyChance: 0.45 }
  };

  function makeFighter(x, facing) {
    return {
      x: x, y: 0, vy: 0, facing: facing, hp: MAX_HP, guard: MAX_GUARD,
      state: 'idle',            // idle|walk|jump|attack|hitstun|blockstun|guardbreak|ko
      attack: null,             // {type, elapsed, hasHit}
      stunTicks: 0, blocking: false,
      combo: 0, comboTimer: 0, maxCombo: 0, wins: 0
    };
  }

  function createMatch() {
    return {
      tick: 0, round: 1, roundTick: 0, phase: 'fight', // fight|roundEnd|matchEnd
      phaseTicks: 0, winner: -1, roundWinner: -1,
      fighters: [makeFighter(300, 1), makeFighter(660, -1)],
      events: []
    };
  }

  function resetRound(m) {
    var wins = [m.fighters[0].wins, m.fighters[1].wins];
    var maxCombo = [m.fighters[0].maxCombo, m.fighters[1].maxCombo];
    m.fighters = [makeFighter(300, 1), makeFighter(660, -1)];
    m.fighters[0].wins = wins[0]; m.fighters[1].wins = wins[1];
    m.fighters[0].maxCombo = maxCombo[0]; m.fighters[1].maxCombo = maxCombo[1];
    m.roundTick = 0; m.phase = 'fight'; m.phaseTicks = 0; m.roundWinner = -1;
  }

  function clampX(f) { f.x = Math.max(STAGE.minX, Math.min(STAGE.maxX, f.x)); }
  function isBusy(f) {
    return f.state === 'attack' || f.state === 'hitstun' ||
           f.state === 'blockstun' || f.state === 'guardbreak' || f.state === 'ko';
  }

  function startAttack(f, type) {
    f.state = 'attack';
    f.attack = { type: type, elapsed: 0, hasHit: false };
    f.blocking = false;
  }

  /* 判定一次攻击是否在当前 tick 命中（纯查询，不改状态） */
  function attackConnects(atk, def) {
    if (!atk.attack || atk.attack.hasHit) return false;
    var mv = MOVES[atk.attack.type];
    var e = atk.attack.elapsed;
    if (e < mv.startup || e >= mv.startup + mv.active) return false;
    if (def.state === 'ko') return false;
    var dx = def.x - atk.x;
    if (Math.sign(dx) !== atk.facing && dx !== 0) return false; // 背后不命中
    if (Math.abs(dx) > mv.range + BODY_HALF) return false;
    if (Math.abs(def.y - atk.y) > 60) return false;             // 跳得太高躲开
    return true;
  }

  function applyHit(m, ai, di, moveType) {
    var atk = m.fighters[ai], def = m.fighters[di];
    var mv = MOVES[moveType];
    if (atk.attack) atk.attack.hasHit = true;
    var defWasStunned = def.state === 'hitstun' || def.state === 'guardbreak' || def.state === 'blockstun';
    var canBlock = def.blocking && def.y === 0 &&
      (def.state === 'idle' || def.state === 'walk' || def.state === 'blockstun');
    var ev = { tick: m.tick, type: 'hit', attacker: ai, move: moveType };
    if (canBlock) {
      def.guard -= mv.guardDamage;
      if (def.guard <= 0) {
        /* 破防：格挡槽耗尽，该击全额伤害 + 长硬直 */
        def.guard = 0; def.hp -= mv.damage;
        def.state = 'guardbreak'; def.stunTicks = 45; def.blocking = false;
        ev.type = 'guardbreak'; ev.damage = mv.damage;
        registerCombo(atk, defWasStunned);
      } else {
        var chip = chipDamage(mv);
        def.hp -= chip;
        def.state = 'blockstun'; def.stunTicks = mv.blockstun;
        ev.type = 'blocked'; ev.damage = chip;
        atk.combo = 0; atk.comboTimer = 0; // 被格挡，连段中断
      }
    } else {
      def.hp -= mv.damage;
      def.state = 'hitstun'; def.stunTicks = mv.hitstun; def.blocking = false;
      def.attack = null; // 被打断，攻击取消
      ev.damage = mv.damage;
      registerCombo(atk, defWasStunned);
    }
    def.x += atk.facing * mv.pushback; clampX(def);
    ev.defenderHp = Math.max(0, def.hp);
    ev.combo = atk.combo;
    m.events.push(ev);
    if (def.hp <= 0) {
      def.hp = 0; def.state = 'ko';
      if (m.phase === 'roundEnd' && atk.hp <= 0 && m.roundWinner === di) {
        /* 同时互打双 KO：撤销先结算的胜场，本局判平局重打 */
        m.fighters[di].wins -= 1; m.roundWinner = -1;
        m.events.push({ tick: m.tick, type: 'doubleKO' });
      } else {
        endRound(m, ai, 'ko');
      }
    }
  }

  function registerCombo(atk, defWasStunned) {
    /* 真连段：只有对手尚在硬直中被续上才递增，否则重新计数 */
    atk.combo = (defWasStunned && atk.combo > 0) ? atk.combo + 1 : 1;
    atk.comboTimer = COMBO_WINDOW;
    if (atk.combo > atk.maxCombo) atk.maxCombo = atk.combo;
  }

  function endRound(m, winnerIdx, reason) {
    if (m.phase !== 'fight') return;
    m.phase = 'roundEnd'; m.phaseTicks = 0; m.roundWinner = winnerIdx;
    if (winnerIdx >= 0) m.fighters[winnerIdx].wins += 1;
    m.events.push({ tick: m.tick, type: 'roundEnd', winner: winnerIdx, reason: reason,
      wins: [m.fighters[0].wins, m.fighters[1].wins] });
  }

  var EMPTY = { left: false, right: false, jump: false, light: false, heavy: false, block: false };

  /* 推进一个 tick。inputs = [p1Input, p2Input]，缺省字段按 false。 */
  function step(m, inputs) {
    m.tick += 1;
    if (m.phase === 'matchEnd') return m;
    if (m.phase === 'roundEnd') {
      m.phaseTicks += 1;
      if (m.phaseTicks >= 90) {
        if (m.fighters[0].wins >= WINS_NEEDED || m.fighters[1].wins >= WINS_NEEDED) {
          m.phase = 'matchEnd';
          m.winner = m.fighters[0].wins >= WINS_NEEDED ? 0 : 1;
          m.events.push({ tick: m.tick, type: 'matchEnd', winner: m.winner });
        } else { m.round += 1; resetRound(m); }
      }
      return m;
    }

    m.roundTick += 1;
    var ins = [Object.assign({}, EMPTY, inputs && inputs[0]),
               Object.assign({}, EMPTY, inputs && inputs[1])];
    var fs = m.fighters;

    /* 1) 面向与输入处理（忙碌状态不接受新指令） */
    for (var i = 0; i < 2; i++) {
      var f = fs[i], o = fs[1 - i], inp = ins[i];
      if (!isBusy(f) && f.y === 0) f.facing = o.x >= f.x ? 1 : -1;
      if (isBusy(f)) { if (f.state !== 'blockstun') f.blocking = false; continue; }
      f.blocking = !!inp.block && f.y === 0;
      if (inp.light && f.y === 0) { startAttack(f, 'light'); continue; }
      if (inp.heavy && f.y === 0) { startAttack(f, 'heavy'); continue; }
      if (inp.jump && f.y === 0 && !f.blocking) { f.vy = JUMP_VY; f.y += f.vy; f.state = 'jump'; continue; }
      if (!f.blocking && f.y === 0) {
        if (inp.left) { f.x -= WALK_SPEED; f.state = 'walk'; }
        else if (inp.right) { f.x += WALK_SPEED; f.state = 'walk'; }
        else f.state = 'idle';
        clampX(f);
      } else if (f.y === 0) f.state = 'idle';
    }

    /* 2) 攻击计时推进（出手当 tick elapsed=0，之后每 tick +1） */
    for (var a = 0; a < 2; a++) {
      var af = fs[a];
      if (af.state === 'attack' && af.attack) {
        var mv = MOVES[af.attack.type];
        if (af.attack.elapsed >= mv.startup + mv.active + mv.recovery) {
          af.attack = null; af.state = 'idle';
        }
      }
    }

    /* 3) 命中判定：先收集双方，再统一结算 —— 同时出招互打（trade）双方都掉血 */
    var hits = [];
    if (attackConnects(fs[0], fs[1])) hits.push([0, 1, fs[0].attack.type]);
    if (attackConnects(fs[1], fs[0])) hits.push([1, 0, fs[1].attack.type]);
    for (var h = 0; h < hits.length; h++) applyHit(m, hits[h][0], hits[h][1], hits[h][2]);

    /* 4) 计时器：攻击 elapsed、硬直、连段窗口、格挡槽回复、跳跃物理 */
    for (var j = 0; j < 2; j++) {
      var g = fs[j];
      if (g.state === 'attack' && g.attack) g.attack.elapsed += 1;
      if (g.state === 'hitstun' || g.state === 'blockstun' || g.state === 'guardbreak') {
        g.stunTicks -= 1;
        if (g.stunTicks <= 0) {
          g.state = 'idle';
          if (g.guard <= 0) g.guard = MAX_GUARD / 2; // 破防恢复后回半槽
        }
      }
      if (g.comboTimer > 0) { g.comboTimer -= 1; if (g.comboTimer === 0) g.combo = 0; }
      if (g.state !== 'blockstun' && g.state !== 'guardbreak' && g.guard < MAX_GUARD) {
        g.guard = Math.min(MAX_GUARD, g.guard + 0.05); // 缓慢回复
      }
      if (g.y > 0 || g.vy !== 0) {
        g.vy -= GRAVITY; g.y += g.vy;
        if (g.y <= 0) { g.y = 0; g.vy = 0; if (g.state === 'jump') g.state = 'idle'; }
      }
    }

    /* 5) 回合超时：血多者胜，相等判平局重打本局 */
    if (m.phase === 'fight' && m.roundTick >= ROUND_TICKS) {
      if (fs[0].hp === fs[1].hp) endRound(m, -1, 'timeout-draw');
      else endRound(m, fs[0].hp > fs[1].hp ? 0 : 1, 'timeout');
    }
    return m;
  }

  /* AI 决策：每 reactionTicks 才重新决策一次，间隔内保持上次输入。
     memory 由调用方持有 {ticksSinceDecision, current}；rng 为 [0,1) 函数，可注入种子。 */
  function decideAI(m, side, level, rng, memory) {
    var p = AI_LEVELS[level] || AI_LEVELS.normal;
    memory = memory || { ticksSinceDecision: 999, current: Object.assign({}, EMPTY) };
    memory.ticksSinceDecision += 1;
    if (memory.ticksSinceDecision < p.reactionTicks) return memory.current;
    memory.ticksSinceDecision = 0;
    var me = m.fighters[side], foe = m.fighters[1 - side];
    var inp = Object.assign({}, EMPTY);
    var dist = Math.abs(foe.x - me.x);
    var toward = foe.x >= me.x ? 'right' : 'left';
    var away = foe.x >= me.x ? 'left' : 'right';
    if (m.phase !== 'fight' || isBusy(me)) { memory.current = inp; return inp; }
    /* 对手正在出招且距离近：按格挡倾向决定是否格挡 */
    if (foe.state === 'attack' && dist < 140 && rng() < p.blockChance) {
      inp.block = true; memory.current = inp; return inp;
    }
    if (dist > MOVES.heavy.range + BODY_HALF - 6) {
      inp[toward] = true;
      if (rng() < 0.03) inp.jump = true;
    } else if (rng() < p.aggression) {
      if (rng() < p.heavyChance) inp.heavy = true; else inp.light = true;
    } else if (rng() < 0.35) {
      inp[away] = true; // 拉开距离
    } else {
      inp[toward] = true;
    }
    memory.current = inp;
    return inp;
  }

  /* 可复现伪随机（mulberry32），机器人对战与测试用 */
  function seededRng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  return {
    STAGE: STAGE, MAX_HP: MAX_HP, MAX_GUARD: MAX_GUARD,
    ROUND_TICKS: ROUND_TICKS, WINS_NEEDED: WINS_NEEDED, COMBO_WINDOW: COMBO_WINDOW,
    WALK_SPEED: WALK_SPEED, BODY_HALF: BODY_HALF, MOVES: MOVES,
    BLOCK_CHIP_RATIO: BLOCK_CHIP_RATIO, chipDamage: chipDamage,
    AI_LEVELS: AI_LEVELS, createMatch: createMatch, resetRound: resetRound,
    step: step, decideAI: decideAI, seededRng: seededRng,
    attackConnects: attackConnects
  };
});
