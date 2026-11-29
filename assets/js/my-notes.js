// My Notes (/notes/mine/): everything this person has typed in the Message Notes,
// from every week, read from their own phone. Nothing is sent anywhere.
(function () {
  const box = document.querySelector("[data-my-notes]");
  if (!box) return;
  const $ = (sel, el = box) => el.querySelector(sel);

  let index = [];
  try { index = JSON.parse(document.getElementById("notes-index").textContent); } catch (e) {}
  const byDate = {};
  index.forEach((m) => { byDate[m.date] = m; });

  // Every week saved on this phone (each notes page saves under "rlc-notes-<date>").
  const weeks = [];
  try {
    for (let k = 0; k < localStorage.length; k++) {
      const key = localStorage.key(k);
      const m = /^rlc-notes-(\d{4}-\d{2}-\d{2})$/.exec(key || "");
      if (!m) continue;
      let saved = {};
      try { saved = JSON.parse(localStorage.getItem(key) || "{}"); } catch (e) { continue; }
      weeks.push({ date: m[1], saved });
    }
  } catch (e) {}

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const pretty = (d) => new Date(d + "T12:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

  // Turn one saved week into what to show. Weeks with nothing typed are skipped.
  const entries = weeks.map(({ date, saved }) => {
    const info = byDate[date] || {};
    const meta = saved.meta || {};
    const notes = saved.notes || {};
    const filled = Object.values(saved.blanks || {}).filter((v) => v && String(v).trim()).length;
    const days = Object.values(saved.days || {}).filter(Boolean).length;
    const titles = (saved.points && saved.points.length ? saved.points : info.points) || [];
    const points = titles.map((t, k) => ({ n: k + 1, title: t, note: (notes[String(k + 1)] || "").trim() }));
    const hasWriting = Object.values(notes).some((v) => v && String(v).trim());
    if (!hasWriting && !filled && !days && !saved.step) return null;
    return {
      date,
      title: meta.title || info.title || "Message Notes",
      series: meta.series || info.series || "",
      part: meta.part || info.part || "",
      intro: (notes.intro || "").trim(),
      points, filled, days, step: saved.step || "",
      hasSnapshot: !!(saved.points && saved.points.length),
    };
  }).filter(Boolean).sort((a, b) => (a.date < b.date ? 1 : -1));

  const list = $("[data-mine-list]");
  if (!entries.length) {
    $("[data-mine-empty]").hidden = false;
    return;
  }
  $(".n-mine-tools").hidden = false;

  // Group by series, newest first.
  let html = "";
  let series = null;
  entries.forEach((e) => {
    if (e.series !== series) {
      series = e.series;
      html += `<h2 class="n-mine-series">${esc(series || "Messages")}</h2>`;
    }
    const pts = e.points
      .filter((p) => p.note || e.hasSnapshot)
      .map((p) => `<li><p class="n-mine-point">${p.n}. ${esc(p.title)}</p>${p.note ? `<p class="n-mine-note">${esc(p.note)}</p>` : ""}</li>`)
      .join("");
    const extras = [
      e.step ? `<p class="n-mine-step"><b>My next step:</b> ${esc(e.step)}</p>` : "",
      e.days ? `<p class="n-muted">This Week challenge: ${e.days} of 7 days checked off</p>` : "",
      !e.hasSnapshot && e.filled ? `<p class="n-muted">${e.filled} blank${e.filled === 1 ? "" : "s"} filled in. Open the notes to see them.</p>` : "",
    ].join("");
    html += `<article class="n-panel n-mine-week">
      <p class="n-label">${esc(pretty(e.date))}${e.part ? " · " + esc(e.part) : ""}</p>
      <h3 class="n-panel-title">${esc(e.title)}</h3>
      ${e.intro ? `<p class="n-mine-note">${esc(e.intro)}</p>` : ""}
      ${pts ? `<ol class="n-mine-points">${pts}</ol>` : ""}
      ${extras}
      <a class="n-mine-open" href="../${e.date}/">Open these notes &rarr;</a>
    </article>`;
  });
  list.innerHTML = html;

  // ---- Send or copy everything ----
  const compose = () => {
    const out = ["My Message Notes — Real Life Church", ""];
    entries.forEach((e) => {
      out.push(`${e.title}${e.series ? " — " + e.series : ""} (${pretty(e.date)})`);
      if (e.intro) out.push(`   MY NOTES: ${e.intro}`);
      e.points.forEach((p) => {
        if (!p.note && !e.hasSnapshot) return;
        out.push(`${p.n}. ${p.title}`);
        if (p.note) out.push(`   MY NOTES: ${p.note}`);
      });
      if (e.step) out.push(`My next step: ${e.step}`);
      out.push("");
    });
    out.push(`Notes online: ${location.origin}/notes/`);
    return out.join("\n");
  };
  const status = $(".n-status");
  const copy = (text) =>
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).catch(() => {
      const t = document.createElement("textarea");
      t.value = text; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
      document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); } finally { document.body.removeChild(t); }
    });
  $("[data-copy-all]").addEventListener("click", () => {
    copy(compose()).then(() => { status.textContent = "Copied. Paste them into Notes, an email or a text."; });
  });
  $("[data-send-all]").addEventListener("click", () => {
    const text = compose();
    const subject = "My Message Notes";
    if (navigator.share) {
      navigator.share({ title: subject, text })
        .then(() => { status.textContent = "Sent."; })
        .catch((e) => {
          if (e && e.name === "AbortError") return;
          copy(text).then(() => { status.textContent = "Sharing isn't available here, so your notes were copied."; });
        });
    } else {
      status.textContent = "Opening your email app… If nothing opens, use Copy.";
      location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    }
  });
})();
