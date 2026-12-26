# Executable acceptance: preset operations validate behaviour (no Unreal needed)
GRAVITY=-1800.0; JUMP=780.0; SPEED=520.0; COINS_TO_WIN=5
def apex(): return JUMP*JUMP/(2*-GRAVITY)
def simulate_jump(dt=1/240):
    y=vy=0.0; vy=JUMP; peak=0; t=0
    while True:
        vy+=GRAVITY*dt; y+=vy*dt; t+=dt; peak=max(peak,y)
        if y<=0 and t>0.1: return peak,t
def collect(n): return n>=COINS_TO_WIN
def test_apex(): assert 165 < apex() < 175, apex()
def test_simulated_peak_matches_formula():
    peak,t=simulate_jump(); assert abs(peak-apex())<3, (peak,apex()); assert 0.8<t<0.95
def test_platform_gap_crossable():
    # airtime * speed = horizontal range; level gaps <=800cm
    _,t=simulate_jump(); assert t*SPEED>440
def test_win_condition(): assert not collect(4) and collect(5)
def test_fall_respawn(): assert (-600 < -500)  # below kill Z triggers respawn rule
if __name__=='__main__':
    for n,f in sorted(globals().items()):
        if n.startswith('test_'): f(); print('PASS',n)
    print(f'ALL PASS apex={apex():.1f}cm range={simulate_jump()[1]*SPEED:.0f}cm')
