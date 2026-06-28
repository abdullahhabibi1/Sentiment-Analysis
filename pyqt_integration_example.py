from __future__ import annotations

import tempfile

import sounddevice as sd
import soundfile as sf

from fusion import fuse_emotions
from voice_emotion import predict_voice_emotion


def main() -> None:
    sample_rate = 16000
    duration_seconds = 3

    audio = sd.rec(
        int(sample_rate * duration_seconds),
        samplerate=sample_rate,
        channels=1,
        dtype="float32",
    )
    sd.wait()

    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as temp_file:
        temp_path = temp_file.name

    sf.write(temp_path, audio, sample_rate)

    voice_result = predict_voice_emotion(temp_path)
    face_result = {"label": "sad", "confidence": 0.7}

    fused_result = fuse_emotions(
        face_result["label"],
        face_result["confidence"],
        voice_result["label"],
        voice_result["confidence"],
        voice_result["jitter_std"],
        voice_result["pitch_std"],
    )

    print(fused_result)


if __name__ == "__main__":
    main()