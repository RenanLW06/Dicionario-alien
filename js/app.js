/* =========================================================
   Enciclopédia Alien — Omnitrix interativo
   ========================================================= */
const estado = {
  aliens: [], series: [], ranks: [], lista: [],
  busca: "", serie: "todas", visao: "ranking", supremas: true,
  indice: 0, giro: 0, atual: null,
};

const $ = (sel) => document.querySelector(sel);
const reduzMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const ponteiroFino = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

const normalizar = (t) => (t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const nomeExibido = (a) => a.nomeBR || a.nome;
const especie = (a) => a.especie ?? "Espécie desconhecida";
const origem = (a) => a.planeta ?? a.origem ?? "Planeta desconhecido";
const escapar = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nomeSerie = (id) => estado.series.find((s) => s.id === id)?.nome ?? id;
const serieCurta = (id) => nomeSerie(id).replace("Ben 10: ", "");
const rankDe = (a) => estado.ranks.find((r) => r.id === a.rank);
const ordemRank = (a) => estado.ranks.findIndex((r) => r.id === a.rank);

/* ---------- Som (desligado por padrão) ---------- */
// O relógio usa os arquivos de sons/; o resto da interface usa efeitos sintetizados.
const ARQUIVOS_SOM = { selecionar: "sons/selecionar.mp3", transformar: "sons/transformar.mp3" };
const som = {
  ligado: localStorage.getItem("som") === "1",
  ctx: null,
  buffers: {},
  tocando: {},
  preparar() {
    this.ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (this.ctx.state === "suspended") this.ctx.resume();
    for (const [nome, url] of Object.entries(ARQUIVOS_SOM)) {
      this.buffers[nome] ??= fetch(url)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
        .then((b) => new Promise((ok, erro) => this.ctx.decodeAudioData(b, ok, erro)))
        .then((b) => (this.buffers[nome] = b))
        .catch(() => null);
    }
  },
  // Toca um arquivo; corta a execução anterior do mesmo som. Retorna false se não estiver pronto.
  arquivo(nome, vol = 0.8) {
    if (!this.ligado) return true;
    this.preparar();
    const buf = this.buffers[nome];
    if (!(buf instanceof AudioBuffer)) return false;
    try { this.tocando[nome]?.stop(); } catch {}
    const src = this.ctx.createBufferSource();
    const gain = this.ctx.createGain();
    src.buffer = buf;
    gain.gain.value = vol;
    src.connect(gain).connect(this.ctx.destination);
    src.start();
    this.tocando[nome] = src;
    return true;
  },
  tocar(freq, dur = 0.06, tipo = "square", vol = 0.04, ate = null) {
    if (!this.ligado) return;
    this.ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = tipo;
    osc.frequency.setValueAtTime(freq, t);
    if (ate) osc.frequency.exponentialRampToValueAtTime(ate, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur);
  },
  ruido(dur = 0.05, vol = 0.05, freq = 3000, q = 1) {
    if (!this.ligado) return;
    this.ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    const t = this.ctx.currentTime;
    const buf = this.ctx.createBuffer(1, Math.ceil(this.ctx.sampleRate * dur), this.ctx.sampleRate);
    const dados = buf.getChannelData(0);
    for (let i = 0; i < dados.length; i++) dados[i] = (Math.random() * 2 - 1) * (1 - i / dados.length);
    const src = this.ctx.createBufferSource();
    const filtro = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    src.buffer = buf;
    filtro.type = "bandpass"; filtro.frequency.value = freq; filtro.Q.value = q;
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filtro).connect(gain).connect(this.ctx.destination);
    src.start(t);
  },
  // Engrenagem: estalo metálico curto + tom agudo
  clique() { this.ruido(0.03, 0.09, 4200, 6); this.tocar(2100, 0.025, "square", 0.012); },
  // Giro do relógio: som do arquivo, com o clique sintetizado como reserva
  selecionar() { if (!this.arquivo("selecionar")) this.clique(); },
  // Transformação: arquivo; se ainda não carregou, carga crescente, estouro e brilho sintetizados
  transformar() {
    if (this.arquivo("transformar")) return;
    this.tocar(90, 0.55, "sawtooth", 0.035, 900);
    this.tocar(180, 0.55, "square", 0.015, 1800);
    setTimeout(() => {
      this.ruido(0.35, 0.12, 1200, 0.7);
      this.tocar(1320, 0.35, "triangle", 0.05, 660);
      this.tocar(1980, 0.3, "sine", 0.03, 2640);
    }, 420);
  },
  abrir() { this.tocar(660, 0.09, "triangle", 0.035, 990); setTimeout(() => this.tocar(990, 0.12, "triangle", 0.03, 1320), 70); },
};

