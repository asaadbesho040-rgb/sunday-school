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
  const res = await fetch("lessons.json?t=" + Date.now(), { cache: "no-store" });
  const rows = await res.json();
  window.SS_LESSONS = rows;
  $("lessons").innerHTML = rows.map(l => `<div class="lesson" data-id="${l.id}" data-title="${l.title}" data-game="${l.game || 'wheel'}" data-file="${l.file}"><b>${l.title}</b><span class="pill">ابدأ</span></div>`).join("") || "<p class='note'>مفيش دروس متاحة دلوقتي.</p>";
  $("lessons").querySelectorAll(".lesson").forEach(el => el.onclick = () => openLesson(el.dataset.id, el.dataset.title, el.dataset.game, el.dataset.file));
  show("stepLesson");
}

async function openLesson(id, title, game, file) {
  lesson = { id, title, game: game || "wheel" };
  $("quizTitle").textContent = title;
  const fres = await fetch((file || "lesson-1.json") + "?t=" + Date.now(), { cache: "no-store" });
  const ldata = await fres.json();
  questions = (ldata.questions || []).slice().sort((a, b) => a.idx - b.idx);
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
    const score = questions.reduce((n, q, i) => n + (answers[i] === q.correct ? 1 : 0), 0);
    const total = questions.length;
    let saved = true;
    try {
      await api("scores", { method: "POST", body: JSON.stringify([{ student_id: student.id, lesson_id: lesson.id, score, total }]), headers: { Prefer: "return=minimal" } });
    } catch (eSave) { saved = false; }
    $("scoreNum").textContent = score + " / " + total;
    renderPrize(score, total);
    $("scoreLine").textContent = `أهلاً ${student.name} — نتيجتك في «${lesson.title}»`;
    $("scoreBar").style.width = Math.round((score / total) * 100) + "%";
    if (!saved) $("scoreLine").textContent += " — النتيجة اتحسبت على الشاشة بس مش متسجّلة في كشف المدرّس.";
    show("stepDone");
  } catch (e) { msg("quizMsg", "حصلت مشكلة، جرّب تاني."); }
}

function msg(id, text) { $(id).textContent = text || ""; }

// الجوايز: على حسب الدرجة اللي جابها الطالب
function renderPrize(score, total) {
  const pct = score / total;
  const prize = pct === 1 ? { t: "وسام ذهبي", d: "درجة كاملة في الدرس." }
    : pct >= 0.8 ? { t: "وسام فضي", d: "مستوى متقدم، قريب من الدرجة الكاملة." }
    : pct >= 0.6 ? { t: "نجمة الدرس", d: "مستوى جيد، ويقدر يتحسن أكتر." }
    : { t: "شهادة محاولة", d: "محاولة أولى مسجّلة، والإعادة بتحسّن النتيجة." };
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
