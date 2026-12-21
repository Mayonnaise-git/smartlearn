'use client';

import React from 'react';
import { StudentMonitoringDashboard } from '@/components/ai/StudentMonitoringDashboard';

export default function ProfessorMonitoringPage() {
  return <StudentMonitoringDashboard portalRole="professor" />;
}
