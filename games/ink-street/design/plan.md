# 잉크 골목 산책 (Ink Street) — plan

OpenGame 워크플로(openmotion-game: brief → plan → build → validate → playtest → cover)에 맞춘 기획 메모.

- **First-glance identity:** 펜 한 자루로 그린 골목. 아이가 아침부터 밤까지 골목을 걸으며 이웃과 영어로 말을 주고받는다.
- **Native fun engine:** 대화에 맞는 대답을 고르면 세상이 반응한다(이웃이 손 흔들기·인사·모자 들기, 집 앞 등불이 켜짐, 간판에 글씨가 써짐).
- **Native outcome model:** 산책 10번의 만남. 첫 시도에 맞히면 밝은 등불, 다시 맞히면 작은 등불. 결과는 켠 등불 수.
- **3C:** discrete-ui. 자동 걷기 + 만남마다 답 3개 중 하나 고르기(터치, 숫자 1·2·3, 방향키+Enter).
- **Core loop:** puzzle-pressure 없이 progression(아침→밤). 실패해도 진행은 계속됨(초등 3·4학년).
- **Signature twist:** 대답할수록 하루가 흐른다. 하늘·종이·잉크가 낮에서 밤으로 뒤집힌다.
- **Peak moment:** 밤 광장에서, 켜 둔 등불들이 하늘로 날아오른다.

## 만남 3가지
1. 대화(talk): 이웃의 질문·말(교과서 문장) → 알맞은 대답 고르기.
2. 뜻(meaning): 이웃의 문장 → 한국어 뜻 고르기.
3. 간판(sign): 빈 간판의 한국어 뜻 → 영어 낱말 고르기, 맞히면 간판에 글씨가 써진다.

## Invariants (Hard fails)
- 모든 만남에서 정답은 보기 3개 중 정확히 1개, 보기끼리 글자가 겹치지 않는다.
- 같은 뜻(예: "아니, 그렇지 않아.")을 가진 다른 문장이 오답 보기로 나오지 않는다.
- 어떤 학년·단원 조합을 골라도 산책이 만들어지고(최소 6번 만남), 끝까지 갈 수 있다.
- 틀려도 막히지 않는다: 두 번 틀리면 정답을 보여 주고 다음으로 간다.

## Config levers
`STOPS`(10), `GAP`(만남 사이 거리), `TAU_START/END`(아침/밤), `MIX`(대화·뜻·간판 비율), `SPEECH_RATE`.

## Content source
`../words/3학년_영어_천재_함순애.txt`, `4학년…txt` (낱말 놀이터와 같은 원본). 문장 뜻은 english-mini-play 의 KO 목록과 같다.
