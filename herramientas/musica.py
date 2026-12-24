# Crea la música y el "¡huss!" del juego. Todo está compuesto y sintetizado aquí: no usa grabaciones de nadie.
# Uso: python3 herramientas/musica.py  (necesita numpy y ffmpeg)
import pathlib, subprocess, wave, numpy as np
SR = 44100; SALIDA = pathlib.Path(__file__).parent.parent / 'public/musica'; az = np.random.default_rng(7)
nota = lambda m: 440 * 2 ** ((m - 69) / 12)
seg = lambda s: np.arange(int(s * SR)) / SR

def filtro(x, lo=0, hi=22000, suave=0.15):  # pasa-banda por FFT
    f = np.fft.rfftfreq(len(x), 1 / SR); g = np.ones_like(f)
    if lo: g *= 1 / (1 + (lo / np.maximum(f, 1)) ** (1 / suave))
    if hi < 22000: g *= 1 / (1 + (f / hi) ** (1 / suave))
    return np.fft.irfft(np.fft.rfft(x) * g, len(x))
def env(n, a, d, forma=4.0):
    t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) * forma / d)
def sierra(f, t, voces=1, det=0.006):
    s = 0
    for v in range(voces):
        q = f * (1 + det * (v - (voces - 1) / 2)); fase = (q * t + az.random()) % 1; dt = np.broadcast_to(q / SR, t.shape)
        w = 2 * fase - 1; a = fase < dt; b = fase > 1 - dt; u = fase[a] / dt[a]; w[a] -= 2 * u - u ** 2 - 1; u = (fase[b] - 1) / dt[b]; w[b] -= u ** 2 + 2 * u + 1; s = s + w
    return s / voces
def bombo(fuerza=1): t = seg(0.34); f = 48 + 130 * np.exp(-t * 34); return fuerza * (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) + 0.25 * filtro(az.standard_normal(len(t)), 2000) * np.exp(-t * 260))
def palma(): t = seg(0.26); r = filtro(az.standard_normal(len(t)), 900, 7500); e = sum(np.where(t >= c, np.exp(-(t - c) * k), 0) for c, k in ((0, 190), (0.011, 190), (0.023, 26))); return 0.5 * r * e
def plato(d): t = seg(d); return 0.33 * filtro(az.standard_normal(len(t)), 7500) * np.exp(-t * 5 / d)
def conga(f): t = seg(0.2); return 0.6 * np.sin(2 * np.pi * np.cumsum(f * (1 + 0.5 * np.exp(-t * 60))) / SR) * np.exp(-t * 20)
def cencerro(m): t = seg(0.22); f = nota(m); s = np.sign(np.sin(2 * np.pi * f * t)) + np.sign(np.sin(2 * np.pi * f * 1.504 * t)); return 0.22 * filtro(s, 500, 5200) * np.exp(-t * 17)
def bajo(m, d): t = seg(d); f = nota(m); s = 0.8 * np.sin(2 * np.pi * f * t) + 0.5 * filtro(sierra(f, t, 2), 0, 620); return np.tanh(1.5 * s) * env(len(t), 0.004, d, 2.4)
def punteo(m, d=0.42): t = seg(d); f = nota(m); s = filtro(sierra(f, t, 3, 0.008), 0, 3800) + 0.6 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 14); return 0.42 * s * env(len(t), 0.003, d, 5)
def acorde(ms, d): t = seg(d); return sum(filtro(sierra(nota(m), t, 3, 0.01), 250, 3000) for m in ms) / len(ms) * env(len(t), 0.02, d, 1.4)
def metal(ms, d=0.3): t = seg(d); s = sum(sierra(nota(m), t, 3, 0.007) for m in ms) / len(ms); return 0.75 * filtro(s, 200, 4600) * env(len(t), 0.012, d, 3.4)

GRITOS = []
for f in sorted((pathlib.Path(__file__).parent / 'gritos').glob('*.wav')):  # "huss" sueltos, hechos con voces sintéticas
    with wave.open(str(f)) as w: GRITOS.append(np.frombuffer(w.readframes(w.getnframes()), '<i2') / 32768)
