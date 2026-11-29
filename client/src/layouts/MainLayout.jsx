
import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

function MainLayout() {
  return (
    <div
      style={{
        minHeight: '100vh',
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Navbar />

      <main
        style={{
          flex: '1 0 auto',
          width: '100%',
          minWidth: 0,
        }}
      >
        <Outlet />
      </main>

      <Footer />
    </div>
  );
}

export default MainLayout;
