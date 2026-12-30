import json
import subprocess
import sys
import numpy as np
import torch
from faster_whisper import WhisperModel


def align_words_to_captions(captions, whisper_words):
    """Map Whisper's exact spoken word timestamps onto each caption phrase."""
    w_idx = 0
    total_w = len(whisper_words)

    for cap in captions:
        c_start = int(cap.get("start_ms", 0))
        c_end = int(cap.get("end_ms", c_start + 1000))
        raw_tokens = [t for t in str(cap.get("text", "")).split() if t]
        if not raw_tokens:
            cap["words"] = []
            continue

        # Collect whisper words that fall inside [c_start - 150, c_end + 150]
        matched = []
        while w_idx < total_w and whisper_words[w_idx]["end_ms"] < c_start - 150:
            w_idx += 1
        scan = w_idx
        while scan < total_w and whisper_words[scan]["start_ms"] <= c_end + 150:
            matched.append(whisper_words[scan])
            scan += 1

        if len(matched) == len(raw_tokens):
            cap["words"] = [
                {
                    "word": tok,
                    "start_ms": max(c_start, matched[i]["start_ms"]),
                    "end_ms": min(c_end, max(matched[i]["start_ms"] + 60, matched[i]["end_ms"])),
                }
                for i, tok in enumerate(raw_tokens)
            ]
            w_idx = scan
            continue

        # Proportional fallback anchored to actual speech window if token counts differ
        speech_start = max(c_start, matched[0]["start_ms"]) if matched else c_start
        speech_end = min(c_end, matched[-1]["end_ms"]) if matched else c_end
        if speech_end <= speech_start:
            speech_start, speech_end = c_start, c_end

        weights = [max(2, len(t)) for t in raw_tokens]
        total_wt = sum(weights)
        cur = speech_start
        span = max(100, speech_end - speech_start)
        words_out = []
        for i, tok in enumerate(raw_tokens):
            dur = round((weights[i] / total_wt) * span)
            nxt = speech_end if i == len(raw_tokens) - 1 else min(speech_end, cur + max(60, dur))
            words_out.append({"word": tok, "start_ms": cur, "end_ms": max(cur + 50, nxt)})
            cur = nxt
        cap["words"] = words_out
        if matched:
            w_idx = scan

    return captions


def main():
    job_json_path = sys.argv[1]
    with open(job_json_path, "r", encoding="utf-8") as f:
        job = json.load(f)

    mp3_path = job["narrationPath"]
    captions = job["captions"]

    raw = subprocess.check_output(
        ["ffmpeg", "-y", "-i", mp3_path, "-f", "f32le", "-ac", "1", "-ar", "16000", "pipe:1"],
        stderr=subprocess.DEVNULL,
    )
    audio = np.frombuffer(raw, dtype=np.float32)

    dev = "cuda" if torch.cuda.is_available() else "cpu"
    model = WhisperModel(
        "base.en",
        device=dev,
        compute_type="float16" if dev == "cuda" else "int8",
        local_files_only=True,
    )
    segs, _ = model.transcribe(audio, word_timestamps=True)
    whisper_words = [
        {
            "word": w.word.strip(),
            "start_ms": max(0, round(w.start * 1000)),
            "end_ms": max(1, round(w.end * 1000)),
        }
        for s in segs
        for w in (s.words or [])
        if w.word.strip()
    ]

    aligned = align_words_to_captions(captions, whisper_words)
    print(json.dumps({"ok": True, "words_detected": len(whisper_words), "captions": aligned}))


if __name__ == "__main__":
    main()
