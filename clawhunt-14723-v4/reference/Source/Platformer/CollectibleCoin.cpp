#include "CollectibleCoin.h"
#include "PlatformerCharacter.h"
#include "Components/SphereComponent.h"
#include "Components/StaticMeshComponent.h"
ACollectibleCoin::ACollectibleCoin(){
 PrimaryActorTick.bCanEverTick = true;
 auto* S=CreateDefaultSubobject<USphereComponent>(TEXT("Trigger")); RootComponent=S;
 S->SetSphereRadius(80.f); S->SetCollisionProfileName(TEXT("OverlapAllDynamic"));
 CoinMesh=CreateDefaultSubobject<UStaticMeshComponent>(TEXT("CoinMesh"));
 CoinMesh->SetupAttachment(RootComponent);
 if (UStaticMesh* Sphere = LoadObject<UStaticMesh>(nullptr, TEXT("/Engine/BasicShapes/Sphere.Sphere")))
   CoinMesh->SetStaticMesh(Sphere);
 CoinMesh->SetRelativeScale3D(FVector(0.5f,0.15f,0.5f));
 CoinMesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
}
void ACollectibleCoin::BeginPlay(){ Super::BeginPlay(); OnActorBeginOverlap.AddDynamic(this,&ACollectibleCoin::OnOverlap); }
void ACollectibleCoin::Tick(float DeltaSeconds){ Super::Tick(DeltaSeconds); AddActorWorldRotation(FRotator(0.f,180.f*DeltaSeconds,0.f)); }
void ACollectibleCoin::OnOverlap(AActor* Self,AActor* Other){ if(auto* P=Cast<APlatformerCharacter>(Other)){ P->CollectCoin(); Destroy(); } }
