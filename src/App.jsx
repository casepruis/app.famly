import './App.css';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from '@/components/ui/toaster';
import { LanguageProvider } from '@/components/common/LanguageProvider';
import { FamilyDataProvider } from '@/hooks/FamilyDataContext';
import { useTimezoneDetection } from '@/hooks/useTimezoneDetection';
import Layout from '@/pages/Layout';
import VoiceConversation from '@/components/common/VoiceConversation';

import Index from '@/pages/Index';
import RequireAuth from '@/pages/RequireAuth';
import SignIn from '@/pages/SignIn';
import SignUp from '@/pages/SignUp';
import Dashboard from '@/pages/Dashboard';  // Using updated Dashboard with PaperWeeklyCalendar
// import Dashboard from '@/pages/DashboardNew';  // Old - was using WeeklySchedulePreview
import FamilySetup from '@/pages/FamilySetup';
import Schedule from '@/pages/Schedule';
import Tasks from '@/pages/Tasks';
import Events from '@/pages/Events';
import Wishlist from '@/pages/Wishlist';
import FamilyMembers from '@/pages/FamilyMembers';
import FamilyMemberPage from '@/pages/FamilyMemberPage';
import Connectors from '@/pages/Connectors';
import Chat from '@/pages/Chat';
import AIAssistant from '@/pages/AIAssistant';
import EmailInbox from '@/pages/EmailInbox';
import Debug from '@/pages/Debug';
import Admin from '@/pages/Admin';
import PlatformAdmin from '@/pages/PlatformAdmin';
import DataCleanup from '@/pages/DataCleanup';
import DatabaseRecovery from '@/pages/DatabaseRecovery';
import ResetPasswordRequest from '@/pages/ResetPasswordRequest';
import ResetPassword from '@/pages/ResetPassword';
import Insights from '@/pages/Insights';

function App() {
  // Automatically detect and store user timezone
  useTimezoneDetection();

  return (
    <LanguageProvider>
      <FamilyDataProvider>
        <Routes>
          {/* Public route with layout */}
          <Route element={<Layout />}>
            <Route index element={<Index />} />
          </Route>
          
          <Route path="/index" element={<Navigate to="/" replace />} />
          <Route path="/signin" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />
          
          {/* Protected routes with layout */}
          <Route element={<RequireAuth />}>
            <Route element={<Layout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/familysetup" element={<FamilySetup />} />
              <Route path="/schedule" element={<Schedule />} />
              <Route path="/tasks" element={<Tasks />} />
              <Route path="/events" element={<Events />} />
              <Route path="/wishlist" element={<Wishlist />} />
              <Route path="/familymembers" element={<FamilyMembers />} />
              <Route path="/member/:id" element={<FamilyMemberPage />} />
              <Route path="/connectors" element={<Connectors />} />
              <Route path="/chat" element={<Chat />} />
              <Route path="/aiassistant" element={<AIAssistant />} />
              <Route path="/emailinbox" element={<EmailInbox />} />
              <Route path="/insights" element={<Insights />} />
              <Route path="/debug" element={<Debug />} />
              <Route path="/admin" element={<Admin />} />
              <Route path="/platformadmin" element={<PlatformAdmin />} />
              <Route path="/datacleanup" element={<DataCleanup />} />
              <Route path="/databaserecovery" element={<DatabaseRecovery />} />
            </Route>
          </Route>
          
          <Route path="/reset-password-request" element={<ResetPasswordRequest />} />
          <Route path="/reset-password" element={<ResetPassword />} />
        </Routes>
        <VoiceConversation />
        <Toaster />
      </FamilyDataProvider>
    </LanguageProvider>
  );
}

export default App;
