import React, { useState } from 'react';
import { useChat } from '../../context/ChatContext';
import {
  Search,
  Bell,
  RefreshCw,
  ShieldCheck,
  MessageSquare,
  LogOut,
  Menu,
  Sun,
  Moon,
  KeyRound,
  PhoneCall,
  Smartphone,
  MoreVertical,
  ChevronRight,
  X,
  Video,
} from 'lucide-react';

export const Header: React.FC = () => {
  const {
    currentUser,
    totalPendingAdminRequestsCount,
    searchQuery,
    setSearchQuery,
    isAdmin,
    portalMode,
    setPortalMode,
    setAdminTab,
    openUserProfile,
    setIsChangePasswordOpen,
    setIsSecurityDeviceModalOpen,
    setIsCallDirectoryOpen,
    openHtMeet,
    isSidebarOpen,
    toggleSidebar,
    totalUnreadCount,
    theme,
    toggleTheme,
    logout,
  } = useChat();

  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const pendingRequestsCount = totalPendingAdminRequestsCount;
  const needsPasswordAlert = Boolean(currentUser.id && !currentUser.passwordChanged);

  return (
    <>
      <header className="h-14 border-b border-[#E6DFD3] dark:border-[#2B332E] bg-[#FCFAF6] dark:bg-[#161B18] px-2.5 sm:px-4 flex items-center justify-between gap-1.5 sm:gap-2 z-30 shrink-0 transition-colors">
        {/* Left: Hamburger Menu (for Sidebar Toggle) + Brand + Dual Portal Switcher */}
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
          {/* Navbar Hamburger Menu (Left side for sidebar toggle) */}
          <button
            type="button"
            onClick={toggleSidebar}
            aria-expanded={isSidebarOpen}
            aria-label={isSidebarOpen ? 'Hide Sidebar Menu' : 'Show Sidebar Menu'}
            title={isSidebarOpen ? 'Hide Sidebar Menu' : 'Show Sidebar Menu'}
            className={`relative p-2 rounded-xl border transition-colors cursor-pointer shrink-0 ${
              isSidebarOpen
                ? 'bg-[#EAF3ED] dark:bg-[#1F3A2B] border-[#CFE4D7] dark:border-[#2C523D] text-[#226144] dark:text-emerald-400'
                : 'bg-[#F5EFE6] dark:bg-[#1E2521] border-[#DFD6C7] dark:border-[#2B332E] text-[#5C554E] dark:text-[#C8C3BA] hover:text-[#226144] dark:hover:text-emerald-400'
            }`}
          >
            <Menu className="w-4 h-4" />
            {totalUnreadCount > 0 && (
              <span
                className="absolute -top-1.5 -right-1.5 min-w-4 h-4 px-1 rounded-full bg-[#226144] text-white text-[9px] font-bold flex items-center justify-center shadow-xs ring-2 ring-[#FCFAF6] dark:ring-[#161B18]"
                title={`${totalUnreadCount} unread message(s)`}
              >
                {totalUnreadCount > 99 ? '99+' : totalUnreadCount}
              </span>
            )}
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-white dark:bg-[#1F2622] border border-[#E6DFD3] dark:border-[#2B332E] shadow-xs flex items-center justify-center p-0.5 shrink-0 ring-1 ring-[#226144]/15 overflow-hidden">
              <img
                src="/company-logo.jpg"
                alt="Company Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="hidden md:block">
              <div className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="font-bold text-[#2D2A26] dark:text-[#EAE6DF] text-sm tracking-tight">NovaHomo</span>
                <span className="hidden 2xl:inline text-[10px] px-1.5 py-0.5 rounded font-bold bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-400 border border-[#CFE4D7] dark:border-[#2C523D]">
                  Internal Enterprise
                </span>
              </div>
            </div>
          </div>

          {/* Portal Switcher (Only visible for Administrator / TL) */}
          {isAdmin && (
            <div className="flex items-center bg-[#EFE9DF] dark:bg-[#1E2521] p-0.5 rounded-xl border border-[#DFD6C7] dark:border-[#2B332E] shrink-0">
              <button
                type="button"
                onClick={() => setPortalMode('admin')}
                className={`flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  portalMode === 'admin'
                    ? 'bg-[#226144] text-white shadow-xs'
                    : 'text-[#5C564E] dark:text-[#A3AFA6] hover:text-[#226144] dark:hover:text-emerald-400 hover:bg-[#E7DFD2] dark:hover:bg-[#262F2A]'
                }`}
                title="Admin Dashboard"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Admin Dashboard</span>
              </button>

              <button
                type="button"
                onClick={() => setPortalMode('user')}
                className={`flex items-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  portalMode === 'user'
                    ? 'bg-[#226144] text-white shadow-xs'
                    : 'text-[#5C564E] dark:text-[#A3AFA6] hover:text-[#226144] dark:hover:text-emerald-400 hover:bg-[#E7DFD2] dark:hover:bg-[#262F2A]'
                }`}
                title="Chat Terminal"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Chat Terminal</span>
              </button>
            </div>
          )}
        </div>

        {/* Global Search Bar (Desktop XL) */}
        <div className="hidden xl:flex items-center flex-1 max-w-xs min-w-0 mx-3">
          <div className="relative w-full min-w-0">
            <Search className="w-3.5 h-3.5 text-[#8C8375] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search channels, messages, members..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-w-0 bg-[#F3EDE2] dark:bg-[#111613] text-[#2D2A26] dark:text-[#EAE6DF] text-xs rounded-lg pl-8 pr-3 py-1.5 border border-[#E0D7C8] dark:border-[#2B332E] focus:border-[#226144] focus:bg-white dark:focus:bg-[#181E1A] focus:outline-none transition-all placeholder:text-[#9C9487]"
            />
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* Tablet / Mobile Search Toggle */}
          <button
            type="button"
            onClick={() => setMobileSearchOpen((v) => !v)}
            className={`xl:hidden p-2 rounded-xl border transition-colors cursor-pointer ${
              mobileSearchOpen || searchQuery.trim()
                ? 'bg-[#EAF3ED] dark:bg-[#1F3A2B] border-[#CFE4D7] dark:border-[#2C523D] text-[#226144] dark:text-emerald-400'
                : 'border-[#DFD6C7] dark:border-[#2B332E] bg-[#F5EFE6] dark:bg-[#1E2521] text-[#5C554E] dark:text-[#C8C3BA]'
            }`}
            title="Search messages"
            aria-label="Toggle search bar"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* HT Meet Video Conferencing Button */}
          <button
            type="button"
            onClick={() => openHtMeet()}
            className="flex items-center gap-1.5 px-2 sm:px-2.5 py-2 sm:py-1.5 rounded-xl bg-[#226144] hover:bg-[#1B4D36] text-xs font-bold text-white shadow-xs transition-colors cursor-pointer"
            title={isAdmin ? 'Create, schedule, or join HT Meet' : 'Join HT Meet video conference'}
            aria-label="Open HT Meet"
          >
            <Video className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
            <span className="hidden lg:inline">HT Meet</span>
          </button>

          {/* Portal Call Directory Button */}
          <button
            type="button"
            onClick={() => setIsCallDirectoryOpen(true)}
            className="flex items-center gap-1.5 px-2 sm:px-2.5 py-2 sm:py-1.5 rounded-xl border border-[#CFE4D7] dark:border-[#2C523D] bg-[#EAF3ED] dark:bg-[#1F3A2B] text-xs font-bold text-[#226144] dark:text-emerald-300 hover:bg-[#D5EAD9] dark:hover:bg-[#264634] transition-colors cursor-pointer"
            title="Call anyone in the portal"
            aria-label="Open Portal Call Directory"
          >
            <PhoneCall className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
            <span className="hidden lg:inline">Call</span>
          </button>

          {/* Pending Requests Badge for Admin */}
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setPortalMode('admin');
                setAdminTab('requests');
              }}
              className="relative flex items-center gap-1 p-2 sm:px-2.5 sm:py-1.5 rounded-xl border border-[#DFD6C7] dark:border-[#2B332E] md:border-transparent bg-[#F5EFE6] dark:bg-[#1E2521] md:bg-transparent text-xs font-medium text-[#5C564E] dark:text-[#C8C3BA] hover:text-[#226144] hover:bg-[#EFE9DF] dark:hover:bg-[#262F2A] transition-colors cursor-pointer"
              title="Access & QR Approval Requests"
            >
              <Bell className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-amber-600 dark:text-amber-400" />
              {pendingRequestsCount > 0 && (
                <span className="flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-[#226144] text-[10px] font-bold text-white animate-pulse">
                  {pendingRequestsCount}
                </span>
              )}
            </button>
          )}

          {/* Desktop/Tablet Inline Controls */}
          <button
            type="button"
            onClick={toggleTheme}
            className="hidden md:flex p-2 rounded-xl border border-[#DFD6C7] dark:border-[#2B332E] bg-[#F5EFE6] dark:bg-[#1E2521] text-[#5C554E] dark:text-amber-400 hover:text-[#226144] dark:hover:text-amber-300 hover:bg-[#EFE9DF] dark:hover:bg-[#262F2A] transition-colors cursor-pointer"
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {needsPasswordAlert && (
            <button
              type="button"
              onClick={() => setIsChangePasswordOpen(true)}
              className="flex relative items-center gap-1.5 px-2 sm:px-2.5 py-2 sm:py-1.5 rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/50 text-xs font-bold text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-colors cursor-pointer shrink-0"
              title="Change Password (Recommended on first setup)"
              aria-label="Change Password"
            >
              <KeyRound className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-amber-600 dark:text-amber-400" />
              <span className="hidden 2xl:inline">Change Password</span>
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsSecurityDeviceModalOpen(true)}
            className="hidden md:flex relative items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#DFD6C7] dark:border-[#2B332E] bg-[#F5EFE6] dark:bg-[#1E2521] text-xs font-bold text-[#5C554E] dark:text-[#C8C3BA] hover:text-[#226144] dark:hover:text-emerald-400 hover:bg-[#EFE9DF] dark:hover:bg-[#262F2A] transition-colors cursor-pointer"
            title="Bound Mobile Device & Security Questions"
          >
            <Smartphone className="w-3.5 h-3.5 text-[#226144] dark:text-emerald-400" />
            <span className="hidden 2xl:inline">Device &amp; QR</span>
            {currentUser.deviceBound && (
              <span className="w-2 h-2 rounded-full bg-[#226144] dark:bg-emerald-400" title="Mobile device bound" />
            )}
          </button>

          {/* User Profile Trigger */}
          <button
            type="button"
            onClick={() => openUserProfile(currentUser)}
            className="hidden sm:flex items-center gap-2 bg-[#F5EFE6] dark:bg-[#1E2521] hover:bg-[#EFE7D8] dark:hover:bg-[#262F2A] px-2 sm:px-2.5 py-1 rounded-xl border border-[#DFD6C7] dark:border-[#2B332E] hover:border-[#226144]/40 transition-all cursor-pointer group text-left"
            title="Open your profile (Change photo, password & security)"
          >
            <div className="relative shrink-0">
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className="w-7 h-7 rounded-full object-cover ring-1 ring-[#226144]/30 group-hover:ring-[#226144]"
              />
            </div>
            <div className="hidden xl:block text-left max-w-[130px]">
              <div className="text-xs font-bold text-[#2D2A26] dark:text-[#EAE6DF] leading-tight truncate">
                {currentUser.name}
              </div>
              <div className="text-[10px] text-[#736B5E] dark:text-[#9CA89F] leading-tight truncate">
                @{currentUser.username || currentUser.email.split('@')[0]}
              </div>
            </div>
            <span
              className={`hidden md:inline text-[9px] font-bold px-1.5 py-0.2 rounded border uppercase shrink-0 ${
                currentUser.role === 'admin'
                  ? 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800'
                  : currentUser.role === 'tl'
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                  : currentUser.role === 'employee'
                  ? 'bg-[#EAF3ED] dark:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 border-[#CFE4D7] dark:border-[#2C523D]'
                  : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
              }`}
            >
              {currentUser.role}
            </span>
          </button>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="hidden md:flex shrink-0 items-center gap-1 p-2 text-xs font-bold text-[#5C554E] dark:text-[#C8C3BA] hover:text-[#226144] dark:hover:text-emerald-400 bg-[#F5EFE6] dark:bg-[#1E2521] hover:bg-[#EFE9DF] dark:hover:bg-[#262F2A] rounded-lg border border-[#DFD6C7] dark:border-[#2B332E] transition-colors cursor-pointer"
            title="Refresh Current Page"
            aria-label="Refresh Current Page"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={logout}
            className="hidden md:flex shrink-0 items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-[#5C554E] dark:text-[#C8C3BA] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg border border-transparent hover:border-rose-200 dark:hover:border-rose-800 transition-colors cursor-pointer whitespace-nowrap"
            title="Sign Out of Session"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Log Out</span>
          </button>

          {/* Mobile Overflow Account & Settings Menu (< md) */}
          <div className="relative md:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="relative p-2 rounded-xl border border-[#DFD6C7] dark:border-[#2B332E] bg-[#F5EFE6] dark:bg-[#1E2521] text-[#5C554E] dark:text-[#C8C3BA] cursor-pointer"
              aria-label="Account & Quick Actions"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <MoreVertical className="w-4 h-4" />}
              {needsPasswordAlert && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-500 ring-2 ring-[#FCFAF6] dark:ring-[#161B18]" />
              )}
            </button>

            {mobileMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40 bg-black/20"
                  onClick={() => setMobileMenuOpen(false)}
                />
                <div className="absolute right-0 top-full mt-2 w-64 rounded-2xl bg-[#FCFAF6] dark:bg-[#181D1A] border border-[#E6DFD3] dark:border-[#2B332E] shadow-2xl z-50 overflow-hidden text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      openUserProfile(currentUser);
                    }}
                    className="w-full p-3 border-b border-[#E6DFD3] dark:border-[#2B332E] bg-[#F7F2E8] dark:bg-[#1E2521] flex items-center gap-2.5 text-left cursor-pointer"
                  >
                    <img
                      src={currentUser.avatar}
                      alt={currentUser.name}
                      className="w-9 h-9 rounded-full object-cover ring-1 ring-[#226144]/30 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-[#2D2A26] dark:text-[#EAE6DF] truncate">
                        {currentUser.name}
                      </div>
                      <div className="text-[10px] text-[#736B5E] dark:text-[#9CA89F] truncate">
                        {currentUser.role.toUpperCase()} • Tap for profile &amp; password
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#226144] dark:text-emerald-400 shrink-0" />
                  </button>

                  <div className="p-1.5 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        openHtMeet();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-[#EAF3ED] dark:hover:bg-[#1F3A2B] text-[#226144] dark:text-emerald-300 font-bold text-left cursor-pointer"
                    >
                      <Video className="w-4 h-4 shrink-0" />
                      <span>HT Meet (Video Meeting)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        toggleTheme();
                        setMobileMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-[#EFE9DF] dark:hover:bg-[#222B25] font-semibold text-left cursor-pointer"
                    >
                      {theme === 'dark' ? (
                        <Sun className="w-4 h-4 text-amber-400 shrink-0" />
                      ) : (
                        <Moon className="w-4 h-4 text-[#5C554E] shrink-0" />
                      )}
                      <span>{theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
                    </button>

                    {needsPasswordAlert && (
                      <button
                        type="button"
                        onClick={() => {
                          setMobileMenuOpen(false);
                          setIsChangePasswordOpen(true);
                        }}
                        className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 hover:bg-amber-100 dark:hover:bg-amber-950/50 font-semibold text-left cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5 text-amber-800 dark:text-amber-200">
                          <KeyRound className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                          <span>Change Password</span>
                        </span>
                        <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        setIsSecurityDeviceModalOpen(true);
                      }}
                      className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl hover:bg-[#EFE9DF] dark:hover:bg-[#222B25] font-semibold text-left cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5">
                        <Smartphone className="w-4 h-4 text-[#226144] dark:text-emerald-400 shrink-0" />
                        <span>Device &amp; QR Security</span>
                      </span>
                      {currentUser.deviceBound && (
                        <span className="text-[10px] font-bold text-[#226144] dark:text-emerald-400">
                          Bound
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => window.location.reload()}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-[#EFE9DF] dark:hover:bg-[#222B25] font-semibold text-left cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4 text-[#5C554E] dark:text-[#9CA89F] shrink-0" />
                      <span>Refresh Workspace</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-700 dark:text-rose-300 font-bold text-left cursor-pointer"
                    >
                      <LogOut className="w-4 h-4 shrink-0" />
                      <span>Log Out</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Expandable Search Strip for Mobile & Tablet (< xl) */}
      {mobileSearchOpen && (
        <div className="xl:hidden bg-[#FCFAF6] dark:bg-[#161B18] border-b border-[#E6DFD3] dark:border-[#2B332E] px-3 py-2 shrink-0 z-20">
          <div className="relative flex items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-3.5 h-3.5 text-[#8C8375] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search channels, messages, members..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
                className="w-full bg-[#F3EDE2] dark:bg-[#111613] text-[#2D2A26] dark:text-[#EAE6DF] text-xs rounded-lg pl-8 pr-8 py-2 border border-[#E0D7C8] dark:border-[#2B332E] focus:border-[#226144] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8C8375] hover:text-[#2D2A26] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setMobileSearchOpen(false)}
              className="px-2.5 py-2 text-xs font-bold text-[#5C554E] dark:text-[#9CA89F] hover:text-[#226144] cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
};
