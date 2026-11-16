
import { Routes, Route } from 'react-router-dom';

import ProtectedRoute from '../components/ProtectedRoute';
import MainLayout from '../layouts/MainLayout';
import OffersPage from '../pages/OffersPage';
import HomePage from '../pages/HomePage';
import EventsPage from '../pages/EventsPage';
import EventDetailsPage from '../pages/EventDetailsPage';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import BookingPage from '../pages/BookingPage';
import MyTicketsPage from '../pages/MyTicketsPage';
import BookingHistoryPage from '../pages/BookingHistoryPage';
import ProfilePage from '../pages/ProfilePage';
import CheckoutPage from '../pages/CheckoutPage';
import PaymentStatusPage from '../pages/PaymentStatusPage';
import OrganizerInquiryPage from '../pages/OrganizerInquiryPage';
import OrganizerDashboardPage from '../pages/OrganizerDashboardPage';
import AdminDashboardPage from '../pages/AdminDashboardPage';
import NotFoundPage from '../pages/NotFoundPage';

function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>

        {/* Public Routes */}
        <Route path="/" element={<HomePage />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/events/:eventId" element={<EventDetailsPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/offers" element={<OffersPage />} />

        {/* Logged-in Users */}
        <Route element={<ProtectedRoute />}>
          <Route path="/events/:eventId/book" element={<BookingPage />} />
          <Route path="/my-tickets" element={<MyTicketsPage />} />
          <Route path="/booking-history" element={<BookingHistoryPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/events/:eventId/checkout" element={<CheckoutPage />} />
          <Route path="/payment-status/:orderId" element={<PaymentStatusPage />} />
        </Route>

        {/* Organizer Only */}
        <Route element={<ProtectedRoute allowedRoles={['organizer']} />}>
          <Route path="/organizer-inquiry" element={<OrganizerInquiryPage />} />
          <Route path="/organizer/dashboard" element={<OrganizerDashboardPage />} />
        </Route>

        {/* Admin Only */}
        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
        </Route>

        {/* Not Found */}
        <Route path="*" element={<NotFoundPage />} />

      </Route>
    </Routes>
  );
}

export default AppRoutes;
