# 14723 平台跳跃 · 星币大冒险 v4

## 立刻玩（不用装引擎）
双击 `playable/index.html`，浏览器打开即玩（单文件离线、无外部资源）。
操作：A/D 或方向键移动，空格/W/↑跳跃（长按跳更高），P/Esc 暂停，R 重开，M 静音；手机有大触控按钮。
规则：收集全部 5 枚星币并抵达终点旗获胜；3 颗爱心，尖刺/敌人侧碰/掉坑扣 1 心，中段检查点重生；
踩敌人头顶消灭它（+200），弹簧床弹高，17 颗宝石可选收集（+50），移动平台载人。
手感：土狼时间、跳跃缓冲、可变跳高、加速度移动、挤压拉伸、相机预瞄、受伤震屏、WebAudio 合成音效。
加 `?demo=1` 可看机器人自动演示通关。

## 已验证（真跑证据）
- 模拟层抽出在 Node 真跑机器人自动试玩：14.58 秒通关，5/5 星币、5 宝石、踩怪 1、弹簧触发、0 死亡、3 心满血、1930 分
  （`node tests/verify_playable.js playable/index.html trace.json level.json`，退出码 0 = 通关）。
- 物理测试 `python3 tests/test_platformer.py` 5 项全绿（跳跃顶点 169cm、射程 448cm、胜负条件）。
- 桌面/手机界面审计通过：主菜单/HUD/暂停/结算可达，无 JS 报错。

## Unreal 工程（reference/ 参考成品，starter/ 起始骨架）
需要 Windows + Unreal Engine 5.3（Epic Games Launcher 安装，需 Epic 账号）+ Visual Studio 2022 C++ 工具链。
1. 双击 `reference/Platformer.uproject`，提示缺少模块时选 Yes 编译。
2. File → New Level → Empty Level（关卡由 GameMode 在 BeginPlay 自动生成平台/金币/终点）。
3. 按 Play（PIE）。A/D 移动、空格跳跃、R 重开，侧面相机自动跟随。

## 如实说明
本机无 Unreal 引擎（Linux 版需 Epic 关联账号源码构建 100GB+、大内存，豆包云电脑 2 核 4G 无 GPU 同样跑不了），
UE 工程未做引擎内 PIE 实测，代码已静态审查修复致命问题（移动轴向/相机/地图引用/GameMode 配置）。
HTML 版为同题可玩成品并已真跑通关；UE 引擎内验证需在装 UE5.3 的 Windows 机器上按上面步骤完成。
预览图/视频为同物理参数轨迹渲染（非浏览器实机截图），轨迹来自上面 Node 真跑的机器人通关记录。

## 结构
- playable/index.html 立刻可玩版（v4 星币大冒险）
- reference/ Unreal 参考成品工程 · starter/ 起始工程骨架
- tests/test_platformer.py 物理/胜负测试 · tests/verify_playable.js 机器人通关验证
- docs/ 原始需求、关卡说明、试玩 rubric、来源授权
