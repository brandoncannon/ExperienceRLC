// Message Notes: fill-in blanks, personal notes, sharing, pictures to share, wallpapers, the weekly
// challenge and "Dark mode". Everything a person types stays on their own device.
(function () {
  const root = document.querySelector(".notes");
  if (!root) return;
  const $ = (sel, el = root) => el.querySelector(sel);
  const $$ = (sel, el = root) => [...el.querySelectorAll(sel)];
  const KEY = `rlc-notes-${root.dataset.date}`;

  // Storage can be unavailable (private browsing); everything still works without it.
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  };
  let saved = {};
  try { saved = JSON.parse(store.get(KEY) || "{}"); } catch (e) {}
  saved.blanks = saved.blanks || {};
  saved.notes = saved.notes || {};
  saved.days = saved.days || {};
  // Each save also keeps the week's title and points (with this person's answers
  // filled in), so the My Notes page (/notes/mine/) can show every week at once.
  const snapshot = () => {
    try {
      const part = root.querySelector(".n-part");
      saved.meta = { title: root.dataset.title, series: root.dataset.series, part: part ? part.textContent.trim() : "" };
      saved.points = $$(".n-point").map((pt) => textOf($(".n-title", pt)));
    } catch (e) {}
  };
  const save = () => { snapshot(); store.set(KEY, JSON.stringify(saved)); };

  // Small message that fades away.
  const toast = document.createElement("div");
  toast.className = "n-toast";
  toast.setAttribute("role", "status");
  document.body.appendChild(toast);
  let toastTimer;
  const say = (msg) => {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
  };

  const copy = (text) =>
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).catch(() => {
      const t = document.createElement("textarea");
      t.value = text; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
      document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); } finally { t.remove(); }
    });

  // ---- Fill-in blanks ----
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const blanks = $$(".blank").map((span, i) => {
    const input = $("input", span);
    input.id = `blank-${i}`;
    input.value = saved.blanks[i] || "";
    return { span, input, answer: span.dataset.answer, i };
  });
  const isRight = (b) => norm(b.input.value) === norm(b.answer);
  const filledEl = $("[data-filled]");
  const update = (b, celebrate) => {
    const right = isRight(b);
    const was = b.span.classList.contains("right");
    b.span.classList.toggle("right", right);
    if (right && celebrate && !was) {
      b.span.classList.remove("pop"); void b.span.offsetWidth; b.span.classList.add("pop");
    }
    const n = blanks.filter(isRight).length;
    if (filledEl) filledEl.textContent = n;
    root.classList.toggle("all-filled", blanks.length > 0 && n === blanks.length);
  };
  blanks.forEach((b) => {
    update(b, false);
    b.input.addEventListener("input", () => {
      b.span.classList.remove("revealed");
      saved.blanks[b.i] = b.input.value; save();
      update(b, true);
    });
    // Enter jumps to the next blank, like a form.
    b.input.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      const next = blanks[b.i + 1];
      if (next) next.input.focus(); else b.input.blur();
    });
  });

  // "Show answers" for anyone who fell behind; press again to take back the ones it filled.
  const revealBtn = $("[data-reveal]");
  if (revealBtn) revealBtn.addEventListener("click", () => {
    const on = revealBtn.getAttribute("aria-pressed") !== "true";
    revealBtn.setAttribute("aria-pressed", String(on));
    const lbl = revealBtn.querySelector("[data-reveal-label]");
    if (lbl) lbl.textContent = on ? "Hide answers" : "Show answers";
    blanks.forEach((b) => {
      if (on && !isRight(b)) { b.input.value = b.answer; b.span.classList.add("revealed"); }
      else if (!on && b.span.classList.contains("revealed")) { b.input.value = ""; b.span.classList.remove("revealed"); }
      saved.blanks[b.i] = b.input.value;
      update(b, false);
    });
    save();
  });

  // ---- Text size and Dark mode (remembered for every message) ----
  const sizes = ["", "n-size-lg", "n-size-xl"];
  let size = Math.max(0, sizes.indexOf(store.get("rlc-notes-size") || ""));
  const applySize = () => { sizes.forEach((c) => c && root.classList.remove(c)); if (sizes[size]) root.classList.add(sizes[size]); };
  applySize();
  const sizeBtn = $("[data-textsize]");
  if (sizeBtn) sizeBtn.addEventListener("click", () => {
    size = (size + 1) % sizes.length; applySize(); store.set("rlc-notes-size", sizes[size]);
    say(["Regular text", "Larger text", "Largest text"][size]);
  });

  const html = document.documentElement;
  const lightsBtn = $("[data-lights]");
  const setLights = (on) => {
    html.classList.toggle("lights-down", on);
    if (lightsBtn) lightsBtn.setAttribute("aria-pressed", String(on));
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = on ? "#0b1a28" : "#153c5d";
  };
  setLights(store.get("rlc-notes-lights") === "1");
  if (lightsBtn) lightsBtn.addEventListener("click", () => {
    const on = !html.classList.contains("lights-down");
    setLights(on); store.set("rlc-notes-lights", on ? "1" : "0");
  });

  // ---- My own notes under each point ----
  // The box grows as you write.
  const grow = (ta) => { ta.style.height = "auto"; ta.style.height = ta.scrollHeight + 2 + "px"; };
  $$(".n-note-input").forEach((ta) => {
    const id = ta.dataset.note;
    if (saved.notes[id]) ta.value = saved.notes[id];
    if (ta.value) grow(ta);
    ta.addEventListener("input", () => { saved.notes[id] = ta.value; save(); grow(ta); });
  });

  // ---- Open blanks ("I will make it real by ..."): your own words, no right answer ----
  saved.open = saved.open || {};
  const growLine = (ta) => { ta.style.height = "auto"; ta.style.height = ta.scrollHeight + 3 + "px"; };
  $$(".n-open-input").forEach((ta, i) => {
    ta.value = saved.open[i] || "";
    if (ta.value) growLine(ta);
    ta.addEventListener("input", () => { saved.open[i] = ta.value; save(); growLine(ta); });
    ta.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); ta.blur(); } });
  });
  window.addEventListener("resize", () => $$(".n-open-input").forEach((ta) => ta.value && growLine(ta)));

  // ---- Weekly challenge ----
  const days = $$(".n-day input");
  const streak = $(".n-streak");
  const showStreak = () => {
    const n = days.filter((d) => d.checked).length;
    if (!streak) return;
    streak.textContent = n === 0 ? "" : n === 7 ? "All seven days. Well done!" : `${n} of 7 days so far. Keep going!`;
  };
  days.forEach((d) => {
    d.checked = !!saved.days[d.dataset.day];
    d.addEventListener("change", () => { saved.days[d.dataset.day] = d.checked; save(); showStreak(); });
  });
  showStreak();

  // ---- Sharing a quote ----
  const credit = () => `${root.dataset.speaker ? root.dataset.speaker + ", " : ""}Real Life Church`;
  const quoteOf = (btn) => {
    const box = btn.closest("[data-quote]");
    // The Big Idea shares with the reader's blanks filled in as the answers.
    return box ? box.dataset.quote : "";
  };
  $$("[data-share-quote]").forEach((btn) => btn.addEventListener("click", () => {
    const text = `“${quoteOf(btn)}”\n— ${credit()}`;
    const url = location.href.split("#")[0];
    if (navigator.share) {
      navigator.share({ text, url }).catch(() => {});
    } else {
      copy(`${text}\n${url}`).then(() => say("Quote copied. Paste it anywhere."));
    }
  }));

  // ---- Phone wallpaper from a quote ----
  const dialog = $(".n-wall");
  const wallImg = dialog && $("img", dialog);
  const wrap = (ctx, text, max) => {
    const words = text.split(/\s+/); const lines = []; let line = "";
    words.forEach((w) => {
      const t = line ? line + " " + w : w;
      if (ctx.measureText(t).width > max && line) { lines.push(line); line = w; } else line = t;
    });
    if (line) lines.push(line);
    return lines;
  };
  // story: 1080×1920 for Instagram Stories, text centered. Otherwise a phone lock screen,
  // with the top third left clear for the clock.
  // Uses the series colors and graphic when the message has them.
  const css = getComputedStyle(root);
  const seriesBg = css.getPropertyValue("--s-bg").trim();
  const seriesFg = css.getPropertyValue("--s-fg").trim();
  const makeImage = (quote, story, noArt) => {
    const W = story ? 1080 : 1170, H = story ? 1920 : 2532, c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d");
    const ink = seriesFg || "#ffffff", soft = seriesFg || "#cfe6ea", accent = seriesFg || "#9ecbd1";
    const pad = 120;
    const art = !noArt && document.querySelector(".n-art");
    if (seriesBg) {
      ctx.fillStyle = seriesBg; ctx.fillRect(0, 0, W, H);
      // The graphic goes under the shading so its background blends in.
      if (art && art.complete && art.naturalWidth) {
        const aw = W - pad * 2, ah = aw * art.naturalHeight / art.naturalWidth;
        ctx.drawImage(art, pad, story ? 190 : H - 330 - ah, aw, ah);
      }
      const shade = ctx.createLinearGradient(0, 0, 0, H);
      shade.addColorStop(0, "rgba(255,255,255,.05)"); shade.addColorStop(1, "rgba(0,0,0,.28)");
      ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H);
    } else {
      const g = ctx.createLinearGradient(0, 0, W * 0.4, H);
      g.addColorStop(0, "#1d4a70"); g.addColorStop(1, "#0b1f31");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      // Soft aqua glow, like stage light.
      const glow = ctx.createRadialGradient(W * 0.85, H * 0.18, 10, W * 0.85, H * 0.18, W * 0.9);
      glow.addColorStop(0, "rgba(158,203,209,.35)"); glow.addColorStop(1, "rgba(158,203,209,0)");
      ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    }
    let fs = 104;
    ctx.font = `700 ${fs}px Figtree, system-ui, sans-serif`;
    let lines = wrap(ctx, quote, W - pad * 2);
    while (lines.length > 7 && fs > 64) { fs -= 8; ctx.font = `700 ${fs}px Figtree, system-ui, sans-serif`; lines = wrap(ctx, quote, W - pad * 2); }
    const lh = fs * 1.18;
    let y = story ? (H - lines.length * lh) / 2 + fs * 0.5 : H * 0.44;
    ctx.fillStyle = accent; ctx.fillRect(pad, y - fs - 70, 96, 10);
    ctx.fillStyle = ink; ctx.textBaseline = "alphabetic";
    lines.forEach((l) => { ctx.fillText(l, pad, y); y += lh; });
    ctx.font = "600 44px Figtree, system-ui, sans-serif";
    ctx.fillStyle = soft;
    ctx.fillText(`${root.dataset.series} · ${root.dataset.title}`, pad, y + 60);
    ctx.font = "500 40px Figtree, system-ui, sans-serif";
    ctx.globalAlpha = 0.65; ctx.fillStyle = ink;
    ctx.fillText("experiencerlc.com", pad, H - (story ? 160 : 200));
    ctx.globalAlpha = 1;
    try {
      return c.toDataURL("image/png");
    } catch (e) {
      // The browser can refuse to export a picture that includes the graphic; leave it out.
      return noArt ? "" : makeImage(quote, story, true);
    }
  };
  // For a picture of a point ("card"), the dialog is a preview: look first, then Share or Save.
  let wallFile = null, wallOpener = null;
  const showImage = (url, alt, insta, file, opener) => {
    if (!dialog) return;
    const card = insta === "card";
    wallOpener = opener || null;
    wallFile = card && file && navigator.canShare && navigator.canShare({ files: [file] }) ? file : null;
    const shareBtn = $("[data-wall-share]", dialog), saveBtn = $("[data-wall-save]", dialog);
    if (shareBtn) shareBtn.hidden = !wallFile;
    saveBtn.textContent = card ? "Save picture" : "Save image";
    saveBtn.classList.toggle("btn-dark", !wallFile);
    saveBtn.classList.toggle("btn-outline", !!wallFile);
    dialog.setAttribute("aria-label", card ? "Picture to share" : insta ? "Instagram image" : "Phone wallpaper");
    wallImg.src = url;
    wallImg.alt = alt;
    $(".n-wall-tip", dialog).textContent = card
      ? (wallFile ? "Here\u2019s your picture. Tap Share to send or post it."
        : "Save the picture, or press and hold it to save it to your photos. Then share it anywhere.")
      : insta
      ? "Press and hold the image to save it to your photos. Then open Instagram and add it to your story or a post."
      : "Press and hold the image to save it, then set it as your lock screen.";
    $("[data-wall-insta]", dialog).hidden = insta !== true;
    dialog.dataset.kind = card ? "share" : "wallpaper";
    if (dialog.showModal) dialog.showModal(); else dialog.setAttribute("open", "");
  };
  $$("[data-wallpaper]").forEach((btn) => btn.addEventListener("click", () => {
    const q = `“${quoteOf(btn)}”`;
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => showImage(makeImage(q, false), `Wallpaper: ${q}`, false));
  }));

  // ---- Share on Instagram: a Story-sized image handed to the phone's share sheet ----
  const toFile = (url, name) => {
    const bin = atob(url.split(",")[1]);
    const bytes = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);
    return new File([bytes], name, { type: "image/png" });
  };
  $$("[data-instagram]").forEach((btn) => btn.addEventListener("click", () => {
    const q = `“${quoteOf(btn)}”`;
    // Made right away (no waiting) so the phone still counts this as a tap and allows sharing.
    const url = makeImage(q, true);
    const file = toFile(url, `rlc-${root.dataset.date}-story.png`);
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file] }).catch((e) => {
        if (!e || e.name !== "AbortError") showImage(url, `Instagram image: ${q}`, true);
      });
    } else {
      showImage(url, `Instagram image: ${q}`, true);
    }
  }));
  // ---- Share a point as a picture: the series graphic on top, the point under it ----
  // 1080×1350 (4:5), which Instagram and Facebook both show whole.
  const makeCard = (text, noArt) => {
    const W = 1080, H = 1350, pad = 84, c = document.createElement("canvas");
    c.width = W; c.height = H;
    const ctx = c.getContext("2d");
    const ink = seriesFg || "#ffffff";
    const font = (w, px) => `${w} ${px}px Figtree, system-ui, sans-serif`;
    let top = 150;
    if (seriesBg) {
      ctx.fillStyle = seriesBg; ctx.fillRect(0, 0, W, H);
    } else {
      const g = ctx.createLinearGradient(0, 0, W * 0.4, H);
      g.addColorStop(0, "#1d4a70"); g.addColorStop(1, "#0b1f31");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const glow = ctx.createRadialGradient(W * 0.85, H * 0.12, 10, W * 0.85, H * 0.12, W * 0.9);
      glow.addColorStop(0, "rgba(158,203,209,.35)"); glow.addColorStop(1, "rgba(158,203,209,0)");
      ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    }
    ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    // The whole series graphic across the top (a banner edge to edge, a logo with room around it).
    const banner = document.querySelector(".n-banner");
    const art = !noArt && (banner || document.querySelector(".n-art"));
    if (art && art.complete && art.naturalWidth) {
      const maxW = banner ? W : W - pad * 2;
      const k = Math.min(maxW / art.naturalWidth, 520 / art.naturalHeight);
      const aw = art.naturalWidth * k, ah = art.naturalHeight * k, ay = banner ? 56 : 110;
      ctx.drawImage(art, (W - aw) / 2, ay, aw, ah);
      top = ay + ah + 40;
    } else if (root.dataset.series) {
      // No graphic: the series name, the way the page header shows it.
      ctx.font = font(800, 40); ctx.fillStyle = seriesFg || "#9ecbd1";
      const name = root.dataset.series.toUpperCase().split("").join("\u200a");
      ctx.fillText(name, W / 2, 230);
      top = 300;
    }
    const bottom = H - 250, room = bottom - top;
    let fs = 96, lines, lh;
    do {
      fs -= 4; ctx.font = font(800, fs); lh = fs * 1.2;
      lines = wrap(ctx, text, W - pad * 2);
    } while (fs > 40 && lines.length * lh > room - 60);
    ctx.fillStyle = seriesFg || "#9ecbd1";
    let y = top + (room - lines.length * lh) / 2;
    ctx.globalAlpha = 0.6; ctx.fillRect(W / 2 - 48, y - 34, 96, 8); ctx.globalAlpha = 1;
    y += fs * 0.95 + 20;
    ctx.fillStyle = ink;
    lines.forEach((l) => { ctx.fillText(l, W / 2, y); y += lh; });
    ctx.font = font(600, 36); ctx.globalAlpha = 0.85;
    let credit = `${root.dataset.series} \u00b7 ${root.dataset.title}`;
    if (ctx.measureText(credit).width > W - pad * 2) credit = root.dataset.title;
    ctx.fillText(credit, W / 2, H - 138);
    ctx.font = font(500, 32); ctx.globalAlpha = 0.65;
    ctx.fillText("Real Life Church \u00b7 experiencerlc.com", W / 2, H - 84);
    ctx.globalAlpha = 1;
    try {
      return c.toDataURL("image/png");
    } catch (e) {
      return noArt ? "" : makeCard(text, true);
    }
  };
  $$("[data-share-card]").forEach((btn) => btn.addEventListener("click", () => {
    const text = btn.dataset.shareCard;
    const url = makeCard(text);
    if (!url) return;
    // Show the picture first; Share and Save are in the preview.
    showImage(url, `Picture to share: ${text}`, "card", toFile(url, `rlc-${root.dataset.date}-share.png`), btn);
  }));
  if (dialog) {
    const wallShare = $("[data-wall-share]", dialog);
    if (wallShare) wallShare.addEventListener("click", () => {
      if (!wallFile) return;
      navigator.share({ files: [wallFile] })
        .then(() => { if (dialog.close) dialog.close(); })
        .catch((e) => { if (!e || e.name !== "AbortError") say("Sharing didn\u2019t work here. Use Save picture."); });
    });
    // Closing (button, Escape or a tap outside) puts focus back on the button that opened it.
    dialog.addEventListener("close", () => { if (wallOpener) { wallOpener.focus(); wallOpener = null; } });
    $("[data-wall-close]", dialog).addEventListener("click", () => dialog.close ? dialog.close() : dialog.removeAttribute("open"));
    dialog.addEventListener("click", (e) => { if (e.target === dialog && dialog.close) dialog.close(); });
    $("[data-wall-save]", dialog).addEventListener("click", () => {
      const a = document.createElement("a");
      a.href = wallImg.src; a.download = `rlc-${root.dataset.date}-${dialog.dataset.kind || "wallpaper"}.png`;
      document.body.appendChild(a); a.click(); a.remove();
    });
  }

  // ---- Email or copy my notes ----
  const textOf = (el) => {
    if (!el) return "";
    const c = el.cloneNode(true);
    $$("input.blank-input", c).forEach((inp, k) => {
      const live = $$("input.blank-input", el)[k];
      inp.replaceWith(live && live.value.trim() ? live.value.trim().toUpperCase() : "_____");
    });
    $$("textarea.n-open-input", c).forEach((ta, k) => {
      const live = $$("textarea.n-open-input", el)[k];
      ta.replaceWith(live && live.value.trim() ? live.value.trim() : "_____");
    });
    $$("sup", c).forEach((s) => s.replaceWith(""));
    $$(".n-vtag", c).forEach((s) => s.replaceWith(`(${s.textContent}) `));
    return c.textContent.replace(/\s+/g, " ").trim();
  };
  const compose = () => {
    const meta = $(".n-meta");
    const out = [`${root.dataset.title} \u2014 ${root.dataset.series}`, meta ? meta.textContent.trim() : "", ""];
    $$("[data-keep], .n-point h2, .n-note-input").forEach((el) => {
      const point = el.closest(".n-point");
      const indent = point ? "   " : "";
      if (el.matches(".n-note-input")) {
        if (el.value.trim()) out.push(`${indent}MY NOTES: ${el.value.trim()}`);
      } else if (el.matches(".n-point h2")) {
        out.push("", `${point.dataset.point}. ${textOf($(".n-title", el))}`);
      } else if (el.matches(".n-ref")) {
        out.push(`${indent}(${$("a", el).textContent})`);
      } else {
        out.push(`${indent}${textOf(el)}`);
      }
    });
    const qs = $$(".n-questions li");
    if (qs.length) {
      const title = $("#talk summary > span");
      out.push("", (title ? title.lastChild.textContent : "Questions").toUpperCase());
      qs.forEach((q, k) => out.push(`${k + 1}. ${textOf(q)}`));
    }
    out.push("", `Notes online: ${location.href.split("#")[0]}`);
    return out.join("\n");
  };
  const status = $(".n-status");
  const subject = `My notes: ${root.dataset.title}`;
  const sendBtn = $("[data-send-notes]");
  if (sendBtn) sendBtn.addEventListener("click", () => {
    const text = compose();
    // Phones: the share sheet (Mail, Messages, Notes...). Computers: the email app.
    if (navigator.share) {
      navigator.share({ title: subject, text })
        .then(() => { status.textContent = "Sent."; })
        .catch((e) => {
          if (e && e.name === "AbortError") return;
          copy(text).then(() => { status.textContent = "Sharing isn't available here, so your notes were copied. Paste them into an email, a text or Notes."; });
        });
    } else {
      status.textContent = "Opening your email app\u2026 If nothing opens, use Copy.";
      location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
    }
  });
  const copyBtn = $("[data-copy-notes]");
  if (copyBtn) copyBtn.addEventListener("click", () => copy(compose()).then(() => { status.textContent = "Copied. Paste it into an email, a text or your Notes app."; }));

  // ---- My next step: remembers the choice on this phone, and counts which
  // steps people tap (shows in GoatCounter as "next-step/...", no names). ----
  const count = (path, title) => {
    try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path, title, event: true }); } catch (e) {}
  };
  const chosen = $("[data-step-chosen]");
  const showChosen = (title) => {
    if (!chosen || !title) return;
    chosen.textContent = "Your step this week: " + title + ". You've got this!";
    chosen.hidden = false;
    $$("[data-step]").forEach((a) => a.classList.toggle("picked", a.querySelector("strong").textContent === title));
  };
  showChosen(saved.step);
  $$("[data-step]").forEach((a) => a.addEventListener("click", () => {
    const title = a.querySelector("strong").textContent;
    saved.step = title; save(); showChosen(title);
    count("next-step/" + a.dataset.step, "Next step: " + title + " (" + root.dataset.date + ")");
  }));

  // ---- Ask a question: copy the message title to paste into the form ----
  const ask = $("[data-ask]");
  if (ask) ask.addEventListener("click", () => {
    const what = 'Question about "' + root.dataset.title + '" (' + root.dataset.date + ")";
    copy(what).then(() => say("Message title copied. Paste it into your question."), () => {});
    count("ask-a-question", "Ask a question (" + root.dataset.date + ")");
  });
})();
