// ============================================================
// EcoTrace — Gamification System
// 18 badges, points, levels, streaks, challenges
// ============================================================

const BADGES = [
  // Streak badges
  { id: "streak_3", name: "Getting Started", description: "Log activities 3 days in a row", icon: "🔥", category: "streak", requirement: { type: "streak", days: 3 } },
  { id: "streak_7", name: "Week Warrior", description: "Log activities 7 days in a row", icon: "🌟", category: "streak", requirement: { type: "streak", days: 7 } },
  { id: "streak_30", name: "Monthly Master", description: "Log activities 30 days in a row", icon: "👑", category: "streak", requirement: { type: "streak", days: 30 } },
  { id: "streak_100", name: "Centurion", description: "Log activities 100 days in a row", icon: "💎", category: "streak", requirement: { type: "streak", days: 100 } },

  // Milestone badges
  { id: "first_log", name: "First Step", description: "Log your first activity", icon: "👣", category: "milestone", requirement: { type: "total_activities", count: 1 } },
  { id: "log_50", name: "Half Century", description: "Log 50 activities", icon: "📊", category: "milestone", requirement: { type: "total_activities", count: 50 } },
  { id: "log_100", name: "Tracker Pro", description: "Log 100 activities", icon: "🏅", category: "milestone", requirement: { type: "total_activities", count: 100 } },
  { id: "save_10", name: "Carbon Cutter", description: "Save 10 kg CO₂ vs baseline", icon: "✂️", category: "milestone", requirement: { type: "co2_saved", amount: 10 } },
  { id: "save_50", name: "Impact Maker", description: "Save 50 kg CO₂ vs baseline", icon: "🌱", category: "milestone", requirement: { type: "co2_saved", amount: 50 } },
  { id: "save_100", name: "Planet Protector", description: "Save 100 kg CO₂ vs baseline", icon: "🌍", category: "milestone", requirement: { type: "co2_saved", amount: 100 } },

  // Behavior badges
  { id: "meatfree_week", name: "Meat-Free Week", description: "Go 7 days without logging meat", icon: "🥬", category: "behavior", requirement: { type: "no_meat_days", days: 7 } },
  { id: "transit_champ", name: "Transit Champion", description: "Use public transit 10 times", icon: "🚌", category: "behavior", requirement: { type: "transit_count", count: 10 } },
  { id: "zero_waste", name: "Zero-Waste Day", description: "Log a day under 2 kg CO₂", icon: "♻️", category: "behavior", requirement: { type: "low_day", threshold: 2 } },
  { id: "green_commuter", name: "Green Commuter", description: "Use bike or walk 5 times", icon: "🚲", category: "behavior", requirement: { type: "green_transport", count: 5 } },

  // Challenge badges
  { id: "low_carbon_weekend", name: "Low-Carbon Weekend", description: "Keep weekend under 5 kg CO₂", icon: "🌿", category: "challenge", requirement: { type: "weekend_under", threshold: 5 } },
  { id: "all_categories", name: "Well Rounded", description: "Log in all 4 categories in one day", icon: "🎯", category: "challenge", requirement: { type: "all_categories_day" } },
  { id: "below_average", name: "Below Average", description: "Stay below national average for a week", icon: "📉", category: "challenge", requirement: { type: "below_avg_week" } },
  { id: "educator", name: "Eco Educator", description: "View 10 eco tips", icon: "📚", category: "challenge", requirement: { type: "tips_viewed", count: 10 } }
];

const LEVELS = [
  { level: 1, name: "Climate Aware", minPoints: 0, maxPoints: 99, icon: "🌱", color: "#95D5B2" },
  { level: 2, name: "Carbon Conscious", minPoints: 100, maxPoints: 499, icon: "🌿", color: "#74C69D" },
  { level: 3, name: "Eco Warrior", minPoints: 500, maxPoints: 1999, icon: "🌳", color: "#52B788" },
  { level: 4, name: "Climate Champion", minPoints: 2000, maxPoints: Infinity, icon: "🏆", color: "#2D6A4F" }
];

