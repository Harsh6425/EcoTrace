// ============================================================
// EcoTrace — Main Application Controller
// SPA navigation, state management, data persistence
// ============================================================

class EcoTraceApp {
  constructor() {
    this.currentScreen = "onboarding-1";
    this.activities = [];
    this.profile = {};
    this.editingActivity = null;
    this.init();
  }

  init() {
    this.loadData();

    // If user has completed onboarding, go to dashboard
    if (this.profile.onboarded) {
      this.currentScreen = "dashboard";
    }

    // Setup navigation
    this.setupNavigation();
    this.showScreen(this.currentScreen);

    // Handle back button
    window.addEventListener("hashchange", () => {
      const screen = location.hash.slice(1) || (this.profile.onboarded ? "dashboard" : "onboarding-1");
      this.showScreen(screen);
    });

    // Update clock
    this.updateGreeting();
    setInterval(() => this.updateGreeting(), 60000);
  }

  // ──────────── Data Persistence ────────────

  loadData() {
    const acts = localStorage.getItem("ecotrace_activities");
    this.activities = acts ? JSON.parse(acts) : [];

    const prof = localStorage.getItem("ecotrace_profile");
    this.profile = prof ? JSON.parse(prof) : {
      name: "",
      region: "global",
      transportMode: "car_petrol",
      dietType: "omnivore",
      reductionGoal: 20,
      baseline: 15,
      onboarded: false
    };

    // Set calculator region
    if (this.profile.region) {
      calculator.region = this.profile.region;
    }
  }

  saveActivities() {
    localStorage.setItem("ecotrace_activities", JSON.stringify(this.activities));
  }

  saveProfile() {
    localStorage.setItem("ecotrace_profile", JSON.stringify(this.profile));
  }

  // ──────────── Navigation ────────────

  setupNavigation() {
    // Bottom nav
    document.querySelectorAll(".nav-item").forEach(item => {
      item.addEventListener("click", (e) => {
        e.preventDefault();
        const target = item.dataset.screen;
        if (target) this.navigateTo(target);
      });
    });

    // Onboarding buttons
    document.getElementById("onb-next-1")?.addEventListener("click", () => this.navigateTo("onboarding-2"));
    document.getElementById("onb-next-2")?.addEventListener("click", () => this.navigateTo("onboarding-3"));
    document.getElementById("onb-back-2")?.addEventListener("click", () => this.navigateTo("onboarding-1"));
    document.getElementById("onb-back-3")?.addEventListener("click", () => this.navigateTo("onboarding-2"));
    document.getElementById("onb-finish")?.addEventListener("click", () => this.completeOnboarding());

    // Add activity button
    document.getElementById("fab-add")?.addEventListener("click", () => this.navigateTo("add-activity"));
    document.getElementById("add-cancel")?.addEventListener("click", () => this.navigateTo("dashboard"));

    // Quick-add
    this.renderQuickAdd();

    // Add activity form category selection
    document.querySelectorAll(".cat-option").forEach(opt => {
      opt.addEventListener("click", () => this.selectCategory(opt.dataset.category));
    });

    // Activity form submit
    document.getElementById("activity-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      this.saveActivity();
    });

    // Seed demo data button
    document.getElementById("btn-seed-data")?.addEventListener("click", () => {
      this.seedDemoData();
      this.navigateTo("dashboard");
    });

    // Reset data button
    document.getElementById("btn-reset-data")?.addEventListener("click", () => {
      if (confirm("Are you sure? This will delete all your data.")) {
        localStorage.clear();
        location.reload();
      }
    });

    // Export button
    document.getElementById("btn-export")?.addEventListener("click", () => this.exportData());

    // Goal slider
    const goalSlider = document.getElementById("goal-slider");
    const goalDisplay = document.getElementById("goal-value-display");
    if (goalSlider && goalDisplay) {
      goalSlider.addEventListener("input", () => {
        goalDisplay.textContent = `${goalSlider.value}%`;
        this.profile.reductionGoal = parseInt(goalSlider.value);
        this.saveProfile();
      });
    }

