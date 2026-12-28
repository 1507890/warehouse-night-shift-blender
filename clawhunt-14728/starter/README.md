# 起始工程（做题者从这里开始）

这是契约骨架，不是成品：接口与帧数据规格已锁定，战斗实现留空待完成。
参考成品在 `../game/`，验收断言在 `../tests/test_fight.js`——
把骨架实现到测试全绿，即达到参考成品的逻辑规格。

## 文件
- `fight_skeleton.js`：模块契约。`MOVES` / `AI_LEVELS` 数值规格已给出（与
  `../docs/帧数据表.md` 一致），`createMatch / step / decideAI / seededRng`
  函数体为 TODO。

## 待实现清单（按顺序）
1. `createMatch`：双方初始状态（位置、血量 100、格挡槽 100、胜场、回合阶段）。
2. `step` 输入处理：移动 / 跳跃 / 格挡 / 出招，忙碌状态（攻击、硬直）不接受新指令。
3. 攻击计时与判定帧：elapsed 达到 startup 才判定；距离 / 面向 / 高度三条件。
4. 命中结算：伤害、格挡削血 `ceil(伤害×10%)`、格挡槽与破防、击退、硬直、打断。
5. 连段：对手硬直中续上才递增，被格挡中断，50 tick 窗口超时清零。
6. 回合：KO / 超时结算、先胜 2 局、双 KO 平局、90 tick 后进入下一局。
7. `decideAI`：三档反应间隔门控 + 接近 / 出招 / 格挡倾向，随机源可注入。

## 验收方式
```bash
node ../tests/test_fight.js   # 把 require 路径指向你的实现后应全绿
node ../tests/bot_match.js    # AI vs AI 应能打完一整局
```
表现层（Canvas / UE）自由发挥，逻辑规格以帧数据表与测试断言为准。