def huss(tono=1.0, dur=0.2, sube=1.42, cuales=(0, 4, 1, 2)):
    """'¡huss!' de un grupo de gente: una voz al frente y las demás detrás; el tono sube de golpe, como un grito corto."""
    n = int(dur * SR); total = np.zeros(n + int(0.02 * SR)); t = np.arange(n) / n
    for g, c in enumerate(cuales):
        x = GRITOS[c]; r = tono * (1 + 0.035 * (g % 3 - 1)) * (1.02 + (sube - 1.02) * np.minimum(1, t * 2.2) ** 0.8); p = np.cumsum(r); y = np.interp(p, np.arange(len(x)), x, right=0)
        ini = int(az.uniform(0, 0.012) * SR); total[ini:ini + n] += y * [1, 0.6, 0.35, 0.3][g % 4]
    total = total / np.abs(total).max(); total = 0.55 * total + 0.45 * filtro(total, 0, 5200)  # la "s" sin que lastime
    fin = int(0.03 * SR); total[-fin:] *= np.linspace(1, 0, fin); return np.tanh(total * 2.2) * 0.92

class Pista:
    def __init__(s, bpm, compases): s.p = 60 / bpm; s.n = int(compases * 4 * s.p * SR); s.b = {}
    def poner(s, bus, x, pulso, vol=1.0, pan=0.0):
        b = s.b.setdefault(bus, np.zeros((s.n, 2))); i = (int(round(pulso * s.p * SR)) + np.arange(len(x))) % s.n  # lo que sobra vuelve al inicio: bucle sin corte
        np.add.at(b, i, np.outer(x * vol, [min(1, 1 - pan), min(1, 1 + pan)]))
    def eco(s, bus, pulsos=0.75, fb=0.38, veces=4):
        o = s.b[bus].copy()
        for k in range(1, veces + 1): s.b[bus] += np.roll(o, int(pulsos * k * s.p * SR), 0)[:, ::(-1 if k % 2 else 1)] * fb ** k
    def sala(s, bus, vol=0.25, d=1.1):
        t = seg(d); ir = az.standard_normal((len(t), 2)) * np.exp(-t * 6 / d)[:, None]; N = s.n
        for c in (0, 1): h = np.fft.rfft(filtro(ir[:, c], 300, 6500), N); w = np.fft.irfft(np.fft.rfft(s.b[bus][:, c]) * h, N); s.b[bus][:, c] += vol * w / (np.abs(w).max() + 1e-9) * np.abs(s.b[bus][:, c]).max()
    def bombear(s, buses, fondo=0.35):
        t = (np.arange(s.n) / SR / s.p) % 1; g = fondo + (1 - fondo) * np.clip(t * 1.9, 0, 1) ** 1.3
        for b in buses:
            if b in s.b: s.b[b] *= g[:, None]
    def mezcla(s, vol): m = sum(s.b[b] * vol.get(b, 1) for b in s.b); m = np.tanh(m / np.percentile(np.abs(m), 99.7) * 0.95); return m / np.abs(m).max() * 0.89

def guardar(nombre, x):
    if x.ndim == 1: x = np.stack([x, x], 1)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libvorbis', '-q:a', '4', str(SALIDA / nombre)], input=x.astype('<f4').tobytes(), check=True)

GRITO = huss(); GRAVE = huss(0.72, 0.25); AGUDO = huss(1.14, 0.2)
def principal():
    P = Pista(126, 32); arm = [(45, [57, 60, 64]), (41, [57, 60, 65]), (48, [55, 60, 64]), (43, [55, 59, 62])]
    mel = [(0, 76), (0.75, 72), (1.5, 69), (2, 72), (2.75, 74), (3.5, 72)], [(0, 77), (0.75, 72), (1.5, 69), (2, 72), (3, 69)], [(0, 76), (0.75, 72), (1.5, 67), (2, 72), (2.75, 76), (3.5, 79)], [(0, 79), (0.75, 74), (1.5, 71), (2.5, 74), (3, 71), (3.5, 69)]
    for c in range(32):
        s = c // 8; b0 = c * 4; r, ac = arm[c % 4]; lleno = s in (1, 3); quieto = s == 2 and c % 8 < 4
        for b in range(4):
            if not quieto: P.poner('bombo', bombo(), b0 + b)
            if b % 2 and not quieto: P.poner('caja', palma(), b0 + b, 0.95)
            P.poner('plato', plato(0.13), b0 + b + 0.5, 0.9, 0.2)
            if lleno: [P.poner('plato', plato(0.035), b0 + b + k, 0.45, -0.3) for k in (0.25, 0.75)]
            if not quieto: P.poner('bajo', bajo(r - 12 if b < 3 else r - 5, P.p * 0.44), b0 + b + 0.5); P.poner('bajo', bajo(r, P.p * 0.2), b0 + b + 0.75, 0.7)
        for k, f in ((0.75, 210), (1.5, 280), (2.75, 210), (3.25, 330), (3.5, 280)): P.poner('conga', conga(f), b0 + k, 0.7, 0.35)
        if s != 0 or c >= 4: [P.poner('punteo', punteo(m), b0 + k, 0.85, 0.15 * (-1) ** i) for i, (k, m) in enumerate(mel[c % 4])]
        if lleno: [P.poner('cencerro', cencerro(m), b0 + k, 0.8, -0.35) for k, m in zip((0, 1, 1.5, 2.5, 3), (81, 81, 84, 81, 79))]
        P.poner('colchon', acorde(ac, P.p * 3.9), b0, 0.8 if quieto else 0.5)
        if c % 8 == 7: [P.poner('huss', x, b0 + k, v, q) for x, k, v, q in ((GRITO, 2, 0.9, -0.3), (GRITO, 2.5, 0.9, 0.3), (AGUDO, 3, 1, 0))]
        if c % 8 == 7: t = seg(P.p * 4); P.poner('sube', filtro(az.standard_normal(len(t)), 1800, 9000) * (t / t[-1]) ** 2.4, b0, 0.35); [P.poner('caja', palma(), b0 + 3 + k / 4, 0.5 + k * 0.12) for k in range(4)]
    P.eco('punteo'); P.sala('punteo', 0.2); P.sala('huss', 0.25, 0.8); P.sala('colchon', 0.3); P.bombear(['bajo', 'colchon', 'punteo', 'cencerro'])
    guardar('principal.ogg', P.mezcla({'bombo': 0.95, 'caja': 0.75, 'plato': 0.5, 'bajo': 0.62, 'conga': 0.5, 'punteo': 0.42, 'cencerro': 0.42, 'colchon': 0.5, 'huss': 0.62, 'sube': 0.5}))
