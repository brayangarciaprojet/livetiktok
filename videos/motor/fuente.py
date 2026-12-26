# convierte la letra del juego al formato de three.js para hacer letras 3D (necesita fonttools y brotli)
import json
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
f=TTFont('../../public/fuentes/titular.woff2'); gs=f.getGlyphSet(); c=f.getBestCmap(); G={}
for ch in ' ABCDEFGHIJKLMNOPQRSTUVWXYZÁÉÍÓÚÑabcdefghijklmnopqrstuvwxyzáéíóúñ¡!¿?0123456789+#…':
    n=c[ord(ch)]; p=DecomposingRecordingPen(gs); gs[n].draw(p); o=[]
    for op,a in p.value:
        if op=='moveTo': o.append('m %d %d'%a[0]); ini=a[0]
        elif op=='lineTo': o.append('l %d %d'%a[0])
        elif op=='qCurveTo':
            pts=list(a)
            if pts[-1] is None: # contorno sin puntos sobre la curva
                pts=pts[:-1]; ini=((pts[-1][0]+pts[0][0])/2,(pts[-1][1]+pts[0][1])/2); o.append('m %.1f %.1f'%ini); pts=pts+[ini]
            for i in range(len(pts)-1):
                ctl=pts[i]; fin=pts[i+1] if i==len(pts)-2 else ((pts[i][0]+pts[i+1][0])/2,(pts[i][1]+pts[i+1][1])/2)
                o.append('q %.1f %.1f %.1f %.1f'%(fin[0],fin[1],ctl[0],ctl[1]))
        elif op=='closePath': o.append('l %.1f %.1f'%tuple(ini))
    G[ch]={'ha':gs[n].width,'x_min':0,'x_max':gs[n].width,'o':' '.join(o)}
h=f['hhea']; json.dump({'glyphs':G,'familyName':'Titular','ascender':h.ascent,'descender':h.descent,'underlinePosition':-100,'underlineThickness':50,'boundingBox':{'xMin':0,'xMax':1000,'yMin':h.descent,'yMax':h.ascent},'resolution':f['head'].unitsPerEm},open('titular.json','w'),ensure_ascii=False); print(len(G),f['head'].unitsPerEm)
