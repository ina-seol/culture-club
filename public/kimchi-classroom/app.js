"use strict";
const $=id=>document.getElementById(id);
const views=["home","editor","stage"];
const list=s=>s.split(/\r?\n/).map(v=>v.trim()).filter(Boolean);
const unique=a=>[...new Set(a)];
const random=(min,max)=>min+Math.floor(Math.random()*(max-min+1));
function shuffle(a){const b=[...a];for(let i=b.length-1;i>0;i--){const j=random(0,i);[b[i],b[j]]=[b[j],b[i]]}return b}
function el(tag,text,cls){const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n}
function button(text,fn,cls){const b=el("button",text,cls);b.type="button";b.onclick=fn;return b}
function show(view){views.forEach(v=>$(v).hidden=v!==view);$("card").replaceChildren();$("sample").replaceChildren();window.scrollTo(0,0);board()}
const key="kimchi-class-lessons-v1";
let saved=[];try{const data=JSON.parse(localStorage.getItem(key)||"[]");if(Array.isArray(data))saved=data}catch{}
let editing=null,session=null;
function grades(current="4"){const options=[3,4,5,6].map(v=>new Option(v+"학년",v));if(saved.length)options.push(new Option("내 게임","my"));$("grade").replaceChildren(...options);$("grade").value=current;units()}
function units(){const grade=$("grade").value;const choices=grade==="my"?saved:DECKS.filter(d=>d.grade==grade);$("unit").replaceChildren(...choices.map(d=>new Option((d.unit?d.unit+"단원 · ":"")+d.title,d.id)));setupScope()}
function selected(){return [...saved,...DECKS].find(d=>d.id===$("unit").value)}
function cards(d){const terms=list(d.words),lines=list(d.lines);return unique(lines.length?lines.flatMap(s=>s.includes("{단어}")?terms.map(w=>s.split("{단어}").join(w)):s):terms)}
function unitPool(){return DECKS.filter(d=>String(d.grade)===$("grade").value)}
function chosen(){
 if($("grade").value==="my"||$("scope").value==="one")return [selected()].filter(Boolean);
 const pool=unitPool();if($("scope").value==="all")return pool;
 const ids=new Set([...$("checkGrid").querySelectorAll("input:checked")].map(x=>x.value));return pool.filter(d=>ids.has(d.id))
}
function setupScope(){const custom=$("grade").value==="my";$("book").textContent=custom?"내 수업 자료":"영어 교과서 · 천재(함)";$("scope").disabled=custom;if(custom)$("scope").value="one";
 const pool=unitPool();$("checkGrid").replaceChildren(...pool.map(d=>{const label=el("label");const input=el("input");input.type="checkbox";input.value=d.id;input.onchange=summary;label.append(input,d.unit+"단원 · "+d.title);return label}));summary()}
function summary(){const decks=chosen(),one=$("scope").value==="one";$("unitLabel").hidden=!one;$("checks").hidden=$("scope").value!=="some";$("start").disabled=$("edit").disabled=!decks.length;
 $("summary").textContent=decks.length?(one?"":decks.length+"개 단원 · ")+unique(decks.flatMap(cards)).length+"개 학습 카드 · "+(decks[0].url?"유튜브 노래":"원본 김치송"):"수업에 사용할 단원을 체크하세요."}
$("scope").onchange=summary;
function mixedDeck(decks){return decks.length===1?decks[0]:{title:$("grade").value+"학년 · "+($("scope").value==="all"?"전체 단원":decks.map(d=>d.unit).join(", ")+"단원"),words:unique(decks.flatMap(d=>list(d.words))).join("\n"),lines:unique(decks.flatMap(cards)).join("\n")}}
function mixedQueue(decks){if(decks.length===1)return makeQueue(cards(decks[0]));const pools=decks.map(d=>shuffle(cards(d)));const result=[];while(pools.some(p=>p.length)){for(const pool of shuffle(pools.filter(p=>p.length)))result.push(pool.pop())}return result.length<18?makeQueue(result):result}

