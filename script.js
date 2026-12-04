
// =====================================
// WEATHERLY - WEATHER APPLICATION
// =====================================

// Default location: Sivakasi, Tamil Nadu
let latitude = 9.4533;
let longitude = 77.7977;
let cityName = "Sivakasi";
let weatherData = null;
let airData = null;
let currentPage = "today";
let radarMap = null;

const content = document.getElementById("weatherContent");
const loading = document.getElementById("loading");
const errorMessage = document.getElementById("errorMessage");

const weatherAPI = "https://api.open-meteo.com/v1/forecast";
const airAPI = "https://air-quality-api.open-meteo.com/v1/air-quality";

// Weather codes
function getWeather(code) {
    if (code === 0) return ["Clear Sky", "fa-sun"];
    if (code <= 2) return ["Partly Cloudy", "fa-cloud-sun"];
    if (code === 3) return ["Cloudy", "fa-cloud"];
    if (code <= 48) return ["Foggy", "fa-smog"];
    if (code <= 57) return ["Drizzle", "fa-cloud-rain"];
    if (code <= 67) return ["Rainy", "fa-cloud-showers-heavy"];
    if (code <= 77) return ["Snow", "fa-snowflake"];
    if (code <= 82) return ["Rain Showers", "fa-cloud-showers-heavy"];
    if (code <= 86) return ["Snow Showers", "fa-snowflake"];
    return ["Thunderstorm", "fa-cloud-bolt"];
}

function getDate(date) {
    return new Date(date + "T12:00:00").toLocaleDateString(
        "en-IN",
        { weekday: "short", day: "2-digit", month: "short" }
    );
}

function getTime(date) {
    return new Date(date).toLocaleTimeString(
        "en-IN",
        { hour: "2-digit", minute: "2-digit", hour12: true }
    );
}

function getAQIStatus(value) {
    if (value <= 50) return ["Good", "aqi-good"];
    if (value <= 100) return ["Moderate", "aqi-moderate"];
    if (value <= 150) return ["Unhealthy for Sensitive Groups", "aqi-moderate"];
    return ["Unhealthy", ""];
}

// =====================================
// FETCH WEATHER DATA
// =====================================

async function loadWeather() {
    loading.style.display = "block";
    errorMessage.textContent = "";
    content.innerHTML = "";

    try {
        const weatherURL =
            `${weatherAPI}?latitude=${latitude}&longitude=${longitude}` +
            `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m,wind_gusts_10m,uv_index` +
            `&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,visibility,uv_index` +
            `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max,wind_speed_10m_max` +
            `&timezone=auto&forecast_days=16`;

        const airURL =
            `${airAPI}?latitude=${latitude}&longitude=${longitude}` +
            `&current=us_aqi,european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone` +
            `&hourly=alder_pollen,birch_pollen,grass_pollen,mugwort_pollen,olive_pollen,ragweed_pollen` +
            `&timezone=auto&forecast_days=5`;

        const [weatherResponse, airResponse] = await Promise.all([
            fetch(weatherURL),
            fetch(airURL)
        ]);

        if (!weatherResponse.ok) throw new Error("Weather data unavailable");

        weatherData = await weatherResponse.json();
        airData = airResponse.ok ? await airResponse.json() : null;

        loading.style.display = "none";
        renderPage(currentPage);

    } catch (error) {
        loading.style.display = "none";
        errorMessage.textContent =
            "Unable to load weather. Please check your internet connection and try again.";
        console.error(error);
    }
}

// =====================================
// SIDEBAR NAVIGATION
// =====================================

document.querySelectorAll(".sidebar-link").forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();

        const page = link.dataset.page;

        document.querySelectorAll(".sidebar-link").forEach(item => {
            item.classList.remove("active");
        });

        link.classList.add("active");
        currentPage = page;

        renderPage(page);

        history.replaceState(null, "", "#" + page);
        window.scrollTo(0, 0);
    });
});

function renderPage(page) {
    if (!weatherData) return;

    if (radarMap) {
        radarMap.remove();
        radarMap = null;
    }

    switch (page) {
        case "today":
            showToday();
            break;
        case "hourly":
            showHourly();
            break;
        case "ten-day":
            showTenDay();
            break;
        case "monthly":
            showMonthly();
            break;
        case "allergy":
            showAllergy();
            break;
        case "air-quality":
            showAirQuality();
            break;
        case "radar":
            showRadar();
            break;
        default:
            showToday();
    }
}

