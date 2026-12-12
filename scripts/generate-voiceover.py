import asyncio
import json
import os
import subprocess
import sys

FFPROBE = r"C:\Users\rizkyrakhman\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffprobe.exe"
FFMPEG = r"C:\Users\rizkyrakhman\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffmpeg.exe"

SCENES = [
    ("01_title",
     "Meet Vigil: a non-custodial dead-man's switch, encrypted recovery capsule, and cross-realm admin succession protocol built specifically for Gno.land."),
    ("02_sandbox_active",
     "In Gno.land, losing a private key means permanent asset loss and bricked immutable realms. Vigil solves both. Our zero-wallet sandbox lets you test the entire state machine in sixty seconds."),
    ("03_aes_encrypt",
     "Before anything touches the chain, owners can seal a recovery note locally in the browser using WebCrypto AES-256-GCM. Only ciphertext is stored on-chain."),
    ("04_grace_triggered",
     "Vigil enforces a strict two-stage defense. After thirty days of owner silence, any keeper can call TriggerGrace, opening a public seven-day challenge window and emitting an on-chain alert."),
    ("05_owner_veto",
     "If the owner is alive, a single CheckIn or CheckInAll transaction instantly vetoes grace and resets the heartbeat clock. No surprise transaction can ever take an active owner's funds."),
    ("06_guardian_extend",
     "Traveling or offline? A designated guardian can extend the grace window once, doubling it from seven days to fourteen days, without ever gaining access to vault funds."),
    ("07_settled",
     "Once the extended grace expires, any permissionless keeper earns a one-percent bounty to call Execute. Funds settle across up to eight heirs with zero ugnot dust, while our HeartbeatOwner primitive automatically hands over immutable treasury realm admin rights to the backup key."),
    ("08_capsule_purged",
     "After settlement, the heir decrypts the recovery capsule locally and calls PurgeCapsule, wiping the on-chain bytes so the Gno VM refunds the locked storage deposit directly to the heir."),
    ("09_terminal_proof",
     "Under the hood, twenty-two GnoVM v1.8.1 tests and five zero-dependency Go tests pass with full gas benchmarks. Our Go keeper bot watches vaults with RPC failover and webhook alerts, while vigil-mcp exposes five native tools to AI agents."),
    ("10_live_explorer",
     "All three layers — pulse, vigil v2, and treasury v1 — are deployed live on Onyx Testnet with automatic validator RPC failover and one-click CheckInAll support."),
    ("11_create_vault",
     "Deploy your own personal vault in seconds via Adena Wallet or copy an auto-generated gnokey v1.8.1 command for CreateVault, CheckInAll, or UpdateHeirs. Try Vigil live today on GitHub Pages."),
]

VOICE = "en-US-AndrewNeural"
RATE = "+5%"


def probe_duration(path: str) -> float:
    out = subprocess.check_output(
        [FFPROBE, "-v", "error", "-show_entries", "format=duration",
         "-of", "default=noprint_wrappers=1:nokey=1", path],
        text=True,
    ).strip()
    return float(out)


async def gen_edge_tts(out_dir: str) -> bool:
    try:
        import edge_tts
        for key, text in SCENES:
            mp3_path = os.path.join(out_dir, f"{key}.mp3")
            comm = edge_tts.Communicate(text, voice=VOICE, rate=RATE)
            await comm.save(mp3_path)
            if not os.path.exists(mp3_path) or os.path.getsize(mp3_path) < 1000:
                return False
        return True
    except Exception as exc:
        print(f"edge-tts failed ({exc}), falling back to Windows SAPI", file=sys.stderr)
        return False


def gen_sapi_fallback(out_dir: str) -> None:
    ps_lines = [
        "Add-Type -AssemblyName System.Speech",
        "$s = New-Object System.Speech.Synthesis.SpeechSynthesizer",
        "$s.Rate = 1",
        "try { $s.SelectVoice('Microsoft David Desktop') } catch {}",
    ]
    for key, text in SCENES:
        wav_path = os.path.join(out_dir, f"{key}.wav")
        safe_txt = text.replace("'", "''")
        ps_lines.append(f"$s.SetOutputToWaveFile('{wav_path}')")
        ps_lines.append(f"$s.Speak('{safe_txt}')")
    ps_lines.append("$s.Dispose()")
    subprocess.check_call(["powershell", "-NoProfile", "-Command", "\n".join(ps_lines)])
    for key, _ in SCENES:
        wav_path = os.path.join(out_dir, f"{key}.wav")
        mp3_path = os.path.join(out_dir, f"{key}.mp3")
        subprocess.check_call(
            [FFMPEG, "-y", "-i", wav_path, "-c:a", "libmp3lame", "-b:a", "128k", mp3_path],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        os.remove(wav_path)


def main():
    out_dir = sys.argv[1]
    os.makedirs(out_dir, exist_ok=True)
    used = "edge-tts"
    ok = asyncio.run(gen_edge_tts(out_dir))
    if not ok:
        used = "windows-sapi"
        gen_sapi_fallback(out_dir)

    manifest = {"engine": used, "scenes": {}}
    total = 0.0
    for key, text in SCENES:
        mp3_path = os.path.join(out_dir, f"{key}.mp3")
        dur = probe_duration(mp3_path)
        manifest["scenes"][key] = {"audio": mp3_path, "duration": round(dur + 0.55, 2), "rawDuration": round(dur, 2)}
        total += dur + 0.55

    manifest["totalDuration"] = round(total, 2)
    with open(os.path.join(out_dir, "manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)
    print(f"VOICEOVER_OK engine={used} total={manifest['totalDuration']}s")


if __name__ == "__main__":
    main()
