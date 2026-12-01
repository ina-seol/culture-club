// 낱말과 문장은 games/words/*.txt (낱말 놀이터와 같은 원본을 복사해 둔 것)에서 읽습니다.
import g3raw from '../../words/3학년_영어_천재_함순애.txt?raw';
import g4raw from '../../words/4학년_영어_천재_함순애.txt?raw';

export interface Word { en: string; ko: string }
export interface Lesson { n: number; title: string; words: Word[]; sentences: string[] }
export type Grade = 3 | 4;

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

export const LESSONS: Record<Grade, Lesson[]> = { 3: parse(g3raw), 4: parse(g4raw) };

/** 문장 뜻 (english-mini-play 의 KO 목록과 같음) */
export const KO: Record<string, string> = {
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

/**
 * 대화 짝: 이웃의 말(q) → 알맞은 대답(a 중 하나, 매번 하나만 보기에 나옴) + 손으로 고른 오답 2개.
 * 오답은 문법·뜻이 그 말에 대한 대답이 될 수 없는 것만 골랐습니다.
 */
export interface Pair { g: Grade; n: number; q: string; a: string[]; wrong: [string, string] }
export const PAIRS: Pair[] = [
  { g: 3, n: 2, q: 'How are you?', a: ["I'm fine."], wrong: ["It's a bike.", 'Three cows.'] },
  { g: 3, n: 3, q: "What's this?", a: ["It's a bike."], wrong: ["I'm fine.", 'Yes, I can.'] },
  { g: 3, n: 3, q: "What's that?", a: ["It's a bike."], wrong: ['Yes, I do.', 'Thank you.'] },
  { g: 3, n: 4, q: 'Stand up, please.', a: ['Okay.'], wrong: ["It's pink.", 'No, it isn\'t.'] },
  { g: 3, n: 5, q: 'How many cows?', a: ['Three cows.'], wrong: ["It's a bike.", "I'm fine."] },
  { g: 3, n: 6, q: 'Do you have a pencil?', a: ['Yes, I do.', "No, I don't."], wrong: ['Yes, I can.', 'Yes, it is.'] },
  { g: 3, n: 7, q: 'What color is it?', a: ["It's pink."], wrong: ['Three cows.', "It's snowing."] },
  { g: 3, n: 7, q: "I'm sorry.", a: ["That's okay."], wrong: ['Yes, I do.', 'How are you?'] },
  { g: 3, n: 8, q: 'Do you like apples?', a: ['Yes, I do.', "No, I don't."], wrong: ['Yes, it is.', "It's pink."] },
  { g: 3, n: 9, q: 'Is it a bird?', a: ['Yes, it is.', "No, it isn't."], wrong: ['Yes, I do.', 'Yes, I can.'] },
  { g: 3, n: 10, q: 'Can you skate?', a: ['Yes, I can.', "No, I can't."], wrong: ['Yes, I do.', 'Yes, it is.'] },
  { g: 3, n: 11, q: "Who's he?", a: ["He's my dad."], wrong: ["She's my sister.", "It's pink."] },
  { g: 3, n: 11, q: "Who's she?", a: ["She's my sister."], wrong: ["He's my dad.", 'Three cows.'] },
  { g: 3, n: 12, q: "How's the weather?", a: ["It's snowing."], wrong: ["It's pink.", "I'm fine."] },
  { g: 3, n: 12, q: "It's snowing.", a: ['Put on your coat.'], wrong: ['Three cows.', "He's my dad."] },
  { g: 4, n: 1, q: "What's your name?", a: ['My name is Amy.'], wrong: ["I'm a doctor.", "It's Wednesday."] },
  { g: 4, n: 1, q: 'Nice to meet you.', a: ['Nice to meet you, too.'], wrong: ['Help yourself.', "I don't know."] },
  { g: 4, n: 1, q: 'Good morning.', a: ['Good morning.'], wrong: ["That's too bad.", "It's ten thirty."] },
  { g: 4, n: 2, q: 'Are you happy?', a: ['Yes, I am.', "No, I'm not."], wrong: ['Yes, it is.', 'Sounds good.'] },
  { g: 4, n: 4, q: "Let's play baseball.", a: ['Sounds good.', "Sorry, I can't."], wrong: ['Yes, it is.', "I'm a doctor."] },
  { g: 4, n: 4, q: "Sorry, I can't.", a: ["That's too bad."], wrong: ['Nice to meet you.', "I'll take it."] },
  { g: 4, n: 5, q: 'What do you want?', a: ['I want chicken.'], wrong: ["It's Wednesday.", "I'm a doctor."] },
  { g: 4, n: 6, q: "Where's my cap?", a: ["It's on the table.", "I don't know."], wrong: ["It's ten thirty.", "It's seven hundred won."] },
  { g: 4, n: 7, q: 'What day is it today?', a: ["It's Wednesday."], wrong: ["It's ten thirty.", "It's on the table."] },
  { g: 4, n: 8, q: 'How much is it?', a: ["It's seven hundred won."], wrong: ["It's Wednesday.", 'I want chicken.'] },
  { g: 4, n: 9, q: 'Is this your bag?', a: ['Yes, it is.', "No, it isn't."], wrong: ['Yes, I am.', 'Sounds good.'] },
  { g: 4, n: 10, q: 'What time is it?', a: ["It's ten thirty."], wrong: ["It's Wednesday.", "It's on the table."] },
  { g: 4, n: 11, q: 'What are you doing?', a: ["I'm doing homework."], wrong: ["I'm a doctor.", 'I want chicken.'] },
  { g: 4, n: 11, q: 'Can I help you?', a: ['Thank you.'], wrong: ["It's Wednesday.", "He's a model."] },
  { g: 4, n: 12, q: 'What do you do?', a: ["I'm a doctor."], wrong: ["I'm doing homework.", 'My name is Amy.'] },
  { g: 4, n: 12, q: 'What does he do?', a: ["He's a model."], wrong: ["She's a model.", "It's Wednesday."] },
  { g: 4, n: 12, q: 'What does she do?', a: ["She's a model."], wrong: ["He's a model.", "It's ten thirty."] },
];

/** 간판에 쓰기 어색한 기능어는 간판 만남에서 뺍니다(다른 만남에는 그대로 나옴). */
export const SIGN_SKIP = new Set(['a', 'I', 'in', 'at', 'be', 'do', 'it', 'for', 'and', 'let', 'how', 'what', 'that', 'this', 'you', 'up', 'down', 'no', 'yes', 'okay', 'please', 'here', 'too', 'my', 'the', 'is', 'to', 'can', 'many', 'thank', 'again', 'help', 'look', 'come', 'go', 'bye']);
