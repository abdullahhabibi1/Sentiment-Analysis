from __future__ import annotations

from pathlib import Path

import librosa
import numpy as np


def extract_features(filepath) -> np.ndarray | None:
    try:
        path = Path(filepath)
        y, sr = librosa.load(path, sr=None, mono=True)

        if y.size == 0:
            return None

        if y.shape[0] < sr:
            y = np.pad(y, (0, sr - y.shape[0]))

        hop_length = 512

        mfcc = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=13)
        mfcc_mean = mfcc.mean(axis=1)
        mfcc_std = mfcc.std(axis=1)

        f0, _, _ = librosa.pyin(
            y,
            fmin=librosa.note_to_hz("C2"),
            fmax=librosa.note_to_hz("C7"),
            sr=sr,
            hop_length=hop_length,
        )
        f0 = np.asarray(f0, dtype=np.float32)
        voiced_f0 = f0[~np.isnan(f0)]

        if voiced_f0.size == 0:
            f0_mean = 0.0
            f0_std = 0.0
            f0_range = 0.0
            jitter_proxy = 0.0
        else:
            f0_mean = float(np.mean(voiced_f0))
            f0_std = float(np.std(voiced_f0))
            f0_range = float(np.max(voiced_f0) - np.min(voiced_f0))
            f0_diffs = np.diff(voiced_f0)
            jitter_proxy = float(np.std(f0_diffs)) if f0_diffs.size else 0.0

        rms = librosa.feature.rms(y=y)[0]
        rms_mean = float(np.mean(rms))
        rms_std = float(np.std(rms))
        rms_diffs = np.diff(rms)
        shimmer_proxy = float(np.std(rms_diffs)) if rms_diffs.size else 0.0

        zcr = librosa.feature.zero_crossing_rate(y)[0]
        zcr_mean = float(np.mean(zcr))
        speaking_rate_proxy = float((np.sum(zcr) * sr) / (len(y) * hop_length))

        features = np.concatenate(
            [
                mfcc_mean,
                mfcc_std,
                np.array(
                    [
                        f0_mean,
                        f0_std,
                        f0_range,
                        rms_mean,
                        rms_std,
                        zcr_mean,
                        jitter_proxy,
                        shimmer_proxy,
                        speaking_rate_proxy,
                    ],
                    dtype=np.float32,
                ),
            ]
        ).astype(np.float32)

        return np.nan_to_num(features, nan=0.0, posinf=0.0, neginf=0.0)
    except Exception:
        return None


if __name__ == "__main__":
    import sys

    if len(sys.argv) < 2:
        print("Usage: python feature_extraction.py <audio_file>")
        raise SystemExit(1)

    result = extract_features(sys.argv[1])
    if result is None:
        print("Feature extraction failed")
    else:
        print(result)