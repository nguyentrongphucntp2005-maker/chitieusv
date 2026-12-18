(() => {
  const root = document.documentElement;
  root.classList.add("js"); // enables scroll-reveal animations safely (no-JS = no hiding)
  const STORAGE_SURVEY = "sv_survey_data_v1";
  const STORAGE_DIARY = "sv_diary_data_v1";

  /* ---------- Toast & Theme ---------- */
  const toastContainer = document.getElementById("toast-container");
  function showToast(msg) {
    const el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    toastContainer.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.2s ease";
      setTimeout(() => el.remove(), 220);
    }, 3000);
  }

  const themeToggle = document.getElementById("theme-toggle");
  function applyTheme(t) {
    if (t === "dark") root.setAttribute("data-theme", "dark");
    else root.removeAttribute("data-theme");
    localStorage.setItem("theme", t);
  }
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(localStorage.getItem("theme") || (prefersDark ? "dark" : "light"));
  themeToggle.addEventListener("click", () => {
    applyTheme(root.getAttribute("data-theme") === "dark" ? "light" : "dark");
  });

  /* ---------- Scroll Progress ---------- */
  const scrollProgress = document.getElementById("scroll-progress");
  window.addEventListener(
    "scroll",
    () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      scrollProgress.style.width = `${max > 0 ? (window.scrollY / max) * 100 : 0}%`;
    },
    { passive: true }
  );

  /* ---------- Currency Helper ---------- */
  const fmtVnd = (n) => `${Math.round(n).toLocaleString("vi-VN")} đ`;

  /* ---------- CPI Simulator ---------- */
  const simBudget = document.getElementById("sim-budget");
  const simBudgetLabel = document.getElementById("sim-budget-label");
  const simResult = document.getElementById("sim-result");

  function updateCpiSim() {
    const budget = Number(simBudget.value);
    simBudgetLabel.textContent = fmtVnd(budget);
    // CPI Vietnam 2024 (+3.63%) and 2025 (+3.31%), compounded ~7.06% over 2 years, or annual ~3.31%
    const extraAnnual = budget * 0.0331;
    const extraFood = budget * 0.4 * 0.0403;
    simResult.innerHTML =
      `Với mức chi <strong>${fmtVnd(budget)}/tháng</strong>, theo mức tăng CPI bình quân năm 2025 (<strong>+3,31%</strong>), chi phí sinh hoạt tăng thêm khoảng <strong>${fmtVnd(extraAnnual)}/tháng</strong> (~<strong>${fmtVnd(extraAnnual * 12)}/năm</strong>). Riêng nhóm ăn uống (áp lực tăng ~4,03% năm 2024) làm phần tiền ăn bị đội thêm khoảng <strong>${fmtVnd(extraFood)}/tháng</strong>.`;
  }
  simBudget.addEventListener("input", updateCpiSim);
  updateCpiSim();

  /* ---------- Demo Anonymous Group Dataset (clearly labeled) ---------- */
  const DEMO_SURVEY = [
    { year: "Năm 1", housing: "Ký túc xá", income: 3500, rent: 900, food: 1500, study: 450, shop: 550, save: 100, shortage: "Thỉnh thoảng", cause: "Ăn ngoài & trà sữa/cà phê nhiều" },
    { year: "Năm 2", housing: "Thuê trọ", income: 4500, rent: 1700, food: 1850, study: 500, shop: 650, save: 0, shortage: "Thường xuyên", cause: "Giá ăn uống & nhà trọ tăng (CPI)" },
    { year: "Năm 2", housing: "Thuê trọ", income: 4800, rent: 1650, food: 1750, study: 550, shop: 800, save: 150, shortage: "Thường xuyên", cause: "Chi tiêu cảm tính / mua sắm online" },
    { year: "Năm 3", housing: "Thuê trọ", income: 5500, rent: 1800, food: 1900, study: 600, shop: 700, save: 500, shortage: "Không", cause: "Không ghi chép & lập kế hoạch" },
    { year: "Năm 3", housing: "Thuê trọ", income: 4200, rent: 1600, food: 1700, study: 450, shop: 600, save: 0, shortage: "Thường xuyên", cause: "Chi phí phát sinh đột xuất (bệnh, sửa xe...)" },
    { year: "Năm 1", housing: "Ở cùng gia đình", income: 2800, rent: 200, food: 1200, study: 500, shop: 650, save: 250, shortage: "Thỉnh thoảng", cause: "Chi tiêu cảm tính / mua sắm online" },
    { year: "Năm 4+", housing: "Thuê trọ", income: 6000, rent: 1900, food: 2000, study: 600, shop: 800, save: 700, shortage: "Không", cause: "Chi phí phát sinh đột xuất (bệnh, sửa xe...)" },
    { year: "Năm 2", housing: "Thuê trọ", income: 4000, rent: 1550, food: 1650, study: 450, shop: 550, save: 50, shortage: "Thỉnh thoảng", cause: "Không ghi chép & lập kế hoạch" },
    { year: "Năm 3", housing: "Ký túc xá", income: 3800, rent: 800, food: 1650, study: 500, shop: 700, save: 150, shortage: "Thỉnh thoảng", cause: "Ăn ngoài & trà sữa/cà phê nhiều" },
    { year: "Năm 2", housing: "Thuê trọ", income: 4400, rent: 1650, food: 1750, study: 500, shop: 650, save: 50, shortage: "Thường xuyên", cause: "Giá ăn uống & nhà trọ tăng (CPI)" },
  ];

  function loadSurvey() {
    try {
      const raw = localStorage.getItem(STORAGE_SURVEY);
      return raw ? JSON.parse(raw) : [...DEMO_SURVEY];
    } catch {
      return [...DEMO_SURVEY];
    }
  }
  function saveSurvey() {
    localStorage.setItem(STORAGE_SURVEY, JSON.stringify(surveyData));
  }

  let surveyData = loadSurvey();

  /* ---------- Render Charts (Donut + Causes Bar) ---------- */
  function renderAnalytics() {
    const n = surveyData.length;
    document.getElementById("dataset-badge").textContent = `Dữ liệu tổng hợp ẩn danh (N = ${n} phiếu)`;

    const avg = (key) => (n ? surveyData.reduce((s, r) => s + Number(r[key] || 0), 0) / n : 0);
    const categories = [
      { label: "Nhà trọ & Điện nước", value: avg("rent"), color: "#0f766e" },
      { label: "Ăn uống & Cà phê", value: avg("food"), color: "#2563eb" },
      { label: "Học tập & Đi lại", value: avg("study"), color: "#7c3aed" },
      { label: "Mua sắm & Giải trí", value: avg("shop"), color: "#ea580c" },
      { label: "Tiết kiệm / Dự phòng", value: avg("save"), color: "#16a34a" },
    ];

    const total = categories.reduce((s, c) => s + c.value, 0) || 1;
    const svg = document.getElementById("donut-chart");
    const legend = document.getElementById("donut-legend");
    svg.innerHTML = "";
    legend.innerHTML = "";

    const cx = 110;
    const cy = 110;
    const r = 78;
    const circumference = 2 * Math.PI * r;
    let offset = 0;

    categories.forEach((cat) => {
      const frac = cat.value / total;
      const dash = frac * circumference;
      const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circle.setAttribute("cx", cx);
      circle.setAttribute("cy", cy);
      circle.setAttribute("r", r);
      circle.setAttribute("fill", "none");
      circle.setAttribute("stroke", cat.color);
      circle.setAttribute("stroke-width", "26");
      circle.setAttribute("stroke-dasharray", `${dash} ${circumference - dash}`);
      circle.setAttribute("stroke-dashoffset", String(-offset));
      circle.setAttribute("transform", `rotate(-90 ${cx} ${cy})`);
      svg.appendChild(circle);
      offset += dash;

      const row = document.createElement("div");
      row.className = "legend-row";
      row.innerHTML = `
        <span class="legend-left">
          <span class="legend-dot" style="background:${cat.color}"></span>
          <span>${cat.label}</span>
        </span>
        <strong>${Math.round(frac * 100)}% (${Math.round(cat.value).toLocaleString("vi-VN")}k)</strong>
      `;
      legend.appendChild(row);
    });

    const centerText = document.createElementNS("http://www.w3.org/2000/svg", "text");
    centerText.setAttribute("x", cx);
    centerText.setAttribute("y", cy - 4);
    centerText.setAttribute("text-anchor", "middle");
    centerText.setAttribute("fill", "currentColor");
    centerText.setAttribute("font-size", "16");
    centerText.setAttribute("font-weight", "800");
    centerText.textContent = `${Math.round(total).toLocaleString("vi-VN")}k`;

    const subText = document.createElementNS("http://www.w3.org/2000/svg", "text");
    subText.setAttribute("x", cx);
    subText.setAttribute("y", cy + 16);
    subText.setAttribute("text-anchor", "middle");
    subText.setAttribute("fill", "#64748b");
    subText.setAttribute("font-size", "11");
    subText.textContent = "TB / tháng";

    svg.appendChild(centerText);
    svg.appendChild(subText);

    // Shortage & Causes
    const shortageCount = surveyData.filter((r) => r.shortage !== "Không").length;
    const shortagePct = n ? Math.round((shortageCount / n) * 100) : 0;
    document.getElementById("shortage-rate-badge").textContent = `${shortagePct}% từng thiếu hụt`;

    const causeMap = new Map();
    surveyData.forEach((r) => {
      const c = r.cause || "Khác";
      causeMap.set(c, (causeMap.get(c) || 0) + 1);
    });
    const sortedCauses = Array.from(causeMap.entries()).sort((a, b) => b[1] - a[1]);

    const causesEl = document.getElementById("causes-chart");
    causesEl.innerHTML = "";
    sortedCauses.forEach(([label, count]) => {
      const pct = n ? Math.round((count / n) * 100) : 0;
      const row = document.createElement("div");
      row.className = "bar-row";
      row.innerHTML = `
        <div class="bar-label"><span></span><strong>${pct}% (${count} phiếu)</strong></div>
        <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
      `;
      row.querySelector("span").textContent = label;
      causesEl.appendChild(row);
    });
  }

  /* ---------- Upload CSV/JSON Group Survey & Export CSV ---------- */
  const datasetInput = document.getElementById("dataset-file-input");
  document.getElementById("upload-dataset-btn").addEventListener("click", () => datasetInput.click());

  datasetInput.addEventListener("change", async () => {
    const file = datasetInput.files[0];
    if (!file) return;
    const ext = file.name.split(".").pop().toLowerCase();
    try {
      const text = await file.text();
      let imported = [];
      if (ext === "json") {
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed)) imported = parsed;
      } else if (ext === "csv") {
        const lines = text.replace(/\r/g, "").split("\n").filter((l) => l.trim());
        lines.forEach((line, idx) => {
          const cols = line.split(",").map((c) => c.replace(/^"|"$/g, "").trim());
          if (idx === 0 && /year|năm/i.test(cols[0])) return;
          if (cols.length >= 9) {
            imported.push({
              year: cols[0] || "Năm 2",
              housing: cols[1] || "Thuê trọ",
              income: Number(cols[2]) || 4000,
              rent: Number(cols[3]) || 1500,
              food: Number(cols[4]) || 1500,
              study: Number(cols[5]) || 500,
              shop: Number(cols[6]) || 500,
              save: Number(cols[7]) || 0,
              shortage: cols[8] || "Thỉnh thoảng",
              cause: cols[9] || "Chi tiêu cảm tính / mua sắm online",
            });
          }
        });
      }
      if (!imported.length) {
        showToast("Không đọc được dòng dữ liệu hợp lệ từ file.");
        return;
      }
      surveyData = [...imported, ...surveyData];
      saveSurvey();
      renderAnalytics();
      showToast(`Đã nạp ${imported.length} phiếu ẩn danh từ "${file.name}".`);
    } catch {
      showToast("Lỗi định dạng tệp CSV/JSON.");
    } finally {
      datasetInput.value = "";
    }
  });

  document.getElementById("export-csv-btn").addEventListener("click", () => {
    const header = "Nam,HinhThucO,NguonTien_k,NhaTro_k,AnUong_k,HocTapDiLai_k,MuaSamGiaiTri_k,TietKiem_k,ThieuHut,NguyenNhan";
    const rows = surveyData.map((r) =>
      [r.year, r.housing, r.income, r.rent, r.food, r.study, r.shop, r.save, r.shortage, `"${String(r.cause).replace(/"/g, '""')}"`].join(",")
    );
    const csv = "\uFEFF" + [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "khao_sat_chi_tieu_sinh_vien_an_danh.csv";
    a.click();
    URL.revokeObjectURL(url);
  });

  /* ---------- Survey Form & Workspace Tabs ---------- */
  const wsTabs = document.querySelectorAll(".ws-tab");
  const wsPanels = {
    form: document.getElementById("ws-form"),
    diary: document.getElementById("ws-diary"),
  };
  wsTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      wsTabs.forEach((t) => t.classList.toggle("active", t === tab));
      Object.entries(wsPanels).forEach(([k, p]) => {
        if (k === tab.dataset.ws) p.removeAttribute("hidden");
        else p.setAttribute("hidden", "");
      });
    });
  });

  document.getElementById("survey-form").addEventListener("submit", (e) => {
    e.preventDefault();
    if (!document.getElementById("sv-consent").checked) {
      showToast("Vui lòng xác nhận đồng ý chia sẻ ẩn danh.");
      return;
    }
    const entry = {
      year: document.getElementById("sv-year").value,
      housing: document.getElementById("sv-housing").value,
      income: Number(document.getElementById("sv-income").value),
      rent: Number(document.getElementById("sv-rent").value),
      food: Number(document.getElementById("sv-food").value),
      study: Number(document.getElementById("sv-study").value),
      shop: Number(document.getElementById("sv-shop").value),
      save: Number(document.getElementById("sv-save").value),
      shortage: document.getElementById("sv-shortage").value,
      cause: document.getElementById("sv-cause").value,
    };
    surveyData.unshift(entry);
    saveSurvey();
    renderAnalytics();
    e.target.reset();
    showToast("Đã ghi nhận phiếu khảo sát ẩn danh vào biểu đồ!");
  });

  document.getElementById("reset-demo-btn").addEventListener("click", () => {
    surveyData = [...DEMO_SURVEY];
    saveSurvey();
    renderAnalytics();
    showToast("Đã khôi phục bộ dữ liệu mẫu gốc.");
  });

  /* ---------- Expense Diary ---------- */
  let diaryEntries = [];
  try {
    const raw = localStorage.getItem(STORAGE_DIARY);
    diaryEntries = raw ? JSON.parse(raw) : [
      { id: 1, note: "Cơm trưa căn tin", cat: "Ăn uống", amount: 35000, time: "Hôm nay" },
      { id: 2, note: "Gửi xe & in tài liệu", cat: "Học tập & Đi lại", amount: 22000, time: "Hôm nay" },
    ];
  } catch {
    diaryEntries = [];
  }

  function saveDiary() {
    localStorage.setItem(STORAGE_DIARY, JSON.stringify(diaryEntries));
  }

  function renderDiary() {
    const list = document.getElementById("dy-list");
    list.innerHTML = "";
    const total = diaryEntries.reduce((s, d) => s + Number(d.amount || 0), 0);
    document.getElementById("dy-total").textContent = fmtVnd(total);

    if (!diaryEntries.length) {
      const li = document.createElement("li");
      li.className = "muted-text";
      li.textContent = "Chưa có khoản chi nào được ghi.";
      list.appendChild(li);
      return;
    }

    diaryEntries.forEach((item) => {
      const li = document.createElement("li");
      li.className = "diary-item";

      const left = document.createElement("div");
      const strong = document.createElement("strong");
      strong.textContent = item.note;
      const meta = document.createElement("div");
      meta.className = "muted-text";
      meta.textContent = `${item.cat} · ${item.time}`;
      left.appendChild(strong);
      left.appendChild(meta);

      const right = document.createElement("div");
      right.style.display = "flex";
      right.style.alignItems = "center";
      right.style.gap = "0.6rem";
      const amt = document.createElement("strong");
      amt.textContent = fmtVnd(item.amount);
      const del = document.createElement("button");
      del.className = "link-btn";
      del.type = "button";
      del.textContent = "✕";
      del.addEventListener("click", () => {
        diaryEntries = diaryEntries.filter((d) => d.id !== item.id);
        saveDiary();
        renderDiary();
      });
      right.appendChild(amt);
      right.appendChild(del);

      li.appendChild(left);
      li.appendChild(right);
      list.appendChild(li);
    });
  }

  document.getElementById("diary-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const note = document.getElementById("dy-note").value.trim();
    const cat = document.getElementById("dy-cat").value;
    const amount = Number(document.getElementById("dy-amount").value);
    if (!note || !amount) return;
    diaryEntries.unshift({
      id: Date.now(),
      note,
      cat,
      amount,
      time: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
    });
    saveDiary();
    renderDiary();
    e.target.reset();
  });

  document.getElementById("dy-clear-btn").addEventListener("click", () => {
    diaryEntries = [];
    saveDiary();
    renderDiary();
  });

  /* ---------- Student Budget Planner ---------- */
  const plIncome = document.getElementById("pl-income");
  const plFixed = document.getElementById("pl-fixed");
  const plSavePct = document.getElementById("pl-save-pct");
  const plSavePctLabel = document.getElementById("pl-save-pct-label");
  const plResults = document.getElementById("planner-results");

  function updatePlanner() {
    const income = Math.max(0, Number(plIncome.value) || 0);
    const fixed = Math.max(0, Number(plFixed.value) || 0);
    const savePct = Number(plSavePct.value);
    plSavePctLabel.textContent = `${savePct}%`;

    const emergency = Math.round((income * savePct) / 100);
    const cpiBuffer = Math.round(income * 0.035); // ~3.5% CPI buffer
    const remain = Math.max(0, income - fixed - emergency - cpiBuffer);
    const dailyLimit = Math.round(remain / 30);
    const weeklyLimit = Math.round(remain / 4);

    plResults.innerHTML = `
      <div class="plan-box">
        <span>Quỹ dự phòng khẩn cấp (${savePct}%)</span>
        <strong>${fmtVnd(emergency)}</strong>
        <span>Tách sang tài khoản riêng ngay đầu tháng</span>
      </div>
      <div class="plan-box">
        <span>Đệm trượt giá theo CPI (~3,5%)</span>
        <strong>${fmtVnd(cpiBuffer)}</strong>
        <span>Phòng tăng giá ăn uống &amp; điện nước</span>
      </div>
      <div class="plan-box">
        <span>Hạn mức chi tiêu mỗi tuần</span>
        <strong>${fmtVnd(weeklyLimit)}</strong>
        <span>Cho ăn uống, đi lại &amp; giải trí</span>
      </div>
      <div class="plan-box">
        <span>Hạn mức an toàn mỗi ngày</span>
        <strong>${fmtVnd(dailyLimit)}</strong>
        <span>Giữ dưới mức này để không hụt cuối tháng</span>
      </div>
    `;
  }


  // ---------- Subscription tracker ----------
  const subscriptionsSum = 0;
  const SUBSCRIPTIONS = [
    { label: '4G – 4 000 đ/tháng', cost: 4000 },
    { label: 'Music – 2 500 subscription', cost: 2500 },
    { label: 'Cloud storage – 3 000 đ/tháng', cost: 3000 },
    { label: 'Learning app – 1 500 đ/tháng', cost: 1500 },
  ];

  function addSubscriptions() {
    document.getElementById('subscriptions-list').innerHTML = '';
    const list = document.createElement('ul');
    list.className = 'subscriptions-list';
    SUBSCRIPTIONS.forEach((sub) => {
      const opt = document.createElement('option');
      opt.value = sub.cost;
      opt.textContent = `${sub.label} – ${sub.cost} đ/tháng`;
      list.appendChild(opt);
    });
    document.getElementById('subscriptions-list').appendChild(list);

    document.getElementById('subscriptions-toggle').addEventListener('change', () => {
      const checked = document.getElementById('subscriptions-toggle').checked;
      if (checked) {
        subscriptionsSum += SUBSCRIPTIONS.reduce((sum, s) => sum + s.cost, 0);
        renderSubscriptions();
      } else {
        subscriptionsSum = 0;
        renderSubscriptions();
      }
    });
  }

  function renderSubscriptions() {
    const container = document.getElementById('subscriptions-output');
    if (!container) return;
    container.innerHTML = '';
    if (subscriptionsSum === 0) {
      container.innerHTML = '<li>Chưa chọn bất kỳ gói trừ tự động.</li>';
    } else {
      container.innerHTML = `
        <ul class="list-subscriptions">
          ${SUBSCRIPTIONS.map((s, i) => `
            <li>
              <label><input type="checkbox" data-idx="${i}" data-cost="${s.cost}"></label>
              <strong>${s.label}</strong>
            </li>
          `).join('')}
        </ul>
        <div class="total"><strong>${fmtVnd(subscriptionsSum)}</strong></div>
      `;
    }
  }

  // Hook into the tools-recommend cards
  document.querySelectorAll('.rec-card').forEach(card => {
    card.addEventListener('click', () => {
      const title = card.querySelector('h4').textContent || '';
      if (title.includes('Tách')) {
        document.getElementById('subscriptions-toggle').checked = true;
      } else if (title.includes('Quy')) {
        document.getElementById('subscriptions-toggle').checked = false;
      }
    });
  });

  // Initialize on load
  // ---------- Conversion tool ----------
  const convRates = {
    trà sữa: { hours: 4 },
    ship:    { hours: 2 },
    online:  { meals: 1 }
  };

  function convertToItem(name, priceVnd) {
    const rate = convRates[name];
    if (!rate) return '';
    if (rate.hours !== undefined) return `${name}: ${rate.hours} giờ làm thêm`;
    else return `${name}: ${rate.meals} bữa cơm trưa`;
  }

  document.getElementById('conv-item-name').addEventListener('input', e => {
    const name = document.getElementById('conv-item-name').value.trim().toLowerCase();
    document.getElementById('conv-price').focus();
  });

  document.getElementById('conv-price').addEventListener('input', e => {
    const price = Number(e.target.value);
    const result = convertToItem(document.getElementById('conv-item-name').value, price);
    document.getElementById('conv-result').textContent = result;
  });

  window.addEventListener('DOMContentLoaded', () => {
    renderAnalytics();
    renderDiary();
    updatePlanner();
    addSubscriptions();
    updateDailyLimit();
  })
}

