# Optional Custom Audio Recordings

Drop parent-recorded `.mp3`, `.ogg`, or `.wav` files into this folder to override the browser's built-in speech synthesizer for any question.

## Usage
1. Place an audio file here (e.g., `audio/arabic_qitta.mp3`).
2. Set `"audio_file": "arabic_qitta.mp3"` on the corresponding question (or `left_audio_file` / `right_audio_file` in `memory_match`) in its level JSON under `content/`.
3. The app serves files from `/audio/<filename>` automatically with zero rebuild required.
