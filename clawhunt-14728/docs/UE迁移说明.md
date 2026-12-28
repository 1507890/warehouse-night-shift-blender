# UE 迁移说明（诚实标注：本机未装 UE，引擎内未真跑）

本交付的参考成品是 HTML/Canvas 版，战斗规格与帧数据已由可执行测试锁定。
迁移到 Unreal 时，`game/logic.js` 的纯逻辑可逐函数对应移植，数值不变。

## 版本锁定建议
- Unreal Engine **5.3.x**（与同类题面环境一致），Win64，C++ 工程（非纯蓝图，
  以便帧数据与判定逻辑可单测）；渲染 RHI 用默认 D3D12，目标帧率固定 60。
- 关键设置：`Project Settings > Engine > General Settings > Fixed Frame Rate = 60`，
  或在战斗 Tick 中用累加器按 1/60 步进，保证帧数据 tick 语义与本表一致。

## 结构对应表
| 本交付（logic.js） | UE 对应 |
|---|---|
| `MOVES` 帧数据表 | `UDataTable` / `FMoveData` 结构体（startup/active/recovery/damage/range/hitstun/blockstun/pushback/guardDamage） |
| `createMatch / resetRound` | `AGameModeBase` + `UGameState`（回合、胜场、阶段） |
| `step(match, inputs)` 固定步进 | `ACharacter::Tick` 内累加器驱动的 `UFightComponent::StepFight(Inputs)` |
| `attackConnects` 距离/面向/高度判定 | 判定帧内 `SphereOverlap` 或距离判定（横版建议距离判定，确定性更好） |
| `applyHit` 伤害/格挡/破防/连段 | `UFightComponent::ApplyHit` + GameplayTag 状态（Hitstun/Blockstun/GuardBreak/KO） |
| `decideAI` 三档参数 | `AAIController` + Behavior Tree，参数进 `UDataAsset`（reactionTicks 等），决策间隔用 Timer |
| Canvas 绘制 / HUD | 2D 横版：Paper2D Flipbook 或 3D 角色锁 Y 轴；HUD 用 UMG（血条/格挡槽/计时/连段） |
| `tests/test_fight.js` 预设输入断言 | UE Automation Test（`IMPLEMENT_SIMPLE_AUTOMATION_TEST`）逐条移植同一组断言 |

## 移植顺序建议
1. 先把 `FMoveData` + `StepFight` 纯逻辑搬进 C++（不依赖 Actor），移植 19 项断言跑绿。
2. 再接输入（Enhanced Input：P1 键鼠 / P2 手柄或第二套键位）与角色表现（动画通知对齐判定帧）。
3. 最后接 UMG HUD、AI 行为树与打包。

## 打包步骤（UE 内）
1. `File > Package Project > Windows`，Configuration 选 Development（验收）/ Shipping（发布）。
2. 打包前跑 Automation Test 全绿，并录制一局 AI vs AI 对战作为对照证据。
3. 产物为独立 exe + Content，验收机无需装 UE 即可运行。

## 已知差距
- 本交付无 UE 工程文件、无引擎内截图 / 录像；动画为 Canvas 程序绘制，
  迁 UE 后需另行制作角色动画资产（判定帧对齐帧数据表即可）。
- 网络对战不在本题范围（本地双打 + AI）。
