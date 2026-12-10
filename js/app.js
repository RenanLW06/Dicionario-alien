const estado = { aliens: [], series: [], busca: "", serie: "todas" };

const $ = (sel) => document.querySelector(sel);
const normalizar = (t) => (t || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const nomeExibido = (a) => a.nomeBR || a.nome;
const especie = (a) => a.especie ?? "Espécie desconhecida";
const origem = (a) => a.planeta ?? a.origem ?? "Planeta desconhecido";
const escapar = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

async function iniciar() {
  try {
    const resp = await fetch("data/aliens.json");
    if (!resp.ok) throw new Error(resp.status);
    const dados = await resp.json();
    estado.aliens = dados.aliens
      .map((a, i) => ({ ...a, codigo: "SP-" + String(i + 1).padStart(3, "0") }))
      .sort((a, b) => nomeExibido(a).localeCompare(nomeExibido(b), "pt-BR"));
    estado.series = dados.series;
  } catch (erro) {
    $("#lista").innerHTML = `<p class="empty">Não foi possível carregar <code>data/aliens.json</code>. Abra o site por um servidor local (veja o README).</p>`;
    return;
  }

  renderStats();
  renderFiltros();
  render();

  $("#busca").addEventListener("input", (e) => { estado.busca = e.target.value; render(); });
  $("#ficha").addEventListener("click", (e) => { if (e.target.id === "ficha") fecharFicha(); });
  $("#ficha").addEventListener("close", () => { if (location.hash) history.replaceState(null, "", location.pathname + location.search); });
  window.addEventListener("hashchange", abrirPeloHash);
  abrirPeloHash();
}

function nomeSerie(id) {
  return estado.series.find((s) => s.id === id)?.nome ?? id;
}

function renderStats() {
  const planetas = new Set(estado.aliens.map((a) => a.planeta).filter(Boolean));
  const itens = [["Espécimes", estado.aliens.length], ["Planetas", planetas.size], ["Séries", estado.series.length]];
  $("#stats").innerHTML = itens.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("");
}

function renderFiltros() {
  const opcoes = [{ id: "todas", nome: "Todas" }, ...estado.series];
  const box = $("#filtro-series");
  box.innerHTML = opcoes
    .map((s) => `<button type="button" class="chip" data-serie="${s.id}" aria-pressed="${s.id === estado.serie}">${escapar(s.nome.replace("Ben 10: ", ""))}</button>`)
    .join("");
  box.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-serie]");
    if (!btn) return;
    estado.serie = btn.dataset.serie;
    box.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", c === btn));
    render();
  });
}

function filtrar() {
  const termo = normalizar(estado.busca.trim());
  return estado.aliens.filter((a) => {
    if (estado.serie !== "todas" && a.estreia !== estado.serie) return false;
    if (!termo) return true;
    return [a.nome, a.nomeBR, a.especie, a.planeta].some((c) => normalizar(c).includes(termo));
  });
}

function render() {
  const lista = filtrar();
  $("#contagem").textContent = `${lista.length} ${lista.length === 1 ? "verbete" : "verbetes"}`;

  if (!lista.length) {
    $("#lista").innerHTML = `<p class="empty">Nenhum alien encontrado para “${escapar(estado.busca)}”.</p>`;
    $("#letras").innerHTML = "";
    return;
  }

  const grupos = new Map();
  for (const a of lista) {
    const letra = normalizar(nomeExibido(a))[0].toUpperCase();
    if (!grupos.has(letra)) grupos.set(letra, []);
    grupos.get(letra).push(a);
  }

  let atraso = 0;
  $("#lista").innerHTML = [...grupos]
    .map(([letra, aliens]) => `
      <section class="group" id="letra-${letra}" aria-label="Letra ${letra}">
        <h2 class="group__letter" aria-hidden="true">${letra}</h2>
        ${aliens.map((a) => verbete(a, (atraso++) * 25)).join("")}
      </section>`)
    .join("");

  $("#letras").innerHTML = [...grupos.keys()].map((l) => `<a href="#letra-${l}">${l}</a>`).join("");

  $("#lista").querySelectorAll(".entry").forEach((btn) =>
    btn.addEventListener("click", () => { location.hash = btn.dataset.id; })
  );
}

