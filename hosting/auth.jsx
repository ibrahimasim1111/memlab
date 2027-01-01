// Firebase Hosting version of frontend/src/auth.jsx: no server, so no accounts and no login screen.
import './hosting.css';

const value = { token: 'browser', email: 'Saved in this browser', signIn() {}, signOut() {} };
export const AuthProvider = ({ children }) => children;
export const useAuth = () => value;
