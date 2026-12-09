import React, { useEffect, useState } from 'react';
import {
  Button,
  Card,
  Empty,
  Input,
  message,
  Popconfirm,
  Select,
  Space,
  Table,
  Tag,
  Typography,
} from 'antd';
import { Copy, ExternalLink, Plus, Search, Trash2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { api, extractErrorMessage } from '../../utils/api';
import { formatEventDate, formatTime12h, STATUS_BADGE_MAP } from '../../utils/formatters';
import type { EventRecord } from '../../types';

const { Title, Text } = Typography;

export const EventsListPage: React.FC = () => {
  const navigate = useNavigate();
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchEvents = async (status = statusFilter) => {
    setLoading(true);
    try {
      const res = await api.get('/events', { params: { status } });
      setEvents(res.data.data.events || []);
    } catch (err) {
      message.error(extractErrorMessage(err, 'Failed to fetch events'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents(statusFilter);
  }, [statusFilter]);

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/events/${id}`);
      message.success('Event deleted');
      fetchEvents(statusFilter);
    } catch (err) {
      message.error(extractErrorMessage(err, 'Failed to delete event'));
    }
  };

  const handleCopyPublicLink = (slug: string) => {
    const url = `${window.location.origin}/event/${slug}`;
    navigator.clipboard.writeText(url);
    message.success('Public link copied to clipboard');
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

  const columns = [
    {
      title: 'Event',
      key: 'event',
      render: (_: unknown, record: EventRecord) => (
        <div>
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
            <div className="text-xs text-red-600 mt-1">Admin note: {record.takedown_reason}</div>
          )}
        </div>
      ),
    },
    {
      title: 'Schedule',
      key: 'schedule',
      render: (_: unknown, record: EventRecord) => (
        <div className="text-sm">
          <div>{formatEventDate(record.event_date)}</div>
          <div className="text-xs text-slate-500">
            {formatTime12h(record.start_time)} – {formatTime12h(record.end_time)}
          </div>
        </div>
      ),
    },
    {
      title: 'Mode',
      dataIndex: 'event_mode',
      key: 'mode',
      render: (mode: string) => (
        <Tag color={mode === 'online' ? 'cyan' : 'geekblue'}>
          {mode === 'online' ? 'Online' : 'Offline'}
        </Tag>
      ),
    },
    {
      title: 'Registrations',
      key: 'regs',
      render: (_: unknown, record: EventRecord) => (
        <span>
          <strong>{record.total_registrations || 0}</strong> / {record.max_capacity}
        </span>
      ),
    },
    {
      title: 'Status',
      key: 'status',
      render: (_: unknown, record: EventRecord) => {
        const badge = STATUS_BADGE_MAP[record.status] || { label: record.status, color: 'default' };
        return <Tag color={badge.color}>{badge.label}</Tag>;
      },
    },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: unknown, record: EventRecord) => (
        <Space size="small">
          <Button type="primary" size="small" onClick={() => navigate(`/dashboard/events/${record.id}`)}>
            Open Studio
          </Button>
          {record.status === 'published' && (
            <>
              <Button
                size="small"
                icon={<Copy size={12} />}
                onClick={() => handleCopyPublicLink(record.slug)}
                title="Copy public URL"
              />
              <Link to={`/event/${record.slug}`} target="_blank">
                <Button size="small" icon={<ExternalLink size={12} />} title="Open public page" />
              </Link>
            </>
          )}
          <Popconfirm
            title="Delete this event?"
            description="This removes the event, landing page, and all its registrations."
            onConfirm={() => handleDelete(record.id)}
            okButtonProps={{ danger: true }}
          >
            <Button size="small" danger icon={<Trash2 size={12} />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <Title level={3} className="!mb-1">
            Your Events
          </Title>
          <Text type="secondary">Manage event details, landing pages, forms, and attendees.</Text>
        </div>
        <Button
          type="primary"
          icon={<Plus size={16} />}
          onClick={() => navigate('/dashboard/events/new')}
          className="bg-slate-900 flex items-center gap-1.5"
        >
          Create Event
        </Button>
      </div>

      <Card className="border-slate-200 rounded-xl">
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <Input
            prefix={<Search size={15} className="text-slate-400" />}
            placeholder="Search by title, slug, or category..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            allowClear
            className="sm:max-w-xs"
          />
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            className="w-full sm:w-44"
            options={[
              { value: 'all', label: 'All Statuses' },
              { value: 'published', label: 'Published' },
              { value: 'draft', label: 'Draft' },
              { value: 'closed', label: 'Closed' },
              { value: 'cancelled', label: 'Cancelled' },
            ]}
          />
        </div>

        {filtered.length === 0 && !loading ? (
          <Empty description="No matching events found" image={Empty.PRESENTED_IMAGE_SIMPLE}>
            <Button type="primary" onClick={() => navigate('/dashboard/events/new')}>
              Create New Event
            </Button>
          </Empty>
        ) : (
          <Table
            rowKey="id"
            loading={loading}
            dataSource={filtered}
            columns={columns}
            pagination={{ pageSize: 10 }}
            scroll={{ x: 780 }}
          />
        )}
      </Card>
    </div>
  );
};
