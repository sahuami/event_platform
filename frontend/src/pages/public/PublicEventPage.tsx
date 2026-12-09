import React, { useEffect, useState } from 'react';
import { Alert, Button, Card, Form, Input, message, Modal, Result, Spin } from 'antd';
import { QrCode } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { LandingPageRenderer } from '../../components/landing/LandingPageRenderer';
import { TicketPassModal } from '../../components/landing/TicketPassModal';
import type { EventRecord, FormFieldConfig, LandingPageConfig, TicketCategory } from '../../types';
import { api, extractErrorMessage } from '../../utils/api';
import { formatEventDate, formatTime12h } from '../../utils/formatters';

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
  const [reportForm] = Form.useForm();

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

  const handleReportSubmit = async (values: { reason: string; reporter_email?: string }) => {
    setReporting(true);
    try {
      await api.post(`/public/events/${slug}/report`, values);
      message.success('Report submitted. Our moderation team will review this event.');
      setReportOpen(false);
      reportForm.resetFields();
    } catch (err) {
      message.error(extractErrorMessage(err, 'Failed to submit report'));
    } finally {
      setReporting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Spin size="large" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <Card className="max-w-md w-full text-center rounded-xl">
          <Result
            status="404"
            title="Event Unavailable"
            subTitle={error || 'This event page does not exist or has been unpublished.'}
            extra={
              <Link to="/">
                <Button type="primary" className="bg-slate-900">
                  Go Home
                </Button>
              </Link>
            }
          />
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
          <Card className="border-slate-200 rounded-2xl shadow-sm">
            <Result
              status="success"
              title="Registration Confirmed"
              subTitle={`We've reserved your free ${confirmation.ticketName} seat for ${confirmation.event.title}.`}
              extra={[
                <Button
                  key="ticket"
                  type="primary"
                  size="large"
                  icon={<QrCode size={16} />}
                  onClick={() => setTicketModalOpen(true)}
                  className="bg-slate-900 inline-flex items-center gap-1.5"
                >
                  View &amp; Download QR Pass
                </Button>,
                <Button
                  key="back"
                  size="large"
                  onClick={() => setConfirmation(null)}
                >
                  Back to Event Page
                </Button>,
              ]}
            />

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-sm">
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
              <div className="flex justify-between">
                <span className="text-slate-500">Location</span>
                <span className="text-slate-800 text-right">{venueText}</span>
              </div>
            </div>

            {confirmation.emailPreviewUrl && (
              <Alert
                className="mt-4"
                type="info"
                showIcon
                message="Sandbox Email Sent"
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

      <Modal
        title="Report Event"
        open={reportOpen}
        onCancel={() => setReportOpen(false)}
        footer={null}
      >
        <Form form={reportForm} layout="vertical" onFinish={handleReportSubmit}>
          <Form.Item
            label="Reason for reporting"
            name="reason"
            rules={[
              { required: true, message: 'Please describe the issue' },
              { min: 5, message: 'Please provide at least 5 characters' },
            ]}
          >
            <Input.TextArea rows={3} placeholder="Explain why this event violates guidelines..." />
          </Form.Item>
          <Form.Item
            label="Your Email (Optional)"
            name="reporter_email"
            rules={[{ type: 'email', message: 'Enter a valid email' }]}
          >
            <Input placeholder="you@example.com" />
          </Form.Item>
          <div className="flex justify-end gap-2">
            <Button onClick={() => setReportOpen(false)}>Cancel</Button>
            <Button type="primary" danger htmlType="submit" loading={reporting}>
              Submit Report
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
};
