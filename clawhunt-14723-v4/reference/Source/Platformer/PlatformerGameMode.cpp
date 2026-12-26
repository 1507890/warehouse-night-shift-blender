#include "PlatformerGameMode.h"
#include "PlatformerCharacter.h"
#include "CollectibleCoin.h"
#include "Engine/StaticMeshActor.h"
#include "Components/StaticMeshComponent.h"
APlatformerGameMode::APlatformerGameMode(){ DefaultPawnClass=APlatformerCharacter::StaticClass(); }
void APlatformerGameMode::SpawnBox(FVector Loc,FVector Scale){
 auto* A=GetWorld()->SpawnActor<AStaticMeshActor>(Loc,FRotator::ZeroRotator);
 auto* Mesh=LoadObject<UStaticMesh>(nullptr,TEXT("/Engine/BasicShapes/Cube.Cube"));
 A->GetStaticMeshComponent()->SetStaticMesh(Mesh); A->SetActorScale3D(Scale);
 A->GetStaticMeshComponent()->SetCollisionProfileName(TEXT("BlockAll"));
}
void APlatformerGameMode::SpawnCoin(FVector Loc){ GetWorld()->SpawnActor<ACollectibleCoin>(Loc,FRotator::ZeroRotator); }
void APlatformerGameMode::BeginPlay(){ Super::BeginPlay();
 // Platforms: height steps 140cm (<169cm jump apex), gaps within 448cm range
 SpawnBox(FVector(0,0,-50),FVector(30,6,1));
 SpawnBox(FVector(700,0,90),FVector(6,6,1));
 SpawnBox(FVector(1300,0,230),FVector(6,6,1));
 SpawnBox(FVector(1900,0,370),FVector(6,6,1));
 SpawnBox(FVector(2500,0,370),FVector(8,6,1)); // goal platform
 SpawnCoin(FVector(200,0,120)); SpawnCoin(FVector(700,0,260));
 SpawnCoin(FVector(1300,0,400)); SpawnCoin(FVector(1900,0,540));
 SpawnCoin(FVector(2400,0,540));
}
