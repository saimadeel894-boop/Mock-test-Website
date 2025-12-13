import React from 'react';
import { User, UserRole } from '../types';
import { LogOut, User as UserIcon, Shield, CreditCard, Settings } from 'lucide-react';

interface NavbarProps {
  user: User;
  onLogout: () => void;
  onNavigate: (page: string) => void;
}

const Navbar: React.FC<NavbarProps> = ({ user, onLogout, onNavigate }) => {
  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center cursor-pointer" onClick={() => onNavigate('dashboard')}>
            <span className="text-black font-black text-xl tracking-tighter uppercase">MOCK TEST PORTAL</span>
          </div>

          <div className="flex items-center gap-6">
            <div className="hidden md:flex items-center gap-4 text-sm font-medium text-gray-600">
                <button onClick={() => onNavigate('dashboard')} className="hover:text-red-600 transition-colors">Dashboard</button>
                {user.role === UserRole.STUDENT && (
                   <button onClick={() => onNavigate('subscription')} className="hover:text-red-600 transition-colors">Subscription</button>
                )}
            </div>

            <div className="flex items-center gap-3 pl-6 border-l border-gray-100">
              <div className="flex flex-col items-end mr-2">
                <span className="text-sm font-bold text-gray-900">{user.name}</span>
                <span className="text-[10px] text-gray-400 uppercase tracking-wide">{user.role}</span>
              </div>
              
              <button 
                onClick={() => onNavigate('settings')}
                className={`h-8 w-8 rounded-full flex items-center justify-center transition-colors hover:ring-2 hover:ring-offset-1 hover:ring-red-500 ${
                    user.role === UserRole.ADMIN 
                    ? 'bg-red-100 text-red-600' 
                    : user.isSubscribed 
                        ? 'bg-amber-100 text-amber-600' 
                        : 'bg-gray-100 text-gray-600'
                }`}
                title="Account Settings"
              >
                 {user.role === UserRole.ADMIN ? <Shield size={16} /> : <UserIcon size={16} />}
              </button>

              <button 
                onClick={onLogout}
                className="ml-2 text-gray-400 hover:text-red-600 transition-colors p-2"
                title="Logout"
              >
                <LogOut size={18} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;