#pragma once
#include "CoreMinimal.h"
#include "GameFramework/GameModeBase.h"
#include "PlatformerGameMode.generated.h"
UCLASS() class APlatformerGameMode : public AGameModeBase { GENERATED_BODY()
public: APlatformerGameMode(); virtual void BeginPlay() override;
private: void SpawnBox(FVector Loc,FVector Scale); void SpawnCoin(FVector Loc);
};
