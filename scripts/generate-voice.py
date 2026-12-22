"""Generates the audio for the 99 numbers with Piper, a free offline voice.

Usage: python scripts/generate-voice.py MODEL.onnx OUTPUT_DIR
Needs `pip install piper-tts` and macOS, whose `afconvert` creates the M4A files.
"""

import subprocess
import sys
import tempfile
import wave
from pathlib import Path

from piper_tts import PiperVoice, SynthesisConfig

TOTAL_NUMBERS = 99
COLUMNS = ["B", "I", "N", "G", "O"]
NUMBERS_PER_COLUMN = 20
# Letters written the way they are spoken.
SPOKEN_LETTERS = {"B": "bê", "I": "i", "N": "ene", "G": "gê", "O": "ó"}
UNITS = (
    "zero um dois três quatro cinco seis sete oito nove dez onze doze treze "
    "quatorze quinze dezesseis dezessete dezoito dezenove"
).split()
TENS = "- - vinte trinta quarenta cinquenta sessenta setenta oitenta noventa".split()
# Slightly slower than normal, so it is clear across a room.
SPEED = SynthesisConfig(length_scale=1.1)
BIT_RATE = "48000"


def spoken_number(number):
    if number < 20:
        return UNITS[number]
    tens, unit = divmod(number, 10)
    return TENS[tens] if unit == 0 else f"{TENS[tens]} e {UNITS[unit]}"


def announcement(number):
    letter = COLUMNS[(number - 1) // NUMBERS_PER_COLUMN]
    return f"Letra {SPOKEN_LETTERS[letter]}, número {spoken_number(number)}."


def main(model, output_dir):
    voice = PiperVoice.load(model)
    output = Path(output_dir)
    output.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as temporary:
        for number in range(1, TOTAL_NUMBERS + 1):
            wav_path = Path(temporary) / f"{number:02}.wav"
            with wave.open(str(wav_path), "wb") as wav:
                voice.synthesize_wav(announcement(number), wav, syn_config=SPEED)
            target = output / f"{number:02}.m4a"
            command = ["afconvert", "-f", "m4af", "-d", "aac", "-b", BIT_RATE, wav_path, target]
            subprocess.run(command, check=True)


if __name__ == "__main__":
    main(*sys.argv[1:])
