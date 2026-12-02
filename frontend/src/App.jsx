import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import ScrollToTop from "./components/ScrollToTop";
import ProtectedRoute from "./components/ProtectedRoute";
import { Loading } from "./components/States";
import PublicLayout from "./layouts/PublicLayout";
import Home from "./pages/public/Home";
import About from "./pages/public/About";
import Course from "./pages/public/Course";
import Enrol from "./pages/public/Enrol";
import PaymentCallback from "./pages/public/PaymentCallback";
import PaymentSuccess from "./pages/public/PaymentSuccess";
import PaymentFailed from "./pages/public/PaymentFailed";
import Legal from "./pages/public/Legal";
import NotFound from "./pages/public/NotFound";
import Login from "./pages/student/Login";
import Register from "./pages/student/Register";
import ForgotPassword from "./pages/student/ForgotPassword";
import ResetPassword from "./pages/student/ResetPassword";

// Student and admin areas are code-split so marketing visitors never download them.
const StudentLayout = lazy(() => import("./layouts/StudentLayout"));
const Dashboard = lazy(() => import("./pages/student/Dashboard"));
const CourseContent = lazy(() => import("./pages/student/CourseContent"));
const Week = lazy(() => import("./pages/student/Week"));
const Profile = lazy(() => import("./pages/student/Profile"));
const AdminLayout = lazy(() => import("./layouts/AdminLayout"));
const Overview = lazy(() => import("./pages/admin/Overview"));
const Students = lazy(() => import("./pages/admin/Students"));
const Courses = lazy(() => import("./pages/admin/Courses"));
const Modules = lazy(() => import("./pages/admin/Modules"));
const Payments = lazy(() => import("./pages/admin/Payments"));
const Testimonials = lazy(() => import("./pages/admin/Testimonials"));
const Accomplishments = lazy(() => import("./pages/admin/Accomplishments"));
const ServiceOptions = lazy(() => import("./pages/admin/Services"));
const Settings = lazy(() => import("./pages/admin/Settings"));
const Diagnostics = lazy(() => import("./pages/admin/Diagnostics"));

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<Loading />}>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/course" element={<Course />} />
            <Route path="/enrol" element={<Enrol />} />
            <Route path="/payment/callback" element={<PaymentCallback />} />
            <Route path="/payment/success" element={<ProtectedRoute><PaymentSuccess /></ProtectedRoute>} />
            <Route path="/payment/failed" element={<PaymentFailed />} />
            <Route path="/legal/:slug" element={<Legal />} />
            <Route path="/student/login" element={<Login />} />
            <Route path="/student/register" element={<Register />} />
            <Route path="/student/forgot-password" element={<ForgotPassword />} />
            <Route path="/student/reset-password/:uid/:token" element={<ResetPassword />} />
            <Route path="/admin/login" element={<Login scope="admin" />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          <Route path="/student" element={<ProtectedRoute><StudentLayout /></ProtectedRoute>}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="course" element={<CourseContent />} />
            <Route path="course/week/:weekId" element={<Week />} />
            <Route path="profile" element={<Profile />} />
          </Route>

          <Route path="/admin" element={<ProtectedRoute role="admin"><AdminLayout /></ProtectedRoute>}>
            <Route index element={<Overview />} />
            <Route path="students" element={<Students />} />
            <Route path="courses" element={<Courses />} />
            <Route path="modules" element={<Modules />} />
            <Route path="payments" element={<Payments />} />
            <Route path="testimonials" element={<Testimonials />} />
            <Route path="accomplishments" element={<Accomplishments />} />
            <Route path="services" element={<ServiceOptions />} />
            <Route path="settings" element={<Settings />} />
            <Route path="diagnostics" element={<Diagnostics />} />
          </Route>
        </Routes>
      </Suspense>
    </>
  );
}
