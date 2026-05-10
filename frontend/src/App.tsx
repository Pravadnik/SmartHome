import { useEffect, useState } from 'react'
import { useSmartHomeStore } from '@store/useSmartHomeStore'
import { Header } from '@components/Header'
import { Dashboard } from '@components/Dashboard'
import { ScenesList } from '@components/ScenesList'
import { AuthProvider, useAuth } from '@components/AuthContext'
import LoginPage from '@components/LoginPage'
import RegisterPage from '@components/RegisterPage'
import { AddRoomModal } from '@components/AddRoomModal'
import { SettingsPage } from '@components/SettingsPage'
import { HistoryPage } from '@components/HistoryPage'
import { InstallPWA } from '@components/InstallPWA'
import { BottomNav, type MobileTab } from '@components/BottomNav'
import { useSocket } from '@hooks/useSocket'
import { ToastContainer } from '@components/Toast'
import { DeviceProfile } from '@components/DeviceProfile'

import { EnergyChart } from '@components/EnergyChart'
import { SchedulesPage } from '@components/SchedulesPage'
import { ExportPage } from '@components/ExportPage'
import { UsersPage } from '@components/UsersPage'
import { AutomationsPage } from '@components/AutomationsPage'
import { StatisticsPage } from '@components/StatisticsPage'
import { NotificationsDrawer, useNotifications } from '@components/NotificationsDrawer'

import { MobileHeader } from '@components/MobileHeader'
import { LangProvider } from './i18n/useTranslation'

import './index.css'

type RouteKey = 'home' | 'energy' | 'scenes' | 'settings' | 'schedules' | 'history' | 'automations' | 'statistics' | 'export' | 'users'

const ROUTE_KEY = 'smarthome-route'

function saveRoute(route: RouteKey) {
  localStorage.setItem(ROUTE_KEY, route)
}

function loadRoute(): RouteKey {
  return (localStorage.getItem(ROUTE_KEY) as RouteKey) || 'home'
}

function routeToState(route: RouteKey) {
  return {
    showSettings:    route === 'settings' || route === 'export' || route === 'users',
    showHistory:     route === 'history',
    showSchedules:   route === 'schedules',
    showExport:      route === 'export',
    showUsers:       route === 'users',
    showAutomations: route === 'automations',
    showStatistics:  route === 'statistics',
    mobileTab: (['home', 'energy', 'scenes'].includes(route)
      ? route
      : route === 'schedules' ? 'schedules'
      : 'settings') as MobileTab,
  }
}

