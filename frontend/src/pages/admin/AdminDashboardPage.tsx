import React, { useEffect, useState } from 'react';
import {
  Button,
  Card,
  Col,
  Input,
  message,
  Modal,
  Row,
  Statistic,
  Switch,
  Table,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import { ExternalLink, LogOut, ShieldAlert } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api, extractErrorMessage } from '../../utils/api';
import { formatEventDate, STATUS_BADGE_MAP } from '../../utils/formatters';
import type { EventStatus } from '../../types';

const { Title, Text } = Typography;

export const AdminDashboardPage: React.FC = () => {
  const { admin, logoutAdmin } = useAuth();
  const navigate = useNavigate();

  const [overview, setOverview] = useState<any>(null);
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [takedownTarget, setTakedownTarget] = useState<any>(null);
  const [takedownReason, setTakedownReason] = useState('');
  const [moderating, setModerating] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [ovRes, orgRes, evRes] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/organizations'),
        api.get('/admin/events'),
      ]);
      setOverview(ovRes.data.data);
      setOrganizations(orgRes.data.data.organizations || []);
      setEvents(evRes.data.data.events || []);
    } catch (err) {
      message.error(extractErrorMessage(err, 'Failed to load admin console'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleToggleOrg = async (orgId: number, nextActive: boolean) => {
    try {
      await api.patch(`/admin/organizations/${orgId}/status`, { is_active: nextActive });
      message.success(`Organization ${nextActive ? 'activated' : 'deactivated'}`);
      loadAll();
    } catch (err) {
      message.error(extractErrorMessage(err, 'Failed to update organization'));
    }
  };

  const handleModerateEvent = async (eventId: number, action: 'takedown' | 'restore', reason = '') => {
    setModerating(true);
    try {
      await api.patch(`/admin/events/${eventId}/moderate`, { action, reason });
      message.success(action === 'takedown' ? 'Event taken down' : 'Event restored');
      setTakedownTarget(null);
      setTakedownReason('');
      loadAll();
    } catch (err) {
      message.error(extractErrorMessage(err, 'Moderation failed'));
    } finally {
      setModerating(false);
    }
  };

  const orgColumns = [
    {
      title: 'Organization',
      key: 'org',
      render: (_: unknown, r: any) => (
        <div>
          <div className="font-semibold text-slate-900">{r.name}</div>
          <div className="text-xs text-slate-500">{r.email} · {r.phone}</div>
        </div>
      ),
    },
    {
      title: 'Events',
      dataIndex: 'events_count',
      key: 'events',
    },
    {
      title: 'Registrations',
      dataIndex: 'registrations_count',
      key: 'regs',
    },
    {
      title: 'Status',
      key: 'active',
      render: (_: unknown, r: any) => (
        <Tag color={r.is_active ? 'green' : 'red'}>
          {r.is_active ? 'Active' : 'Deactivated'}
        </Tag>
      ),
    },
    {
      title: 'Toggle Access',
      key: 'toggle',
      render: (_: unknown, r: any) => (
        <Switch
          checked={Boolean(r.is_active)}
          onChange={(checked) => handleToggleOrg(r.id, checked)}
        />
      ),
    },
  ];

  const eventColumns = [
    {
      title: 'Event',
      key: 'title',
      render: (_: unknown, r: any) => (
        <div>
          <div className="font-semibold text-slate-900">{r.title}</div>
          <div className="text-xs text-slate-500">
            By {r.organization_name} · {formatEventDate(r.event_date)}
          </div>
          {r.takedown_reason && (
            <div className="text-xs text-red-600 mt-1">Reason: {r.takedown_reason}</div>
          )}
        </div>
      ),
    },
    {
      title: 'Registrations',
      key: 'regs',
      render: (_: unknown, r: any) => (
        <span>
          {r.total_registrations} / {r.max_capacity}
        </span>
      ),
    },
    {
      title: 'Reports',
      dataIndex: 'reports_count',
      key: 'reports',
      render: (count: number) =>
        count > 0 ? <Tag color="red">{count} report(s)</Tag> : <Tag>0</Tag>,
    },
    {
      title: 'Status',
      key: 'status',
      render: (_: unknown, r: any) => {
        const badge = STATUS_BADGE_MAP[r.status as EventStatus] || {
          label: r.status,
          color: 'default',
        };
        return <Tag color={badge.color}>{badge.label}</Tag>;
      },
    },
    {
      title: 'Moderation',
      key: 'actions',
      render: (_: unknown, r: any) => (
        <div className="flex items-center gap-2">
          {r.status === 'published' && (
            <Link to={`/event/${r.slug}`} target="_blank">
              <Button size="small" icon={<ExternalLink size={12} />} />
            </Link>
          )}
          {r.status !== 'taken_down' ? (
            <Button
              size="small"
              danger
              icon={<ShieldAlert size={12} />}
              onClick={() => {
                setTakedownTarget(r);
                setTakedownReason('');
              }}
            >
              Take Down
            </Button>
          ) : (
            <Button
              size="small"
              onClick={() => handleModerateEvent(r.id, 'restore')}
            >
              Restore
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-slate-900 text-white px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center font-bold text-sm">
            AD
          </div>
          <div>
            <div className="font-semibold text-sm">EventDesk Admin Panel</div>
            <div className="text-[11px] text-slate-400">{admin?.email}</div>
          </div>
        </div>
        <Button
          size="small"
          icon={<LogOut size={13} />}
          onClick={() => {
            logoutAdmin();
            navigate('/admin/login');
          }}
        >
          Sign out
        </Button>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-6">
        <div>
          <Title level={3} className="!mb-1">
            Platform Overview
          </Title>
          <Text type="secondary">
            Monitor all organizations, published events, total registrations, and moderation reports.
          </Text>
        </div>

        <Row gutter={[16, 16]}>
          <Col xs={12} md={6}>
            <Card className="border-slate-200 rounded-xl">
              <Statistic
                title="Organizations"
                value={overview?.totalOrganizations || 0}
                suffix={<span className="text-xs text-slate-400">({overview?.activeOrganizations || 0} active)</span>}
              />
            </Card>
          </Col>
          <Col xs={12} md={6}>
            <Card className="border-slate-200 rounded-xl">
              <Statistic title="Total Events" value={overview?.totalEvents || 0} />
            </Card>
          </Col>
          <Col xs={12} md={6}>
            <Card className="border-slate-200 rounded-xl">
              <Statistic title="Total Registrations" value={overview?.totalRegistrations || 0} />
            </Card>
          </Col>
          <Col xs={12} md={6}>
            <Card className="border-slate-200 rounded-xl">
              <Statistic title="Flagged Events" value={overview?.reportedEvents || 0} />
            </Card>
          </Col>
        </Row>

        <Card className="border-slate-200 rounded-xl">
          <Tabs
            items={[
              {
                key: 'orgs',
                label: `Organizations (${organizations.length})`,
                children: (
                  <Table
                    rowKey="id"
                    loading={loading}
                    dataSource={organizations}
                    columns={orgColumns}
                    scroll={{ x: 640 }}
                  />
                ),
              },
              {
                key: 'events',
                label: `All Events (${events.length})`,
                children: (
                  <Table
                    rowKey="id"
                    loading={loading}
                    dataSource={events}
                    columns={eventColumns}
                    scroll={{ x: 700 }}
                  />
                ),
              },
            ]}
          />
        </Card>
      </main>

      <Modal
        open={Boolean(takedownTarget)}
        title={`Take Down Event: ${takedownTarget?.title || ''}`}
        onCancel={() => setTakedownTarget(null)}
        onOk={() => handleModerateEvent(takedownTarget.id, 'takedown', takedownReason)}
        okText="Take Down Event"
        okButtonProps={{ danger: true, loading: moderating }}
      >
        <p className="text-sm text-slate-600 mb-2">
          Provide a reason for taking down this event. The organizer will see this note and the public page will be disabled.
        </p>
        <Input.TextArea
          rows={3}
          value={takedownReason}
          onChange={(e) => setTakedownReason(e.target.value)}
          placeholder="e.g. Reported as spam or misleading information"
        />
      </Modal>
    </div>
  );
};
