#!/usr/bin/env python3
"""
Vana Rakshaka: Legacy of Kavantissa (Director's Cut v2.0)
Foolproof Spoken Sri Lankan Sinhala Voice Generator
Uses edge-tts neural Sri Lankan voices (si-LK-ThiliniNeural, si-LK-SameeraNeural)
with automatic per-line gTTS(lang='si') fallback so EVERY MP3 is guaranteed > 4KB.
"""

import asyncio
import os
import sys
from pathlib import Path

OUT_DIR = Path(__file__).resolve().parent.parent / "assets" / "audio" / "si"
MIN_BYTES = 4096

# Character voice profiles (Natural Colloquial Sri Lankan Sinhala)
VOICE_PROFILES = {
    "hq": {"voice": "si-LK-ThiliniNeural", "rate": "+4%", "pitch": "+0Hz"},
    "senior": {"voice": "si-LK-SameeraNeural", "rate": "-4%", "pitch": "-8Hz"},
    "officer": {"voice": "si-LK-SameeraNeural", "rate": "+2%", "pitch": "-1Hz"},
    "farmer": {"voice": "si-LK-SameeraNeural", "rate": "-6%", "pitch": "+3Hz"},
    "logger": {"voice": "si-LK-SameeraNeural", "rate": "+12%", "pitch": "+7Hz"},
    "poacher": {"voice": "si-LK-SameeraNeural", "rate": "+12%", "pitch": "+7Hz"},
    "police": {"voice": "si-LK-SameeraNeural", "rate": "-2%", "pitch": "-5Hz"},
    "vet": {"voice": "si-LK-ThiliniNeural", "rate": "-2%", "pitch": "-4Hz"},
}

