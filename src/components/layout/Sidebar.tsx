import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Activity, Users, Settings, MessageSquareText, Baby } from 'lucide-react';

const Sidebar: React.FC = () => {
  const location = useLocation();
  const items = [
    { label: '대시보드', path: '/', icon: Activity },
    { label: '환자 / Case 목록', path: '/cases', icon: Users },
    { label: '보호자 인터뷰', path: '/guardian-interview', icon: Baby },
    { label: 'Interview 워크플로우', path: '/interview/cases', icon: MessageSquareText },
    { label: '설정', path: '/settings', icon: Settings },
  ];
  return (
    <aside className="w-56 bg-white border-r border-gray-300 min-h-[calc(100vh-3.5rem)] p-4">
      <div className="text-xs font-semibold text-gray-500 px-3 mb-3">전체 메뉴</div>
      <nav className="space-y-1">
        {items.map(item => {
          const Icon = item.icon;
          const isExact = item.path === '/';
          const active = isExact
            ? location.pathname === '/'
            : location.pathname.startsWith(item.path);
          return (
            <Link key={item.path} to={item.path} className={"flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium " + (active ? "bg-gray-900 text-white" : "text-gray-500 hover:bg-gray-100")}>
              <Icon size={17} className={active ? "text-white" : "text-gray-400"} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
};
export default Sidebar;
