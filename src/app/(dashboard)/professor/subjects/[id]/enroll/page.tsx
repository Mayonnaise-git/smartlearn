'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Users, UserPlus, ArrowLeft, Search, Trash2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Profile, Subject } from '@/types';
import {
  fetchAllUsers,
  fetchAllSubjects,
  fetchEnrolledStudentIdsForSubject,
  enrollStudentInSubject,
  dropStudentSubject,
} from '@/lib/data-service';
import { useRealtimeSubscription } from '@/lib/realtime';

export default function EnrollmentManagerPage() {
  const params = useParams();
  const subjectCode = (params?.id as string)?.toUpperCase() || 'CP1';

  const [registeredStudents, setRegisteredStudents] = useState<Profile[]>([]);
  const [enrolledStudentIds, setEnrolledStudentIds] = useState<Set<string>>(new Set());
  const [subject, setSubject] = useState<Subject | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [busyStudentIds, setBusyStudentIds] = useState<Set<string>>(new Set());

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMessage('');

    try {
      const [users, subjects] = await Promise.all([
        fetchAllUsers(),
        fetchAllSubjects(),
      ]);

      const students = users.filter((user) => user.role === 'student');
      setRegisteredStudents(students);

      const matchedSubject = subjects.find(
        (item) =>
          item.id === subjectCode ||
          item.code?.toUpperCase() === subjectCode
      );

      if (!matchedSubject) {
        setSubject(null);
        setEnrolledStudentIds(new Set());
        setErrorMessage(
          `Subject "${subjectCode}" was not found. Check that this subject exists in Supabase.`
        );
        return;
      }

      setSubject(matchedSubject);

      // Read the real enrollment records from Supabase (or local simulation mode).
      const enrolledIds = await fetchEnrolledStudentIdsForSubject(matchedSubject.id);
      setEnrolledStudentIds(new Set(enrolledIds));
    } catch (err) {
      console.error('Error loading enrollment manager:', err);
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to load students and enrollments.'
      );
    } finally {
      setLoading(false);
    }
  }, [subjectCode]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useRealtimeSubscription(
    ['USERS_UPDATED', 'ENROLLMENTS_UPDATED', 'SUBJECTS_UPDATED', 'ALL_DATA_CLEARED'],
    () => {
      void loadData();
    }
  );

  const handleToggleEnroll = async (studentId: string) => {
    if (!subject) {
      setErrorMessage('The subject could not be loaded. Refresh the page and try again.');
      return;
    }

    const isCurrentlyEnrolled = enrolledStudentIds.has(studentId);

    setErrorMessage('');
    setBusyStudentIds((previous) => new Set(previous).add(studentId));

    try {
      const result = isCurrentlyEnrolled
        ? await dropStudentSubject(studentId, subject.id)
        : await enrollStudentInSubject(studentId, subject);

      if (!result.success) {
        setErrorMessage(result.message);
        return;
      }

      setEnrolledStudentIds((previous) => {
        const next = new Set(previous);
        if (isCurrentlyEnrolled) {
          next.delete(studentId);
        } else {
          next.add(studentId);
        }
        return next;
      });
    } catch (err) {
      console.error('Error updating student enrollment:', err);
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to update this student enrollment.'
      );
    } finally {
      setBusyStudentIds((previous) => {
        const next = new Set(previous);
        next.delete(studentId);
        return next;
      });
    }
  };

  const filteredStudents = registeredStudents.filter((student) =>
    (student.display_name || student.email || '')
      .toLowerCase()
      .includes(search.toLowerCase())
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 pixel-page-banner bg-gradient-to-r from-[#0d2a1f] to-[#081a13] border border-emerald-500/30">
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
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search registered students by name or email..."
              className="w-full pl-9 pr-3 py-2 bg-[#051811] border border-emerald-900/80 rounded-xl text-xs text-emerald-100 placeholder:text-emerald-700 focus:outline-none focus:border-emerald-400"
            />
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/30 bg-rose-950/30 px-4 py-3 text-xs text-rose-200"
          >
            {errorMessage}
          </div>
        )}

        {loading ? (
          <div className="p-8 text-center text-xs text-emerald-400">
            Loading student directory...
          </div>
        ) : filteredStudents.length > 0 ? (
          <div className="flex flex-col gap-3">
            {filteredStudents.map((student) => {
              const isEnrolled = enrolledStudentIds.has(student.id);
              const isBusy = busyStudentIds.has(student.id);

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
                      {(student.display_name || student.email || 'ST')
                        .substring(0, 2)
                        .toUpperCase()}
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
                    onClick={() => void handleToggleEnroll(student.id)}
                    disabled={!subject || isBusy}
                    className="text-xs"
                  >
                    {isBusy ? (
                      <span>Saving...</span>
                    ) : isEnrolled ? (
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
