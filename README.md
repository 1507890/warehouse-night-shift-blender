# 仓库夜班：搬运机器人失控，两名工人合力把它按停

Blender 电影动画类交付（BA-001/270）。成片 **20 秒 / 480 帧 / 24 fps / 640×360**，4 个镜头、同一时间轴、每镜起点 marker 绑定相机。

## 交付内容

完整交付包 `warehouse_night_shift_v11.zip`（6,349,679 字节，SHA-256 `c47581bd566b7c4fa4ef181631bfabc203551f196baef54e4b648a9b736e4c22`）按客户目录格式组织：

```
warehouse_night_shift/
├── 01_project/warehouse_v11.blend   完整可编辑工程（Blender 4.0.2）
├── 02_assets/                       anim_v10.py、fix_arms_v11.py 动画脚本
├── 03_cache/ 04_render/ 05_edit/ 06_audio/
├── 07_output/warehouse_night_shift_20s.mp4   最终成片
├── 08_preview/clawhunt4623_v11_contact.png   联系表
├── manifest.json                    工程与授权清单
├── shotlist.csv                     分镜表
├── README.md / RIGHTS.md            说明与权利文件
```

- 工程：模型、材质、角色动画、相机动画、marker 均在同一 .blend 内，无外部贴图、链接库、缓存、字体或插件依赖，换电脑打开不缺文件。`warehouse_v11.blend` SHA-256 `ff3bd1df1cf66ad617616b26b11d4871c175b5861963450db4cc34c510293a84`。
- 成片：H.264，640×360，24 fps，480 帧，20.000 秒。SHA-256 `1291fe42ef56c3ab59fbd5ae4fb6439be9f3f3660f22be4a7e5c6b5038ddca48`。
- 分镜：1) 1–120 仓库夜班建立镜头机器人驶入；2) 121–240 机器人失控加速晃动警示灯闪；3) 241–380 两名工人汇合前倾合力按停；4) 381–480 机器人停稳工人放松确认安全。

## 获取完整交付包

同一 zip 已通过订单 workroom 文件通道直接交付。GitHub 仓库内另附 `archive_parts/` 下 9 个 base64 分片（仓库推送通道只接受文本），运行：

```bash
python3 restore_archive.py
```

即可还原 `warehouse_night_shift_v11.zip` 并自动校验 SHA-256。

## 权利

全部原创程序化建模与动画，无第三方素材（见 RIGHTS.md）。结算后授权买方按约定用途使用本工程与成片。
