#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "PlatformerCharacter.generated.h"
class USpringArmComponent; class UCameraComponent; class UStaticMeshComponent;
UCLASS() class APlatformerCharacter : public ACharacter {
 GENERATED_BODY()
public:
 APlatformerCharacter();
 virtual void BeginPlay() override;
 virtual void Tick(float DeltaSeconds) override;
 virtual void SetupPlayerInputComponent(UInputComponent* Input) override;
 UPROPERTY(BlueprintReadOnly) int32 CoinsCollected = 0;
 UPROPERTY(BlueprintReadOnly) bool bWon = false;
 UFUNCTION(BlueprintCallable) void CollectCoin();
 UFUNCTION(BlueprintCallable) bool HasWon() const { return CoinsCollected >= 5; }
private:
 void MoveRight(float Value);
 void Restart();
 UPROPERTY() USpringArmComponent* CameraBoom;
 UPROPERTY() UCameraComponent* SideCamera;
 UPROPERTY() UStaticMeshComponent* BodyMesh;
 FVector StartLocation = FVector(-800.f, 0.f, 150.f);
};
