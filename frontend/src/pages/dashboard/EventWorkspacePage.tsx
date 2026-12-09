import React, { useEffect, useState } from 'react';
import { ArrowLeft, Copy, ExternalLink, Trash2 } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { EventManagementTab } from '../../components/builder/EventManagementTab';
import { EventBasicsForm } from '../../components/builder/EventBasicsForm';
import { LandingPageBuilder } from '../../components/builder/LandingPageBuilder';
import { FormBuilder } from '../../components/builder/FormBuilder';
import { TicketsManager } from '../../components/builder/TicketsManager';
import type { EventDetailResponse, EventStatus } from '../../types';
import { api, extractErrorMessage } from '../../utils/api';
import { formatEventDate, formatTime12h, STATUS_BADGE_MAP } from '../../utils/formatters';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Badge } from '../../components/ui/badge';
import { Alert } from '../../components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';

export const EventWorkspacePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [detail, setDetail] = useState<EventDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadDetail = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/events/${id}`);
      setDetail(res.data.data);
      setError(null);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load event workspace'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [id]);

  const handleStatusChange = async (status: EventStatus) => {
    if (!detail) return;
    try {
      const res = await api.patch(`/events/${detail.event.id}/status`, { status });
      setDetail((prev) =>
        prev ? { ...prev, event: { ...prev.event, status: res.data.data.event.status } } : prev
      );
      toast.success(`Event status updated to ${status}`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Status update failed'));
    }
  };

  const handleDeleteEvent = async () => {
    if (!detail) return;
    setDeleting(true);
    try {
      await api.delete(`/events/${detail.event.id}`);
      toast.success('Event deleted');
      navigate('/dashboard/events');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to delete event'));
    } finally {
      setDeleting(false);
    }
  };

  const copyPublicUrl = () => {
    if (!detail) return;
    const url = `${window.location.origin}/event/${detail.event.slug}`;
    navigator.clipboard.writeText(url);
    toast.success('Public link copied');
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6 space-y-3">
          <div className="h-8 w-64 bg-slate-200 rounded animate-pulse" />
          <div className="h-48 w-full bg-slate-100 rounded animate-pulse" />
        </CardContent>
      </Card>
    );
  }

  if (error || !detail) {
    return (
      <div className="space-y-3">
        <Button variant="outline" onClick={() => navigate('/dashboard/events')}>
          <ArrowLeft size={14} />
          <span>Back to Events</span>
        </Button>
        <Alert variant="error" description={error || 'Event not found'} />
      </div>
    );
  }

  const { event } = detail;
  const badge = STATUS_BADGE_MAP[event.status] || {
    label: event.status,
    variant: 'default' as const,
  };
  const publicUrl = `${window.location.origin}/event/${event.slug}`;

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => navigate('/dashboard/events')}
            className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 mb-1.5"
          >
            <ArrowLeft size={14} />
            <span>All Events</span>
          </button>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{event.title}</h1>
            <Badge variant={badge.variant}>{badge.label}</Badge>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            {formatEventDate(event.event_date)} · {formatTime12h(event.start_time)} –{' '}
            {formatTime12h(event.end_time)} ·{' '}
            {event.event_mode === 'online' ? 'Online' : event.venue_name || 'In-Person'}
          </p>
          {event.status === 'taken_down' && (
            <Alert
              variant="error"
              className="mt-3"
              title="Event Taken Down by Platform Admin"
              description={event.takedown_reason || 'Please contact platform support.'}
            />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={copyPublicUrl}>
            <Copy size={14} />
            <span>Copy Link</span>
          </Button>
          {event.status !== 'draft' && event.status !== 'taken_down' && (
            <Link to={`/event/${event.slug}`} target="_blank">
              <Button variant="outline" size="sm">
                <ExternalLink size={14} />
                <span>View Public Page</span>
              </Button>
            </Link>
          )}

          {event.status === 'draft' && (
            <Button
              size="sm"
              className="bg-emerald-600 hover:bg-emerald-700"
              onClick={() => handleStatusChange('published')}
            >
              Publish Event
            </Button>
          )}

          {event.status === 'published' && (
            <>
              <Button variant="outline" size="sm" onClick={() => handleStatusChange('closed')}>
                Close Registrations
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleStatusChange('draft')}>
                Unpublish
              </Button>
            </>
          )}

          {event.status === 'closed' && (
            <Button size="sm" onClick={() => handleStatusChange('published')}>
              Reopen Registrations
            </Button>
          )}

          {event.status !== 'cancelled' && event.status !== 'taken_down' && (
            <Button
              variant="outline"
              size="sm"
              className="text-amber-700"
              onClick={() => handleStatusChange('cancelled')}
            >
              Cancel Event
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            className="text-red-600 hover:bg-red-50"
            onClick={() => setDeleteDialogOpen(true)}
          >
            <Trash2 size={14} />
            <span>Delete</span>
          </Button>
        </div>
      </div>

      {event.status === 'published' && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-2.5 text-sm flex flex-wrap items-center justify-between gap-2">
          <span className="text-blue-900">
            Public registration URL:{' '}
            <a href={publicUrl} target="_blank" rel="noreferrer" className="font-semibold underline">
              {publicUrl}
            </a>
          </span>
          <span className="text-xs text-blue-700">
            Anyone can open and register without logging in.
          </span>
        </div>
      )}

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Participants &amp; Stats</TabsTrigger>
          <TabsTrigger value="landing">Landing Page Builder</TabsTrigger>
          <TabsTrigger value="form">Registration Form</TabsTrigger>
          <TabsTrigger value="tickets">Tickets &amp; Capacity</TabsTrigger>
          <TabsTrigger value="details">Event Details</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <EventManagementTab
            eventId={event.id}
            eventSlug={event.slug}
            tickets={detail.tickets}
            formFields={detail.formFields}
          />
        </TabsContent>

        <TabsContent value="landing">
          <LandingPageBuilder
            event={event}
            initialLanding={detail.landingPage}
            formFields={detail.formFields}
            tickets={detail.tickets}
            onSaved={(updated) =>
              setDetail((prev) => (prev ? { ...prev, landingPage: updated } : prev))
            }
          />
        </TabsContent>

        <TabsContent value="form">
          <FormBuilder
            eventId={event.id}
            initialFields={detail.formFields}
            onSaved={(fields) =>
              setDetail((prev) => (prev ? { ...prev, formFields: fields } : prev))
            }
          />
        </TabsContent>

        <TabsContent value="tickets">
          <TicketsManager
            event={event}
            initialTickets={detail.tickets}
            onSaved={(updatedDetail) => setDetail(updatedDetail)}
          />
        </TabsContent>

        <TabsContent value="details">
          <EventBasicsForm
            initialEvent={event}
            submitLabel="Update Event Details"
            onSubmitValues={async (payload) => {
              try {
                const res = await api.put(`/events/${event.id}`, payload);
                setDetail(res.data.data);
                toast.success('Event details updated');
              } catch (err) {
                toast.error(extractErrorMessage(err, 'Failed to update event'));
                throw err;
              }
            }}
          />
        </TabsContent>
      </Tabs>

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete event permanently?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-slate-600 mb-4">
            All landing page data and participant registrations for <strong>{event.title}</strong>{' '}
            will be removed.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" disabled={deleting} onClick={handleDeleteEvent}>
              {deleting ? 'Deleting...' : 'Delete Permanently'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
