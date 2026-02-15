// ============================================================
// EcoTrace — Insight Generation Engine
// Client-side personalized insights (no API required)
// ============================================================

class InsightEngine {
  constructor() {
    this.tips = [
      { text: "A single beef burger produces about 3.6 kg of CO₂ — as much as driving 16 km!", icon: "🍔", category: "food" },
      { text: "Taking the train instead of driving can reduce your travel emissions by up to 80%.", icon: "🚆", category: "transportation" },
      { text: "LED bulbs use 75% less energy than incandescent bulbs and last 25× longer.", icon: "💡", category: "energy" },
      { text: "The fashion industry produces 10% of global CO₂ emissions — more than aviation.", icon: "👕", category: "goods" },
      { text: "One mature tree absorbs about 22 kg of CO₂ per year.", icon: "🌳", category: "general" },
      { text: "Air-drying clothes instead of using a dryer saves about 2.4 kg CO₂ per load.", icon: "👚", category: "energy" },
      { text: "Cycling just 10 km instead of driving saves about 2.3 kg of CO₂.", icon: "🚲", category: "transportation" },
      { text: "Eating plant-based for one day saves about 8 kg of CO₂ compared to a meat-heavy diet.", icon: "🥗", category: "food" },
      { text: "Streaming 1 hour of video emits about 36g of CO₂ — but watching 28 hours equals driving 1 km.", icon: "📺", category: "goods" },
      { text: "Cold-water washing uses 90% less energy than hot water for laundry.", icon: "🧺", category: "energy" },
      { text: "A round-trip flight from London to New York emits about 1,800 kg CO₂ per passenger.", icon: "✈️", category: "transportation" },
      { text: "Food waste in landfills produces methane, a greenhouse gas 25× more potent than CO₂.", icon: "🗑️", category: "food" },
      { text: "Repairing electronics instead of replacing extends their life and saves 70-80% of manufacturing emissions.", icon: "🔧", category: "goods" },
      { text: "Working from home one day a week can reduce your carbon footprint by up to 10%.", icon: "🏠", category: "transportation" },
      { text: "A vegan diet produces 50% fewer food-related emissions than an average omnivore diet.", icon: "🌱", category: "food" },
      { text: "Unplugging devices on standby can save up to 10% on your electricity bill.", icon: "🔌", category: "energy" },
      { text: "Buying second-hand clothing reduces fashion's impact by up to 82%.", icon: "♻️", category: "goods" },
      { text: "Carpooling with just one other person halves your per-person transport emissions.", icon: "🚗", category: "transportation" },
      { text: "Locally sourced food has up to 7× fewer transport emissions than imported food.", icon: "🥕", category: "food" },
      { text: "Smart thermostats can reduce heating emissions by 10-15%.", icon: "🌡️", category: "energy" }
    ];
  }

  /**
   * Generate personalized insights based on user activity data
   * @param {Array} activities - all user activities
   * @param {Object} profile - user profile with goals
   * @returns {Array} insights
   */
  generateInsights(activities, profile = {}) {
    const insights = [];
    const recent = this.getRecentActivities(activities, 30);
    const thisWeek = this.getRecentActivities(activities, 7);

    if (recent.length === 0) {
      return [{
        type: "welcome",
        icon: "👋",
        title: "Welcome to EcoTrace!",
        text: "Start logging your daily activities to receive personalized insights and track your carbon footprint.",
        priority: 1
      }];
    }

    // Pattern recognition
    const patternInsights = this.analyzePatterns(recent, thisWeek);
    insights.push(...patternInsights);

    // Actionable suggestions
    const suggestions = this.generateSuggestions(recent, profile);
    insights.push(...suggestions);

    // Positive reinforcement
    const reinforcement = this.generateReinforcement(activities, recent, thisWeek, profile);
    insights.push(...reinforcement);

    // Sort by priority and return top 6
    return insights.sort((a, b) => a.priority - b.priority).slice(0, 6);
  }

  /**
   * Analyze patterns in activity data
   */
  analyzePatterns(activities30d, activities7d) {
    const insights = [];
    const calc = calculator;

    // Category breakdown
    const byCategory = calc.aggregateByCategory(activities30d);
    const total = Object.values(byCategory).reduce((s, v) => s + v, 0);

    if (total === 0) return insights;

    // Find dominant category
    const sorted = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
    const [topCat, topVal] = sorted[0];
    const topPct = Math.round((topVal / total) * 100);

    if (topPct > 40) {
      const catInfo = EMISSION_FACTORS[topCat];
      insights.push({
        type: "pattern",
        icon: catInfo.icon,
        title: `${catInfo.label} is your biggest source`,
        text: `${catInfo.label} represents ${topPct}% of your carbon footprint (${topVal.toFixed(1)} kg CO₂e in 30 days). Focusing on reducing this area will have the greatest impact.`,
        priority: 2
      });
    }

    // Weekly trend
    if (activities7d.length > 0) {
      const weekTotal = calc.getTotal(activities7d);
      const dailyAvg = weekTotal / 7;
      const monthDailyAvg = total / 30;

      if (dailyAvg < monthDailyAvg * 0.85) {
        insights.push({
          type: "pattern",
          icon: "📉",
          title: "Great trend this week!",
          text: `Your daily average this week is ${dailyAvg.toFixed(1)} kg — that's ${Math.round((1 - dailyAvg / monthDailyAvg) * 100)}% lower than your monthly average of ${monthDailyAvg.toFixed(1)} kg.`,
          priority: 3
        });
      } else if (dailyAvg > monthDailyAvg * 1.15) {
        insights.push({
          type: "pattern",
          icon: "📈",
          title: "Emissions trending up",
          text: `Your daily average this week (${dailyAvg.toFixed(1)} kg) is ${Math.round((dailyAvg / monthDailyAvg - 1) * 100)}% higher than your monthly average. Check if there are any one-time activities driving this.`,
          priority: 2
        });
      }
    }

    // Top single activity
    const withCO2 = activities30d.map(a => ({ ...a, co2e: calc.calculateActivity(a) }));
    withCO2.sort((a, b) => b.co2e - a.co2e);
    if (withCO2.length > 0 && withCO2[0].co2e > 3) {
      const top = withCO2[0];
      const factorInfo = calc.getFactorInfo(top.category, top.type);
      insights.push({
        type: "pattern",
        icon: "🔍",
        title: "Highest impact activity",
        text: `"${top.description || factorInfo?.label || top.type}" produced ${top.co2e.toFixed(1)} kg CO₂e — your single highest-impact activity this month.`,
        priority: 4
      });
    }

    return insights;
  }

