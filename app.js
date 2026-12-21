(function () {
  const C = window.CONFIG;
  const $ = (id) => document.getElementById(id);
  const MESES = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- Datos ----------
  const target = new Date(C.fecha);
  $("fechaLarga").textContent = `${target.getDate()} de ${MESES[target.getMonth()]} de ${target.getFullYear()}`;
  $("mapsBtn").href = C.maps;
  $("hotelBtn").href = C.hotel;
  $("hoCodigoTxt").textContent = C.codigoHotel;
  $("reAliasTxt").textContent = C.alias;

  // ---------- Copiar ----------
  function bindCopy(btnId, txt) {
    const btn = $(btnId), hint = btn.querySelector("i");
    btn.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(txt); hint.textContent = "¡Copiado!"; }
      catch { hint.textContent = "Copialo a mano"; }
      setTimeout(() => (hint.textContent = "Copiar"), 1800);
    });
  }
  bindCopy("hoCodigo", C.codigoHotel);
  bindCopy("reAlias", C.alias);

  // ---------- Cuenta regresiva ----------
  const cd = { d: $("cd-d"), h: $("cd-h"), m: $("cd-m"), s: $("cd-s") };
  function setCd(el, val) {
    if (el.textContent === val) return;
    el.textContent = val;
    el.classList.remove("tick"); void el.offsetWidth; el.classList.add("tick");
  }
  function tick() {
    let diff = Math.max(0, target - new Date());
    const d = Math.floor(diff / 864e5); diff -= d * 864e5;
    const h = Math.floor(diff / 36e5);  diff -= h * 36e5;
    const m = Math.floor(diff / 6e4);   diff -= m * 6e4;
    const s = Math.floor(diff / 1e3);
    setCd(cd.d, String(d)); setCd(cd.h, String(h));
    setCd(cd.m, String(m).padStart(2, "0")); setCd(cd.s, String(s).padStart(2, "0"));
  }
  tick(); setInterval(tick, 1000);

  // ---------- Música ----------
  const audio = $("audio"), musicFab = $("musicFab");
  function setPlaying(on) { document.body.classList.toggle("playing", on); }
  function play() { return audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false)); }
  function pause() { audio.pause(); setPlaying(false); }
  const toggle = () => (audio.paused ? play() : pause());

  musicFab.addEventListener("click", toggle);
  // "Toca para comenzar": arranca la música y baja a la siguiente sección
  $("startBtn").addEventListener("click", (e) => {
    e.preventDefault();
    if (audio.paused) play();
    $("fecha").scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  });

  // ---------- Botones flotantes ----------
  const toTop = $("toTop");
  toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }));
  function onScroll() {
    const y = window.scrollY;
    toTop.classList.toggle("show", y > 500);
    musicFab.classList.toggle("show", y > window.innerHeight * 0.5);
  }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // ---------- Animaciones de entrada ----------
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.style.setProperty("--d", (e.target.dataset.delay || 0) + "ms");
      e.target.classList.add("in");
      io.unobserve(e.target);
    });
  }, { threshold: 0.15 });
  document.querySelectorAll("[data-anim]").forEach(el => io.observe(el));

  // ---------- Destellos ----------
  if (!reduce) {
    const box = $("sparkles");
    for (let i = 0; i < 16; i++) {
      const s = document.createElement("i"), size = 8 + Math.random() * 14;
      s.style.cssText = `left:${Math.random() * 100}%;width:${size}px;height:${size}px;animation-duration:${14 + Math.random() * 16}s;animation-delay:${-Math.random() * 20}s`;
      box.appendChild(s);
    }
  }

  // ---------- Carrusel ----------
  const slides = [...document.querySelectorAll(".slide")];
  const dotsBox = $("dots"), car = $("carousel");
  const n = slides.length;
  let cur = 0, timer;
  slides.forEach((_, i) => {
    const b = document.createElement("button");
    b.setAttribute("aria-label", "Foto " + (i + 1));
    b.addEventListener("click", () => { go(i); restart(); });
    dotsBox.appendChild(b);
  });
  function render() {
    slides.forEach((s, i) => {
      let off = i - cur;
      if (off > n / 2) off -= n;
      if (off < -n / 2) off += n;
      s.dataset.pos = Math.abs(off) <= 2 ? off : "hide";
    });
    [...dotsBox.children].forEach((d, i) => d.classList.toggle("on", i === cur));
  }
  function go(i) { cur = (i + n) % n; render(); }
  function restart() { clearInterval(timer); if (!reduce) timer = setInterval(() => go(cur + 1), 4200); }
  $("prev").addEventListener("click", () => { go(cur - 1); restart(); });
  $("next").addEventListener("click", () => { go(cur + 1); restart(); });
  slides.forEach((s, i) => s.addEventListener("click", () => { go(i); restart(); }));
  car.addEventListener("mouseenter", () => clearInterval(timer));
  car.addEventListener("mouseleave", restart);
  // swipe
  let x0 = null;
  car.addEventListener("pointerdown", e => { x0 = e.clientX; });
  car.addEventListener("pointerup", e => {
    if (x0 === null) return;
    const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) { go(cur + (dx < 0 ? 1 : -1)); restart(); }
  });
  render(); restart();

  // ---------- Formulario ----------
  const form = $("rsvp"), msg = $("formMsg");
  const ageToggle = $("ageToggle"), kidExtra = $("kidExtra");

  // deslizable niño/adulto: mueve el selector y muestra (o esconde) la pregunta de transporte
  function syncAge() {
    const v = form.elements.edad.value;
    ageToggle.dataset.value = v;
    const kid = v === "nino";
    kidExtra.classList.toggle("open", kid);
    kidExtra.setAttribute("aria-hidden", String(!kid));
    kidExtra.querySelectorAll("input").forEach(i => (i.disabled = !kid));
    if (!kid) kidExtra.querySelectorAll("input").forEach(i => (i.checked = false));
  }
  form.querySelectorAll('input[name="edad"]').forEach(i => i.addEventListener("change", syncAge));
  syncAge();

  // desplegable de dieta especial
  const dd = $("dietaDd"), ddBtn = $("dietaBtn"), ddList = $("dietaList"), ddVal = $("dietaVal"), ddText = $("dietaText");
  const ddItems = [...ddList.querySelectorAll("li")];
  const ddOpen = (on) => { dd.classList.toggle("open", on); ddBtn.setAttribute("aria-expanded", String(on)); };
  function ddPick(li) {
    ddVal.value = li.dataset.value; ddText.textContent = li.dataset.value;
    ddItems.forEach(x => x.setAttribute("aria-selected", String(x === li)));
    ddBtn.classList.remove("err"); ddOpen(false); ddBtn.focus();
  }
  ddBtn.addEventListener("click", () => ddOpen(!dd.classList.contains("open")));
  ddItems.forEach(li => li.addEventListener("click", () => ddPick(li)));
  document.addEventListener("click", (e) => { if (!dd.contains(e.target)) ddOpen(false); });
  dd.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { ddOpen(false); ddBtn.focus(); return; }
    if (!["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) return;
    if (!dd.classList.contains("open")) { if (e.key !== "Enter" && e.key !== " ") { e.preventDefault(); ddOpen(true); } return; }
    e.preventDefault();
    const cur = ddItems.findIndex(x => x.classList.contains("active"));
    if (e.key === "ArrowDown") { const n = ddItems[(cur + 1) % ddItems.length]; ddItems.forEach(x => x.classList.remove("active")); n.classList.add("active"); }
    else if (e.key === "ArrowUp") { const n = ddItems[(cur - 1 + ddItems.length) % ddItems.length]; ddItems.forEach(x => x.classList.remove("active")); n.classList.add("active"); }
    else if (cur >= 0) ddPick(ddItems[cur]);
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    let ok = !!data.asiste;
    form.querySelectorAll("[required]").forEach(i => {
      const bad = !i.value.trim();
      (i.type === "hidden" ? ddBtn : i).classList.toggle("err", bad); if (bad) ok = false;
    });
    const kid = data.edad === "nino";
    if (kid && !data.transporte) ok = false;
    if (!ok) { msg.textContent = kid && !data.transporte ? "Contanos si necesitás transporte." : "Completá los campos marcados con *"; return; }
    data.edad = kid ? "Niño" : "Adulto";
    if (!kid) delete data.transporte; else data.transporte = data.transporte === "si" ? "Sí, necesita transporte" : "No necesita transporte";

    const texto =
      `Hola! Soy ${data.nombre} ${data.apellido}.\n` +
      `${data.asiste === "si" ? "¡Ahí estaré!" : "No voy a poder asistir."}\n` +
      `Edad: ${data.edad}\n` +
      (data.transporte ? `Transporte: ${data.transporte}\n` : "") +
      `Dieta: ${data.dieta}\n` +
      (data.cancion ? `Canción: ${data.cancion}\n` : "") +
      (data.mensaje ? `Mensaje: ${data.mensaje}` : "");

    if (C.formspree) {
      try {
        const r = await fetch(C.formspree, { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" }, body: JSON.stringify(data) });
        if (!r.ok) throw 0;
        msg.textContent = "¡Gracias! Tu respuesta fue enviada ♡"; form.reset(); return;
      } catch { msg.textContent = "No se pudo enviar, probá de nuevo."; return; }
    }
    if (C.mail) {
      location.href = `mailto:${C.mail}?subject=${encodeURIComponent("Asistencia XV Sofi - " + data.nombre + " " + data.apellido)}&body=${encodeURIComponent(texto)}`;
      msg.textContent = "Se abrió tu programa de mail con la respuesta, ¡solo falta enviarla! ♡";
    } else if (C.whatsapp) {
      window.open(`https://wa.me/${C.whatsapp}?text=${encodeURIComponent(texto)}`, "_blank");
      msg.textContent = "Se abrió WhatsApp con tu respuesta, ¡solo falta enviarla! ♡";
    } else {
      msg.textContent = "Falta configurar dónde recibir las respuestas (config.js).";
    }
  });
})();