/* ---------- Início ---------- */
async function iniciar() {
  try {
    const resp = await fetch("data/aliens.json");
    if (!resp.ok) throw new Error(resp.status);
    const dados = await resp.json();
    estado.aliens = dados.aliens
      .map((a, i) => ({ ...a, codigo: "SP-" + String(i + 1).padStart(3, "0") }))
      .sort((a, b) => nomeExibido(a).localeCompare(nomeExibido(b), "pt-BR"));
    estado.series = dados.series;
    estado.ranks = dados.ranks;
  } catch {
    $("#grade").innerHTML = `<p class="empty"><strong>Falha ao carregar o DNA</strong>Abra o site por um servidor local (veja o README).</p>`;
    return;
  }

  if (!ponteiroFino) $(".section-sub").textContent = "Toque em um alien para transformar. As cores aparecem conforme você rola.";
  renderStats();
  renderFiltros();
  ligarVisao();
  $("#supremas").addEventListener("click", (e) => {
    estado.supremas = !estado.supremas;
    e.currentTarget.setAttribute("aria-pressed", estado.supremas);
    som.clique();
    aplicarFiltros();
  });
  ligarSom();
  ligarOmnitrix();
  aplicarFiltros();

  $("#busca").addEventListener("input", (e) => { estado.busca = e.target.value; aplicarFiltros(); });
  $("#ficha").addEventListener("click", (e) => { if (e.target.id === "ficha") fecharFicha(); });
  $("#ficha").addEventListener("close", () => {
    estado.atual = null;
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  });
  $("#ficha").addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); navegarFicha(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); navegarFicha(-1); }
  });
  window.addEventListener("hashchange", abrirPeloHash);
  abrirPeloHash();
  iniciarParticulas();
}

function renderStats() {
  const planetas = new Set(estado.aliens.map((a) => a.planeta).filter(Boolean));
  const itens = [["Amostras de DNA", estado.aliens.length], ["Planetas", planetas.size], ["Séries", estado.series.length]];
  $("#stats").innerHTML = itens.map(([k, v]) => `<div><dt>${k}</dt><dd data-alvo="${v}">0</dd></div>`).join("");
  document.querySelectorAll("#stats dd").forEach((dd) => contar(dd, Number(dd.dataset.alvo)));
}

function contar(el, alvo) {
  if (reduzMovimento) { el.textContent = alvo; return; }
  const inicio = performance.now();
  const dur = 1200;
  const passo = (agora) => {
    const p = Math.min(1, (agora - inicio) / dur);
    el.textContent = Math.round(alvo * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}

function ligarSom() {
  const btn = $("#som");
  btn.setAttribute("aria-pressed", som.ligado);
  btn.addEventListener("click", () => {
    som.ligado = !som.ligado;
    localStorage.setItem("som", som.ligado ? "1" : "0");
    btn.setAttribute("aria-pressed", som.ligado);
    if (som.ligado) som.preparar();
    som.abrir();
  });
  // Com o som já ligado de outra visita, carrega os arquivos no primeiro toque (exigência dos navegadores)
  if (som.ligado) window.addEventListener("pointerdown", () => som.preparar(), { once: true });
}

/* ---------- Filtros ---------- */
function renderFiltros() {
  const opcoes = [{ id: "todas", nome: "Todas" }, ...estado.series];
  const box = $("#filtro-series");
  box.innerHTML = opcoes
    .map((s) => `<button type="button" class="chip" data-serie="${s.id}" aria-pressed="${s.id === estado.serie}">${escapar(serieCurta(s.id === "todas" ? "Todas" : s.id))}</button>`)
    .join("");
  box.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-serie]");
    if (!btn) return;
    estado.serie = btn.dataset.serie;
    box.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", c === btn));
    som.clique();
    aplicarFiltros();
  });
}

