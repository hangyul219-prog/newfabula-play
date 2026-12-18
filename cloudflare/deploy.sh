#!/bin/sh
# Pull the latest play tool and sheet from GitHub, switch them to this server, check them, and deploy.
# GitHub Actions runs it on every push to main in either repo (.github/workflows/deploy.yml).
# By hand, from this folder (once: npx wrangler login):  sh deploy.sh
set -e
cd "$(dirname "$0")"
src=.wrangler/src
gh=https://github.com/hangyul219-prog
repos="newfabula-play newbula-sheet"
heads() { for r in $repos; do git ls-remote "$gh/$r" HEAD | cut -f1; done; }
# every file a repo serves (as GitHub Pages does), minus what only the authors use
serve() { (cd "$src/$1" && git ls-files -z | grep -z -v -E '^(\.|tests/|tools/|cloudflare/)|\.md$' | xargs -0 cp --parents -t "$2") }
while :; do
  for r in $repos; do
    if [ -d "$src/$r" ]; then git -C "$src/$r" -c core.longpaths=true pull -q; else git -c core.longpaths=true clone -q --depth 1 "$gh/$r" "$src/$r"; fi
  done
  built=$(for r in $repos; do git -C "$src/$r" rev-parse HEAD; done)
  rm -rf public src && mkdir -p public/sheet src
  # the server is persona's (persona_play_tool/cloudflare): one copy, so a fix there reaches here on the next deploy
  p=$(git ls-remote "$gh/persona_play_tool" HEAD | cut -f1)
  for f in src/worker.js src/tree.js public/fbshim.js; do
    curl -fsS "https://raw.githubusercontent.com/hangyul219-prog/persona_play_tool/$p/cloudflare/$f" -o "$f"
  done
  serve newfabula-play "$PWD/public"
  serve newbula-sheet "$PWD/public/sheet"
  python tools/cf_apply.py
  # the built site on a local server: both pages open, take a group code, join a room and sync, with no page error
  python -I -X utf8 tests/e2e_test.py --local
  # the game rules on the exact play tool about to ship (655 combat scenarios); a failure stops the deploy
  python -I -X utf8 "$src/newfabula-play/tests/combat_test.py"
  # offline edits merging back into the room on rejoin, and the battle HUD
  python -I -X utf8 "$src/newfabula-play/tests/sync_test.py"
  python -I -X utf8 "$src/newfabula-play/tests/hud_test.py"
  npx -y wrangler deploy
  # the other repo's run may have finished first with newer code: build again until what is live is what is on GitHub
  [ "$(heads)" = "$built" ] && break
  echo "a repo changed during the deploy: building again"
done
