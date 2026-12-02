// 낱말과 문장은 games/words/*.txt (낱말 놀이터와 같은 원본을 복사해 둔 것)에서 읽습니다.
import g3raw from '../../words/3학년_영어_천재_함순애.txt?raw';
import g4raw from '../../words/4학년_영어_천재_함순애.txt?raw';
import g5raw from '../../words/5학년_영어_천재_함순애.txt?raw';
import g6raw from '../../words/6학년_영어_천재_함순애.txt?raw';

export interface Word { en: string; ko: string }
export interface Lesson { n: number; title: string; words: Word[]; sentences: string[] }
export type Grade = 3 | 4 | 5 | 6;
export const GRADES: Grade[] = [3, 4, 5, 6];

function parse(raw: string): Lesson[] {
  const out: Lesson[] = [];
  let cur: Lesson | null = null, mode = '';
  for (const line0 of raw.split(/\r?\n/)) {
    const line = line0.trim();
    if (!line || line.startsWith('#')) continue;
    const m = line.match(/^Lesson\s+(\d+)\s+(.*)$/);
    if (m) { cur = { n: +m[1], title: m[2], words: [], sentences: [] }; out.push(cur); mode = ''; continue; }
    if (line === '[낱말]') { mode = 'w'; continue; }
    if (line === '[문장]') { mode = 's'; continue; }
    if (!cur) continue;
    if (mode === 'w') { const i = line.indexOf(','); if (i > 0) cur.words.push({ en: line.slice(0, i).trim(), ko: line.slice(i + 1).trim() }); }
    else if (mode === 's') cur.sentences.push(line);
  }
  return out;
}

export const LESSONS: Record<Grade, Lesson[]> = { 3: parse(g3raw), 4: parse(g4raw), 5: parse(g5raw), 6: parse(g6raw) };

