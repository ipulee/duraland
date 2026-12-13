#!/bin/bash

if [ ! -f "GOAL.txt" ]; then
    echo "❌ Buat file GOAL.txt dulu yang berisi fitur yang mau dibuat!"
    exit 1
fi

if [ -z "$GEMINI_API_KEY" ]; then
    echo "❌ GEMINI_API_KEY belum di-export di terminal!"
    exit 1
fi

GOAL=$(cat GOAL.txt)
echo "🎯 GOAL: $GOAL"
echo "=========================================="

# FASE 0: DYNAMIC FILE RESOLVER (Otomatis cari file yang kena dampak)
echo "🔍 [Fase 0/4] Mendeteksi file src/ yang relevan..."

PROMPT_DETECT="Berdasarkan arsitektur CONTEXT.md berikut:
$(cat CONTEXT.md)

Fitur yang ingin dibuat: '$GOAL'
Sebutkan file apa saja di dalam folder src/ yang perlu diedit atau dibuat baru. 
PENTING: Jika fitur ini butuh logika game, WAJIB sertakan 'src/scenes/WorldScene.js' ke dalam daftar target file!
Keluarkan HANYA path filenya dipisahkan spasi (contoh: src/systems/SistemBaru.js src/scenes/WorldScene.js), tanpa penjelasan dan tanpa markdown."

PAYLOAD=$(jq -n --arg prompt "$PROMPT_DETECT" '{"contents":[{"parts":[{"text":$prompt}]}]}')

DETECTED_FILES=$(curl -s "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=$GEMINI_API_KEY" \
  -H "Content-Type: application/json" \
  -d "$PAYLOAD" | grep -o 'src/[a-zA-Z0-9_/.-]*\.js' | sort -u | tr '\n' ' ')

if [ -z "$DETECTED_FILES" ]; then
    DETECTED_FILES="src/scenes/WorldScene.js"
fi

echo "📂 Target File Terdeteksi: $DETECTED_FILES"

FILE_ARGS=""
for f in $DETECTED_FILES; do
    mkdir -p "$(dirname "$f")"
    touch "$f"
    FILE_ARGS="$FILE_ARGS --file $f"
done

sleep 2

# FASE 1: BIKIN TEST YANG JUJUR (Wajib ngetes integrasi)
echo "🧠 [Fase 1/4] Gemini merancang Test Integrasi..."
aider --model gemini/gemini-3.5-flash-lite \
      --read AGENTS.md \
      --read CONTEXT.md \
      --file test/auto_feature.test.js \
      --message "Tugas: Buat unit test di test/auto_feature.test.js untuk fitur: '$GOAL'.
PENTING:
1. Gunakan ES Module (import ... from ...). Jangan pakai require().
2. Test harus memvalidasi bahwa sistem benar-benar diinisialisasi dan dipanggil di WorldScene atau logic utama.
3. JANGAN sentuh src/ dulu." \
      --yes-always \
      --no-git

sleep 5

# FASE 2: SELF-HEALING CODING LOOP (Ngoding sampai hijau)
echo "⚙️ [Fase 2/4] Memulai autonomous coding loop..."
MAX_TRY=4
COUNT=1

while ! npm test; do
    if [ $COUNT -gt $MAX_TRY ]; then
        echo "🛑 Gagal setelah $MAX_TRY iterasi. Rollback src/..."
        git checkout -- src/
        termux-notification --title "Duraland Agent" --content "Gagal: Fitur dibatalkan" &
        exit 1
    fi

    echo "🔄 Iterasi ke-$COUNT: Memperbaiki kode & integrasi..."
    ERR_LOG=$(npm test 2>&1 | tail -n 25)

    aider --model gemini/gemini-3.5-flash-lite \
          --read AGENTS.md \
          --read CONTEXT.md \
          $FILE_ARGS \
          --file test/auto_feature.test.js \
          --message "npm test gagal:
$ERR_LOG
Perbaiki logic DAN pastikan sudah terhubung ke src/scenes/WorldScene.js agar game bisa merasakannya." \
          --yes-always \
          --no-git

    sleep 5
    ((COUNT++))
done

# FASE 3: AUTO-DOCUMENTATION & COMMIT
echo "📝 [Fase 3/4] Memperbarui CONTEXT.md dan Commit..."
aider --model gemini/gemini-3.5-flash-lite \
      --file CONTEXT.md \
      --message "Fitur '$GOAL' sudah selesai dan lolos semua test. Perbarui seksi 'Fitur Selesai' dan 'Roadmap' di CONTEXT.md secara ringkas." \
      --yes-always \
      --no-git

git add .
git commit -m "feat(auto): $GOAL"

echo "🏁 SELESAI PENUH!"
termux-vibrate -d 800 &
termux-notification --title "Duraland Agent" --content "Fitur '$GOAL' selesai dan sudah di-commit!" &
