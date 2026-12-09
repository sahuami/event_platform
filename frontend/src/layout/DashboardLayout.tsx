import React, { useState } from 'react';
import { Layout, Menu, Avatar, Button, Dropdown, Drawer } from 'antd';
import {
  LayoutDashboard,
  CalendarDays,
  PlusCircle,
  UserCog,
  LogOut,
  Menu as MenuIcon,
  ShieldCheck,
} from 'lucide-react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { resolveAssetUrl } from '../utils/api';

const { Header, Sider, Content } = Layout;

export const DashboardLayout: React.FC = () => {
  const { organization, logoutOrg } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const selectedKey = location.pathname.startsWith('/dashboard/events/new')
    ? 'create'
    : location.pathname.startsWith('/dashboard/events')
      ? 'events'
      : location.pathname.startsWith('/dashboard/profile')
        ? 'profile'
        : 'overview';

  const menuItems = [
    {
      key: 'overview',
      icon: <LayoutDashboard size={16} />,
      label: <Link to="/dashboard">Overview</Link>,
    },
    {
      key: 'events',
      icon: <CalendarDays size={16} />,
      label: <Link to="/dashboard/events">Events</Link>,
    },
    {
      key: 'create',
      icon: <PlusCircle size={16} />,
      label: <Link to="/dashboard/events/new">Create Event</Link>,
    },
    {
      key: 'profile',
      icon: <UserCog size={16} />,
      label: <Link to="/dashboard/profile">Organization Profile</Link>,
    },
  ];

  const handleLogout = () => {
    logoutOrg();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-sm">
          ED
        </div>
        <div>
          <div className="font-semibold text-slate-900 text-sm leading-tight">EventDesk</div>
          <div className="text-[11px] text-slate-500">Organizer Workspace</div>
        </div>
      </div>

      <Menu
        mode="inline"
        selectedKeys={[selectedKey]}
        items={menuItems}
        onClick={() => setMobileMenuOpen(false)}
        className="border-r-0 flex-1 py-3 px-2"
      />

      <div className="p-4 border-t border-slate-100">
        <Link
          to="/admin/login"
          className="flex items-center gap-2 text-xs text-slate-500 hover:text-slate-800 mb-3"
        >
          <ShieldCheck size={14} />
          <span>Platform Admin Portal</span>
        </Link>
        <Button
          block
          icon={<LogOut size={14} />}
          onClick={handleLogout}
          className="flex items-center justify-center gap-2"
        >
          Sign out
        </Button>
      </div>
    </div>
  );

  return (
    <Layout className="min-h-screen">
      <Sider width={240} breakpoint="lg" collapsedWidth="0" trigger={null} className="hidden lg:block bg-white">
        {sidebarContent}
      </Sider>

      <Drawer
        placement="left"
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        width={250}
        styles={{ body: { padding: 0 } }}
        className="lg:hidden"
      >
        {sidebarContent}
      </Drawer>

      <Layout>
        <Header className="bg-white border-b border-slate-200 px-4 lg:px-6 h-16 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <Button
              type="text"
              icon={<MenuIcon size={18} />}
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden flex items-center justify-center"
            />
            <span className="font-semibold text-slate-800 text-sm sm:text-base truncate max-w-[200px] sm:max-w-none">
              {organization?.name || 'Workspace'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Button
              type="primary"
              onClick={() => navigate('/dashboard/events/new')}
              className="bg-slate-900 hover:bg-slate-800"
            >
              + New Event
            </Button>

            <Dropdown
              menu={{
                items: [
                  {
                    key: 'profile',
                    label: 'Organization Settings',
                    onClick: () => navigate('/dashboard/profile'),
                  },
                  {
                    key: 'logout',
                    label: 'Sign out',
                    danger: true,
                    onClick: handleLogout,
                  },
                ],
              }}
              trigger={['click']}
            >
              <div className="flex items-center gap-2 cursor-pointer pl-1">
                <Avatar
                  src={resolveAssetUrl(organization?.logo_url) || undefined}
                  className="bg-slate-800 text-white"
                >
                  {organization?.name?.charAt(0)?.toUpperCase() || 'O'}
                </Avatar>
              </div>
            </Dropdown>
          </div>
        </Header>

        <Content className="p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};
