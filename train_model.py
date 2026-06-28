from __future__ import annotations

from pathlib import Path

import joblib
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder, StandardScaler

from data_loader import load_dataset
from feature_extraction import extract_features

try:
    from xgboost import XGBClassifier
except ImportError as exc:  # pragma: no cover
    raise ImportError("xgboost is required to train the comparison model") from exc


def build_feature_matrix() -> tuple[np.ndarray, np.ndarray, LabelEncoder]:
    samples = load_dataset()
    features = []
    labels = []
    total = len(samples)

    for i, (filepath, label) in enumerate(samples, start=1):
        vector = extract_features(filepath)
        if vector is None:
            continue
        features.append(vector)
        labels.append(label)

        if i % 50 == 0 or i == total:
            print(f"Processed {i}/{total} files ({i/total*100:.1f}%)", flush=True)

    if not features:
        raise ValueError("No usable audio samples were found.")

    X = np.asarray(features, dtype=np.float32)
    y = np.asarray(labels)

    label_encoder = LabelEncoder()
    y_encoded = label_encoder.fit_transform(y)

    return X, y_encoded, label_encoder


def train_models() -> tuple[object, StandardScaler, LabelEncoder, float, float]:
    X, y, label_encoder = build_feature_matrix()

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y,
        test_size=0.2,
        random_state=42,
        stratify=y,
    )

    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)

    rf_model = RandomForestClassifier(n_estimators=200, random_state=42, n_jobs=-1)
    rf_model.fit(X_train_scaled, y_train)
    rf_accuracy = accuracy_score(y_test, rf_model.predict(X_test_scaled))

    xgb_model = XGBClassifier(
        n_estimators=200,
        random_state=42,
        objective="multi:softprob",
        num_class=len(label_encoder.classes_),
        eval_metric="mlogloss",
        tree_method="hist",
    )
    xgb_model.fit(X_train_scaled, y_train)
    xgb_accuracy = accuracy_score(y_test, xgb_model.predict(X_test_scaled))

    best_model = rf_model if rf_accuracy >= xgb_accuracy else xgb_model
    best_name = "RandomForestClassifier" if best_model is rf_model else "XGBClassifier"
    print(f"RandomForest accuracy: {rf_accuracy:.4f}")
    print(f"XGBClassifier accuracy: {xgb_accuracy:.4f}")
    print(f"Best model: {best_name}")
    print(
        classification_report(
            y_test,
            best_model.predict(X_test_scaled),
            target_names=label_encoder.classes_,
            digits=4,
        )
    )

    return best_model, scaler, label_encoder, rf_accuracy, xgb_accuracy


def main() -> None:
    best_model, scaler, label_encoder, _, _ = train_models()

    joblib.dump(best_model, Path("model.pkl"))
    joblib.dump(scaler, Path("scaler.pkl"))
    joblib.dump(label_encoder, Path("label_encoder.pkl"))

    print("Saved model.pkl, scaler.pkl, and label_encoder.pkl")


if __name__ == "__main__":
    main()