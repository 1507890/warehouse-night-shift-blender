using UnrealBuildTool;
using System.Collections.Generic;
public class PlatformerTarget : TargetRules { public PlatformerTarget(TargetInfo Target) : base(Target) { Type=TargetType.Game; DefaultBuildSettings=BuildSettingsVersion.Latest; ExtraModuleNames.Add("Platformer"); } }
