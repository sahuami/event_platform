import React, { useState } from 'react';
import { Button, Card, message, Steps, Typography } from 'antd';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { EventBasicsForm } from '../../components/builder/EventBasicsForm';
import { LandingPageBuilder } from '../../components/builder/LandingPageBuilder';
import { FormBuilder } from '../../components/builder/FormBuilder';
import { TicketsManager } from '../../components/builder/TicketsManager';
import type { EventDetailResponse } from '../../types';
import { api, extractErrorMessage } from '../../utils/api';

const { Title, Text } = Typography;

export const CreateEventPage: React.FC = () => {
  const { organization } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [createdDetail, setCreatedDetail] = useState<EventDetailResponse | null>(null);
  const [publishing, setPublishing] = useState(false);

  const handleCreateBasics = async (payload: Record<string, any>) => {
    try {
      const res = await api.post('/events', payload);
      setCreatedDetail(res.data.data);
      message.success('Event created as draft. Customize your landing page next.');
      setStep(1);
    } catch (err) {
      message.error(extractErrorMessage(err, 'Failed to create event'));
      throw err;
    }
  };

  const handlePublish = async () => {
    if (!createdDetail) return;
    setPublishing(true);
    try {
      await api.patch(`/events/${createdDetail.event.id}/status`, { status: 'published' });
      message.success('Event published! Your public link is live.');
      navigate(`/dashboard/events/${createdDetail.event.id}`);
    } catch (err) {
      message.error(extractErrorMessage(err, 'Failed to publish event'));
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <Button
            type="text"
            icon={<ArrowLeft size={15} />}
            onClick={() => navigate('/dashboard/events')}
            className="px-0 mb-1 text-slate-600"
          >
            Back to Events
          </Button>
          <Title level={3} className="!mb-1">
            Create New Event
          </Title>
          <Text type="secondary">
            Step-by-step setup: basic details, landing page, registration form, and tickets.
          </Text>
        </div>
      </div>

      <Card className="border-slate-200 rounded-xl">
        <Steps
          current={step}
          size="small"
          onChange={(next) => {
            if (createdDetail && next >= 1) setStep(next);
          }}
          items={[
            { title: 'Event Details' },
            { title: 'Landing Page' },
            { title: 'Registration Form' },
            { title: 'Tickets & Publish' },
          ]}
        />
      </Card>

      {step === 0 && (
        <EventBasicsForm
          initialEvent={{
            organizer_name: organization?.name || '',
            contact_email: organization?.email || '',
            contact_phone: organization?.phone || '',
          }}
          submitLabel="Create Event & Continue"
          onSubmitValues={handleCreateBasics}
        />
      )}

      {step === 1 && createdDetail && (
        <div className="space-y-4">
          <LandingPageBuilder
            event={createdDetail.event}
            initialLanding={createdDetail.landingPage}
            formFields={createdDetail.formFields}
            tickets={createdDetail.tickets}
            onSaved={(updated) =>
              setCreatedDetail((prev) => (prev ? { ...prev, landingPage: updated } : prev))
            }
          />
          <div className="flex justify-end gap-2">
            <Button type="primary" onClick={() => setStep(2)} className="bg-slate-900">
              Continue to Registration Form →
            </Button>
          </div>
        </div>
      )}

      {step === 2 && createdDetail && (
        <div className="space-y-4">
          <FormBuilder
            eventId={createdDetail.event.id}
            initialFields={createdDetail.formFields}
            onSaved={(fields) =>
              setCreatedDetail((prev) => (prev ? { ...prev, formFields: fields } : prev))
            }
          />
          <div className="flex justify-between">
            <Button onClick={() => setStep(1)}>← Back to Landing Page</Button>
            <Button type="primary" onClick={() => setStep(3)} className="bg-slate-900">
              Continue to Tickets &amp; Publish →
            </Button>
          </div>
        </div>
      )}

      {step === 3 && createdDetail && (
        <div className="space-y-5">
          <TicketsManager
            event={createdDetail.event}
            initialTickets={createdDetail.tickets}
            onSaved={(updatedDetail) => setCreatedDetail(updatedDetail)}
          />

          <Card className="border-slate-200 rounded-xl bg-slate-900 text-white">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <div className="text-lg font-bold">Ready to launch?</div>
                <div className="text-sm text-slate-300">
                  Public link: <code>{window.location.origin}/event/{createdDetail.event.slug}</code>
                </div>
              </div>
              <div className="flex gap-2">
                <Button onClick={() => navigate(`/dashboard/events/${createdDetail.event.id}`)}>
                  Keep as Draft
                </Button>
                <Button type="primary" loading={publishing} onClick={handlePublish}>
                  Publish Event Now
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
