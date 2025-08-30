// ============ Helpers ============ //
const $ = (sel, ctx=document) => ctx.querySelector(sel);
const $$ = (sel, ctx=document) => Array.from(ctx.querySelectorAll(sel));
const setYear = () => $('#year').textContent = new Date().getFullYear();

// ============ Theme Toggle ============ //
const themeToggle = $('#themeToggle');
(function initTheme(){
  const saved = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-theme', saved);
  updateThemeIcon(saved);
})();
themeToggle.addEventListener('click', () => {
  const cur = document.documentElement.getAttribute('data-theme');
  const next = cur === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('theme', next);
  updateThemeIcon(next);
});
function updateThemeIcon(mode){
  themeToggle.innerHTML = mode === 'dark'
    ? '<i class="fa-solid fa-sun"></i>'
    : '<i class="fa-solid fa-moon"></i>';
}

// ============ Header: Nav & Search ============ //
const hamburger = $('#hamburger');
const nav = $('#nav');
hamburger.addEventListener('click', ()=> nav.classList.toggle('open'));

// Search panel
const openSearch = $('#openSearch');
const closeSearch = $('#closeSearch');
const searchPanel = $('#searchPanel');
openSearch.addEventListener('click', ()=> searchPanel.classList.add('active'));
closeSearch.addEventListener('click', ()=> searchPanel.classList.remove('active'));

// Search sync with filter Destination
const searchInput = $('#searchInput');
const filterDestination = $('#filterDestination');
searchInput.addEventListener('input', e => { filterDestination.value = e.target.value; });

// Sticky year
setYear();

// ============ AOS ============ //
AOS.init({ duration: 700, once: true });

// ============ Packages: Filter Logic ============ //
const packageList = $('#packageList');
const applyFilters = $('#applyFilters');
const filterBudget = $('#filterBudget');
const filterDuration = $('#filterDuration');

function durationBucket(days){
  if (days <= 3) return 'short';
  if (days <= 7) return 'medium';
  return 'long';
}

function applyPackageFilters(){
  const dest = filterDestination.value.trim().toLowerCase();
  const budget = Number(filterBudget.value || Infinity);
  const dur = filterDuration.value;

  $$('.package', packageList).forEach(card => {
    const cDest = card.dataset.destination.toLowerCase();
    const cPrice = Number(card.dataset.price);
    const cDays = Number(card.dataset.days);
    const matchesDest = !dest || cDest.includes(dest);
    const matchesBudget = !filterBudget.value || cPrice <= budget;
    const matchesDur = !dur || durationBucket(cDays) === dur;
    card.style.display = (matchesDest && matchesBudget && matchesDur) ? '' : 'none';
  });
}
applyFilters.addEventListener('click', applyPackageFilters);
[filterDestination, filterBudget, filterDuration].forEach(el => el.addEventListener('change', applyPackageFilters));

// ============ Leaflet Map ============ //
let map = L.map('leafletMap', { scrollWheelZoom: false, attributionControl: true }).setView([30, 10], 2);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{
  maxZoom: 19
}).addTo(map);

const markers = [];
$$('.package').forEach(card => {
  const lat = parseFloat(card.dataset.lat);
  const lng = parseFloat(card.dataset.lng);
  const title = card.dataset.destination;
  const price = card.dataset.price;
  const days = card.dataset.days;
  const m = L.marker([lat, lng]).addTo(map).bindPopup(`<strong>${title}</strong><br>$${price} • ${days} days`);
  markers.push({card, marker:m});
  // highlight card on marker click
  m.on('click', ()=> {
    card.scrollIntoView({behavior:'smooth', block:'center'});
    card.classList.add('pulse');
    setTimeout(()=>card.classList.remove('pulse'), 1200);
  });
});

// "View on Map" buttons
$$('.focus-on-map').forEach((btn, idx) => {
  btn.addEventListener('click', (e)=> {
    const card = e.currentTarget.closest('.package');
    const lat = parseFloat(card.dataset.lat);
    const lng = parseFloat(card.dataset.lng);
    map.setView([lat,lng], 10, {animate:true});
    const m = markers.find(m=>m.card===card)?.marker;
    if(m){ m.openPopup(); }
  });
});