// ---------- Daily limit for today ----------
function updateDailyLimit() {
  const diaryEntries = JSON.parse(localStorage.getItem(STORAGE_DIARY)) || [];
  // Filter entries for today ("Hôm nay") and category "Ăn uống"
  const todayEntries = diaryEntries.filter(e => e.time.includes('Hôm nay') && e.cat === 'Ăn uống');
  const totalSpentToday = todayEntries.reduce((s, e) => s + Number(e.amount || 0), 0);
  // Safe default daily limit (replace with real value if you have it)
  const dailyLimit = 5000;
  const remaining = Math.max(0, dailyLimit - totalSpentToday);
  document.getElementById('daily-limit').textContent = `Hạn mức an toàn/ngày: ${fmtVnd(dailyLimit)} đ`;
  // Update progress bar widths (simple heuristic)
  const greenBar = document.querySelector('.progress-bar--green');
  const yellowBar = document.querySelector('.progress-bar--yellow');
  const redBar = document.querySelector('.progress-bar--red');
  if (greenBar) greenBar.style.width = `${Math.min(100, (remaining / dailyLimit * 100))}%`;
  if (yellowBar) yellowBar.style.width = `${Math.min(100, ((remaining / dailyLimit) * 80))}%`;
  if (redBar) redBar.style.width = `${Math.min(100, ((remaining / dailyLimit) * 20))}%`;
}

  [plIncome, plFixed, plSavePct].forEach((el) => el.addEventListener("input", updatePlanner));

  /* Initial Render */
  renderAnalytics();
  renderDiary();
  updatePlanner();

  /* ---------- Scroll Reveal ---------- */
  const revealSections = document.querySelectorAll(".section");
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: "0px 0px -40px 0px" }
  );
  revealSections.forEach((sec) => revealObserver.observe(sec));
})();
