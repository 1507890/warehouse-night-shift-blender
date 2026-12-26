#pragma once
// Pure gameplay constants/logic mirrored by tests/test_platformer.py and playable/index.html
struct FPlatformerTuning {
  static constexpr float Gravity = -1800.f;      // cm/s^2
  static constexpr float JumpVelocity = 780.f;   // cm/s
  static constexpr float MoveSpeed = 520.f;      // cm/s
  static constexpr int CoinsToWin = 5;
};
inline float JumpApexCm(){ return FPlatformerTuning::JumpVelocity*FPlatformerTuning::JumpVelocity/(2.f*-FPlatformerTuning::Gravity); }
