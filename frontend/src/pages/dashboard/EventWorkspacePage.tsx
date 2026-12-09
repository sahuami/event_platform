import React, { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Dropdown,
  message,
  Popconfirm,
  Skeleton,
  Space,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import { ArrowLeft, Copy, ExternalLink, MoreVertical } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { EventManagementTab } from '../../components/builder/EventManagementTab';
import { EventBasicsForm } from '../../components/builder/EventBasicsForm';
import { LandingPageBuilder } from '../../components/builder/LandingPageBuilder';
import { FormBuilder } from '../../components/builder/FormBuilder';
import { TicketsManager } from '../../components/builder/TicketsManager';
import type { EventDetailResponse, EventStatus } from '../../types';
import { api, extractErrorMessage } from '../../utils/api';
import { formatEventDate, formatTime12h, STATUS_BADGE_MAP } from '../../utils/formatters';

const { Title, Text } = Typography;

export const EventWorkspacePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [detail, setDetail] = useState<EventDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
      setDetail((prev) => (prev ? { ...prev, event: { ...prev.event, status: res.data.data.event.status } } : prev));
      message.success(`Event status updated to ${status}`);
    } catch (err) {
      message.error(extractErrorMessage(err, 'Status update failed'));
    }
  };

  const handleDeleteEvent = async () => {
    if (!detail) return;
    try {
      await api.delete(`/events/${detail.event.id}`);
      message.success('Event deleted');
      navigate('/dashboard/events');
    } catch (err) {
      message.error(extractErrorMessage(err, 'Failed to delete event'));
    }
  };

  const copyPublicUrl = () => {
    if (!detail) return;
    const url = `${window.location.origin}/event/${detail.event.slug}`;
    navigator.clipboard.writeText(url);
    message.success('Public link copied');
  };

  if (loading) {
    return (
      <Card>
        <Skeleton active paragraph={{ rows: 8 }} />
      </Card>
    );
  }

  if (error || !detail) {
    return (
      <div className="space-y-3">
        <Button icon={<ArrowLeft size={14} />} onClick={() => navigate('/dashboard/events')}>
          Back to Events
        </Button>
        <Alert type="error" message={error || 'Event not found'} showIcon />
      </div>
    );
  }

  const { event } = detail;
  const badge = STATUS_BADGE_MAP[event.status] || { label: event.status, color: 'default' };
  const publicUrl = `${window.location.origin}/event/${event.slug}`;

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <Button
            type="text"
            icon={<ArrowLeft size={14} />}
            onClick={() => navigate('/dashboard/events')}
            className="px-0 mb-1 text-slate-600"
          >
            All Events
          </Button>
          <div className="flex flex-wrap items-center gap-2.5">
            <Title level={3} className="!mb-0">
              {event.title}
            </Title>
            <Tag color={badge.color}>{badge.label}</Tag>
          </div>
          <Text type="secondary" className="text-sm block mt-1">
            {formatEventDate(event.event_date)} · {formatTime12h(event.start_time)} –{' '}
            {formatTime12h(event.end_time)} ·{' '}
            {event.event_mode === 'online' ? 'Online' : event.venue_name || 'In-Person'}
          </Text>
          {event.status === 'taken_down' && (
            <Alert
              type="error"
              showIcon
              className="mt-3"
              message="Event Taken Down by Platform Admin"
              description={event.takedown_reason || 'Please contact platform support.'}
            />
          )}
        </div>

        <Space wrap>
          <Button icon={<Copy size={14} />} onClick={copyPublicUrl}>
            Copy Link
          </Button>
          {event.status !== 'draft' && event.status !== 'taken_down' && (
            <Link to={`/event/${event.slug}`} target="_blank">
              <Button icon={<ExternalLink size={14} />}>View Public Page</Button>
            </Link>
          )}

          {event.status === 'draft' && (
            <Button type="primary" onClick={() => handleStatusChange('published')} className="bg-emerald-600">
              Publish Event
            </Button>
          )}

          {event.status === 'published' && (
            <Button onClick={() => handleStatusChange('closed')}>Close Registrations</Button>
          )}

          {event.status === 'closed' && (
            <Button type="primary" onClick={() => handleStatusChange('published')}>
              Reopen Registrations
            </Button>
          )}

          <Dropdown
            menu={{
              items: [
                event.status === 'published'
                  ? {
                      key: 'draft',
                      label: 'Unpublish (Move to Draft)',
                      onClick: () => handleStatusChange('draft'),
                    }
                  : null,
                event.status !== 'cancelled' && event.status !== 'taken_down'
                  ? {
                      key: 'cancel',
                      label: 'Cancel Event',
                      danger: true,
                      onClick: () => handleStatusChange('cancelled'),
                    }
                  : null,
              ].filter(Boolean) as any[],
            }}
            trigger={['click']}
          >
            <Button icon={<MoreVertical size={15} />} />
          </Dropdown>

          <Popconfirm
            title="Delete event permanently?"
            description="All landing page data and participant registrations will be removed."
            onConfirm={handleDeleteEvent}
            okButtonProps={{ danger: true }}
          >
            <Button danger>Delete</Button>
          </Popconfirm>
        </Space>
      </div>

      {event.status === 'published' && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl px-4 py-2.5 text-sm flex flex-wrap items-center justify-between gap-2">
          <span className="text-blue-900">
            Public registration URL:{' '}
            <a href={publicUrl} target="_blank" rel="noreferrer" className="font-semibold underline">
              {publicUrl}
            </a>
          </span>
          <span className="text-xs text-blue-700">Anyone can open and register without logging in.</span>
        </div>
      )}

      <Tabs
        defaultActiveKey="overview"
        type="card"
        items={[
          {
            key: 'overview',
            label: 'Participants & Stats',
            children: (
              <EventManagementTab
                eventId={event.id}
                eventSlug={event.slug}
                tickets={detail.tickets}
                formFields={detail.formFields}
              />
            ),
          },
          {
            key: 'landing',
            label: 'Landing Page Builder',
            children: (
              <LandingPageBuilder
                event={event}
                initialLanding={detail.landingPage}
                formFields={detail.formFields}
                tickets={detail.tickets}
                onSaved={(updated) =>
                  setDetail((prev) => (prev ? { ...prev, landingPage: updated } : prev))
                }
              />
            ),
          },
          {
            key: 'form',
            label: 'Registration Form',
            children: (
              <FormBuilder
                eventId={event.id}
                initialFields={detail.formFields}
                onSaved={(fields) =>
                  setDetail((prev) => (prev ? { ...prev, formFields: fields } : prev))
                }
              />
            ),
          },
          {
            key: 'tickets',
            label: 'Tickets & Capacity',
            children: (
              <TicketsManager
                event={event}
                initialTickets={detail.tickets}
                onSaved={(updatedDetail) => setDetail(updatedDetail)}
              />
            ),
          },
          {
            key: 'details',
            label: 'Event Details',
            children: (
              <EventBasicsForm
                initialEvent={event}
                submitLabel="Update Event Details"
                onSubmitValues={async (payload) => {
                  try {
                    const res = await api.put(`/events/${event.id}`, payload);
                    setDetail(res.data.data);
                    message.success('Event details updated');
                  } catch (err) {
                    message.error(extractErrorMessage(err, 'Failed to update event'));
                    throw err;
                  }
                }}
              />
            ),
          },
        ]}
      />
    </div>
  );
};
