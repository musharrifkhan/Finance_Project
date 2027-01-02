import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api.js';
import './Login.css';

function Face({ shy }) {
  return (
    <svg className="face" viewBox="0 0 200 200" aria-hidden="true" stroke="#17153b" strokeWidth="4" strokeLinecap="round">
      <path d="M70 45 Q10 80 22 135 Q35 192 100 190 Q165 192 178 135 Q190 80 130 45 Z" fill="#e4572e" />
      <circle cx="100" cy="36" r="14" fill="#e4572e" />
      <rect x="65" y="42" width="70" height="16" rx="8" fill="#ffc53d" />
      {[72, 128].map((x) => shy ? (
        <path key={x} d={`M${x - 16} 108 Q${x} 124 ${x + 16} 108`} fill="none" />
      ) : (
        <g key={x}>
          <circle cx={x} cy="108" r="17" fill="#fff" />
          <circle cx={x} cy="112" r="7" fill="#17153b" />
        </g>
      ))}
      <path d="M80 142 Q100 162 120 142" fill="none" />
    </svg>
  );
}

function Login() {
  const client = useQueryClient();
  const [show, setShow] = useState(false);
  const [isNew, setIsNew] = useState(false);
  const login = useMutation({
    mutationFn: (body) => api(`/api/auth/${isNew ? 'signup' : 'login'}`, 'POST', body),
    onSuccess: () => client.resetQueries(),
  });

  const submit = (e) => {
    e.preventDefault();
    login.mutate({ email: e.target.email.value, password: e.target.password.value });
  };

  return (
    <div className="login">
      <div className="login-art">
        <Face shy={show} />
        <h1>Your money, safe in the gullak.</h1>
      </div>
      <form className="login-card" onSubmit={submit}>
        <h2>{isNew ? 'Create account' : 'Welcome back'}</h2>
        <label>Email
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label htmlFor="password">Password</label>
        <div className="password">
          <input id="password" name="password" type={show ? 'text' : 'password'} autoComplete={isNew ? 'new-password' : 'current-password'}
            minLength={8} maxLength={72} required />
          <button type="button" aria-pressed={show} onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
        </div>
        <p role="alert">{login.error?.message}</p>
        <button className="primary" disabled={login.isPending}>{login.isPending ? 'Please wait...' : isNew ? 'Sign up' : 'Log in'}</button>
        <button type="button" disabled>Continue with Google (coming soon)</button>
        <button type="button" onClick={() => { setIsNew(!isNew); login.reset(); }}>
          {isNew ? 'I already have an account' : 'Create account'}
        </button>
      </form>
    </div>
  );
}

export default function AuthGate({ children }) {
  const me = useQuery({ queryKey: ['me'], queryFn: () => api('/api/auth/me'), retry: false });
  const logout = async () => {
    await api('/api/auth/logout', 'POST');
    window.location.reload();
  };

  if (me.isPending) return <main><h1>Loading...</h1></main>;
  if (me.isError) return <Login />;
  return (
    <>
      {children}
      <main><button onClick={logout}>Log out</button></main>
    </>
  );
}