// --- KONFIGURACE AKTIVIT A METABOLICKÝCH FUNKCÍ (MET) ---
const ACTIVITY_TYPES = {
    run: { name: "Běh", met: 9.8, idealTemp: 15, outdoor: true, icon: "🏃" },
    cycling: { name: "Kolo", met: 7.5, idealTemp: 22, outdoor: true, icon: "🚴" },
    hiking: { name: "Turistika", met: 4.5, idealTemp: 17, outdoor: true, icon: "🥾" },
    gym: { name: "Posilovna", met: 5.5, idealTemp: 20, outdoor: false, icon: "🏋️" },
    walk: { name: "Chůze", met: 3.5, idealTemp: 18, outdoor: true, icon: "🚶" },
    swimming: { name: "Plavání", met: 6.0, idealTemp: 24, outdoor: false, icon: "🏊" },
    yoga: { name: "Jóga", met: 2.5, idealTemp: 21, outdoor: false, icon: "🧘" },
    football: { name: "Fotbal", met: 7.0, idealTemp: 16, outdoor: true, icon: "⚽" }
};

// WMO kódování počasí pro lidské popisky a ikony
const WMO_MAP = {
    0: { text: "Jasno", icon: "☀️" },
    1: { text: "Skoro jasno", icon: "🌤️" },
    2: { text: "Polojasno", icon: "⛅" },
    3: { text: "Oblačno", icon: "☁️" },
    45: { text: "Mha", icon: "🌫️" },
    51: { text: "Mírné mrholení", icon: "🌧️" },
    61: { text: "Slabý déšť", icon: "🌧️" },
    63: { text: "Déšť", icon: "🌧️" },
    71: { text: "Slabé sněžení", icon: "❄️" },
    73: { text: "Sněžení", icon: "❄️" },
    95: { text: "Bouřka", icon: "⛈️" }
};

// --- GLOBÁLNÍ STAV APLIKACE (STATE) ---
let state = {
    user: {
        name: "",
        weight: 75,
        fitness: "intermediate",
        activities: [],
        kcalGoal: 2500,
        city: "Praha"
    },
    forecast: [],
    plan: [], // Pole objektů pro každý den
    history: [],
    currentEditIndex: null
};

// --- INICIALIZACE PO NAČTENÍ ---
document.addEventListener("DOMContentLoaded", () => {
    initApp();
});

function initApp() {
    const savedData = localStorage.getItem("weatherfit_data");
    if (savedData) {
        state = JSON.parse(savedData);
        showView("dashboard");
        renderAll();
    } else {
        showView("setup");
        updateStepDots(1);
    }
}

// --- LOKÁLNÍ UKLÁDÁNÍ ---
function saveState() {
    localStorage.setItem("weatherfit_data", JSON.stringify(state));
}

// --- MECHANIKA MULTI-STEP FORMULÁŘE (SETUP) ---
function setupNextStep(currentStep) {
    if (currentStep === 1) {
        const nameInput = document.getElementById("input-name").value.trim();
        const weightInput = document.getElementById("input-weight").value;
        if (!nameInput) return alert("Zadej nejdřív své jméno!");
        
        state.user.name = nameInput;
        state.user.weight = parseInt(weightInput) || 75;
        state.user.fitness = document.getElementById("input-fitness").value;

        document.getElementById("step-1").classList.remove("active");
        document.getElementById("step-2").classList.add("active");
        updateStepDots(2);
    } else if (currentStep === 2) {
        if (state.user.activities.length === 0) {
            return alert("Vyber aspoň jednu aktivitu, která tě baví!");
        }
        document.getElementById("step-2").classList.remove("active");
        document.getElementById("step-3").classList.add("active");
        updateStepDots(3);
    }
}

function toggleActivity(element) {
    const activityId = element.dataset.id;
    element.classList.toggle("active");
    
    const index = state.user.activities.indexOf(activityId);
    if (index === -1) {
        state.user.activities.push(activityId);
    } else {
        state.user.activities.splice(index, 1);
    }
}