/** 문장 뜻 (잉크 골목 산책·english-mini-play 의 KO 목록과 같음) */
const KO34: Record<string, string> = {
  "Okay.": "알겠어.", "Hello, ABC!": "안녕, ABC!", "I'm Momo.": "나는 모모야.", "How are you?": "어떻게 지내?", "I'm fine.": "잘 지내.",
  "What's this?": "이것은 무엇이니?", "What's that?": "저것은 무엇이니?", "It's a bike.": "그것은 자전거야.",
  "Stand up, please.": "일어서 주세요.", "Sit down, please.": "앉아 주세요.", "Thank you.": "고마워.",
  "How many cows?": "소가 몇 마리니?", "Three cows.": "소 세 마리야.", "That's right.": "맞아.",
  "Do you have a pencil?": "너는 연필이 있니?", "Yes, I do.": "응, 그래.", "No, I don't.": "아니, 그렇지 않아.", "I have a brush.": "나는 붓이 있어.", "I don't have a brush.": "나는 붓이 없어.",
  "What color is it?": "그것은 무슨 색이니?", "It's pink.": "분홍색이야.", "I'm sorry.": "미안해.", "That's okay.": "괜찮아.",
  "Do you like apples?": "너는 사과를 좋아하니?", "I like carrots.": "나는 당근을 좋아해.", "I don't like carrots.": "나는 당근을 안 좋아해.",
  "It's big.": "그것은 커.", "Is it a bird?": "그것은 새니?", "Yes, it is.": "응, 맞아.", "No, it isn't.": "아니, 그렇지 않아.",
  "Can you skate?": "스케이트 탈 수 있니?", "Yes, I can.": "응, 할 수 있어.", "No, I can't.": "아니, 못 해.", "I can dance.": "나는 춤출 수 있어.", "I can't dance.": "나는 춤을 못 춰.",
  "Who's he?": "그는 누구니?", "Who's she?": "그녀는 누구니?", "He's my dad.": "그는 우리 아빠야.", "She's my sister.": "그녀는 내 언니(동생)야.", "He's tall.": "그는 키가 커.",
  "How's the weather?": "날씨가 어때?", "It's snowing.": "눈이 오고 있어.", "Put on your coat.": "외투를 입어.",
  "What's your name?": "네 이름은 무엇이니?", "My name is Amy.": "내 이름은 에이미야.", "Nice to meet you.": "만나서 반가워.", "Nice to meet you, too.": "나도 만나서 반가워.", "Good morning.": "좋은 아침이야.",
  "Are you happy?": "너는 행복하니?", "Yes, I am.": "응, 그래.", "No, I'm not.": "아니, 그렇지 않아.", "I'm thirsty.": "나는 목말라.",
  "Don't sit here.": "여기에 앉지 마.", "Be careful.": "조심해.",
  "Let's play baseball.": "야구 하자.", "Sounds good.": "좋아.", "Sorry, I can't.": "미안하지만 안 돼.", "That's too bad.": "그것참 안됐다.",
  "What do you want?": "무엇을 원하니?", "I want chicken.": "나는 닭고기를 원해.", "Help yourself.": "마음껏 먹어.",
  "Where's my cap?": "내 모자는 어디 있니?", "It's on the table.": "탁자 위에 있어.", "I don't know.": "모르겠어.",
  "What day is it today?": "오늘은 무슨 요일이니?", "It's Wednesday.": "수요일이야.", "I have a computer class.": "컴퓨터 수업이 있어.",
  "How much is it?": "얼마예요?", "It's seven hundred won.": "700원이에요.", "I'll take it.": "그것을 살게요.",
  "Is this your bag?": "이것은 네 가방이니?", "My cap is gray.": "내 모자는 회색이야.",
  "What time is it?": "몇 시니?", "It's ten thirty.": "10시 30분이야.", "It's time for breakfast.": "아침 식사 시간이야.",
  "What are you doing?": "무엇을 하고 있니?", "I'm doing homework.": "숙제를 하고 있어.", "Can I help you?": "도와줄까?",
  "What do you do?": "무슨 일을 하세요?", "I'm a doctor.": "나는 의사예요.", "What does he do?": "그는 무슨 일을 하나요?", "He's a model.": "그는 모델이에요.", "What does she do?": "그녀는 무슨 일을 하나요?", "She's a model.": "그녀는 모델이에요.",
};
/** 5·6학년 문장 뜻 (교과서 대화 흐름에 맞춰 손으로 옮김) */
const KO56: Record<string, string> = {
  "Where are you from?": "너는 어디에서 왔니?",
  "I'm from Canada.": "나는 캐나다에서 왔어.",
  "This is my friend, Uju.": "이 아이는 내 친구 우주야.",
  "What are these?": "이것들은 무엇이니?",
  "What are those?": "저것들은 무엇이니?",
  "They're buttons.": "그것들은 단추야.",
  "How nice!": "정말 멋지다!",
  "Can I take pictures?": "사진을 찍어도 되나요?",
  "Yes, you can.": "응, 돼.",
  "No, you can't.": "아니, 안 돼.",
  "No problem.": "천만에.",
  "Whose pen is this?": "이것은 누구의 펜이니?",
  "Whose pen is that?": "저것은 누구의 펜이니?",
  "It's Amy's.": "에이미의 것이야.",
  "It's mine.": "내 거야.",
  "No, it's Uju's textbook.": "아니, 그건 우주의 교과서야.",
  "Let's go shopping.": "쇼핑하러 가자.",
  "Sorry, but I'm busy.": "미안하지만 나는 바빠.",
  "How about at two twenty?": "2시 20분은 어때?",
  "What will you do this summer?": "이번 여름에 무엇을 할 거니?",
  "I'll join a science camp.": "나는 과학 캠프에 참가할 거야.",
  "Have a good time.": "즐거운 시간 보내.",
  "What did you do this summer?": "이번 여름에 무엇을 했니?",
  "I swam in the sea.": "나는 바다에서 수영했어.",
  "How was your weekend?": "주말은 어땠니?",
  "It was good.": "좋았어.",
  "It was great.": "아주 좋았어.",
  "What would you like?": "무엇을 드시겠어요?",
  "I'd like a fruit salad.": "과일 샐러드를 주세요.",
  "Do you want some more?": "좀 더 먹을래?",
  "Yes, please.": "응, 줘.",
  "No, thanks.": "아니, 괜찮아.",
  "How much are the pants?": "그 바지는 얼마예요?",
  "They're twenty thousand won.": "2만 원이에요.",
  "What color do you want?": "어떤 색을 원하니?",
  "I want red, please.": "빨간색으로 주세요.",
  "What time do you get up?": "너는 몇 시에 일어나니?",
  "I get up at 8.": "나는 8시에 일어나.",
  "What's your favorite subject?": "네가 가장 좋아하는 과목은 무엇이니?",
  "My favorite subject is math.": "내가 가장 좋아하는 과목은 수학이야.",
  "I'm good at drawing pictures.": "나는 그림을 잘 그려.",
  "What do you want to be?": "너는 무엇이 되고 싶니?",
  "I want to be a scientist.": "나는 과학자가 되고 싶어.",
  "I like doing science projects.": "나는 과학 프로젝트 하는 것을 좋아해.",
  "What grade are you in?": "너는 몇 학년이니?",
  "I'm in the sixth grade.": "나는 6학년이야.",
  "How do you spell your name?": "네 이름은 철자가 어떻게 되니?",
  "What season do you like?": "너는 어떤 계절을 좋아하니?",
  "I like spring.": "나는 봄을 좋아해.",
  "I can see beautiful flowers.": "아름다운 꽃을 볼 수 있어.",
  "Good job!": "잘했어!",
  "When is your birthday?": "네 생일은 언제니?",
  "It's on May 7th.": "5월 7일이야.",
  "I can't wait!": "정말 기다려져!",
  "Why are you happy?": "너는 왜 기쁘니?",
  "Because I got a black belt.": "검은 띠를 땄기 때문이야.",
  "Don't worry.": "걱정하지 마.",
  "Where is ABC Library?": "ABC 도서관은 어디에 있니?",
  "Go straight one block and turn right at Nuri bank.": "한 블록 곧장 가서 누리 은행에서 오른쪽으로 돌아.",
  "It's next to the bank.": "은행 옆에 있어.",
  "What does he look like?": "그는 어떻게 생겼니?",
  "What does she look like?": "그녀는 어떻게 생겼니?",
  "He has blue eyes.": "그는 눈이 파란색이야.",
  "She has blue eyes.": "그녀는 눈이 파란색이야.",
  "He is wearing a yellow shirt and blue pants.": "그는 노란 셔츠와 파란 바지를 입고 있어.",
  "She is wearing a yellow shirt and blue pants.": "그녀는 노란 셔츠와 파란 바지를 입고 있어.",
  "Can you come to the movie festival?": "영화 축제에 올 수 있니?",
  "Of course.": "물론이지.",
  "Sorry, but I can't.": "미안하지만 못 가.",
  "Come to the sports park at 10.": "10시에 체육 공원으로 와.",
  "It's taller than the tree.": "그것은 나무보다 키가 커.",
  "That's not right.": "그건 맞지 않아.",
  "What are you going to do this weekend?": "이번 주말에 무엇을 할 거니?",
  "I'm going to stay home.": "나는 집에 있을 거야.",
  "That's a good idea.": "좋은 생각이야.",
  "How often do you eat vegetables?": "너는 채소를 얼마나 자주 먹니?",
  "Once a day.": "하루에 한 번.",
  "Good for you.": "잘했구나.",
  "Do you know anything about Tuho?": "투호에 대해 아는 것이 있니?",
  "It's a Korean game.": "그것은 한국의 놀이야.",
  "I have no idea.": "전혀 모르겠어.",
  "Did you paint the wall?": "네가 벽에 페인트칠을 했니?",
  "Yes, I did.": "응, 그랬어.",
  "No, I didn't.": "아니, 안 했어.",
  "Hana won the quiz.": "하나가 퀴즈에서 이겼어.",
};
export const KO: Record<string, string> = { ...KO34, ...KO56 };


/** 뜻 보고 쏘기에 어색한 기능어는 적 낱말에서 뺍니다(문장 조립에는 그대로 나옴). */
export const WORD_SKIP = new Set(['a', 'I', 'in', 'at', 'be', 'do', 'it', 'for', 'and', 'let', 'my', 'the', 'is', 'to', 'too', 'here', 'okay', 'please', 'no', 'yes']);
