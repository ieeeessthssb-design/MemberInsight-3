import { useState } from 'react';
import { LayoutDashboard, Users, Share2, UserCog, LogOut } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import OverviewPage from './pages/OverviewPage';
import MembersPage from './pages/MembersPage';
import MemberProfilePage from './pages/MemberProfilePage';
import CollaborationPage from './pages/CollaborationPage';
import AccountPage from './pages/AccountPage';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarInset,
  SidebarTrigger,
} from '@/components/ui/sidebar';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'members', label: 'Members', icon: Users },
  { id: 'collaboration', label: 'Collaboration', icon: Share2 },
  { id: 'account', label: 'Account', icon: UserCog },
];

function AppContent() {
  const { isAuthenticated, logout } = useAuth();
  const [authView, setAuthView] = useState('login');
  const [page, setPage] = useState('overview');
  // When set, the profile view replaces the current page; "Back" clears it.
  const [selectedMemberId, setSelectedMemberId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  function navigate(id) {
    setSelectedMemberId(null);
    setPage(id);
  }

  function handleSearchChange(value) {
    setSearchQuery(value);
    // Search results are shown on the Members page, so typing jumps there.
    if (value) {
      setSelectedMemberId(null);
      setPage('members');
    }
  }

  if (!isAuthenticated) {
    return authView === 'login'
      ? <LoginPage onSwitchToSignup={() => setAuthView('signup')} />
      : <SignupPage onSwitchToLogin={() => setAuthView('login')} />;
  }

  return (
    <SidebarProvider>
      <Sidebar collapsible="offcanvas">
        <SidebarHeader className="px-3 py-4">
          <div className="px-2 text-lg font-bold">
            Member<span className="text-primary">Insight</span>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Menu</SidebarGroupLabel>
            <SidebarMenu>
              {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
                <SidebarMenuItem key={id}>
                  <SidebarMenuButton isActive={page === id} onClick={() => navigate(id)}>
                    <Icon />
                    <span>{label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton onClick={logout}>
                <LogOut />
                <span>Log out</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset>
        <header className="flex h-[68px] shrink-0 items-center justify-between gap-4 border-b bg-card px-6">
          <div className="flex items-center gap-3">
            <SidebarTrigger />
            <Input
              placeholder="Search members..."
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-60"
            />
          </div>
          <Badge className="rounded-full bg-primary-soft px-3.5 py-1.5 text-primary hover:bg-primary-soft">
            Officer view
          </Badge>
        </header>
        <main className="mx-auto w-full max-w-[1240px] flex-1 p-7">
          {selectedMemberId !== null ? (
            <MemberProfilePage
              memberId={selectedMemberId}
              onBack={() => setSelectedMemberId(null)}
            />
          ) : page === 'overview' ? (
            <OverviewPage onSelectMember={setSelectedMemberId} />
          ) : page === 'collaboration' ? (
            <CollaborationPage onSelectMember={setSelectedMemberId} />
          ) : page === 'account' ? (
            <AccountPage />
          ) : (
            <MembersPage onSelectMember={setSelectedMemberId} searchQuery={searchQuery} />
          )}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
