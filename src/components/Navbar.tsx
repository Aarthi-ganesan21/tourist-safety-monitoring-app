import React from 'react';
import { useAuth } from '../AuthContext';
import { Shield, LogOut, User as UserIcon } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();

  return (
    <nav className="bg-white/80 backdrop-blur-md border-b border-zinc-200 px-6 py-3 flex items-center justify-between sticky top-0 z-50">
      <Link to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
        <div className="bg-emerald-600 p-1.5 rounded-lg">
          <Shield className="text-white w-5 h-5" />
        </div>
        <span className="font-bold text-zinc-900 tracking-tight hidden sm:block">TouristSafety</span>
      </Link>

      <div className="flex items-center gap-6">
        {user ? (
          <>
            <Link 
              to="/profile" 
              className={`flex items-center gap-2 text-sm font-medium transition-colors ${
                location.pathname === '/profile' ? 'text-emerald-600' : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <UserIcon className="w-4 h-4" />
              <span className="hidden sm:inline">{user.name}</span>
              <span className="bg-zinc-100 px-2 py-0.5 rounded text-[10px] uppercase tracking-wider text-zinc-500">
                {user.role}
              </span>
            </Link>
            
            <button 
              onClick={logout}
              className="flex items-center gap-2 text-zinc-500 hover:text-red-600 transition-colors text-sm font-medium"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:block">Logout</span>
            </button>
          </>
        ) : (
          <div className="flex items-center gap-4">
            <Link 
              to="/auth" 
              className="text-sm font-bold text-zinc-600 hover:text-zinc-900 transition-colors"
            >
              Sign In
            </Link>
            <Link 
              to="/auth" 
              className="px-4 py-2 bg-zinc-900 text-white rounded-xl text-sm font-bold hover:bg-zinc-800 transition-all"
            >
              Get Started
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
