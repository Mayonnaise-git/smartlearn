'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Users, UserPlus, ArrowLeft, Search, Trash2, CheckCircle2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Profile } from '@/types';
import { fetchAllUsers } from '@/lib/data-service';
import { useRealtimeSubscription, broadcastRealtimeEvent } from '@/lib/realtime';

export default function EnrollmentManagerPage() {
  const params = useParams();
  const subjectCode = (params?.id as string)?.toUpperCase() || 'CP1';

  const [registeredStudents, setRegisteredStudents] = useState<Profile[]>([]);
  const [enrolledStudentIds, setEnrolledStudentIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadData = useCallback(async () => {
    try {
      const users = await fetchAllUsers();
      const students = users.filter((u) => u.role === 'student');
      setRegisteredStudents(students);

      // Load enrolled student IDs for this subject from localStorage
      if (typeof window !== 'undefined') {
        const key = `smartlearn_enrolled_${subjectCode.toLowerCase()}`;
        const raw = localStorage.getItem(key);
        if (raw) {
          try {
            setEnrolledStudentIds(new Set(JSON.parse(raw)));
          } catch {
            // ignore
          }
        }
      }
    } catch (err) {
      console.error('Error fetching students:', err);
    } finally {
      setLoading(false);
    }
  }, [subjectCode]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useRealtimeSubscription(['USERS_UPDATED', 'ALL_DATA_CLEARED'], () => {
    loadData();
  });

  const handleToggleEnroll = (studentId: string) => {
    setEnrolledStudentIds((prev) => {
      const next = new Set(prev);
      if (next.has(studentId)) {
        next.delete(studentId);
      } else {
        next.add(studentId);
      }

      if (typeof window !== 'undefined') {
        const key = `smartlearn_enrolled_${subjectCode.toLowerCase()}`;
        localStorage.setItem(key, JSON.stringify(Array.from(next)));
      }

      broadcastRealtimeEvent('USERS_UPDATED');
      return next;
    });
  };

  const filteredStudents = registeredStudents.filter((s) =>
    (s.display_name || s.email).toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto">
      <div>
        <Link
          href={`/professor/subjects/${subjectCode.toLowerCase()}`}
          className="inline-flex items-center gap-1.5 text-xs text-emerald-400 hover:text-lime-300 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to {subjectCode} Hub
        </Link>
      </div>

      {/* Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-2xl bg-gradient-to-r from-[#0d2a1f] to-[#081a13] border border-emerald-500/30">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5">
            <Users className="w-7 h-7 text-emerald-400" />
            {subjectCode} Enrollment Manager
          </h1>
          <p className="text-xs sm:text-sm text-emerald-400/80 mt-1">
            Enroll registered PLMun CITCS students into {subjectCode} to grant quest access.
          </p>
        </div>

        <Badge variant="gold" size="md">
          {enrolledStudentIds.size} Enrolled
        </Badge>
      </div>

      {/* Search & Roster */}
      <Card glow className="p-6 flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-emerald-900/60 pb-4">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-emerald-500 absolute left-3 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search registered students by name or email..."
              className="w-full pl-9 pr-3 py-2 bg-[#051811] border border-emerald-900/80 rounded-xl text-xs text-emerald-100 placeholder:text-emerald-700 focus:outline-none focus:border-emerald-400"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-emerald-400">Loading student directory...</div>
        ) : filteredStudents.length > 0 ? (
          <div className="flex flex-col gap-3">
            {filteredStudents.map((student) => {
              const isEnrolled = enrolledStudentIds.has(student.id);

              return (
                <div
                  key={student.id}
                  className={`flex items-center justify-between p-4 rounded-xl transition-all ${
                    isEnrolled
                      ? 'bg-emerald-950/60 border border-emerald-500/40'
                      : 'bg-[#061710] border border-emerald-950 hover:border-emerald-800'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-emerald-900/60 border border-emerald-500/30 flex items-center justify-center font-bold text-xs text-emerald-200">
                      {(student.display_name || student.email).substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">
                          {student.display_name || 'Student'}
                        </span>
                        {isEnrolled && <Badge variant="emerald">Enrolled</Badge>}
                      </div>
                      <p className="text-xs text-emerald-400/60">{student.email}</p>
                    </div>
                  </div>

                  <Button
                    size="sm"
                    variant={isEnrolled ? 'outline' : 'fairy'}
                    onClick={() => handleToggleEnroll(student.id)}
                    className="text-xs"
                  >
                    {isEnrolled ? (
                      <span className="text-rose-300 hover:text-rose-200 flex items-center gap-1">
                        <Trash2 className="w-3.5 h-3.5" /> Drop
                      </span>
                    ) : (
                      <span className="flex items-center gap-1">
                        <UserPlus className="w-3.5 h-3.5" /> Enroll Student
                      </span>
                    )}
                  </Button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-12 text-center text-xs text-emerald-400/70 flex flex-col items-center gap-2">
            <Users className="w-10 h-10 text-emerald-600/50" />
            <p>No registered students found in directory.</p>
          </div>
        )}
      </Card>
    </div>
  );
}
