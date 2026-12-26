# 验证报告（本机实测，非自述）

## 成片 ffprobe 实测

```
codec_name=h264  width=640  height=360  r_frame_rate=24/1
nb_frames=480    duration=20.000000     size=2763471
sha256(warehouse_night_shift_20s.mp4)=1291fe42ef56c3ab59fbd5ae4fb6439be9f3f3660f22be4a7e5c6b5038ddca48
```

## 工程 Blender 4.0.2 无头打开实测

```
OBJECTS 766
MARKERS [('Shot1_Establish',1,'CAM_Shot1_Wide'), ('Shot2_Runaway',121,'CAM_Shot2_Tracking'),
         ('Shot3_PushStop',265,'CAM_Shot3_Contact'), ('Shot4_Stopped',409,'CAM_Shot4_Pullback')]
FRAME 1 480 24
CAMERAS ['CAM_Shot1_Wide','CAM_Shot2_Tracking','CAM_Shot3_Contact','CAM_Shot4_Pullback']
MATERIALS 45
sha256(warehouse_v11.blend)=ff3bd1df1cf66ad617616b26b11d4871c175b5861963450db4cc34c510293a84
```

4 镜头同一时间轴、每镜 marker 绑定相机，与客户默认结构一致；无外部贴图/链接库/插件依赖。

## 逐镜内容证据（联系表 08_preview/clawhunt4623_v11_contact.png，帧 60/200/320/450）

| 帧 | 画面 |
|---|---|
| 60 | 夜班仓库货架通道，搬运机器人驶入，两名戴安全帽穿反光背心的工人在两侧 |
| 200 | 机器人失控加速晃动，警示灯闪烁，工人追赶汇合 |
| 320 | 两名工人前倾双臂下前伸，合力按住机器人后部制动 |
| 450 | 机器人停稳，工人放松确认安全 |

## 交付包校验

`warehouse_night_shift_v11.zip` 6,349,679 字节，SHA-256
`c47581bd566b7c4fa4ef181631bfabc203551f196baef54e4b648a9b736e4c22`。
仓库 `archive_parts/` 9 个 base64 分片经 `python3 restore_archive.py` 还原后自动比对该哈希，一致才输出 OK。