function updateKcalDisplay(val) {
    document.getElementById("kcal-value").textContent = val;
    state.user.kcalGoal = parseInt(val);
}

function setKcal(val) {
    document.getElementById("kcal-slider").value = val;
    updateKcalDisplay(val);
}

function updateStepDots(stepNum) {
    document.querySelectorAll(".step-dots .dot").forEach(dot => {
        dot.classList.toggle("active", parseInt(dot.dataset.step) === stepNum);
    });
}

// Spuštění generování z průvodce
async function finishSetup() {
    const cityInput = document.getElementById("input-city").value.trim();
    state.user.city = cityInput || "Praha";
    
    showView("dashboard");
    await fetchWeatherAndPlan();
}

// --- PŘEPÍNÁNÍ HLAVNÍCH SCREENŮ (VIEWS) ---
function showView(viewId) {
    document.querySelectorAll(".view").forEach(view => {
        view.classList.remove("active");
    });
    document.getElementById(`view-view-${viewId}` ? `view-${viewId}` : "").classList.add("active");
    
    if (viewId === 'history') {
        renderHistory();
    }
}

function resetApp() {
    if(confirm("Opravdu chceš resetovat data a nastavení?")) {
        localStorage.removeItem("weatherfit_data");
        state = { user: { name: "", weight: 75, fitness: "intermediate", activities: [], kcalGoal: 2500, city: "Praha" }, forecast: [], plan: [], history: [] };
        document.getElementById("input-name").value = "";
        document.querySelectorAll(".activity-chip").forEach(c => c.classList.remove("active"));
        document.getElementById("step-3").classList.remove("active");
        document.getElementById("step-2").classList.remove("active");
        document.getElementById("step-1").classList.add("active");
        showView("setup");
        updateStepDots(1);
    }
}

// --- API POŽADAVKY (GEOCODING + FORECAST) ---
async function fetchWeatherAndPlan() {
    setLoaders(true);
    try {
        // 1. Geocoding - získání souřadnic města
        const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(state.user.city)}&count=1&language=cs&format=json`);
        const geoData = await geoRes.json();
        
        let lat = 50.0875, lon = 14.4214; 
        if (geoData.results && geoData.results.length > 0) {
            lat = geoData.results[0].latitude;
            lon = geoData.results[0].longitude;
            state.user.city = geoData.results[0].name;
        }

        // 2. Předpověď počasí na 7 dní
        const weatherRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&daily=weather_code,temperature_2m_max,precipitation_sum&timezone=auto`);
        const weatherData = await weatherRes.json();

        // Mapování srážek a teploty
        state.forecast = weatherData.daily.time.map((dateStr, i) => ({
            date: dateStr,
            code: weatherData.daily.weather_code[i],
            temp: weatherData.daily.temperature_2m_max[i],
            rain: weatherData.daily.precipitation_sum[i] || 0
        }));

        generateSmartPlan();
        saveState();
        renderAll();
    } catch (err) {
        console.error(err);
        alert("Chyba komunikace s API serverem. Používám offline zálohu.");
        generateFallbackData();
    } finally {
        setLoaders(false);
    }
}

function generateFallbackData() {http://127.0.0.1:3000/posledni%20projekt%20G/index.html?vscode-livepreview=true
    state.forecast = Array.from({length: 7}, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() + i);
        return { date: d.toISOString().split('T')[0], code: 1, temp: 19, rain: 0 };
    });
    generateSmartPlan();
    saveState();
    renderAll();
    setLoaders(false);
}

function refreshPlan() {
    fetchWeatherAndPlan();
}

