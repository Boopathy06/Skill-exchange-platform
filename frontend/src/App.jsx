import { Routes, Route, Navigate } from "react-router-dom";
import ProtectedRoute from "./routes/ProtectedRoute";
import RoleRoute from "./routes/RoleRoute";

import Landing from "./pages/Landing";
import Register from "./pages/auth/Register";
import Login from "./pages/auth/Login";
import VerifyOtp from "./pages/auth/VerifyOtp";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";

import StudentDashboard from "./pages/student/StudentDashboard";
import BrowseSkills from "./pages/student/BrowseSkills";
import SkillDetail from "./pages/student/SkillDetail";
import MyRequests from "./pages/student/MyRequests";
import StudentSessions from "./pages/student/StudentSessions";

import TeacherDashboard from "./pages/teacher/TeacherDashboard";
import MySkills from "./pages/teacher/MySkills";
import ReceivedRequests from "./pages/teacher/ReceivedRequests";
import TeachingSessions from "./pages/teacher/TeachingSessions";

import AdminDashboard from "./pages/admin/AdminDashboard";
import ManageUsers from "./pages/admin/ManageUsers";
import ManageSkills from "./pages/admin/ManageSkills";
import ManageReports from "./pages/admin/ManageReports";

import Profile from "./pages/shared/Profile";
import PublicProfile from "./pages/shared/PublicProfile";
import Messages from "./pages/shared/Messages";
import Notifications from "./pages/shared/Notifications";
import Settings from "./pages/shared/Settings";
import Bookmarks from "./pages/shared/Bookmarks";

export default function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<Landing />} />
      <Route path="/register" element={<Register />} />
      <Route path="/login" element={<Login />} />
      <Route path="/verify-otp" element={<VerifyOtp />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/explore" element={<BrowseSkills />} />
      <Route path="/skills/:id" element={<SkillDetail />} />
      <Route path="/profile/:id" element={<PublicProfile />} />

      {/* Student Routes */}
      <Route
        path="/student/dashboard"
        element={
          <ProtectedRoute>
            <StudentDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/requests"
        element={
          <ProtectedRoute>
            <MyRequests />
          </ProtectedRoute>
        }
      />
      <Route
        path="/student/sessions"
        element={
          <ProtectedRoute>
            <StudentSessions />
          </ProtectedRoute>
        }
      />

      {/* Teacher Routes */}
      <Route
        path="/teacher/dashboard"
        element={
          <ProtectedRoute>
            <TeacherDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/teacher/skills"
        element={
          <ProtectedRoute>
            <MySkills />
          </ProtectedRoute>
        }
      />
      <Route
        path="/teacher/requests"
        element={
          <ProtectedRoute>
            <ReceivedRequests />
          </ProtectedRoute>
        }
      />
      <Route
        path="/teacher/sessions"
        element={
          <ProtectedRoute>
            <TeachingSessions />
          </ProtectedRoute>
        }
      />

      {/* Shared Authenticated Routes */}
      <Route
        path="/bookmarks"
        element={
          <ProtectedRoute>
            <Bookmarks />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        }
      />
      <Route
        path="/messages"
        element={
          <ProtectedRoute>
            <Messages />
          </ProtectedRoute>
        }
      />
      <Route
        path="/notifications"
        element={
          <ProtectedRoute>
            <Notifications />
          </ProtectedRoute>
        }
      />
      <Route
        path="/settings"
        element={
          <ProtectedRoute>
            <Settings />
          </ProtectedRoute>
        }
      />

      {/* Admin Routes */}
      <Route
        path="/admin/dashboard"
        element={
          <RoleRoute allow={["admin"]}>
            <AdminDashboard />
          </RoleRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <RoleRoute allow={["admin"]}>
            <ManageUsers />
          </RoleRoute>
        }
      />
      <Route
        path="/admin/skills"
        element={
          <RoleRoute allow={["admin"]}>
            <ManageSkills />
          </RoleRoute>
        }
      />
      <Route
        path="/admin/reports"
        element={
          <RoleRoute allow={["admin"]}>
            <ManageReports />
          </RoleRoute>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
