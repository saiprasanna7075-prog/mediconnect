import React, { useState } from 'react';
import { User, UserRole } from '../../types';
import { 
  Activity, 
  ShieldCheck, 
  UserCheck, 
  LogOut, 
  Menu, 
  X, 
  Stethoscope, 
  Building2, 
  Lock,
  ChevronRight,
  Sparkles
} from 'lucide-react';

interface NavbarProps {
  currentUser: User | null;
  onOpenAuth: (role?: UserRole, mode?: 'login' | 'register') => void;
  onLogout: () => void;
  onNavigateHome: () => void;
  activeSection?: string;
  onSectionClick?: (sectionId: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  onOpenAuth,
  onLogout,
  onNavigateHome,
  onSectionClick
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'patient':
        return {
          label: 'Patient Portal',
          className: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
          icon: <UserCheck className="w-3.5 h-3.5" />
        };
      case 'doctor':
        return {
          label: 'Doctor Portal',
          className: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
          icon: <Stethoscope className="w-3.5 h-3.5" />
        };
      case 'hospital_admin':
        return {
          label: 'Hospital Admin',
          className: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
          icon: <Building2 className="w-3.5 h-3.5" />
        };
    }
  };

  const navLinks = [
    { label: 'How It Works', id: 'how-it-works' },
    { label: 'Core Features', id: 'features' },
    { label: 'Multi-Hospital', id: 'hospitals' },
    { label: 'Security & RLS', id: 'security' },
    { label: 'FAQ', id: 'faq' }
  ];

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo & Brand */}
          <div 
            onClick={onNavigateHome}
            className="flex items-center gap-3 cursor-pointer group"
          >
            <div className="relative flex items-center justify-center w-11 h-11 rounded-2xl bg-gradient-to-tr from-cyan-600 via-teal-500 to-indigo-600 p-0.5 shadow-lg shadow-cyan-500/25 group-hover:scale-105 transition-transform">
              <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
                <Activity className="w-6 h-6 text-cyan-400 group-hover:text-cyan-300 transition-colors" />
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xl font-extrabold tracking-tight text-white group-hover:text-cyan-300 transition-colors">
                  Medi<span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-indigo-400">Connect</span>
                </span>
                <span className="hidden sm:inline-flex px-1.5 py-0.5 rounded text-[10px] font-bold bg-cyan-950/80 border border-cyan-800 text-cyan-300">
                  2.0
                </span>
              </div>
              <p className="text-[10px] font-medium text-slate-400 tracking-wider uppercase">
                Unified Medical Identity
              </p>
            </div>
          </div>

          {/* Desktop Navigation Links (when on landing or for quick jump) */}
          <nav className="hidden md:flex items-center gap-6">
            {!currentUser && navLinks.map(link => (
              <button
                key={link.id}
                onClick={() => onSectionClick?.(link.id)}
                className="text-xs font-medium text-slate-400 hover:text-cyan-300 transition-colors"
              >
                {link.label}
              </button>
            ))}
          </nav>

          {/* User Profile / Auth Action CTAs */}
          <div className="hidden sm:flex items-center gap-3">
            {currentUser ? (
              <div className="flex items-center gap-3">
                {/* Active Portal Badge */}
                {(() => {
                  const badge = getRoleBadge(currentUser.role);
                  return (
                    <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold ${badge.className}`}>
                      {badge.icon}
                      <span>{badge.label}</span>
                    </div>
                  );
                })()}

                {/* User Info */}
                <div className="text-right">
                  <div className="text-xs font-semibold text-white truncate max-w-[180px]">
                    {currentUser.username ? `@${currentUser.username}` : currentUser.fullName}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate max-w-[180px]">
                    {currentUser.fullName !== currentUser.username ? `${currentUser.fullName} • ` : ''}{currentUser.email}
                  </div>
                </div>

                {/* Logout Button */}
                <button
                  onClick={onLogout}
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-slate-900 border border-transparent hover:border-rose-500/30 transition-all"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <button
                  onClick={() => onOpenAuth('patient', 'login')}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-slate-900 border border-slate-800 transition-all"
                >
                  Sign In
                </button>
                <button
                  onClick={() => onOpenAuth('patient', 'register')}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-cyan-500 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 shadow-lg shadow-cyan-500/25 transition-all"
                >
                  <span>Get Started</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Mobile menu trigger */}
          <div className="flex sm:hidden items-center gap-2">
            {currentUser && (
              <button
                onClick={onLogout}
                className="p-2 text-slate-400 hover:text-rose-400"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl bg-slate-900 text-slate-300 hover:text-white"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="sm:hidden border-t border-slate-800 bg-slate-950 p-4 space-y-3">
          {currentUser ? (
            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
              <p className="text-xs font-bold text-white">
                {currentUser.username ? `@${currentUser.username}` : currentUser.fullName}
              </p>
              <p className="text-[11px] text-slate-400">{currentUser.email}</p>
              <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-cyan-500/20 text-cyan-300 text-[10px] font-semibold">
                {currentUser.role.replace('_', ' ').toUpperCase()}
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <button
                onClick={() => {
                  onOpenAuth('patient', 'login');
                  setMobileMenuOpen(false);
                }}
                className="w-full py-2.5 rounded-xl text-xs font-semibold text-center bg-slate-900 text-white border border-slate-800"
              >
                Sign In
              </button>
              <button
                onClick={() => {
                  onOpenAuth('patient', 'register');
                  setMobileMenuOpen(false);
                }}
                className="w-full py-2.5 rounded-xl text-xs font-semibold text-center bg-gradient-to-r from-cyan-500 to-indigo-600 text-white"
              >
                Create Digital Medical ID
              </button>
            </div>
          )}

          {!currentUser && (
            <div className="pt-2 border-t border-slate-800 space-y-1">
              {navLinks.map(link => (
                <button
                  key={link.id}
                  onClick={() => {
                    onSectionClick?.(link.id);
                    setMobileMenuOpen(false);
                  }}
                  className="w-full text-left py-2 text-xs text-slate-400 hover:text-white"
                >
                  {link.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </header>
  );
};
