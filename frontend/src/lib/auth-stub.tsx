/**
 * Auth stub — Clerk has been removed (public demo, no sign-in gate).
 *
 * These no-op replacements keep the few legacy screens that referenced Clerk
 * compiling and running without an auth provider. Nothing here authenticates;
 * `isSignedIn` is always false and `getToken` returns null. Imports that used to
 * come from '@clerk/clerk-react' now point here.
 */
import React from 'react';

const DUMMY_USER = {
  id: 'public-demo',
  fullName: null as string | null,
  firstName: null as string | null,
  username: null as string | null,
  imageUrl: null as string | null,
  primaryEmailAddress: null as { emailAddress?: string } | null,
  publicMetadata: {} as Record<string, unknown>,
};

export function useUser() {
  return { user: DUMMY_USER, isLoaded: true, isSignedIn: false };
}

export function useAuth() {
  return { getToken: async () => null, isSignedIn: false, userId: null };
}

export function useClerk() {
  return { openSignIn: () => {}, signOut: async () => {} };
}

/** Content gated to signed-in users is hidden in the public demo. */
export const SignedIn: React.FC<{ children?: React.ReactNode }> = () => null;

/** Signed-out content always shows in the public demo. */
export const SignedOut: React.FC<{ children?: React.ReactNode }> = ({ children }) => <>{children}</>;

export const RedirectToSignIn: React.FC = () => null;

export const UserButton: React.FC<any> = () => null;

export const SignOutButton: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <span role="button" onClick={() => { window.location.href = '/'; }} style={{ cursor: 'pointer' }}>{children}</span>
);
