'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Users,
  Shield,
  Plus,
  UserPlus,
  Trash2,
  Crown,
  X,
  Mail,
  UserMinus,
} from 'lucide-react';
import { useProfile } from '@/hooks/useProfile';
import { StudentPortraitBadge } from '@/components/character/StudentPortraitBadge';
import {
  createStudentGuild,
  deleteStudentGuild,
  fetchGuildsWithMembers,
  GuildWithMembers,
  inviteStudentToGuild,
  fetchMyPendingGuildInvitations,
  respondToGuildInvitation,
  GuildInvitationView,
  kickGuildMember,
  leaveStudentGuild,
  fetchMyGuildJoinRequests,
  fetchMyPendingGuildJoinRequest,
  requestToJoinGuild,
  respondToGuildJoinRequest,
  GuildJoinRequestView,
  MyGuildJoinRequestView,
} from '@/lib/data-service';
import { useRealtimeSubscription } from '@/lib/realtime';

export default function GuildsPage() {
  const { profile } = useProfile();
  const [guilds, setGuilds] = useState<GuildWithMembers[]>([]);
  const [pendingInvitations, setPendingInvitations] = useState<GuildInvitationView[]>([]);
  const [ownerJoinRequests, setOwnerJoinRequests] = useState<GuildJoinRequestView[]>([]);
  const [myJoinRequest, setMyJoinRequest] = useState<MyGuildJoinRequestView | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [inviteGuild, setInviteGuild] = useState<GuildWithMembers | null>(null);
  const [guildName, setGuildName] = useState('');
  const [guildDesc, setGuildDesc] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    if (!profile?.id) return;
    try {
      const [allGuilds, invitations, ownerRequests, myRequest] = await Promise.all([
        fetchGuildsWithMembers(),
        fetchMyPendingGuildInvitations(),
        fetchMyGuildJoinRequests(),
        fetchMyPendingGuildJoinRequest(),
      ]);
      setGuilds(allGuilds);
      setPendingInvitations(invitations);
      setOwnerJoinRequests(ownerRequests);
      setMyJoinRequest(myRequest);
    } catch (err) {
      console.error('Guild hub load error:', err);
    } finally {
      setLoading(false);
    }
  }, [profile?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useRealtimeSubscription(['GUILDS_UPDATED', 'ENROLLMENTS_UPDATED', 'SUBJECTS_UPDATED', 'ALL_DATA_CLEARED'], () => {
    loadData();
  });

  const takenNames = useMemo(
    () => new Set(guilds.map((g) => g.name.trim().toLowerCase())),
    [guilds]
  );

  const duplicateName = guildName.trim().length > 0 && takenNames.has(guildName.trim().toLowerCase());

  const handleCreateGuild = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.id || busy) return;
    if (duplicateName) {
      setMessage('That guild name is already taken. Choose another name.');
      return;
    }

    setBusy(true);
    setMessage('');
    const result = await createStudentGuild({
      name: guildName,
      description: guildDesc,
      created_by: profile.id,
      creator_name: profile.display_name || profile.email.split('@')[0] || 'Guild Leader',
      creator_email: profile.email,
    });
    setMessage(result.message);
    setBusy(false);

    if (result.success) {
      setGuildName('');
      setGuildDesc('');
      setShowCreateModal(false);
      await loadData();
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteGuild || busy) return;
    setBusy(true);
    setMessage('');
    const result = await inviteStudentToGuild(inviteGuild.id, inviteEmail);
    setMessage(result.message);
    setBusy(false);
    if (result.success) {
      setInviteEmail('');
      await loadData();
    }
  };

  const handleInvitationResponse = async (invitationId: string, accept: boolean) => {
    if (busy) return;
    setBusy(true);
    setMessage('');
    const result = await respondToGuildInvitation(invitationId, accept);
    setMessage(result.message);
    setBusy(false);
    if (result.success) await loadData();
  };

  const handleJoinRequest = async (guild: GuildWithMembers) => {
    if (busy) return;
    setBusy(true);
    setMessage('');
    const result = await requestToJoinGuild(guild.id);
    setMessage(result.message);
    setBusy(false);
    if (result.success) await loadData();
  };

  const handleOwnerJoinRequest = async (requestId: string, approve: boolean) => {
    if (busy) return;
    setBusy(true);
    setMessage('');
    const result = await respondToGuildJoinRequest(requestId, approve);
    setMessage(result.message);
    setBusy(false);
    if (result.success) await loadData();
  };

  const handleKick = async (guild: GuildWithMembers, studentId: string, displayName: string) => {
    if (busy) return;
    if (!window.confirm(`Remove ${displayName} from ${guild.name}?`)) return;
    setBusy(true);
    const result = await kickGuildMember(guild.id, studentId);
    setMessage(result.message);
    setBusy(false);
    if (result.success) await loadData();
  };

  const handleLeaveGuild = async (guild: GuildWithMembers) => {
    if (!profile?.id || busy) return;
    if (!window.confirm(`Leave ${guild.name}? You will need a new invitation to rejoin.`)) return;
    setBusy(true);
    setMessage('');
    const result = await leaveStudentGuild(guild.id, profile.id);
    setMessage(result.message);
    setBusy(false);
    if (result.success) await loadData();
  };

  const handleDeleteGuild = async (guild: GuildWithMembers) => {
    if (busy) return;
    if (!window.confirm(`Delete guild “${guild.name}”? This will remove its member list too.`)) return;
    setBusy(true);
    const result = await deleteStudentGuild(guild.id);
    setMessage(result.message);
    setBusy(false);
    if (result.success) await loadData();
  };

  return (
    <div className="flex flex-col gap-6">
      <div
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5"
        style={{
          background: 'linear-gradient(180deg, #2b1c11 0%, #170d07 100%)',
          border: '2px solid #8c5b32',
          boxShadow: 'inset 0 0 0 2px #382314, 0 5px 18px rgba(0,0,0,.55)',
        }}
      >
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-yellow-300 flex items-center gap-2 uppercase" style={{ fontFamily: "'Press Start 2P', monospace" }}>
            <Shield className="w-5 h-5 text-amber-400" /> CITCS Guild Hub
          </h1>
          <p className="text-xs text-amber-200/65 mt-2">Create and manage one guild for your overall Adventure journey.</p>
        </div>
        <button
          type="button"
          onClick={() => { setMessage(''); setShowCreateModal(true); }}
          className="px-4 py-3 bg-gradient-to-b from-yellow-300 to-amber-500 disabled:opacity-40 text-amber-950 font-bold text-[8px] uppercase flex items-center justify-center gap-2 hover:brightness-110"
          style={{ fontFamily: "'Press Start 2P', monospace", boxShadow: '0 4px 0 #78350f, inset 0 1px 0 #fef08a' }}
        >
          <Plus className="w-4 h-4" /> Create Guild
        </button>
      </div>

      {message && (
        <div className="px-4 py-3 text-xs text-yellow-100 bg-amber-950/80 border-2 border-amber-700/60">
          {message}
        </div>
      )}

      {pendingInvitations.length > 0 && (
        <section className="p-5 bg-[#20130b] border-2 border-amber-700/70">
          <div className="flex items-center justify-between gap-3 mb-3">
            <h2 className="text-xs text-yellow-300 uppercase" style={{ fontFamily: "'Press Start 2P', monospace" }}>
              Guild Invitations
            </h2>
            <span className="text-[10px] text-amber-200">{pendingInvitations.length} pending</span>
          </div>
          <div className="flex flex-col gap-3">
            {pendingInvitations.map((invitation) => (
              <div key={invitation.id} className="p-3 bg-[#0d151b] border border-[#42647f] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-sky-100">{invitation.guild_name}</p>
                  <p className="text-[10px] text-sky-300/70 mt-1">
                    Overall Adventure · Invited by {invitation.inviter_name}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleInvitationResponse(invitation.id, false)}
                    className="px-3 py-2 text-[9px] text-rose-200 bg-rose-950/50 border border-rose-700/60 disabled:opacity-40"
                  >
                    Decline
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleInvitationResponse(invitation.id, true)}
                    className="px-3 py-2 text-[9px] text-amber-950 bg-gradient-to-b from-yellow-300 to-amber-500 disabled:opacity-40"
                  >
                    Accept
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {ownerJoinRequests.length > 0 && (
        <section className="p-5 bg-[#101c24] border-2 border-sky-700/70">
          <div className="flex items-center justify-between gap-3 mb-3">
            <h2 className="text-xs text-sky-200 uppercase" style={{ fontFamily: "'Press Start 2P', monospace" }}>
              Join Requests To Review
            </h2>
            <span className="text-[10px] text-sky-200">{ownerJoinRequests.length} pending</span>
          </div>
          <div className="flex flex-col gap-3">
            {ownerJoinRequests.map((request) => (
              <div key={request.request_id} className="p-3 bg-[#0b141b] border border-[#42647f] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-sky-100">{request.student_name}</p>
                  <p className="text-[10px] text-sky-300/70 mt-1">{request.student_email} · wants to join {request.guild_name}</p>
                  <p className="text-[9px] text-sky-300/50 mt-1">Requested {new Date(request.created_at).toLocaleDateString()}</p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button type="button" disabled={busy} onClick={() => handleOwnerJoinRequest(request.request_id, false)} className="px-3 py-2 text-[9px] text-rose-200 bg-rose-950/50 border border-rose-700/60 disabled:opacity-40">Reject</button>
                  <button type="button" disabled={busy} onClick={() => handleOwnerJoinRequest(request.request_id, true)} className="px-3 py-2 text-[9px] text-amber-950 bg-gradient-to-b from-yellow-300 to-amber-500 disabled:opacity-40">Approve</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {loading ? (
        <div className="p-10 text-center text-xs text-amber-300">Loading guild registry...</div>
      ) : guilds.length > 0 ? (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          {guilds.map((guild) => {
            const isLeader = guild.created_by === profile?.id;
            const members = guild.members || [];
            const memberCount = guild.member_count ?? members.length;
            const isMember = members.some((member) => member.student_id === profile?.id);

            return (
              <div
                key={guild.id}
                className="p-5 flex flex-col gap-4"
                style={{
                  background: 'linear-gradient(180deg, #1c2934 0%, #0f1820 100%)',
                  border: '2px solid #42647f',
                  boxShadow: 'inset 0 0 0 2px #223747, 0 8px 20px rgba(0,0,0,.55)',
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-11 h-11 shrink-0 flex items-center justify-center bg-[#2b1c11] border-2 border-amber-600/70">
                      <Shield className="w-5 h-5 text-yellow-300" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-sm font-bold text-yellow-200 break-words">{guild.name}</h2>
                        {isLeader && (
                          <span className="text-[7px] px-2 py-1 text-yellow-300 bg-amber-950 border border-amber-600/50" style={{ fontFamily: "'Press Start 2P', monospace" }}>
                            LEADER
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] text-sky-300 mt-1 uppercase" style={{ fontFamily: "'Press Start 2P', monospace" }}>
                        OVERALL ADVENTURE · {memberCount}/{guild.max_members} MEMBERS
                      </p>
                    </div>
                  </div>

                  {isLeader && (
                    <button
                      type="button"
                      onClick={() => handleDeleteGuild(guild)}
                      className="p-2 text-rose-300 bg-rose-950/40 border border-rose-700/60 hover:bg-rose-900/60"
                      title="Delete guild"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                  {!isLeader && isMember && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleLeaveGuild(guild)}
                      className="px-3 py-2 text-[8px] text-rose-200 bg-rose-950/40 border border-rose-700/60 hover:bg-rose-900/60 disabled:opacity-40 flex items-center gap-1.5"
                      title="Leave guild"
                    >
                      <UserMinus className="w-4 h-4" /> LEAVE GUILD
                    </button>
                  )}
                  {!isLeader && !isMember && (
                    <button
                      type="button"
                      disabled={busy || Boolean(myJoinRequest) || guild.member_count >= guild.max_members || guilds.some((item) => item.members.some((member) => member.student_id === profile?.id) || item.created_by === profile?.id)}
                      onClick={() => handleJoinRequest(guild)}
                      className="px-3 py-2 text-[8px] text-amber-950 bg-gradient-to-b from-yellow-300 to-amber-500 border border-amber-600/60 disabled:opacity-40 flex items-center gap-1.5"
                      title={myJoinRequest?.guild_id === guild.id ? 'Join request pending owner approval' : 'Request to join this guild'}
                    >
                      <UserPlus className="w-4 h-4" />
                      {myJoinRequest?.guild_id === guild.id ? 'REQUEST PENDING' : 'JOIN GUILD'}
                    </button>
                  )}
                </div>

                <p className="text-xs text-sky-100/65 leading-relaxed">{guild.description || 'Collaborative CITCS study guild.'}</p>
                {myJoinRequest?.guild_id === guild.id && (
                  <p className="text-[10px] text-amber-300">Your join request is pending approval from the guild owner.</p>
                )}

                <div className="flex items-center justify-between border-t border-[#37536b] pt-3">
                  <span className="text-[8px] text-sky-300 uppercase" style={{ fontFamily: "'Press Start 2P', monospace" }}>Party Roster</span>
                  {isLeader && (
                    <button
                      type="button"
                      disabled={memberCount >= guild.max_members}
                      onClick={() => { setInviteGuild(guild); setInviteEmail(''); setMessage(''); }}
                      className="px-3 py-2 text-[7px] text-yellow-200 bg-[#3d2415] border border-amber-600/60 disabled:opacity-40 flex items-center gap-1.5 hover:bg-[#55311a]"
                      style={{ fontFamily: "'Press Start 2P', monospace" }}
                    >
                      <UserPlus className="w-3.5 h-3.5" /> {memberCount >= guild.max_members ? 'FULL' : 'INVITE'}
                    </button>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  {members.length > 0 ? members.map((member) => (
                    <div key={member.student_id} className="flex items-center justify-between gap-3 p-3 bg-[#0b141b] border border-[#2c465b]">
                      <div className="flex items-center gap-3 min-w-0">
                        <StudentPortraitBadge
                          avatarUrl={member.student_id === profile?.id ? profile?.avatar_url : (member as any).avatar_url}
                          seedKey={String(member.student_id || member.display_name)}
                          sizeClass="w-9 h-9"
                          borderClass={member.is_leader ? 'border-2 border-yellow-400' : 'border border-[#527a9e]'}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-sky-100 truncate">{member.display_name}</span>
                            {member.is_leader && <Crown className="w-3.5 h-3.5 text-yellow-300 shrink-0" />}
                          </div>
                          <p className="text-[10px] text-sky-300/50 truncate">{member.email}</p>
                        </div>
                      </div>

                      {isLeader && !member.is_leader && (
                        <button
                          type="button"
                          onClick={() => handleKick(guild, member.student_id, member.display_name)}
                          className="p-2 text-rose-300 hover:text-rose-100 hover:bg-rose-950/50 border border-transparent hover:border-rose-800"
                          title="Kick member"
                        >
                          <UserMinus className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )) : (
                    <div className="p-4 text-center text-xs text-sky-300/50 bg-[#0b141b] border border-dashed border-[#2c465b]">
                      Member directory will appear here after the V4 database migration is applied.
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-12 text-center bg-[#15100b] border-2 border-dashed border-[#5a381f]">
          <Users className="w-12 h-12 text-amber-500/40 mx-auto mb-3" />
          <h3 className="text-xs text-yellow-300 uppercase" style={{ fontFamily: "'Press Start 2P', monospace" }}>No Guilds Yet</h3>
          <p className="text-xs text-amber-200/60 mt-3">Create the first guild under CP1, DS, or DBM.</p>
        </div>
      )}

      {showCreateModal && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-lg p-5" style={{ background: '#20130b', border: '3px solid #8c5b32', boxShadow: 'inset 0 0 0 2px #3a2211, 0 14px 40px #000' }}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xs text-yellow-300 uppercase" style={{ fontFamily: "'Press Start 2P', monospace" }}>Create Guild</h2>
              <button onClick={() => setShowCreateModal(false)} className="text-amber-300 hover:text-white"><X className="w-5 h-5" /></button>
            </div>

            <form onSubmit={handleCreateGuild} className="flex flex-col gap-4">
              <label className="flex flex-col gap-2 text-xs text-amber-200">
                Guild Name
                <input
                  value={guildName}
                  onChange={(e) => setGuildName(e.target.value)}
                  maxLength={40}
                  required
                  className="px-3 py-3 bg-[#0d151b] border-2 border-[#42647f] text-sky-100 outline-none focus:border-yellow-400"
                  placeholder="e.g. Recursive Knights"
                />
                {duplicateName && <span className="text-[10px] text-rose-300">This guild name is already taken.</span>}
              </label>



              <label className="flex flex-col gap-2 text-xs text-amber-200">
                Description / Motto
                <textarea
                  value={guildDesc}
                  onChange={(e) => setGuildDesc(e.target.value)}
                  rows={3}
                  maxLength={180}
                  className="px-3 py-3 bg-[#0d151b] border-2 border-[#42647f] text-sky-100 outline-none resize-none"
                  placeholder="What is your guild about?"
                />
              </label>

              <button
                type="submit"
                disabled={busy || duplicateName}
                className="py-3 bg-gradient-to-b from-yellow-300 to-amber-500 disabled:opacity-40 text-amber-950 text-[8px] font-bold uppercase"
                style={{ fontFamily: "'Press Start 2P', monospace", boxShadow: '0 4px 0 #78350f' }}
              >
                {busy ? 'Creating...' : 'Create Guild'}
              </button>
            </form>
          </div>
        </div>
      )}

      {inviteGuild && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md p-5" style={{ background: '#101c24', border: '3px solid #527a9e', boxShadow: 'inset 0 0 0 2px #223747, 0 14px 40px #000' }}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-xs text-yellow-300 uppercase" style={{ fontFamily: "'Press Start 2P', monospace" }}>Invite Member</h2>
                <p className="text-xs text-sky-300/60 mt-2">{inviteGuild.name}</p>
              </div>
              <button onClick={() => setInviteGuild(null)} className="text-sky-300 hover:text-white"><X className="w-5 h-5" /></button>
            </div>

            <form onSubmit={handleInvite} className="flex flex-col gap-3">
              <div className="relative">
                <Mail className="w-4 h-4 text-sky-400 absolute left-3 top-3.5" />
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  required
                  placeholder="student@plmun.edu.ph"
                  className="w-full pl-10 pr-3 py-3 bg-[#081119] border-2 border-[#42647f] text-sky-100 outline-none focus:border-yellow-400"
                />
              </div>
              <p className="text-[10px] text-sky-300/55">The student will join your overall Adventure guild after accepting.</p>
              {message && <div className="p-2 text-xs text-yellow-200 bg-amber-950/50 border border-amber-700/50">{message}</div>}
              <button
                type="submit"
                disabled={busy}
                className="py-3 bg-gradient-to-b from-yellow-300 to-amber-500 disabled:opacity-40 text-amber-950 text-[8px] font-bold uppercase"
                style={{ fontFamily: "'Press Start 2P', monospace", boxShadow: '0 4px 0 #78350f' }}
              >
                {busy ? 'Sending...' : 'Send Invitation'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
