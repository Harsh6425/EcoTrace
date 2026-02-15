// ============================================================
// EcoTrace — Carbon Calculation Engine
// ============================================================

class CarbonCalculator {
  constructor(region = "global") {
    this.region = region;
  }

  /**
   * Calculate CO₂e for a single activity
   * @param {string} category - e.g. "transportation"
   * @param {string} type - e.g. "car_petrol"
   * @param {number} quantity - amount in the type's unit
   * @returns {{ co2e: number, low: number, high: number, unit: string }}
   */
  calculate(category, type, quantity) {
    const cat = EMISSION_FACTORS[category];
    if (!cat) return { co2e: 0, low: 0, high: 0, unit: "kg" };

    const entry = cat.types[type];
    if (!entry) return { co2e: 0, low: 0, high: 0, unit: "kg" };

    let factor = entry.factor;

    // Regional adjustment for electricity
    if (type === "electricity" && entry.regional) {
      factor = entry.regional[this.region] || entry.regional.global || factor;
    }

    const co2e = parseFloat((quantity * factor).toFixed(3));
    const low = parseFloat((co2e * 0.8).toFixed(3));
    const high = parseFloat((co2e * 1.2).toFixed(3));

    return { co2e, low, high, unit: entry.unit };
  }

  /**
   * Calculate CO₂e for a full activity object
   * @param {Object} activity - { category, type, quantity }
   * @returns {number} kg CO₂e
   */
  calculateActivity(activity) {
    const result = this.calculate(activity.category, activity.type, activity.quantity);
    return result.co2e;
  }

  /**
   * Get tangible equivalents for a CO₂ amount
   * @param {number} kgCO2 - amount in kg CO₂e
   * @returns {Array<{ value: number, label: string, icon: string }>}
   */
  getEquivalents(kgCO2) {
    const equivalents = [];
    for (const [key, eq] of Object.entries(CO2_EQUIVALENTS)) {
      const value = kgCO2 * eq.factor;
      if (value >= 0.01) {
        equivalents.push({
          key,
          value: parseFloat(value.toFixed(1)),
          label: eq.unit,
          icon: eq.icon
        });
      }
    }
    return equivalents.sort((a, b) => {
      // Prioritize values between 0.5 and 100 for human readability
      const scoreA = a.value >= 0.5 && a.value <= 100 ? 0 : 1;
      const scoreB = b.value >= 0.5 && b.value <= 100 ? 0 : 1;
      return scoreA - scoreB;
    }).slice(0, 4);
  }

  /**
   * Aggregate activities by category
   * @param {Array} activities
   * @returns {Object} { transportation: total, food: total, ... }
   */
  aggregateByCategory(activities) {
    const result = {};
    for (const cat of Object.keys(EMISSION_FACTORS)) {
      result[cat] = 0;
    }
    for (const act of activities) {
      const co2e = this.calculateActivity(act);
      if (result[act.category] !== undefined) {
        result[act.category] += co2e;
      }
    }
    // Round
    for (const key of Object.keys(result)) {
      result[key] = parseFloat(result[key].toFixed(2));
    }
    return result;
  }

  /**
   * Aggregate activities by date
   * @param {Array} activities
   * @returns {Object} { "2026-02-15": total, ... }
   */
  aggregateByDate(activities) {
    const result = {};
    for (const act of activities) {
      const date = act.date;
      if (!result[date]) result[date] = 0;
      result[date] += this.calculateActivity(act);
    }
    for (const key of Object.keys(result)) {
      result[key] = parseFloat(result[key].toFixed(2));
    }
    return result;
  }

  /**
   * Get total CO₂e for a set of activities
   * @param {Array} activities
   * @returns {number}
   */
  getTotal(activities) {
    return parseFloat(
      activities.reduce((sum, act) => sum + this.calculateActivity(act), 0).toFixed(2)
    );
  }

  /**
   * Get activities for a specific date
   * @param {Array} activities
   * @param {string} date - YYYY-MM-DD
   * @returns {Array}
   */
  getActivitiesForDate(activities, date) {
    return activities.filter(a => a.date === date);
  }

  /**
   * Get activities for the last N days
   * @param {Array} activities
   * @param {number} days
   * @returns {Array}
   */
  getActivitiesForPeriod(activities, days) {
    const now = new Date();
    const cutoff = new Date(now);
    cutoff.setDate(cutoff.getDate() - days);
    const cutoffStr = cutoff.toISOString().split("T")[0];
    return activities.filter(a => a.date >= cutoffStr);
  }