function verbete(a, atraso) {
  const original = a.nomeBR && a.nomeBR !== a.nome ? ` · original <em>${escapar(a.nome)}</em>` : "";
  return `
    <button type="button" class="entry" data-id="${a.id}" style="--c:${a.cor}; animation-delay:${Math.min(atraso, 400)}ms">
      <span class="entry__thumb" aria-hidden="true">${imagem(a, "")}</span>
      <span>
        <span class="entry__name">${escapar(nomeExibido(a))}</span>
        <span class="entry__alt">${escapar(especie(a))} · ${escapar(origem(a))}${original}</span>
      </span>
      <span class="entry__meta">
        <span class="entry__code">${a.codigo}</span>
        <span class="tag">${escapar(nomeSerie(a.estreia).replace("Ben 10: ", "") )}</span>
      </span>
    </button>`;
}

function imagem(a, alt) {
  if (!a.imagem) return "";
  return `<img src="${escapar(a.imagem)}" alt="${escapar(alt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">`;
}

function abrirPeloHash() {
  const id = decodeURIComponent(location.hash.slice(1));
  const alien = estado.aliens.find((a) => a.id === id);
  if (alien) abrirFicha(alien);
  else if ($("#ficha").open) $("#ficha").close();
}

function abrirFicha(a) {
  const ficha = $("#ficha");
  ficha.style.setProperty("--c", a.cor);
  const sub = a.nomeBR && a.nomeBR !== a.nome ? `Nome original: ${escapar(a.nome)}` : "Mesmo nome no original";
  const lista = (itens, cls) => itens.length
    ? `<ul class="list ${cls}">${itens.map((i) => `<li>${escapar(i)}</li>`).join("")}</ul>`
    : `<p class="sheet__sub">Nenhuma registrada.</p>`;

  $("#ficha-conteudo").innerHTML = `
    <div class="sheet__top">
      <span class="eyebrow">Ficha ${a.codigo}</span>
      <button type="button" class="sheet__close" id="fechar">Fechar ✕</button>
    </div>
    <figure class="specimen">
      <span class="specimen__letter" aria-hidden="true">${escapar(nomeExibido(a)[0])}</span>
      ${imagem(a, `Ilustração de ${nomeExibido(a)}`)}
      ${a.creditoImagem ? `<figcaption><a href="${escapar(a.creditoImagem)}" target="_blank" rel="noopener">Imagem: Ben 10 Fandom Wiki</a></figcaption>` : ""}
    </figure>
    <h2 id="ficha-nome">${escapar(nomeExibido(a))}</h2>
    <p class="sheet__sub">${sub}</p>
    <p class="sheet__desc">${escapar(a.descricao)}</p>
    <dl class="facts">
      <div><dt>Espécie</dt><dd>${escapar(especie(a))}</dd></div>
      <div><dt>Planeta natal</dt><dd>${escapar(origem(a))}</dd></div>
      <div class="wide"><dt>Corpo</dt><dd>${escapar(a.corpo)}</dd></div>
      <div class="wide"><dt>Estreia</dt><dd>${escapar(nomeSerie(a.estreia))}</dd></div>
    </dl>
    <h3>Poderes</h3>
    ${lista(a.poderes, "list--power")}
    <h3>Fraquezas</h3>
    ${lista(a.fraquezas, "list--weak")}`;

  $("#fechar").addEventListener("click", fecharFicha);
  if (!ficha.open) ficha.showModal();
  $("#fechar").focus();
}

function fecharFicha() {
  $("#ficha").close();
}

iniciar();
