/* DAY4 예시 미션 6종 — 학생에게 보여도 되는 부분만. 정답 코드·숨은 규칙은 js/answers.js(교사용)에 있음. */
(function () {
  var T = (globalThis.TCP = globalThis.TCP || {});
  var ROBOT = '공용 로봇: 왼쪽 바퀴 C, 오른쪽 바퀴 D, 앞 거리 센서 E, 바닥 컬러 센서 F, 이동 속도 20~30%, 90° 회전 설정값은 모둠 보정 기록 사용';
  T.MISSION_EXAMPLES = {
    A: { code: 'THE MAZE', title: '장애물 미로 탈출', kind: 'robot', tech: '순차 · 반복 · 최적화',
      story: '연구소 복도에 보안 장애물이 나타났다. 제한된 명령 블록만으로 장애물을 피해 금고 칸에 도착하라.',
      materials: '미션 매트 A(4×5, 칸 30cm), 장애물 상자 1개, 출발 표시 테이프', start: '(1,4) 칸 중앙, 북쪽을 봄',
      success: '(1,0) 목표 칸 도착, 장애물에 닿지 않기', limit: '동작 블록 9개 이내 (모터 설정·정지 블록은 세지 않고, 회전 블록은 셈)',
      timeLimit: 15, map: '매트 A: 장애물 (1,2) 하나', hint: '장애물을 오른쪽으로 돌아가요. 직각 회전이 몇 번 필요한지 먼저 세어 보세요.', robot: ROBOT },
    B: { code: 'THE TRANSPORTER', title: '비밀 물자 왕복 배송', kind: 'robot', tech: '정밀 주행 · 거리 계산',
      story: '비밀 물자를 60cm 앞 물자 구역까지 운반하고, 2초 동안 하역한 뒤 출발점으로 돌아와야 한다.',
      materials: '직선 구간 1m 이상, 종이 화물(가벼운 상자), 출발선·물자 구역 테이프', start: '출발선에 앞바퀴를 맞추고 앞을 봄',
      success: '물자 구역 도착 후 2초 정지, 출발선 ±5cm 안으로 복귀, 화물이 떨어지지 않음', limit: '속도 30% 이하, 집게 조립 없이 로봇 위에 화물 얹기',
      timeLimit: 15, map: '출발선에서 60cm 지점에 물자 구역 표시', hint: '갈 때와 올 때의 거리가 같아요. 방향을 돌리지 않고 돌아오는 방법은?', robot: ROBOT },
    C: { code: 'THE GUARDIAN', title: '어디서든 멈추는 경비 로봇', kind: 'robot', tech: '거리 센서 · 조건문 · 일반화',
      story: '경비 로봇은 침입자(장애물)가 어디에 있든 부딪히기 전에 멈춰야 한다. 장애물 위치가 바뀌어도 같은 코드를 써야 한다.',
      materials: '장애물 상자, 줄자, 출발선 테이프', start: '출발선, 앞을 봄. 장애물은 출발 전에 60cm 또는 90cm 지점에 놓음(움직이는 중에 넣지 않기)',
      success: '60cm와 90cm 두 경우 모두 충돌 없이 정지, 센서~장애물 10~25cm, 실제 정지 거리 2회 기록', limit: '두 위치에서 코드를 고치지 않고 그대로 사용',
      timeLimit: 15, map: '직선 구간 130cm 이상', hint: '정해진 거리만큼 가는 대신, 조금씩 가면서 매번 센서 값을 확인해 보세요.', robot: ROBOT },
    D: { code: 'THE COLOR CODE', title: '색깔 암호 해독 로봇', kind: 'robot', tech: '컬러 센서 · 다중 조건문',
      story: '바닥의 색깔 카드가 로봇에게 보내는 명령이다. 색마다 다른 행동을 하도록 프로그래밍하라.',
      materials: '빨강·파랑·초록 색 카드, 컬러 센서가 바닥에서 약 1cm 위에 오는 로봇', start: '정지한 로봇 아래에 카드 한 장을 넣고 실행',
      success: '빨강: 정지하고 표시 / 파랑: 오른쪽 회전 / 초록: 앞으로 15cm. 한 번 실행 후 정지', limit: '카드 하나씩 인식, 같은 카드를 반복 처리하지 않기',
      timeLimit: 15, map: '색 카드 3장', hint: '"만약 ~ 아니면 만약 ~" 처럼 조건을 여러 개 이어 붙여 보세요. 색을 못 읽으면 센서 높이와 조명을 확인!', robot: ROBOT },
    E: { code: 'MONSTER DETECTIVE', title: '몬스터 비밀 분류 기준', kind: 'monster', tech: 'AI · 데이터 · 논리연산',
      story: '검역소 시스템이 몬스터를 A와 B로 나눴다. 공개된 예시를 보고 숨은 기준을 추리해 새로운 몬스터를 분류하라.',
      materials: '몬스터 카드(공개 예시 6장 이상, 비공개 테스트 6장), 분류판', start: '공개 예시 카드를 A/B로 나눠 보여 줌',
      success: '비공개 테스트 카드를 모두 맞게 분류하고 규칙을 말로 설명하기', limit: '공개 카드와 테스트 카드는 서로 달라야 함, 질문 없이 카드로만 추리',
      timeLimit: 15, map: '몬스터 카드', hint: '한 가지 특징만 보지 말고 두 가지 특징을 함께 보세요.', robot: '로봇 사용 안 함 (AI 실험은 선택: 티처블 머신)' },
    F: { code: 'THE MASTER CODE', title: '게임 암호로 움직이는 로봇', kind: 'robot', tech: '소프트웨어 · 로봇 · 정보 표현',
      story: '엔트리 탈출 게임을 클리어하면 암호가 나타난다. 암호의 각 숫자는 로봇이 동쪽·북쪽·서쪽으로 갈 칸 수다.',
      materials: '엔트리 게임(성공하면 암호 231을 말하기), 빈 4×4 매트(칸 30cm)', start: '(0,3) 칸, 동쪽을 봄',
      success: '암호대로 움직여 마지막 칸에 정확히 정지', limit: '게임과 로봇 사이 암호는 사람이 전달, 칸 수를 거리(cm)로 바꿔 코딩',
      timeLimit: 15, map: '빈 4×4 매트', hint: '숫자 1개 = 30cm 한 칸. 방향을 바꿀 때마다 회전 블록이 필요해요.', robot: ROBOT }
  };
  T.MISSION_FIELDS = [
    ['alias', '팀 별칭', 'input'], ['title', '미션 제목', 'input'], ['story', '스토리', 'textarea'], ['tech', '사용 기술', 'input'],
    ['materials', '준비물', 'textarea'], ['start', '시작 상태 / 방향', 'input'], ['success', '성공 조건', 'textarea'],
    ['timeLimit', '제한 시간(분, 최대 15)', 'number'], ['limit', '제한 조건 (블록 수 등)', 'input'], ['map', '맵 · 카드', 'textarea'],
    ['hint', '힌트 (1개 이상)', 'textarea'], ['robot', '필요한 센서 / 차체 설정', 'textarea']
  ];
  T.MISSION_ANSWER_FIELDS = [['code', '정답 코드 / 정답표', 'textarea'], ['expected', '예상 결과', 'textarea'], ['fix', '오류 수정 기록', 'textarea']];
  T.SCORE_CRITERIA = [['creative', '문제 창의성'], ['valid', '실행·검증 가능성'], ['algo', '알고리즘 활용'], ['debug', '상대 문제 분석·디버깅'], ['team', '협업·발표']];
  T.AWARDS = ['코드 마스터', '미션 디자이너', '로봇 엔지니어', 'AI 탐정', '디버깅 마스터', '팀워크'];
})();
