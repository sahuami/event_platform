import React, { useEffect, useState } from 'react';
import { CalendarDays, ExternalLink, Plus, TicketCheck, Users } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { api, extractErrorMessage } from '../../utils/api';
import { formatDateTime, formatEventDate, formatTime12h, STATUS_BADGE_MAP } from '../../utils/formatters';
import type { EventStatus } from '../../types';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Alert } from '../../components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';

interface OverviewEvent {
  id: number;
  title: string;
  slug: string;
  category: string;
  event_mode: 'online' | 'offline';
  event_date: string;
  start_time: string;
  venue_name: string | null;
  max_capacity: number;
  status: EventStatus;
  total_registrations: number;
}

interface RecentRegistration {
  id: number;
  registration_code: string;
  participant_name: string;
  participant_email: string;
  created_at: string;
  event_id: number;
  event_title: string;
  ticket_name: string;
}

interface DashboardOverview {
  stats: {
    totalEvents: number;
    activeEvents: number;
    totalRegistrations: number;
  };
  upcomingEvents: OverviewEvent[];
  pastEvents: OverviewEvent[];
  recentRegistrations: RecentRegistration[];
}

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get('/dashboard/overview')
      .then((res) => setData(res.data.data))
      .catch((err) => setError(extractErrorMessage(err, 'Failed to load dashboard')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6 space-y-3">
          <div className="h-6 w-48 bg-slate-200 rounded animate-pulse" />
          <div className="h-24 w-full bg-slate-100 rounded animate-pulse" />
          <div className="h-40 w-full bg-slate-100 rounded animate-pulse" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return <Alert variant="error" description={error} />;
  }

  const renderEventsTable = (rows: OverviewEvent[], emptyText: string) => {
    if (rows.length === 0) {
      return (
        <div className="text-center py-10 text-slate-500 text-sm space-y-3">
          <div>{emptyText}</div>
          <Button size="sm" onClick={() => navigate('/dashboard/events/new')}>
            Create your first event
          </Button>
        </div>
      );
    }

    return (
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="py-3 pr-4">Event</th>
              <th className="py-3 pr-4">Date &amp; Time</th>
              <th className="py-3 pr-4">Registrations</th>
              <th className="py-3 pr-4">Status</th>
              <th className="py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((ev) => {
              const badge = STATUS_BADGE_MAP[ev.status] || {
                label: ev.status,
                variant: 'default' as const,
              };
              return (
                <tr key={ev.id} className="hover:bg-slate-50/70">
                  <td className="py-3 pr-4">
                    <Link
                      to={`/dashboard/events/${ev.id}`}
                      className="font-semibold text-slate-900 hover:text-blue-600"
                    >
                      {ev.title}
                    </Link>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {ev.category} ·{' '}
                      {ev.event_mode === 'online' ? 'Online' : ev.venue_name || 'In-person'}
                    </div>
                  </td>
                  <td className="py-3 pr-4 whitespace-nowrap">
                    <div>{formatEventDate(ev.event_date)}</div>
                    <div className="text-xs text-slate-500">{formatTime12h(ev.start_time)}</div>
                  </td>
                  <td className="py-3 pr-4 font-medium">
                    {ev.total_registrations} / {ev.max_capacity}
                  </td>
                  <td className="py-3 pr-4">
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                  </td>
                  <td className="py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(`/dashboard/events/${ev.id}`)}
                      >
                        Manage
                      </Button>
                      {ev.status === 'published' && (
                        <Link to={`/event/${ev.slug}`} target="_blank">
                          <Button variant="outline" size="icon" className="h-8 w-8">
                            <ExternalLink size={13} />
                          </Button>
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard Overview</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track upcoming events, active pages, and recent registrations.
          </p>
        </div>
        <Button onClick={() => navigate('/dashboard/events/new')}>
          <Plus size={16} />
          <span>Create New Event</span>
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-slate-500">Total Events Created</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {data?.stats.totalEvents || 0}
              </div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <CalendarDays size={20} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-slate-500">Active Published Events</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {data?.stats.activeEvents || 0}
              </div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TicketCheck size={20} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5 flex items-center justify-between">
            <div>
              <div className="text-xs font-medium text-slate-500">Total Registrations</div>
              <div className="text-2xl font-bold text-slate-900 mt-1">
                {data?.stats.totalRegistrations || 0}
              </div>
            </div>
            <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Users size={20} />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-5">
          <Tabs defaultValue="upcoming">
            <TabsList>
              <TabsTrigger value="upcoming">
                Upcoming Events ({data?.upcomingEvents.length || 0})
              </TabsTrigger>
              <TabsTrigger value="past">
                Past Events ({data?.pastEvents.length || 0})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="upcoming">
              {renderEventsTable(data?.upcomingEvents || [], 'No upcoming events yet')}
            </TabsContent>
            <TabsContent value="past">
              {renderEventsTable(data?.pastEvents || [], 'No past events')}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Registrations</CardTitle>
          <Link to="/dashboard/events" className="text-sm text-blue-600 hover:underline">
            View all events
          </Link>
        </CardHeader>
        <CardContent>
          {data && data.recentRegistrations.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-3 pr-4">Reg ID</th>
                    <th className="py-3 pr-4">Participant</th>
                    <th className="py-3 pr-4">Event</th>
                    <th className="py-3 pr-4">Ticket</th>
                    <th className="py-3">Registered</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.recentRegistrations.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 pr-4">
                        <code className="text-xs font-semibold text-blue-700">
                          {r.registration_code}
                        </code>
                      </td>
                      <td className="py-3 pr-4">
                        <div className="font-medium text-slate-900">{r.participant_name}</div>
                        <div className="text-xs text-slate-500">{r.participant_email}</div>
                      </td>
                      <td className="py-3 pr-4">
                        <Link
                          to={`/dashboard/events/${r.event_id}`}
                          className="text-blue-600 hover:underline"
                        >
                          {r.event_title}
                        </Link>
                      </td>
                      <td className="py-3 pr-4">
                        <Badge>{r.ticket_name}</Badge>
                      </td>
                      <td className="py-3 text-xs text-slate-500 whitespace-nowrap">
                        {formatDateTime(r.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-sm text-slate-500">
              No participant registrations yet
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
