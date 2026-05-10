import { useEffect, useState } from 'react'
import { Cloud, Sun, CloudRain, CloudSnow, Wind, Droplets, Thermometer, MapPin, RefreshCw } from 'lucide-react'
import { useLang } from '../i18n/useTranslation'

interface WeatherData {
  city: string
  temp: number
  feels_like: number
  humidity: number
  wind: number
  description: string
  icon: string
  code: number
}

const DEFAULT_APIKEY = '6e7e8f11ba68a047904754dec76906f1'
const DEFAULT_CITY   = 'Алматы'
const STORAGE_KEY_CITY = 'smarthome-weather-city'

function weatherIcon(code: number, size = 32) {
  if (code >= 200 && code < 300) return <CloudRain size={size} className="text-blue-400" />
  if (code >= 300 && code < 400) return <CloudRain size={size} className="text-blue-300" />
  if (code >= 500 && code < 600) return <CloudRain size={size} className="text-blue-500" />
  if (code >= 600 && code < 700) return <CloudSnow size={size} className="text-blue-200" />
  if (code >= 700 && code < 800) return <Wind size={size} className="text-slate-400" />
  if (code === 800)               return <Sun size={size} className="text-yellow-400" />
  return <Cloud size={size} className="text-slate-400" />
}

export function WeatherWidget() {
  const { t } = useLang()
  const [city,   setCity]   = useState(() => localStorage.getItem(STORAGE_KEY_CITY) || DEFAULT_CITY)
  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error,   setError]   = useState('')
  const [setup,   setSetup]   = useState(!localStorage.getItem(STORAGE_KEY_CITY))

  async function fetchWeather(c = city, k = DEFAULT_APIKEY) {
    if (!c || !k) return
    setLoading(true)
    setError('')
    try {
      const res = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(c)}&appid=${k}&units=metric&lang=ru`
      )
      if (!res.ok) throw new Error(res.status === 401 ? t('invalidApiKey') : t('cityNotFound'))
      const d = await res.json()
      setWeather({
        city: d.name,
        temp: Math.round(d.main.temp),
        feels_like: Math.round(d.main.feels_like),
        humidity: d.main.humidity,
        wind: Math.round(d.wind.speed),
        description: d.weather[0].description,
        icon: d.weather[0].icon,
        code: d.weather[0].id,
      })
      localStorage.setItem(STORAGE_KEY_CITY, c)
      setSetup(false)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (city) fetchWeather()
    const interval = setInterval(() => { if (city) fetchWeather() }, 10 * 60 * 1000)
    return () => clearInterval(interval)
  }, [])

  if (setup) {
    return (
      <div className="bg-secondary rounded-2xl border border-slate-700 p-4">
        <div className="flex items-center gap-2 mb-3">
          <Sun size={18} className="text-yellow-400" />
          <h3 className="text-sm font-semibold text-white">{t('weatherSetup')}</h3>
        </div>
        <div className="space-y-2">
          <input
            type="text"
            placeholder={t('cityPlaceholder')}
            value={city}
            onChange={e => setCity(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && fetchWeather()}
            className="w-full px-3 py-2 text-sm bg-slate-800 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-accent"
          />
          {error && <p className="text-xs text-red-400">{error}</p>}
          <button
            onClick={() => fetchWeather()}
            disabled={!city || loading}
            className="w-full py-2 bg-accent text-white text-sm font-medium rounded-lg disabled:opacity-50"
          >
            {loading ? t('saving') : t('save')}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-gradient-to-br from-blue-950/80 to-slate-800/80 rounded-2xl border border-blue-900/30 p-4 min-h-[150px]">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-yellow-400/20 flex items-center justify-center">
            <Sun size={14} className="text-yellow-400" />
          </div>
          <h3 className="text-sm font-semibold text-white">{t('weather')}</h3>
        </div>
        <div className="flex items-center gap-0.5">
          <button
            onClick={() => setSetup(true)}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-white/5 transition-all"
            title={t('settings')}
          >
            <MapPin size={13} />
          </button>
          <button
            onClick={() => fetchWeather()}
            disabled={loading}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-white/5 transition-all"
            title={t('refresh')}
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {weather ? (
        <div>
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="flex items-end gap-1">
                <span className="text-5xl font-bold text-white tabular-nums">{weather.temp}°</span>
                <span className="text-blue-300 text-sm mb-1.5">C</span>
              </div>
              <p className="text-sm text-blue-200/70 capitalize mt-0.5">{weather.description}</p>
              <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                <MapPin size={10} /> {weather.city}
              </p>
            </div>
            <div className="opacity-90">{weatherIcon(weather.code, 44)}</div>
          </div>
          <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-white/5">
            <div className="text-center">
              <Thermometer size={13} className="text-orange-400 mx-auto mb-1" />
              <p className="text-xs text-white font-semibold">{weather.feels_like}°</p>
              <p className="text-[10px] text-slate-500">{t('feelsLike')}</p>
            </div>
            <div className="text-center">
              <Droplets size={13} className="text-blue-400 mx-auto mb-1" />
              <p className="text-xs text-white font-semibold">{weather.humidity}%</p>
              <p className="text-[10px] text-slate-500">{t('humidity')}</p>
            </div>
            <div className="text-center">
              <Wind size={13} className="text-slate-400 mx-auto mb-1" />
              <p className="text-xs text-white font-semibold">{weather.wind} m/s</p>
              <p className="text-[10px] text-slate-500">{t('wind')}</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-6">
          {loading ? (
            <div className="w-6 h-6 border-2 border-blue-400 border-t-transparent rounded-full animate-spin mx-auto" />
          ) : (
            <p className="text-sm text-slate-400">{error || t('noData')}</p>
          )}
        </div>
      )}
    </div>
  )
}
