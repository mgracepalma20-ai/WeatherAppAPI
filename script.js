// API key handling: prefer localStorage, fallback to provided default
const SAVED_KEY_NAME = 'owm_api_key';
// Provided API key (from user). It will be saved to localStorage on first run.
const DEFAULT_KEY = '8cc489d9aebcfa93cd6bf0c427ae35b2';
let API_KEY = localStorage.getItem(SAVED_KEY_NAME) || DEFAULT_KEY || '';
// If there was no saved key but we have a default, persist it so UI reflects stored state
if(!localStorage.getItem(SAVED_KEY_NAME) && API_KEY){
  try{ localStorage.setItem(SAVED_KEY_NAME, API_KEY); }catch(e){ /* ignore storage errors */ }
}

const elements = {
  form: document.getElementById('search-form'),
  input: document.getElementById('city-input'),
  locBtn: document.getElementById('loc-btn'),
  result: document.getElementById('result'),
  city: document.getElementById('city'),
  desc: document.getElementById('desc'),
  icon: document.getElementById('icon'),
  temp: document.getElementById('temp'),
  feels: document.getElementById('feels'),
  humidity: document.getElementById('humidity'),
  wind: document.getElementById('wind'),
  error: document.getElementById('error')
};

// API key inputs
elements.apiInput = document.getElementById('api-key-input');
elements.saveKeyBtn = document.getElementById('save-key');
elements.clearKeyBtn = document.getElementById('clear-key');

function updateApiKeyUI(){
  if(!elements.apiInput) return;
  elements.apiInput.value = API_KEY || '';
}

function showError(msg){
  elements.error.textContent = msg;
  elements.result.classList.remove('hidden');
}

function clearError(){
  elements.error.textContent = '';
}

function renderWeather(data){
  clearError();
  elements.city.textContent = `${data.name}, ${data.sys?.country ?? ''}`;
  elements.desc.textContent = data.weather?.[0]?.description ?? '';
  const icon = data.weather?.[0]?.icon;
  elements.icon.src = icon ? `https://openweathermap.org/img/wn/${icon}@2x.png` : '';
  elements.icon.alt = data.weather?.[0]?.description ?? 'weather icon';
  elements.temp.textContent = Math.round(data.main.temp);
  elements.feels.textContent = Math.round(data.main.feels_like);
  elements.humidity.textContent = data.main.humidity;
  elements.wind.textContent = data.wind.speed;
  elements.result.classList.remove('hidden');
}

async function fetchWeatherByCity(city){
  if(!city) return showError('Please enter a city');
  if(!API_KEY) return showError('No API key set. Please paste your OpenWeatherMap API key above and click Save.');
  try{
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&units=metric&appid=${API_KEY}`;
    const res = await fetch(url);
    if(!res.ok){
      if(res.status === 401) throw new Error('Invalid API key (401 Unauthorized)');
      if(res.status === 404) throw new Error('City not found');
      const txt = await res.text().catch(()=>res.statusText);
      throw new Error(`Failed to fetch weather (${res.status}): ${txt}`);
    }
    const data = await res.json();
    renderWeather(data);
  }catch(err){
    // network error could be TypeError
    if(err instanceof TypeError) showError('Network error — check your connection or CORS policy');
    else showError(err.message);
  }
}

async function fetchWeatherByCoords(lat, lon){
  if(!API_KEY) return showError('No API key set. Please paste your OpenWeatherMap API key above and click Save.');
  try{
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`;
    const res = await fetch(url);
    if(!res.ok){
      if(res.status === 401) throw new Error('Invalid API key (401 Unauthorized)');
      throw new Error(`Failed to fetch weather for location (${res.status})`);
    }
    const data = await res.json();
    renderWeather(data);
  }catch(err){
    if(err instanceof TypeError) showError('Network error — check your connection or CORS policy');
    else showError(err.message);
  }
}

elements.form.addEventListener('submit', e =>{
  e.preventDefault();
  const city = elements.input.value.trim();
  fetchWeatherByCity(city);
});

elements.locBtn.addEventListener('click', ()=>{
  if(!navigator.geolocation){
    showError('Geolocation is not supported by your browser');
    return;
  }
  navigator.geolocation.getCurrentPosition(pos =>{
    const {latitude, longitude} = pos.coords;
    fetchWeatherByCoords(latitude, longitude);
  }, err =>{
    showError('Unable to retrieve location');
  });
});

// Save and clear API key handlers
if(elements.saveKeyBtn){
  elements.saveKeyBtn.addEventListener('click', ()=>{
    const val = elements.apiInput.value.trim();
    if(!val) return showError('API key is empty');
    API_KEY = val;
    localStorage.setItem(SAVED_KEY_NAME, API_KEY);
    clearError();
    updateApiKeyUI();
  });
}
if(elements.clearKeyBtn){
  elements.clearKeyBtn.addEventListener('click', ()=>{
    API_KEY = '';
    localStorage.removeItem(SAVED_KEY_NAME);
    updateApiKeyUI();
    showError('API key cleared');
  });
}

// initialize API key input value
updateApiKeyUI();

// Optional: perform a default fetch for a sample city
// fetchWeatherByCity('Manila');
