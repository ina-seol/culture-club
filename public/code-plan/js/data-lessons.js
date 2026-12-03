/* 5일 10차시 수업 화면 내용. body 는 작성자가 쓴 고정 HTML (사용자 입력 아님).
   <div data-w="위젯이름" ...></div> 자리에 app.js 가 상호작용 위젯을 붙임.
   교사용 풀이·정답·트러블슈팅은 js/answers.js 의 SCREENS 에 있음(학생용 빌드에서 빠짐). */
(function () {
  var T = (globalThis.TCP = globalThis.TCP || {});
  function link(url, label, note) { return '<a class="btn ext" href="' + url + '" target="_blank" rel="noopener noreferrer">' + label + ' ↗</a>' + (note ? '<span class="small"> ' + note + '</span>' : ''); }
  function pb(cat, text, ind) { return '<div class="pb cat-' + cat + '" style="margin-left:' + (ind || 0) * 1.4 + 'em"><span class="cat-tag">' + { start: '시작', flow: '흐름', move: '움직임', look: '생김새', judge: '판단', data: '자료', motor: '모터', sensor: '센서', light: '빛' }[cat] + '</span><span>' + text + '</span></div>'; }
  function stack(title, lines) { return '<div class="pstack"><div class="pobj">' + title + '</div>' + lines.join('') + '</div>'; }
  var WB = '<p class="badge warn">의사 블록(알고리즘 레시피)이에요. 실제 SPIKE Word Blocks 블록 이름은 앱 버전에 따라 다르니 그대로 붙여 넣는 코드가 아니에요.</p>';
  T.LINKS = {
    maze: 'https://blockly.games/maze?lang=ko', aquatic: 'https://studio.code.org/s/aquatic/lessons/1/levels/1', turtle: 'https://blockly.games/turtle?lang=ko',
    entry: 'https://playentry.org/', entryDoc: 'https://docs.playentry.org/user/block_motion.html',
    legoBuild: 'https://education.lego.com/ko-kr/product-resources/spike-prime/downloads/building-instructions/',
    tc1: 'https://education.lego.com/ko-kr/lessons/prime-competition-ready/training-camp-1-driving-around/',
    tc2: 'https://education.lego.com/ko-kr/lessons/prime-competition-ready/training-camp-2-playing-with-objects/',
    tc3: 'https://education.lego.com/ko-kr/lessons/prime-competition-ready/training-camp-3-react-to-lines/',
    spike: 'https://spike.legoeducation.com/', tm: 'https://teachablemachine.withgoogle.com/train'
  };
  var L = T.LINKS;

  T.DAYS = [
    /* ======================= DAY 1 ======================= */
    { id: 'day1', no: 1, code: 'CODE TRAINING', title: '코딩 훈련 및 게임 개발', result: '엔트리 게임 기본 엔진', piece: 'RULE',
      schedule: [['0~5', '세계관'], ['5~10', '개념'], ['10~25', 'Blockly 미로'], ['25~35', 'Code.org'], ['35~40', '풀이 비교'], ['40~50', '쉬는 시간'], ['50~55', '완성 게임 체험'], ['55~65', '기본 오브젝트'], ['65~80', '이동·충돌 코딩'], ['80~90', '저장']],
      screens: [
        { id: 'd1s1', time: '0~5분', min: 5, phase: '개념', title: '사라진 마스터 코드',
          goal: '캠프 세계관과 5일 동안 모을 코드 피스 5개를 안다.', ask: '연구소의 마스터 코드가 사라졌다면, 무엇부터 복원해야 할까요?',
          do: '세계관 듣기, 모둠(A~F) 별칭 정하기', prep: '프로젝터, 모둠 자리표', done: '모둠마다 별칭을 정하고 5개 피스 이름을 말할 수 있다.',
          body: '<div class="story"><p class="lead">비밀 연구소의 <b>마스터 코드</b>가 사라졌다. 남은 것은 다섯 조각의 단서뿐.</p><p>여러분은 오늘부터 <b>코드 연구원</b>이에요. 5일 동안 규칙을 익히고, 게임을 만들고, 로봇을 움직이고, AI를 훈련시키고, 서로의 미션에 도전하며 코드 피스를 복원합니다.</p></div>' +
            '<div class="piece-row" data-w="pieceLegend"></div>' +
            '<h3>연구소 규칙</h3><ul class="rules"><li>탈락은 없어요. 한 번 받은 피스는 빼앗기지 않아요.</li><li>빨리 끝내는 것보다 <b>내 코드를 설명하고 더 좋게 고치는 것</b>이 중요해요.</li><li>실패는 디버깅의 재료예요. 무엇이 왜 틀렸는지 기록해요.</li><li>모둠 안에서 역할을 돌아가며 맡아요.</li></ul>' },
        { id: 'd1s2', time: '5~10분', min: 5, phase: '개념', title: '코드의 네 가지 규칙',
          goal: '순차·반복·선택·변수의 뜻을 로봇·게임 예시로 설명한다.', ask: '“앞으로, 앞으로, 앞으로, 앞으로”를 더 짧게 쓰려면?',
          do: '개념 카드 읽고 예시 하나씩 말하기', prep: '개념 카드(화면)', done: '네 개념 중 두 개 이상을 예시로 설명한다.',
          body: '<div class="concepts">' +
            '<article class="concept"><h4>순차 <small>Sequence</small></h4><p>명령을 위에서 아래로 차례대로 실행해요.</p><p class="ex"><b>로봇</b> 앞으로 30cm → 오른쪽 회전 → 앞으로 30cm</p><p class="ex"><b>게임</b> 시작 위치로 이동 → 모양 보이기</p></article>' +
            '<article class="concept"><h4>반복 <small>Loop</small></h4><p>같은 명령을 여러 번 되풀이해요.</p><p class="ex"><b>로봇</b> 4번 반복 [앞 30cm, 오른쪽 회전] → 사각형</p><p class="ex"><b>게임</b> 계속 반복하며 방향키 확인</p></article>' +
            '<article class="concept"><h4>선택 <small>Condition</small></h4><p>조건이 참일 때만 실행해요.</p><p class="ex"><b>로봇</b> 만약 거리 ≤ 20cm 이면 정지</p><p class="ex"><b>게임</b> 만약 벽에 닿았다면 이전 위치로</p></article>' +
            '<article class="concept"><h4>변수 <small>Variable</small></h4><p>값을 기억하는 이름 붙은 상자예요.</p><p class="ex"><b>로봇</b> 회전 보정값 = 92</p><p class="ex"><b>게임</b> 피스수에 1 더하기</p></article></div>' },
        { id: 'd1s3', time: '10~25분', min: 15, phase: '데모', title: 'Blockly 미로 훈련소',
          goal: '블록으로 미로를 풀며 순차·반복·선택을 경험한다.', ask: '같은 미로를 더 적은 블록으로 풀 수 있을까요?',
          do: '수준에 맞는 단계부터 풀기, 가장 짧은 풀이의 블록 수 기록', prep: '크롬북, 인터넷', done: '자기 수준 단계 3개 이상 해결, 블록 수 기록',
          body: '<div class="path3"><div><h4>처음 해 봐요</h4><p>1~5단계</p></div><div><h4>해 본 적 있어요</h4><p>6~9단계</p></div><div><h4>도전!</h4><p>10단계</p></div></div>' +
            '<p class="row wrap">' + link(L.maze, 'Blockly Games 미로 (한국어)') + '</p>' +
            '<p class="small">새 탭으로 열려요. 실제 화면의 단계 순서·언어·접속은 수업 전에 선생님이 확인해요. 학교에서 열리지 않으면 바로 다음 화면의 <b>CODE OPTIMIZER 문제 1</b>로 대신해요. 완료는 자기 기록과 선생님 확인으로 해요(외부 사이트 점수는 가져오지 않아요).</p>' +
            '<div data-w="record" data-key="d1.blockly" data-fields="해결한 단계 번호|가장 적은 블록으로 푼 단계와 블록 수|어려웠던 점"></div>' },
        { id: 'd1s4', time: '10~25분 (대체·보충)', min: 15, phase: '단계별 코딩', title: 'CODE OPTIMIZER 문제 1 · 최단 탈출',
          goal: '블록 5개 이하로 목표에 도착하는 코드를 만든다.', ask: '벽을 피하는 길은 몇 가지일까요? 그중 블록이 가장 적은 길은?',
          do: '블록을 골라 코드 만들기 → 실행 → 블록 수 줄이기', prep: '크롬북 또는 프로젝터', done: '블록 5개 이하로 성공',
          body: '<div data-w="maze" data-p="p1"></div>' },
        { id: 'd1s5', time: '25~35분', min: 10, phase: '미션', title: 'Code.org 반복·조건 + 순찰 경로',
          goal: '반복 블록으로 긴 코드를 짧게 줄인다.', ask: '똑같은 동작이 반복되는 부분을 찾았나요?',
          do: 'Code.org에서 반복·조건 문제 선택해 풀기, 또는 문제 2 해결', prep: '크롬북, 인터넷', done: '반복을 써서 문제 1개 이상 해결',
          body: '<p class="row wrap">' + link(L.aquatic, 'Code.org 수중 코딩 (반복·조건 단원)') + '</p><p class="small">교사가 미리 반복·조건 문제 번호를 골라 칠판에 적어 두세요. 접속이 안 되면 아래 자체 문제로 진행해요.</p>' +
            '<div data-w="maze" data-p="p2"></div>' },
        { id: 'd1s6', time: '35~40분', min: 5, phase: '학생 기록', title: '풀이 비교 · 버그 찾기',
          goal: '서로 다른 풀이를 비교하고, 오류 코드의 첫 오류 위치와 이유를 설명한다.', ask: '로봇이 어디서, 왜 멈췄나요? 어떻게 고치면 될까요?',
          do: '오류 코드를 한 단계씩 실행 → 첫 오류 위치·이유 기록 → 고친 코드 실행', prep: '프로젝터', done: '첫 오류 위치(좌표)와 이유를 한 문장으로 기록',
          body: '<div data-w="maze" data-p="p3"></div><div data-w="record" data-key="d1.debug" data-fields="첫 오류가 난 블록과 위치(좌표)|왜 오류가 났나요?|고친 코드"></div>' },
        { id: 'd1s7', time: '심화 (빨리 끝낸 연구원)', min: 5, phase: '미션', title: '문제 4 · 두 맵에서 통하는 코드',
          goal: '칸 수를 외우지 않고 센서 조건으로 멈추는 일반적인 코드를 만든다.', ask: '벽 위치가 바뀌어도 고치지 않아도 되는 코드는 어떻게 만들까요?',
          do: '맵 A·B 모두 통과하는 코드 하나 만들기', prep: '-', done: '“두 맵 모두 검사”에서 둘 다 성공',
          body: '<div data-w="maze" data-p="p4"></div><p class="small">이 코드는 “앞이 막혔는지” 확인해 멈추는 직선 문제예요. 모든 미로를 자동으로 푸는 코드는 아니에요. 3일차 거리 센서 자동 정지(R4)와 같은 생각이에요.</p><p class="row wrap">' + link(L.turtle, '더 하고 싶다면: Blockly 거북이') + '</p>' },
        { id: 'd1s8', time: '40~55분', min: 5, phase: '데모', title: '휴식 후 · 완성 게임 체험',
          goal: '만들 게임(ESCAPE FROM SECTOR X)의 규칙과 필수 기능 5가지를 안다.', ask: '이 게임이 되려면 어떤 기능이 꼭 있어야 할까요?',
          do: '(쉬는 시간 10분 뒤) 데모 게임 해 보기, 필수 기능 5가지 찾기', prep: '프로젝터, 크롬북', done: '이동·벽 충돌·피스 1회 획득·잠긴 출구·클리어를 말할 수 있다.',
          body: '<p class="badge soft">40~50분 쉬는 시간</p><div data-w="entryDemo"></div><h3>필수 기능 5가지</h3><ol class="must"><li>방향키 이동</li><li>벽 충돌(통과 못 함)</li><li>코드 피스 1번만 획득</li><li>피스 3개 전에는 잠긴 출구</li><li>클리어 화면</li></ol><p class="small">적·HP·제한 시간은 2일차 심화예요.</p>' },
        { id: 'd1s9', time: '55~65분', min: 10, phase: '단계별 코딩', title: '기본 오브젝트와 좌표',
          goal: '엔트리 무대 좌표로 오브젝트를 배치하고 RESET/PLAY 신호 구조를 만든다.', ask: '무대 한가운데의 좌표는? 왼쪽 아래 구석은?',
          do: '시작 템플릿 열기(또는 오브젝트 추가) → 배치표대로 위치 확인 → 변수·신호 만들기', prep: '엔트리 시작 템플릿 또는 에셋 ZIP', done: 'Player·Wall1~3·Piece1~3·Exit 배치, 변수 피스수·게임상태, 신호 RESET·PLAY·CLEAR 생성',
          body: '<p class="row wrap">' + link(L.entry, '엔트리 열기') + link(L.entryDoc, '엔트리 움직임 블록 도움말') + '</p>' +
            '<div data-w="entryLayout"></div>' +
            '<h3>공용 변수와 신호</h3><div class="two"><div><h4>변수</h4><ul><li><b>피스수</b> (모든 오브젝트)</li><li><b>게임상태</b>: 0 진행, 1 성공, 2 실패</li><li><b>이전X, 이전Y</b> (Player 전용)</li><li><b>획득</b> (각 피스 전용)</li><li>심화: HP, 시간, 방향, 무적</li></ul></div><div><h4>신호</h4><ul><li><b>RESET</b> 모두 처음 상태로</li><li><b>PLAY</b> 게임 로직 시작</li><li><b>CLEAR</b> 성공</li><li><b>FAIL</b> 실패(심화)</li></ul><p class="small">게임상태를 처음으로 되돌리는 건 Controller 한 곳만! 초기화가 끝나기 전에는 게임 로직이 움직이지 않게 “RESET 보내고 기다리기” 뒤에 PLAY를 보내요.</p></div></div>' +
            '<div data-w="recipe" data-steps="1"></div>' },
        { id: 'd1s10', time: '65~80분', min: 15, phase: '단계별 코딩', title: '이동과 벽 충돌 코딩',
          goal: '방향키 이동과 이전 좌표 복귀로 벽 통과를 막는다.', ask: 'x와 y를 따로 검사하면 무엇이 좋을까요?',
          do: 'STEP 2 이동 → 테스트 → STEP 3 벽 충돌 → 모서리 테스트', prep: '엔트리', done: '4방향 이동, 벽·모서리·무대 가장자리 통과 불가',
          body: '<div data-w="recipe" data-steps="2,3"></div>' },
        { id: 'd1s11', time: '80~90분', min: 10, phase: '정리', title: '저장하고 RULE 피스 받기',
          goal: '작품을 저장하고 오늘 배운 규칙을 정리한다.', ask: '오늘 만든 코드에서 반복·선택·변수는 각각 어디에 있나요?',
          do: '작품 저장(파일 이름: 모둠-번호-sectorx), 한 줄 정리', prep: '저장 방법 안내', done: '저장 확인, 오늘 배운 개념 한 줄 기록',
          body: '<div class="callout"><h4>저장 체크</h4><ul class="checklist"><li>파일 이름에 실명 대신 모둠과 번호 쓰기 (예: C-3-sectorx)</li><li>저장 위치를 짝과 서로 확인</li><li>내일 이어서 할 STEP 번호 적어 두기</li></ul></div>' +
            '<div data-w="record" data-key="d1.wrap" data-fields="오늘 쓴 반복은 어디에?|오늘 쓴 선택(만일)은 어디에?|내일 이어서 할 STEP"></div><div data-w="submit" data-day="1"></div><div data-w="pieceAward" data-piece="RULE"></div>' }
      ] },

    /* ======================= DAY 2 ======================= */
    { id: 'day2', no: 2, code: 'GAME MASTER', title: '게임 완성 및 게임 교환전', result: '개인별 탈출 게임', piece: 'CODE',
      schedule: [['0~5', '불러오기'], ['5~18', '아이템'], ['18~30', '탈출 조건'], ['30~40', '테스트'], ['40~50', '쉬는 시간'], ['50~65', '심화 기능'], ['65~75', '짝 게임 교환'], ['75~82', '대표작 시연'], ['82~90', '저장']],
      screens: [
        { id: 'd2s1', time: '0~5분', min: 5, phase: '개념', title: '어제 작품 불러오기',
          goal: '저장한 작품을 열고 남은 STEP을 확인한다.', ask: '어제 어디까지 만들었나요? 지금 Player가 벽을 통과하나요?',
          do: '작품 열기 → 시작 버튼 → 이동·벽 확인', prep: '어제 저장 파일', done: '작품을 열고 STEP 3까지 작동 확인',
          body: '<div class="callout"><h4>작품이 안 열린다면</h4><ul><li>저장 위치·파일 이름(모둠-번호) 다시 확인</li><li>그래도 없으면 교사 시작 템플릿에서 STEP 1~3을 빠르게 다시 만들기 (레시피 참고)</li></ul></div><div data-w="recipe" data-steps="3"></div>' },
        { id: 'd2s2', time: '5~18분', min: 13, phase: '단계별 코딩', title: '아이템: 코드 피스 수집',
          goal: '충돌 감지와 변수로 피스를 한 번만 얻게 만든다.', ask: '피스 위에 계속 서 있으면 점수가 계속 오를까요? 왜?',
          do: 'Piece1 코드 만들기 → 테스트 → Piece2·3 복사 후 위치만 바꾸기', prep: '엔트리', done: '피스에 2초 닿아 있어도 피스수 1만 증가',
          body: '<div data-w="recipe" data-steps="4"></div>' },
        { id: 'd2s3', time: '18~30분', min: 12, phase: '단계별 코딩', title: '탈출 조건과 성공 화면',
          goal: '비교연산으로 출구를 열고 CLEAR 신호로 성공 화면을 띄운다.', ask: '출구가 열리는 조건과 성공하는 조건은 어떻게 다를까요?',
          do: 'Exit 코드 → ClearScreen 코드 → 2개/3개 수집 테스트', prep: '엔트리', done: '2개 수집 후 출구 실패, 3개 수집 후 성공 화면',
          body: '<div data-w="recipe" data-steps="5,6"></div>' },
        { id: 'd2s4', time: '30~40분', min: 10, phase: '학생 기록', title: '필수 테스트 7개',
          goal: '기대값과 실제값을 비교하며 내 게임을 검증한다.', ask: '테스트에 실패했다면, 기대값과 실제값이 어떻게 달랐나요?',
          do: '7개 테스트를 직접 해 보고 기록지 작성, 실패하면 고치고 다시', prep: '테스트 기록지', done: '필수 7개 기록 완료, 실패 항목은 수정 내용 기록',
          body: '<div data-w="testSheet"></div><details><summary>선생님 데모 게임으로 테스트 방법 보기</summary><div data-w="entryDemo"></div></details>' },
        { id: 'd2s5', time: '40~65분', min: 15, phase: '단계별 코딩', title: '심화: 적 · 체력 · 제한 시간',
          goal: '자동 왕복, 체력, 타이머를 추가하고 성공/실패가 동시에 일어나지 않게 한다.', ask: '시간이 0이 되는 순간 출구에 닿았다면 어떻게 될까요?',
          do: '(쉬는 시간 10분 뒤) STEP 7~9 중 하나 이상 추가, 또는 STEP 10 창작', prep: '엔트리', done: '심화 기능 1개 이상 작동, 종료 뒤 점수·입력 정지',
          body: '<p class="badge soft">40~50분 쉬는 시간</p><div data-w="recipe" data-steps="7,8,9,10"></div>' },
        { id: 'd2s6', time: '65~75분', min: 10, phase: '미션', title: '짝 게임 교환 테스트',
          goal: '다른 사람의 게임을 테스트하고 근거 있는 피드백을 준다.', ask: '친구 게임에서 버그를 찾았다면 어떻게 다시 일으킬 수 있나요?',
          do: '짝과 기기 바꾸기 → 체크리스트로 플레이 → 피드백 한 줄', prep: '체크리스트', done: '짝 게임 체크리스트 완료, 피드백 1개',
          body: '<ul class="checklist big"><li>시작 버튼을 두 번 눌러도 처음 상태로 돌아오나요?</li><li>벽 모서리로 비스듬히 가도 통과하지 않나요?</li><li>피스를 오래 밟아도 1점만 오르나요?</li><li>피스를 다 모으기 전에는 출구가 열리지 않나요?</li><li>성공 뒤에는 움직이지 않나요?</li></ul><div data-w="record" data-key="d2.peer" data-fields="짝 게임에서 잘된 점|찾은 버그와 다시 일으키는 방법|고치면 좋을 점"></div>' },
        { id: 'd2s7', time: '75~82분', min: 7, phase: '정리', title: '대표작 시연',
          goal: '코드의 핵심 부분을 설명하며 시연한다.', ask: '이 게임에서 가장 고민한 코드는 어디인가요?',
          do: '모둠 대표 1명 시연(1분) + 코드 한 부분 설명', prep: '프로젝터 연결', done: '모둠별 1개 시연',
          body: '<div class="callout"><h4>시연 1분 순서</h4><ol><li>게임 규칙 한 문장</li><li>플레이 20초</li><li>가장 고민한 코드 보여 주며 설명</li><li>다음에 추가하고 싶은 기능</li></ol></div><div data-w="presentTimer"></div>' },
        { id: 'd2s8', time: '82~90분', min: 8, phase: '정리', title: '저장하고 CODE 피스 받기',
          goal: '완성 작품을 저장하고 필수 테스트 통과 여부를 확인한다.', ask: '내 게임에서 신호는 몇 개 쓰였나요?',
          do: '저장, 테스트 통과 확인', prep: '-', done: '필수 테스트 통과 모둠 CODE 피스',
          body: '<div data-w="submit" data-day="2"></div><div data-w="pieceAward" data-piece="CODE"></div>' }
      ] },

    /* ======================= DAY 3 ======================= */
    { id: 'day3', no: 3, code: 'ROBOT & AI LAB', title: '로봇 주행 및 몬스터 AI 연구', result: '센서 주행 코드와 분류 모델', piece: 'ROBOT',
      schedule: [['0~15', '부분 조립·포트'], ['15~20', '연결'], ['20~30', '정밀 주행'], ['30~40', '장애물 주행'], ['40~50', '쉬는 시간'], ['50~70', '거리 센서 정지·회피'], ['70~82', '몬스터 추리·AI 1차'], ['82~90', '정리']],
      screens: [
        { id: 'd3s1', time: '0~15분', min: 15, phase: '개념', title: '부분 조립과 포트 확인',
          goal: '사전 조립된 차체에 센서를 달고 포트를 캠프 기준대로 연결한다.', ask: '거리 센서는 어느 쪽을 봐야 할까요? 컬러 센서는?',
          do: '역할 정하기(조립·코딩·주행·검증·기록) → 공식 설명서 보고 센서 연결', prep: 'SPIKE Prime 6세트(차체 일부 사전 조립), 충전된 허브', done: 'C·D 바퀴 모터, E 거리 센서(앞), F 컬러 센서(바닥) 연결',
          body: '<div class="two"><div data-w="portMap"></div><div><h4>5명 역할 (실습마다 돌아가며)</h4><ul class="roles"><li><b>조립</b> 부품·연결 담당</li><li><b>코딩</b> 기기 1대 담당</li><li><b>주행</b> 출발 위치·정지 담당</li><li><b>검증</b> 줄자로 측정</li><li><b>기록</b> 결과·보정값 기록</li></ul><p class="small">로봇 1대, 코딩 기기 1대. 나머지 연구원은 설계와 검증을 함께 해요.</p></div></div>' +
            '<p class="row wrap">' + link(L.legoBuild, 'LEGO 공식 조립 설명서') + link(L.tc1, '공식 수업: 트레이닝 캠프 1 주행') + '</p>' +
            '<p class="small">조립 단계 그림은 LEGO 공식 페이지에서 보세요(이 자료는 공식 그림을 복제하지 않아요). 포트 배정은 캠프 기준 예시이며 실제 조립에 맞게 선생님이 바꿀 수 있어요.</p>' +
            '<div class="callout warn"><h4>안전</h4><ul><li>모터가 돌 때 바퀴 근처에 손을 대지 않아요.</li><li>즉시 정지: 허브 가운데 버튼 또는 앱의 정지 버튼. 모두 위치를 확인해요.</li><li>로봇은 정해진 테스트 구역 안에서만 실행해요.</li></ul></div>' },
        { id: 'd3s2', time: '15~20분', min: 5, phase: '데모', title: '허브 연결',
          goal: 'SPIKE 앱에서 우리 모둠 허브를 연결하고 포트 값을 확인한다.', ask: '옆 모둠 허브에 잘못 연결되지 않으려면 어떻게 확인할까요?',
          do: '앱 열기 → Word Blocks 새 프로젝트 → 허브 연결 → 포트 값 확인', prep: '크롬북 블루투스·앱 권한(교사 사전 확인)', done: '앱에서 E 거리 값, F 색 값이 보임',
          body: '<p class="row wrap">' + link(L.spike, 'SPIKE 앱 (웹)') + '</p>' +
            '<div class="table-wrap"><table class="sheet"><thead><tr><th>증상</th><th>확인할 것</th></tr></thead><tbody>' +
            '<tr><th>허브가 목록에 안 보임</th><td>허브 전원·충전, 크롬북 블루투스 켜짐, 브라우저 블루투스 권한, 다른 기기에 이미 연결됐는지</td></tr>' +
            '<tr><th>옆 모둠 허브에 연결됨</th><td>허브 이름을 모둠 이름으로 바꾸기(교사 사전 작업), 연결 후 허브 불빛·소리로 확인</td></tr>' +
            '<tr><th>센서 값이 안 바뀜</th><td>케이블을 끝까지 꽂기, 포트 글자 확인, 센서 방향</td></tr>' +
            '<tr><th>펌웨어 업데이트 요구</th><td>수업 중이면 교사에게 알리기(업데이트는 시간이 걸림 — 사전 점검 항목)</td></tr></tbody></table></div>' },
        { id: 'd3s3', time: '20~30분', min: 10, phase: '단계별 코딩', title: 'R1 정밀 이동 · 회전 보정',
          goal: '거리와 회전을 측정해 우리 로봇의 보정값을 찾는다.', ask: '모터가 90° 도는 것과 로봇 몸체가 90° 도는 것은 같을까요?',
          do: 'R1 실행 → 줄자로 오차 측정 → 회전 설정값 바꿔 가며 몸체 90° 찾기 → 기록', prep: '줄자, 출발 테이프, 각도 확인용 직각 매트', done: '50cm ±5cm, 몸체 90° 회전 설정값 기록',
          body: WB + '<div class="two"><div>' + stack('R1 정밀 이동', [pb('start', '프로그램이 시작될 때'), pb('motor', '이동 모터를 C + D 로 설정', 1), pb('motor', '이동 속도를 20~30% 로 설정', 1), pb('motor', '앞으로 50cm 이동', 1), pb('motor', '정지', 1)]) +
            '<p><b>성공 조건</b>: 목표선에서 ±5cm 안</p>' + stack('R2 사각형 (선택)', [pb('flow', '4번 반복'), pb('motor', '앞으로 30cm 이동', 1), pb('motor', '오른쪽으로 직각 회전 (보정값)', 1)]) + '<p><b>성공 조건</b>: 출발점 ±10cm, 처음 방향과 비슷하게</p></div>' +
            '<div><div data-w="calib"></div><p class="small">앞으로 가야 하는데 뒤로 가거나 제자리에서 돈다면 모터 방향 설정(C·D 좌우)을 확인하세요.</p></div></div>' },
        { id: 'd3s4', time: '30~40분', min: 10, phase: '미션', title: 'R3 장애물 주행 · 미션 매트 A',
          goal: '경로를 순차 명령으로 계획하고 실제 매트에서 검증한다.', ask: '장애물을 피하려면 회전이 몇 번 필요할까요? 전진 거리는 모두 몇 cm?',
          do: '시뮬레이터로 경로 계획 → 실제 매트에서 주행 → 오차 기록', prep: '미션 매트 A (120×150cm), 장애물 상자', done: '목표 칸 도착, 충돌 없음',
          body: '<div data-w="matSim" data-preset="matA"></div><p class="small">매트 제작 방법은 자료실의 “미션 매트 A 제작 가이드”를 인쇄하세요.</p>' },
        { id: 'd3s5', time: '40~70분', min: 20, phase: '단계별 코딩', title: 'R4 거리 센서 자동 정지',
          goal: '센서 값과 조건문으로 장애물 위치가 달라도 멈추는 코드를 만든다.', ask: '장애물이 60cm에 있을 때와 90cm에 있을 때, 같은 코드로 멈추려면?',
          do: '(쉬는 시간 10분 뒤) 시뮬레이터로 흐름 이해 → 실제 로봇 R4 → 60·90cm 두 번씩 정지 거리 측정', prep: '장애물, 줄자, 공식 수업 트레이닝 캠프 2 참고', done: '두 위치 모두 충돌 없이 정지, 정지 거리 10~25cm 기록',
          body: '<p class="badge soft">40~50분 쉬는 시간</p>' + WB + stack('R4 자동 정지', [pb('start', '프로그램이 시작될 때'), pb('motor', '이동 모터 C + D, 속도 20%', 1), pb('flow', '최대 24번 반복', 1), pb('flow', '만약 E 거리 값을 읽을 수 없거나 비정상이면 → 정지, 반복 끝내기', 2), pb('flow', '만약 E 거리 ≤ 20cm 이면 → 정지, 반복 끝내기', 2), pb('motor', '아니면 → 앞으로 5cm', 2), pb('motor', '정지 (마지막 안전 정지)', 1)]) +
            '<p class="small">장애물이 없으면 최대 120cm(24×5cm) 간 뒤 멈춰요. 장애물은 출발 전에 놓고, 움직이는 중에 넣지 않아요. 센서 시야·물체 크기·반사·바닥 미끄러짐·배터리가 결과에 영향을 줘요.</p>' +
            '<div data-w="sensorSim"></div><p class="row wrap">' + link(L.tc2, '공식 수업: 트레이닝 캠프 2 물체 반응') + '</p>' +
            '<div data-w="record" data-key="d3.r4" data-fields="60cm 1회 정지 거리(cm)|60cm 2회 정지 거리(cm)|90cm 1회 정지 거리(cm)|90cm 2회 정지 거리(cm)|기대와 다른 점과 이유"></div>' },
        { id: 'd3s6', time: '50~70분 (선택)', min: 5, phase: '미션', title: 'R5 자동 회피 · R6 컬러 코드',
          goal: '여러 조건을 조합해 로봇이 상황에 반응하게 만든다.', ask: '뒤로 물러나기 전에 무엇을 확인해야 안전할까요?',
          do: '빨리 끝낸 모둠만: R5(교사 감독, 열린 구역) 또는 R6', prep: '열린 구역, 색 카드 3장', done: 'R5: 감지 후 방향 바꿈 / R6: 3색에 맞는 동작',
          body: WB + '<div class="two"><div>' + stack('R5 자동 회피 (선택)', [pb('flow', '최대 12번 반복'), pb('flow', '만약 센서 비정상이면 → 정지, 반복 끝내기', 1), pb('flow', '만약 E 거리 ≤ 20cm 이면', 1), pb('motor', '정지 → 뒤로 10cm (뒤쪽 여유 확인) → 오른쪽 90°', 2), pb('motor', '아니면 → 앞으로 10cm', 1), pb('motor', '정지')]) +
            '<p class="small">감독하에 열린 구역에서만. 임의의 미로를 모두 탐색한다는 보장은 없어요.</p></div><div>' +
            stack('R6 컬러 코드 (선택)', [pb('sensor', 'F 컬러 센서로 색 한 번 읽기 (로봇 정지 상태)'), pb('flow', '만약 빨강이면 → 정지, 허브에 표시'), pb('flow', '아니면 만약 파랑이면 → 오른쪽 90°'), pb('flow', '아니면 만약 초록이면 → 앞으로 15cm'), pb('motor', '정지 (한 번 실행 후 끝)')]) +
            '<p class="small">색을 못 읽으면 센서 높이(바닥에서 약 1cm)와 조명을 확인해요.</p><p class="row wrap">' + link(L.tc3, '공식 수업: 트레이닝 캠프 3 선에 반응') + '</p></div></div>' },
        { id: 'd3s7', time: '70~76분', min: 6, phase: '개념', title: 'MONSTER LAB · ROUND 1 숨겨진 규칙',
          goal: '적은 예시로 규칙을 추리하고, 반례로 가설을 고친다.', ask: '이 여섯 장만 보고 규칙을 확실히 말할 수 있나요?',
          do: '카드 3+3장 보고 가설 투표 → 반례 공개 → 가설 고치기', prep: '프로젝터', done: '가설과 그 근거, 반례를 보고 바뀐 생각 기록',
          body: '<div data-w="monsterRound1"></div>' },
        { id: 'd3s8', time: '76~82분', min: 6, phase: '미션', title: 'ROUND 2 · AI 1차 학습 (티처블 머신)',
          goal: '초기 학습 이미지로 모델을 만들고 테스트 카드 예측을 실제로 기록한다.', ask: 'AI는 몬스터의 무엇을 보고 나눴을까요? 우리가 확인할 방법은?',
          do: '티처블 머신 Image Project → Standard Image Model → 클래스 A/B → 초기 학습 PNG 업로드 → Train → 테스트 카드 예측 기록', prep: '초기 학습 ZIP(자료실), 크롬북', done: '테스트 카드 예측(또는 사전 지정 8장) 기록, 미실측이면 미실측 표시',
          body: '<div data-w="monsterTMGuide" data-model="model1"></div><div data-w="aiRecord" data-model="model1"></div>' },
        { id: 'd3s9', time: '82~90분', min: 8, phase: '정리', title: '정리 · ROBOT 피스',
          goal: '오늘 로봇과 AI에서 배운 점을 정리한다.', ask: '로봇 센서와 AI 모두 “데이터”를 쓰는데, 어떤 점이 다를까요?',
          do: '로봇 전원 끄기·정리, 한 줄 정리', prep: '-', done: '센서 주행 완료 모둠 ROBOT 피스',
          body: '<div class="callout"><h4>일정이 밀렸다면</h4><p>R2 사각형·R5 회피 심화와 AI 재학습 전체는 4일차 50~70분으로 옮겨요.</p></div><div data-w="record" data-key="d3.wrap" data-fields="센서 주행에서 배운 점|AI 1차 결과에서 놀란 점"></div><div data-w="submit" data-day="3"></div><div data-w="pieceAward" data-piece="ROBOT"></div>' }
      ] },

    /* ======================= DAY 4 ======================= */
    { id: 'day4', no: 4, code: 'MISSION FACTORY', title: '우리 팀만의 코드 미션 제작', result: '모둠별 미션 키트', piece: 'AI',
      schedule: [['0~10', '주제 선정'], ['10~25', '설계'], ['25~40', '미션 매트/카드 제작'], ['40~50', '쉬는 시간'], ['50~70', '정답 코드·AI 학습'], ['70~80', '자체 검증'], ['80~90', '미션 내보내기']],
      screens: [
        { id: 'd4s1', time: '0~10분', min: 10, phase: '개념', title: '미션 주제 고르기',
          goal: '6개 예시 미션을 보고 우리 팀이 고치거나 새로 만들 주제를 정한다.', ask: '좋은 문제는 어려운 문제일까요, 누구나 결과를 확인할 수 있는 문제일까요?',
          do: '예시 미션 읽기 → 주제 투표 → 핵심 기술 1개 정하기', prep: '-', done: '주제와 핵심 기술 결정',
          body: '<div data-w="missionGallery"></div><div class="callout"><h4>출제 필수 조건</h4><ul><li>목표 1개, 제한 조건 1개 이상</li><li>실제로 작동하는 정답 코드 또는 정답표</li><li>힌트 1개</li><li>자체 테스트 2회 성공 (AI 미션은 실측 기록)</li></ul><p class="small">한 가지 핵심 기술만 써도 충분해요. 시간이 부족하면 예시의 장애물 위치·숫자·카드만 바꿔도 돼요.</p></div>' },
        { id: 'd4s2', time: '10~25분', min: 15, phase: '단계별 코딩', title: '미션 설계서 쓰기',
          goal: '도전팀이 읽고 바로 이해할 수 있는 설계서를 쓴다.', ask: '도전팀이 우리에게 질문할 수 없다면, 무엇을 꼭 적어야 할까요?',
          do: '설계서 작성 (모둠 메뉴에서 우리 모둠 선택)', prep: '모둠 기기', done: '문제 부분(스토리~힌트) 작성',
          body: '<div data-w="missionForm"></div>' },
        { id: 'd4s3', time: '25~40분', min: 15, phase: '미션', title: '미션 매트·카드 만들기',
          goal: '미션 매트 또는 카드 세트를 실제로 만든다.', ask: '시작 위치와 방향을 도전팀이 헷갈리지 않게 하려면?',
          do: '로봇 미션: 매트 편집기로 설계 후 테이프로 제작 / 몬스터 미션: 카드 고르기 / 게임 미션: 엔트리 수정', prep: '테이프, 폼보드, 색 카드, 몬스터 카드', done: '매트 또는 카드 실물 완성',
          body: '<h3>로봇 미션 매트 설계</h3><div data-w="matSim" data-preset="matA" data-editable="1" data-key="factory"></div><h3>몬스터 카드 고르기</h3><p>몬스터 미션 팀은 설계서 화면에서 공개 예시와 비공개 테스트 카드를 골라요.</p><div data-w="monsterGallery"></div>' },
        { id: 'd4s4', time: '40~70분', min: 20, phase: '단계별 코딩', title: '정답 코드 · AI 재학습 실험',
          goal: '정답 코드를 완성하고, 추가 학습 데이터로 AI를 다시 학습시켜 결과를 비교한다.', ask: '추가 학습 데이터를 넣으면 꼭 좋아질까요? 확인하려면 무엇을 같게 해야 할까요?',
          do: '(쉬는 시간 10분 뒤) 로봇 팀: 정답 코드 / 전체 또는 AI 팀: 초기+추가 학습으로 재학습 → 같은 테스트 카드로 평가', prep: '추가 학습 ZIP(자료실)', done: '정답 코드 완성 또는 재학습 결과 실측 기록',
          body: '<p class="badge soft">40~50분 쉬는 시간</p><div data-w="monsterTMGuide" data-model="model2"></div><div data-w="aiRecord" data-model="model2"></div><div data-w="aiCompare"></div>' },
        { id: 'd4s5', time: '50~70분 (몬스터 팀)', min: 10, phase: '미션', title: 'ROUND 3 · 비밀 분류 기준 만들기',
          goal: '논리 규칙(AND·OR·XOR·NOT)으로 몬스터 분류 문제를 출제한다.', ask: '규칙이 너무 쉽거나 너무 어렵지 않으려면 예시 카드를 어떻게 골라야 할까요?',
          do: '규칙 고르기 → 분류 연습으로 확인 → 공개 6장·비공개 4~8장 고르기', prep: '-', done: '규칙, 공개·비공개 카드, 정답표, 반례/힌트 1장',
          body: '<div data-w="monsterRules"></div><div data-w="monsterSorter"></div>' },
        { id: 'd4s6', time: '70~80분', min: 10, phase: '학생 기록', title: '자체 검증 2회',
          goal: '우리 미션을 정답 코드로 두 번 성공시켜 검증한다.', ask: '두 번 모두 같은 결과가 나왔나요? 아니라면 무엇이 달랐나요?',
          do: '정답 코드로 2회 테스트 → 결과·오류 수정 기록', prep: '완성한 매트·카드', done: '테스트 2회 성공(또는 AI 실측 기록) 체크 완료',
          body: '<div data-w="missionForm"></div>' },
        { id: 'd4s7', time: '80~90분', min: 10, phase: '정리', title: '미션 내보내기 · AI 피스',
          goal: '도전자용(정답 제외)과 교사용 미션 파일을 나눠 내보낸다.', ask: '도전자용 파일에 정답이 들어 있으면 어떤 일이 생길까요?',
          do: '모둠 기록 파일 저장 → 클래스룸 과제에 제출 (미션 설계서·정답 포함)', prep: '모둠 노트북, 구글 클래스룸', done: '6모둠 모두 클래스룸에 제출',
          body: '<div class="callout"><h4>파일 나누기</h4><ul><li><b>클래스룸 「DAY 4 모둠 기록 제출」</b>: 모둠 기록 파일(미션 설계서·정답 포함)을 제출해요. 선생님만 봐요.</li><li><b>도전자용 미션</b>: 선생님이 정답을 뺀 파일로 만들어 DAY 5에 클래스룸에 올려요.</li><li>정답 숨김은 편의 기능이에요. 화면 소스에서 볼 수 있는 교사 화면은 학생 기기에 주지 않아요.</li></ul></div><div data-w="missionForm"></div><div data-w="submit" data-day="4"></div><div data-w="pieceAward" data-piece="AI"></div>' }
      ] },

    /* ======================= DAY 5 ======================= */
    { id: 'day5', no: 5, code: 'MISSION EXCHANGE', title: '코드 미션 교환전 및 발표', result: '미션 해결 기록과 최종 코드', piece: 'MASTER',
      schedule: [['0~5', '교환'], ['5~10', '문제 분석'], ['10~25', '코딩'], ['25~35', '디버깅'], ['35~40', '기록'], ['40~50', '쉬는 시간'], ['50~74', '6모둠 발표(4분씩)'], ['74~80', '시상'], ['80~90', '정리']],
      screens: [
        { id: 'd5s1', time: '0~5분', min: 5, phase: '개념', title: 'CODE MISSION EXCHANGE',
          goal: '교환 규칙을 알고 우리 팀이 풀 문제를 받는다.', ask: '출제팀도 동시에 다른 문제를 풀어요. 질문이 생기면 어떻게 할까요?',
          do: '교환표 확인 → 문제지·도전자용 파일 받기', prep: '도전자용 문제지, 힌트 봉투', done: '6팀 모두 다른 팀 문제 1개씩 받음',
          body: '<div data-w="exchange"></div><div class="callout"><h4>규칙</h4><ul><li>한 팀은 한 문제를 30분 동안 분석·코딩·재시도해요.</li><li>출제팀은 같은 시간에 다른 문제를 풀어요. 질문은 문제지와 힌트 봉투, 선생님에게!</li><li>정답 파일은 선생님이 보관해요.</li></ul></div>' },
        { id: 'd5s2', time: '5~10분', min: 5, phase: '데모', title: '문제 분석',
          goal: '성공 조건과 제한 조건을 찾아 알고리즘을 설계한다.', ask: '이 문제의 성공 조건을 한 문장으로 말하면?',
          do: '문제지에 성공 조건·제한 조건 밑줄 → 순서도/블록 순서 설계', prep: '문제지', done: '설계(블록 순서 초안) 작성',
          body: '<div class="steps4"><div><b>1 읽기</b><p>시작 상태·방향</p></div><div><b>2 찾기</b><p>성공 조건·제한 조건</p></div><div><b>3 설계</b><p>블록 순서 초안</p></div><div><b>4 예측</b><p>예상 결과 적기</p></div></div><div data-w="importMission"></div>' },
        { id: 'd5s3', time: '10~25분', min: 15, phase: '단계별 코딩', title: '코딩',
          goal: '설계한 알고리즘을 코드로 만든다.', ask: '한 번에 다 만들기보다 어디까지 만들고 먼저 실행해 볼까요?',
          do: '작게 만들고 실행하기를 반복', prep: '로봇·엔트리·몬스터 카드(문제에 따라)', done: '1차 실행',
          body: '<div class="callout"><h4>작게 만들고 자주 실행</h4><ol><li>첫 동작만 만들어 실행</li><li>되면 다음 동작 추가</li><li>안 되면 바로 앞 블록부터 의심</li></ol></div><h3>필요하면 시뮬레이터로 먼저 확인</h3><div data-w="matSim" data-preset="blank" data-editable="1" data-key="exchange"></div>' },
        { id: 'd5s4', time: '25~35분', min: 10, phase: '미션', title: '디버깅',
          goal: '실패 원인을 찾아 고치고 다시 시도한다.', ask: '기대한 결과와 실제 결과는 어디서부터 달라졌나요?',
          do: '실패 원인 찾기 → 한 가지씩 고치기 → 재시도 횟수 기록', prep: '-', done: '수정 후 재시도',
          body: '<div class="table-wrap"><table class="sheet"><thead><tr><th>증상</th><th>먼저 의심할 것</th></tr></thead><tbody><tr><th>조금씩 덜 가거나 더 감</th><td>거리 보정값, 바퀴 미끄러짐, 배터리</td></tr><tr><th>회전이 90°가 아님</th><td>몸체 회전 보정값(모터 각도와 다름)</td></tr><tr><th>센서가 반응 안 함</th><td>포트 글자, 센서 방향, 기준값, 물체 크기·반사</td></tr><tr><th>몬스터 분류가 틀림</th><td>규칙의 반례 카드 찾기, AND/OR 헷갈림</td></tr><tr><th>게임 점수가 여러 번 오름</th><td>획득 변수를 먼저 바꿨는지</td></tr></tbody></table></div>' },
        { id: 'd5s5', time: '35~40분', min: 5, phase: '학생 기록', title: '해결 과정 기록',
          goal: '해결 과정을 기록해 발표를 준비한다.', ask: '가장 오래 걸린 오류는 무엇이었나요?',
          do: '도전팀 기록지 작성', prep: '-', done: '6항목 기록',
          body: '<div data-w="challenge"></div><div data-w="submit" data-day="5"></div>' },
        { id: 'd5s6', time: '40~74분', min: 24, phase: '정리', title: '6모둠 발표 (팀당 4분)',
          goal: '출제 의도와 해결 과정을 설명하고 피드백을 나눈다.', ask: '다른 팀은 우리 문제를 어떻게 풀었나요? 우리가 생각한 풀이와 같았나요?',
          do: '(쉬는 시간 10분 뒤) 팀당 4분: 출제 미션·의도 1분, 상대 미션 해결 방법 1분, 디버깅·시연 1분 30초, 피드백 30초', prep: '발표 체크리스트(별도 PPT 없음)', done: '6팀 발표 완료',
          body: '<p class="badge soft">40~50분 쉬는 시간</p><div data-w="presentTimer"></div><ul class="checklist"><li>우리 미션의 성공 조건과 의도를 말했나요?</li><li>상대 미션을 어떻게 분석했는지 말했나요?</li><li>오류 하나와 고친 방법을 보여 줬나요?</li><li>다른 팀에게 피드백 하나를 줬나요?</li></ul>' },
        { id: 'd5s7', time: '74~80분', min: 6, phase: '정리', title: '평가와 시상',
          goal: '다섯 기준으로 평가하고 다양한 상을 나눈다.', ask: '오늘 가장 멋진 디버깅은 어느 팀이었나요?',
          do: '교사 점수 입력, 시상', prep: '점수판', done: '6팀 점수·시상 입력',
          body: '<div data-w="scoreboard"></div>' },
        { id: 'd5s8', time: '80~90분', min: 10, phase: '정리', title: '마스터 코드 복원',
          goal: '5일 동안 모은 피스를 확인하고 캠프를 마무리한다.', ask: '처음 만든 코드와 오늘 만든 코드는 무엇이 달라졌나요?',
          do: '피스 확인, 한 줄 소감, 수료증', prep: '수료증(자료실 인쇄)', done: 'MASTER 피스, 수료',
          body: '<div data-w="pieces"></div><div data-w="pieceAward" data-piece="MASTER"></div><div data-w="record" data-key="d5.wrap" data-fields="5일 동안 가장 성장한 점|다음에 만들어 보고 싶은 것"></div>' }
      ] }
  ];
})();