const WEEKLY_CHALLENGES = [
  { id: "wc_transit", name: "Public Transit Week", description: "Use public transport 3+ times this week", icon: "🚆", check: (acts) => acts.filter(a => ["bus", "train", "metro"].includes(a.type)).length >= 3 },
  { id: "wc_veggie", name: "Veggie Days", description: "Log 3+ plant-based meals this week", icon: "🥗", check: (acts) => acts.filter(a => a.type === "plant_based_meal").length >= 3 },
  { id: "wc_bike", name: "Bike Commuter", description: "Bike or walk 3+ times this week", icon: "🚲", check: (acts) => acts.filter(a => ["bicycle", "walking"].includes(a.type)).length >= 3 },
  { id: "wc_low", name: "Low-Impact Week", description: "Keep daily average under 8 kg CO₂e", icon: "📉", check: (acts) => { const total = acts.reduce((s, a) => s + (a.co2e || 0), 0); return total / 7 < 8; } },
  { id: "wc_log", name: "Consistency Champion", description: "Log at least 2 activities every day", icon: "📋", check: (acts) => { const days = {}; acts.forEach(a => { days[a.date] = (days[a.date] || 0) + 1; }); return Object.keys(days).length >= 7 && Object.values(days).every(v => v >= 2); } },
  { id: "wc_no_car", name: "Car-Free Challenge", description: "No car trips this week", icon: "🚫", check: (acts) => acts.filter(a => ["car_petrol", "car_diesel", "car_hybrid"].includes(a.type)).length === 0 }
];

class GamificationEngine {
  constructor() {
    this.state = this.loadState();
  }

  loadState() {
    const saved = localStorage.getItem("ecotrace_gamification");
    if (saved) {
      return JSON.parse(saved);
    }
    return {
      points: 0,
      unlockedBadges: [],
      streak: 0,
      lastLogDate: null,
      totalActivities: 0,
      totalCO2Saved: 0,
      transitCount: 0,
      greenTransportCount: 0,
      tipsViewed: 0,
      meatFreeDays: 0,
      lastMeatDate: null,
      currentWeeklyChallenge: null,
      weeklyChallStartDate: null,
      completedChallenges: [],
      newBadges: [] // badges just unlocked (for celebration)
    };
  }

  saveState() {
    localStorage.setItem("ecotrace_gamification", JSON.stringify(this.state));
  }

