import React, { useState } from 'react';
import { Check, CloudSun, Compass, Copy, ExternalLink, MapPin, Sparkles, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { copyToClipboardSafe } from '../../lib/instantGenerators';
import type { ToolItem } from '../../types/app';

const TRAVEL_ITINERARY_KEY = 'smart_tools_travel_itinerary_v1';

const CITIES: Record<string, { lat: number; lon: number }> = {
  'New Delhi': { lat: 28.6139, lon: 77.209 },
  Patna: { lat: 25.5941, lon: 85.1376 },
  Mumbai: { lat: 19.076, lon: 72.8777 },
  Bengaluru: { lat: 12.9716, lon: 77.5946 },
  Jaipur: { lat: 26.9124, lon: 75.7873 },
  Kolkata: { lat: 22.5726, lon: 88.3639 },
  Varanasi: { lat: 25.3176, lon: 82.9739 },
  Goa: { lat: 15.2993, lon: 74.124 },
  Manali: { lat: 32.2432, lon: 77.1892 },
  Darjeeling: { lat: 27.041, lon: 88.2663 },
  Dubai: { lat: 25.2048, lon: 55.2708 },
  Singapore: { lat: 1.3521, lon: 103.8198 },
};

function haversineKm(c1: { lat: number; lon: number }, c2: { lat: number; lon: number }): number {
  const R = 6371;
  const dLat = ((c2.lat - c1.lat) * Math.PI) / 180;
  const dLon = ((c2.lon - c1.lon) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((c1.lat * Math.PI) / 180) * Math.cos((c2.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function TravelPlannerWorkspace({ tool }: { tool: ToolItem }) {
  const { firebaseUser, showToast } = useApp();
  const [destination, setDestination] = useState('Jaipur, Rajasthan');
  const [tripType, setTripType] = useState('Family Trip');
  const [days, setDays] = useState(4);
  const [travelers, setTravelers] = useState(2);
  const [budgetInr, setBudgetInr] = useState(25000);
  const [itinerary, setItinerary] = useState(() => {
    try {
      return localStorage.getItem(TRAVEL_ITINERARY_KEY) || '';
    } catch {
      return '';
    }
  });
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  // Distance & Weather
  const [fromCity, setFromCity] = useState('Patna');
  const [toCity, setToCity] = useState('Jaipur');
  const [weatherCity, setWeatherCity] = useState('Jaipur');
  const [weatherData, setWeatherData] = useState<{
    place: { name: string; country: string; admin1?: string };
    weather: { current?: { temperature_2m: number; relative_humidity_2m: number; wind_speed_10m: number } };
  } | null>(null);
  const [weatherBusy, setWeatherBusy] = useState(false);

  const [packingDone, setPackingDone] = useState<Record<string, boolean>>({});
  const packingList = [
    'Government Photo ID (Aadhaar / Passport) & Tickets',
    'UPI / ATM Card + Emergency Cash',
    'Phone Charger, Power Bank & Universal Adapter',
    'Personal Medicines & First-Aid Essentials',
    'Weather-appropriate Clothing & Walking Shoes',
    'Reusable Water Bottle & Sunglasses',
  ];

  const generateItinerary = async () => {
    if (!destination.trim()) return;
    setBusy(true);
    try {
      const resp = await fetch('/api/ai/tool', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toolSlug: tool.slug,
          toolName: 'AI Travel Planner',
          prompt: `Create a practical ${days}-day ${tripType} itinerary for ${destination} for ${travelers} traveler(s) with an approximate budget of ₹${budgetInr.toLocaleString(
            'en-IN'
          )}. Include day-by-day attractions, local food tips, transport advice (train/flight/local), and safety precautions. Do not invent live ticket prices.`,
          uid: firebaseUser?.uid || null,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        showToast(data.error || 'Could not generate itinerary.', 'error');
        return;
      }
      const nextPlan = data.output || '';
      setItinerary(nextPlan);
      try {
        localStorage.setItem(TRAVEL_ITINERARY_KEY, nextPlan);
      } catch {
        // Ignore storage quota errors
      }
      showToast('Travel itinerary generated & saved!', 'success');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyItinerary = async () => {
    if (!itinerary) return;
    const ok = await copyToClipboardSafe(itinerary);
    if (ok) {
      setCopied(true);
      showToast('Itinerary copied!', 'success');
      window.setTimeout(() => setCopied(false), 1800);
    } else {
      showToast('Could not copy automatically.', 'error');
    }
  };

  const handleClearItinerary = () => {
    setItinerary('');
    try {
      localStorage.removeItem(TRAVEL_ITINERARY_KEY);
    } catch {
      // Ignore
    }
  };

  const fetchWeather = async () => {
    if (!weatherCity.trim()) return;
    setWeatherBusy(true);
    try {
      const resp = await fetch(
        `/api/weather?city=${encodeURIComponent(weatherCity.trim())}&uid=${encodeURIComponent(firebaseUser?.uid || '')}`
      );
      const data = await resp.json();
      if (!resp.ok) {
        showToast(data.error || 'Could not fetch live weather.', 'error');
        return;
      }
      setWeatherData(data);
    } finally {
      setWeatherBusy(false);
    }
  };

  const distKm = Math.round(haversineKm(CITIES[fromCity], CITIES[toCity]));
  const estRoadKm = Math.round(distKm * 1.18);

  return (
    <div className="space-y-6">
      {/* Travel Visual Header */}
      <div className="relative h-56 rounded-2xl overflow-hidden border border-slate-200">
        <img
          src="/src/assets/images/travel_india_heritage_1797250327169.jpg"
          alt="India heritage and scenic travel planning"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent flex items-end p-6 text-white">
          <div>
            <p className="text-xs font-semibold text-sky-300">India &amp; Worldwide Trip Studio</p>
            <h2 className="font-display text-2xl font-extrabold mt-1">AI Travel Planner, Budget, Distance &amp; Live Weather</h2>
          </div>
        </div>
      </div>

      {/* AI Trip Planner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
          <Compass className="w-5 h-5 text-sky-600" />
          AI Trip Itinerary Generator
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="Destination (e.g. Manali, Goa, Varanasi)" className="lg:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded-lg" />
          <select value={tripType} onChange={(e) => setTripType(e.target.value)} className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white">
            <option>Family Trip</option>
            <option>Solo Trip</option>
            <option>Couple Trip</option>
            <option>Weekend Getaway</option>
            <option>Religious Pilgrimage</option>
            <option>Adventure &amp; Hill Station</option>
          </select>
          <input type="number" min={1} max={30} value={days} onChange={(e) => setDays(Number(e.target.value))} placeholder="Days" className="px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono" />
          <input type="number" min={1} max={20} value={travelers} onChange={(e) => setTravelers(Number(e.target.value))} placeholder="Travelers" className="px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs text-slate-700">
            <span>Target Budget (₹):</span>
            <input type="number" value={budgetInr} onChange={(e) => setBudgetInr(Number(e.target.value))} className="w-32 px-3 py-1.5 border border-slate-300 rounded-lg font-mono" />
            <span className="font-mono text-slate-500">≈ ₹{Math.round(budgetInr / Math.max(1, travelers * days)).toLocaleString('en-IN')}/person/day</span>
          </div>
          <button type="button" onClick={generateItinerary} disabled={busy} className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-sky-600 rounded-lg hover:bg-sky-700 disabled:opacity-50">
            <Sparkles className="w-4 h-4" />
            {busy ? 'Planning Itinerary...' : 'Generate Day-by-Day Plan'}
          </button>
        </div>

        {itinerary && (
          <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
              <span className="text-xs font-bold text-slate-700">Saved Travel Itinerary</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyItinerary()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-sky-600 rounded-lg hover:bg-sky-700"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied!' : 'Copy Plan'}
                </button>
                <button
                  type="button"
                  onClick={handleClearItinerary}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 rounded-lg hover:bg-rose-100"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear
                </button>
              </div>
            </div>
            <div className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">{itinerary}</div>
          </div>
        )}
      </div>

      {/* Distance Calculator + Live Weather + Packing List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-blue-600" /> City Distance Calculator
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <select value={fromCity} onChange={(e) => setFromCity(e.target.value)} className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white">
              {Object.keys(CITIES).map((c) => <option key={c}>{c}</option>)}
            </select>
            <select value={toCity} onChange={(e) => setToCity(e.target.value)} className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white">
              {Object.keys(CITIES).map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div className="p-3 bg-blue-50 rounded-lg font-mono text-xs space-y-1 text-blue-950">
            <p>Air Distance: <strong>{distKm.toLocaleString('en-IN')} km</strong></p>
            <p>Est. Road / Rail: <strong>~{estRoadKm.toLocaleString('en-IN')} km</strong></p>
            <p>Est. Drive Time: <strong>~{(estRoadKm / 55).toFixed(1)} hrs</strong></p>
          </div>
          <a
            href={`https://www.google.com/maps/dir/${encodeURIComponent(fromCity)}/${encodeURIComponent(toCity)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline"
          >
            Open Live Route in Google Maps <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-2">
            <CloudSun className="w-4 h-4 text-amber-600" /> Live Destination Weather
          </h3>
          <div className="flex gap-2">
            <input value={weatherCity} onChange={(e) => setWeatherCity(e.target.value)} placeholder="City name..." className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg" />
            <button type="button" onClick={fetchWeather} disabled={weatherBusy} className="px-3 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg">
              {weatherBusy ? '...' : 'Check'}
            </button>
          </div>
          {weatherData?.weather?.current ? (
            <div className="p-3 bg-sky-50 rounded-lg text-xs space-y-1 text-sky-950">
              <p className="font-bold">{weatherData.place.name}, {weatherData.place.country}</p>
              <p className="font-mono text-lg font-extrabold">{weatherData.weather.current.temperature_2m}°C</p>
              <p className="font-mono">Humidity: {weatherData.weather.current.relative_humidity_2m}% · Wind: {weatherData.weather.current.wind_speed_10m} km/h</p>
            </div>
          ) : (
            <p className="text-xs text-slate-500">Click Check to fetch live weather data via Open-Meteo.</p>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
          <h3 className="font-display text-base font-bold text-slate-900">Packing Checklist</h3>
          {packingList.map((item) => (
            <label key={item} className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
              <input type="checkbox" checked={Boolean(packingDone[item])} onChange={() => setPackingDone((p) => ({ ...p, [item]: !p[item] }))} className="mt-0.5" />
              <span className={packingDone[item] ? 'line-through text-slate-400' : ''}>{item}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Verified Official & Authorized External Booking Portals */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h3 className="font-display text-base font-bold text-slate-900">Official &amp; Authorized Booking Portals</h3>
        <p className="text-xs text-slate-500">Live fares and seat availability are shown directly on official/authorized partner websites.</p>
        <div className="flex flex-wrap gap-3">
          <a href="https://www.irctc.co.in/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700">
            IRCTC Trains (Official) <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <a href="https://www.redbus.in/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200">
            redBus Buses (Third-Party) <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <a href="https://www.makemytrip.com/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200">
            MakeMyTrip Flights &amp; Hotels (Third-Party) <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <a href="https://www.incredibleindia.gov.in/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 rounded-lg hover:bg-emerald-100">
            Incredible India Tourism (Official .gov.in) <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