function aplicarFiltros() {
  const termo = normalizar(estado.busca.trim());
  estado.lista = estado.aliens.filter((a) => {
    if (!estado.supremas && a.suprema) return false;
    if (estado.serie !== "todas" && a.estreia !== estado.serie) return false;
    if (!termo) return true;
    return [a.nome, a.nomeBR, a.especie, a.planeta].some((c) => normalizar(c).includes(termo));
  });
  if (estado.visao === "ranking") {
    estado.lista.sort((a, b) => ordemRank(a) - ordemRank(b) || nomeExibido(a).localeCompare(nomeExibido(b), "pt-BR"));
  }
  renderGrade();
  montarAnel();
}

/* ---------- Grade de cartões ---------- */
function imagem(a, alt = "", lazy = true) {
  if (!a.imagem) return "";
  return `<img src="${escapar(a.imagem)}" alt="${escapar(alt)}"${lazy ? ' loading="lazy"' : ""} decoding="async" referrerpolicy="no-referrer">`;
}

function renderGrade() {
  const lista = estado.lista;
  $("#contagem").innerHTML = `<b>${lista.length}</b> ${lista.length === 1 ? "amostra" : "amostras"}`;
  const grade = $("#grade");

  if (!lista.length) {
    grade.innerHTML = `<p class="empty"><strong>Nenhum DNA encontrado</strong>Nada corresponde a “${escapar(estado.busca)}”.</p>`;
    return;
  }

  if (estado.visao === "ranking") {
    let i = 0;
    grade.innerHTML = estado.ranks.map((r) => {
      const membros = lista.filter((a) => a.rank === r.id);
      if (!membros.length) return "";
      const topo = r.id === "X";
      return `
      <section class="tier${topo ? " tier--x" : ""}" style="--t:${r.cor}" aria-labelledby="tier-${r.id}">
        ${topo ? '<span class="tier__stars" aria-hidden="true"></span>' : ""}
        <header class="tier__label">
          <span class="tier__letter" id="tier-${r.id}" aria-label="${escapar(r.nome)}">${escapar(r.id)}</span>
          <span class="tier__title">${escapar(r.titulo)}</span>
          <span class="tier__desc">${escapar(r.descricao)}</span>
          <span class="tier__count">${membros.length} ${membros.length === 1 ? "alien" : "aliens"}</span>
        </header>
        <div class="grid${topo ? " grid--x" : ""}">${membros.map((a) => cartao(a, i++)).join("")}</div>
      </section>`;
    }).join("");
  } else {
    grade.innerHTML = `<div class="grid">${lista.map((a, i) => cartao(a, i)).join("")}</div>`;
  }
  ligarCartoes(grade);
}

function cartao(a, i) {
  const r = rankDe(a);
  return `
    <button type="button" class="card${a.rank === "X" ? " card--x" : ""}${a.suprema ? " card--suprema" : ""}" data-id="${a.id}" style="--c:${a.cor}; --t:${r?.cor ?? "var(--omni)"}; animation-delay:${Math.min(i * 30, 600)}ms" aria-label="${escapar(nomeExibido(a))}, ${escapar(r?.nome ?? "")}${a.suprema ? ", forma Suprema" : ""}, ${escapar(serieCurta(a.estreia))}">
      <span class="card__media${a.imagem ? "" : " no-img"}${a.imagemComFundo ? " card__media--fundo" : ""}">
        ${imagem(a)}
        <span class="card__letter" aria-hidden="true">${escapar(nomeExibido(a)[0])}</span>
        <span class="card__scan" aria-hidden="true"></span>
        ${r ? `<span class="card__rank" aria-hidden="true">${escapar(r.id)}</span>` : ""}
        ${a.suprema ? `<span class="card__suprema" aria-hidden="true">Supremo</span>` : ""}
      </span>
      <span class="card__body" aria-hidden="true">
        <span class="card__code">${a.codigo}</span>
        <span class="card__name">${escapar(nomeExibido(a))}</span>
        <span class="card__orig">${a.nomeBR && a.nomeBR !== a.nome ? escapar(a.nome) + " · " : ""}${escapar(especie(a))}</span>
        <span class="card__tag">${escapar(serieCurta(a.estreia))}</span>
      </span>
    </button>`;
}

