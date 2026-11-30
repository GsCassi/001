let chartReceitasDespesas = null;
let chartHistoricoAnual = null;

// Sidebar tab switching
document.querySelectorAll(".sidebar-menu .nav-item").forEach(link => {
  link.addEventListener("click", () => {
    document.querySelectorAll(".sidebar-menu .nav-item").forEach(el => el.classList.remove("active"));
    link.classList.add("active");

    const targetView = link.getAttribute("data-view");
    const pageTitle = link.getAttribute("data-title");

    document.querySelectorAll(".view-content").forEach(view => view.classList.remove("active"));
    const targetEl = document.getElementById(targetView);
    if (targetEl) targetEl.classList.add("active");

    document.getElementById("page-title").textContent = `SIGE | ${pageTitle}`;

    // Show year dropdown only on Dashboard
    const yearFilter = document.getElementById("dashboard-year-filter");
    if (yearFilter) {
      yearFilter.style.display = targetView === "view-dashboard" ? "inline-block" : "none";
    }
  });
});

async function loadDashboardData(selectedYear = "") {
  try {
    const url = selectedYear
      ? `/api/dashboard-summary?year=${encodeURIComponent(selectedYear)}`
      : "/api/dashboard-summary";

    const res = await fetch(url);
    if (!res.ok) return;
    const data = await res.json();

    // Populate year selector once
    const yearSelect = document.getElementById("dashboard-year-filter");
    if (yearSelect && yearSelect.options.length === 0 && data.availableYears?.length) {
      data.availableYears.forEach(y => {
        const opt = document.createElement("option");
        opt.value = y;
        opt.textContent = y;
        if (String(y) === String(data.selectedYear)) opt.selected = true;
        yearSelect.appendChild(opt);
      });
    }

    // Update KPI cards (reading from data.kpis)
    const totalReceitas = data.kpis?.totalReceitas || 0;
    const totalDespesas = data.kpis?.totalDespesas || 0;
    document.getElementById("kpi-receitas").textContent = `R$ ${numberFormatter.format(totalReceitas)}`;
    document.getElementById("kpi-despesas").textContent = `R$ ${numberFormatter.format(totalDespesas)}`;

    // Chart 1: Monthly Receitas vs Despesas (reading from data.monthly)
    const ctx1 = document.getElementById("chartReceitasDespesas").getContext("2d");
    if (chartReceitasDespesas) chartReceitasDespesas.destroy();

    chartReceitasDespesas = new Chart(ctx1, {
      type: "bar",
      data: {
        labels: ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"],
        datasets: [
          {
            label: "Receitas",
            data: data.monthly?.receitas || [],
            backgroundColor: "#10b981",
            borderRadius: 4
          },
          {
            label: "Despesas e Custos",
            data: data.monthly?.despesas || [],
            backgroundColor: "#a61c30",
            borderRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: "top" } }
      }
    });

    // Chart 2: Historical Consolidated Result (reading from data.yearlyHistory)
    const history = data.yearlyHistory || [];
    const ctx2 = document.getElementById("chartHistoricoAnual").getContext("2d");
    if (chartHistoricoAnual) chartHistoricoAnual.destroy();

    chartHistoricoAnual = new Chart(ctx2, {
      type: "line",
      data: {
        labels: history.map(item => item.ano),
        datasets: [
          {
            label: "Resultado Líquido",
            data: history.map(item => item.resultado),
            borderColor: "#a61c30",
            backgroundColor: "rgba(166, 28, 48, 0.1)",
            tension: 0.3,
            fill: true
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: "top" } }
      }
    });
  } catch (err) {
    console.error("Erro ao carregar dashboard:", err);
  }
}

function formatPctBadge(pct) {
  if (pct === null || pct === undefined || Number.isNaN(pct)) return "";
  const isPos = pct >= 0;
  const color = isPos ? "#10b981" : "#dc2626";
  const sign = isPos ? "+" : "";
  return ` <small style="color:${color};">${sign}${pct.toFixed(2)}%</small>`;
}

async function loadMarketIndicators() {
  try {
    const res = await fetch("/api/market-indicators");
    if (!res.ok) return;
    const { ibov, usd, eur, selic } = await res.json();

    const intFormatter = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

    if (ibov) {
      document.getElementById("ind-ibov").innerHTML =
        `${intFormatter.format(ibov.value)} pts${formatPctBadge(ibov.pctChange)}`;
    }
    if (usd) {
      document.getElementById("ind-usd").innerHTML =
        `R$ ${numberFormatter.format(usd.value)}${formatPctBadge(usd.pctChange)}`;
    }
    if (eur) {
      document.getElementById("ind-eur").innerHTML =
        `R$ ${numberFormatter.format(eur.value)}${formatPctBadge(eur.pctChange)}`;
    }
    if (selic) {
      document.getElementById("ind-selic").textContent =
        `${numberFormatter.format(selic.value)}% a.a.`;
    }
  } catch (err) {
    console.error("Erro ao carregar indicadores de mercado:", err);
  }
}