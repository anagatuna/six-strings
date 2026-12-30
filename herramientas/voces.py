# Dice las frases de lista.json con Kokoro (voz Heart), en este PC. La llama voces.mjs: carpeta de Kokoro, carpeta de trabajo, turno, turnos.
import hashlib, json, os, re, sys, wave
import numpy as np
from kokoro_onnx import Kokoro
from kokoro_onnx.tokenizer import Tokenizer
kok, tmp, turno, turnos = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
k, fon = Kokoro(kok + '/kokoro-v1.0.onnx', kok + '/voices-v1.0.bin'), Tokenizer()
lista = json.load(open(tmp + '/lista.json', encoding='utf8'))
for i in range(turno, len(lista), turnos):
    t = lista[i]; sal = f'{kok}/grabadas/{hashlib.sha1(t.encode()).hexdigest()}.wav'
    if os.path.exists(sal): continue
    f = fon.phonemize(t, 'en-us')
    if re.match(r'A (sharp|flat|major|minor|seven|suspended|add|diminished)\b', t): f = re.sub(r'^\S+', 'ˈeɪ', f)  # la nota A, no el artículo
    x, sr = k.create(f, voice='af_heart', speed=0.95, is_phonemes=True)
    s = np.flatnonzero(np.abs(x) > 0.004); x = x[max(0, s[0] - 1200):s[-1] + 1200]; x = x / np.abs(x).max() * 0.9
    with wave.open(sal + '.tmp', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((x * 32767).astype('<i2').tobytes())
    os.replace(sal + '.tmp', sal)
