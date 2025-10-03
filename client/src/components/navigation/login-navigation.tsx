import { useEffect } from 'react';

export const FullRefreshRedirect = ({ to }: { to: string }) => {
  useEffect(() => {
    localStorage.setItem(
      'nextUrl',
      window.location.href.replace(location.origin, ''),
    );
    window.location.assign(to);
  }, [to]);
  return null;
};

export const LoginRedirect = () => {
  localStorage.setItem(
    'nextUrl',
    window.location.href.replace(location.origin, ''),
  );
  window.location.assign('/login');
};

export const RegisterRedirect = () => {
  localStorage.setItem(
    'nextUrl',
    window.location.href.replace(location.origin, ''),
  );
  window.location.assign('/register');
};

// Upon Logout, you should get redirected to home
export const LogoutRedirect = () => {
  localStorage.setItem('nextUrl', location.origin);
  window.location.assign('/logout');
};
