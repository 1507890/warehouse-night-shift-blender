#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Actor.h"
#include "CollectibleCoin.generated.h"
class UStaticMeshComponent;
UCLASS() class ACollectibleCoin : public AActor { GENERATED_BODY()
public: ACollectibleCoin();
protected:
 virtual void BeginPlay() override;
 virtual void Tick(float DeltaSeconds) override;
 UFUNCTION() void OnOverlap(AActor* Self, AActor* Other);
 UPROPERTY() UStaticMeshComponent* CoinMesh;
};
