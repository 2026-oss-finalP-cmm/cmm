import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { DesktopSidebar, MobileSidebar, BottomNav } from './Sidebar'
import Topbar from './Topbar'
import Toasts from './Toasts'
import { useData } from '../context/DataContext'
import { managementPath } from '../features/management/clubAccess'

const TITLES = {
  '': 'Dashboard',
  '/months': '동아리 일정',
  '/members': 'Members',
  '/payments': 'Monthly Payments',
  '/fines': 'Fine Management',
  '/board': '동아리 게시판',
  '/attendance': '출석관리부',
  '/promotion': '동아리 홍보',
  '/settings': 'Settings',
}

export default function Layout() {
  const { clubId, clubProfile } = useData()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const section = pathname.slice(managementPath(clubId).length)
  const title = section.startsWith('/members/') ? 'Member Profile' : (TITLES[section.replace(/\/$/, '')] || clubProfile.name)

  return (
    <div className="min-h-screen app-shell">
      <Topbar onMenu={() => setOpen(true)} title={title} />
      <MobileSidebar open={open} onClose={() => setOpen(false)} />
      {/* 왼쪽에 메뉴, 오른쪽에 기존 화면을 둡니다. */}
      <div className="flex">
        <DesktopSidebar />
        <div className="flex-1 min-w-0">
          <main className="px-4 lg:px-6 py-5 pb-24 lg:pb-8 max-w-7xl mx-auto">
            <Outlet />
          </main>
          <BottomNav />
        </div>
      </div>
      <Toasts />
    </div>
  )
}
