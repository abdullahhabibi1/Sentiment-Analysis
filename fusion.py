from __future__ import annotations


HIGH_AROUSAL_JITTER_THRESHOLD = 15
HIGH_AROUSAL_PITCH_THRESHOLD = 40


def fuse_emotions(
    face_label,
    face_confidence,
    voice_label,
    voice_confidence,
    voice_jitter_std,
    voice_pitch_std,
) -> dict:
    if face_label == voice_label:
        final_label = face_label
        confidence = min(1.0, max(face_confidence, voice_confidence) + 0.1)
        uncertain = False
    elif (
        voice_jitter_std > HIGH_AROUSAL_JITTER_THRESHOLD
        and voice_pitch_std > HIGH_AROUSAL_PITCH_THRESHOLD
        and face_label in ["sad", "neutral"]
    ):
        final_label = "stressed"
        confidence = voice_confidence
        uncertain = False
    elif face_confidence > voice_confidence + 0.2:
        final_label = face_label
        confidence = face_confidence
        uncertain = False
    elif voice_confidence > face_confidence + 0.2:
        final_label = voice_label
        confidence = voice_confidence
        uncertain = False
    else:
        final_label = face_label if face_confidence >= voice_confidence else voice_label
        confidence = (face_confidence + voice_confidence) / 2
        uncertain = True

    return {
        "final_label": final_label,
        "confidence": confidence,
        "uncertain": uncertain,
        "face_label": face_label,
        "voice_label": voice_label,
    }