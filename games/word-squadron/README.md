# 낱말 비행대 (Word Squadron)

**바로 하기:** https://ina-seol.github.io/culture-club/word-squadron/

3·4학년 영어 복습 슈팅 게임. 영어 낱말이 적힌 외계 비행선 편대를 아래에서 쏘아 맞힙니다.
낱말과 문장은 낱말 놀이터·잉크 골목 산책과 같은 `games/words/3학년…txt`, `4학년…txt` (낱말 놀이터 원본을 복사해 둔 것) 에서 읽습니다.

| 라운드 | 하는 법 |
|---|---|
| 뜻 | 위 칸의 한국어 뜻을 보고 알맞은 영어 낱말 비행선을 쏴요 |
| 듣기 | 들린 영어 낱말 비행선을 쏴요 (칸을 누르거나 `R` 로 다시 듣기) |
| 문장 | 문장 뜻을 보고 낱말 비행선을 문장 순서대로 쏴요 (끼어든 낱말 1~2개) |

한 판은 8라운드(뜻 4 · 듣기 2 · 문장 2). 틀린 비행선을 쏘면 그 낱말 뜻을 보여 주고 그 비행선이 달려들어요. 두 번 틀리면 정답 이름표가 반짝여요.
달려드는 비행선은 쏘아서 막을 수 있고(틀림으로 세지 않음), 낱말 없는 보너스 편대도 가끔 지나가요.
3학년은 하트 4개·느린 공격, 4학년은 하트 3개에 편대도 총을 쏴요. 실수 없이 깬 라운드는 하트 1개 회복.

키보드: `←` `→` 움직이기, `스페이스` 쏘기, `R` 다시 듣기, `M` 배경음악, `Esc` 처음으로. 시작 화면에서 `3`·`4` 학년, `Enter` 시작.
터치·마우스: 화면을 누른 채 좌우로 움직이면 따라가며 자동으로 쏩니다.

## 만들기

컬처클럽 저장소 안 `games/word-squadron` 에서:

```powershell
npm install --prefix games/word-squadron
npm run build --prefix games/word-squadron
```

`public/word-squadron/index.html` 한 파일이 나오고(글꼴 `public/fonts/SBAggro*.woff` 는 함께 복사됩니다.), 커밋해서 main 에 올리면 컬처클럽 배포 때 `/culture-club/word-squadron/` 로 함께 올라갑니다. 개발할 때는 `npm run dev --prefix games/word-squadron` (포트 5182).

## 파일

| 파일 | 설명 |
|---|---|
| `src/data.ts` | 낱말·문장 읽기, 문장 뜻(KO) |
| `src/logic.ts` | 한 판 만들기(시드 고정) + 모든 학년·단원 조합 자체 점검 `selfTest()` |
| `src/sprites.ts` | 픽셀 그림(주인공, 적 3종, 보너스 비행선, 하트) |
| `src/audio.ts` | 효과음·칩튠 배경음악(Web Audio), 영어 음성 |
| `src/main.ts` | 게임 흐름·그리기·입력, `window.__omGame` 테스트 훅(`advance`, `autopilot` 등) |