function ligarVisao() {
  const box = $("#visao");
  box.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-visao]");
    if (!btn || btn.dataset.visao === estado.visao) return;
    estado.visao = btn.dataset.visao;
    box.querySelectorAll("[data-visao]").forEach((b) => b.setAttribute("aria-pressed", b === btn));
    som.clique();
    aplicarFiltros();
  });
}

function ligarCartoes(grade) {
  grade.querySelectorAll(".card__media img").forEach((img) =>
    img.addEventListener("error", () => { img.parentElement.classList.add("no-img"); img.remove(); }, { once: true })
  );

  grade.querySelectorAll(".card").forEach((card) => {
    card.addEventListener("click", (e) => {
      const r = card.getBoundingClientRect();
      const x = e.clientX || r.left + r.width / 2;
      const y = e.clientY || r.top + r.height / 2;
      transformar(estado.aliens.find((a) => a.id === card.dataset.id), x, y);
    });
    if (ponteiroFino && !reduzMovimento) {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        card.style.setProperty("--ry", `${(px - 0.5) * 14}deg`);
        card.style.setProperty("--rx", `${(0.5 - py) * 14}deg`);
        card.style.setProperty("--mx", `${px * 100}%`);
        card.style.setProperty("--my", `${py * 100}%`);
      });
      card.addEventListener("pointerenter", () => som.clique());
      card.addEventListener("pointerleave", () => {
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      });
    }
  });

  // Em telas de toque não há hover: revela as cores quando o cartão entra na tela.
  if (!ponteiroFino && "IntersectionObserver" in window) {
    const obs = new IntersectionObserver((entradas) => {
      entradas.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("is-revealed"); obs.unobserve(en.target); } });
    }, { threshold: 0.6 });
    grade.querySelectorAll(".card").forEach((c) => obs.observe(c));
  }
}

/* ---------- Omnitrix ---------- */
function passoAngulo() { return 360 / Math.max(estado.lista.length, 1); }

function montarAnel() {
  const anel = $("#anel");
  const n = estado.lista.length;
  const raio = 43; // % do tamanho do mostrador
  anel.innerHTML = estado.lista.map((a, i) => {
    const ang = (i * 360) / n;
    return `<span class="omni__tick" style="transform: rotate(${ang}deg) translateY(calc(var(--size) * -${raio / 100}))"></span>`;
  }).join("");
  anel.classList.remove("is-spinning");
  estado.indice = 0;
  estado.giro = 0;
  anel.style.transform = "rotate(0deg)";
  atualizarMostrador();
}

function selecionar(novo, { girar = false } = {}) {
  const n = estado.lista.length;
  if (!n) return;
  novo = ((novo % n) + n) % n;
  let delta = novo - estado.indice;
  if (girar) delta += n * 2; // dá duas voltas antes de parar
  else if (Math.abs(delta) > n / 2) delta -= Math.sign(delta) * n;
  estado.indice = novo;
  estado.giro -= delta * passoAngulo();
  const anel = $("#anel");
  anel.classList.toggle("is-spinning", girar);
  anel.style.transform = `rotate(${estado.giro}deg)`;
  atualizarMostrador();
  som.selecionar();
}

