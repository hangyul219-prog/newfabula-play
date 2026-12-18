# 파뷸라 (Cloudflare)

플레이툴(`/`)과 시트(`/sheet/`)를 Cloudflare Worker 하나로 서비스해요. 페르소나 벨벳룸과 같은 구조예요.
주소: https://fabula.hangyul052.workers.dev

- `src/worker.js`, `src/tree.js`, `public/fbshim.js`: 페르소나(`persona_play_tool/cloudflare`)와 같은 서버와, Firebase 대신 붙는 브라우저 모듈.
  그룹 코드마다 저장소(Durable Object) 하나에 데이터를 둬요.
- `tools/cf_apply.py`: 툴을 이 서버용으로 바꿔요 (Firebase SDK → `/fbshim.js`, Firebase 설정 → 그룹 코드).
  `tpaper-data.js`(40MB)의 종이 지도 그림은 `public/assets/`로 빼요. Cloudflare 파일 한도가 25MB라서요.

툴 원본은 그대로 `newfabula-play`(플레이툴)와 `newbula-sheet`(시트)예요. 두 저장소에서 GitHub Pages가 내보내는 파일을
그대로 복사하고(`tests/`, `tools/`, `cloudflare/`, 점으로 시작하는 것, `.md` 빼고), `public/`에는 `fbshim.js`만 저장소에 있어요.

## 배포

두 저장소 중 어디든 main에 올리면 GitHub Actions(`.github/workflows/deploy.yml`)가 `deploy.sh`를 실행해요.
두 저장소의 Settings → Secrets and variables → Actions에 `CLOUDFLARE_API_TOKEN`(Workers 편집 권한)과
`CLOUDFLARE_ACCOUNT_ID`가 있어야 해요. 손으로 하려면 이 폴더에서 `sh deploy.sh` (처음 한 번 `npx wrangler login`).

`cf_apply.py`가 "not found"로 멈추면 툴의 Firebase 설정 화면 구조가 바뀐 거예요. 그 부분의 바꾸는 규칙을 고쳐야 해요.

## 그룹 코드

허용된 코드만 쓸 수 있어요. 지금은 `takoyaki` (긴 코드의 별칭). 바꾸거나 더하려면 `npx wrangler secret put GROUPS`
(쉼표로 구분, `별칭=코드`는 같은 저장소). 넣는 값이 목록 전체를 바꿔요.

## 테스트

    npx wrangler dev --port 8796 --persist-to <짧은 경로>
    node tests/shim.test.mjs http://127.0.0.1:8796
    python -I -X utf8 tests/e2e_test.py http://127.0.0.1:8796 <그룹 코드> <방> <캐릭터 수>
