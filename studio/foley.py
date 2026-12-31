"""Render a synchronized stereo effects stem and add to the supplied voice/music mix."""
from pathlib import Path
import wave, sys, json
import numpy as np

folder=Path(sys.argv[1])
rate=48000
with wave.open(str(folder/'bed.wav')) as src:
    assert (src.getframerate(),src.getnchannels(),src.getsampwidth())==(rate,2,2)
    bed=np.frombuffer(src.readframes(src.getnframes()),'<i2').reshape(-1,2)/32768
fx=np.zeros_like(bed)
rng=np.random.default_rng(7)
cuts=json.loads((folder/'timing.json').read_text())
def hit(start,freq,level,decay,pan=0,noise=.15):
    t=np.arange(int(rate*decay*7))/rate
    shape=np.exp(-t/decay)*(1-np.exp(-t/.001))
    tone=np.sin(2*np.pi*freq*t)+.34*np.sin(2*np.pi*2.72*freq*t)
    y=shape*(tone+noise*rng.standard_normal(len(t)))*level
    start=np.interp(start,[0,1.63,4.27,6.04,9.35,13.48,17.77,19.9,22.29,24.67,29.37,32.52],
                    cuts['cuts']+[cuts['outro_start']])
    i=round(rate*start)
    fx[i:i+len(y)] += y[:,None]*[1-pan,1+pan]

hit(.49,490,.065,.021)
for i in range(2):
    hit(2.15+1.25*i,115,.09,.064,.23*(-1)**i)
hit(4.96,1250,.038,.083)
for i in range(7):
    hit(7.73+.033*i,2200-i*270,.013,.01,(-1)**i*.48,1.7)
for i in range(5):
    hit(9.36+.5*i,1600,.024,.012,.25*(-1)**i,.32)
for t in [15.34,20,22.33,23.19,26,27.81]:
    hit(t,330,.055,.027,-.14,.4)
    hit(t+.046,1650,.029,.037,.16)
hit(30.45,780,.047,.096)
for name,data in [('effects',fx),('mix',bed+fx)]:
    data=data/max(1,np.abs(data).max()/.85)
    with wave.open(str(folder/(name+'.wav')),'wb') as out:
        out.setparams((2,2,rate,0,'NONE',''))
        out.writeframes((data*32767).round().astype('<i2').tobytes())
