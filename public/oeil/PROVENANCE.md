# Les yeux du scanner (2.0.8)

| fichier | d'où | licence |
|---|---|---|
| `vision_bundle.js`, `vision_wasm_internal.*` | npm `@mediapipe/tasks-vision` 0.10.21 (Google) | Apache 2.0 |
| `classer.tflite` | `storage.googleapis.com/mediapipe-models/image_classifier/efficientnet_lite2/int8/1` : 1000 choses (ImageNet) | Apache 2.0 (écrite dans le modèle) |
| `empreinte.tflite` | `storage.googleapis.com/mediapipe-models/image_embedder/mobilenet_v3_small/float32/1` | Apache 2.0 (écrite dans le modèle) |

Tout tourne sur le téléphone, sans réseau : aucune image ne sort. Mesuré le 22.12 dans Chromium (`docs/XERBIONS-IOS.md`).
