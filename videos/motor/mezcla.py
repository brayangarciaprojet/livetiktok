# mezcla.py <carpeta del video> info.json salida.wav — música + batería, voces, efectos y el HUSS / remix del usuario
import sys,json,subprocess,os; P=sys.argv[1]+'/salida/'; R=os.path.abspath(os.path.dirname(__file__)+'/../..')+'/'
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfilt,fftconvolve
SR=48000; I=json.load(open(sys.argv[2])); D=I['dura']; N=int((D)*SR)
def lee(f,ch=2): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac',str(ch),'-ar',str(SR),'-'],capture_output=True).stdout,np.float32).reshape(-1,ch).T.copy()
def pon(b,x,t,v=1):
    i=int(t*SR); 
    if i<0: x=x[:,-i:]; i=0
    n=min(x.shape[1],b.shape[1]-i)
    if n>0: b[:,i:i+n]+=x[:,:n]*v
rms=lambda x: np.sqrt(np.mean(x[np.abs(x)>.01]**2)) if np.any(np.abs(x)>.01) else .1
B=60/144; D0=I['D0']
# música: fondo hasta el baile; el primer pulso cae justo en el cuadro 0
mus=np.zeros((2,N)); f=lee(R+'mis-sonidos/fondo.mp3'); f=f[:,int((0.020+0.0324)*SR):]; f=f/rms(f)*.13; n=int(D0*SR)+400; x=f[:,:n].copy(); x[:,-600:]*=np.linspace(1,0,600); pon(mus,x,0)
# batería: bombo, palma y platillo sobre la cuadrícula de los cortes
rng=np.random.default_rng(3); T=lambda s: np.arange(int(s*SR))/SR
k=T(.26); bombo=np.sin(2*np.pi*(48*k+ (150-48)/38*(1-np.exp(-38*k))))*np.exp(-k*13); bombo[:120]+=rng.normal(0,.25,120)*np.linspace(1,0,120)
p=T(.2); hp=butter(2,[900,5200],'band',fs=SR,output='sos'); palma=sosfilt(hp,rng.normal(0,1,len(p)))*(np.exp(-p*26)+.6*np.exp(-np.abs(p-.012)*300)); h=T(.05); hh=sosfilt(butter(2,8000,'high',fs=SR,output='sos'),rng.normal(0,1,len(h)))*np.exp(-h*90)
bat=np.zeros((2,N)); est=lambda m,p=0: np.stack([m*(1-max(0,p)),m*(1+min(0,p))])
CALLA=[(a-.05,b,*v) for a,b,*v in I.get('calla') or ([I['leon']] if 'leon' in I else [])]; suena=lambda t: not any(a<=t<b for a,b,*_ in CALLA) # tramos sin batería y con la música bajita: [desde, hasta, volumen]
i=0
while i*B/2<D0-.05:
    t=i*B/2
    if suena(t):
        if i%2==0 and (i//2)%4 in (0,2) or i%8==5: pon(bat,est(bombo),t,.5)
        if i%4==2: pon(bat,est(palma),t,.2)
        pon(bat,est(hh,.4 if i%2 else -.4),t,.10 if i%2 else .06)
    i+=1
D1,D2=I.get('D1'),I.get('D2') # si el baile se corta antes del final (D1), el fondo y la batería vuelven en D2
if D2: x=f[:,:N-int(D2*SR)].copy(); x[:,-600:]*=np.linspace(1,0,min(600,x.shape[1])); pon(mus,x,D2)
i=0
while D2 and D2+i*B/2<D-.05:
    t=D2+i*B/2
    if suena(t):
        if i%2==0 and (i//2)%4 in (0,2) or i%8==5: pon(bat,est(bombo),t,.5)
        if i%4==2: pon(bat,est(palma),t,.2)
        pon(bat,est(hh,.4 if i%2 else -.4),t,.10 if i%2 else .06)
    i+=1
for a,b,*v in CALLA:
    e=np.ones(N); q=lambda t:int(t*SR); e[q(a):q(b)]=v[0] if v else .16; w=np.hanning(1200); e=np.convolve(e,w/w.sum(),'same'); mus*=e
ba=lee(R+'mis-sonidos/baile.mp3'); ba=ba[:,int(.42*SR):]; ba=ba/rms(ba)*.2; x=ba[:,:int(((D1 or D)-D0)*SR)].copy()
# al cerrar, la canción baja para que se entienda la despedida y termina en seco (vuelve a empezar)
e=np.ones(x.shape[1]); c=int((I['cierre']-D0)*SR)
if not D1: e[c:]=np.maximum(.42,1-np.arange(len(e)-c)/(SR*.25))
x*=e; x[:,-500:]*=np.linspace(1,0,500); pon(mus,x,D0)
voz=np.zeros((2,N))
for v in I['linea']:
    sr,y=wavfile.read(P+'voz/'+v['n']+'.wav'); y=y.astype(np.float32)/32768
    if v['rol']=='fantasma': # voz de ultratumba: tiembla un poco y deja eco
        k=np.arange(len(y))/SR; y=y*(1+.16*np.sin(2*np.pi*5.5*k)); q=int(.9*SR); w=np.concatenate([y,np.zeros(q)]); eco=np.random.default_rng(5).normal(0,1,q)*np.exp(-np.arange(q)/SR*5); eco/=np.sqrt((eco**2).sum()); e2=fftconvolve(w,eco)[:len(w)]; y=(w+e2*.34).astype(np.float32); y[-SR//50:]*=np.linspace(1,0,SR//50)
    g={'rigo':1.12,'mujer':1.05,'gps':1.05}.get(v['rol'],1.0)*v.get('v',1); pon(voz,np.stack([y,y]),v['t'],g)
# un cuarto pequeño para que la voz no suene seca
ir=rng.normal(0,1,(2,int(.22*SR)))*np.exp(-np.arange(int(.22*SR))/SR*26); ir/=np.sqrt((ir**2).sum(1,keepdims=True)); voz+=np.stack([fftconvolve(voz[c],ir[c])[:N] for c in (0,1)])*.055
fx=np.zeros((2,N)); hus=np.zeros((2,N)); C={}
# sonidos hechos aquí: grillos, latido y el silbidito del que duerme
def hecho(n):
    if n=='grillo':
        x=np.zeros(int(.62*SR)); g=T(.035); c=np.sin(2*np.pi*4300*g)*np.hanning(len(g))
        for i in range(9): j=int((i*.05+(i//3)*.055)*SR); x[j:j+len(g)]+=c[:max(0,len(x)-j)]*.8
    elif n=='latido':
        k=T(.5); x=np.sin(2*np.pi*(46*k+1.6*(1-np.exp(-30*k))))*np.exp(-k*11); y=np.zeros(len(k)); j=int(.17*SR); y[j:]=x[:-j]*.75; x=x+y
    elif n=='silbido':
        a=T(.55); b=T(.5); x=np.concatenate([np.sin(2*np.pi*np.cumsum(1500+900*(a/.55)**1.5)/SR)*np.hanning(len(a))*.35,np.zeros(int(.12*SR)),np.sin(2*np.pi*np.cumsum(2300-1250*(b/.5))/SR)*np.hanning(len(b))*.45])
    elif n=='tension': # un zumbido grave que crece, para el suspenso
        a=T(5.0); x=sum(np.sign(np.sin(2*np.pi*q*a))*.18+np.sin(2*np.pi*q*a)*.5 for q in (55,55.7,77.8,116.5))*np.minimum(1,a/.5)*(.35+.65*a/5)*(.75+.25*np.sin(2*np.pi*5.5*a)); x=sosfilt(butter(2,420,fs=SR,output='sos'),x)*.5; x[-9600:]*=np.linspace(1,0,9600)
    elif n=='goteo':
        a=T(.3); x=np.sin(2*np.pi*np.cumsum(900+1500*np.exp(-a*30))/SR)*np.exp(-a*18)*.6
    elif n=='eructo': # áspero y grave, con la boca que se abre y se cierra
        a=T(.62); f=np.cumsum(92+38*np.sin(np.pi*a/.62)+9*np.sin(2*np.pi*27*a)+rng.normal(0,14,len(a)))/SR; x=(2*(f%1)-1)*(.7+.3*np.sign(np.sin(2*np.pi*31*a))); y=sosfilt(butter(2,[330,760],'band',fs=SR,output='sos'),x)*1.5+sosfilt(butter(2,240,fs=SR,output='sos'),x)*.8; x=y*np.minimum(1,a/.03)*np.minimum(1,(.62-a)/.12)
    elif n=='chillido': # alguien que se resbala por un vidrio
        a=T(.75); x=np.sin(2*np.pi*np.cumsum(1250-620*(a/.75)**1.4+90*np.sin(2*np.pi*13*a)*np.sin(2*np.pi*3*a))/SR); x=np.tanh(x*2)*.3*np.minimum(1,a/.05)*np.minimum(1,(.75-a)/.1)*(.6+.4*np.sin(2*np.pi*17*a))
    elif n=='despertador': # campanillas de reloj de mesa
        a=T(1.4); k=(a*23)%1/23; x=np.zeros(len(a)); d=np.where((a*23).astype(int)%2,1.0,1.09)
        for f,g in ((2050,1),(3120,.6),(4680,.35),(6300,.2)): x+=np.sin(2*np.pi*f*d*k)*g*np.exp(-k*34)
        x=x*.42*np.minimum(1,(1.4-a)/.1)
    elif n=='mugido': # una vaca ofendida
        a=T(.95); f=np.interp(a,[0,.18,.6,.95],[128,176,158,112])*(1+.012*np.sin(2*np.pi*6*a)); x=2*(np.cumsum(f)/SR%1)-1; y=0
        for c,w,g in ((330,160,1.3),(720,260,.8),(2300,700,.12)): y=y+sosfilt(butter(2,[c-w/2,c+w/2],'band',fs=SR,output='sos'),x)*g
        x=y*np.minimum(1,a/.08)*np.minimum(1,(.95-a)/.25)*1.3
    elif n=='globo': # un globo que se desinfla dando vueltas
        a=T(1.6); f=np.cumsum(np.interp(a,[0,.25,1.3,1.6],[330,560,250,95])*(1+.16*np.sin(2*np.pi*5.2*a))+rng.normal(0,30,len(a)))/SR; x=(2*(f%1)-1)*(.62+.38*np.sign(np.sin(2*np.pi*43*a))); x=(sosfilt(butter(2,[420,2600],'band',fs=SR,output='sos'),x)+rng.normal(0,.12,len(a)))*.75*np.minimum(1,a/.03)*np.minimum(1,(1.6-a)/.15)
    elif n=='zumbido': # una abeja
        a=T(1.0); f=np.cumsum(215+26*np.sin(2*np.pi*3.1*a)+8*np.sin(2*np.pi*23*a))/SR; x=sosfilt(butter(2,[180,1700],'band',fs=SR,output='sos'),2*(f%1)-1)*.6*np.minimum(1,a/.08)*np.minimum(1,(1-a)/.2)
    elif n=='chicharra': # el botón de «no» de los concursos
        a=T(.62); x=(np.sign(np.sin(2*np.pi*139*a))+np.sign(np.sin(2*np.pi*186*a))*.7)*.33*np.minimum(1,a/.005)*np.minimum(1,(.62-a)/.05); x=sosfilt(butter(2,2600,fs=SR,output='sos'),x)
    elif n in ('cacareo','pio'): # co, co, co, ¡cooo! · pío, pío
        G=[(0,.09,1),(.16,.09,1),(.32,.09,1),(.48,.34,1.5)] if n=='cacareo' else [(0,.12,1),(.2,.15,1.1)]; x=np.zeros(int(.86*SR))
        for i,d,k in G:
            g=T(d); f=np.interp(g/d,[0,.35,1],[520*k,760*k,470*k] if n=='cacareo' else [2700,4300,3100]); y=np.cumsum(f)/SR; y=(sosfilt(butter(2,[700,2900],'band',fs=SR,output='sos'),2*(y%1)-1)*1.1 if n=='cacareo' else np.sin(2*np.pi*y)*.5)*np.sin(np.pi*g/d)**.6; j=int(i*SR); x[j:j+len(y)]+=y
    elif n=='crujido': # cascarón que se rompe
        x=np.zeros(int(.42*SR))
        for i in range(15): g=T(.02); j=int((.4*(i/15)**.8)*SR); y=rng.normal(0,1,len(g))*np.exp(-g*330)*(.35+.5*rng.random()); x[j:j+len(y)]+=y[:len(x)-j]
    elif n=='mordida': # crac: algo crocante que se muerde
        x=np.zeros(int(.34*SR))
        for i in range(26): g=T(.018); j=int((.26*(i/26)**.75)*SR); y=rng.normal(0,1,len(g))*np.exp(-g*(260+rng.random()*200))*(1.15-i/30)*(.5+.5*rng.random()); x[j:j+len(y)]+=y
        x=sosfilt(butter(2,[900,7500],'band',fs=SR,output='sos'),x)*1.6
    elif n=='lata': # una gaseosa que se abre: tac, psssss
        a=T(.8); x=sosfilt(butter(2,[3800,11000],'band',fs=SR,output='sos'),rng.normal(0,1,len(a)))*np.exp(-a*5)*.9*np.minimum(1,a/.03); k=T(.04); x[:len(k)]+=np.sin(2*np.pi*1900*k)*np.exp(-k*110)*1.1+rng.normal(0,.5,len(k))*np.exp(-k*150)
    elif n=='sorbo': # glu, glu, glu
        x=np.zeros(int(.8*SR))
        for i in range(3): g=T(.17); y=np.sin(2*np.pi*np.cumsum(np.interp(g/.17,[0,.35,1],[210,520,260]))/SR)*np.sin(np.pi*g/.17)**.8*.8; j=int(i*.25*SR); x[j:j+len(y)]+=y
    elif n=='ronquido': # jjjjjrrr… fiuuu
        a=T(.95); f=np.cumsum(78+10*np.sin(2*np.pi*3*a)+rng.normal(0,20,len(a)))/SR; y=(2*(f%1)-1)*(.55+.45*np.sign(np.sin(2*np.pi*24*a)))+rng.normal(0,.35,len(a)); y=(sosfilt(butter(2,[180,520],'band',fs=SR,output='sos'),y)*1.5+sosfilt(butter(2,[1000,1700],'band',fs=SR,output='sos'),y)*.5)*np.sin(np.pi*np.minimum(1,a/.95))**.7
        b=T(.6); z=(np.sin(2*np.pi*np.cumsum(1350-600*b/.6)/SR)*.22+sosfilt(butter(2,[900,2200],'band',fs=SR,output='sos'),rng.normal(0,1,len(b)))*.18)*np.sin(np.pi*b/.6); x=np.concatenate([y,np.zeros(int(.12*SR)),z])
    elif n=='tripa': # una barriga que ruge de hambre
        a=T(1.7); f=np.interp(a,[0,.25,.6,.9,1.25,1.7],[70,125,82,150,96,58])*(1+.09*np.sin(2*np.pi*9*a)); y=(2*(np.cumsum(f)/SR%1)-1)*(.5+.5*np.sin(2*np.pi*np.cumsum(17+9*np.sin(2*np.pi*1.7*a))/SR)); q=np.interp(a,[0,.3,.7,1.1,1.7],[260,620,330,760,240]); x=np.zeros(len(a))
        for c in (240,420,640,880): x+=sosfilt(butter(2,[c*.8,c*1.2],'band',fs=SR,output='sos'),y)*np.exp(-((q-c)/170)**2)
        x=np.tanh((x*2.4+sosfilt(butter(2,150,fs=SR,output='sos'),y)*.7)*1.5)*.8*np.minimum(1,a/.06)*np.minimum(1,(1.7-a)/.3)
    elif n=='viento': # viento frío de madrugada
        a=T(4.5); y=rng.normal(0,1,len(a)); q=(1+np.sin(2*np.pi*.31*a-1))/2; x=sosfilt(butter(2,[300,620],'band',fs=SR,output='sos'),y)*(1-q)+sosfilt(butter(2,[620,1150],'band',fs=SR,output='sos'),y)*q; x=x*(.5+.5*q)*.9*np.minimum(1,a/.5)*np.minimum(1,(4.5-a)/.8)
    elif n=='buho': # uh, uuuh
        x=np.zeros(int(1.0*SR))
        for i,d in ((0,.2),(.34,.6)): g=T(d); y=np.sin(2*np.pi*np.cumsum(395-45*g/d+5*np.sin(2*np.pi*7*g))/SR)*np.sin(np.pi*g/d)**.7*.6; j=int(i*SR); x[j:j+len(y)]+=y[:len(x)-j]
    elif n=='teremin': # el lamento de las películas de fantasmas
        a=T(3.2); f=np.interp(a,[0,.5,.9,1.5,2.0,3.2],[440,660,622,880,830,415])*(1+.022*np.sin(2*np.pi*6.2*a)); c=2*np.pi*np.cumsum(f)/SR; x=(np.sin(c)+.25*np.sin(2*c)+.08*np.sin(3*c))*.42*np.minimum(1,a/.15)*np.minimum(1,(3.2-a)/.6)
    elif n=='noir': # saxofón de película de detectives
        x=np.zeros(int(3.0*SR))
        for i,d,q in ((0,.3,293.7),(.3,.3,349.2),(.6,.42,440),(1.02,1.7,415.3)):
            g=T(d); f=np.cumsum(q*(1-.05*np.exp(-g*16))*(1+.011*np.sin(2*np.pi*5.4*g)*np.minimum(1,g/.3)))/SR; y=sosfilt(butter(2,[260,1500],'band',fs=SR,output='sos'),2*(f%1)-1)+rng.normal(0,.035,len(g)); y*=np.minimum(1,g/.05)*np.minimum(1,(d-g)/min(.5,d*.4))*.8; j=int(i*SR); x[j:j+len(y)]+=y[:len(x)-j]
    else: return None
    return np.tile(x.astype(np.float32),(2,1))
MU=['frenazo','resorte','disco','tachan','drama','trombon','corneta','caja','barrido','bum','platillo','rugido','fanfarria','risa','carcajadas','ovacion','abucheo','ternura','asombro']
for s in I['sonidos']:
    n=s['n']
    if n=='baile': continue
    if n=='cambio':
        x=lee(R+'mis-sonidos/cambio.mp3')[:,int(.13*SR):int(.87*SR)]; x=x/rms(x)*.24; pon(hus,x,s['t'],1.0); continue
    if n not in C and hecho(n) is not None: C[n]=hecho(n)*.62
    if n not in C:
        x=lee(R+'public/efectos/'+n+'.mp3') if n in MU else np.tile(np.fromfile(P+'fx/'+n+'.f32',np.float32),(2,1)); pk=np.abs(x).max(); C[n]=x*min(1.6,(.62 if n in MU else .5)/max(pk,.01)) if n in MU else x*.62
    x=C[n]; 
    if 'dura' in s:
        m=int(s['dura']*SR); x=x[:,:m].copy(); q=min(x.shape[1],int(.25*SR)); x[:,-q:]*=np.linspace(1,0,q)**1.5
    pan=(hash((n,round(s['t'],2)))%7-3)/3*.0
    pon(fx,x,s['t'],s['v']*.8)
# la música y los efectos se agachan cuando alguien habla
en=np.abs(voz).max(0); w=int(.03*SR); en=np.convolve(en,np.ones(w)/w,'same'); ac=np.minimum(1,en/.05); s1=int(.09*SR); ac=np.convolve(ac,np.hanning(s1)/np.hanning(s1).sum(),'same')
hen=np.minimum(1,np.abs(hus).max(0)*20); hen=np.convolve(hen,np.hanning(s1)/np.hanning(s1).sum(),'same')
mix=(mus*1.0+bat*.9)*(1-.44*ac)*(1-.5*hen)+fx*(1-.28*ac)*.8+hus*1.1+voz*1.55
# compresor suave y tope
g=np.abs(mix).max(0); w=int(.012*SR); g=np.convolve(g,np.ones(w)/w,'same'); mix*=np.where(g>.32,(g/.34)**-.34,1); mix=np.tanh(mix*1.02)
mix=mix/np.abs(mix).max()*.97; wavfile.write(sys.argv[3],SR,(mix.T*32767).astype(np.int16))
print('ok',D)
