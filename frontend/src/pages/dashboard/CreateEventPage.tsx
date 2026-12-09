import React, { useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { EventBasicsForm } from '../../components/builder/EventBasicsForm';
import { LandingPageBuilder } from '../../components/builder/LandingPageBuilder';
import { FormBuilder } from '../../components/builder/FormBuilder';
import { TicketsManager } from '../../components/builder/TicketsManager';
import type { EventDetailResponse } from '../../types';
import { api, extractErrorMessage } from '../../utils/api';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';

const STEPS = ['Event Details', 'Landing Page', 'Registration Form', 'Tickets & Publish'];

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
      toast.success('Event created as draft. Customize your landing page next.');
      setStep(1);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to create event'));
      throw err;
    }
  };

  const handlePublish = async () => {
    if (!createdDetail) return;
    setPublishing(true);
    try {
      await api.patch(`/events/${createdDetail.event.id}/status`, { status: 'published' });
      toast.success('Event published! Your public link is live.');
      navigate(`/dashboard/events/${createdDetail.event.id}`);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to publish event'));
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <button
          type="button"
          onClick={() => navigate('/dashboard/events')}
          className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900 mb-2"
        >
          <ArrowLeft size={15} />
          <span>Back to Events</span>
        </button>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Create New Event</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Step-by-step setup: basic details, landing page, registration form, and tickets.
        </p>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {STEPS.map((label, idx) => {
              const isDone = idx < step;
              const isActive = idx === step;
              const canJump = Boolean(createdDetail && idx >= 1);
              return (
                <button
                  key={label}
                  type="button"
                  disabled={!canJump && !isActive}
                  onClick={() => canJump && setStep(idx)}
                  className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-left transition-colors ${
                    isActive
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : isDone
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                        : 'border-slate-200 bg-white text-slate-500'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full text-xs font-semibold flex items-center justify-center shrink-0 ${
                      isActive
                        ? 'bg-white text-slate-900'
                        : isDone
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {isDone ? <Check size={13} /> : idx + 1}
                  </span>
                  <span className="text-xs sm:text-sm font-medium truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </CardContent>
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
            <Button onClick={() => setStep(2)}>Continue to Registration Form →</Button>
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
            <Button variant="outline" onClick={() => setStep(1)}>
              ← Back to Landing Page
            </Button>
            <Button onClick={() => setStep(3)}>Continue to Tickets &amp; Publish →</Button>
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

          <div className="rounded-xl bg-slate-900 text-white p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="text-lg font-bold">Ready to launch?</div>
              <div className="text-sm text-slate-300 mt-0.5">
                Public link: <code>{window.location.origin}/event/{createdDetail.event.slug}</code>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="text-slate-900"
                onClick={() => navigate(`/dashboard/events/${createdDetail.event.id}`)}
              >
                Keep as Draft
              </Button>
              <Button
                disabled={publishing}
                onClick={handlePublish}
                className="bg-blue-600 hover:bg-blue-500 text-white"
              >
                {publishing ? 'Publishing...' : 'Publish Event Now'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