// =====================================
// COMMON PAGE HEADING
// =====================================

function heading(title) {
    return `
        <div class="page-heading">
            <h1>${cityName} ${title}</h1>
            <p>${cityName}, Tamil Nadu · Updated ${getTime(weatherData.current.time)}</p>
        </div>
    `;
}

// =====================================
// TODAY PAGE
// =====================================

function showToday() {
    const c = weatherData.current;
    const d = weatherData.daily;
    const w = getWeather(c.weather_code);
    const aqi = airData?.current?.us_aqi ?? "--";
    const aqiStatus = typeof aqi === "number"
        ? getAQIStatus(aqi)
        : ["Unavailable", ""];

    const details = [
        ["fa-wind", "Wind", `${c.wind_speed_10m} km/h`],
        ["fa-droplet", "Humidity", `${c.relative_humidity_2m}%`],
        ["fa-gauge", "Pressure", `${c.pressure_msl} hPa`],
        ["fa-temperature-half", "Feels Like", `${c.apparent_temperature}°C`],
        ["fa-eye", "Visibility", `${weatherData.hourly.visibility?.[0] != null
            ? (weatherData.hourly.visibility[0] / 1000).toFixed(1) + " km"
            : "Unavailable"}`],
        ["fa-cloud", "Cloud Cover", `${c.cloud_cover}%`],
        ["fa-sun", "UV Index", c.uv_index ?? "--"],
        ["fa-cloud-rain", "Precipitation", `${c.precipitation} mm`],
        ["fa-sun", "Sunrise", getTime(d.sunrise[0])],
        ["fa-moon", "Sunset", getTime(d.sunset[0])]
    ];

    content.innerHTML = `
        ${heading("Weather")}

        <div class="dashboard-grid">

            <div>
                <div class="weather-hero">
                    <div>
                        <div class="temperature">${Math.round(c.temperature_2m)}°C</div>
                        <p>${w[0]}</p>
                        <p class="feels-like">
                            Feels like ${Math.round(c.apparent_temperature)}°C
                        </p>
                    </div>

                    <div class="weather-condition">
                        <i class="fa-solid ${w[1]}"></i>
                        <h3>${w[0]}</h3>
                        <p>${cityName}</p>
                    </div>
                </div>

                <div class="weather-card">
                    <h2>Today's Weather Details</h2>
                    <div class="details-grid">
                        ${details.map(item => `
                            <div class="detail-item">
                                <span class="detail-label">
                                    <i class="fa-solid ${item[0]}"></i>
                                    ${item[1]}
                                </span>
                                <span class="detail-value">${item[2]}</span>
                            </div>
                        `).join("")}
                    </div>
                </div>

                <div class="weather-card">
                    <h2>${cityName} Daily Forecast</h2>
                    ${dailyRows(7)}
                </div>
            </div>

            <div>
                <div class="weather-card">
                    <h2>Air Quality Index</h2>
                    <div class="aqi-circle">${aqi}</div>
                    <p class="aqi-status ${aqiStatus[1]}">${aqiStatus[0]}</p>
                    <p class="small-text">US Air Quality Index</p>
                    <button class="primary-btn" style="width:100%;margin-top:20px"
                        onclick="goToPage('air-quality')">
                        See Details
                    </button>
                </div>

                <div class="weather-card">
                    <h2>Health & Activities</h2>
                    <i class="fa-solid fa-spa"
                        style="font-size:35px;color:#3871cb"></i>
                    <h3 style="margin-top:15px">Seasonal Allergies</h3>
                    <p class="muted" style="margin-top:10px">
                        Check pollen levels for your area.
                    </p>
                    <button class="primary-btn"
                        style="margin-top:18px"
                        onclick="goToPage('allergy')">
                        Allergy Details
                    </button>
                </div>

                <div class="weather-card">
                    <h2>Weather Information</h2>
                    <p class="muted">Wind speed: ${c.wind_speed_10m} km/h</p>
                    <p class="muted" style="margin-top:12px">
                        Humidity: ${c.relative_humidity_2m}%
                    </p>
                </div>
            </div>

        </div>
    `;
}

