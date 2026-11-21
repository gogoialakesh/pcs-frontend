'use client';

import React from 'react';
import StudentLayout from './StudentLayout';
import AdminLayout from './AdminLayout';
import TeacherLayout from './TeacherLayout';

interface DashboardLayoutProps {
  children: React.ReactNode;
  role?: 'STUDENT' | 'ADMIN' | 'TEACHER';
}

export default function DashboardLayout({ children, role = 'STUDENT' }: DashboardLayoutProps) {
  if (role === 'ADMIN') {
    return <AdminLayout>{children}</AdminLayout>;
  }
  if (role === 'TEACHER') {
    return <TeacherLayout>{children}</TeacherLayout>;
  }
  return <StudentLayout>{children}</StudentLayout>;
}
