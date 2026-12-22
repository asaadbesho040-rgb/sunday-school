const {url:SB, key:KEY} = window.SS_CONFIG;
const H = { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" };
const $ = (id) => document.getElementById(id);
const show = (id) => ["stepWho","stepLesson","stepQuiz","stepDone","stepGame"].forEach(s => $(s).classList.toggle("hide", s !== id));

let student = null, lesson = null, questions = [];

async function api(path, opts = {}) {
  const r = await fetch(SB + "/rest/v1/" + path, { ...opts, headers: { ...H, ...(opts.headers || {}) } });
  if (!r.ok) throw new Error((await r.text()).slice(0, 200));
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

// 1) الطالب: بندوّر على الرقم، لو موجود بنستخدمه، لو لأ بنضيفه
async function start() {
  const name = $("name").value.trim(), phone = $("phone").value.replace(/\s|-/g, "");
  if (name.length < 3) return msg("whoMsg", "اكتب اسمك بالكامل.");
  if (!/^01\d{9}$/.test(phone)) return msg("whoMsg", "رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 01.");
  msg("whoMsg", "لحظة…");
  try {
    const found = await api("students?phone=eq." + encodeURIComponent(phone) + "&select=id,name");
    if (found && found.length) {
      student = found[0];
      if (student.name !== name) {
        await api("students?id=eq." + student.id, { method: "PATCH", body: JSON.stringify({ name }), headers: { Prefer: "return=minimal" } });
        student.name = name;
      }
    } else {
      const ins = await api("students", { method: "POST", body: JSON.stringify([{ name, phone }]), headers: { Prefer: "return=representation" } });
      student = ins[0];
    }
    localStorage.setItem("ss_student", JSON.stringify(student));
    await loadLessons();
  } catch (e) { msg("whoMsg", "حصلت مشكلة في الاتصال، جرّب تاني."); }
}

async function loadLessons() {
  msg("whoMsg", "");
  // درسين اتجربوا واتشالوا من العرض لحد ما صفوفهم تتمسح من القاعدة.
  const HIDDEN = ["11111111-1111-1111-1111-111111111111", "22222222-2222-2222-2222-222222222222"];
  const rowsAll = await api("lessons?active=eq.true&select=id,title,game&order=sort.asc");
  const rows = (rowsAll || []).filter(l => !HIDDEN.includes(l.id));
  $("lessons").innerHTML = rows.map(l => `<div class="lesson" data-id="${l.id}" data-title="${l.title}" data-game="${l.game || 'wheel'}"><b>${l.title}</b><span class="pill">ابدأ</span></div>`).join("") || "<p class='note'>مفيش دروس متاحة دلوقتي.</p>";
  $("lessons").querySelectorAll(".lesson").forEach(el => el.onclick = () => openLesson(el.dataset.id, el.dataset.title, el.dataset.game));
  show("stepLesson");
}

async function openLesson(id, title, game) {
  lesson = { id, title, game: game || "wheel" };
  $("quizTitle").textContent = title;
  questions = await api("questions_public?lesson_id=eq." + id + "&select=id,idx,text,choices&order=idx.asc");
  $("questions").innerHTML = questions.map((q, i) => `
    <div class="card q" data-q="${i}">
      <b>${i + 1}. ${q.text}</b>
      ${q.choices.map((c, j) => `<label class="choice"><input type="radio" name="q${i}" value="${j}"><span>${c}</span></label>`).join("")}
    </div>`).join("");
  $("questions").querySelectorAll(".choice").forEach(l => l.onclick = () => {
    const box = l.closest(".q");
    box.querySelectorAll(".choice").forEach(x => x.classList.remove("sel"));
    l.classList.add("sel");
  });
  msg("quizMsg", "");
  show("stepQuiz");
}

async function submit() {
  const answers = questions.map((_, i) => {
    const sel = document.querySelector(`input[name="q${i}"]:checked`);
    return sel ? Number(sel.value) : -1;
  });
  if (answers.some(a => a < 0)) return msg("quizMsg", "جاوب على كل الأسئلة الأول.");
  msg("quizMsg", "بيتصحّح…");
  try {
    const res = await api("rpc/score_lesson", { method: "POST", body: JSON.stringify({ p_lesson: lesson.id, p_answers: answers }) });
    const { score, total } = Array.isArray(res) ? res[0] : res;
    await api("scores", { method: "POST", body: JSON.stringify([{ student_id: student.id, lesson_id: lesson.id, score, total }]), headers: { Prefer: "return=minimal" } });
    $("scoreNum").textContent = score + " / " + total;
    renderPrize(score, total);
    $("scoreLine").textContent = `أهلاً ${student.name} — نتيجتك في «${lesson.title}»`;
    $("scoreBar").style.width = Math.round((score / total) * 100) + "%";
    show("stepDone");
  } catch (e) { msg("quizMsg", "مقدرناش نسجّل النتيجة، جرّب تاني."); }
}

function msg(id, text) { $(id).textContent = text || ""; }

// الجوايز: على حسب الدرجة اللي جابها الطالب
function renderPrize(score, total) {
  const pct = score / total;
  const prize = pct === 1 ? { t: "وسام ذهبي 🥇", d: "درجة كاملة — ممتاز!" }
    : pct >= 0.8 ? { t: "وسام فضي 🥈", d: "شغل كويس جدًا." }
    : pct >= 0.6 ? { t: "نجمة ⭐", d: "كويس، وتقدر توصل لأحسن." }
    : { t: "شهادة محاولة 📜", d: "جرّب الدرس تاني وتاخد وسام." };
  $("prizeBox").classList.remove("hide");
  $("prizeBox").innerHTML = `<b>${prize.t}</b><p class="note" style="margin:4px 0 0">${prize.d}</p>`;
}

// اللعبة اللي بعد الدرس
function playGame() {
  const g = (window.SS_GAMES || {})[lesson.game] || window.SS_GAMES.wheel;
  $("gameTitle").textContent = g.title;
  $("gameHint").textContent = g.hint;
  $("gameArea").innerHTML = "";
  show("stepGame");
  g.draw($("gameArea"), null, { questions: questions, lesson: lesson });
}

$("playGame").onclick = playGame;
$("backScore").onclick = () => show("stepDone");
$("goLessons").onclick = start;
$("submit").onclick = submit;
$("backLesson").onclick = loadLessons;
$("again").onclick = () => { $("name").value = student ? student.name : ""; $("phone").value = ""; show("stepWho"); };
$("phone").addEventListener("keydown", e => { if (e.key === "Enter") start(); });