function atualizarMostrador() {
  const a = estado.lista[estado.indice];
  document.querySelectorAll(".omni__tick").forEach((t, i) => t.classList.toggle("is-active", i === estado.indice));
  const holo = $("#holo");
  const face = $("#face");
  if (!a) {
    holo.innerHTML = `<span class="omni__letter">?</span>`;
    $("#ro-codigo").textContent = "SEM SINAL";
    $("#ro-nome").textContent = "Nenhum alien";
    $("#ro-sub").textContent = "Ajuste a busca ou os filtros";
    face.disabled = true;
    $("#transformar").disabled = true;
    return;
  }
  face.disabled = false;
  $("#transformar").disabled = false;
  holo.innerHTML = a.imagem && !a.imagemComFundo ? imagem(a, "", false) : `<span class="omni__letter">${escapar(nomeExibido(a)[0])}</span>`;
  const img = holo.querySelector("img");
  img?.addEventListener("error", () => { holo.innerHTML = `<span class="omni__letter">${escapar(nomeExibido(a)[0])}</span>`; }, { once: true });
  face.classList.remove("is-scanning");
  void face.offsetWidth;
  face.classList.add("is-scanning");
  face.setAttribute("aria-label", `Transformar em ${nomeExibido(a)}`);
  $("#ro-codigo").textContent = `${a.codigo} · ${String(estado.indice + 1).padStart(2, "0")}/${String(estado.lista.length).padStart(2, "0")}`;
  $("#ro-nome").textContent = nomeExibido(a);
  $("#ro-sub").textContent = `${rankDe(a)?.nome ?? ""} · ${a.nomeBR && a.nomeBR !== a.nome ? a.nome + " · " : ""}${serieCurta(a.estreia)}`;
}

function ligarOmnitrix() {
  const dial = $("#dial");
  $("#anterior").addEventListener("click", () => selecionar(estado.indice - 1));
  $("#proximo").addEventListener("click", () => selecionar(estado.indice + 1));
  $("#aleatorio").addEventListener("click", () => {
    const n = estado.lista.length;
    if (n < 2) return;
    let alvo;
    do { alvo = Math.floor(Math.random() * n); } while (alvo === estado.indice);
    selecionar(alvo, { girar: !reduzMovimento });
  });
  const transformarAtual = () => {
    const a = estado.lista[estado.indice];
    if (!a) return;
    const r = $("#face").getBoundingClientRect();
    dial.classList.remove("is-charging");
    void dial.offsetWidth;
    dial.classList.add("is-charging");
    transformar(a, r.left + r.width / 2, r.top + r.height / 2, 380);
  };
  $("#transformar").addEventListener("click", transformarAtual);
  $("#face").addEventListener("click", () => { if (!arrastou) transformarAtual(); });

  dial.addEventListener("keydown", (e) => {
    if (["ArrowRight", "ArrowDown"].includes(e.key)) { e.preventDefault(); selecionar(estado.indice + 1); }
    if (["ArrowLeft", "ArrowUp"].includes(e.key)) { e.preventDefault(); selecionar(estado.indice - 1); }
    if (e.key === "Enter" && e.target === dial) { e.preventDefault(); transformarAtual(); }
  });

  // Roda do mouse gira o anel
  let ultimaRoda = 0;
  dial.addEventListener("wheel", (e) => {
    e.preventDefault();
    const agora = performance.now();
    if (agora - ultimaRoda < 90) return;
    ultimaRoda = agora;
    selecionar(estado.indice + (e.deltaY > 0 ? 1 : -1));
  }, { passive: false });

  // Arrastar em volta do centro gira o anel
  let arrastando = false, arrastou = false, anguloAnterior = 0, acumulado = 0;
  const angulo = (e) => {
    const r = dial.getBoundingClientRect();
    return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI;
  };
  dial.addEventListener("pointerdown", (e) => {
    arrastando = true; arrastou = false; acumulado = 0;
    anguloAnterior = angulo(e);
  });
  window.addEventListener("pointermove", (e) => {
    if (!arrastando) return;
    const ang = angulo(e);
    let d = ang - anguloAnterior;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    anguloAnterior = ang;
    acumulado += d;
    const passo = Math.max(passoAngulo(), 12);
    while (Math.abs(acumulado) >= passo) {
      arrastou = true;
      // girar no sentido horário traz o próximo alien para o topo
      selecionar(estado.indice + (acumulado > 0 ? -1 : 1));
      acumulado -= Math.sign(acumulado) * passo;
    }
  });
  window.addEventListener("pointerup", () => { arrastando = false; setTimeout(() => { arrastou = false; }, 0); });
}

/* ---------- Transformação ---------- */
function transformar(a, x, y, atraso = 0) {
  if (!a) return;
  if (reduzMovimento) { location.hash = a.id; return; }
  setTimeout(() => {
    som.transformar();
    const flash = $("#flash");
    flash.style.setProperty("--fx", `${x}px`);
    flash.style.setProperty("--fy", `${y}px`);
    flash.classList.remove("is-on");
    void flash.offsetWidth;
    flash.classList.add("is-on");
    document.body.classList.remove("is-shaking");
    void document.body.offsetWidth;
    document.body.classList.add("is-shaking");
    setTimeout(() => { location.hash = a.id; }, 330);
  }, atraso);
}

