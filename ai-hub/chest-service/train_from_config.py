from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import requests
import tensorflow as tf
import yaml

WORKSPACE_ROOT = Path(__file__).resolve().parents[2]
CHEST_REPO = WORKSPACE_ROOT / "Medical" / "Chest-Disease-Detection"
CHEST_SERVICE = Path(__file__).resolve().parent
DATA_DIR = CHEST_SERVICE / "scratch_data" / "Chest-CT-Scan-data"
ARTIFACTS_DIR = CHEST_SERVICE / "artifacts"
MODEL_OUT = ARTIFACTS_DIR / "Trained_Model.h5"

HF_DATASET = "Mahadih534/Chest_CT-Scan_images-Dataset"
CLASS_FOLDERS = {
    "adenocarcinoma": [
        "train/adenocarcinoma_left.lower.lobe_T2_N0_M0_Ib",
        "valid/adenocarcinoma_left.lower.lobe_T2_N0_M0_Ib",
    ],
    "normal": [
        "train/normal",
        "valid/normal",
    ],
}


def _download_image(args: tuple[str, Path]) -> None:
    url, dest = args
    if dest.exists() and dest.stat().st_size > 0:
        return
    r = requests.get(url, timeout=30)
    r.raise_for_status()
    dest.write_bytes(r.content)


def download_hf_dataset() -> Path:
    ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
    jobs: list[tuple[str, Path]] = []

    for label, remote_dirs in CLASS_FOLDERS.items():
        target_dir = DATA_DIR / label
        target_dir.mkdir(parents=True, exist_ok=True)
        for remote_dir in remote_dirs:
            api_url = f"https://huggingface.co/api/datasets/{HF_DATASET}/tree/main/{remote_dir}"
            entries = requests.get(api_url, timeout=20).json()
            for item in entries:
                if item.get("type") != "file":
                    continue
                p = item["path"]
                fname = Path(p).name
                if not fname.lower().endswith((".png", ".jpg", ".jpeg")):
                    continue
                raw_url = f"https://huggingface.co/datasets/{HF_DATASET}/resolve/main/{p}"
                jobs.append((raw_url, target_dir / f"{remote_dir.split('/')[0]}_{fname}"))

    print(f"Downloading {len(jobs)} Chest CT scan images (adenocarcinoma + normal)...")
    with ThreadPoolExecutor(max_workers=8) as pool:
        list(pool.map(_download_image, jobs))
    return DATA_DIR


def main() -> None:
    params = yaml.safe_load((CHEST_REPO / "params.yaml").read_text(encoding="utf-8"))
    training_data = download_hf_dataset()

    image_size = tuple(params["IMAGE_SIZE"][:-1])
    batch_size = int(params["BATCH_SIZE"])
    epochs = int(params["EPOCHS"])
    lr = float(params["LEARNING_RATE"])

    base_model = tf.keras.applications.VGG16(
        input_shape=tuple(params["IMAGE_SIZE"]),
        weights=params["WEIGHTS"],
        include_top=bool(params["INCLUDE_TOP"]),
    )
    for layer in base_model.layers:
        layer.trainable = False

    x = tf.keras.layers.Flatten()(base_model.output)
    out = tf.keras.layers.Dense(units=int(params["CLASSES"]), activation="softmax")(x)
    model = tf.keras.models.Model(inputs=base_model.input, outputs=out)
    model.compile(
        optimizer=tf.keras.optimizers.SGD(learning_rate=lr),
        loss=tf.keras.losses.CategoricalCrossentropy(),
        metrics=["accuracy"],
    )

    valid_gen = tf.keras.preprocessing.image.ImageDataGenerator(rescale=1.0 / 255, validation_split=0.20)
    train_gen = tf.keras.preprocessing.image.ImageDataGenerator(
        rotation_range=40,
        horizontal_flip=True,
        width_shift_range=0.2,
        height_shift_range=0.2,
        shear_range=0.2,
        zoom_range=0.2,
        rescale=1.0 / 255,
        validation_split=0.20,
    )

    valid_flow = valid_gen.flow_from_directory(
        directory=str(training_data),
        subset="validation",
        shuffle=False,
        target_size=image_size,
        batch_size=batch_size,
        interpolation="bilinear",
    )
    train_flow = train_gen.flow_from_directory(
        directory=str(training_data),
        subset="training",
        shuffle=True,
        target_size=image_size,
        batch_size=batch_size,
        interpolation="bilinear",
    )

    steps = max(1, train_flow.samples // batch_size)
    val_steps = max(1, valid_flow.samples // batch_size)
    print(f"Training VGG16 for {epochs} epochs ({steps} steps/epoch)...")
    model.fit(train_flow, epochs=epochs, steps_per_epoch=steps, validation_steps=val_steps, validation_data=valid_flow)
    model.save(str(MODEL_OUT))
    print("Saved Trained_Model.h5 to:", MODEL_OUT)


if __name__ == "__main__":
    main()