// pulse animation for card focus
const stylePulse = document.createElement('style');
stylePulse.textContent = `
.pulse{box-shadow:0 0 0 0 rgba(37,99,235,.7); animation:pulse 1.2s ease 1;}
@keyframes pulse{to{box-shadow:0 0 0 20px rgba(37,99,235,0);}}
`;
document.head.appendChild(stylePulse);

// ============ Reviews (Swiper) ============ //
const reviewSwiper = new Swiper('.review-swiper', {
  loop: true,
  spaceBetween: 16,
  slidesPerView: 1,
  autoplay: { delay: 3500, disableOnInteraction:false },
  pagination: { el: '.swiper-pagination', clickable:true },
  navigation: { nextEl: '.swiper-button-next', prevEl: '.swiper-button-prev' },
  breakpoints: {
    640: { slidesPerView: 2 },
    1024: { slidesPerView: 3 }
  }
});

// Brands (Contact)
new Swiper('.brand-swiper', {
  loop:true, slidesPerView:2, spaceBetween:16, autoplay:{delay:2000},
  breakpoints:{ 640:{slidesPerView:3}, 900:{slidesPerView:4} }
});

// ============ Payment: Credit Card Form ============ //
const cardPreview = $('#cardPreview');
const cardNumber = $('#cardNumber');
const cardName = $('#cardName');
const cardExpiry = $('#cardExpiry');
const cardCvv = $('#cardCvv');

const previewNumber = $('#previewNumber');
const previewName = $('#previewName');
const previewExpiry = $('#previewExpiry');
const previewCvv = $('#previewCvv');
const cardBrand = $('#cardBrand');

function detectBrand(num){
  const n = num.replace(/\s+/g,'');
  if(/^4/.test(n)) return 'VISA';
  if(/^5[1-5]/.test(n) || /^2(2|7)/.test(n)) return 'Mastercard';
  if(/^3[47]/.test(n)) return 'AMEX';
  if(/^6(011|5)/.test(n)) return 'Discover';
  return 'CARD';
}
function formatCardNumber(v){
  return v.replace(/\D/g,'').slice(0,16).replace(/(\d{4})(?=\d)/g,'$1 ').trim();
}
function formatExpiry(v){
  const digits = v.replace(/\D/g,'').slice(0,4);
  if(digits.length<=2) return digits;
  return digits.slice(0,2)+'/'+digits.slice(2);
}

cardNumber.addEventListener('input', e=>{
  e.target.value = formatCardNumber(e.target.value);
  previewNumber.textContent = e.target.value || '#### #### #### ####';
  cardBrand.textContent = detectBrand(e.target.value);
});
cardName.addEventListener('input', e=>{
  previewName.textContent = (e.target.value || 'YOUR NAME').toUpperCase();
});
cardExpiry.addEventListener('input', e=>{
  e.target.value = formatExpiry(e.target.value);
  previewExpiry.textContent = e.target.value || 'MM/YY';
});
cardCvv.addEventListener('input', e=>{
  const v = e.target.value.replace(/\D/g,'').slice(0,4);
  e.target.value = v;
  previewCvv.textContent = v || 'CVV';
});
cardCvv.addEventListener('focus', ()=> cardPreview.classList.add('flipped'));
cardCvv.addEventListener('blur', ()=> cardPreview.classList.remove('flipped'));

$('#cardForm').addEventListener('submit', e=>{
  e.preventDefault();
  // Simple validations
  const n = cardNumber.value.replace(/\s/g,'');
  const ex = cardExpiry.value;
  const cvv = cardCvv.value;
  if(n.length < 16) return alert('Please enter a valid 16-digit card number.');
  if(!/^\d{2}\/\d{2}$/.test(ex)) return alert('Invalid expiry. Use MM/YY.');
  if(cvv.length < 3) return alert('Invalid CVV.');
  alert('Payment successful! (demo)');
  e.target.reset();
  previewNumber.textContent='#### #### #### ####';
  previewName.textContent='YOUR NAME';
  previewExpiry.textContent='MM/YY';
  previewCvv.textContent='CVV';
  cardBrand.textContent='VISA';
});

// ============ Weather: Open-Meteo (Geocoding + Forecast) ============ //
const weatherForm = $('#weatherForm');
const weatherCity = $('#weatherCity');
const weatherResult = $('#weatherResult');