// =====================================
// DAILY FORECAST ROWS
// =====================================

function dailyRows(limit = 10) {
    const d = weatherData.daily;
    const maxTemp = Math.max(...d.temperature_2m_max.slice(0, limit));
    const minTemp = Math.min(...d.temperature_2m_min.slice(0, limit));

    return d.time.slice(0, limit).map((date, i) => {
        const w = getWeather(d.weather_code[i]);
        const low = d.temperature_2m_min[i];
        const high = d.temperature_2m_max[i];

        const width = Math.max(
            10,
            ((high - minTemp) / Math.max(1, maxTemp - minTemp)) * 85
        );

        return `
            <div class="forecast-row">
                <strong>${i === 0 ? "Today" : getDate(date)}</strong>
                <i class="fa-solid ${w[1]} forecast-icon"></i>
                <span>${w[0]}</span>
                <span>${Math.round(low)}°</span>
                <div class="temperature-bar">
                    <span style="width:${width}%"></span>
                </div>
                <strong class="wind-value">${Math.round(high)}°</strong>
            </div>
        `;
    }).join("");
}

// =====================================
// HOURLY PAGE
// =====================================

function showHourly() {
    const h = weatherData.hourly;
    const now = new Date(weatherData.current.time);
    const start = h.time.findIndex(t => new Date(t) >= now);
    const first = start < 0 ? 0 : start;

    const rows = h.time.slice(first, first + 24).map((time, index) => {
        const i = first + index;
        const w = getWeather(h.weather_code[i]);

        return `
            <div class="hour-row">
                <strong>${getTime(time)}</strong>
                <strong>${Math.round(h.temperature_2m[i])}°</strong>
                <i class="fa-solid ${w[1]} forecast-icon"></i>
                <span>${w[0]}</span>
                <span class="extra-value">${h.relative_humidity_2m[i]}% humidity</span>
                <span class="extra-value">${h.precipitation_probability[i] ?? 0}% rain</span>
            </div>

            <div class="hour-details">
                <span>Wind: ${h.wind_speed_10m[i]} km/h</span>
                <span>UV Index: ${h.uv_index[i] ?? "--"}</span>
                <span>Visibility: ${h.visibility[i] != null
                    ? (h.visibility[i] / 1000).toFixed(1) + " km"
                    : "--"}</span>
            </div>
        `;
    }).join("");

    content.innerHTML = `
        ${heading("Hourly Forecast")}

        <div class="weather-card">
            <h2>Hourly Weather Forecast</h2>
            <p class="muted" style="margin-bottom:25px">
                Next 24 hours · Local time
            </p>
            ${rows}
        </div>
    `;
}

// =====================================
// 10 DAY PAGE
// =====================================

function showTenDay() {
    content.innerHTML = `
        ${heading("Daily Forecast")}

        <div class="weather-card">
            <h2>10 Day Weather Forecast</h2>

            <div class="forecast-row muted">
                <strong>Day</strong>
                <span></span>
                <strong>Conditions</strong>
                <strong>Low</strong>
                <span>Temperature</span>
                <strong>High</strong>
            </div>

            ${dailyRows(10)}
        </div>
    `;
}

// =====================================
// MONTHLY PAGE
// =====================================

function showMonthly() {
    const d = weatherData.daily;
    const days = d.time.length;

    const avgHigh = d.temperature_2m_max.reduce((a,b) => a+b,0) / days;
    const avgLow = d.temperature_2m_min.reduce((a,b) => a+b,0) / days;

    const rainyDays = d.precipitation_probability_max.filter(v => v >= 40).length;

    content.innerHTML = `
        ${heading("Monthly Weather")}

        <div class="weather-card">
            <h2>Monthly Weather Overview</h2>
            <p class="muted">
                Available daily outlook for the next ${days} days.
                This is not a full 30-day forecast.
            </p>
        </div>

        <div class="month-grid">
            <div class="month-card">
                <i class="fa-solid fa-temperature-high"></i>
                <h3>Average High</h3>
                <h2>${avgHigh.toFixed(1)}°C</h2>
            </div>

            <div class="month-card">
                <i class="fa-solid fa-temperature-low"></i>
                <h3>Average Low</h3>
                <h2>${avgLow.toFixed(1)}°C</h2>
            </div>

            <div class="month-card">
                <i class="fa-solid fa-cloud-rain"></i>
                <h3>Rain Chance Days</h3>
                <h2>${rainyDays}</h2>
            </div>
        </div>

        <div class="weather-card" style="margin-top:22px">
            <h2>Daily Weather Outlook</h2>
            ${dailyRows(16)}
        </div>
    `;
}

