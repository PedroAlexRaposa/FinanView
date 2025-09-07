/* =========================
   Utilidades e Globais
========================= */

const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

function toNumber(value) {
  const n = parseFloat(value);
  return Number.isFinite(n) ? n : 0;
}

function fmt(v) { return BRL.format(v || 0); }

function qs(sel)  { return document.querySelector(sel); }
function qsa(sel) { return [...document.querySelectorAll(sel)]; }

function setCurrentYear() {
  const y = new Date().getFullYear();
  const el = qs("#year");
  if (el) el.textContent = y;
}

/* =========================
   Dark/Light Mode
========================= */
function initDarkMode() {
  const btns = qsa("#darkModeBtn");
  const savedMode = localStorage.getItem("finanview_mode") || "light";

  setMode(savedMode);

  btns.forEach(btn => btn.addEventListener("click", () => {
    const newMode = document.body.classList.contains("dark") ? "light" : "dark";
    setMode(newMode);
  }));
}

function setMode(mode) {
  if(mode === "dark") document.body.classList.add("dark");
  else document.body.classList.remove("dark");
  localStorage.setItem("finanview_mode", mode);
}

/* =========================
   Cálculos Financeiros
========================= */

function getInputs() {
  return {
    ganhoTrabalho: toNumber(qs("#ganho-trabalho")?.value),
    ganhoPresente: toNumber(qs("#ganho-presente")?.value),
    ganhoOutros:   toNumber(qs("#ganho-outros")?.value),
    gastoMercado:      toNumber(qs("#gasto-mercado")?.value),
    gastoLazer:        toNumber(qs("#gasto-lazer")?.value),
    gastoSaude:        toNumber(qs("#gasto-saude")?.value),
    gastoContas:       toNumber(qs("#gasto-contas")?.value),
    gastoMensalidade:  toNumber(qs("#gasto-mensalidade")?.value),
    gastoOutros:       toNumber(qs("#gasto-outros")?.value)
  };
}

function calcular() {
  const i = getInputs();
  const totalGanho = i.ganhoTrabalho + i.ganhoPresente + i.ganhoOutros;
  const totalGasto = i.gastoMercado + i.gastoLazer + i.gastoSaude + i.gastoContas + i.gastoMensalidade + i.gastoOutros;
  const saldo = totalGanho - totalGasto;

  qs("#total-ganhos").textContent = fmt(totalGanho);
  qs("#total-gastos").textContent = fmt(totalGasto);

  const totalEl = qs("#total");
  totalEl.textContent = fmt(saldo);
  totalEl.className = "badge " + (saldo > 0 ? "positive" : saldo < 0 ? "negative" : "neutral");

  atualizarGrafico(i);
  salvarDados(i);
}

/* =========================
   Gráfico
========================= */
let chart;
function initChart() {
  const ctx = qs("#graficoGastos")?.getContext("2d");
  if(!ctx) return;

  chart = new Chart(ctx, {
    type: "pie",
    data: { 
      labels: ["Mercado","Lazer","Saúde","Contas","Mensalidade","Outros"], 
      datasets:[{
        data:[0,0,0,0,0,0], 
        backgroundColor:["#f39c12","#e74c3c","#27ae60","#2980b9","#8e44ad","#7f8c8d"]
      }]
    },
    options: { 
      responsive:true,
      plugins:{
        legend:{position:"bottom"},
        tooltip: {
          callbacks: {
            label: function(context){
              const gasto = context.parsed;
              const dica = obterDica(context.label);
              return `${context.label}: ${fmt(gasto)} — ${dica}`;
            }
          }
        }
      }
    }
  });
}

function atualizarGrafico(i){
  if(!chart) return;
  chart.data.datasets[0].data = [
    i.gastoMercado, i.gastoLazer, i.gastoSaude, i.gastoContas, i.gastoMensalidade, i.gastoOutros
  ];
  chart.update();
}

function obterDica(categoria){
  switch(categoria){
    case "Mercado": return "Planeje lista de compras e evite desperdícios.";
    case "Lazer": return "Defina um orçamento mensal e prefira atividades gratuitas.";
    case "Saúde": return "Compare preços de planos e farmácias, evite compras impulsivas.";
    case "Contas": return "Negocie tarifas e use débito automático para evitar juros.";
    case "Mensalidade": return "Reveja assinaturas e cancele as que não usa.";
    case "Outros": return "Priorize gastos essenciais e reveja supérfluos.";
    default: return "";
  }
}

/* =========================
   Salvar / Carregar
========================= */

