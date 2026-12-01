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

/** 문장 뜻 (잉크 골목 산책·english-mini-play 의 KO 목록과 같음) */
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

/** 뜻 보고 쏘기에 어색한 기능어는 적 낱말에서 뺍니다(문장 조립에는 그대로 나옴). */
export const WORD_SKIP = new Set(['a', 'I', 'in', 'at', 'be', 'do', 'it', 'for', 'and', 'let', 'my', 'the', 'is', 'to', 'too', 'here', 'okay', 'please', 'no', 'yes']);
