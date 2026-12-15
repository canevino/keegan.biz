# Splat visualizer — Copyright (C) 2026 Keegan Andrulis. SPDX-License-Identifier: AGPL-3.0-only
"""Prepare the deterministic Pass 2 PCM controls; no browser or audio output."""
import sys, wave, pathlib, numpy as np
wav, out = sys.argv[1:]; out = pathlib.Path(out); out.mkdir(parents=True, exist_ok=True)
with wave.open(wav, 'rb') as w:
    assert (w.getnchannels(), w.getsampwidth(), w.getframerate(), w.getnframes()) == (2, 2, 48000, 112*48000)
    click = np.frombuffer(w.readframes(w.getnframes()), dtype='<i2').reshape(-1,4).mean(axis=1)/32768
rate=24000; rng=np.random.default_rng(217); t=np.arange(12*rate)/rate
weak=rng.uniform(-1,1,len(t))*(.0005+.0028*(.5+.5*np.sin(2*np.pi*.71*t+.7*np.sin(t))))
noise=rng.uniform(-1,1,len(t))*np.interp(t,[0,1.2,3.7,5.1,7.9,9.8,12],[.015,.022,.018,.045,.026,.038,.02])
t=np.arange(12000)/rate; x=[]
for i in range(96):
    f=[110,146.83,164.81,130.81][i//8%4]
    x.append((.04 if 32<=i<48 else 1 if i>=48 else .65)*((.6 if i%4==0 else .26)*np.sin(2*np.pi*67*t)*np.exp(-25*t)+.23*np.sin(2*np.pi*f*t)*np.exp(-5*t)+.1*np.sin(2*np.pi*f*3*t)*np.exp(-8*t)))
for name,pcm in [('click',click),('silence',np.zeros(12*rate)),('weak',weak),('noise',noise),('phrase',np.concatenate(x))]:
    np.asarray(pcm,dtype='<f4').tofile(out/(name+'.raw'))