/* ---------- Ficha ---------- */
function abrirPeloHash() {
  const id = decodeURIComponent(location.hash.slice(1));
  const alien = estado.aliens.find((a) => a.id === id);
  if (alien) mostrarFicha(alien);
  else if ($("#ficha").open) $("#ficha").close();
}

function vizinhos(a) {
  const base = estado.lista.some((x) => x.id === a.id) ? estado.lista : estado.aliens;
  const i = base.findIndex((x) => x.id === a.id);
  const n = base.length;
  return { anterior: base[(i - 1 + n) % n], proximo: base[(i + 1) % n] };
}

function navegarFicha(dir) {
  if (!estado.atual) return;
  const { anterior, proximo } = vizinhos(estado.atual);
  const alvo = dir > 0 ? proximo : anterior;
  history.replaceState(null, "", "#" + alvo.id);
  mostrarFicha(alvo);
}

function mostrarFicha(a) {
  estado.atual = a;
  const ficha = $("#ficha");
  ficha.style.setProperty("--c", a.cor);
  const { anterior, proximo } = vizinhos(a);
  const pills = (itens, cls) => itens.length
    ? `<ul class="pills ${cls}">${itens.map((i, k) => `<li style="animation-delay:${200 + k * 60}ms">${escapar(i)}</li>`).join("")}</ul>`
    : `<p class="none">Nenhuma registrada.</p>`;
  const original = a.nomeBR && a.nomeBR !== a.nome ? `Nome original: <strong>${escapar(a.nome)}</strong>` : "Mesmo nome no original";

  $("#ficha-conteudo").innerHTML = `
    <div class="stage">
      <span class="stage__letter" aria-hidden="true">${escapar(nomeExibido(a)[0])}</span>
      <span class="stage__ring" aria-hidden="true"></span>
      <span class="stage__ring stage__ring--2" aria-hidden="true"></span>
      ${a.imagem ? `<img src="${escapar(a.imagem)}" alt="Ilustração de ${escapar(nomeExibido(a))}" referrerpolicy="no-referrer">` : ""}
      ${a.creditoImagem ? `<a class="stage__credit" href="${escapar(a.creditoImagem)}" target="_blank" rel="noopener">Imagem: Ben 10 Fandom Wiki ↗</a>` : ""}
    </div>
    <div class="info">
      <div class="info__top">
        <span class="info__code">${a.codigo}</span>
        ${rankDe(a) ? `<span class="info__rank" style="--t:${rankDe(a).cor}">${escapar(rankDe(a).nome)}</span>` : ""}
        <span class="info__tag">${escapar(serieCurta(a.estreia))}</span>
        <button type="button" class="close" id="fechar" aria-label="Fechar ficha">✕</button>
      </div>
      <h2 id="ficha-nome">${escapar(nomeExibido(a))}</h2>
      <p class="info__orig">${original}</p>
      <p class="info__desc">${escapar(a.descricao)}</p>
      <dl class="facts">
        <div><dt>Espécie</dt><dd>${escapar(especie(a))}</dd></div>
        <div><dt>Planeta natal</dt><dd>${escapar(origem(a))}</dd></div>
        <div class="wide"><dt>Corpo</dt><dd>${escapar(a.corpo)}</dd></div>
        <div class="wide"><dt>Estreia</dt><dd>${escapar(nomeSerie(a.estreia))}</dd></div>
        ${rankDe(a) ? `<div class="wide fact--rank" style="--t:${rankDe(a).cor}"><dt>Ranking de poder</dt><dd><b>${escapar(rankDe(a).id)}</b> ${escapar(rankDe(a).titulo)} — ${escapar(rankDe(a).descricao)}</dd></div>` : ""}
      </dl>
      <h3>Poderes</h3>
      ${pills(a.poderes, "")}
      <h3 class="weak">Fraquezas</h3>
      ${pills(a.fraquezas, "pills--weak")}
      ${formaRelacionada(a)}
      <div class="info__nav">
        <button type="button" class="btn btn--ghost" id="ficha-ant" aria-label="Alien anterior: ${escapar(nomeExibido(anterior))}"><span>‹ ${escapar(nomeExibido(anterior))}</span></button>
        <button type="button" class="btn btn--ghost" id="ficha-prox" aria-label="Próximo alien: ${escapar(nomeExibido(proximo))}"><span>${escapar(nomeExibido(proximo))} ›</span></button>
      </div>
    </div>`;

  ficha.querySelector(".stage img")?.addEventListener("error", (e) => e.target.remove(), { once: true });
  $("#fechar").addEventListener("click", fecharFicha);
  $("#ficha-ant").addEventListener("click", () => navegarFicha(-1));
  ficha.querySelector("[data-ir]")?.addEventListener("click", (e) => {
    const alvo = estado.aliens.find((x) => x.id === e.currentTarget.dataset.ir);
    if (!alvo) return;
    som.transformar();
    history.replaceState(null, "", "#" + alvo.id);
    mostrarFicha(alvo);
  });
  $("#ficha-prox").addEventListener("click", () => navegarFicha(1));
  ficha.querySelector(".info").scrollTop = 0;
  if (!ficha.open) { ficha.showModal(); som.abrir(); }
  $("#fechar").focus();
}