  /**
   * Process a new activity and update gamification state
   * @param {Object} activity
   * @param {Array} allActivities
   * @returns {{ pointsEarned: number, newBadges: Array, levelUp: boolean }}
   */
  processActivity(activity, allActivities) {
    const oldLevel = this.getLevel();
    let pointsEarned = 0;
    const newBadges = [];

    // Base points for logging
    pointsEarned += 10;

    // Bonus for low-carbon choices
    if (["bicycle", "walking"].includes(activity.type)) {
      pointsEarned += 25;
      this.state.greenTransportCount++;
    }
    if (activity.type === "plant_based_meal") {
      pointsEarned += 15;
    }
    if (["bus", "train", "metro"].includes(activity.type)) {
      pointsEarned += 15;
      this.state.transitCount++;
    }

    // Update streak
    const today = new Date().toISOString().split("T")[0];
    if (this.state.lastLogDate) {
      const lastDate = new Date(this.state.lastLogDate);
      const todayDate = new Date(today);
      const diffDays = Math.floor((todayDate - lastDate) / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        this.state.streak++;
      } else if (diffDays > 1) {
        this.state.streak = 1;
      }
      // diffDays === 0: same day, don't change streak
    } else {
      this.state.streak = 1;
    }
    this.state.lastLogDate = today;

    // Streak bonus
    if (this.state.streak >= 7) {
      pointsEarned = Math.round(pointsEarned * 1.5);
    } else if (this.state.streak >= 3) {
      pointsEarned = Math.round(pointsEarned * 1.2);
    }

    this.state.totalActivities++;
    this.state.points += pointsEarned;

    // Track meat-free days
    const meatTypes = ["beef", "lamb", "pork", "chicken"];
    if (meatTypes.includes(activity.type)) {
      this.state.lastMeatDate = today;
      this.state.meatFreeDays = 0;
    } else {
      if (this.state.lastMeatDate !== today) {
        this.state.meatFreeDays++;
      }
    }

    // Check badges
    for (const badge of BADGES) {
      if (this.state.unlockedBadges.includes(badge.id)) continue;

      let unlocked = false;
      const req = badge.requirement;

      switch (req.type) {
        case "streak":
          unlocked = this.state.streak >= req.days;
          break;
        case "total_activities":
          unlocked = this.state.totalActivities >= req.count;
          break;
        case "co2_saved":
          unlocked = this.state.totalCO2Saved >= req.amount;
          break;
        case "no_meat_days":
          unlocked = this.state.meatFreeDays >= req.days;
          break;
        case "transit_count":
          unlocked = this.state.transitCount >= req.count;
          break;
        case "green_transport":
          unlocked = this.state.greenTransportCount >= req.count;
          break;
        case "low_day":
          const todayActs = allActivities.filter(a => a.date === today);
          const todayTotal = todayActs.reduce((s, a) => s + (a.co2e || 0), 0);
          unlocked = todayTotal > 0 && todayTotal < req.threshold;
          break;
        case "all_categories_day":
          const todayCats = new Set(allActivities.filter(a => a.date === today).map(a => a.category));
          unlocked = todayCats.size >= 4;
          break;
        case "tips_viewed":
          unlocked = this.state.tipsViewed >= req.count;
          break;
      }

      if (unlocked) {
        this.state.unlockedBadges.push(badge.id);
        newBadges.push(badge);
      }
    }

    this.state.newBadges = newBadges;

    const newLevel = this.getLevel();
    const levelUp = newLevel.level > oldLevel.level;

    this.saveState();

    return { pointsEarned, newBadges, levelUp, newLevel };
  }

  /**
   * Update CO₂ saved metric (call when activities change)
   */
  updateCO2Saved(savedAmount) {
    this.state.totalCO2Saved = savedAmount;
    this.saveState();
  }

  /**
   * Record a tip view
   */
  recordTipView() {
    this.state.tipsViewed++;
    this.saveState();
  }

  /**
   * Get current level
   */
  getLevel() {
    const pts = this.state.points;
    for (let i = LEVELS.length - 1; i >= 0; i--) {
      if (pts >= LEVELS[i].minPoints) return { ...LEVELS[i] };
    }
    return { ...LEVELS[0] };
  }

  /**
   * Get progress toward next level (0-100%)
   */
  getLevelProgress() {
    const current = this.getLevel();
    const pts = this.state.points;

    if (current.level === LEVELS.length) return 100;

    const nextLevel = LEVELS[current.level]; // level is 1-indexed, array is 0-indexed
    if (!nextLevel) return 100;

    const progress = ((pts - current.minPoints) / (nextLevel.minPoints - current.minPoints)) * 100;
    return Math.min(100, Math.round(progress));
  }

  /**
   * Get current weekly challenge
   */
  getCurrentChallenge() {
    const now = new Date();
    const weekNum = Math.floor(now.getTime() / (7 * 24 * 60 * 60 * 1000));
    const idx = weekNum % WEEKLY_CHALLENGES.length;
    return WEEKLY_CHALLENGES[idx];
  }

  /**
   * Get all badges with unlock status
   */
  getAllBadges() {
    return BADGES.map(badge => ({
      ...badge,
      unlocked: this.state.unlockedBadges.includes(badge.id)
    }));
  }

  /**
   * Get badge count summary
   */
  getBadgeSummary() {
    return {
      total: BADGES.length,
      unlocked: this.state.unlockedBadges.length,
      percentage: Math.round((this.state.unlockedBadges.length / BADGES.length) * 100)
    };
  }

  /**
   * Clear any pending new-badge notifications
   */
  clearNewBadges() {
    this.state.newBadges = [];
    this.saveState();
  }

  /**
   * Reset all gamification data
   */
  reset() {
    localStorage.removeItem("ecotrace_gamification");
    this.state = this.loadState();
  }
}

const gamification = new GamificationEngine();
