const { url: SB, key: KEY, teacherCode: CODE } = window.SS_CONFIG;
const H = { apikey: KEY, Authorization: "Bearer " + KEY };
const $ = (id) => document.getElementById(id);

async function api(path) {
  const r = await fetch(SB + "/rest/v1/" + path, { headers: H });
  if (!r.ok) throw new Error((await r.text()).slice(0, 200));
  return r.json();
}

$("enter").onclick = async () => {
  if ($("code").value.trim() !== CODE) { $("gateMsg").textContent = "الكود غلط."; return; }
  sessionStorage.setItem("ss_teacher", "1");
  await load();
};

async function load() {
  $("gate").classList.add("hide");
  $("panel").classList.remove("hide");
  try {
    // نفس الدرسين المخفيين من صفحة الطالب ما يظهروش هنا كمان.
  const lres = await fetch("lessons.json?t=" + Date.now(), { cache: "no-store" });
  const lessonsFile = await lres.json();
  const TITLES = {}, QCOUNT = {};
  for (const l of lessonsFile) {
    TITLES[l.id] = l.title;
    try {
      const fres = await fetch(l.file + "?t=" + Date.now(), { cache: "no-store" });
      const ld = await fres.json();
      QCOUNT[l.id] = (ld.questions || []).length;
    } catch (e) { QCOUNT[l.id] = null; }
  }
  const rowsAll = await api("scores?select=score,total,created_at,lesson_id,students(name,phone)&order=created_at.desc");
  const rows = (rowsAll || []).filter(r => TITLES[r.lesson_id] && (QCOUNT[r.lesson_id] == null || r.total === QCOUNT[r.lesson_id] || r.total >= 20));
    const byLesson = {};
    rows.forEach(r => {
      const t = TITLES[r.lesson_id] || "—";
      (byLesson[t] = byLesson[t] || []).push(r);
    });
    $("summary").innerHTML = Object.keys(byLesson).length
      ? Object.entries(byLesson).map(([t, list]) => {
          const avg = Math.round(list.reduce((a, r) => a + (r.score / r.total) * 100, 0) / list.length);
          return `<div class="lesson"><b>${t}</b><span class="pill">${list.length} طالب · متوسط ${avg}%</span></div>`;
        }).join("")
      : "<p class='note'>مفيش درجات متسجلة لسه.</p>";
    $("rows").innerHTML = rows.length
      ? `<table><thead><tr><th>الطالب</th><th>الموبايل</th><th>الدرس</th><th>الدرجة</th><th>التاريخ</th></tr></thead><tbody>` +
        rows.map(r => `<tr><td>${r.students ? r.students.name : "—"}</td><td dir="ltr">${r.students ? r.students.phone : "—"}</td><td>${TITLES[r.lesson_id] || "—"}</td><td><b>${r.score}/${r.total}</b></td><td>${new Date(r.created_at).toLocaleDateString("ar-EG", { day: "numeric", month: "short" })}</td></tr>`).join("") +
        "</tbody></table>"
      : "<p class='note'>مفيش درجات لسه.</p>";
  } catch (e) {
    $("rows").innerHTML = "<p class='note'>حصلت مشكلة في تحميل الدرجات.</p>";
  }
}

if (sessionStorage.getItem("ss_teacher") === "1") load();
