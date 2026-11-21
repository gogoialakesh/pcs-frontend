import api, { storeAuthTokens, clearAuthTokens } from './api';

export interface LoginCredentials {
  email: string;
  password: string;
  deviceId?: string;
  deviceName?: string;
  deviceType?: string;
  /** Registered device to sign out when the device limit is reached. */
  replaceDeviceId?: string;
}

export interface RegisterData {
  email: string;
  phone: string;
  password: string;
  firstName: string;
  lastName: string;
  targetExam?: string;
  deviceId?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  role: 'ADMIN' | 'TEACHER' | 'STUDENT' | 'STAFF';
  studentProfile?: {
    firstName: string;
    lastName: string;
    displayName: string;
    avatarUrl?: string;
  };
  teacherProfile?: {
    firstName: string;
    lastName: string;
    displayName: string;
  };
}

export async function login(credentials: LoginCredentials): Promise<{ user: AuthUser }> {
  const res = await api.post('/auth/login', credentials);
  const { user, accessToken, refreshToken } = res.data.data;
  storeAuthTokens(accessToken, refreshToken);
  return { user };
}

/** Creates the account. No session yet: the email address must be verified before signing in. */
export async function register(data: RegisterData): Promise<{ email: string }> {
  const res = await api.post('/auth/register', data);
  return { email: res.data.data.email };
}

export async function verifyEmail(token: string): Promise<void> {
  await api.post('/auth/verify-email', { token });
}

export async function resendVerification(email: string): Promise<void> {
  await api.post('/auth/resend-verification', { email });
}

export async function logout(refreshToken?: string): Promise<void> {
  try {
    await api.post('/auth/logout', { refreshToken });
  } catch {
    // Ignore errors on logout — clear tokens regardless
  }
  clearAuthTokens();
}

export async function getMe(): Promise<AuthUser> {
  const res = await api.get('/auth/me');
  return res.data.data;
}

export async function forgotPassword(email: string): Promise<void> {
  await api.post('/auth/forgot-password', { email });
}

export async function resetPassword(token: string, newPassword: string): Promise<void> {
  await api.post('/auth/reset-password', { token, newPassword });
}

export function getRoleHomepage(role: string): string {
  switch (role) {
    case 'ADMIN':
    case 'STAFF':
      return '/dashboard/admin';
    case 'TEACHER':
      return '/dashboard/teacher';
    case 'STUDENT':
    default:
      return '/dashboard/student';
  }
}
