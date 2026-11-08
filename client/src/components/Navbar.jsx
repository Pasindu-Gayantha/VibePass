
import { NavLink } from 'react-router-dom';

function Navbar() {
  return (
    <nav aria-label="Main navigation">
      <NavLink to="/">Home</NavLink>
      {' | '}
      <NavLink to="/events">Events</NavLink>
      {' | '}
      <NavLink to="/login">Login</NavLink>
      {' | '}
      <NavLink to="/register">Register</NavLink>
    </nav>
  );
}

export default Navbar;
