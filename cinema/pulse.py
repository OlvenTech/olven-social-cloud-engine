"""Original electronic underscoring and tactile slider transients."""
import numpy as np

def score(bed, fx, timing, sr):
    seq=timing['variant']
    def tap(bus,at,hz,decay,amp,pan=0):
        k=round(at*sr)
        x=np.arange(min(len(bus)-k,round(6*sr*decay)))/sr
        phase=2*np.pi*hz*x
        tone=np.sin(phase+.55*np.sin(phase*2.01)*np.exp(-x*15))
        tone*=amp*(1-np.exp(-x*540))*np.exp(-x/decay)
        bus[k:k+len(x)]+=tone[:,None]*np.sqrt([1-pan,1+pan])
    root=55*2**((seq%6)/12)
    step=60/(108+seq%13)
    for bar,at in enumerate(np.arange(.1,timing['outro_start']-1.8,4*step)):
        bass=root*2**([0,5,3,7][(bar+seq)%4]/12)
        tap(bed,at,bass,.48,.086)
        for i,off in enumerate([0,.75,1.5,2.75]):
            hz=bass*2**([24,31,36,39][(i+seq)%4]/12)
            tap(bed,at+step*off,hz,.15,.037,(-1)**i*.42)
            tap(bed,at+step*(off+.49),hz,.19,.011,-(-1)**i*.5)
    for start,*_ in timing['timeline'][:-1]:
        for i in range(4):
            tap(fx,start+.13*i,520+150*i,.022,.043)
