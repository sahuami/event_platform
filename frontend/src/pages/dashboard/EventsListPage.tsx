import React, { useEffect, useState } from 'react';
import { Copy, ExternalLink, Plus, Search, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { api, extractErrorMessage } from '../../utils/api';
import { formatEventDate, formatTime12h, STATUS_BADGE_MAP } from '../../utils/formatters';
import type { EventRecord } from '../../types';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';

export const EventsListPage: React.FC = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<EventRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchEvents = async (status = statusFilter) => {
    setLoading(true);
    try {
      const res = await api.get('/events', { params: { status } });
      setEvents(res.data.data.events || []);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to fetch events'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents(statusFilter);
  }, [statusFilter]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/events/${deleteTarget.id}`);
      toast.success('Event deleted');
      setDeleteTarget(null);
      fetchEvents(statusFilter);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete event'));
    } finally {
      setDeleting(false);
    }
  };

  const handleCopyPublicLink = (slug: string) => {
    const url = `${window.location.origin}/event/${slug}`;
    navigator.clipboard.writeText(url);
    toast.success('Public link copied to clipboard');
  };

  const filtered = events.filter((ev) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      ev.title.toLowerCase().includes(q) ||
      ev.category.toLowerCase().includes(q) ||
      ev.slug.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Your Events</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage event details, landing pages, forms, and attendees.
          </p>
        </div>
        <Button onClick={() => navigate('/dashboard/events/new')}>
          <Plus size={16} />
          <span>Create Event</span>
        </Button>
      </div>

      <Card>
        <CardContent className="p-5">
          <div className="flex flex-col sm:flex-row gap-3 mb-5">
            <div className="relative flex-1 sm:max-w-xs">
              <Search size={15} className="text-slate-400 absolute left-3 top-3" />
              <Input
                placeholder="Search by title, slug, or category..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="w-full sm:w-44">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-slate-500">Loading events...</div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <div className="text-sm text-slate-500">No matching events found</div>
              <Button size="sm" onClick={() => navigate('/dashboard/events/new')}>
                Create New Event
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-3 pr-4">Event</th>
                    <th className="py-3 pr-4">Schedule</th>
                    <th className="py-3 pr-4">Mode</th>
                    <th className="py-3 pr-4">Registrations</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((record) => {
                    const badge = STATUS_BADGE_MAP[record.status] || {
                      label: record.status,
                      variant: 'default' as const,
                    };
                    return (
                      <tr key={record.id} className="hover:bg-slate-50/70">
                        <td className="py-3 pr-4">
                          <Link
                            to={`/dashboard/events/${record.id}`}
                            className="font-semibold text-slate-900 hover:text-blue-600"
                          >
                            {record.title}
                          </Link>
                          <div className="text-xs text-slate-500 mt-0.5">
                            /{record.slug} · {record.category}
                          </div>
                          {record.status === 'taken_down' && record.takedown_reason && (
                            <div className="text-xs text-red-600 mt-1">
                              Admin note: {record.takedown_reason}
                            </div>
                          )}
                        </td>
                        <td className="py-3 pr-4 whitespace-nowrap">
                          <div>{formatEventDate(record.event_date)}</div>
                          <div className="text-xs text-slate-500">
                            {formatTime12h(record.start_time)} – {formatTime12h(record.end_time)}
                          </div>
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant={record.event_mode === 'online' ? 'blue' : 'default'}>
                            {record.event_mode === 'online' ? 'Online' : 'Offline'}
                          </Badge>
                        </td>
                        <td className="py-3 pr-4">
                          <strong>{record.total_registrations || 0}</strong> / {record.max_capacity}
                        </td>
                        <td className="py-3 pr-4">
                          <Badge variant={badge.variant}>{badge.label}</Badge>
                        </td>
                        <td className="py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              size="sm"
                              onClick={() => navigate(`/dashboard/events/${record.id}`)}
                            >
                              Open Studio
                            </Button>
                            {record.status === 'published' && (
                              <>
                                <Button
                                  variant="outline"
                                  size="icon"
                                  className="h-8 w-8"
                                  onClick={() => handleCopyPublicLink(record.slug)}
                                  title="Copy public URL"
                                >
                                  <Copy size={13} />
                                </Button>
                                <Link to={`/event/${record.slug}`} target="_blank">
                                  <Button
                                    variant="outline"
                                    size="icon"
                                    className="h-8 w-8"
                                    title="Open public page"
                                  >
                                    <ExternalLink size={13} />
                                  </Button>
                                </Link>
                              </>
                            )}
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-8 w-8 text-red-600 hover:bg-red-50"
                              onClick={() => setDeleteTarget(record)}
                              title="Delete event"
                            >
                              <Trash2 size={13} />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={Boolean(deleteTarget)} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this event?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-slate-600 mb-4">
            Deleting <strong>{deleteTarget?.title}</strong> removes its landing page, form fields,
            and all participant registrations permanently.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="destructive" disabled={deleting} onClick={handleConfirmDelete}>
              {deleting ? 'Deleting...' : 'Delete Event'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
