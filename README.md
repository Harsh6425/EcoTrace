# EcoTrace — Personal Carbon Footprint Tracker

> 🌍 Track, understand, and reduce your carbon footprint with smart insights and gamified goals.

## 🌱 Problem Statement

The average person generates **~13 kg of CO₂ daily** but has no visibility into which activities drive their footprint. EcoTrace bridges this gap with real-time tracking, intelligent insights, and behavioral nudges that make climate action personal and rewarding.

## 💡 Solution

EcoTrace is a mobile-first web app that lets users:

- **Log daily activities** across transport, food, energy, and goods
- **See instant CO₂e calculations** using scientifically-sourced emission factors
- **Receive personalized insights** with actionable reduction suggestions
- **Earn badges and level up** through gamified tracking

## ✨ Key Features

| Feature              | Description                                 |
| -------------------- | ------------------------------------------- |
| ⚡ Quick-Add         | One-tap logging for 10 common activities    |
| 📊 Real-time Charts  | Animated donut, bar, and trend charts       |
| 🧠 Smart Insights    | Pattern recognition + reduction suggestions |
| 🏆 Gamification      | 18 badges, 4 levels, weekly challenges      |
| 🌍 Regional Support  | 12 country grid-mix factors                 |
| 📉 Goal Tracking     | Progress ring toward reduction targets      |
| 📋 Activity Timeline | Full history with category filtering        |
| 📥 Data Export       | JSON export for all data                    |

## 🛠️ Tech Stack

- **Frontend**: Vanilla HTML5, CSS3, JavaScript (ES6+)
- **Charts**: Custom Canvas-based rendering (zero dependencies)
- **Storage**: `localStorage` (offline-first)
- **Font**: Inter (Google Fonts)
- **Dependencies**: None (zero npm packages)

## 📊 Carbon Calculation Methodology

Emission factors sourced from:

- **UK DEFRA 2023** – transport, energy, goods
- **Poore & Nemecek 2018** – food lifecycle analysis
- **EPA / IPCC AR6** – global warming potentials
- **IEA 2023** – electricity grid carbon intensities

All values in **kg CO₂e** (carbon dioxide equivalent), accounting for CH₄ and N₂O.

## 🎮 Gamification System

**4 Levels**: Climate Aware → Carbon Conscious → Eco Warrior → Climate Champion

**18 Badges** across categories:

- 🔥 Streak (3, 7, 30, 100 days)
- 📊 Milestone (first log, 50 activities, CO₂ saved)
- 🥬 Behavior (Meat-Free Week, Green Commuter)
- 🏆 Challenge (Low-Carbon Weekend, Below Average)

**Points**: 10 per activity + bonuses for green choices + streak multipliers

## 🚀 Quick Start

```bash
# No build step required!
# Option 1: Open directly
start index.html

# Option 2: Use a local server
npx -y serve .
```

## 📱 Screenshots

The app includes:

1. **3-step Onboarding** – name, region, transport, diet, goal setting
2. **Dashboard** – today's footprint, quick-add, sparkline, streak, tip
3. **Activity Log** – grouped by date with category filters
4. **Insights** – monthly breakdown, weekly trends, goal progress, AI suggestions
5. **Achievements** – level card, badges, weekly challenge
6. **Profile** – stats, equivalents, settings, data export

## 🎯 Future Enhancements

- Integration with smart home devices (IoT)
- Social features and group challenges
- Carbon offset marketplace integration
- Corporate/team dashboards
- PWA with push notifications
- ML-based activity classification from text

## 👥 Team

Built for **Frostbyte Hackathon 2026**

## 📄 License

MIT

## 🙏 Acknowledgments

- UK Department for Environment, Food & Rural Affairs (DEFRA)
- Intergovernmental Panel on Climate Change (IPCC)
- International Energy Agency (IEA)
- Poore, J. & Nemecek, T. (2018) – _Science_
