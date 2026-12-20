// أربع ألعاب، كل درس ليه لعبة. كل لعبة بتشتغل جوه #gameArea وبترجّع رسالة صغيرة.
window.SS_GAMES = {
  wheel: {
    title: "عجلة الحظ",
    hint: "لف العجلة وخذ جائزتك.",
    draw(el, done) {
      const prizes = ["وسام ذهبي", "نجمة", "كتاب", "حلوى", "وسام فضي", "شوكولاتة", "قلم", "هدية صغيرة"];
      const colors = ["#0f8a7e","#f0a500","#0f3b4d","#e06b2d","#1a8f4c","#7b4bb7","#0f8a7e","#c0392b"];
      el.innerHTML = '<div class="wheelPin"></div><div class="wheel" id="wheel"></div><div class="btnrow" style="justify-content:center"><button id="spin">لف العجلة</button></div><p class="note center" id="wheelMsg"></p>';
      const w = el.querySelector("#wheel");
      w.style.background = `conic-gradient(${colors.map((c, i) => `${c} ${i * 45}deg ${(i + 1) * 45}deg`).join(",")})`;
      w.innerHTML = prizes.map((p, i) => `<div class="seg" style="transform:rotate(${i * 45 + 22}deg) translateY(-95px)">${p}</div>`).join("");
      let deg = 0, spinning = false;
      el.querySelector("#spin").onclick = () => {
        if (spinning) return;
        spinning = true;
        const pick = Math.floor(Math.random() * prizes.length);
        deg += 360 * 4 + (360 - (pick * 45 + 22));
        w.style.transform = `rotate(${deg}deg)`;
        el.querySelector("#wheelMsg").textContent = "بتلف…";
        setTimeout(() => {
          el.querySelector("#wheelMsg").textContent = "مبروك! كسبت: " + prizes[pick];
          spinning = false;
          done && done();
        }, 3300);
      };
    }
  },
  puzzle: {
    title: "البازل",
    hint: "حرّك المربعات لحد ما ترتّب الأرقام 1 إلى 8.",
    draw(el, done) {
      let tiles = [1,2,3,4,5,6,7,8,0];
      // خلط بسيط بخطوات قانونية
      let blank = 8;
      for (let i = 0; i < 60; i++) {
        const nb = [[1,-3],[ -1,3]].flat().filter(d => { const t = blank + d; return t >= 0 && t < 9 && Math.abs((t % 3) - (blank % 3)) <= 1; });
        const t = nb[Math.floor(Math.random() * nb.length)];
        [tiles[blank], tiles[t]] = [tiles[t], tiles[blank]];
        blank = t;
      }
      el.innerHTML = '<div class="grid3" id="pgrid"></div><p class="note center" id="pmsg">حرّك المربع اللي جنب الفراغ.</p>';
      const draw = () => {
        el.querySelector("#pgrid").innerHTML = tiles.map((t, i) => t ? `<div class="tile" data-i="${i}">${t}</div>` : `<div class="tile empty" data-i="${i}"></div>`).join("");
        el.querySelectorAll(".tile").forEach(x => x.onclick = () => move(Number(x.dataset.i)));
      };
      const move = (i) => {
        const b = tiles.indexOf(0);
        const ok = (Math.abs(i - b) === 1 && Math.floor(i / 3) === Math.floor(b / 3)) || Math.abs(i - b) === 3;
        if (!ok) return;
        [tiles[i], tiles[b]] = [tiles[b], tiles[i]];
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
