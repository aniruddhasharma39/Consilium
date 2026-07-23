import React from "react";
import { Link } from "react-router-dom";
import ramsitaLogo from "../assets/ramsita-logo.png";

export default function Header({ user, onLogout, onProfileClick }) {
  const [showDropdown, setShowDropdown] = React.useState(false);

  return (
    <header className="bg-white/80 backdrop-blur-md sticky top-0 z-50 border-b border-green-100 shadow-[0_4px_20px_-10px_rgba(22,163,74,0.1)]">
      <div className="w-full px-4 md:px-8 py-3 flex items-center justify-between h-[100px] md:h-20">
        
        {/* LEFT / TOP: Logos & Titles */}
        <div className="flex items-center gap-3 md:gap-5 flex-1 max-w-[85%]">
          {/* Logo */}
          <Link to="/dashboard" className="shrink-0 hidden md:block">
            <img 
              src={ramsitaLogo} 
              alt="Consilium Logo" 
              className="h-12 w-auto object-contain drop-shadow-sm hover:scale-105 transition-transform"
            />
          </Link>

          {/* Titles */}
          <div className="flex flex-col justify-center min-w-0">
            <Link to="/dashboard" className="hover:opacity-80 transition-opacity">
              <h1 className="text-xl md:text-2xl font-black tracking-tight text-green-700 uppercase drop-shadow-sm leading-tight truncate">
                Consilium
              </h1>
            </Link>
            {/* The subtitle was removed during the Consilium rebrand per user preference. */}
          </div>
        </div>

        {/* RIGHT: User Menu */}
        <div className="flex items-center gap-4 shrink-0 relative">
          <div 
            className="flex items-center gap-2 md:gap-3 cursor-pointer hover:bg-green-50 px-2 md:px-3 py-1.5 rounded-full transition-colors"
            onClick={() => {
              if (onProfileClick) {
                onProfileClick();
              } else {
                setShowDropdown(!showDropdown);
              }
            }}
          >
            <div className="hidden md:flex flex-col items-end">
              <span className="text-sm font-bold text-gray-800 leading-none">
                {user?.name || "Admin"}
              </span>
              <span className="text-xs font-medium text-green-600 mt-0.5">
                {user?.role === 'sessionChair' ? 'Session Chair' : 
                 user?.role === 'studentCoordinator' ? 'Student Coordinator' : 
                 'Administrator'}
              </span>
            </div>
            
            <div className="h-9 w-9 rounded-full bg-linear-to-tr from-green-500 to-emerald-400 text-white flex items-center justify-center font-bold text-lg shadow-sm ring-2 ring-white">
              {(user?.name || "A")[0].toUpperCase()}
            </div>
          </div>

          {/* Admin / Student Dropdown Menu */}
          {showDropdown && !onProfileClick && (
            <div className="absolute top-full right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-1 overflow-hidden">
              <div className="md:hidden px-4 py-3 border-b border-gray-50 bg-gray-50/50">
                <div className="font-bold text-gray-800 text-sm truncate">{user?.name || "Admin"}</div>
                <div className="text-xs text-green-600 font-medium capitalize mt-0.5">{user?.role}</div>
              </div>
              <button 
                onClick={onLogout}
                className="w-full text-left px-4 py-2.5 text-sm text-red-600 font-medium hover:bg-red-50 flex items-center gap-2 transition-colors"
              >
                <span className="text-lg leading-none">🚪</span> Logout
              </button>
            </div>
          )}
        </div>

      </div>
    </header>
  );
}
