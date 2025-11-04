import { useSession } from 'next-auth/react';
import { useEffect, useState } from 'react';

interface User {
  id: string;
  email: string;
  username: string;
  firstName: string;
  lastName: string;
  role: string;
  creditBalance?: number;
  subscriptionTier?: string;
}

export function useAuth() {
  const { data: session, status } = useSession();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (status === 'loading') {
      setLoading(true);
      return;
    }

    if (status === 'authenticated' && session?.user) {
      // Map session user to our User interface
      setUser({
        id: session.user.id as string,
        email: session.user.email as string,
        username: (session.user as any).username || session.user.email?.split('@')[0] || '',
        firstName: (session.user as any).firstName || session.user.name?.split(' ')[0] || '',
        lastName: (session.user as any).lastName || session.user.name?.split(' ').slice(1).join(' ') || '',
        role: (session.user as any).role || 'user',
        creditBalance: (session.user as any).creditBalance || 0,
        subscriptionTier: (session.user as any).subscriptionTier || 'starter',
      });
    } else {
      setUser(null);
    }

    setLoading(false);
  }, [session, status]);

  return {
    user,
    loading,
    isAuthenticated: !!user,
  };
}