// --- JEDNODUCHÝ A SPOLEHLIVÝ MATCHING ALGORITMUS ---
function generateSmartPlan() {
    state.plan = state.forecast.map(day => {

        // --- PODMÍNKY POČASÍ ---
        const rain = parseFloat(day.rain) || 0;
        const temp = parseFloat(day.temp) || 15;

        const heavyRain   = rain > 5;      // silný déšť (>5 mm) → rozhodně indoor
        const lightRain   = rain > 0.5;    // slabý déšť → venku jen nouzově
        const tooCold     = temp < 3;      // mráz → venku jen nouzově
        const veryCold    = temp < 8;      // zima → outdoor možné, ale méně ideální
        const veryHot     = temp > 34;     // vedro → venku jen nouzově
        const forceIndoor = heavyRain || tooCold || veryHot;
        const preferIndoor = lightRain || veryCold;

        // --- ROZDĚLENÍ AKTIVIT UŽIVATELE ---
        const userActivities   = state.user.activities;
        const outdoorAvail = userActivities.filter(id => ACTIVITY_TYPES[id]?.outdoor);
        const indoorAvail  = userActivities.filter(id => !ACTIVITY_TYPES[id]?.outdoor);

        // --- VÝBĚR NEJLEPŠÍ AKTIVITY ---
        let bestActivity = "walk"; // absolutní záložní

        if (forceIndoor) {
            // Nutně indoor — silný déšť, mráz nebo vedro
            if (indoorAvail.length > 0) {
                bestActivity = pickBestIndoor(indoorAvail, temp);
            } else {
                // Uživatel nemá žádný indoor sport — vezmi walk jako nouzovku
                bestActivity = "walk";
            }
        } else if (preferIndoor) {
            // Radši indoor, ale outdoor nevylučujeme
            if (indoorAvail.length > 0) {
                bestActivity = pickBestIndoor(indoorAvail, temp);
            } else if (outdoorAvail.length > 0) {
                bestActivity = pickBestOutdoor(outdoorAvail, temp);
            }
        } else {
            // Hezké počasí → venku
            if (outdoorAvail.length > 0) {
                bestActivity = pickBestOutdoor(outdoorAvail, temp);
            } else if (indoorAvail.length > 0) {
                bestActivity = pickBestIndoor(indoorAvail, temp);
            }
        }

        // --- DÉLKA A KALORIE ---
        let baseMinutes = 45;
        if (state.user.fitness === "beginner")  baseMinutes = 30;
        if (state.user.fitness === "advanced")  baseMinutes = 60;

        const kcal = Math.round(
            ACTIVITY_TYPES[bestActivity].met * state.user.weight * (baseMinutes / 60)
        );

        return {
            date:       day.date,
            activityId: bestActivity,
            duration:   baseMinutes,
            kcal:       kcal,
            completed:  false,
            weather:    { temp: day.temp, rain: rain, code: day.code }
        };
    });
}

// Vybere nejlepší indoor aktivitu podle ideální teploty (např. plavání vs. jóga)
function pickBestIndoor(indoorIds, temp) {
    return indoorIds.reduce((best, id) => {
        const diffBest = Math.abs(ACTIVITY_TYPES[best].idealTemp - temp);
        const diffCurr = Math.abs(ACTIVITY_TYPES[id].idealTemp  - temp);
        return diffCurr < diffBest ? id : best;
    });
}

// Vybere nejlepší outdoor aktivitu podle ideální teploty
function pickBestOutdoor(outdoorIds, temp) {
    return outdoorIds.reduce((best, id) => {
        const diffBest = Math.abs(ACTIVITY_TYPES[best].idealTemp - temp);
        const diffCurr = Math.abs(ACTIVITY_TYPES[id].idealTemp  - temp);
        return diffCurr < diffBest ? id : best;
    });
}

// --- RENDEROVACÍ ENGINE ---
function setLoaders(isLoading) {
    const loadingHtml = `<div class="loading-state"><div class="spinner"></div><span>Synchronizuji data...</span></div>`;
    if (isLoading) {
        document.getElementById("weather-strip").innerHTML = loadingHtml;
        document.getElementById("week-grid").innerHTML = loadingHtml;
    }
}

