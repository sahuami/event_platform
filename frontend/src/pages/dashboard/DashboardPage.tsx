import React, { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Empty,
  Row,
  Skeleton,
  Statistic,
  Table,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import { CalendarDays, ExternalLink, Plus, TicketCheck, Users } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { api, extractErrorMessage } from '../../utils/api';
import { formatDateTime, formatEventDate, formatTime12h, STATUS_BADGE_MAP } from '../../utils/formatters';
import type { EventStatus } from '../../types';

const { Title, Text } = Typography;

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
        <Skeleton active paragraph={{ rows: 6 }} />
      </Card>
    );
  }

  if (error) {
    return <Alert type="error" message={error} showIcon />;
  }

  const eventColumns = [
    {
      title: 'Event',
      key: 'title',
      render: (_: unknown, record: OverviewEvent) => (
        <div>
          <Link
            to={`/dashboard/events/${record.id}`}
            className="font-semibold text-slate-900 hover:text-blue-600"
          >
            {record.title}
          </Link>
          <div className="text-xs text-slate-500 mt-0.5">
            {record.category} · {record.event_mode === 'online' ? 'Online' : record.venue_name || 'In-person'}
          </div>
        </div>
      ),
    },
    {
      title: 'Date & Time',
      key: 'date',
      render: (_: unknown, record: OverviewEvent) => (
        <div className="text-sm">
          <div>{formatEventDate(record.event_date)}</div>
          <div className="text-xs text-slate-500">{formatTime12h(record.start_time)}</div>
        </div>
      ),
    },
    {
      title: 'Registrations',
      key: 'regs',
      render: (_: unknown, record: OverviewEvent) => (
        <span className="font-medium text-slate-800">
          {record.total_registrations} / {record.max_capacity}
        </span>
      ),
    },
    {
      title: 'Status',
      key: 'status',
      render: (_: unknown, record: OverviewEvent) => {
        const badge = STATUS_BADGE_MAP[record.status] || { label: record.status, color: 'default' };
        return <Tag color={badge.color}>{badge.label}</Tag>;
      },
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: unknown, record: OverviewEvent) => (
        <div className="flex items-center gap-2">
          <Button size="small" onClick={() => navigate(`/dashboard/events/${record.id}`)}>
            Manage
          </Button>
          {record.status === 'published' && (
            <Link to={`/event/${record.slug}`} target="_blank">
              <Button size="small" icon={<ExternalLink size={12} />} />
            </Link>
          )}
        </div>
      ),
    },
  ];

  const recentRegColumns = [
    {
      title: 'Reg ID',
      dataIndex: 'registration_code',
      key: 'code',
      render: (val: string) => <code className="text-xs font-medium">{val}</code>,
    },
    {
      title: 'Participant',
      key: 'participant',
      render: (_: unknown, r: RecentRegistration) => (
        <div>
          <div className="font-medium text-slate-800">{r.participant_name}</div>
          <div className="text-xs text-slate-500">{r.participant_email}</div>
        </div>
      ),
    },
    {
      title: 'Event',
      key: 'event',
      render: (_: unknown, r: RecentRegistration) => (
        <Link to={`/dashboard/events/${r.event_id}`} className="text-sm text-blue-600 hover:underline">
          {r.event_title}
        </Link>
      ),
    },
    {
      title: 'Ticket',
      dataIndex: 'ticket_name',
      key: 'ticket',
      render: (val: string) => <Tag>{val}</Tag>,
    },
    {
      title: 'Registered',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (val: string) => <span className="text-xs text-slate-500">{formatDateTime(val)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <Title level={3} className="!mb-1">
            Dashboard Overview
          </Title>
          <Text type="secondary">Track upcoming events, active pages, and recent registrations.</Text>
        </div>
        <Button
          type="primary"
          size="large"
          icon={<Plus size={16} />}
          onClick={() => navigate('/dashboard/events/new')}
          className="bg-slate-900 flex items-center gap-1.5"
        >
          Create New Event
        </Button>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={8}>
          <Card className="border-slate-200 rounded-xl">
            <Statistic
              title="Total Events Created"
              value={data?.stats.totalEvents || 0}
              prefix={<CalendarDays size={18} className="text-blue-600 mr-1 inline" />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card className="border-slate-200 rounded-xl">
            <Statistic
              title="Active Published Events"
              value={data?.stats.activeEvents || 0}
              prefix={<TicketCheck size={18} className="text-emerald-600 mr-1 inline" />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card className="border-slate-200 rounded-xl">
            <Statistic
              title="Total Registrations"
              value={data?.stats.totalRegistrations || 0}
              prefix={<Users size={18} className="text-indigo-600 mr-1 inline" />}
            />
          </Card>
        </Col>
      </Row>

      <Card className="border-slate-200 rounded-xl">
        <Tabs
          defaultActiveKey="upcoming"
          items={[
            {
              key: 'upcoming',
              label: `Upcoming Events (${data?.upcomingEvents.length || 0})`,
              children:
                data && data.upcomingEvents.length > 0 ? (
                  <Table
                    rowKey="id"
                    dataSource={data.upcomingEvents}
                    columns={eventColumns}
                    pagination={{ pageSize: 5 }}
                    scroll={{ x: 640 }}
                  />
                ) : (
                  <Empty
                    description="No upcoming events yet"
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                  >
                    <Button type="primary" onClick={() => navigate('/dashboard/events/new')}>
                      Create your first event
                    </Button>
                  </Empty>
                ),
            },
            {
              key: 'past',
              label: `Past Events (${data?.pastEvents.length || 0})`,
              children:
                data && data.pastEvents.length > 0 ? (
                  <Table
                    rowKey="id"
                    dataSource={data.pastEvents}
                    columns={eventColumns}
                    pagination={{ pageSize: 5 }}
                    scroll={{ x: 640 }}
                  />
                ) : (
                  <Empty description="No past events" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                ),
            },
          ]}
        />
      </Card>

      <Card
        title="Recent Registrations"
        className="border-slate-200 rounded-xl"
        extra={
          <Link to="/dashboard/events" className="text-sm text-blue-600 hover:underline">
            View all events
          </Link>
        }
      >
        {data && data.recentRegistrations.length > 0 ? (
          <Table
            rowKey="id"
            dataSource={data.recentRegistrations}
            columns={recentRegColumns}
            pagination={false}
            scroll={{ x: 680 }}
          />
        ) : (
          <Empty description="No participant registrations yet" image={Empty.PRESENTED_IMAGE_SIMPLE} />
        )}
      </Card>
    </div>
  );
};
