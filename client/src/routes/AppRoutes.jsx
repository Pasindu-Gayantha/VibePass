
import { Routes, Route } from 'react-router-dom';

import ProtectedRoute from '../components/ProtectedRoute';
import BookingAccessRoute from '../components/BookingAccessRoute';
import MainLayout from '../layouts/MainLayout';
import AdminCreateEventPage from '../pages/AdminCreateEventPage';
import AdminManageEventsPage from '../pages/AdminManageEventsPage';
import AdminEditEventPage from '../pages/AdminEditEventPage';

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
        {/* Public Pages */}
        <Route path="/" element={<HomePage />} />
        <Route path="/events" element={<EventsPage />} />

        <Route
          path="/events/:eventId"
          element={<EventDetailsPage />}
        />

        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/offers" element={<OffersPage />} />

        {/* Profile - All Logged-in Roles */}
        <Route element={<ProtectedRoute />}>
          <Route
            path="/profile"
            element={<ProfilePage />}
          />
        </Route>

        {/* Booking Access Check */}
        <Route element={<BookingAccessRoute />}>
          {/* Login Required and Attendee Only */}
          <Route element={<ProtectedRoute allowedRoles={['attendee']} />}>
            <Route
              path="/events/:eventId/book"
              element={<BookingPage />}
            />

            <Route
              path="/events/:eventId/checkout"
              element={<CheckoutPage />}
            />

            <Route
              path="/my-tickets"
              element={<MyTicketsPage />}
            />

            <Route
              path="/booking-history"
              element={<BookingHistoryPage />}
            />

            <Route
              path="/payment-status/:orderId"
              element={<PaymentStatusPage />}
            />
          </Route>
        </Route>

        {/* Organizer Only */}
        <Route
          element={
            <ProtectedRoute
              allowedRoles={['organizer']}
            />
          }
        >
          <Route
            path="/organizer-inquiry"
            element={<OrganizerInquiryPage />}
          />

          <Route
            path="/organizer/dashboard"
            element={<OrganizerDashboardPage />}
          />
        </Route>

        {/* Admin Only */}
        <Route
          element={
            <ProtectedRoute
              allowedRoles={['admin']}
            />
          }
        >
          <Route
            path="/admin/events/:eventId/edit"
            element={<AdminEditEventPage />}
          />
          
          <Route
            path="/admin/dashboard"
            element={<AdminDashboardPage />}
          />

           {/* Manage Events Page */}
           <Route
             path="/admin/events"
              element={<AdminManageEventsPage />}
            />
        </Route>

        <Route
            path="/admin/events/new"
            element={<AdminCreateEventPage />}
        />

        {/* Not Found */}
        <Route
          path="*"
          element={<NotFoundPage />}
        />
      </Route>
    </Routes>
  );
}

export default AppRoutes;