    // Region select
    document.getElementById("region-select")?.addEventListener("change", (e) => {
      this.profile.region = e.target.value;
      calculator.region = e.target.value;
      this.saveProfile();
      this.refreshDashboard();
    });
  }

  navigateTo(screen) {
    location.hash = screen;
    this.showScreen(screen);
  }

  showScreen(screen) {
    this.currentScreen = screen;

    // Hide all screens
    document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));

    // Show target
    const target = document.getElementById(`screen-${screen}`);
    if (target) {
      target.classList.add("active");
      // Trigger entrance animation
      target.style.animation = "none";
      target.offsetHeight; // force reflow
      target.style.animation = "fadeSlideUp 0.3s ease-out";
    }

    // Update bottom nav
    document.querySelectorAll(".nav-item").forEach(item => {
      item.classList.toggle("active", item.dataset.screen === screen);
    });

    // Show/hide bottom nav and FAB
    const isOnboarding = screen.startsWith("onboarding");
    const isAddActivity = screen === "add-activity";
    document.getElementById("bottom-nav")?.classList.toggle("hidden", isOnboarding || isAddActivity);
    document.getElementById("fab-add")?.classList.toggle("hidden", isOnboarding || isAddActivity);

    // Render screen content
    switch (screen) {
      case "dashboard":
        this.refreshDashboard();
        break;
      case "activity-log":
        this.renderActivityLog();
        break;
      case "insights":
        this.renderInsights();
        break;
      case "achievements":
        this.renderAchievements();
        break;
      case "profile":
        this.renderProfile();
        break;
      case "add-activity":
        this.prepareAddActivity();
        break;
    }
  }

  // ──────────── Onboarding ────────────

  completeOnboarding() {
    const nameInput = document.getElementById("onb-name");
    const regionSelect = document.getElementById("onb-region");
    const goalSliderOnb = document.getElementById("onb-goal-slider");

    this.profile.name = nameInput?.value || "User";
    this.profile.region = regionSelect?.value || "global";
    this.profile.reductionGoal = parseInt(goalSliderOnb?.value || 20);
    this.profile.onboarded = true;
    this.profile.joinDate = new Date().toISOString().split("T")[0];

    // Get diet preference
    const dietRadio = document.querySelector('input[name="diet"]:checked');
    this.profile.dietType = dietRadio?.value || "omnivore";

    // Get transport preference
    const transportRadio = document.querySelector('input[name="transport"]:checked');
    this.profile.transportMode = transportRadio?.value || "car_petrol";

    calculator.region = this.profile.region;
    this.saveProfile();

    // Seed some sample data for demo
    this.seedDemoData();

    this.navigateTo("dashboard");
  }

  // ──────────── Dashboard ────────────

  refreshDashboard() {
    this.updateGreeting();

    const today = new Date().toISOString().split("T")[0];
    const todayActivities = this.activities.filter(a => a.date === today);
    const todayTotal = calculator.getTotal(todayActivities);

    // Big number
    const bigNum = document.getElementById("today-total");
    if (bigNum) {
      this.animateNumber(bigNum, todayTotal);
    }

    // Trend sparkline (last 7 days)
    const dailyTotals = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split("T")[0];
      const dayActs = this.activities.filter(a => a.date === dateStr);
      dailyTotals.push(calculator.getTotal(dayActs));
    }
    charts.sparkline("sparkline-week", dailyTotals, { color: "#52B788", width: 120, height: 40 });

    // Weekly total
    const weekActivities = calculator.getActivitiesForPeriod(this.activities, 7);
    const weekTotal = calculator.getTotal(weekActivities);
    const weekTotalEl = document.getElementById("week-total");
    if (weekTotalEl) weekTotalEl.textContent = `${weekTotal.toFixed(1)} kg this week`;

    // Comparison
    const comparison = calculator.compareToAverage(todayTotal, this.profile.region);
    const compEl = document.getElementById("comparison-text");
    if (compEl) {
      compEl.textContent = comparison.label;
      compEl.className = `comparison-badge ${comparison.percentDiff <= 0 ? "good" : "warning"}`;
    }

    // Category donut
    const byCategory = calculator.aggregateByCategory(todayActivities);
    charts.donut("donut-today", byCategory, {}, { size: 220 });

    // Quick-add section
    this.renderQuickAdd();

    // Streak
    const streakEl = document.getElementById("streak-count");
    if (streakEl) streakEl.textContent = gamification.state.streak;

    // Level
    const levelInfo = gamification.getLevel();
    const levelEl = document.getElementById("level-name");
    if (levelEl) levelEl.textContent = `${levelInfo.icon} ${levelInfo.name}`;
    const levelPtsEl = document.getElementById("level-points");
    if (levelPtsEl) levelPtsEl.textContent = `${gamification.state.points} pts`;

    // Top suggestion
    const insights = insightEngine.generateInsights(this.activities, this.profile);
    const suggestion = insights.find(i => i.type === "suggestion") || insights[0];
    if (suggestion) {
      const tipCard = document.getElementById("tip-card");
      if (tipCard) {
        tipCard.innerHTML = `
          <div class="tip-icon">${suggestion.icon}</div>
          <div class="tip-content">
            <div class="tip-title">${suggestion.title}</div>
            <div class="tip-text">${suggestion.text}</div>
          </div>
        `;
      }
    }

    // Today's activity timeline (last 5)
    this.renderTodayTimeline(todayActivities);
  }

  renderTodayTimeline(activities) {
    const container = document.getElementById("today-timeline");
    if (!container) return;

    if (activities.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📋</div>
          <p>No activities logged today. Tap + to add one!</p>
        </div>
      `;
      return;
    }

    const sorted = [...activities].reverse().slice(0, 5);
    container.innerHTML = sorted.map(a => {
      const factorInfo = calculator.getFactorInfo(a.category, a.type);
      const co2e = calculator.calculateActivity(a);
      return `
        <div class="timeline-item" data-id="${a.id}">
          <div class="timeline-icon">${factorInfo?.icon || "📌"}</div>
          <div class="timeline-body">
            <div class="timeline-label">${a.description || factorInfo?.label || a.type}</div>
            <div class="timeline-meta">${a.quantity} ${factorInfo?.unit || ""}</div>
          </div>
          <div class="timeline-co2 ${co2e > 3 ? 'high' : co2e > 1 ? 'medium' : 'low'}">${co2e.toFixed(1)} kg</div>
        </div>
      `;
    }).join("");
  }

  // ──────────── Quick-Add ────────────

  renderQuickAdd() {
    const container = document.getElementById("quick-add-grid");
    if (!container) return;

    container.innerHTML = QUICK_ADD_TEMPLATES.map(t => `
      <button class="quick-add-btn" data-template="${t.id}" title="${t.label}">
        <span class="qa-icon">${t.icon}</span>
        <span class="qa-label">${t.label}</span>
      </button>
    `).join("");

    container.querySelectorAll(".quick-add-btn").forEach(btn => {
      btn.addEventListener("click", () => this.quickAdd(btn.dataset.template));
    });
  }

  quickAdd(templateId) {
    const template = QUICK_ADD_TEMPLATES.find(t => t.id === templateId);
    if (!template) return;

    const activity = {
      id: Date.now(),
      date: new Date().toISOString().split("T")[0],
      category: template.category,
      type: template.type,
      quantity: template.defaultQuantity,
      description: template.label,
      co2e: calculator.calculate(template.category, template.type, template.defaultQuantity).co2e,
      time: new Date().toTimeString().slice(0, 5)
    };

    this.activities.push(activity);
    this.saveActivities();

    const result = gamification.processActivity(activity, this.activities);

    // Show toast
    this.showToast(`+${activity.co2e.toFixed(1)} kg CO₂e logged! (+${result.pointsEarned} pts)`);

    // Check for badge celebrations
    if (result.newBadges.length > 0) {
      setTimeout(() => {
        this.celebrateBadge(result.newBadges[0]);
      }, 800);
    }

    if (result.levelUp) {
      setTimeout(() => {
        this.showToast(`🎉 Level Up! You're now a ${result.newLevel.name}!`, "success");
      }, 1500);
    }

    this.refreshDashboard();
  }

  // ──────────── Add Activity ────────────

  prepareAddActivity() {
    const form = document.getElementById("activity-form");
    if (form) form.reset();

    // Set today's date
    const dateInput = document.getElementById("activity-date");
    if (dateInput) dateInput.value = new Date().toISOString().split("T")[0];

    // Reset category selection
    document.querySelectorAll(".cat-option").forEach(o => o.classList.remove("selected"));
    document.getElementById("type-select-group")?.classList.add("hidden");
    document.getElementById("activity-quantity-group")?.classList.add("hidden");
    document.getElementById("live-calc")?.classList.add("hidden");

    this.editingActivity = null;
  }

  selectCategory(category) {
    document.querySelectorAll(".cat-option").forEach(o => o.classList.remove("selected"));
    document.querySelector(`.cat-option[data-category="${category}"]`)?.classList.add("selected");

    // Populate type dropdown
    const typeSelect = document.getElementById("activity-type");
    const typeGroup = document.getElementById("type-select-group");
    const qtyGroup = document.getElementById("activity-quantity-group");
    const liveCalc = document.getElementById("live-calc");

    if (typeSelect) {
      const types = EMISSION_FACTORS[category]?.types || {};
      typeSelect.innerHTML = `<option value="">Choose type...</option>` +
        Object.entries(types).map(([key, t]) => `<option value="${key}">${t.icon} ${t.label} (${t.factor} per ${t.unit})</option>`).join("");

      typeSelect.onchange = () => {
        const type = typeSelect.value;
        if (type) {
          qtyGroup?.classList.remove("hidden");
          const info = types[type];
          document.getElementById("quantity-unit").textContent = info.unit;
          this.updateLiveCalc(category, type);
        }
      };
    }

    typeGroup?.classList.remove("hidden");

    // Update live calculation on quantity change
    document.getElementById("activity-quantity")?.addEventListener("input", () => {
      const type = typeSelect?.value;
      if (type) this.updateLiveCalc(category, type);
    });
  }

  updateLiveCalc(category, type) {
    const qty = parseFloat(document.getElementById("activity-quantity")?.value) || 0;
    const liveCalc = document.getElementById("live-calc");
    const liveVal = document.getElementById("live-calc-value");

    if (qty > 0 && liveCalc && liveVal) {
      const result = calculator.calculate(category, type, qty);
      liveVal.textContent = `${result.co2e.toFixed(2)} kg CO₂e`;
      liveCalc.classList.remove("hidden");

      const eqs = calculator.getEquivalents(result.co2e);
      const eqEl = document.getElementById("live-calc-equiv");
      if (eqEl && eqs.length > 0) {
        eqEl.textContent = `≈ ${eqs[0].value} ${eqs[0].label} ${eqs[0].icon}`;
      }
    }
  }

  saveActivity() {
    const category = document.querySelector(".cat-option.selected")?.dataset.category;
    const type = document.getElementById("activity-type")?.value;
    const quantity = parseFloat(document.getElementById("activity-quantity")?.value);
    const date = document.getElementById("activity-date")?.value;
    const description = document.getElementById("activity-desc")?.value;

    if (!category || !type || !quantity || !date) {
      this.showToast("Please fill in all required fields", "error");
      return;
    }

    const co2e = calculator.calculate(category, type, quantity).co2e;

    if (this.editingActivity) {
      // Update existing
      const idx = this.activities.findIndex(a => a.id === this.editingActivity);
      if (idx >= 0) {
        this.activities[idx] = { ...this.activities[idx], category, type, quantity, date, description, co2e };
      }
      this.editingActivity = null;
    } else {
      // New activity
      const activity = {
        id: Date.now(),
        date,
        category,
        type,
        quantity,
        description: description || calculator.getFactorInfo(category, type)?.label || type,
        co2e,
        time: new Date().toTimeString().slice(0, 5)
      };
      this.activities.push(activity);

      const result = gamification.processActivity(activity, this.activities);
      this.showToast(`Activity logged! +${result.pointsEarned} pts`, "success");

      if (result.newBadges.length > 0) {
        setTimeout(() => this.celebrateBadge(result.newBadges[0]), 800);
      }
    }

    this.saveActivities();
    this.navigateTo("dashboard");
  }

  // ──────────── Activity Log ────────────

  renderActivityLog() {
    const container = document.getElementById("activity-list");
    if (!container) return;

    const sorted = [...this.activities].sort((a, b) => b.date.localeCompare(a.date) || (b.time || "").localeCompare(a.time || ""));

    if (sorted.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📝</div>
          <p>No activities logged yet. Start tracking to see your history!</p>
        </div>
      `;
      return;
    }

    // Group by date
    const grouped = {};
    sorted.forEach(a => {
      if (!grouped[a.date]) grouped[a.date] = [];
      grouped[a.date].push(a);
    });

    container.innerHTML = Object.entries(grouped).map(([date, acts]) => {
      const dayTotal = acts.reduce((s, a) => s + (a.co2e || calculator.calculateActivity(a)), 0);
      const dateObj = new Date(date + "T12:00:00");
      const dateLabel = dateObj.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

      return `
        <div class="log-date-group">
          <div class="log-date-header">
            <span class="log-date">${dateLabel}</span>
            <span class="log-date-total">${dayTotal.toFixed(1)} kg</span>
          </div>
          ${acts.map(a => {
            const info = calculator.getFactorInfo(a.category, a.type);
            const catColor = CATEGORY_COLORS[a.category]?.main || "#aaa";
            return `
              <div class="log-item" data-id="${a.id}">
                <div class="log-item-icon" style="background: ${catColor}20; color: ${catColor}">${info?.icon || "📌"}</div>
                <div class="log-item-body">
                  <div class="log-item-title">${a.description || info?.label || a.type}</div>
                  <div class="log-item-meta">${a.quantity} ${info?.unit || ""} • ${a.time || ""}</div>
                </div>
                <div class="log-item-actions">
                  <span class="log-item-co2">${(a.co2e || calculator.calculateActivity(a)).toFixed(1)} kg</span>
                  <button class="btn-icon btn-delete" data-id="${a.id}" title="Delete">✕</button>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `;
    }).join("");

    // Delete handlers
    container.querySelectorAll(".btn-delete").forEach(btn => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        this.deleteActivity(parseInt(btn.dataset.id));
      });
    });

    // Log summary
    const totalEl = document.getElementById("log-total");
    if (totalEl) {
      const total = calculator.getTotal(this.activities);
      totalEl.textContent = `${total.toFixed(1)} kg CO₂e total (${this.activities.length} activities)`;
    }

    // Category filter chips
    this.renderLogFilters();
  }

  renderLogFilters() {
    const container = document.getElementById("log-filters");
    if (!container) return;

    const cats = ["all", ...Object.keys(EMISSION_FACTORS)];
    container.innerHTML = cats.map(cat => {
      const info = cat === "all" ? { label: "All", icon: "📋" } : EMISSION_FACTORS[cat];
      return `<button class="filter-chip ${cat === 'all' ? 'active' : ''}" data-filter="${cat}">${info.icon} ${info.label}</button>`;
    }).join("");

    container.querySelectorAll(".filter-chip").forEach(chip => {
      chip.addEventListener("click", () => {
        container.querySelectorAll(".filter-chip").forEach(c => c.classList.remove("active"));
        chip.classList.add("active");
        this.filterActivities(chip.dataset.filter);
      });
    });
  }

  filterActivities(category) {
    const items = document.querySelectorAll(".log-item");
    items.forEach(item => {
      if (category === "all") {
        item.style.display = "";
      } else {
        const act = this.activities.find(a => a.id === parseInt(item.dataset.id));
        item.style.display = act?.category === category ? "" : "none";
      }
    });
  }

  deleteActivity(id) {
    this.activities = this.activities.filter(a => a.id !== id);
    this.saveActivities();
    this.renderActivityLog();
    this.showToast("Activity deleted");
  }

  // ──────────── Insights ────────────

  renderInsights() {
    const insights = insightEngine.generateInsights(this.activities, this.profile);

    const container = document.getElementById("insights-list");
    if (container) {
      container.innerHTML = insights.map(insight => `
        <div class="insight-card insight-${insight.type}">
          <div class="insight-icon">${insight.icon}</div>
          <div class="insight-body">
            <div class="insight-title">${insight.title}</div>
            <div class="insight-text">${insight.text}</div>
            ${insight.saving ? `<div class="insight-saving">Save ${insight.saving.toFixed(1)} kg CO₂e</div>` : ""}
          </div>
        </div>
      `).join("");
    }

    // Monthly donut
    const monthActs = calculator.getActivitiesForPeriod(this.activities, 30);
    const monthByCategory = calculator.aggregateByCategory(monthActs);
    charts.donut("donut-month", monthByCategory, {}, { size: 240 });

    // Weekly trend bar chart
    const weeklyData = calculator.getWeeklyTotals(this.activities, 4);
    charts.stackedBar("bar-weekly", weeklyData, { height: 200 });

    // Goal progress ring
    if (this.profile.reductionGoal) {
      const baseline = this.profile.baseline || 15;
      const currentAvg = calculator.getDailyAverage(this.activities, 30);
      const targetAvg = baseline * (1 - this.profile.reductionGoal / 100);
      const progress = Math.min(1, Math.max(0, (baseline - currentAvg) / (baseline - targetAvg)));
      charts.progressRing("progress-goal", progress * 100, 100, {
        size: 100,
        color: progress >= 1 ? "#2D6A4F" : "#52B788"
      });
      const goalLabel = document.getElementById("goal-progress-label");
      if (goalLabel) goalLabel.textContent = `${Math.round(progress * 100)}% of ${this.profile.reductionGoal}% goal`;
    }

    // Comparison
    const dailyAvg = calculator.getDailyAverage(this.activities, 30);
    const comparison = calculator.compareToAverage(dailyAvg, this.profile.region);
    const compEl = document.getElementById("insight-comparison");
    if (compEl) {
      compEl.innerHTML = `
        <div class="comparison-row">
          <span>Your daily avg</span>
          <strong>${dailyAvg.toFixed(1)} kg</strong>
        </div>
        <div class="comparison-row">
          <span>${comparison.flag} ${comparison.country} avg</span>
          <strong>${comparison.average.toFixed(1)} kg</strong>
        </div>
        <div class="comparison-badge ${comparison.percentDiff <= 0 ? 'good' : 'warning'}">
          ${comparison.label}
        </div>
      `;
    }

    // Eco tip
    const tip = insightEngine.getRandomTip();
    const tipEl = document.getElementById("eco-tip");
    if (tipEl) {
      tipEl.innerHTML = `<span class="tip-icon">${tip.icon}</span> <span>${tip.text}</span>`;
    }
  }

  // ──────────── Achievements ────────────

  renderAchievements() {
    const badges = gamification.getAllBadges();
    const summary = gamification.getBadgeSummary();
    const level = gamification.getLevel();
    const progress = gamification.getLevelProgress();

    // Level display
    const levelEl = document.getElementById("ach-level");
    if (levelEl) {
      levelEl.innerHTML = `
        <div class="level-icon">${level.icon}</div>
        <div class="level-info">
          <div class="level-name">${level.name}</div>
          <div class="level-pts">${gamification.state.points} points</div>
        </div>
      `;
    }

    // Level progress bar
    const progressBar = document.getElementById("level-progress-bar");
    if (progressBar) {
      progressBar.style.width = `${progress}%`;
      progressBar.style.background = level.color;
    }
    const progressLabel = document.getElementById("level-progress-label");
    if (progressLabel) {
      const nextLevel = LEVELS.find(l => l.level === level.level + 1);
      progressLabel.textContent = nextLevel ? `${nextLevel.minPoints - gamification.state.points} pts to ${nextLevel.name}` : "Max level!";
    }

    // Stats
    const statsEl = document.getElementById("ach-stats");
    if (statsEl) {
      statsEl.innerHTML = `
        <div class="stat-item"><div class="stat-value">${gamification.state.streak}</div><div class="stat-label">Day Streak</div></div>
        <div class="stat-item"><div class="stat-value">${gamification.state.totalActivities}</div><div class="stat-label">Activities</div></div>
        <div class="stat-item"><div class="stat-value">${summary.unlocked}/${summary.total}</div><div class="stat-label">Badges</div></div>
      `;
    }

    // Badge grid
    const badgeGrid = document.getElementById("badge-grid");
    if (badgeGrid) {
      const categories = ["streak", "milestone", "behavior", "challenge"];
      badgeGrid.innerHTML = categories.map(cat => {
        const catBadges = badges.filter(b => b.category === cat);
        return `
          <div class="badge-category">
            <h4 class="badge-cat-title">${cat.charAt(0).toUpperCase() + cat.slice(1)}</h4>
            <div class="badge-row">
              ${catBadges.map(b => `
                <div class="badge-item ${b.unlocked ? 'unlocked' : 'locked'}" title="${b.description}">
                  <div class="badge-icon">${b.unlocked ? b.icon : '🔒'}</div>
                  <div class="badge-name">${b.name}</div>
                  <div class="badge-desc">${b.description}</div>
                </div>
              `).join("")}
            </div>
          </div>
        `;
      }).join("");
    }

    // Weekly challenge
    const challenge = gamification.getCurrentChallenge();
    const challengeEl = document.getElementById("weekly-challenge");
    if (challengeEl && challenge) {
      challengeEl.innerHTML = `
        <div class="challenge-icon">${challenge.icon}</div>
        <div class="challenge-body">
          <div class="challenge-name">${challenge.name}</div>
          <div class="challenge-desc">${challenge.description}</div>
        </div>
      `;
    }
  }

  // ──────────── Profile ────────────

  renderProfile() {
    const nameEl = document.getElementById("profile-name");
    if (nameEl) nameEl.textContent = this.profile.name || "EcoTracer";

    const joinEl = document.getElementById("profile-join-date");
    if (joinEl) joinEl.textContent = `Joined ${this.profile.joinDate || "today"}`;

    // Stats
    const total = calculator.getTotal(this.activities);
    const dailyAvg = calculator.getDailyAverage(this.activities, 30);
    const daysActive = new Set(this.activities.map(a => a.date)).size;
    const equivalents = calculator.getEquivalents(total);

    const statsEl = document.getElementById("profile-stats");
    if (statsEl) {
      statsEl.innerHTML = `
        <div class="prof-stat"><div class="prof-stat-val">${total.toFixed(1)} kg</div><div class="prof-stat-label">Total CO₂e Tracked</div></div>
        <div class="prof-stat"><div class="prof-stat-val">${dailyAvg.toFixed(1)} kg</div><div class="prof-stat-label">Daily Average</div></div>
        <div class="prof-stat"><div class="prof-stat-val">${daysActive}</div><div class="prof-stat-label">Days Active</div></div>
        <div class="prof-stat"><div class="prof-stat-val">${this.activities.length}</div><div class="prof-stat-label">Activities Logged</div></div>
      `;
    }

    // Equivalents
    const eqEl = document.getElementById("profile-equivalents");
    if (eqEl) {
      eqEl.innerHTML = equivalents.map(eq => `
        <div class="eq-item">${eq.icon} ${eq.value} ${eq.label}</div>
      `).join("");
    }

    // Goal slider
    const goalSlider = document.getElementById("goal-slider");
    const goalDisplay = document.getElementById("goal-value-display");
    if (goalSlider) goalSlider.value = this.profile.reductionGoal || 20;
    if (goalDisplay) goalDisplay.textContent = `${this.profile.reductionGoal || 20}%`;

    // Region select
    const regionSelect = document.getElementById("region-select");
    if (regionSelect) regionSelect.value = this.profile.region || "global";
  }

  // ──────────── Demo Data ────────────

  seedDemoData() {
    const today = new Date();
    const types = [
      { category: "transportation", type: "car_petrol", qty: [10, 25, 35], desc: "Commute to work" },
      { category: "transportation", type: "bus", qty: [5, 10, 15], desc: "Bus ride" },
      { category: "transportation", type: "bicycle", qty: [3, 5, 8], desc: "Bike ride" },
      { category: "transportation", type: "train", qty: [15, 30, 50], desc: "Train journey" },
      { category: "food", type: "beef", qty: [0.2, 0.3, 0.4], desc: "Beef meal" },
      { category: "food", type: "chicken", qty: [0.2, 0.3], desc: "Chicken lunch" },
      { category: "food", type: "plant_based_meal", qty: [1], desc: "Veggie meal" },
      { category: "food", type: "coffee", qty: [1, 2, 3], desc: "Coffee" },
      { category: "food", type: "average_meal", qty: [1], desc: "Regular meal" },
      { category: "energy", type: "electricity", qty: [8, 12, 15], desc: "Home electricity" },
      { category: "energy", type: "natural_gas", qty: [5, 10, 15], desc: "Gas heating" },
      { category: "goods", type: "streaming", qty: [1, 2, 3], desc: "Streaming" },
      { category: "goods", type: "clothing_cotton", qty: [1], desc: "New t-shirt" }
    ];

    const demoActivities = [];
    for (let d = 13; d >= 0; d--) {
      const date = new Date(today);
      date.setDate(date.getDate() - d);
      const dateStr = date.toISOString().split("T")[0];

      // 3-6 activities per day
      const count = 3 + Math.floor(Math.random() * 4);
      const usedTypes = new Set();

      for (let i = 0; i < count; i++) {
        let typeInfo;
        do {
          typeInfo = types[Math.floor(Math.random() * types.length)];
        } while (usedTypes.has(typeInfo.type) && usedTypes.size < types.length);
        usedTypes.add(typeInfo.type);

        const qty = typeInfo.qty[Math.floor(Math.random() * typeInfo.qty.length)];
        const co2e = calculator.calculate(typeInfo.category, typeInfo.type, qty).co2e;

        demoActivities.push({
          id: Date.now() + d * 1000 + i,
          date: dateStr,
          category: typeInfo.category,
          type: typeInfo.type,
          quantity: qty,
          description: typeInfo.desc,
          co2e,
          time: `${8 + Math.floor(Math.random() * 12)}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}`
        });
      }
    }

    this.activities = demoActivities;
    this.saveActivities();

    // Process for gamification
    gamification.state.totalActivities = demoActivities.length;
    gamification.state.points = demoActivities.length * 10 + 50;
    gamification.state.streak = 7;
    gamification.state.lastLogDate = today.toISOString().split("T")[0];
    gamification.state.unlockedBadges = ["first_log", "streak_3", "streak_7"];
    gamification.state.transitCount = 4;
    gamification.state.greenTransportCount = 3;
    gamification.saveState();

    this.showToast("Demo data loaded! 🌱", "success");
  }

  // ──────────── Utilities ────────────

  animateNumber(el, target) {
    const start = parseFloat(el.textContent) || 0;
    const diff = target - start;
    const duration = 600;
    const startTime = performance.now();

    const animate = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = start + diff * eased;
      el.textContent = current.toFixed(1);
      if (progress < 1) requestAnimationFrame(animate);
    };

    requestAnimationFrame(animate);
  }

  showToast(message, type = "info") {
    const existing = document.querySelector(".toast");
    if (existing) existing.remove();

    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add("show"));

    setTimeout(() => {
      toast.classList.remove("show");
      setTimeout(() => toast.remove(), 300);
    }, 2500);
  }

  celebrateBadge(badge) {
    const overlay = document.createElement("div");
    overlay.className = "celebration-overlay";
    overlay.innerHTML = `
      <div class="celebration-card">
        <div class="celebration-confetti"></div>
        <div class="celebration-icon">${badge.icon}</div>
        <div class="celebration-title">Badge Unlocked!</div>
        <div class="celebration-name">${badge.name}</div>
        <div class="celebration-desc">${badge.description}</div>
        <button class="btn btn-primary celebration-close">Awesome!</button>
      </div>
    `;
    document.body.appendChild(overlay);

    requestAnimationFrame(() => overlay.classList.add("show"));

    // Create confetti particles
    this.createConfetti(overlay.querySelector(".celebration-confetti"));

    overlay.querySelector(".celebration-close").addEventListener("click", () => {
      overlay.classList.remove("show");
      setTimeout(() => overlay.remove(), 300);
    });
  }

  createConfetti(container) {
    const colors = ["#2D6A4F", "#52B788", "#74C69D", "#95D5B2", "#F4A261", "#FFD700"];
    for (let i = 0; i < 30; i++) {
      const particle = document.createElement("div");
      particle.className = "confetti-particle";
      particle.style.cssText = `
        left: ${Math.random() * 100}%;
        background: ${colors[Math.floor(Math.random() * colors.length)]};
        animation-delay: ${Math.random() * 0.5}s;
        animation-duration: ${1 + Math.random()}s;
      `;
      container.appendChild(particle);
    }
  }

  exportData() {
    const data = {
      profile: this.profile,
      activities: this.activities,
      gamification: gamification.state,
      exportDate: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ecotrace-export-${new Date().toISOString().split("T")[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);

    this.showToast("Data exported! 📥", "success");
  }

  updateGreeting() {
    const el = document.getElementById("greeting");
    if (!el) return;

    const hour = new Date().getHours();
    let greeting;
    if (hour < 12) greeting = "Good morning";
    else if (hour < 17) greeting = "Good afternoon";
    else greeting = "Good evening";

    el.textContent = `${greeting}, ${this.profile.name || "User"}!`;
  }
}

// Initialize app when DOM is ready
document.addEventListener("DOMContentLoaded", () => {
  window.app = new EcoTraceApp();
});
