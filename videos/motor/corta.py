# corta.py <carpeta del video>: corta las tomas en frases, las acelera (agudo) y deja su nivel por cuadro y sus palabras
import sys,json,subprocess,os
import numpy as np
from scipy.signal import resample_poly
from fractions import Fraction
from scipy.io import wavfile
D=sys.argv[1]+'/'; O=D+'salida/voz/'; os.makedirs(O,exist_ok=True); SR=48000
def lee(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout,np.float32).copy()
exec(open(D+'frases.py').read()) # P: agudo de cada toma · ROL: quién habla · F: dónde empieza y acaba cada frase
T={k:lee(D+globals().get('ARCHIVO',{}).get(k,k)+'.mp3') for k in P}; R={} # ARCHIVO: dos personajes con la misma toma
for n,(rol,a,b,pal) in F.items():
    x=T[rol][int(a*SR):int(b*SR)]; h=480; env=np.array([np.abs(x[i:i+h]).max() for i in range(0,len(x),h)]); u=max(.012,env.max()*.035)
    v=np.where(env>u)[0]; i0=max(0,v[0]-3); i1=min(len(env),v[-1]+7)
    # pausas de más de 0.13 s se acortan
    q=0; keep=[]; mapa={}; 
    for i in range(i0,i1):
        q=q+1 if env[i]<=u else 0
        mapa[i]=len(keep)
        if q<=13: keep.append(i)
    y=np.concatenate([x[i*h:(i+1)*h] for i in keep]); k=P[rol]
    f=int(.004*SR); y[:f]*=np.linspace(0,1,f); f=int(.02*SR); y[-f:]*=np.linspace(1,0,f)
    if k!=1: fr=Fraction(1/k).limit_denominator(100); y=resample_poly(y,fr.numerator,fr.denominator)
    rms=np.sqrt(np.mean(y[np.abs(y)>.01]**2)); y=y/rms*.16; y=np.tanh(y*1.1)/1.1
    w=[]; 
    for t,s in pal:
        i=int((s-a)*100); i=min(max(i,i0),i1-1); w.append([t,round(mapa[i]/100/k,3)])
    e=[]; hop=SR/30
    for i in range(int(len(y)/hop)+1): z=y[int(i*hop):int((i+1)*hop)]; e.append(round(float(min(1,np.sqrt(np.mean(z**2)) /.23)) if len(z) else 0,3))
    wavfile.write(O+n+'.wav',SR,(np.clip(y,-1,1)*32767).astype(np.int16)); R[n]={'rol':ROL.get(rol,globals().get('ARCHIVO',{}).get(rol,rol)),'dur':round(len(y)/SR,3),'pal':w,'env':e}
    print(n,rol,R[n]['dur'],w)
json.dump(R,open(O+'voces.json','w'),ensure_ascii=False)
print('total',sum(v['dur'] for v in R.values()))