async function getGeo(city){
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`;
  const res = await fetch(url);
  if(!res.ok) throw new Error('Geocoding failed');
  const data = await res.json();
  if(!data.results || !data.results.length) throw new Error('City not found');
  const { latitude, longitude, name, country } = data.results[0];
  return { lat: latitude, lng: longitude, label: `${name}, ${country}` };
}

async function getForecast(lat, lng){
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=auto`;
  const res = await fetch(url);
  if(!res.ok) throw new Error('Forecast failed');
  return await res.json();
}

function codeToEmoji(code){
  // Minimal mapping
  if([0].includes(code)) return '☀️';
  if([1,2,3].includes(code)) return '⛅';
  if([45,48].includes(code)) return '🌫️';
  if([51,53,55,61,63,65,80,81,82].includes(code)) return '🌧️';
  if([71,73,75,85,86].includes(code)) return '❄️';
  if([95,96,99].includes(code)) return '⛈️';
  return '🌤️';
}

weatherForm.addEventListener('submit', async (e)=>{
  e.preventDefault();
  const city = weatherCity.value.trim();
  if(!city) return;
  weatherResult.innerHTML = 'Loading...';
  try{
    const geo = await getGeo(city);
    const fc = await getForecast(geo.lat, geo.lng);
    const d = fc.daily;
    let html = `<div class="w-head">${geo.label}</div>`;
    html += d.time.slice(0,5).map((date, i) => {
      const max = Math.round(d.temperature_2m_max[i]);
      const min = Math.round(d.temperature_2m_min[i]);
      const emoji = codeToEmoji(d.weathercode[i]);
      return `
        <div class="w-card">
          <div>${new Date(date).toLocaleDateString()}</div>
          <div class="temp">${max}° / ${min}°</div>
          <div class="icon" style="font-size:24px">${emoji}</div>
        </div>
      `;
    }).join('');
    weatherResult.innerHTML = html;
  }catch(err){
    weatherResult.textContent = err.message || 'Could not load weather.';
  }
});

// ============ Newsletter (Dummy) ============ //
$('#newsletterForm').addEventListener('submit', e=>{
  e.preventDefault();
  const email = $('#newsletterEmail').value.trim();
  if(!/^\S+@\S+\.\S+$/.test(email)) return alert('Enter a valid email.');
  alert('Subscribed! (demo)');
  e.target.reset();
});

// ============ Contact (Dummy) ============ //
$('#contactForm').addEventListener('submit', e=>{
  e.preventDefault();
  alert('Message sent! (demo)');
  e.target.reset();
});

// ============ Chatbot (Simple) ============ //
const chatFab = $('#chatFab');
const chatbox = $('#chatbox');
const closeChat = $('#closeChat');
const chatForm = $('#chatForm');
const chatField = $('#chatField');
const chatBody = $('#chatBody');

chatFab.addEventListener('click', ()=> chatbox.classList.add('open'));
closeChat.addEventListener('click', ()=> chatbox.classList.remove('open'));

const QA = [
  { q:/\b(hello|hi|hey)\b/i, a:'Hello! How can I help you today? You can ask about packages, payment or weather.' },
  { q:/\bpackage(s)?\b/i, a:'We have Paris, Bali, Tokyo & Cairo featured. Use filters to refine by budget & duration.' },
  { q:/\bpayment|card|pay\b/i, a:'We support VISA, Mastercard, AMEX (demo). Go to the Payment section.' },
  { q:/\bweather|forecast\b/i, a:'Open the Weather section, type a city name (e.g., Dhaka) and get a 5-day outlook.' },
  { q:/\bmap|location\b/i, a:'See the Interactive Map to locate packages and view details.' }
];

chatForm.addEventListener('submit', e=>{
  e.preventDefault();
  const text = chatField.value.trim();
  if(!text) return;
  addMsg(text, 'user');
  const reply = QA.find(x => x.q.test(text))?.a || "I'm here to help! Try asking about packages, payment, weather, or map.";
  setTimeout(()=> addMsg(reply, 'bot'), 400);
  chatField.value = '';
});
function addMsg(text, who='bot'){
  const div = document.createElement('div');
  div.className = `msg ${who}`;
  div.textContent = text;
  chatBody.appendChild(div);
  chatBody.scrollTop = chatBody.scrollHeight;
}

// ============ Search shortcut ============ //
searchInput.addEventListener('keydown', e=>{
  if(e.key==='Enter'){ applyPackageFilters(); searchPanel.classList.remove('active'); }
});

// Done
