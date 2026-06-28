from __future__ import annotations

from collections import Counter
from pathlib import Path
import re
from typing import Iterable


DATASET_DIRS = ("RAVDESS", "CREMA-D", "TESS")

RAVDESS_MAP = {
    "03": "happy",
    "04": "sad",
    "05": "angry",
    "06": "stressed",
    "07": "stressed",
}

CREMA_MAP = {
    "HAP": "happy",
    "SAD": "sad",
    "ANG": "angry",
    "FEA": "stressed",
    "DIS": "stressed",
}

TESS_MAP = {
    "happy": "happy",
    "sad": "sad",
    "angry": "angry",
    "fear": "stressed",
    "fearful": "stressed",
    "disgust": "stressed",
}


def _iter_audio_files(root: Path) -> Iterable[Path]:
    for path in root.rglob("*"):
        if path.is_file():
            yield path


def _parse_ravdess_label(path: Path) -> str | None:
    parts = path.stem.split("-")
    if len(parts) < 3:
        return None
    code = parts[2]
    return RAVDESS_MAP.get(code)


def _parse_cremad_label(path: Path) -> str | None:
    stem = path.stem.upper()
    for code, label in CREMA_MAP.items():
        if re.search(rf"(?:^|[_\-]){re.escape(code)}(?:[_\-]|$)", stem):
            return label
    return None


def _parse_tess_label(path: Path) -> str | None:
    lowered_parts = [part.lower() for part in path.parts]
    for part in reversed(lowered_parts[:-1]):
        for keyword, label in TESS_MAP.items():
            if keyword in part:
                return label
    return None


def load_dataset(data_dir: str | Path | None = None) -> list[tuple[str, str]]:
    base_dir = Path(data_dir) if data_dir is not None else Path(__file__).resolve().parent / "data"
    samples: list[tuple[str, str]] = []

    for dataset_name in DATASET_DIRS:
        dataset_root = base_dir / dataset_name
        if not dataset_root.exists():
            continue

        for file_path in _iter_audio_files(dataset_root):
            label: str | None = None

            if dataset_name == "RAVDESS":
                label = _parse_ravdess_label(file_path)
            elif dataset_name == "CREMA-D":
                label = _parse_cremad_label(file_path)
            elif dataset_name == "TESS":
                label = _parse_tess_label(file_path)

            if label in {"happy", "sad", "angry", "stressed"}:
                samples.append((str(file_path), label))

    return samples


if __name__ == "__main__":
    dataset = load_dataset()
    counts = Counter(label for _, label in dataset)

    print(f"Loaded {len(dataset)} samples")
    for label in ("happy", "sad", "angry", "stressed"):
        print(f"{label}: {counts.get(label, 0)}")