function DashboardContent() {
  const { loadFromAPI, rooms, loading, error } = useSmartHomeStore()
  const [showAddRoom, setShowAddRoom] = useState(false)

  const initial = routeToState(loadRoute())
  const [showSettings,    setShowSettings]    = useState(initial.showSettings)
  const [showHistory,     setShowHistory]      = useState(initial.showHistory)
  const [showSchedules,   setShowSchedules]    = useState(initial.showSchedules)
  const [showExport,      setShowExport]       = useState(initial.showExport)
  const [showUsers,       setShowUsers]        = useState(initial.showUsers)
  const [showAutomations, setShowAutomations]  = useState(initial.showAutomations)
  const [showStatistics,  setShowStatistics]   = useState(initial.showStatistics)
  const [deviceProfileId, setDeviceProfileId] = useState<string | null>(null)
  const [mobileTab,       setMobileTab]        = useState<MobileTab>(initial.mobileTab)
  const [activeRoom,      setActiveRoom]       = useState<string | null>(null)

  function navigate(route: RouteKey) {
    saveRoute(route)
    setShowSettings(false); setShowHistory(false); setShowSchedules(false)
    setShowExport(false);   setShowUsers(false);   setShowAutomations(false)
    setShowStatistics(false); setDeviceProfileId(null)

    if (route === 'settings')    { setShowSettings(true);    setMobileTab('settings') }
    else if (route === 'history')     { setShowHistory(true);     setMobileTab('home') }
    else if (route === 'schedules')   { setShowSchedules(true);   setMobileTab('schedules') }
    else if (route === 'export')      { setShowExport(true);      setMobileTab('settings') }
    else if (route === 'users')       { setShowUsers(true);       setMobileTab('settings') }
    else if (route === 'automations') { setShowAutomations(true); setMobileTab('home') }
    else if (route === 'statistics')  { setShowStatistics(true);  setMobileTab('home') }
    else { setMobileTab(route as MobileTab) }
  }

  const { lastNotification } = useSocket()
  const notif = useNotifications(lastNotification)
  useEffect(() => { loadFromAPI() }, [loadFromAPI])

  if (loading && rooms.length === 0) {
    return (
      <div className="min-h-screen bg-primary flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-400">Загрузка устройств...</p>
        </div>
      </div>
    )
  }

  const activeSubPage = showStatistics  ? <StatisticsPage  onBack={() => navigate('home')} />
    : showAutomations ? <AutomationsPage onBack={() => navigate('home')} />
    : showUsers       ? <UsersPage       onBack={() => navigate('settings')} />
    : showSettings    ? <SettingsPage    onBack={() => navigate('home')} onOpenExport={() => navigate('export')} onOpenUsers={() => navigate('users')} />
    : showHistory     ? <HistoryPage     onBack={() => navigate('home')} />
    : showSchedules   ? <SchedulesPage   onBack={() => navigate('home')} />
    : showExport      ? <ExportPage      onBack={() => navigate('settings')} />
    : deviceProfileId ? <DeviceProfile   deviceId={deviceProfileId} onClose={() => setDeviceProfileId(null)} />
    : null

  if (activeSubPage) {
    return (
      <div className="min-h-screen bg-primary text-white">
        {activeSubPage}
        <BottomNav active={mobileTab} onChange={(tab) => navigate(tab as RouteKey)} />
        <ToastContainer />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-primary text-white">
      {/* Desktop header */}
      <div className="hidden md:block">
        <Header
          onOpenSettings={() => navigate('settings')}
          onOpenHistory={() => navigate('history')}
          onOpenSchedules={() => navigate('schedules')}
          onOpenAutomations={() => navigate('automations')}
          onOpenStatistics={() => navigate('statistics')}
          onOpenNotifications={() => notif.setOpen(true)}
          unreadNotifications={notif.unread}
        />
      </div>

      {/* Mobile header */}
      <div className="md:hidden">
        <MobileHeader
          activeRoom={activeRoom}
          onRoomChange={setActiveRoom}
          onAddRoom={() => setShowAddRoom(true)}
          onOpenNotifications={() => notif.setOpen(true)}
          onOpenProfile={() => navigate('settings')}
          unreadNotifications={notif.unread}
        />
      </div>

      {error && (
        <div className="mx-4 mt-4 p-3 bg-red-900/40 border border-red-700 rounded-xl text-red-300 text-sm">
          ⚠️ {error}
        </div>
      )}

      {/* Desktop layout */}
      <main className="hidden md:block max-w-7xl mx-auto px-4 py-8 pt-[72px]">
        <Dashboard onAddRoom={() => setShowAddRoom(true)} onOpenProfile={setDeviceProfileId} />

        <footer className="border-t border-slate-700 mt-12 py-6 text-center text-slate-400">
          <p>SmartHome © 2026 • Версия 1.0.0</p>
        </footer>
      </main>

      {/* Mobile layout — tabbed */}
      <div className="md:hidden mobile-content pt-[108px]">
        {mobileTab === 'home'   && <MobileHome onAddRoom={() => setShowAddRoom(true)} onOpenProfile={setDeviceProfileId} activeRoom={activeRoom} />}
        {mobileTab === 'energy' && <MobileEnergy />}
        {mobileTab === 'scenes' && <MobileScenes />}
      </div>

      {showAddRoom && <AddRoomModal onClose={() => setShowAddRoom(false)} />}

      {/* Bottom nav — mobile only */}
      <BottomNav active={mobileTab} onChange={(tab) => navigate(tab as RouteKey)} />

      <InstallPWA />
      <ToastContainer />
      <NotificationsDrawer
        notifications={notif.notifications}
        unread={notif.unread}
        open={notif.open}
        onClose={() => notif.setOpen(false)}
        onMarkRead={notif.markRead}
        onMarkAllRead={notif.markAllRead}
        onDelete={notif.deleteOne}
        onClearAll={notif.clearAll}
      />
    </div>
  )
}

// ── Mobile tab pages ──────────────────────────────────────────────────────────

function MobileHome({ onAddRoom, onOpenProfile, activeRoom }: { onAddRoom: () => void; onOpenProfile: (id: string) => void; activeRoom: string | null }) {
  return (
    <div className="px-3 pt-4 pb-2 page-enter space-y-4">
      <Dashboard onAddRoom={onAddRoom} onOpenProfile={onOpenProfile} filterRoom={activeRoom} />
    </div>
  )
}

function MobileEnergy() {
  return (
    <div className="px-3 pt-4 pb-2 page-enter">
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-xl bg-yellow-500/20 border border-yellow-500/30 flex items-center justify-center text-xl">⚡</div>
        <div>
          <h2 className="text-lg font-bold text-white leading-tight">Энергопотребление</h2>
          <p className="text-xs text-slate-500">Мониторинг в реальном времени</p>
        </div>
      </div>
      <EnergyChart />
    </div>
  )
}

function MobileScenes() {
  return (
    <div className="px-3 pt-4 pb-2 page-enter">
      <ScenesList />
    </div>
  )
}

// ── Auth wrapper ──────────────────────────────────────────────────────────────

function AppContent() {
  const { isAuthenticated, loading } = useAuth()
  const [showRegister, setShowRegister] = useState(false)

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-300 border-t-white rounded-full animate-spin mx-auto mb-4" />
          <p className="text-white text-lg">Загрузка...</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return showRegister ? (
      <RegisterPage onBackToLogin={() => setShowRegister(false)} />
    ) : (
      <LoginPage onShowRegister={() => setShowRegister(true)} />
    )
  }

  return <DashboardContent />
}

function App() {
  return (
    <LangProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </LangProvider>
  )
}

export default App
