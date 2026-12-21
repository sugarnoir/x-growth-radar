#!/usr/bin/env bash
# 最新データを暗号化して GitHub Pages (sugarnoir/x-growth-radar, main) に反映する
# 使い方:
#   ./publish.sh [データJSONのパス]
#   ./publish.sh --merge <delta.json>
set -euo pipefail
cd "$(dirname "$0")"
if [ "${1:-}" = "--merge" ] && [ -n "${2:-}" ]; then
  node merge-and-publish.mjs --merge "$2" --no-push
  DATA="/workspace/x-growth-radar-live.json"
else
  DATA="${1:-/workspace/x-growth-radar-live.json}"
fi
node build.mjs "$DATA"
if [ ! -d .git ]; then
  git init -q -b main
  git remote add origin https://github.com/sugarnoir/x-growth-radar.git
fi
git config user.name >/dev/null 2>&1 || git config user.name "sugarnoir"
git config user.email >/dev/null 2>&1 || git config user.email "163620877+sugarnoir@users.noreply.github.com"
git add -A
# 秘密ファイルが混ざっていないか確認
if git ls-files | grep -Eq '(^|/)(\.dashboard-password|x-growth-radar-live\.json)$'; then
  echo "秘密ファイルが追跡されています。中止します" >&2; exit 3
fi
if git diff --cached --quiet; then
  echo "変更なし"
else
  git commit -q -m "update $(TZ=Asia/Tokyo date '+%Y-%m-%d %H:%M') JST"
fi
git push -q origin HEAD:main
echo "pushed"
