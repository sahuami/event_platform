import React, { useEffect, useState } from 'react';
import { CheckCircle2, QrCode } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { LandingPageRenderer } from '../../components/landing/LandingPageRenderer';
import { TicketPassModal } from '../../components/landing/TicketPassModal';
import type { EventRecord, FormFieldConfig, LandingPageConfig, TicketCategory } from '../../types';
import { api, extractErrorMessage } from '../../utils/api';
import { formatEventDate, formatTime12h } from '../../utils/formatters';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { Label } from '../../components/ui/label';
import { Alert } from '../../components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../../components/ui/dialog';

interface PublicEventResponse {
  event: EventRecord;
  organization: {
    name: string;
    slug: string;
    logo_url: string | null;
    description: string | null;
  };
  landingPage: LandingPageConfig;
  formFields: FormFieldConfig[];
  tickets: TicketCategory[];
  registrationState: {
    isOpen: boolean;
    reason: string | null;
    seatsRemaining: number;
  };
}

interface ConfirmationState {
  registrationCode: string;
  ticketName: string;
  participant: {
    name: string;
    email: string;
    phone: string;
  };
  event: {
    title: string;
    slug: string;
    event_date: string;
    start_time: string;
    event_mode: 'online' | 'offline';
    venue_name: string | null;
    venue_address: string | null;
    online_link: string | null;
    organization_name: string;
  };
  emailSent: boolean;
  emailPreviewUrl?: string | null;
}

export const PublicEventPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [data, setData] = useState<PublicEventResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<ConfirmationState | null>(null);
  const [ticketModalOpen, setTicketModalOpen] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reporterEmail, setReporterEmail] = useState('');

  const fetchEvent = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/public/events/${slug}`);
      setData(res.data.data);
      setError(null);
    } catch (err) {
      setError(extractErrorMessage(err, 'Event not found or unavailable'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvent();
  }, [slug]);

  const handleSubmitRegistration = async ({
    ticketCategoryId,
    responses,
    files,
  }: {
    ticketCategoryId: number;
    responses: Record<string, any>;
    files: Record<string, File>;
  }) => {
    try {
      const formData = new FormData();
      formData.append('ticket_category_id', String(ticketCategoryId));
      formData.append('responses', JSON.stringify(responses));
      Object.entries(files).forEach(([fieldKey, file]) => {
        formData.append(`file_${fieldKey}`, file);
      });

      const res = await api.post(`/public/events/${slug}/register`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setConfirmation(res.data.data);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      fetchEvent();
    } catch (err) {
      throw new Error(extractErrorMessage(err, 'Registration failed'));
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (reportReason.trim().length < 5) {
      toast.error('Please provide at least 5 characters');
      return;
    }
    setReporting(true);
    try {
      await api.post(`/public/events/${slug}/report`, {
        reason: reportReason.trim(),
        reporter_email: reporterEmail.trim() || undefined,
      });
      toast.success('Report submitted. Our moderation team will review this event.');
      setReportOpen(false);
      setReportReason('');
      setReporterEmail('');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to submit report'));
    } finally {
      setReporting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <Card className="max-w-md w-full text-center">
          <CardContent className="p-8 space-y-4">
            <h1 className="text-xl font-bold text-slate-900">Event Unavailable</h1>
            <p className="text-sm text-slate-600">
              {error || 'This event page does not exist or has been unpublished.'}
            </p>
            <Link to="/">
              <Button>Go Home</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (confirmation) {
    const venueText =
      confirmation.event.event_mode === 'online'
        ? 'Online Event'
        : [confirmation.event.venue_name, confirmation.event.venue_address]
            .filter(Boolean)
            .join(', ') || 'Venue TBA';

    return (
      <div className="min-h-screen bg-slate-50 py-12 px-4">
        <div className="max-w-xl mx-auto">
          <Card>
            <CardContent className="p-6 sm:p-8 space-y-6">
              <div className="text-center space-y-2">
                <CheckCircle2 size={44} className="text-emerald-600 mx-auto" />
                <h1 className="text-2xl font-bold text-slate-900">Registration Confirmed</h1>
                <p className="text-sm text-slate-600">
                  We&apos;ve reserved your free <strong>{confirmation.ticketName}</strong> seat for{' '}
                  {confirmation.event.title}.
                </p>
              </div>

              <div className="flex flex-wrap justify-center gap-2.5">
                <Button size="lg" onClick={() => setTicketModalOpen(true)}>
                  <QrCode size={16} />
                  <span>View &amp; Download QR Pass</span>
                </Button>
                <Button variant="outline" size="lg" onClick={() => setConfirmation(null)}>
                  Back to Event Page
                </Button>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Registration ID</span>
                  <code className="font-bold text-blue-700">{confirmation.registrationCode}</code>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Attendee</span>
                  <span className="font-medium text-slate-900">{confirmation.participant.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Email</span>
                  <span className="text-slate-800">{confirmation.participant.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Date &amp; Time</span>
                  <span className="text-slate-800">
                    {formatEventDate(confirmation.event.event_date)} ·{' '}
                    {formatTime12h(confirmation.event.start_time)}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-500">Location</span>
                  <span className="text-slate-800 text-right">{venueText}</span>
                </div>
              </div>

              {confirmation.emailPreviewUrl && (
                <Alert
                  variant="info"
                  title="Sandbox Email Sent"
                  description={
                    <span>
                      Preview confirmation email:{' '}
                      <a
                        href={confirmation.emailPreviewUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="underline font-medium"
                      >
                        Open Ethereal Email Preview
                      </a>
                    </span>
                  }
                />
              )}
            </CardContent>
          </Card>
        </div>

        <TicketPassModal
          open={ticketModalOpen}
          onClose={() => setTicketModalOpen(false)}
          ticketData={{
            registrationCode: confirmation.registrationCode,
            ticketName: confirmation.ticketName,
            participantName: confirmation.participant.name,
            participantEmail: confirmation.participant.email,
            eventTitle: confirmation.event.title,
            eventDate: confirmation.event.event_date,
            startTime: confirmation.event.start_time,
            venueText,
            organizationName: confirmation.event.organization_name,
          }}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <LandingPageRenderer
        event={data.event}
        organization={data.organization}
        landingPage={data.landingPage}
        formFields={data.formFields}
        tickets={data.tickets}
        registrationOpen={data.registrationState.isOpen}
        closedReason={data.registrationState.reason}
        onSubmitRegistration={handleSubmitRegistration}
        onReportClick={() => setReportOpen(true)}
      />

      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Report Event</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleReportSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="rep-reason">Reason for reporting *</Label>
              <Textarea
                id="rep-reason"
                rows={3}
                required
                minLength={5}
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Explain why this event violates guidelines..."
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rep-email">Your Email (Optional)</Label>
              <Input
                id="rep-email"
                type="email"
                value={reporterEmail}
                onChange={(e) => setReporterEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setReportOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={reporting}>
                {reporting ? 'Submitting...' : 'Submit Report'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
