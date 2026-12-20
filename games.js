// أربع ألعاب، كل درس ليه لعبة. كل لعبة بتشتغل جوه #gameArea وبترجّع رسالة صغيرة.
window.SS_GAMES = {
  wheel: {
    title: "عجلة الحظ",
    hint: "لف العجلة وخذ جائزتك.",
    draw(el, done) {
      const prizes = ["وسام ذهبي", "نجمة", "كتاب", "حلوى", "وسام فضي", "شوكولاتة", "قلم", "هدية صغيرة"];
      const colors = ["#0f8a7e","#f0a500","#0f3b4d","#e06b2d","#1a8f4c","#7b4bb7","#c0392b","#2b6cb0"];
      const N = prizes.length, R = 140, C = 150, stepDeg = 360 / N;
      const pt = (a, r) => [C + r * Math.sin((a * Math.PI) / 180), C - r * Math.cos((a * Math.PI) / 180)];
      // العجلة مرسومة SVG عشان تظهر وتلف على أي متصفح وأي موبايل
      let wedges = "", labels = "";
      for (let i = 0; i < N; i++) {
        const a0 = i * stepDeg, a1 = (i + 1) * stepDeg;
        const [x0, y0] = pt(a0, R), [x1, y1] = pt(a1, R);
        wedges += `<path d="M${C},${C} L${x0},${y0} A${R},${R} 0 0 1 ${x1},${y1} Z" fill="${colors[i]}" stroke="#fff" stroke-width="2"/>`;
        const am = a0 + stepDeg / 2, [tx, ty] = pt(am, R * 0.62);
        labels += `<text x="${tx}" y="${ty}" fill="#fff" font-size="13" font-weight="700" text-anchor="middle" dominant-baseline="middle" transform="rotate(${am} ${tx} ${ty})">${prizes[i]}</text>`;
      }
      el.innerHTML = `<div class="wheelWrap"><div class="wheelPin"></div>
        <svg id="wheelSvg" viewBox="0 0 300 300" width="280" height="280" role="img" aria-label="عجلة الحظ">
          <g id="wheelG">${wedges}${labels}<circle cx="${C}" cy="${C}" r="16" fill="#0f3b4d" stroke="#fff" stroke-width="3"/></g>
        </svg></div>
        <div class="btnrow" style="justify-content:center"><button id="spin">لف العجلة</button></div>
        <p class="note center" id="wheelMsg"></p>`;
      const g = el.querySelector("#wheelG"), btn = el.querySelector("#spin"), out = el.querySelector("#wheelMsg");
      let deg = 0, spinning = false;
      const svg = el.querySelector("#wheelSvg");
      const spin = () => {
        if (spinning) return;
        spinning = true;
        btn.disabled = true;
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
      // الضغط على العجلة نفسها بيلفها كمان، مش الزر بس
      if (svg) svg.onclick = spin;
    }
  },
  puzzle: {
    title: "البازل",
    hint: "حرّك المربعات لحد ما ترتّب الأرقام 1 إلى 8.",
    draw(el, done) {
      const NEI = [[0,1],[1,2],[3,4],[4,5],[6,7],[7,8],[0,3],[1,4],[2,5],[3,6],[4,7],[5,8]];
      const nb = (i) => NEI.filter(p => p.includes(i)).map(p => (p[0] === i ? p[1] : p[0]));
      let tiles = [1,2,3,4,5,6,7,8,0];
      let blank = 8;
      for (let k = 0; k < 80; k++) {
        const opts = nb(blank);
        const t = opts[Math.floor(Math.random() * opts.length)];
        const tmp = tiles[t]; tiles[t] = tiles[blank]; tiles[blank] = tmp; blank = t;
      }
      el.innerHTML = '<div class="grid3" id="pgrid"></div><p class="note center" id="pmsg">حرّك المربع اللي جنب الفراغ.</p>';
      const draw = () => {
        el.querySelector("#pgrid").innerHTML = tiles.map((t, i) => `<div class="tile ${t ? "" : "empty"}" data-i="${i}">${t ? t : ""}</div>`).join("");
        el.querySelectorAll(".tile").forEach(x => x.onclick = () => move(Number(x.dataset.i)));
      };
      const move = (i) => {
        const b = tiles.indexOf(0);
        if (!nb(b).includes(i)) return;
        const tmp = tiles[i]; tiles[i] = tiles[b]; tiles[b] = tmp;
        draw();
        if (tiles.join() === "1,2,3,4,5,6,7,8,0") {
          el.querySelector("#pmsg").textContent = "خلصتها! بازل كامل 🎉";
          done && done();
        }
      };
      draw();
    }
  },
  memory: {
    title: "لعبة الذاكرة",
    hint: "اقلّب الكروت ولاقي الأزواج المتشابهة.",
    draw(el, done) {
      const icons = ["⛪","🐑","📖","🕊️"];
      let deck = [...icons, ...icons].sort(() => Math.random() - 0.5);
      let open = [], donePairs = 0, lock = false;
      el.innerHTML = '<div class="cards" id="mcards"></div><p class="note center" id="mmsg">لاقي ٤ أزواج.</p>';
      const render = () => {
        el.querySelector("#mcards").innerHTML = deck.map((c, i) => `<div class="fcard ${c === "" ? "done" : ""}" data-i="${i}">${c === "" ? "✓" : (open.includes(i) ? c : "؟")}</div>`).join("");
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
            if (donePairs === 4) { el.querySelector("#mmsg").textContent = "كل الأزواج خلصت 🎉"; done && done(); }
          } else {
            setTimeout(() => { open = []; lock = false; render(); }, 700);
          }
        }
      };
      render();
    }
  },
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
          el.querySelector("#omsg").textContent = ok ? "ترتيب صح كامل 🎉" : "قربت! جرّب تاني من الأول.";
          if (ok) done && done();
          if (!ok) setTimeout(() => { picked = []; render(); el.querySelector("#omsg").textContent = "اختار الحدث الأول."; }, 1200);
        }
      };
      render();
    }
  }
};
