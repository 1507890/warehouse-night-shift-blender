using UnrealBuildTool;
using System.Collections.Generic;
public class PlatformerEditorTarget : TargetRules { public PlatformerEditorTarget(TargetInfo Target) : base(Target) { Type=TargetType.Editor; DefaultBuildSettings=BuildSettingsVersion.Latest; ExtraModuleNames.Add("Platformer"); } }