function renderAll() {
    document.getElementById("nav-user-name").textContent = `👤 ${state.user.name} (${state.user.city})`;
    renderGoalBanner();
    renderWeatherStrip();
    renderWeekGrid();
}

function renderGoalBanner() {
    const totalBurned = state.plan.reduce((sum, day) => sum + (day.completed ? day.kcal : 0), 0);
    const target = state.user.kcalGoal;
    const pct = target > 0 ? Math.min(Math.round((totalBurned / target) * 100), 100) : 0;

    document.getElementById("goal-actual").textContent = totalBurned;
    document.getElementById("goal-target").textContent = target;
    document.getElementById("goal-bar-fill").style.width = `${pct}%`;
    document.getElementById("goal-pct").textContent = `${pct}%`;
}

function renderWeatherStrip() {
    const container = document.getElementById("weather-strip");
    container.innerHTML = "";

    state.forecast.forEach(day => {
        const wmo = WMO_MAP[day.code] || { text: "Neznámo", icon: "☁️" };
        const card = document.createElement("div");
        card.className = "weather-card-mini";
        card.innerHTML = `
            <span class="w-date">${formatCzechDate(day.date, true)}</span>
            <span class="w-icon" title="${wmo.text}">${wmo.icon}</span>
            <span class="w-temp">${Math.round(day.temp)}°C</span>
        `;
        container.appendChild(card);
    });
}

function renderWeekGrid() {
    const container = document.getElementById("week-grid");
    container.innerHTML = "";

    let overallScoreSum = 0;

    state.plan.forEach((day, index) => {
        const act = ACTIVITY_TYPES[day.activityId];
        const wmo = WMO_MAP[day.weather.code] || { icon: "☁️" };
        
        // Výpočet jednoduchého skóre pro štítek kvality plánu
        overallScoreSum += (day.weather.temp > 12 && day.weather.rain === 0) ? 90 : 50;

        const card = document.createElement("div");
        card.className = `day-card ${day.completed ? 'completed' : ''}`;
        card.innerHTML = `
            <div class="day-card-header">
                <h3>${formatCzechDate(day.date, false)}</h3>
                <span class="day-w-badge">${wmo.icon} ${Math.round(day.weather.temp)}°C</span>
            </div>
            <div class="day-card-body">
                <div class="act-info">
                    <span class="act-icon">${act.icon}</span>
                    <div>
                        <div class="act-title">${act.name}</div>
                        <div class="act-meta">${day.duration} min / ${day.kcal} kcal</div>
                    </div>
                </div>
            </div>
            <div class="day-card-actions">
                <button class="btn-check" onclick="toggleDayCompleted(${index})">
                    ${day.completed ? "✓ Hotovo" : "Splnit"}
                </button>
                <button class="btn-edit-inline" onclick="openEditModal(${index})">✏️ Upravit</button>
            </div>
        `;
        container.appendChild(card);
    });

    // Ohodnocení celkového týdne učitelem/systémem
    const avgScore = Math.round(overallScoreSum / 7);
    const badge = document.getElementById("plan-score-badge");
    badge.textContent = `Efektivita plánu: ${avgScore}%`;
}

function toggleDayCompleted(index) {
    state.plan[index].completed = !state.plan[index].completed;
    
    // Pokud dokončil celý týden, uložíme do historie jako úspěch
    if (state.plan.every(d => d.completed)) {
        archiveCurrentWeek();
    }
    
    saveState();
    renderAll();
}