def fiesta():
    P = Pista(134, 16); arm = [(48, [60, 64, 67]), (43, [59, 62, 67]), (45, [60, 64, 69]), (41, [60, 65, 69])]; rit = (0, 0.75, 1.5, 2.5, 3.25)
    for c in range(16):
        b0 = c * 4; r, ac = arm[c % 4]
        for b in range(4):
            P.poner('bombo', bombo(), b0 + b); P.poner('plato', plato(0.12), b0 + b + 0.5, 1, 0.2); [P.poner('plato', plato(0.03), b0 + b + k, 0.5, -0.3) for k in (0.25, 0.75)]; P.poner('bajo', bajo(r - 12, P.p * 0.42), b0 + b + 0.5); P.poner('bajo', bajo(r - 5, P.p * 0.2), b0 + b + 0.75, 0.7)
        [P.poner('caja', palma(), b0 + k, v) for k, v in ((0.75, 0.6), (1, 1), (2.5, 0.6), (3, 1))]
        [P.poner('metal', metal(ac if i % 2 else [m + 12 for m in ac]), b0 + k, 0.9) for i, k in enumerate(rit)]
        [P.poner('punteo', punteo(ac[i % 3] + 12 + 12 * (i // 4 % 2), 0.25), b0 + i * 0.5, 0.7, 0.3 * (-1) ** i) for i in range(8)]
        [P.poner('conga', conga(f), b0 + k, 0.8, 0.3) for k, f in ((0.5, 280), (1.25, 330), (1.75, 210), (2.75, 330), (3.5, 280))]
        if c % 2: [P.poner('huss', x, b0 + k, 0.9) for x, k in ((GRITO, 2), (AGUDO, 3))]
    P.eco('punteo'); P.sala('metal', 0.22); P.sala('huss', 0.2, 0.7); P.bombear(['bajo', 'punteo'])
    guardar('fiesta.ogg', P.mezcla({'bombo': 0.95, 'caja': 0.75, 'plato': 0.5, 'bajo': 0.6, 'metal': 0.62, 'punteo': 0.4, 'conga': 0.5, 'huss': 0.55}))
def tension():
    P = Pista(100, 8)
    for c in range(8):
        b0 = c * 4; r = 33 + (c % 4 == 3)
        for b in range(8): P.poner('bajo', bajo(r + (12 if b % 4 == 3 else 0), P.p * 0.4), b0 + b * 0.5, 0.9 if b % 2 == 0 else 0.6); P.poner('plato', plato(0.03), b0 + b * 0.5 + 0.25, 0.7, 0.3 * (-1) ** b)
        for b in (0, 0.35, 2, 2.35): P.poner('bombo', bombo(1.1 if b % 2 == 0 else 0.7), b0 + b)
        P.poner('colchon', acorde([57 + (c % 4 == 3), 60, 63], P.p * 4), b0, 0.9); P.poner('metal', metal([45, 51], 0.5), b0 + 3, 0.8)
        if c % 2: P.poner('huss', GRAVE, b0 + 2, 0.9)
    P.sala('metal', 0.4, 1.8); P.sala('colchon', 0.3); P.sala('huss', 0.4, 1.5)
    guardar('tension.ogg', P.mezcla({'bajo': 0.7, 'plato': 0.4, 'colchon': 0.6, 'metal': 0.6, 'huss': 0.5}))
def baile():  # 8 compases exactos a 140: el juego sincroniza los pasos con esto
    P = Pista(140, 8); arm = [(40, [59, 64, 67]), (36, [60, 64, 67]), (43, [59, 62, 67]), (38, [57, 62, 66])]
    riff = [(0, 76), (0.5, 76), (1, 79), (1.75, 76), (2.5, 74), (3, 71)], [(0, 72), (0.5, 72), (1, 76), (1.75, 72), (2.5, 71), (3, 67)], [(0, 71), (0.5, 71), (1, 74), (1.75, 79), (2.5, 74), (3, 71)], [(0, 74), (0.5, 74), (1, 78), (1.75, 81), (2.5, 78), (3, 74), (3.5, 78)]
    for c in range(8):
        b0 = c * 4; r, ac = arm[c % 4]; alto = 12 if c > 3 else 0
        for b in range(4):
            P.poner('bombo', bombo(1.05), b0 + b); P.poner('plato', plato(0.12), b0 + b + 0.5, 1, 0.2); [P.poner('plato', plato(0.03), b0 + b + k, 0.5, -0.3) for k in (0.25, 0.75)]
            P.poner('bajo', bajo(r - 12, P.p * 0.4), b0 + b + 0.5); P.poner('bajo', bajo(r, P.p * 0.2), b0 + b + 0.75, 0.75)
            if b % 2: P.poner('caja', palma(), b0 + b)
        [P.poner('punteo', punteo(m + alto, 0.3), b0 + k, 0.95, 0.2 * (-1) ** i) for i, (k, m) in enumerate(riff[c % 4])]; [P.poner('metal', metal(ac, 0.22), b0 + k, 0.9) for k in (0.75, 1.5, 2.75, 3.5)]
        [P.poner('conga', conga(f), b0 + k, 0.8, 0.3) for k, f in ((0.75, 280), (1.75, 330), (2.25, 210), (3.75, 330))]
    for v in range(4):  # huss huss huss · huss huss huss · huss huss huss huss huss huss huss
        for i, k in enumerate(PATRON): P.poner('huss', AGUDO if k in (2, 6, 14) else GRITO, v * 8 + k / 2, 1, 0.25 * (-1) ** i)
    P.eco('punteo'); P.sala('metal', 0.2); P.sala('huss', 0.18, 0.6); P.bombear(['bajo', 'punteo', 'metal'])
    guardar('baile.ogg', P.mezcla({'bombo': 0.95, 'caja': 0.75, 'plato': 0.45, 'bajo': 0.6, 'metal': 0.4, 'punteo': 0.42, 'conga': 0.45, 'huss': 0.95}))
PATRON = (0, 1, 2, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14)  # en corcheas; el juego usa el mismo para los letreros
def grupo(nombre, golpes, dur):  # los gritos que suenan cada vez que alguien pasa o se va
    x = np.zeros(int(dur * SR))
    for t, g, k in golpes:
        for y, v in ((g, 1.0), (bombo(), 0.5 * k), (palma(), 0.4 * k)): i = int(t * SR); m = min(len(y), len(x) - i); x[i:i + m] += y[:m] * v
    e = seg(0.5); ir = az.standard_normal(len(e)) * np.exp(-e * 13); h = np.fft.irfft(np.fft.rfft(x, len(x) * 2) * np.fft.rfft(filtro(ir, 500, 7000), len(x) * 2))[:len(x)]; x = x + 0.22 * h / np.abs(h).max(); guardar(nombre, np.tanh(x * 1.25) / np.tanh(np.abs(x).max() * 1.25) * 0.93)
TRES = (0, 0.245, 0.44)
SALIDA.mkdir(parents=True, exist_ok=True)
grupo('pasa.ogg', [(t + v, AGUDO if t > 0.4 else GRITO, 1) for v in (0, 0.98) for t in TRES], 2.0)
grupo('trio.ogg', [(t, AGUDO if t > 0.4 else GRITO, 1) for t in TRES], 1.0)
grupo('fuera.ogg', [(t, g, 0.6) for t, g in zip(TRES, (huss(0.9), huss(0.78, 0.23, 1.1), huss(0.62, 0.33, 0.8)))], 1.3)
principal(); fiesta(); tension(); baile(); print('Música lista en', SALIDA)