LINES = [
    (
        "m1_briefing",
        "senior",
        "මල්ලි, අද උදේ ඉඳන් උතුරු කැලෑ මායිමෙන් අමුතු සද්ද ඇහෙනවා කියලා ආරංචියක් ආවා. මුලින්ම ආයුධ ටික අරන් ජීප් එකෙන් වැව් පාරෙන් ගිහින් වටපිටාව බලලා එන්න. පරිස්සමින්!",
    ),
    (
        "m1_weapons",
        "officer",
        "හරි සර්, පිස්ටලයයි අලි වෙඩි තුවක්කුවයි ගත්තා. මම දැන්ම පිටත් වෙනවා!",
    ),
    (
        "m1_elephant",
        "officer",
        "අම්මෝ! ඉස්සරහා පාරේ තනි අලියෙක් ඉන්නවා! කලබල වෙන්න එපා... අලි වෙඩි තුවක්කුව අරන් අහසට වෙඩිල්ලක් තියලා මෙයාව පරිස්සමින් පන්නමු.",
    ),
    (
        "m1_warn_pistol",
        "hq",
        "එපා නිලධාරියා! සතුන්ට පිස්ටලයෙන් වෙඩි තියන්න තහනම්! අලි වෙඩි තුවක්කුව විතරක් පාවිච්චි කරන්න!",
    ),
    (
        "m2_farmer_1",
        "farmer",
        "ආ මහත්තයා, හොඳ වෙලාවට ආවේ! ඊයේ රෑ ඉඳන් මේ මහ කැලේ ඇතුළෙන් කියත් සද්දයි, බඳින තුවක්කු සද්දයි ඇහෙනවා. හොර දඩයක්කාරයෝ සෙට් එකක් බැහැලා වගේ!",
    ),
    (
        "m2_farmer_2",
        "officer",
        "බොහොම ස්තූතියි මාමේ තොරතුරට. මාමා පරිස්සමින් පැලට වෙලා ඉන්න, මම කැලේ ඇතුළට ගිහින් බලන්නම්.",
    ),
    (
        "m2_deer",
        "officer",
        "පව් අසරණ මුවෙක් හොර කම්බි මඳුවකට අහුවෙලා! බය වෙන්න එපා පැටියෝ, මම මේ උගුල කපලා බෙහෙත් ටිකක් දාන්නම්.",
    ),
    (
        "m3_loggers_hq",
        "hq",
        "හලෝ ඒකකය, කන්ට්‍රෝල් එකෙන්! කැලේ මැදින් ගස් කපන සද්දේ හොඳටම ඇහෙනවා. වහාම ඒ පැත්තට ගිහින් ජාවාරම්කාරයෝ ටික කොටු කරගන්න. ඕවර්!",
    ),
    (
        "m3_spotted",
        "officer",
        "කන්ට්‍රෝල්! හොරෙන් ගස් කපන තුන්දෙනාම මට අහුවුණා! ඒයි ඔතනම නවතිනවා! දුවන්න එපා!",
    ),
    (
        "m3_logger_shout",
        "logger",
        "අඩෝ වනජීවී එකෙන් පැන්නා! ඉක්මනට දුවපන් මචං, අහුවෙන්න එපා!",
    ),
    (
        "m3_arrested",
        "officer",
        "කන්ට්‍රෝල්, ජාවාරම්කාරයෝ තුන්දෙනාම අත්අඩංගුවට ගත්තා! මම ජීප් එකෙන් මේ අයව පොලිස් මුරපොළට අරන් එනවා. ඕවර්!",
    ),
    (
        "m3_police",
        "police",
        "බොහොම ස්තූතියි වනජීවී මහත්තයා! මේ සැකකරුවෝ ටික අපි භාරගත්තා. නීතියෙන් උපරිම දඬුවම් දෙන්නම්!",
    ),
    (
        "m4_poachers_hq",
        "hq",
        "හදිසි ඇමතුමක්! රෑ වැස්සත් එක්ක උතුරු වනාන්තරයෙන් වෙඩි හඬක් වාර්තා වුණා! හොර දඩයක්කාරයෝ ඇතෙක්ට වෙඩි තියලා වගේ! වහාම දඩයක්කාර කඳවුර වටලන්න! ඕවර්!",
    ),
    (
        "m4_camp_found",
        "officer",
        "අන්න දඩයක්කාර කඳවුර! ගිනි මැලයක් ගහගෙන තුවක්කු තියාගෙන ඉන්නවා. මුන් දෙන්නව පැනලා යන්න නොදී අල්ලගන්න ඕනේ!",
    ),
    (
        "m4_poacher_shout",
        "poacher",
        "කවුද යකෝ ටෝච් ගහන්නේ? වනජීවී එකෙන් ඇවිත්, පැනපන්!",
    ),
    (
        "m4_camp_cleared",
        "officer",
        "කන්ට්‍රෝල්, දඩයක්කාරයෝ දෙන්නම අත්අඩංගුවට අරන් තුවක්කු භාරයට ගත්තා! හැබැයි කැලේ පැත්තට ලේ පාරක් තියෙනවා... අපේ ඇතාට වෙඩි වැදිලා වගේ!",
    ),
    (
        "m5_kavantissa_hq",
        "hq",
        "දෙයියනේ! ඒ අපේ කාවන්තිස්ස ඇතා වෙන්න ඕනේ! ඉක්මනට ලේ සලකුණු ඔස්සේ ගිහින් කාවන්තිස්සව හොයාගන්න! පශු වෛද්‍ය කණ්ඩායම ලෑස්ති කරලා තියෙන්නේ!",
    ),
    (
        "m5_found_kavantissa",
        "officer",
        "කන්ට්‍රෝල්! මම කාවන්තිස්සව හොයාගත්තා! දඩයක්කාරයන්ගේ වෙඩි පහරින් කකුලට හොඳටම තුවාල වෙලා අමාරුවෙන් වැටිලා ඉන්නවා! ඉක්මනට පශු වෛද්‍ය ටීම් එකයි බෙහෙත් පෙට්ටියයි එවන්න! ඕවර්!",
    ),
    (
        "m5_vet_arrive",
        "vet",
        "හලෝ නිලධාරියා, අපි පශු වෛද්‍ය කණ්ඩායමත් එක්ක ආවා! කලබල වෙන්න එපා, අපි ලයිට් දාලා දැන්ම එකතු වෙලා වෙඩි උණ්ඩය අයින් කරලා ප්‍රතිකාර කරමු!",
    ),
    (
        "m5_treat_done",
        "vet",
        "ප්‍රතිකාරය සාර්ථකයි! තුවාලය හොඳටම බැන්දේජ් කළා, ප්‍රතිජීවක එන්නතත් දුන්නා. බලන්න එයාට දැන් සනීපයි වගේ!",
    ),
    (
        "m5_sunrise_victory",
        "officer",
        "අන්න ඉර පායනවා... කාවන්තිස්ස ආයෙත් නැගිටලා ආඩම්බරයෙන් වැව පැත්තට යනවා! අපි කාවන්තිස්සව බේරගත්තා! හැමෝටම ස්තූතියි!",
    ),
    (
        "m5_radio_check",
        "hq",
        "රේඩියෝ සම්බන්ධතාවය පැහැදිලියි! මෙහෙයුම සාර්ථකව කරගෙන යන්න. ඕවර්!",
    ),
]


