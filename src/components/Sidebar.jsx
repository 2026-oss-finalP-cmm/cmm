import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Users, CalendarDays, Wallet, Receipt, Settings, X, MapPin, UserCheck, Megaphone, MessageSquare, Newspaper } from 'lucide-react'
import { motion } from 'framer-motion'
import { useData } from '../context/DataContext'
import { profilePhoto } from '../features/promotion/clubProfile'
import { clubColor } from '../utils/clubColor'
import { managementPath, presidentPages } from '../features/management/clubAccess'

const NAV = [
  { to: '', label: '대시보드', icon: LayoutDashboard, end: true },
  { to: 'members', label: '멤버 관리', icon: Users },
  { to: 'months', label: '동아리 일정', icon: CalendarDays },
  { to: 'board', label: '게시판', icon: MessageSquare },
  { label: '학교 내 장소 예약', icon: MapPin },
  { to: 'attendance', label: '출석관리부', icon: UserCheck },
  { to: 'payments', label: '회비제출내역', icon: Wallet },
  { to: 'fines', label: '벌금관리', icon: Receipt },
  { to: 'promotion', label: '동아리 홍보', icon: Megaphone },
  { to: 'news', label: '활동 소식', icon: Newspaper },
  { to: 'settings', label: '설정', icon: Settings },
]

export function Brand() {
  const { clubProfile, ownMember } = useData()
  const photo = profilePhoto(clubProfile.photo)
  const color = clubColor(clubProfile.division?.replace(/분과$/, ''))
  return (
    <div className="flex items-center gap-3 min-w-0">
      <div className={`h-10 w-10 shrink-0 overflow-hidden rounded-2xl grid place-items-center text-sm font-bold text-white ${color.bg}`}>
        {photo ? <img src={photo} alt="" className="h-full w-full object-cover" /> : clubProfile.name?.slice(0, 2)}
      </div>
      <div className="min-w-0">
        <p className="truncate font-display font-extrabold leading-tight text-[15px] text-ink-900 dark:text-white">{clubProfile.name}</p>
        {clubProfile.division && <p className="truncate text-xs text-ink-400">{clubProfile.division}</p>}
        {ownMember && <p className="text-xs text-ink-400 -mt-0.5">{ownMember.name} 멤버님</p>}
      </div>
    </div>
  )
}

function SidebarMenu({ onClose }) {
  const { clubId, isPresident } = useData()
  const base = managementPath(clubId)
  const items = NAV.filter(({ to }) => isPresident || !presidentPages.includes(to))
  return (
    <nav aria-label="관리 메뉴" className="flex-1 p-3 space-y-1 overflow-y-auto lg:no-scrollbar">
      {items.map(({ to, label, icon: Icon, end }) => to === undefined ? (
        <span key={label} className="flex items-center gap-3 px-3 py-2.5 text-sm text-ink-400">
          <Icon size={18} aria-hidden="true" />
          {label}
          <span className="ml-auto text-xs">준비 중</span>
        </span>
      ) : (
        <NavLink
          key={to}
          to={to ? `${base}/${to}` : base}
          end={end}
          onClick={onClose}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
              isActive
                ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-md shadow-blue-600/25'
                : 'text-ink-600 dark:text-cloud-200 hover:bg-cloud-100 dark:hover:bg-white/5'
            }`
          }
        >
          <Icon size={18} strokeWidth={2} />
          {label}
        </NavLink>
      ))}
    </nav>
  )
}

export function DesktopSidebar() {
  return (
    <aside className="hidden lg:flex flex-col w-64 shrink-0 h-[calc(100dvh-4rem)] sticky top-16 border-r border-cloud-200 dark:border-white/5 bg-white dark:bg-navy-900">
      <SidebarMenu />
      <div className="p-4 text-[11px] text-ink-400 border-t border-cloud-200 dark:border-white/5">
        데이터는 이 기기에 저장됩니다.
      </div>
    </aside>
  )
}

export function MobileSidebar({ open, onClose }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <motion.aside
        initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }}
        transition={{ type: 'spring', damping: 28, stiffness: 260 }}
        className="absolute left-0 top-0 h-full w-72 bg-white dark:bg-navy-900 flex flex-col shadow-2xl"
      >
        <div className="flex items-center justify-between p-4">
          <Brand />
          <button onClick={onClose} aria-label="메뉴 닫기" className="p-2 rounded-full hover:bg-cloud-100 dark:hover:bg-white/10">
            <X size={20} />
          </button>
        </div>
        <SidebarMenu onClose={onClose} />
      </motion.aside>
    </div>
  )
}

export function BottomNav() {
  const { clubId, isPresident } = useData()
  const base = managementPath(clubId)
  const items = ['', 'months', 'members', ...(isPresident ? ['payments', 'fines'] : ['board'])]
    .map((path) => NAV.find(({ to }) => to === path))
  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white dark:bg-navy-900 border-t border-cloud-200 dark:border-white/5 pb-[env(safe-area-inset-bottom)]">
      <div className={`grid ${isPresident ? 'grid-cols-5' : 'grid-cols-4'}`}>
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to ? `${base}/${to}` : base}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 py-2.5 text-[10.5px] font-medium ${
                isActive ? 'text-blue-600 dark:text-blue-400' : 'text-ink-400'
              }`
            }
          >
            <Icon size={20} />
            <span className="leading-none">{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