$("grade").onchange=units;$("unit").onchange=summary;grades();$("unit").value="4-11";summary();
document.querySelectorAll("[data-home]").forEach(b=>b.onclick=()=>show("home"));
$("full").onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$("full").textContent="브라우저 전체 화면 사용"}};
function draft(){return {title:$("titleField").value.trim(),words:$("words").value,lines:$("lines").value,url:$("music").value==="yt"?$("url").value.trim():""}}
function updatePreview(){const a=cards(draft());$("count").textContent="생성될 학습 카드 "+a.length+"개 보기";$("examples").replaceChildren(...a.map(s=>el("li",s)))}
function edit(d){show("editor");editing=saved.includes(d)?d.id:null;$("titleField").value=d?.title||"";$("words").value=d?.words||"";$("lines").value=d?.lines||"";$("url").value=d?.url||"";$("music").value=d?.url?"yt":"ppt";$("ytbox").hidden=!d?.url;$("error").textContent="";updatePreview()}
$("create").onclick=()=>edit(null);$("edit").onclick=()=>edit(mixedDeck(chosen()));$("words").oninput=$("lines").oninput=updatePreview;
function ytId(value){try{const u=new URL(value);if(!["https:","http:"].includes(u.protocol))return null;const host=u.hostname.toLowerCase().replace(/^www\./,"");const p=u.pathname.split("/");let id;if(host==="youtu.be")id=p[1];if(["youtube.com","m.youtube.com","youtube-nocookie.com"].includes(host))id=p[1]==="watch"?u.searchParams.get("v"):["embed","shorts","live"].includes(p[1])?p[2]:null;return /^[\w-]{11}$/.test(id||"")?id:null}catch{return null}}
function youtube(id,auto){const f=el("iframe");f.title="선택한 유튜브 영상";f.referrerPolicy="strict-origin-when-cross-origin";f.allow="autoplay; encrypted-media; fullscreen; picture-in-picture";f.allowFullscreen=true;f.src="https://www.youtube.com/embed/"+id+"?playsinline=1&autoplay="+Number(auto);return f}
$("music").onchange=()=>{$("ytbox").hidden=$("music").value!=="yt";$("sample").replaceChildren();$("error").textContent=""};
$("url").oninput=()=>{$("sample").replaceChildren();$("error").textContent=""};
$("previewSong").onclick=()=>{const id=ytId($("url").value);if(!id){$("error").textContent="유튜브 동영상 링크를 확인해 주세요.";return}$("sample").replaceChildren(youtube(id,false));$("error").textContent=""};
$("form").onsubmit=e=>{e.preventDefault();const d=draft();let error="";if(!d.title)error="게임 이름을 입력해 주세요.";else if(d.lines.includes("{단어}")&&!list(d.words).length)error="문장에 넣을 단어를 입력해 주세요.";else if(!cards(d).length)error="단어나 문장을 한 줄 이상 입력해 주세요.";else if($("music").value==="yt"&&!ytId(d.url))error="재생할 유튜브 동영상 링크를 입력해 주세요.";if(error){$("error").textContent=error;return}d.id=editing||"my-"+Date.now();const next=editing?saved.map(x=>x.id===editing?d:x):[...saved,d];try{localStorage.setItem(key,JSON.stringify(next))}catch{$("error").textContent="저장 공간을 사용할 수 없어요. 브라우저의 저장 설정을 확인해 주세요.";return}saved=next;show("home");grades("my");$("unit").value=d.id;summary()};
function makeQueue(pool){const target=Math.max(18,pool.length),result=[];while(result.length<target){const batch=shuffle(pool);if(batch.length>1&&batch[0]===result.at(-1))[batch[0],batch[1]]=[batch[1],batch[0]];result.push(...batch)}return result.slice(0,target)}
function controls(label,fn){$("controls").replaceChildren(button(label,fn,"primary"))}
function paint(...nodes){$("card").replaceChildren(...nodes)}
const pictures=[[/cookies?|bake/i,"🍪"],[/table|clean/i,"🧽"],[/drawing|paint/i,"🎨"],[/homework|study/i,"✏️"],[/read|book/i,"📚"],[/game|play/i,"🎮"],[/help/i,"🤝"],[/weather|rain/i,"🌦️"],[/birthday/i,"🎂"],[/food|salad/i,"🥗"],[/won|much/i,"🛍️"]];
function readCard(){const s=session;if(s.read>=s.queue.length){paint(el("span","🎉","pic"),el("h2","오늘의 게임 끝!"),el("p",s.read+"장의 카드를 읽었어요."));controls("교실로",()=>show("home"));return}s.tokens=s.queue[s.read++].trim().split(/\s+/);s.cursor=0;drawWords()}
function drawWords(){
 const s=session,h=el("h2");s.tokens.forEach((word,i)=>{
  if(i)h.append(document.createTextNode(" "));
  const span=el("span",null,i<s.cursor?"already":i===s.cursor?"current":"");
  for(const part of word.split(/(ing\b)/i))span.append(part.toLowerCase()==="ing"?el("mark",part):document.createTextNode(part));
  h.append(span)
 });
 const remaining=s.tokens.length-s.cursor;
 paint(el("small","학습 카드 · "+s.read+" / "+s.queue.length),el("span",pictures.find(([r])=>r.test(s.tokens.join(" ")))?.[1]||"🥬","pic"),h,el("p","밑줄부터 읽고, 읽은 단어 수를 눌러요."));
 const buttons=[];for(let n=1;n<=Math.min(3,remaining);n++)buttons.push(button(n+"단어",()=>{s.cursor+=n;if(s.cursor===s.tokens.length)advance();else drawWords()},"primary"));
 $("controls").replaceChildren(...buttons)
}
function advance(){const s=session;if(s.read===s.genie){s.genie+=random(6,9);genieIntro()}else if(s.read>=s.song){s.song=s.read+random(2,5);song()}else readCard()}
function originalVideo(){const v=el("video");v.src="song.mp4";v.controls=true;v.playsInline=true;v.autoplay=true;return v}
function song(original=false){const id=!original&&ytId(session.deck.url);const nodes=[el("small","김치! 이번 차례인 친구는 자리에 앉아요."),id?youtube(id,true):originalVideo()];if(id){const link=el("a","유튜브에서 열기");link.href="https://www.youtube.com/watch?v="+id;link.target="_blank";link.rel="noopener";nodes.push(link,button("원본 김치송 재생",()=>song(true)))}paint(...nodes);controls("수업 계속",readCard)}
function genieIntro(){paint(el("span","🧞","pic"),el("h2","지니의 마법 램프"),el("p","원하는 김치를 골라 부활의 소원을 빌어요."));controls("김치 고르기",choices)}
function choices(){const month=random(1,10);const effects=shuffle(["전원 부활!","여학생 부활!","남학생 부활!","출석번호가 홀수인 친구들 부활!","출석번호가 짝수인 친구들 부활!","생일이 "+month+"월~"+(month+2)+"월인 친구들 부활!"]);const grid=el("div",null,"choices");const names=["동치미","파김치","오이김치","배추김치"];shuffle([0,1,2,3]).forEach((id,i)=>{const b=button("",()=>{paint(el("small",names[id]+"의 소원"),el("span","✨","pic"),el("h2",effects[i]),el("p","해당하는 친구들은 다시 게임에 참여해요."));controls("다음 문장",readCard)});const img=el("img");img.src="k"+id+".jpg";img.alt="";b.append(img,names[id]);grid.append(b)});paint(el("h2","I want …"),el("p","원하는 김치를 말하고 눌러 보세요."),grid);$("controls").replaceChildren()}
$("start").onclick=()=>{const decks=chosen();if(!decks.length)return;const d=mixedDeck(decks);session={deck:d,queue:mixedQueue(decks),read:0,song:random(2,5),genie:random(6,9)};show("stage");$("lesson").textContent=($("grade").value==="my"?"내 수업 자료":"천재(함)")+" · "+d.title;readCard()};
document.addEventListener("keydown",e=>{if(e.key==="ArrowRight"&&!$("stage").hidden&&!e.repeat&&$("controls").children.length===1&&document.activeElement?.tagName!=="VIDEO")$("controls").querySelector("button")?.click()});

function fit(){const c=$("card"),h=c.querySelector("h2");if(!h)return;h.style.fontSize="";if(!document.body.classList.contains("board"))return;
 let size=parseFloat(getComputedStyle(h).fontSize);while(size>18&&(c.scrollHeight>c.clientHeight+2||h.scrollWidth>c.clientWidth-12)){size-=2;h.style.fontSize=size+"px"}}
function board(){const active=!!document.fullscreenElement;document.body.classList.toggle("board",active&&!$("stage").hidden);$("stageFull").textContent=$("full").textContent=active?"전체 화면 종료":"⛶ 전체 화면";requestAnimationFrame(fit)}
$("stageFull").onclick=$("full").onclick;document.addEventListener("fullscreenchange",board);window.addEventListener("resize",board);
new MutationObserver(()=>requestAnimationFrame(fit)).observe($("card"),{childList:true});document.fonts.ready.then(fit);
