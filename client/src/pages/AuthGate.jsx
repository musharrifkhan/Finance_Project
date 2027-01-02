import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../api.js';

export default function AuthGate({ children }) {
  const client = useQueryClient();
  const me = useQuery({ queryKey: ['me'], queryFn: () => api('/api/auth/me'), retry: false });

  const login = useMutation({
    mutationFn: (body) => api('/api/auth/login', 'POST', body),
    onSuccess: () => client.resetQueries(),
  });
  const logout = async () => {
    await api('/api/auth/logout', 'POST');
    window.location.reload(); // cached data bhi saaf
  };

  if (me.isPending) return <main><h1>Loading...</h1></main>;

  if (me.isError) {
    return (
      <main>
        <h1>Open your gullak</h1>
        <form onSubmit={(e) => {
          e.preventDefault();
          login.mutate({ email: e.target.email.value, password: e.target.password.value });
        }}>
          <input name="email" type="email" aria-label="Email" placeholder="Email" required />
          <input name="password" type="password" aria-label="Password" placeholder="Password" minLength={8} required />
          <button disabled={login.isPending}>Log in</button>
          <p role="alert">{login.error?.message}</p>
        </form>
      </main>
    );
  }

  return (
    <>
      {children}
      <main><button onClick={logout}>Log out</button></main>
    </>
  );
}