// --- MODÁLNÍ OKNO PRO EDITACI (OKAMŽITÁ BLOKACE ZÁPORNÝCH ZNAKŮ) ---
function openEditModal(index) {
    state.currentEditIndex = index;
    const day = state.plan[index];
    
    document.getElementById("modal-day-title").textContent = `Upravit: ${formatCzechDate(day.date, false)}`;
    
    let optionsHtml = Object.keys(ACTIVITY_TYPES).map(key => `
        <option value="${key}" ${day.activityId === key ? 'selected' : ''}>
            ${ACTIVITY_TYPES[key].icon} ${ACTIVITY_TYPES[key].name}
        </option>
    `).join('');

    const body = document.getElementById("modal-body");
    body.innerHTML = `
        <div class="form-group" style="margin-top:10px;">
            <label>Zvolit jinou aktivitu</label>
            <select id="modal-select-act">${optionsHtml}</select>
        </div>
        <div class="form-group" style="margin-top:15px;">
            <label>Doba trvání (v minutách)</label>
            <input type="number" id="modal-input-duration" value="${day.duration}" min="5" max="300"
                   oninput="if(this.value.includes('-') || this.value < 0) this.value = '';">
        </div>
    `;

    document.getElementById("modal-overlay").classList.add("active");
}
function closeModal() {
    document.getElementById("modal-overlay").classList.remove("active");
}

function saveEdit() {
    const idx = state.currentEditIndex;
    if (idx === null) return;

    const newAct = document.getElementById("modal-select-act").value;
    const newDur = parseInt(document.getElementById("modal-input-duration").value) || 30;

    state.plan[idx].activityId = newAct;
    state.plan[idx].duration = newDur;
    // Přepočítat kalorie na základě nového MET a času
    state.plan[idx].kcal = Math.round(ACTIVITY_TYPES[newAct].met * state.user.weight * (newDur / 60));

    closeModal();
    saveState();
    renderAll();
}

// --- HISTORIE (ROZŠÍŘENÁ LOGIKA) ---
function archiveCurrentWeek() {
    const totalBurned = state.plan.reduce((sum, d) => sum + d.kcal, 0);
    state.history.push({
        id: Date.now(),
        date: new Date().toLocaleDateString('cs-CZ'),
        burned: totalBurned,
        goal: state.user.kcalGoal
    });
    alert("🚀 Skvělé! Dokončil jsi všechny aktivity na tento týden. Plán byl archivován do historie.");
    generateSmartPlan(); // vygeneruje nový čistý týden
}

function renderHistory() {
    const container = document.getElementById("history-content");
    if(state.history.length === 0) {
        container.innerHTML = `<p style="text-align:center; color:var(--text-muted);">Zatím nemáš žádnou uzavřenou historii. Splň všechny aktivity aktuálního týdne!</p>`;
        return;
    }

    container.innerHTML = `
        <div class="card">
            <h2 style="margin-bottom:15px;">Uzavřené tréninkové cykly</h2>
            <ul style="list-style:none; padding:0;">
                ${state.history.map(h => `
                    <li style="padding:12px; border-bottom:1px solid var(--border); display:flex; justify-content:space-between; align-items:center;">
                        <span>📅 <strong>${h.date}</strong></span>
                        <span>Spáleno: <strong>${h.burned} / ${h.goal} kcal</strong></span>
                        <span style="color:var(--accent)">${h.burned >= h.goal ? '🏆 Splněno' : '👍 Téměř'}</span>
                    </li>
                `).join('')}
            </ul>
        </div>
    `;
}

// --- POMOCNÉ FUNKCE ---
function formatCzechDate(dateStr, short = false) {
    const d = new Date(dateStr);
    const days = ["Neděle", "Pondělí", "Úterý", "Středa", "Čtvrtek", "Pátek", "Sobota"];
    const daysShort = ["Ne", "Po", "Út", "St", "Čt", "Pá", "So"];
    return short 
        ? `${daysShort[d.getDay()]} ${d.getDate()}.${d.getMonth()+1}.`
        : `${days[d.getDay()]} (${d.getDate()}.${d.getMonth()+1}.)`;
}
if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js");
}
