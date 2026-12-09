import React, { useEffect, useState } from 'react';
import { ExternalLink, LogOut, ShieldAlert } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { api, extractErrorMessage } from '../../utils/api';
import { formatEventDate, STATUS_BADGE_MAP } from '../../utils/formatters';
import type { EventStatus } from '../../types';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Switch } from '../../components/ui/switch';
import { Textarea } from '../../components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';

export const AdminDashboardPage: React.FC = () => {
  const { admin, logoutAdmin } = useAuth();
  const navigate = useNavigate();

  const [overview, setOverview] = useState<any>(null);
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [takedownTarget, setTakedownTarget] = useState<any>(null);
  const [takedownReason, setTakedownReason] = useState('');
  const [moderating, setModerating] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [ovRes, orgRes, evRes] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/organizations'),
        api.get('/admin/events'),
      ]);
      setOverview(ovRes.data.data);
      setOrganizations(orgRes.data.data.organizations || []);
      setEvents(evRes.data.data.events || []);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load admin console'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleToggleOrg = async (orgId: number, nextActive: boolean) => {
    try {
      await api.patch(`/admin/organizations/${orgId}/status`, { is_active: nextActive });
      toast.success(`Organization ${nextActive ? 'activated' : 'deactivated'}`);
      loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update organization'));
    }
  };

  const handleModerateEvent = async (
    eventId: number,
    action: 'takedown' | 'restore',
    reason = ''
  ) => {
    setModerating(true);
    try {
      await api.patch(`/admin/events/${eventId}/moderate`, { action, reason });
      toast.success(action === 'takedown' ? 'Event taken down' : 'Event restored');
      setTakedownTarget(null);
      setTakedownReason('');
      loadAll();
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Moderation failed'));
    } finally {
      setModerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-slate-900 text-white px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-sm">
            AD
          </div>
          <div>
            <div className="font-semibold text-sm">EventDesk Admin Panel</div>
            <div className="text-[11px] text-slate-400">{admin?.email}</div>
          </div>
        </div>
        <Button
          size="sm"
          variant="outline"
          className="text-slate-900"
          onClick={() => {
            logoutAdmin();
            navigate('/admin/login');
          }}
        >
          <LogOut size={13} />
          <span>Sign out</span>
        </Button>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Platform Overview</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Monitor all organizations, published events, total registrations, and moderation reports.
          </p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-5">
              <div className="text-xs font-medium text-slate-500">Organizations</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {overview?.totalOrganizations || 0}{' '}
                <span className="text-xs font-normal text-slate-400">
                  ({overview?.activeOrganizations || 0} active)
                </span>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="text-xs font-medium text-slate-500">Total Events</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {overview?.totalEvents || 0}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="text-xs font-medium text-slate-500">Total Registrations</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {overview?.totalRegistrations || 0}
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <div className="text-xs font-medium text-slate-500">Flagged Events</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {overview?.reportedEvents || 0}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardContent className="p-5">
            <Tabs defaultValue="orgs">
              <TabsList>
                <TabsTrigger value="orgs">Organizations ({organizations.length})</TabsTrigger>
                <TabsTrigger value="events">All Events ({events.length})</TabsTrigger>
              </TabsList>

              <TabsContent value="orgs">
                {loading ? (
                  <div className="py-10 text-center text-sm text-slate-500">Loading...</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="py-3 pr-4">Organization</th>
                          <th className="py-3 pr-4">Events</th>
                          <th className="py-3 pr-4">Registrations</th>
                          <th className="py-3 pr-4">Status</th>
                          <th className="py-3 text-right">Toggle Access</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {organizations.map((org) => (
                          <tr key={org.id}>
                            <td className="py-3 pr-4">
                              <div className="font-semibold text-slate-900">{org.name}</div>
                              <div className="text-xs text-slate-500">
                                {org.email} · {org.phone}
                              </div>
                            </td>
                            <td className="py-3 pr-4">{org.events_count}</td>
                            <td className="py-3 pr-4">{org.registrations_count}</td>
                            <td className="py-3 pr-4">
                              <Badge variant={org.is_active ? 'green' : 'red'}>
                                {org.is_active ? 'Active' : 'Deactivated'}
                              </Badge>
                            </td>
                            <td className="py-3 text-right">
                              <Switch
                                checked={Boolean(org.is_active)}
                                onCheckedChange={(checked) => handleToggleOrg(org.id, checked)}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="events">
                {loading ? (
                  <div className="py-10 text-center text-sm text-slate-500">Loading...</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="py-3 pr-4">Event</th>
                          <th className="py-3 pr-4">Registrations</th>
                          <th className="py-3 pr-4">Reports</th>
                          <th className="py-3 pr-4">Status</th>
                          <th className="py-3 text-right">Moderation</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {events.map((ev) => {
                          const badge = STATUS_BADGE_MAP[ev.status as EventStatus] || {
                            label: ev.status,
                            variant: 'default' as const,
                          };
                          return (
                            <tr key={ev.id}>
                              <td className="py-3 pr-4">
                                <div className="font-semibold text-slate-900">{ev.title}</div>
                                <div className="text-xs text-slate-500">
                                  By {ev.organization_name} · {formatEventDate(ev.event_date)}
                                </div>
                                {ev.takedown_reason && (
                                  <div className="text-xs text-red-600 mt-1">
                                    Reason: {ev.takedown_reason}
                                  </div>
                                )}
                              </td>
                              <td className="py-3 pr-4">
                                {ev.total_registrations} / {ev.max_capacity}
                              </td>
                              <td className="py-3 pr-4">
                                {ev.reports_count > 0 ? (
                                  <Badge variant="red">{ev.reports_count} report(s)</Badge>
                                ) : (
                                  <Badge>0</Badge>
                                )}
                              </td>
                              <td className="py-3 pr-4">
                                <Badge variant={badge.variant}>{badge.label}</Badge>
                              </td>
                              <td className="py-3 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-2">
                                  {ev.status === 'published' && (
                                    <Link to={`/event/${ev.slug}`} target="_blank">
                                      <Button variant="outline" size="icon" className="h-8 w-8">
                                        <ExternalLink size={12} />
                                      </Button>
                                    </Link>
                                  )}
                                  {ev.status !== 'taken_down' ? (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="text-red-600"
                                      onClick={() => {
                                        setTakedownTarget(ev);
                                        setTakedownReason('');
                                      }}
                                    >
                                      <ShieldAlert size={13} />
                                      <span>Take Down</span>
                                    </Button>
                                  ) : (
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      onClick={() => handleModerateEvent(ev.id, 'restore')}
                                    >
                                      Restore
                                    </Button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </main>

      <Dialog
        open={Boolean(takedownTarget)}
        onOpenChange={(open) => !open && setTakedownTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Take Down Event: {takedownTarget?.title || ''}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-slate-600 mb-3">
            Provide a reason for taking down this event. The organizer will see this note and the
            public page will be disabled.
          </p>
          <Textarea
            rows={3}
            value={takedownReason}
            onChange={(e) => setTakedownReason(e.target.value)}
            placeholder="e.g. Reported as spam or misleading information"
          />
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="outline" onClick={() => setTakedownTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={moderating}
              onClick={() => handleModerateEvent(takedownTarget.id, 'takedown', takedownReason)}
            >
              {moderating ? 'Processing...' : 'Take Down Event'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
