import React, { useCallback, useEffect, useState } from 'react';
import { ChatProvider, useChat } from './context/ChatContext';
import { Header } from './components/layout/Header';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { UserChatTerminal } from './components/user/UserChatTerminal';
import { LoginPage } from './components/auth/LoginPage';
import { MobileRegistrationPage } from './components/auth/MobileRegistrationPage';
import { MobileAuthenticationPage } from './components/auth/MobileAuthenticationPage';
import { CreateGroupModal } from './components/modals/CreateGroupModal';
import { ManageMembersModal } from './components/modals/ManageMembersModal';
import { InviteUserModal } from './components/modals/InviteUserModal';
import { DirectMessageModal } from './components/modals/DirectMessageModal';
import { ChangeProfilePicModal } from './components/modals/ChangeProfilePicModal';
import { ChangePasswordModal } from './components/modals/ChangePasswordModal';
import { SecurityDeviceModal } from './components/modals/SecurityDeviceModal';
import { ChatBackgroundModal } from './components/modals/ChatBackgroundModal';
import { UserProfileModal } from './components/modals/UserProfileModal';
import { CallDirectoryModal } from './components/modals/CallDirectoryModal';
import { CallOverlayModal } from './components/modals/CallOverlayModal';
import { HtMeetModal } from './components/meet/HtMeetModal';
import { ChatAlertsAndDeleteOverlay } from './components/modals/ChatAlertsAndDeleteOverlay';

function normalizeRoutePath(pathname: string): string {
  return pathname.replace(/\.html$/i, '').toLowerCase();
}

const MainAppLayout: React.FC = () => {
  const { isAuthenticated, isAuthChecking, portalMode } = useChat();
  const [routePath, setRoutePath] = useState<string>(() => window.location.pathname);

  useEffect(() => {
    const handlePopState = () => setRoutePath(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = useCallback((nextPath: string) => {
    const parsed = new URL(nextPath, window.location.origin);
    const fullTarget = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    window.history.pushState({}, '', fullTarget);
    setRoutePath(window.location.pathname);
  }, []);

  const normalizedRoute = normalizeRoutePath(routePath);

  if (isAuthChecking) {
    return (
      <div className="min-h-[100dvh] w-full flex items-center justify-center bg-[#FAF7F2] dark:bg-[#111613] text-[#2D2A26] dark:text-[#EAE6DF] text-xs font-semibold px-4">
        Restoring workspace session...
      </div>
    );
  }

  // Dedicated mobile QR handoff routes (accessible before or during existing desktop session, e.g., device rebind links)
  if (normalizedRoute === '/mobile-registration') {
    return <MobileRegistrationPage onNavigate={navigateTo} />;
  }

  if (normalizedRoute === '/mobile-authentication') {
    return <MobileAuthenticationPage onNavigate={navigateTo} />;
  }

  // If not authenticated, show integrated Login / QR Register / QR Login Page
  if (!isAuthenticated) {
    const initialTab =
      normalizedRoute === '/employee-registration'
        ? 'qr-register'
        : normalizedRoute === '/employee-login'
        ? 'qr-login'
        : 'qr-login';
    return <LoginPage initialTab={initialTab} onNavigate={navigateTo} />;
  }

  return (
    <div className="flex flex-col h-[100dvh] w-full max-w-full overflow-hidden bg-[#FAF7F2] dark:bg-[#111613] text-[#2D2A26] dark:text-[#EAE6DF] font-sans antialiased transition-colors">
      {/* Top App Header with Hamburger Menu, Dual Portal Selector & Theme Switch */}
      <Header />

      {/* Dynamic Workspace (Admin Dashboard vs User Chat Terminal) */}
      <div className="flex-1 flex min-h-0 min-w-0 overflow-hidden">
        {portalMode === 'admin' ? (
          <AdminDashboard />
        ) : (
          <UserChatTerminal />
        )}

        {/* Global Modals */}
        <CreateGroupModal />
        <ManageMembersModal />
        <InviteUserModal />
        <DirectMessageModal />
        <ChangeProfilePicModal />
        <ChangePasswordModal />
        <SecurityDeviceModal />
        <ChatBackgroundModal />
        <UserProfileModal />
        <CallDirectoryModal />
        <CallOverlayModal />
        <HtMeetModal />
        <ChatAlertsAndDeleteOverlay />
      </div>
    </div>
  );
};

export function App() {
  return (
    <ChatProvider>
      <MainAppLayout />
    </ChatProvider>
  );
}

export default App;
