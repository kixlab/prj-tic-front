import { Link } from 'react-router-dom';
import { LogOut, HelpCircle } from 'lucide-react';
import React from 'react';

const Header: React.FC<{ compact: boolean }> = ({ compact }) => (
  <header className={`${compact ? "px-3 lg:px-6" : "px-6"} h-14 bg-white border-b border-gray-200 flex items-center justify-between sticky top-0 z-50`}>
    <div className="flex items-center space-x-3">
      <Link to="/" className="text-xl font-bold tracking-tight text-gray-900">Tic Assist</Link>
      <span className={`${compact ? "hidden md:inline" : ""} text-xs px-2 py-0.5 bg-gray-100 text-gray-700 rounded font-medium`}>CDSS Prototype</span>
    </div>
    <div className={`${compact ? "[&_span]:hidden sm:[&_span]:inline [&_button]:p-2 sm:[&_button]:p-0 space-x-1 sm:space-x-5" : "space-x-5"} flex items-center text-sm text-gray-500`}>
      <button aria-label="로그아웃" className="flex items-center space-x-1 hover:text-gray-900"><LogOut size={15} /><span>로그아웃</span></button>
      <button aria-label="도움말" className="flex items-center space-x-1 hover:text-gray-900"><HelpCircle size={15} /><span>도움말</span></button>
    </div>
  </header>
);
export default Header;
