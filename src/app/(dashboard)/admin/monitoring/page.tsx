'use client';

import React from 'react';
import { StudentMonitoringDashboard } from '@/components/ai/StudentMonitoringDashboard';

export default function AdminMonitoringPage() {
  return <StudentMonitoringDashboard portalRole="admin" />;
}
