from __future__ import annotations

# curl -X POST http://127.0.0.1:5000/analyze -H "Content-Type: application/json" -d "{\"face_expressions\": {\"neutral\":0.1,\"happy\":0.0,\"sad\":0.8,\"angry\":0.05,\"fearful\":0.02,\"surprised\":0.02,\"disgusted\":0.01}}"

import os
import tempfile
from flask import Flask, request, jsonify
from flask_cors import CORS
import sounddevice as sd
import soundfile as sf

from voice_emotion import predict_voice_emotion
from fusion import fuse_emotions

app = Flask(__name__)
CORS(app)


def map_face_expressions(expressions_dict: dict) -> tuple[str, float]:
    neutral = float(expressions_dict.get("neutral", 0.0) or 0.0)
    happy = float(expressions_dict.get("happy", 0.0) or 0.0)
    sad = float(expressions_dict.get("sad", 0.0) or 0.0)
    angry = float(expressions_dict.get("angry", 0.0) or 0.0)
    stressed = float(expressions_dict.get("fearful", 0.0) or 0.0) + float(expressions_dict.get("disgusted", 0.0) or 0.0)

    scores = {
        "happy": happy,
        "sad": sad,
        "angry": angry,
        "stressed": stressed
    }

    max_label = max(scores, key=scores.get)
    max_score = scores[max_label]

    if neutral > 0.5 and max_score < 0.2:
        return "sad", 0.3

    scores[max_label] += neutral
    return max_label, scores[max_label]


@app.route("/analyze", methods=["POST"])
def analyze():
    data = request.get_json(silent=True) or {}
    face_expressions = data.get("face_expressions", {})
    
    face_label, face_confidence = map_face_expressions(face_expressions)
    
    temp_path = None
    try:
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
        
        voice_label = voice_result["label"]
        voice_confidence = voice_result["confidence"]
        voice_jitter_std = voice_result["jitter_std"]
        voice_pitch_std = voice_result["pitch_std"]
        
        fusion_result = fuse_emotions(
            face_label=face_label,
            face_confidence=face_confidence,
            voice_label=voice_label,
            voice_confidence=voice_confidence,
            voice_jitter_std=voice_jitter_std,
            voice_pitch_std=voice_pitch_std,
        )
        
        response_data = {
            **fusion_result,
            "raw_voice_label": voice_label,
            "raw_face_label": face_label
        }
        return jsonify(response_data)
        
    except Exception as e:
        return jsonify({"error": str(e)}), 500
        
    finally:
        if temp_path and os.path.exists(temp_path):
            try:
                os.remove(temp_path)
            except Exception:
                pass


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