  /**
   * Generate actionable reduction suggestions
   */
  generateSuggestions(activities, profile) {
    const insights = [];
    const calc = calculator;
    const opportunities = calc.getReductionOpportunities(activities);

    for (const opp of opportunities.slice(0, 2)) {
      const factorInfo = calc.getFactorInfo(opp.activity.category, opp.activity.type);
      insights.push({
        type: "suggestion",
        icon: "💡",
        title: opp.alternative,
        text: `${opp.alternative} for "${opp.activity.description || factorInfo?.label}": Save ${opp.saving.toFixed(1)} kg CO₂e each time. That's ${(opp.saving * 4).toFixed(0)} kg per month if done weekly!`,
        saving: opp.saving,
        priority: 3
      });
    }

    // General suggestions based on missing low-carbon activities
    const types = new Set(activities.map(a => a.type));
    if (!types.has("bicycle") && !types.has("walking")) {
      insights.push({
        type: "suggestion",
        icon: "🚲",
        title: "Try active transport",
        text: "You haven't logged any cycling or walking. Even replacing one short car journey per week with cycling saves ~3 kg CO₂ monthly.",
        priority: 5
      });
    }
    if (!types.has("plant_based_meal")) {
      insights.push({
        type: "suggestion",
        icon: "🥗",
        title: "Explore plant-based meals",
        text: "Try a plant-based meal! Switching from beef to a veggie meal saves about 7 kg CO₂ each time — equivalent to driving 30 km less.",
        priority: 5
      });
    }

    return insights;
  }

  /**
   * Generate positive reinforcement insights
   */
  generateReinforcement(allActivities, recent30, recent7, profile) {
    const insights = [];
    const gamState = gamification.state;

    // Streak celebration
    if (gamState.streak >= 7) {
      insights.push({
        type: "reinforcement",
        icon: "🔥",
        title: `${gamState.streak}-day streak!`,
        text: `Amazing consistency! You've been tracking for ${gamState.streak} days straight. Consistent tracking is the first step to meaningful change.`,
        priority: 4
      });
    } else if (gamState.streak >= 3) {
      insights.push({
        type: "reinforcement",
        icon: "⭐",
        title: `${gamState.streak}-day streak building!`,
        text: `Great job keeping your streak alive! You're just ${7 - gamState.streak} days from the Week Warrior badge.`,
        priority: 5
      });
    }

    // Goal progress
    if (profile.reductionGoal) {
      const calc = calculator;
      const baseline = profile.baseline || 15; // default baseline kg/day
      const currentAvg = calc.getDailyAverage(allActivities, 30);
      const targetAvg = baseline * (1 - profile.reductionGoal / 100);
      const progress = Math.min(100, Math.round(((baseline - currentAvg) / (baseline - targetAvg)) * 100));

      if (progress >= 100) {
        insights.push({
          type: "reinforcement",
          icon: "🎉",
          title: "Goal achieved!",
          text: `You've reached your ${profile.reductionGoal}% reduction goal! Your average is now ${currentAvg.toFixed(1)} kg/day from a baseline of ${baseline} kg/day.`,
          priority: 1
        });
      } else if (progress > 0) {
        insights.push({
          type: "reinforcement",
          icon: "🎯",
          title: `${progress}% toward your goal`,
          text: `You're ${progress}% of the way to your ${profile.reductionGoal}% reduction goal. Current daily average: ${currentAvg.toFixed(1)} kg. Keep going!`,
          priority: 3
        });
      }
    }

    // Green choices celebration
    const greenCount = recent30.filter(a => ["bicycle", "walking", "plant_based_meal", "train", "bus", "metro"].includes(a.type)).length;
    if (greenCount >= 5) {
      insights.push({
        type: "reinforcement",
        icon: "🌿",
        title: "Eco-friendly choices!",
        text: `You made ${greenCount} green choices this month — like using public transit, biking, or eating plant-based. Every small choice matters!`,
        priority: 5
      });
    }

    return insights;
  }

  /**
   * Get a random eco tip
   */
  getRandomTip(category = null) {
    let filtered = this.tips;
    if (category) {
      filtered = this.tips.filter(t => t.category === category || t.category === "general");
    }
    const tip = filtered[Math.floor(Math.random() * filtered.length)];
    gamification.recordTipView();
    return tip;
  }

  /**
   * Get activities for last N days
   */
  getRecentActivities(activities, days) {
    const now = new Date();
    const cutoff = new Date(now);
    cutoff.setDate(cutoff.getDate() - days);
    const cutoffStr = cutoff.toISOString().split("T")[0];
    return activities.filter(a => a.date >= cutoffStr);
  }
}

const insightEngine = new InsightEngine();
