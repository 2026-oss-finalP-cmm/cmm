import { useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { DesktopSidebar, MobileSidebar, BottomNav } from './Sidebar'
import Topbar from './Topbar'
import Toasts from './Toasts'

const TITLES = {
  '/admin': 'Dashboard',
  '/months': '동아리 일정',
  '/members': 'Members',
  '/payments': 'Monthly Payments',
  '/fines': 'Fine Management',
  '/board': '동아리 게시판',
  '/promotion': '동아리 홍보',
  '/reports': 'Reports',
  '/statistics': 'Statistics',
  '/settings': 'Settings',
  '/backup': 'Backup & Restore',
  '/help': 'Help & Instructions',
}

export default function Layout({ session, member }) {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const title = pathname.startsWith('/members/') ? 'Member Profile' : (TITLES[pathname] || 'HAC')

  return (
    <div className="min-h-screen app-shell">
      <Topbar onMenu={() => setOpen(true)} title={title} session={session} member={member} />
      <MobileSidebar member={member} open={open} onClose={() => setOpen(false)} />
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
