# 파뷸라 (Cloudflare)

플레이툴(`/`)과 시트(`/sheet/`)를 Cloudflare Worker 하나로 서비스해요. 페르소나 벨벳룸과 같은 서버를 써요.
주소: https://fabula.hangyul052.workers.dev

- 서버(`src/worker.js`, `src/tree.js`)와 Firebase 대신 붙는 브라우저 모듈(`public/fbshim.js`)은 페르소나 것을 그대로 써요.
  배포할 때 `persona_play_tool/cloudflare`의 최신 커밋에서 받아 와요. 고칠 때는 페르소나 쪽을 고치면 돼요.
  그룹 코드마다 저장소(Durable Object) 하나에 데이터를 둬요.
- `tools/cf_apply.py`: 툴을 이 서버용으로 바꿔요 (Firebase SDK → `/fbshim.js`, Firebase 설정 → 그룹 코드).
  큰 그림(툴의 테마 그림, `tpaper-data.js`의 종이 지도)은 `public/assets/`로 빼요. 툴을 고쳐 올려도 그림은 다시 받지 않아요.
- `tests/e2e_test.py`: 진짜 툴 두 개를 열어 그룹 코드를 넣고 방에 들어가요. 페이지 오류나 못 받은 파일이 있으면 실패해요.

툴 원본은 그대로 `newfabula-play`(플레이툴)와 `newbula-sheet`(시트)예요. 두 저장소에서 GitHub Pages가 내보내는 파일을
그대로 복사해요(`tests/`, `tools/`, `cloudflare/`, 점으로 시작하는 것, `.md` 빼고). `public/`과 `src/`는 배포할 때 만들어져요.
GitHub Pages 주소로 열면 이 주소로 넘어와요 (두 툴의 `<head>` 첫 줄).

## 배포

두 저장소 중 어디든 main에 올리면 GitHub Actions(`.github/workflows/deploy.yml`)가 `deploy.sh`를 실행해요.
`deploy.sh`는 만든 사이트를 먼저 내 컴퓨터(러너) 안의 서버에 띄워 `tests/e2e_test.py --local`로 확인하고, 통과해야 배포해요.
두 저장소의 Actions 시크릿 `CLOUDFLARE_API_TOKEN`(Workers 편집 권한)과 `CLOUDFLARE_ACCOUNT_ID`가 필요해요.
손으로 하려면 이 폴더에서 `sh deploy.sh` (처음 한 번 `npx wrangler login`, 확인에 `pip install playwright`).

페르소나 서버만 고쳤을 때는 다음에 파뷸라를 올릴 때 같이 들어가요. 바로 넣으려면 Actions → deploy → Run workflow.

`cf_apply.py`가 "not found"로 멈추면 툴의 Firebase 설정 화면 구조가 바뀐 거예요. 그 부분의 바꾸는 규칙을 고쳐야 해요.

## 그룹 코드

허용된 코드만 쓸 수 있어요. 코드는 이 저장소에 적지 마세요 (공개 저장소예요).
바꾸거나 더하려면 `npx wrangler secret put GROUPS` (쉼표로 구분, `별칭=코드`는 그 코드와 같은 저장소). 넣는 값이 목록 전체를 바꿔요.