// =====================================
// ALLERGY TRACKER
// =====================================

function showAllergy() {
    const pollen = airData?.hourly || {};

    const pollenTypes = [
        ["Tree Pollen", "alder_pollen", "fa-tree"],
        ["Birch Pollen", "birch_pollen", "fa-leaf"],
        ["Grass Pollen", "grass_pollen", "fa-seedling"],
        ["Mugwort Pollen", "mugwort_pollen", "fa-spa"],
        ["Olive Pollen", "olive_pollen", "fa-tree"],
        ["Ragweed Pollen", "ragweed_pollen", "fa-wind"]
    ];

    const cards = pollenTypes.map(item => {
        const value = pollen[item[1]]?.[0];
        const result = value == null
            ? "Unavailable"
            : value === 0 ? "None detected"
            : value < 10 ? "Low"
            : value < 50 ? "Moderate"
            : "High";

        return `
            <div class="allergy-card">
                <i class="fa-solid ${item[2]}"></i>
                <h3>${item[0]}</h3>
                <p>Current level: <strong>${result}</strong></p>
                <p class="muted" style="margin-top:10px">
                    ${value == null ? "No data available" : value + " grains/m³"}
                </p>
            </div>
        `;
    }).join("");

    content.innerHTML = `
        ${heading("Pollen Breakdown")}

        <div class="weather-card">
            <h2>Seasonal Allergy Tracker</h2>
            <p class="muted">
                Pollen information based on available air-quality data.
                Pollen values may not be available for every location.
            </p>
        </div>

        <div class="allergy-grid">
            ${cards}
        </div>
    `;
}

// =====================================
// AIR QUALITY PAGE
// =====================================

function showAirQuality() {
    const a = airData?.current;

    if (!a) {
        content.innerHTML = `
            ${heading("Air Quality")}
            <div class="weather-card">
                <h2>Air quality data unavailable</h2>
                <p>Please try again later.</p>
            </div>
        `;
        return;
    }

    const aqi = a.us_aqi ?? "--";
    const status = typeof aqi === "number"
        ? getAQIStatus(aqi)
        : ["Unavailable", ""];

    const pollutants = [
        ["O3 (Ozone)", a.ozone, "µg/m³"],
        ["CO (Carbon Monoxide)", a.carbon_monoxide, "µg/m³"],
        ["NO2 (Nitrogen Dioxide)", a.nitrogen_dioxide, "µg/m³"],
        ["PM10", a.pm10, "µg/m³"],
        ["PM2.5", a.pm2_5, "µg/m³"],
        ["SO2 (Sulphur Dioxide)", a.sulphur_dioxide, "µg/m³"]
    ];

    content.innerHTML = `
        ${heading("Air Quality")}

        <div class="weather-card">
            <h2>Air Quality Index</h2>
            <div class="aqi-circle">${aqi}</div>
            <p class="aqi-status ${status[1]}">${status[0]}</p>
            <p class="small-text">US Air Quality Index</p>
        </div>

        <h2 class="section-title">All Pollutants</h2>

        <div class="pollutant-grid">
            ${pollutants.map(p => `
                <div class="pollutant-card">
                    <div class="pollutant-number">
                        ${p[1] == null ? "--" : Number(p[1]).toFixed(0)}
                    </div>
                    <div>
                        <strong>${p[0]}</strong>
                        <p class="muted">
                            ${p[1] == null ? "Unavailable" : Number(p[1]).toFixed(2) + " " + p[2]}
                        </p>
                    </div>
                </div>
            `).join("")}
        </div>
    `;
}

