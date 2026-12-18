#!/bin/sh
# Pull the latest play tool and sheet from GitHub, switch them to this server, and deploy.
# GitHub Actions runs it on every push to main in either repo (.github/workflows/deploy.yml).
# By hand, from this folder (once: npx wrangler login):  sh deploy.sh
set -e
cd "$(dirname "$0")"
src=.wrangler/src
repos="newfabula-play newbula-sheet"
heads() { for r in $repos; do git ls-remote "https://github.com/hangyul219-prog/$r" HEAD | cut -f1; done; }
# every file a repo serves (as GitHub Pages does), minus what only the authors use
serve() { (cd "$src/$1" && git ls-files -z | grep -z -v -E '^(\.|tests/|tools/|cloudflare/)|\.md$' | xargs -0 cp --parents -t "$2") }
while :; do
  for r in $repos; do
    if [ -d "$src/$r" ]; then git -C "$src/$r" -c core.longpaths=true pull -q; else git -c core.longpaths=true clone -q --depth 1 "https://github.com/hangyul219-prog/$r" "$src/$r"; fi
  done
  built=$(for r in $repos; do git -C "$src/$r" rev-parse HEAD; done)
  find public -mindepth 1 -maxdepth 1 ! -name fbshim.js -exec rm -rf {} +
  mkdir -p public/sheet
  serve newfabula-play "$PWD/public"
  serve newbula-sheet "$PWD/public/sheet"
  python tools/cf_apply.py
  npx -y wrangler deploy
  # the other repo's run may have finished first with newer code: build again until what is live is what is on GitHub
  [ "$(heads)" = "$built" ] && break
  echo "a repo changed during the deploy: building again"
done
