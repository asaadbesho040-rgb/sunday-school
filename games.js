// ألعاب الدرس. كل لعبة بتشتغل جوه #gameArea.
// نظام ألوان واحد: أخضر العلامة + النحاسي. من غير إيموجي ولا ألوان فاقعة.
const G_BRAND = "#1C6B5A", G_DEEP = "#14503F", G_ACCENT = "#C09A3E", G_INK = "#12332C", G_LINE = "#DDE7E2", G_SOFT = "#F2F6F4", G_BAD = "#A6402F";
const G_ICONS = {
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 016.5 3H19v16H6.5A2.5 2.5 0 004 21.5z"/><path d="M8 7h7M8 11h7"/></svg>',
  leaf: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M20 4c0 9-5.5 13-11 13a5 5 0 01-5-5C4 7 10 4 20 4z"/><path d="M14 10L6 19"/></svg>',
  drop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 3.5c3.2 3.8 6 6.9 6 10a6 6 0 11-12 0c0-3.1 2.8-6.2 6-10z"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M12 3.4l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 16.8l-5.3 2.8 1.1-5.9-4.3-4.1 5.9-.8z"/></svg>'
};

const G_REST = async (path, opts = {}) => {
  const c = window.SS_CONFIG || {};
  const r = await fetch(c.url + "/rest/v1/" + path, {
    ...opts,
    headers: { apikey: c.key, Authorization: "Bearer " + c.key, "Content-Type": "application/json", ...(opts.headers || {}) }
  });
  if (!r.ok) throw new Error((await r.text()).slice(0, 200));
  const t = await r.text();
  return t ? JSON.parse(t) : null;
};

// بنسأل القاعدة نفسها عن صحة الإجابة، من غير ما نعرف مفتاح الحل في المتصفح.
const G_SCORE = async (lessonId, answers) => {
  const res = await G_REST("rpc/score_lesson", { method: "POST", body: JSON.stringify({ p_lesson: lessonId, p_answers: answers }) });
  const row = Array.isArray(res) ? res[0] : res;
  return row && typeof row.score === "number" ? row.score : 0;
};
const G_CHECK = async (lessonId, idx, choice) => {
  const arr = new Array(idx + 1).fill(99);
  arr[idx] = choice;
  return (await G_SCORE(lessonId, arr)) > 0;
};

const G_SHUFFLE = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((p) => p[1]);
const G_TAKE = (arr, n) => G_SHUFFLE(arr || []).slice(0, n);
const G_LETTERS = ["أ", "ب", "ج", "د", "هـ"];

// محتوى الرسمة والخطوات لكل درس (بيتكتب مرة واحدة لكل درس)
const G_DIAGRAM = {
  "33333333-3333-3333-3333-333333333333": {
    terms: ["التبخر", "التكثف", "الهطول", "الجريان"],
    slots: [
      { x: 4, y: 54, lx: 36, ly: 84, a: "التبخر" },
      { x: 8, y: 8, lx: 58, ly: 28, a: "التكثف" },
      { x: 142, y: 58, lx: 98, ly: 58, a: "الهطول" },
      { x: 116, y: 122, lx: 152, ly: 100, a: "الجريان" }
    ]
  }
};
const G_STEPS = {
  "33333333-3333-3333-3333-333333333333": [
    "تبخر الماء من البحار والأنهار بفعل حرارة الشمس",
    "تكثف بخار الماء وتكوّن السحب",
    "هطول المطر أو الثلج على سطح الأرض",
    "جريان الماء على الأرض وتسربه للمياه الجوفية"
  ]
};

