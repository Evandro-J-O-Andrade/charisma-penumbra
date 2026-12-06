"""Render the original chorus and combat voice cues. Uses numpy, scipy and ffmpeg."""
from pathlib import Path
import base64
import json
import subprocess

import numpy as np
from scipy.io import wavfile

OUT = Path(__file__).resolve().parents[2]
RATE = 32000
TEMPO = .41
VOWELS = {'a': (805, 1390, 2830), 'u': (355, 860, 2450), 'i': (345, 2330, 3100),
          'o': (495, 960, 2710), 'e': (520, 1950, 2940), 'l': (300, 1040, 2650),
          'm': (250, 1120, 2230), 'n': (335, 1550, 2600)}
SYLLABLES = ['lu', 'a', 'lu', 'a', 'i', 'lu', 'mi', 'na']
BEATS = [1.35, 1.15, 1.35, 1.15, .85, .85, 1.05, 3.15]
SCORES = [[69, 72, 71, 74, 72, 71, 69, 67],
          [65, 67, 67, 71, 69, 67, 65, 64],
          [60, 64, 62, 67, 65, 62, 60, 59],
          [57, 60, 59, 62, 60, 59, 57, 55]]
def hz(midi):
    return 440 * 2 ** ((midi - 69) / 12)
def clock(d):
    return np.arange(round(d * RATE)) / RATE
def voice(syllable, midi, duration, singer, final_midi=None):
    t = clock(duration)
    vowel = syllable[-1]
    onset = syllable[0] if len(syllable) > 1 else None
    connection = np.clip((t - .043) / .065, 0, 1) if onset else np.ones_like(t)
    connection = connection ** 2 * (3 - 2 * connection)
    glide = (1 - np.exp(-7 * t / duration)) if final_midi is not None else 0
    pitch = midi + glide * ((final_midi if final_midi is not None else midi) - midi)
    pitch += -.45 * np.exp(-t / .037) + .094 * np.sin(2*np.pi*(4.8+.19*singer)*t + singer) * np.minimum(t/.22,1)
    fundamental = hz(pitch)
    phase = np.cumsum(2*np.pi*fundamental / RATE)
    scale = [1.10, 1.02, .95, .89][singer]
    f1 = VOWELS[onset] if onset else VOWELS[vowel]
    f2 = VOWELS[vowel]
    formants = [scale * (a + (b-a)*connection) for a,b in zip(f1,f2)]
    wave = np.zeros_like(t)
    for harmonic in range(1, 38):
        f = fundamental * harmonic
        amp = .4 / harmonic ** 1.22
        for center, gain, width in zip(formants, [1.25,.8,.36],[115,180,240]):
            amp += (gain / harmonic**.42) * np.exp(-.5*((f-center)/width)**2)
        wave += amp * np.sin(phase*harmonic + harmonic*.13)
    envelope = np.minimum(t/.025,1) * np.minimum((duration-t)/.075,1)
    consonant_gain = (.26+.74*connection) if onset else 1
    return wave * envelope * consonant_gain * .18
def add_stereo(buffer, part, start, pan, gain):
    i = round(start * RATE)
    n = min(len(part), len(buffer) - i)
    buffer[i:i+n,:] += part[:n,None] * np.array([np.sqrt(1-pan), np.sqrt(pan)]) * gain
def pcm(samples):
    return np.int16(np.clip(samples,-1,1)*32767)
def render():
    dur = .10 + sum(BEATS)*TEMPO + .58
    choir = np.zeros((round(dur*RATE),2))
    for singer, notes in enumerate(SCORES):
        start = .065 + .014*singer
        for syl, note, beat in zip(SYLLABLES, notes, BEATS):
            duration = beat * TEMPO
            part = voice(syl,note,duration-.012,singer)
            add_stereo(choir,part,start,[.51,.24,.74,.4][singer],[1,.62,.55,.44][singer])
            start += duration
    for i, note in enumerate([45,48,43,47,45,43,41,40,43,43,43,43]):
        t=clock(.38)
        synth=(np.sin(2*np.pi*hz(note)*t) + .18*np.sin(4*np.pi*hz(note)*t)) * np.exp(-7*t)*np.minimum(t/.031,1)*.105
        add_stereo(choir,synth,.05+i*TEMPO,.50,1)
    dry=choir.copy()
    for lag, amount in ((.092,.12),(.18,.075),(.30,.04)):
        k=round(lag*RATE)
        choir[k:] += amount*dry[:-k,::-1]
    choir *= .91/max(np.abs(choir).max(),.01)
    wavfile.write(OUT/'Lua-Lua-Ilumina.wav', RATE, pcm(choir))
    parts = [choir]
    markers = {}
    for name,syl,singer,lo,hi in [('lua','ia',0,74,70),('mika','ha',3,57,49),('iris','ei',1,67,74),('vesper','ua',2,78,71)]:
        # A sung battle cry with an instrumental transient differing by element.
        first, second = syl if syl[0] in VOWELS else ('a', 'a')
        prefix = voice(first,lo,.13,singer,lo+1)
        tail = voice(second,lo+1,.27,singer,hi)
        cue = np.concatenate([prefix,tail])
        t=np.arange(len(cue))/RATE
        carrier={'lua':810,'mika':83,'iris':485,'vesper':1220}[name]
        cue += .10*np.exp(-13*t)*np.sin(2*np.pi*carrier*t*(1+.12*t))
        if name=='mika':
            cue += .16*np.exp(-15*t)*np.sin(2*np.pi*(62*t+1.8*(1-np.exp(-18*t))))
        offset = sum(map(len,parts))/RATE
        markers[name] = [round(offset,5),len(cue)/RATE]
        parts.extend([np.stack([cue,cue],axis=1),np.zeros((int(.075*RATE),2))])
    t = clock(1.12)
    pitch = np.interp(t,[0,.19,.44,.78,1.12],[156,280,372,334,170]) + 4*np.sin(21*t)
    phase = np.cumsum(2*np.pi*pitch/RATE)
    howl = (.4*np.sin(phase)+.16*np.sin(2*phase)+.085*np.sin(3*phase)+.035*np.sin(4*phase))*np.minimum(t/.17,1)*np.minimum((1.12-t)/.33,1)
    markers['charisma'] = [round(sum(map(len,parts))/RATE,5),len(t)/RATE]
    parts.append(np.stack([howl,howl],axis=1))
    raw=pcm(np.concatenate(parts))
    encoded=subprocess.run(['ffmpeg','-loglevel','error','-f','s16le','-ar',str(RATE),'-ac','2','-i','-','-f','mp3','-codec:a','libmp3lame','-b:a','112k','-'],input=raw.tobytes(),capture_output=True,check=True).stdout
    template=Path(__file__).with_name('combat-audio.template').read_text()
    (OUT/'src/combat-audio.js').write_text(template.replace('VOICE_DATA',base64.b64encode(encoded).decode()).replace('CUE_TIMES',json.dumps(markers)).replace('SONG_SECONDS',str(dur)))
if __name__=='__main__':
    render()
