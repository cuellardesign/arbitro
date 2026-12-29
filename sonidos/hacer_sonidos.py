"""Fabrica los tres sonidos desde cero, sin grabaciones de nadie:  python hacer_sonidos.py  (necesita numpy)"""
import wave
from pathlib import Path

import numpy as np

HZ = 32000
azar = np.random.default_rng(9)


def tiempo(s):
    return np.arange(int(s * HZ)) / HZ


def banda(x, bajo, alto, caida=.35):
    """Deja pasar lo que hay entre dos frecuencias, con los bordes suaves."""
    f = np.fft.rfftfreq(len(x), 1 / HZ) + 1e-6
    m = np.exp(-np.clip(np.log(bajo / f), 0, None) ** 2 / caida ** 2 - np.clip(np.log(f / alto), 0, None) ** 2 / caida ** 2)
    return np.fft.irfft(np.fft.rfft(x) * m, len(x))


def tramos(t, *puntos):
    return np.interp(t, *zip(*puntos))


def estadio(x, cola, cuanto):
    """El eco de un campo lleno: ruido que se apaga."""
    t = tiempo(cola)
    eco = banda(azar.standard_normal(len(t)) * np.exp(-t * 6.2 / cola), 180, 3200)
    eco /= np.sqrt((eco ** 2).sum())
    n = len(x) + len(eco)
    mojado = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(eco, n), n)[:len(x)]
    return x + cuanto * mojado * x.std() / (mojado.std() + 1e-9)


def pitido(dura):
    """Silbato con bola: al girar, sube y baja el tono y corta el aire unas 35 veces por segundo."""
    t = tiempo(dura)
    giro = 2 * np.pi * np.cumsum(tramos(t, (0, 25), (.08, 36), (dura, 33)) + 1.5 * np.sin(2 * np.pi * 5 * t)) / HZ
    fase = 2 * np.pi * np.cumsum(tramos(t, (0, 2450), (.03, 2900), (dura - .05, 2920), (dura, 2600)) + 110 * np.sin(giro)) / HZ
    tono = np.sin(fase) + .22 * np.sin(2 * fase + .4) + .08 * np.sin(3 * fase)
    aire = banda(azar.standard_normal(len(t)), 2300, 6500) * .22
    return (tono * (.62 + .38 * np.sin(giro + 1)) + aire) * tramos(t, (0, 0), (.012, 1), (dura - .04, .95), (dura, 0))


def gente(dura, cuantos, notas, abre, retraso):
    """Muchas gargantas gritando «o»: cada una con su tono, su entrada y su temblor. `notas` es la curva del tono en el tiempo."""
    t = tiempo(dura)
    out = np.zeros_like(t)
    for _ in range(cuantos):
        tono = azar.choice((165, 220, 300), p=(.45, .4, .15)) * azar.normal(1, .13)
        curva = tramos(t, *notas) * (1 + .012 * np.sin(2 * np.pi * azar.uniform(4, 7) * t + azar.uniform(0, 6)))
        temblor = np.interp(t, np.linspace(0, dura, 40), azar.normal(1, .02, 40))
        fase = np.cumsum(tono * curva * temblor) / HZ + azar.random()
        garganta = 2 * (fase % 1) - 1
        s = azar.gamma(2, retraso / 2)
        voz = garganta * tramos(t, (0, 0), (s, 0), (s + .09, 1), (dura * azar.uniform(.62, .9), .9), (dura, 0))
        ancho = azar.normal(1, .08)
        # La boca: tres resonancias. Más abiertas, el grito es de alegría; más cerradas, un lamento
        voz = banda(voz, 430 * abre * ancho, 620 * abre * ancho, .22) + .75 * banda(voz, 820 * abre * ancho, 1080 * abre * ancho, .16) + .16 * banda(voz, 2300, 3000, .15)
        out += voz * azar.uniform(.3, 1)
    return out / out.std()


def guarda(nombre, x, fuerza):
    x = np.tanh(x / np.abs(x).max() * 1.6)
    x = x / np.abs(x).max() * fuerza
    with wave.open(str(Path(__file__).with_name(nombre + ".wav")), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(HZ)
        w.writeframes((x * 32767).astype("<i2").tobytes())
    print(nombre, round(len(x) / HZ, 2), "s")


def silbato():
    calla = lambda s: np.zeros(int(s * HZ))
    x = np.concatenate([pitido(.13), calla(.07), pitido(.52), calla(.55)])
    guarda("silbato", estadio(x, .6, .30), .60)


def gol():
    dura = 3.9
    t = tiempo(dura)
    grito = gente(dura, 130, ((0, .86), (.35, 1.12), (2.2, 1.08), (dura, .9)), 1.12, .22)
    ruido = banda(azar.standard_normal(len(t)), 350, 2600, .5)
    ruido *= np.interp(t, np.linspace(0, dura, 50), azar.normal(1, .16, 50)) / ruido.std()
    sube = tramos(t, (0, .0), (.10, .35), (.42, 1), (2.3, .85), (dura - .1, .04), (dura, 0))
    guarda("gol", estadio((grito + .55 * ruido) * sube, 1.7, .75) * tramos(t, (0, 1), (dura - .5, 1), (dura, 0)), .72)


def var():
    dura = 2.3
    t = tiempo(dura)
    lamento = gente(dura, 90, ((0, 1.12), (.45, 1.16), (1.7, .74), (dura, .68)), .80, .16)
    lamento *= tramos(t, (0, 0), (.38, 0), (.62, 1), (1.3, .8), (dura - .1, .03), (dura, 0))
    radio = np.zeros_like(t)
    for s in (0, .17):
        en = (t >= s) & (t < s + .10)
        radio[en] = np.sign(np.sin(2 * np.pi * 1180 * t[en])) * np.sin(np.pi * (t[en] - s) / .10) ** .3
    radio = banda(radio, 700, 2600) + banda(azar.standard_normal(len(t)), 900, 3000) * .05 * (t < .36)
    guarda("var", estadio(lamento, 1.3, .6) * .30 + radio * .8, .60)


if __name__ == "__main__":
    silbato(); gol(); var()
