# 잉크 골목 산책 (Ink Street)

**바로 하기:** https://ina-seol.github.io/culture-club/ink-street/

3·4학년 영어 대화 복습 게임. 펜으로 그린 골목을 아이가 아침부터 밤까지 걸으며 이웃 10명을 만납니다.
낱말과 문장은 낱말 놀이터와 같은 `games/words/3학년…txt`, `4학년…txt` (낱말 놀이터 원본을 복사해 둔 것) 에서 읽습니다.

| 만남 | 하는 법 |
|---|---|
| 대화 | 이웃의 말(교과서 문장)을 듣고 알맞은 대답을 골라요 |
| 뜻 | 이웃이 한 영어 문장의 한국어 뜻을 골라요 |
| 간판 | 빈 간판의 한국어 뜻을 보고 영어 낱말을 고르면 간판에 글씨가 써져요 |

이웃 사이 길에서는 아이가 저절로 달리고, 점프로 웅덩이·잠든 고양이·굴러오는 공을 넘고 상자 위에 올라서며 별을 모아요. 부딪히면 꽈당 넘어지고 별 2개를 잃어요(공중에서 한 번 더 뛸 수 있고, 4학년은 조금 더 빨라요).

한 번에 맞히면 집 앞 등불이 환하게, 다시 맞히면 작게 켜집니다. 대답할수록 하루가 흘러 밤이 되고, 마지막 광장에서 켠 등불이 하늘로 날아오릅니다. 두 번 틀리면 정답이 반짝여서 막히지 않아요.

키보드: `스페이스`·`↑` 점프(공중에서 한 번 더, 짧게 누르면 낮게), `1` `2` `3` 고르기, `R` 다시 듣기, `M` 배경음악, `Esc` 처음으로. 시작 화면에서 `3`·`4` 학년, `Enter` 시작.

## 만들기

컬처클럽 저장소 안 `games/ink-street` 에서:

```powershell
npm install --prefix games/ink-street
npm run build --prefix games/ink-street
```

`public/ink-street/index.html` 한 파일이 나오고(배경음악 `public/bgm.mp3` 는 함께 복사됩니다.), 커밋해서 main 에 올리면 컬처클럽 배포 때 `/culture-club/ink-street/` 로 함께 올라갑니다. 개발할 때는 `npm run dev --prefix games/ink-street` (포트 5181).

## 파일

| 파일 | 설명 |
|---|---|
| `src/data.ts` | 낱말·문장 읽기, 문장 뜻(KO), 대화 짝과 손으로 고른 오답 |
| `src/logic.ts` | 산책 만들기(시드 고정) + 모든 학년·단원 조합 자체 점검 `selfTest()` |
| `src/scene.ts`, `src/figures.ts` | 골목·집·등불·간판, 이웃과 주인공 그림 (line-art-animation 라이브러리 `src/lib`) |
| `src/main.ts` | 화면 흐름, 소리(브라우저 영어 음성), `window.__omGame` 테스트 훅 |
| `design/plan.md` | OpenGame 워크플로 기획 메모 |
| `opengame/logic.js` | OpenGame 검사기용 규칙 모델 |
