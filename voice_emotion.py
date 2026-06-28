from __future__ import annotations

from pathlib import Path

import joblib
import numpy as np

from feature_extraction import extract_features


BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "model.pkl"
SCALER_PATH = BASE_DIR / "scaler.pkl"
LABEL_ENCODER_PATH = BASE_DIR / "label_encoder.pkl"


def _load_artifact(path: Path):
    return joblib.load(path)


try:
    model = _load_artifact(MODEL_PATH)
    scaler = _load_artifact(SCALER_PATH)
    label_encoder = _load_artifact(LABEL_ENCODER_PATH)
    _load_error = None
except Exception as exc:
    model = None
    scaler = None
    label_encoder = None
    _load_error = exc


def predict_voice_emotion(audio_filepath) -> dict:
    if _load_error is not None:
        raise RuntimeError("Model artifacts could not be loaded") from _load_error

    features = extract_features(audio_filepath)
    if features is None:
        raise ValueError("Feature extraction failed for the provided audio file")

    features = np.asarray(features, dtype=np.float32).reshape(1, -1)
    scaled_features = scaler.transform(features)

    probabilities_array = model.predict_proba(scaled_features)[0]
    class_indices = np.argmax(probabilities_array)
    predicted_label = label_encoder.inverse_transform([class_indices])[0]

    probability_map = {
        label: float(probabilities_array[index])
        for index, label in enumerate(label_encoder.classes_)
    }

    return {
        "label": str(predicted_label),
        "confidence": float(probabilities_array[class_indices]),
        "probabilities": probability_map,
        "jitter_std": float(features[0, 32]),
        "pitch_std": float(features[0, 27]),
    }


if __name__ == "__main__":
    import sys

    if len(sys.argv) < 2:
        print("Usage: python voice_emotion.py <audio_file>")
        raise SystemExit(1)

    print(predict_voice_emotion(sys.argv[1]))