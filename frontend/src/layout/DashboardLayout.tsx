import React, { useState } from 'react';
import {
  CalendarDays,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  PlusCircle,
  ShieldCheck,
  UserCog,
} from 'lucide-react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { resolveAssetUrl } from '../utils/api';
import { Button } from '../components/ui/button';
import { Sheet, SheetContent, SheetTitle } from '../components/ui/sheet';

export const DashboardLayout: React.FC = () => {
  const { organization, logoutOrg } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    {
      key: 'overview',
      to: '/dashboard',
      label: 'Overview',
      icon: LayoutDashboard,
      active: location.pathname === '/dashboard',
    },
    {
      key: 'events',
      to: '/dashboard/events',
      label: 'Events',
      icon: CalendarDays,
      active:
        location.pathname.startsWith('/dashboard/events') &&
        !location.pathname.startsWith('/dashboard/events/new'),
    },
    {
      key: 'create',
      to: '/dashboard/events/new',
      label: 'Create Event',
      icon: PlusCircle,
      active: location.pathname.startsWith('/dashboard/events/new'),
    },
    {
      key: 'profile',
      to: '/dashboard/profile',
      label: 'Organization Profile',
      icon: UserCog,
      active: location.pathname.startsWith('/dashboard/profile'),
    },
  ];

  const handleLogout = () => {
    logoutOrg();
    navigate('/login');
  };

  const sidebarBody = (
    <div className="flex flex-col h-full bg-white">
      <div className="px-5 h-16 border-b border-slate-200 flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-sm">
          ED
        </div>
        <div>
          <div className="font-semibold text-slate-900 text-sm leading-tight">EventDesk</div>
          <div className="text-[11px] text-slate-500">Organizer Workspace</div>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.key}
              to={item.to}
              onClick={() => setMobileMenuOpen(false)}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                item.active
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon size={16} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200 space-y-3">
        <Link
          to="/admin/login"
          className="flex items-center gap-2 text-xs text-slate-500 hover:text-slate-900"
        >
          <ShieldCheck size={14} />
          <span>Platform Admin Portal</span>
        </Link>
        <Button variant="outline" className="w-full" onClick={handleLogout}>
          <LogOut size={14} />
          <span>Sign out</span>
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      <aside className="hidden lg:block w-60 shrink-0 border-r border-slate-200 bg-white sticky top-0 h-screen">
        {sidebarBody}
      </aside>

      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className="p-0 w-64">
          <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
          {sidebarBody}
        </SheetContent>
      </Sheet>

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-white border-b border-slate-200 px-4 lg:px-6 h-16 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden"
              aria-label="Open navigation"
            >
              <MenuIcon size={18} />
            </Button>
            <span className="font-semibold text-slate-800 text-sm sm:text-base truncate">
              {organization?.name || 'Workspace'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Button size="sm" onClick={() => navigate('/dashboard/events/new')}>
              + New Event
            </Button>

            <Link
              to="/dashboard/profile"
              title="Organization Profile"
              className="w-9 h-9 rounded-full bg-slate-900 text-white flex items-center justify-center text-sm font-semibold overflow-hidden border border-slate-200"
            >
              {organization?.logo_url ? (
                <img
                  src={resolveAssetUrl(organization.logo_url)}
                  alt={organization.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                organization?.name?.charAt(0)?.toUpperCase() || 'O'
              )}
            </Link>
          </div>
        </header>

        <main className="p-4 sm:p-6 max-w-7xl w-full mx-auto flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