function formaRelacionada(a) {
  const alvo = a.suprema
    ? estado.aliens.find((x) => x.id === a.base)
    : estado.aliens.find((x) => x.suprema && x.base === a.id);
  if (!alvo) return "";
  const rotulo = a.suprema ? "Forma base" : "Forma Suprema";
  const texto = a.suprema ? "Voltar à forma original" : "Evoluir no Ultimatrix";
  return `
      <button type="button" class="evolve${a.suprema ? "" : " evolve--up"}" data-ir="${alvo.id}" style="--c2:${alvo.cor}">
        <span class="evolve__img" aria-hidden="true">${imagem(alvo, "", false)}</span>
        <span class="evolve__txt"><small>${rotulo}</small><strong>${escapar(nomeExibido(alvo))}</strong><span>${texto} ›</span></span>
      </button>`;
}

function fecharFicha() {
  $("#ficha").close();
}

/* ---------- Partículas de fundo ---------- */
function iniciarParticulas() {
  const canvas = $("#fx");
  const ctx = canvas.getContext("2d");
  let w, h, dpr, pontos = [];
  let mx = 0.5, my = 0.5;

  function redimensionar() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.width = innerWidth * dpr;
    h = canvas.height = innerHeight * dpr;
    const qtd = Math.round(Math.min(90, (innerWidth * innerHeight) / 16000));
    pontos = Array.from({ length: qtd }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: (Math.random() * 1.8 + 0.6) * dpr,
      v: (Math.random() * 0.35 + 0.1) * dpr,
      z: Math.random() * 0.8 + 0.2,
      fase: Math.random() * Math.PI * 2,
    }));
  }

  function desenhar(t = 0) {
    ctx.clearRect(0, 0, w, h);
    const ox = (mx - 0.5) * 30 * dpr;
    const oy = (my - 0.5) * 30 * dpr;
    for (const p of pontos) {
      if (!reduzMovimento) {
        p.y -= p.v;
        if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
      }
      const x = p.x + ox * p.z;
      const y = p.y + oy * p.z;
      const brilho = 0.35 + 0.35 * Math.sin(t / 900 + p.fase);
      ctx.beginPath();
      ctx.fillStyle = `rgba(110, 255, 60, ${brilho * p.z})`;
      ctx.shadowColor = "rgba(91, 255, 46, .9)";
      ctx.shadowBlur = 8 * dpr;
      ctx.arc(x, y, p.r * p.z, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!reduzMovimento && !document.hidden) requestAnimationFrame(desenhar);
  }

  redimensionar();
  addEventListener("resize", redimensionar);
  addEventListener("pointermove", (e) => { mx = e.clientX / innerWidth; my = e.clientY / innerHeight; });
  document.addEventListener("visibilitychange", () => { if (!document.hidden && !reduzMovimento) requestAnimationFrame(desenhar); });
  requestAnimationFrame(desenhar);
}

iniciar();