function salvarDados(i) {
  localStorage.setItem("finanview", JSON.stringify(i));
}

function carregarDados() {
  const d = JSON.parse(localStorage.getItem("finanview") || "{}");
  if(Object.keys(d).length === 0) return;
  Object.keys(d).forEach(k => {
    const el = qs("#"+k.replace(/[A-Z]/g, m => "-"+m.toLowerCase()));
    if(el) el.value = d[k];
  });
  calcular();
}

/* =========================
   Limpar
========================= */
function limpar() {
  qsa('input[type="number"]').forEach(input=>input.value="");
  calcular();
}

/* =========================
   PDF e Impressão
========================= */
function exportarPDF() {
  const i = getInputs();
  const conteudo = `
    <h2>Resumo Financeiro</h2>
    <p><strong>Ganhos</strong></p>
    <ul>
      <li>Trabalho: ${fmt(i.ganhoTrabalho)}</li>
      <li>Presente: ${fmt(i.ganhoPresente)}</li>
      <li>Outros: ${fmt(i.ganhoOutros)}</li>
    </ul>
    <p><strong>Gastos</strong></p>
    <ul>
      <li>Mercado: ${fmt(i.gastoMercado)}</li>
      <li>Lazer: ${fmt(i.gastoLazer)}</li>
      <li>Saúde: ${fmt(i.gastoSaude)}</li>
      <li>Contas: ${fmt(i.gastoContas)}</li>
      <li>Mensalidade: ${fmt(i.gastoMensalidade)}</li>
      <li>Outros: ${fmt(i.gastoOutros)}</li>
    </ul>
    <p><strong>Saldo Final:</strong> ${fmt(i.ganhoTrabalho + i.ganhoPresente + i.ganhoOutros - (i.gastoMercado + i.gastoLazer + i.gastoSaude + i.gastoContas + i.gastoMensalidade + i.gastoOutros))}</p>
  `;
  const w = window.open("", "_blank");
  w.document.write(`<html><head><title>Resumo Financeiro</title></head><body>${conteudo}</body></html>`);
  w.document.close();
  w.print();
}

/* =========================
   Tour
========================= */
let tourSteps = [
  { el: "#ganho-trabalho", text:"Digite seus ganhos provenientes do trabalho." },
  { el: "#gasto-mercado", text:"Digite os gastos de mercado. Planeje suas compras!" },
  { el: ".balance", text:"Veja seu saldo final aqui e mantenha positivo." },
  { el: "#graficoGastos", text:"Distribuição dos gastos. Passe o mouse ou clique para ver dicas de economia." }
];

let tourIndex = 0;

function iniciarTour() {
  const jaViuTour = localStorage.getItem("finanview_tour");
  if(jaViuTour === "true") return;

  tourIndex = 0;
  mostrarPasso();
}

function mostrarPasso() {
  const step = tourSteps[tourIndex];
  const tooltip = qs("#tooltip");
  const overlay = qs("#overlay");

  // Remove destaque de todos os elementos
  qsa(".tour-highlight").forEach(el=>el.classList.remove("tour-highlight"));

  if(!step) { 
    tooltip.hidden = true; 
    overlay.hidden = true;
    localStorage.setItem("finanview_tour", "true"); // Marca como visto
    return; 
  }

  const target = qs(step.el);
  if(!target) return;

  target.classList.add("tour-highlight"); // Adiciona destaque ao passo atual
  const rect = target.getBoundingClientRect();

  overlay.hidden = false;
  tooltip.hidden = false;
  tooltip.style.top = rect.bottom + window.scrollY + 10 + "px";
  tooltip.style.left = rect.left + window.scrollX + "px";
  qs("#textoTour").textContent = step.text;

  // Adiciona os botões no tooltip
  qs("#tooltip").innerHTML = `
    <p id="textoTour">${step.text}</p>
    <div class="tour-botoes">
      <button class="btn primary" onclick="proximoPasso()">Próximo</button>
      <button class="btn danger" onclick="pularTour()">Pular Tutorial</button>
    </div>
  `;
}

function proximoPasso() { 
  tourIndex++; 
  mostrarPasso(); 
}

function pularTour() { 
  tourIndex = tourSteps.length; 
  mostrarPasso(); 
}

function reiniciarTour() { 
  localStorage.removeItem("finanview_tour"); 
  iniciarTour(); 
}


/* =========================
   Auto Calc ao digitar
========================= */
function attachAutoCalc() {
  qsa('input[type="number"]').forEach(inp => inp.addEventListener('input', calcular));
}
