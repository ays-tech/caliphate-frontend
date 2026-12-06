'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import AccountSettings from '@/components/account/AccountSettings';

// Account settings for every signed-in user (readers, scholars and admins)
export default function AccountPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.push('/auth/login');
  }, [loading, user]);

  if (loading || !user) return null;

  return (
    <div className="px-4 py-8 sm:py-10 flex justify-center">
      <div className="w-full max-w-xl">
        <AccountSettings />
      </div>
    </div>
  );
}