async def synth_edge_tts(text: str, profile: dict, out_path: Path) -> bool:
    import edge_tts

    kwargs = {
        "text": text,
        "voice": profile["voice"],
        "rate": profile["rate"],
    }
    if profile.get("pitch") and profile["pitch"] != "+0Hz":
        kwargs["pitch"] = profile["pitch"]

    communicate = edge_tts.Communicate(**kwargs)
    await communicate.save(str(out_path))
    return out_path.exists() and out_path.stat().st_size >= MIN_BYTES


def synth_gtts(text: str, out_path: Path) -> bool:
    from gtts import gTTS

    tts = gTTS(text=text, lang="si", slow=False)
    tts.save(str(out_path))
    return out_path.exists() and out_path.stat().st_size >= MIN_BYTES


async def generate_one(line_id: str, role: str, text: str) -> tuple[str, str, int]:
    profile = VOICE_PROFILES[role]
    out_path = OUT_DIR / f"{line_id}.mp3"
    engine_used = "edge-tts"

    ok = False
    try:
        ok = await synth_edge_tts(text, profile, out_path)
    except Exception as exc:
        print(f"  [warn] edge-tts failed for {line_id}: {exc}", flush=True)
        ok = False

    if not ok:
        if out_path.exists():
            try:
                out_path.unlink()
            except OSError:
                pass
        engine_used = "gTTS-fallback"
        try:
            ok = await asyncio.to_thread(synth_gtts, text, out_path)
        except Exception as exc:
            print(f"  [ERROR] gTTS fallback also failed for {line_id}: {exc}", flush=True)
            ok = False

    size = out_path.stat().st_size if out_path.exists() else 0
    if not ok or size < MIN_BYTES:
        raise RuntimeError(f"Failed to produce valid MP3 (>={MIN_BYTES}B) for {line_id} (got {size}B)")

    return line_id, engine_used, size


async def main() -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    print(f"Generating {len(LINES)} colloquial Sinhala voice lines into: {OUT_DIR}", flush=True)

    results = []
    # Run sequentially with slight concurrency (3) to avoid rate-limiting on edge-tts
    sem = asyncio.Semaphore(3)

    async def worker(item):
        line_id, role, text = item
        async with sem:
            res = await generate_one(line_id, role, text)
            print(f"  [OK] {res[0]:22s} | {res[1]:13s} | {res[2]:>7d} bytes", flush=True)
            return res

    results = await asyncio.gather(*(worker(item) for item in LINES))

    print("\n=== MANDATORY VERIFICATION (assets/audio/si/*.mp3) ===")
    all_ok = True
    total_bytes = 0
    for line_id, _, _ in LINES:
        p = OUT_DIR / f"{line_id}.mp3"
        sz = p.stat().st_size if p.exists() else 0
        status = "PASS" if sz >= MIN_BYTES else "FAIL"
        if sz < MIN_BYTES:
            all_ok = False
        total_bytes += sz
        print(f"  {status}  {p.name:28s}  {sz:>7d} bytes ({sz/1024:.1f} KB)")

    print(f"\nVerified {len(LINES)} files | Total: {total_bytes/1024:.1f} KB | Status: {'ALL PASS' if all_ok else 'FAILED'}")
    return 0 if all_ok else 1


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