window.SS_GAMES = {
  // ===== عجلة الحظ =====
  wheel: {
    title: "عجلة الحظ",
    hint: "لف العجلة وخذ جائزتك.",
    draw(el, done) {
      const prizes = ["وسام ذهبي", "نجمة", "كتاب", "درجة كاملة", "وسام فضي", "شهادة", "قلم", "هدية صغيرة"];
      const fills = [G_BRAND, G_ACCENT, G_DEEP, G_ACCENT, G_BRAND, G_ACCENT, G_DEEP, G_ACCENT];
      const inks = ["#fff", "#2A2000", "#fff", "#2A2000", "#fff", "#2A2000", "#fff", "#2A2000"];
      const N = prizes.length, R = 140, C = 150, stepDeg = 360 / N;
      const pt = (a, r) => [C + r * Math.sin((a * Math.PI) / 180), C - r * Math.cos((a * Math.PI) / 180)];
      let wedges = "", labels = "";
      for (let i = 0; i < N; i++) {
        const a0 = i * stepDeg, a1 = (i + 1) * stepDeg;
        const [x0, y0] = pt(a0, R), [x1, y1] = pt(a1, R);
        wedges += `<path d="M${C},${C} L${x0},${y0} A${R},${R} 0 0 1 ${x1},${y1} Z" fill="${fills[i]}" stroke="#fff" stroke-width="2"/>`;
        const am = a0 + stepDeg / 2, [tx, ty] = pt(am, R * 0.62);
        labels += `<text x="${tx}" y="${ty}" fill="${inks[i]}" font-size="12" font-weight="700" text-anchor="middle" dominant-baseline="middle" transform="rotate(${am} ${tx} ${ty})">${prizes[i]}</text>`;
      }
      el.innerHTML = `<div class="wheelWrap"><div class="wheelPin"></div>
        <svg id="wheelSvg" viewBox="0 0 300 300" width="260" height="260" role="img" aria-label="عجلة الحظ">
          <g id="wheelG">${wedges}${labels}<circle cx="${C}" cy="${C}" r="15" fill="${G_DEEP}" stroke="#fff" stroke-width="3"/></g>
        </svg></div>
        <div class="btnrow" style="justify-content:center"><button id="spin">لف العجلة</button></div>
        <p class="note center" id="wheelMsg"></p>`;
      const g = el.querySelector("#wheelG"), btn = el.querySelector("#spin"), out = el.querySelector("#wheelMsg");
      let deg = 0, spinning = false;
      const svg = el.querySelector("#wheelSvg");
      const spin = () => {
        if (spinning) return;
        spinning = true; btn.disabled = true;
        const pick = Math.floor(Math.random() * N);
        const start = deg;
        const target = start + 360 * 4 + (360 - (pick * stepDeg + stepDeg / 2));
        const dur = 3200, t0 = performance.now();
        out.textContent = "بتلف…";
        const step = (now) => {
          const p = Math.min(1, (now - t0) / dur);
          const eased = 1 - Math.pow(1 - p, 3);
          deg = start + (target - start) * eased;
          g.setAttribute("transform", `rotate(${deg} ${C} ${C})`);
          if (p < 1) { requestAnimationFrame(step); }
          else { spinning = false; btn.disabled = false; out.textContent = "مبروك! كسبت: " + prizes[pick]; done && done(); }
        };
        requestAnimationFrame(step);
      };
      btn.onclick = spin;
      if (svg) svg.onclick = spin;
    }
  },

  // ===== لعبة الذاكرة =====
  memory: {
    title: "لعبة الذاكرة",
    hint: "اقلّب الكروت ولاقي الأزواج المتشابهة.",
    draw(el, done) {
      const icons = [G_ICONS.book, G_ICONS.leaf, G_ICONS.drop, G_ICONS.star];
      let deck = [...icons, ...icons].sort(() => Math.random() - 0.5);
      let open = [], donePairs = 0, lock = false;
      el.innerHTML = '<div class="cards" id="mcards"></div><p class="note center" id="mmsg">لاقي ٤ أزواج.</p>';
      const render = () => {
        el.querySelector("#mcards").innerHTML = deck.map((c, i) => `<div class="fcard ${c === "" ? "done" : ""}" data-i="${i}">${c === "" ? G_ICONS.star : (open.includes(i) ? c : '<span class="back">؟</span>')}</div>`).join("");
        el.querySelectorAll(".fcard").forEach(x => x.onclick = () => flip(Number(x.dataset.i)));
      };
      const flip = (i) => {
        if (lock || deck[i] === "" || open.includes(i)) return;
        open.push(i); render();
        if (open.length === 2) {
          lock = true;
          const [a, b] = open;
          if (deck[a] === deck[b]) {
            deck[a] = ""; deck[b] = ""; open = []; donePairs++; lock = false; render();
            if (donePairs === 4) { el.querySelector("#mmsg").textContent = "كل الأزواج خلصت."; done && done(); }
          } else {
            setTimeout(() => { open = []; lock = false; render(); }, 700);
          }
        }
      };
      render();
    }
  },

  // ===== رتّب القصة =====
  order: {
    title: "رتّب القصة",
    hint: "دوس على الأحداث بالترتيب الصح من الأول للآخر.",
    draw(el, done) {
      const events = [
        "الابن الصغير طلب نصيبه من الميراث",
        "ساب البيت وراح كورة بعيدة",
        "صرف كل فلوسه في التبذير",
        "اشتغل راعي خنازير وجاع",
        "رجع لأبوه فاستقبله بفرح"
      ];
      const right = events.map((t, i) => ({ t, i })).sort(() => Math.random() - 0.5);
      let picked = [];
      el.innerHTML = '<div id="olist"></div><p class="note center" id="omsg">اختار الحدث الأول.</p>';
      const render = () => {
        el.querySelector("#olist").innerHTML = right.map((e, k) => picked.includes(k) ? "" :
          `<div class="orditem" data-k="${k}"><span class="n">${picked.length + 1}</span>${e.t}</div>`).join("");
        el.querySelectorAll(".orditem").forEach(x => x.onclick = () => choose(Number(x.dataset.k)));
      };
      const choose = (k) => {
        picked.push(k); render();
        if (picked.length === events.length) {
          const ok = picked.every((k2, idx) => right[k2].i === idx);
          el.querySelector("#omsg").textContent = ok ? "ترتيب صح كامل." : "قربت! جرّب تاني من الأول.";
          if (ok) done && done();
          if (!ok) setTimeout(() => { picked = []; render(); el.querySelector("#omsg").textContent = "اختار الحدث الأول."; }, 1200);
        }
      };
      render();
    }
  },

  // ===== توصيل =====
  match: {
    title: "توصيل",
    hint: "دوس على السؤال وبعده على إجابته.",
    async draw(el, done, ctx) {
      const qs = G_TAKE(ctx && ctx.questions, 5);
      const lessonId = ctx && ctx.lesson && ctx.lesson.id;
      el.innerHTML = '<p class="note center">بنجهّز الأسئلة…</p>';
      // بنجيب الإجابة الصح لكل سؤال من القاعدة مرة واحدة في أول اللعبة
      const pairs = [];
      for (const q of qs) {
        let correct = -1;
        for (let j = 0; j < q.choices.length; j++) {
          if (await G_CHECK(lessonId, q.idx, j)) { correct = j; break; }
        }
        if (correct >= 0) pairs.push({ q, answer: q.choices[correct] });
      }
      if (pairs.length < 3) { el.innerHTML = '<p class="note center">مش قادرين نجهّز اللعبة دلوقتي، جرّب تاني.</p>'; return; }
      const answers = G_SHUFFLE(pairs.map((p, i) => ({ text: p.answer, i })));
      let selQ = null, solved = 0;
      el.innerHTML = `<div class="mtch"><div class="mcol" id="mQ"></div><div class="mcol" id="mA"></div></div>
        <p class="note center" id="mMsg">اختار سؤال الأول.</p>`;
      const paint = () => {
        el.querySelector("#mQ").innerHTML = pairs.map((p, i) =>
          `<div class="mitem ${p.ok ? "ok" : ""} ${selQ === i ? "sel" : ""}" data-q="${i}">${p.q.text}</div>`).join("");
        el.querySelector("#mA").innerHTML = answers.map((a, k) =>
          `<div class="mitem ${a.ok ? "ok" : ""}" data-a="${k}">${a.text}</div>`).join("");
        el.querySelectorAll("#mQ .mitem").forEach(x => x.onclick = () => { if (x.classList.contains("ok")) return; selQ = Number(x.dataset.q); paint(); el.querySelector("#mMsg").textContent = "دلوقتي اختار إجابته."; });
        el.querySelectorAll("#mA .mitem").forEach(x => x.onclick = () => {
          if (x.classList.contains("ok")) return;
          if (selQ === null) { el.querySelector("#mMsg").textContent = "اختار سؤال الأول."; return; }
          const k = Number(x.dataset.a);
          if (answers[k].i === selQ) {
            pairs[selQ].ok = true; answers[k].ok = true; solved++; selQ = null; paint();
            el.querySelector("#mMsg").textContent = solved === pairs.length ? "كلهم صح." : "صح، كمّل.";
            if (solved === pairs.length) done && done();
          } else {
            x.classList.add("bad");
            setTimeout(() => x.classList.remove("bad"), 500);
            el.querySelector("#mMsg").textContent = "مش دي إجابته، جرّب تاني.";
          }
        });
      };
      paint();
    }
  },

  // ===== سمّي الأجزاء =====
  diagram: {
    title: "سمّي الأجزاء",
    hint: "اختار المصطلح وحطه في مكانه على الرسمة.",
    draw(el, done, ctx) {
      const data = G_DIAGRAM[ctx && ctx.lesson && ctx.lesson.id];
      if (!data) { return window.SS_GAMES.match.draw(el, done, ctx); }
      const terms = G_SHUFFLE(data.terms.slice()).map(n => ({ name: n, done: false }));
      const slots = data.slots.map(s => ({ x: s.x, y: s.y, lx: s.lx, ly: s.ly, a: s.a, done: false }));
      let picked = null, solved = 0;
      const slotSvg = (s, i) => `<g class="dslot" data-i="${i}">
          <line x1="${s.x + 25}" y1="${s.y + 10}" x2="${s.lx}" y2="${s.ly}" stroke="${G_LINE}" stroke-width="1.2" stroke-dasharray="3 3"/>
          <circle cx="${s.lx}" cy="${s.ly}" r="2.5" fill="${G_LINE}"/>
          <rect x="${s.x}" y="${s.y}" width="50" height="20" rx="6" fill="${s.done ? "#EAF3F0" : "#fff"}" stroke="${s.done ? "#C9DED7" : G_LINE}" stroke-width="1.5"/>
          <text x="${s.x + 25}" y="${s.y + 14}" text-anchor="middle" font-size="10" font-weight="700" fill="${s.done ? G_BRAND : "#B7C7C2"}">${s.done ? s.a : "؟"}</text>
        </g>`;
      el.innerHTML = `<svg class="dart" viewBox="0 0 200 150" role="img" aria-label="دورة الماء">
          <path d="M12 108h176" stroke="${G_BRAND}" stroke-width="2"/>
          <path d="M22 116c8 5 16 5 24 0s16-5 24 0 16 5 24 0 16-5 24 0 16 5 24 0 16-5 24 0" fill="none" stroke="${G_LINE}" stroke-width="2"/>
          <circle cx="172" cy="26" r="9" fill="none" stroke="${G_ACCENT}" stroke-width="2"/>
          <path d="M172 11v-4M186 18l3-3M188 34l3 3M156 18l-3-3" stroke="${G_ACCENT}" stroke-width="2" stroke-linecap="round"/>
          <path d="M56 44a11 11 0 0121-4 8 8 0 0112 6c6 0 9 4 9 8H48c0-6 4-10 8-10z" fill="none" stroke="${G_BRAND}" stroke-width="2"/>
          <path d="M66 56v8M80 56v10M94 56v8" stroke="${G_BRAND}" stroke-width="2" stroke-linecap="round"/>
          <path d="M34 100V84M28 90l6-6 6 6" stroke="${G_BRAND}" stroke-width="2" fill="none" stroke-linecap="round"/>
          <path d="M48 100V88M42 94l6-6 6 6" stroke="${G_BRAND}" stroke-width="2" fill="none" stroke-linecap="round"/>
          <path d="M150 96c14-2 22-2 30 6" stroke="${G_BRAND}" stroke-width="2" fill="none" stroke-linecap="round"/>
          <path d="M180 102l-2-6M180 102l-7-1" stroke="${G_BRAND}" stroke-width="2" fill="none" stroke-linecap="round"/>
          <g id="dslots"></g>
        </svg>
        <div class="dterms" id="dterms"></div>
        <p class="note center" id="dMsg">اختار مصطلح من تحت.</p>`;
      const paint = () => {
        el.querySelector("#dslots").innerHTML = slots.map(slotSvg).join("");
        el.querySelector("#dterms").innerHTML = terms.map((t) =>
          `<div class="dterm ${t.done ? "ok" : ""} ${picked === t.name ? "sel" : ""}" data-t="${t.name}">${t.name}</div>`).join("");
        el.querySelectorAll(".dterm").forEach(x => x.onclick = () => {
          if (x.classList.contains("ok")) return;
          picked = x.dataset.t; paint();
          el.querySelector("#dMsg").textContent = "دلوقتي دوس على مكانه في الرسمة.";
        });
        el.querySelectorAll(".dslot").forEach(g => g.onclick = () => {
          const s = slots[Number(g.dataset.i)];
          if (s.done) return;
          if (!picked) { el.querySelector("#dMsg").textContent = "اختار مصطلح الأول."; return; }
          if (picked === s.a) {
            s.done = true; terms.forEach(t => { if (t.name === picked) t.done = true; });
            solved++; picked = null; paint();
            el.querySelector("#dMsg").textContent = solved === slots.length ? "كلهم صح." : "صح، كمّل.";
            if (solved === slots.length) done && done();
          } else {
            const r = g.querySelector("rect");
            r.setAttribute("stroke", G_BAD);
            setTimeout(() => r.setAttribute("stroke", G_LINE), 600);
            el.querySelector("#dMsg").textContent = "مش المكان الصح.";
          }
        });
      };
      paint();
    }
  },

  // ===== رتّب العملية =====
  process: {
    title: "رتّب العملية",
    hint: "رتّب خطوات العملية من الأول للآخر.",
    draw(el, done, ctx) {
      const steps = G_STEPS[ctx && ctx.lesson && ctx.lesson.id];
      if (!steps) { return window.SS_GAMES.match.draw(el, done, ctx); }
      const items = G_SHUFFLE(steps.map((t, i) => ({ t, i })));
      let next = 0;
      el.innerHTML = '<div id="plist"></div><p class="note center" id="pMsg">اختار الخطوة الأولى.</p>';
      const paint = () => {
        el.querySelector("#plist").innerHTML = items.map((it, k) => it.done
          ? `<div class="orditem ok"><span class="n">${it.pos}</span>${it.t}</div>`
          : `<div class="orditem" data-k="${k}"><span class="n">·</span>${it.t}</div>`).join("");
        el.querySelectorAll("#plist .orditem[data-k]").forEach(x => x.onclick = () => choose(Number(x.dataset.k)));
      };
      const choose = (k) => {
        const it = items[k];
        if (it.done) return;
        if (it.i === next) {
          it.done = true; it.pos = next + 1; next++; paint();
          el.querySelector("#pMsg").textContent = next === steps.length ? "ترتيب صح كامل." : "صح، كمّل.";
          if (next === steps.length) done && done();
        } else {
          const node = el.querySelector(`#plist .orditem[data-k="${k}"]`);
          if (node) { node.classList.add("bad"); setTimeout(() => node.classList.remove("bad"), 600); }
          el.querySelector("#pMsg").textContent = "مش دي الخطوة اللي بعدها.";
        }
      };
      paint();
    }
  },

  // ===== سباق الدقائق =====
  sprint: {
    title: "سباق الدقائق",
    hint: "دقيقة واحدة، جاوب أسرع ما تقدر.",
    draw(el, done, ctx) {
      const pool = G_SHUFFLE((ctx && ctx.questions) || []);
      const lessonId = ctx && ctx.lesson && ctx.lesson.id;
      if (!pool.length) { el.innerHTML = '<p class="note center">مفيش أسئلة كفاية.</p>'; return; }
      let i = 0, right = 0, wrong = 0, left = 60, lock = false;
      el.innerHTML = `<div class="sbar"><span id="sTime">٠:٦٠</span><span id="sScore">صح 0 · غلط 0</span></div>
        <div class="q" id="sQ" style="font-size:16px"></div><div class="tiles" id="sTiles"></div>
        <p class="note center" id="sMsg"></p>`;
      const tick = setInterval(() => {
        left--;
        const m = Math.floor(Math.max(0, left) / 60), s = Math.max(0, left) % 60;
        el.querySelector("#sTime").textContent = m + ":" + (s < 10 ? "0" + s : s);
        if (left <= 0) { clearInterval(tick); finish(); }
      }, 1000);
      const showQ = () => {
        const q = pool[i % pool.length];
        el.querySelector("#sQ").textContent = q.text;
        el.querySelector("#sTiles").innerHTML = q.choices.map((c, j) => `<div class="tile" data-j="${j}"><span class="lt">${G_LETTERS[j] || j + 1}</span><span>${c}</span></div>`).join("");
        el.querySelectorAll("#sTiles .tile").forEach(t => t.onclick = () => answer(q, Number(t.dataset.j), t));
      };
      const answer = async (q, j, node) => {
        if (lock) return;
        lock = true;
        node.classList.add("sel");
        let ok = false;
        try { ok = await G_CHECK(lessonId, q.idx, j); } catch (e) { ok = false; }
        if (ok) { right++; } else { wrong++; }
        el.querySelector("#sScore").textContent = "صح " + right + " · غلط " + wrong;
        node.style.background = ok ? G_BRAND : G_BAD;
        await new Promise(r => setTimeout(r, 220));
        i++; lock = false;
        if (left > 0) showQ();
      };
      const finish = () => {
        el.innerHTML = `<div class="cardish"><div class="big2">${right}</div>
          <p class="note center">إجابة صح في دقيقة · ${wrong} غلط</p>
          <button class="go" id="sAgain">جرّب تاني</button></div>`;
        el.querySelector("#sAgain").onclick = () => window.SS_GAMES.sprint.draw(el, done, ctx);
        done && done();
      };
      showQ();
    }
  },

  // ===== السلم =====
  ladder: {
    title: "السلم",
    hint: "خمس درجات بتصعب. تقدر تسحب نقاطك بعد كل سؤال.",
    draw(el, done, ctx) {
      const qs = G_TAKE(ctx && ctx.questions, 5);
      const lessonId = ctx && ctx.lesson && ctx.lesson.id;
      if (qs.length < 3) { el.innerHTML = '<p class="note center">مفيش أسئلة كفاية.</p>'; return; }
      let step = 0, banked = 0, lock = false;
      const rungs = [1, 2, 3, 4, 5];
      const paint = () => {
        el.querySelector("#lSteps").innerHTML = rungs.map(n =>
          `<div class="rung ${n <= step ? "done" : ""} ${n === step + 1 ? "now" : ""}">${n}</div>`).join("");
      };
      el.innerHTML = `<div class="ladder" id="lSteps"></div>
        <div class="q" id="lQ" style="font-size:16px"></div>
        <div class="tiles" id="lTiles"></div>
        <p class="note center" id="lMsg"></p>`;
      paint();
      const showQ = () => {
        if (step >= qs.length) return finish("خلصت السلم");
        const q = qs[step];
        el.querySelector("#lQ").textContent = q.text;
        el.querySelector("#lMsg").textContent = "نقاطك المحفوظة: " + banked;
        el.querySelector("#lTiles").innerHTML = q.choices.map((c, j) => `<div class="tile" data-j="${j}"><span class="lt">${G_LETTERS[j] || j + 1}</span><span>${c}</span></div>`).join("");
        el.querySelectorAll("#lTiles .tile").forEach(t => t.onclick = () => answer(q, Number(t.dataset.j), t));
      };
      const answer = async (q, j, node) => {
        if (lock) return;
        lock = true;
        node.classList.add("sel");
        let ok = false;
        try { ok = await G_CHECK(lessonId, q.idx, j); } catch (e) { ok = false; }
        if (!ok) { node.style.background = G_BAD; return finish("وقفت هنا"); }
        node.style.background = G_BRAND;
        banked += (step + 1) * 10;
        step++; paint();
        await new Promise(r => setTimeout(r, 250));
        lock = false;
        if (step >= qs.length) return finish("خلصت السلم");
        el.querySelector("#lMsg").textContent = "نقاطك المحفوظة: " + banked;
        showQ();
      };
      const finish = (why) => {
        el.innerHTML = `<div class="cardish"><div class="big2">${banked}</div>
          <p class="note center">${why} · النقاط اللي حافظتها</p>
          <button class="go" id="lAgain">جرّب تاني</button></div>`;
        el.querySelector("#lAgain").onclick = () => window.SS_GAMES.ladder.draw(el, done, ctx);
        done && done();
      };
      showQ();
    }
  }
};
