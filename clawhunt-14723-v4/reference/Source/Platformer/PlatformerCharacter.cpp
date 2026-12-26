#include "PlatformerCharacter.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/SpringArmComponent.h"
#include "Camera/CameraComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Components/CapsuleComponent.h"
#include "Engine/Engine.h"
APlatformerCharacter::APlatformerCharacter(){
 PrimaryActorTick.bCanEverTick = true;
 GetCharacterMovement()->GravityScale = 1.8f;          // 980*1.8=1764 ~ tuning 1800
 GetCharacterMovement()->JumpZVelocity = 780.f;
 GetCharacterMovement()->MaxWalkSpeed = 520.f;
 GetCharacterMovement()->AirControl = 0.65f;
 GetCharacterMovement()->bOrientRotationToMovement = false;
 GetCharacterMovement()->SetPlaneConstraintNormal(FVector(0.f,1.f,0.f)); // lock to X-Z plane
 GetCharacterMovement()->bConstrainToPlane = true;
 GetCharacterMovement()->bSnapToPlaneAtStart = true;
 // Visible body (no skeletal mesh asset in this package)
 BodyMesh = CreateDefaultSubobject<UStaticMeshComponent>(TEXT("BodyMesh"));
 BodyMesh->SetupAttachment(RootComponent);
 if (UStaticMesh* Cube = LoadObject<UStaticMesh>(nullptr, TEXT("/Engine/BasicShapes/Cube.Cube")))
   BodyMesh->SetStaticMesh(Cube);
 BodyMesh->SetRelativeScale3D(FVector(0.6f,0.6f,1.8f));
 BodyMesh->SetCollisionEnabled(ECollisionEnabled::NoCollision);
 // Side-view camera looking along +Y at the X-Z play plane
 CameraBoom = CreateDefaultSubobject<USpringArmComponent>(TEXT("CameraBoom"));
 CameraBoom->SetupAttachment(RootComponent);
 CameraBoom->TargetArmLength = 1400.f;
 CameraBoom->SetRelativeRotation(FRotator(0.f,90.f,0.f));
 CameraBoom->bDoCollisionTest = false;
 SideCamera = CreateDefaultSubobject<UCameraComponent>(TEXT("SideCamera"));
 SideCamera->SetupAttachment(CameraBoom);
}
void APlatformerCharacter::BeginPlay(){ Super::BeginPlay(); SetActorLocation(StartLocation); }
void APlatformerCharacter::Tick(float DeltaSeconds){
 Super::Tick(DeltaSeconds);
 if (GetActorLocation().Z < -600.f) { SetActorLocation(StartLocation); GetCharacterMovement()->Velocity = FVector::ZeroVector; }
 if (!bWon && HasWon() && GetActorLocation().X > 2300.f) {
   bWon = true;
   if (GEngine) GEngine->AddOnScreenDebugMessage(-1, 10.f, FColor::Green, TEXT("YOU WIN! Press R to restart"));
 }
}
void APlatformerCharacter::SetupPlayerInputComponent(UInputComponent* Input){
 Super::SetupPlayerInputComponent(Input);
 Input->BindAxis("MoveRight", this, &APlatformerCharacter::MoveRight);
 Input->BindAction("Jump", IE_Pressed, this, &ACharacter::Jump);
 Input->BindAction("Jump", IE_Released, this, &ACharacter::StopJumping);
 Input->BindAction("Restart", IE_Pressed, this, &APlatformerCharacter::Restart);
}
void APlatformerCharacter::MoveRight(float Value){ if(Value!=0.f) AddMovementInput(FVector::ForwardVector, Value); } // platforms run along X
void APlatformerCharacter::CollectCoin(){
 ++CoinsCollected;
 if (GEngine) GEngine->AddOnScreenDebugMessage(-1, 3.f, FColor::Yellow,
   FString::Printf(TEXT("Coins %d/5"), CoinsCollected));
}
void APlatformerCharacter::Restart(){ CoinsCollected=0; bWon=false; SetActorLocation(StartLocation); }