// =====================================
// RADAR PAGE
// =====================================

async function showRadar() {
    content.innerHTML = `
        ${heading("Weather Radar")}

        <div class="weather-card">
            <h2>Live Weather Radar</h2>
            <p class="muted" style="margin-bottom:20px">
                Map centered on ${cityName}. Radar availability depends
                on the external weather map provider.
            </p>
            <div id="radarMap"></div>
        </div>
    `;

    if (typeof L === "undefined") {
        document.getElementById("radarMap").innerHTML =
            "Radar map library could not load.";
        return;
    }

    radarMap = L.map("radarMap").setView(
        [latitude, longitude], 7
    );

    L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
            attribution: "&copy; OpenStreetMap contributors"
        }
    ).addTo(radarMap);

    L.marker([latitude, longitude])
        .addTo(radarMap)
        .bindPopup(cityName)
        .openPopup();

    try {
        const response = await fetch(
            "https://api.rainviewer.com/public/weather-maps.json"
        );

        if (!response.ok) throw new Error("Radar unavailable");

        const data = await response.json();
        const frames = data.radar?.past || [];
        const latest = frames[frames.length - 1];

        if (latest && radarMap) {
            L.tileLayer(
                `https://tilecache.rainviewer.com${latest.path}/256/{z}/{x}/{y}/2/1_1.png`,
                { opacity: 0.65, attribution: "Radar: RainViewer" }
            ).addTo(radarMap);
        }
    } catch (error) {
        console.log("Radar overlay unavailable:", error);
    }

    setTimeout(() => {
        if (radarMap) radarMap.invalidateSize();
    }, 300);
}

// =====================================
// NAVIGATION HELPER
// =====================================

function goToPage(page) {
    const link = document.querySelector(
        `.sidebar-link[data-page="${page}"]`
    );

    if (link) link.click();
}

// =====================================
// CITY SEARCH
// =====================================

async function searchCity() {
    const city = document.getElementById("cityInput").value.trim();

    if (!city) {
        alert("Please enter a city name");
        return;
    }

    try {
        loading.style.display = "block";

        const response = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`
        );

        const data = await response.json();

        if (!data.results || data.results.length === 0) {
            loading.style.display = "none";
            alert("City not found. Please try another city.");
            return;
        }

        latitude = data.results[0].latitude;
        longitude = data.results[0].longitude;
        cityName = data.results[0].name;

        document.getElementById("cityInput").value = "";
        await loadWeather();

    } catch (error) {
        loading.style.display = "none";
        alert("Unable to search city. Please try again.");
    }
}

document.getElementById("searchBtn").addEventListener(
    "click", searchCity
);

document.getElementById("cityInput").addEventListener(
    "keydown", event => {
        if (event.key === "Enter") searchCity();
    }
);

// =====================================
// CURRENT LOCATION
// =====================================

document.getElementById("locationBtn").addEventListener(
    "click", () => {
        if (!navigator.geolocation) {
            alert("Location is not supported by your browser.");
            return;
        }

        navigator.geolocation.getCurrentPosition(
            async position => {
                latitude = position.coords.latitude;
                longitude = position.coords.longitude;

                try {
                    const response = await fetch(
                        `https://geocoding-api.open-meteo.com/v1/reverse?latitude=${latitude}&longitude=${longitude}&language=en&format=json`
                    );
                    const data = await response.json();

                    cityName = data.name || data.results?.[0]?.name || "My Location";
                } catch {
                    cityName = "My Location";
                }

                await loadWeather();
            },
            () => alert("Please allow location access in your browser.")
        );
    }
);

// =====================================
// REFRESH
// =====================================

document.getElementById("refreshBtn").addEventListener(
    "click", loadWeather
);

// =====================================
// INITIALIZE APP
// =====================================

const initialPage = location.hash.replace("#", "");

const validPages = [
    "today", "hourly", "ten-day", "monthly",
    "allergy", "air-quality", "radar"
];

if (validPages.includes(initialPage)) {
    currentPage = initialPage;
    document.querySelectorAll(".sidebar-link").forEach(link => {
        link.classList.toggle(
            "active",
            link.dataset.page === currentPage
        );
    });
}

loadWeather();
