# faz as músicas de teste que os outros testes sobem: batida simples, com refrão mais cheio
import os,wave
import numpy as np
def som(nome,bpm,seg):
    fs=22050; y=np.zeros(int(fs*seg)); q=60/bpm; r=np.random.default_rng(3)
    def por(t,s):
        i=int(t*fs); n=min(len(s),len(y)-i)
        if n>0: y[i:i+n]+=s[:n]
    k=np.arange(int(.16*fs))/fs; bumbo=np.sin(2*np.pi*(55*k+30*(1-np.exp(-k*30))/30))*np.exp(-k*18); caixa=r.normal(size=len(k))*np.exp(-k*26)*.5; chimbal=r.normal(size=int(.03*fs))*np.exp(-np.arange(int(.03*fs))/fs*120)*.25
    n=int(seg/q)
    for i in range(n):
        t=.5+i*q; cheio=(i//32)%2==1; por(t,bumbo if i%2==0 or cheio else caixa); por(t+q/2,chimbal)
        if i%2: por(t,caixa)
        if cheio: f=220*2**((i*7%12)/12); s=np.arange(int(q*fs*.9))/fs; por(t,.22*np.sign(np.sin(2*np.pi*f*s))*np.exp(-s*4))
    with wave.open(f'/tmp/{nome}.wav','wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(fs); w.writeframes((np.clip(y/np.abs(y).max(),-1,1)*30000).astype('<i2').tobytes())
if __name__=='__main__':
    for a in (('Samba lento',118,60),('Outra faixa',140,58)):
        if not os.path.exists(f'/tmp/{a[0]}.wav'): som(*a)