  /**
   * Calculate weekly totals for the last N weeks
   * @param {Array} activities
   * @param {number} weeks
   * @returns {Array<{ week: string, total: number, byCategory: Object }>}
   */
  getWeeklyTotals(activities, weeks = 4) {
    const result = [];
    const now = new Date();

    for (let w = weeks - 1; w >= 0; w--) {
      const weekStart = new Date(now);
      weekStart.setDate(weekStart.getDate() - (w * 7 + now.getDay()));
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);

      const startStr = weekStart.toISOString().split("T")[0];
      const endStr = weekEnd.toISOString().split("T")[0];

      const weekActivities = activities.filter(a => a.date >= startStr && a.date <= endStr);
      const total = this.getTotal(weekActivities);
      const byCategory = this.aggregateByCategory(weekActivities);

      const label = weekStart.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      result.push({ week: label, total, byCategory });
    }

    return result;
  }

  /**
   * Calculate daily average for a set of activities over a period
   * @param {Array} activities
   * @param {number} days
   * @returns {number}
   */
  getDailyAverage(activities, days = 30) {
    const periodActivities = this.getActivitiesForPeriod(activities, days);
    const total = this.getTotal(periodActivities);
    return parseFloat((total / days).toFixed(2));
  }

  /**
   * Compare user's footprint to national average
   * @param {number} dailyTotal - user's daily CO₂e in kg
   * @param {string} country - country code
   * @returns {{ country: string, average: number, userTotal: number, percentDiff: number, label: string }}
   */
  compareToAverage(dailyTotal, country = "global") {
    const avg = NATIONAL_AVERAGES[country] || NATIONAL_AVERAGES.global;
    const diff = dailyTotal - avg.daily;
    const percentDiff = parseFloat(((diff / avg.daily) * 100).toFixed(1));

    return {
      country: avg.label,
      flag: avg.flag,
      average: avg.daily,
      userTotal: dailyTotal,
      difference: parseFloat(diff.toFixed(2)),
      percentDiff,
      label: percentDiff > 0
        ? `${Math.abs(percentDiff)}% above ${avg.label} average`
        : `${Math.abs(percentDiff)}% below ${avg.label} average`
    };
  }

  /**
   * Get reduction potential — top activities to change
   * @param {Array} activities
   * @returns {Array<{ activity: Object, co2e: number, alternative: string, saving: number }>}
   */
  getReductionOpportunities(activities) {
    const withCO2 = activities.map(a => ({
      ...a,
      co2e: this.calculateActivity(a)
    })).sort((a, b) => b.co2e - a.co2e);

    const alternatives = {
      car_petrol: { alt: "bus", label: "Take the bus", factor: 0.089 },
      car_diesel: { alt: "bus", label: "Take the bus", factor: 0.089 },
      beef: { alt: "chicken", label: "Switch to chicken", factor: 6.9 },
      lamb: { alt: "chicken", label: "Switch to chicken", factor: 6.9 },
      flight_short: { alt: "train", label: "Take the train", factor: 0.041 },
      average_meal: { alt: "plant_based_meal", label: "Try plant-based", factor: 0.4 },
      electricity: { alt: "reduce", label: "Reduce by 20%", factor: null },
      clothing_synthetic: { alt: "clothing_cotton", label: "Choose cotton", factor: 8.0 },
      taxi: { alt: "metro", label: "Take the metro", factor: 0.033 }
    };

    const opportunities = [];
    for (const act of withCO2.slice(0, 5)) {
      const alt = alternatives[act.type];
      if (alt) {
        let saving;
        if (alt.factor === null) {
          saving = parseFloat((act.co2e * 0.2).toFixed(2));
        } else {
          saving = parseFloat((act.co2e - act.quantity * alt.factor).toFixed(2));
        }
        if (saving > 0) {
          opportunities.push({
            activity: act,
            co2e: act.co2e,
            alternative: alt.label,
            saving
          });
        }
      }
    }

    return opportunities;
  }

  /**
   * Get the emission factor info for a specific activity type
   */
  getFactorInfo(category, type) {
    const cat = EMISSION_FACTORS[category];
    if (!cat) return null;
    const entry = cat.types[type];
    if (!entry) return null;
    return { ...entry, category, categoryLabel: cat.label };
  }
}

// Singleton instance
const calculator = new CarbonCalculator("global");
