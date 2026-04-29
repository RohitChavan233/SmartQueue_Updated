import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import DashboardLayout from "@/components/DashboardLayout";
import LoginPage from "@/pages/LoginPage";
import RegisterPage from "@/pages/RegisterPage";
import StudentDashboard from "@/pages/student/StudentDashboard";
import BookQueue from "@/pages/student/BookQueue";
import MyBookings from "@/pages/student/MyBookings";
import BookingHistory from "@/pages/student/BookingHistory";
import SpecialAppointment from "@/pages/student/SpecialAppointment";
import StudentComplaints from "@/pages/student/StudentComplaints";
import StudentNotifications from "@/pages/student/StudentNotifications";
import StudentProfile from "@/pages/student/StudentProfile";
import StudentFeedback from "@/pages/student/StudentFeedback";
import FacultyDashboard from "@/pages/faculty/FacultyDashboard";
import ManageQueues from "@/pages/faculty/ManageQueues";
import FacultyStudents from "@/pages/faculty/FacultyStudents";
import FacultySpecialRequests from "@/pages/faculty/FacultySpecialRequests";
import FacultyReports from "@/pages/faculty/FacultyReports";
import FacultyCalendar from "@/pages/faculty/FacultyCalendar";
import FacultyAnnouncements from "@/pages/faculty/FacultyAnnouncements";
import AdminDashboard from "@/pages/admin/AdminDashboard";
import CreateFaculty from "@/pages/admin/CreateFaculty";
import AllFaculty from "@/pages/admin/AllFaculty";
import AdminComplaints from "@/pages/admin/AdminComplaints";
import AdminAnalytics from "@/pages/admin/AdminAnalytics";
import AdminActivityLogs from "@/pages/admin/AdminActivityLogs";
import NotFound from "@/pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Student Routes */}
            <Route path="/student" element={<ProtectedRoute allowedRoles={["student"]}><DashboardLayout><StudentDashboard /></DashboardLayout></ProtectedRoute>} />
            <Route path="/student/book" element={<ProtectedRoute allowedRoles={["student"]}><DashboardLayout><BookQueue /></DashboardLayout></ProtectedRoute>} />
            <Route path="/student/bookings" element={<ProtectedRoute allowedRoles={["student"]}><DashboardLayout><MyBookings /></DashboardLayout></ProtectedRoute>} />
            <Route path="/student/history" element={<ProtectedRoute allowedRoles={["student"]}><DashboardLayout><BookingHistory /></DashboardLayout></ProtectedRoute>} />
            <Route path="/student/special" element={<ProtectedRoute allowedRoles={["student"]}><DashboardLayout><SpecialAppointment /></DashboardLayout></ProtectedRoute>} />
            <Route path="/student/complaints" element={<ProtectedRoute allowedRoles={["student"]}><DashboardLayout><StudentComplaints /></DashboardLayout></ProtectedRoute>} />
            <Route path="/student/notifications" element={<ProtectedRoute allowedRoles={["student"]}><DashboardLayout><StudentNotifications /></DashboardLayout></ProtectedRoute>} />
            <Route path="/student/profile" element={<ProtectedRoute allowedRoles={["student"]}><DashboardLayout><StudentProfile /></DashboardLayout></ProtectedRoute>} />
            <Route path="/student/feedback" element={<ProtectedRoute allowedRoles={["student"]}><DashboardLayout><StudentFeedback /></DashboardLayout></ProtectedRoute>} />

            {/* Faculty Routes */}
            <Route path="/faculty" element={<ProtectedRoute allowedRoles={["admin_faculty"]}><DashboardLayout><FacultyDashboard /></DashboardLayout></ProtectedRoute>} />
            <Route path="/faculty/queues" element={<ProtectedRoute allowedRoles={["admin_faculty"]}><DashboardLayout><ManageQueues /></DashboardLayout></ProtectedRoute>} />
            <Route path="/faculty/students" element={<ProtectedRoute allowedRoles={["admin_faculty"]}><DashboardLayout><FacultyStudents /></DashboardLayout></ProtectedRoute>} />
            <Route path="/faculty/special" element={<ProtectedRoute allowedRoles={["admin_faculty"]}><DashboardLayout><FacultySpecialRequests /></DashboardLayout></ProtectedRoute>} />
            <Route path="/faculty/reports" element={<ProtectedRoute allowedRoles={["admin_faculty"]}><DashboardLayout><FacultyReports /></DashboardLayout></ProtectedRoute>} />
            <Route path="/faculty/calendar" element={<ProtectedRoute allowedRoles={["admin_faculty"]}><DashboardLayout><FacultyCalendar /></DashboardLayout></ProtectedRoute>} />
            <Route path="/faculty/announcements" element={<ProtectedRoute allowedRoles={["admin_faculty"]}><DashboardLayout><FacultyAnnouncements /></DashboardLayout></ProtectedRoute>} />

            {/* Admin Routes */}
            <Route path="/admin" element={<ProtectedRoute allowedRoles={["super_admin"]}><DashboardLayout><AdminDashboard /></DashboardLayout></ProtectedRoute>} />
            <Route path="/admin/create-faculty" element={<ProtectedRoute allowedRoles={["super_admin"]}><DashboardLayout><CreateFaculty /></DashboardLayout></ProtectedRoute>} />
            <Route path="/admin/faculty" element={<ProtectedRoute allowedRoles={["super_admin"]}><DashboardLayout><AllFaculty /></DashboardLayout></ProtectedRoute>} />
            <Route path="/admin/complaints" element={<ProtectedRoute allowedRoles={["super_admin"]}><DashboardLayout><AdminComplaints /></DashboardLayout></ProtectedRoute>} />
            <Route path="/admin/analytics" element={<ProtectedRoute allowedRoles={["super_admin"]}><DashboardLayout><AdminAnalytics /></DashboardLayout></ProtectedRoute>} />
            <Route path="/admin/activity" element={<ProtectedRoute allowedRoles={["super_admin"]}><DashboardLayout><AdminActivityLogs /></DashboardLayout></ProtectedRoute>} />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
