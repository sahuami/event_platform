import React, { useEffect, useState } from 'react';
import {
  Button,
  Card,
  Col,
  DatePicker,
  Descriptions,
  Drawer,
  Empty,
  Input,
  message,
  Progress,
  Row,
  Select,
  Statistic,
  Table,
  Tag,
} from 'antd';
import { Download, Eye, Search } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type dayjs from 'dayjs';
import type { EventAnalytics, FormFieldConfig, RegistrationRecord, TicketCategory } from '../../types';
import { api, extractErrorMessage, resolveAssetUrl } from '../../utils/api';
import { formatDateTime } from '../../utils/formatters';

const { RangePicker } = DatePicker;

interface EventManagementTabProps {
  eventId: number;
  eventSlug: string;
  tickets: TicketCategory[];
  formFields: FormFieldConfig[];
}

export const EventManagementTab: React.FC<EventManagementTabProps> = ({
  eventId,
  eventSlug,
  tickets,
  formFields,
}) => {
  const [analytics, setAnalytics] = useState<EventAnalytics | null>(null);
  const [registrations, setRegistrations] = useState<RegistrationRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loadingRegs, setLoadingRegs] = useState(true);
  const [exporting, setExporting] = useState(false);

  const [search, setSearch] = useState('');
  const [ticketFilter, setTicketFilter] = useState<string>('');
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null] | null>(null);
  const [selectedParticipant, setSelectedParticipant] = useState<RegistrationRecord | null>(null);

  const buildFilterParams = () => {
    const params: Record<string, string | number> = {
      page,
      limit: 15,
    };
    if (search.trim()) params.search = search.trim();
    if (ticketFilter) params.ticketCategoryId = ticketFilter;
    if (dateRange?.[0]) params.startDate = dateRange[0].format('YYYY-MM-DD');
    if (dateRange?.[1]) params.endDate = dateRange[1].format('YYYY-MM-DD');
    return params;
  };

  const fetchAnalytics = async () => {
    try {
      const res = await api.get(`/events/${eventId}/analytics`);
      setAnalytics(res.data.data);
    } catch (err) {
      message.error(extractErrorMessage(err, 'Failed to load analytics'));
    }
  };

  const fetchRegistrations = async () => {
    setLoadingRegs(true);
    try {
      const res = await api.get(`/events/${eventId}/registrations`, {
        params: buildFilterParams(),
      });
      setRegistrations(res.data.data.items || []);
      setTotal(res.data.data.total || 0);
    } catch (err) {
      message.error(extractErrorMessage(err, 'Failed to fetch participants'));
    } finally {
      setLoadingRegs(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [eventId]);

  useEffect(() => {
    fetchRegistrations();
  }, [eventId, page, ticketFilter, dateRange]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const res = await api.get(`/events/${eventId}/registrations/export`, {
        params: buildFilterParams(),
        responseType: 'blob',
      });
      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${eventSlug}-participants.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      message.error(extractErrorMessage(err, 'Failed to export CSV'));
    } finally {
      setExporting(false);
    }
  };

  const fieldLabelMap = new Map(formFields.map((f) => [f.field_key, f.label]));

  const columns = [
    {
      title: 'Reg ID',
      dataIndex: 'registration_code',
      key: 'code',
      render: (val: string) => <code className="text-xs font-semibold text-blue-700">{val}</code>,
    },
    {
      title: 'Participant',
      key: 'participant',
      render: (_: unknown, r: RegistrationRecord) => (
        <div>
          <div className="font-medium text-slate-900">{r.participant_name}</div>
          <div className="text-xs text-slate-500">{r.participant_email}</div>
        </div>
      ),
    },
    {
      title: 'Phone',
      dataIndex: 'participant_phone',
      key: 'phone',
      render: (val: string | null) => val || '—',
    },
    {
      title: 'Ticket',
      dataIndex: 'ticket_name',
      key: 'ticket',
      render: (val: string) => <Tag color="blue">{val}</Tag>,
    },
    {
      title: 'Registered At',
      dataIndex: 'created_at',
      key: 'created',
      render: (val: string) => <span className="text-xs text-slate-500">{formatDateTime(val)}</span>,
    },
    {
      title: 'Details',
      key: 'view',
      render: (_: unknown, r: RegistrationRecord) => (
        <Button
          size="small"
          icon={<Eye size={13} />}
          onClick={() => setSelectedParticipant(r)}
        >
          View
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={8}>
          <Card className="border-slate-200 rounded-xl">
            <Statistic title="Total Registrations" value={analytics?.totalRegistrations || 0} />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card className="border-slate-200 rounded-xl">
            <Statistic title="Maximum Capacity" value={analytics?.maxCapacity || 0} />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card className="border-slate-200 rounded-xl">
            <Statistic title="Seats Remaining" value={analytics?.seatsRemaining || 0} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={10}>
          <Card title="Registrations by Ticket Category" className="border-slate-200 rounded-xl h-full">
            {analytics && analytics.ticketBreakdown.length > 0 ? (
              <div className="space-y-4">
                {analytics.ticketBreakdown.map((tb) => {
                  const pct = tb.quantity > 0 ? Math.round((tb.soldCount / tb.quantity) * 100) : 0;
                  return (
                    <div key={tb.id}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="font-medium text-slate-800">{tb.name}</span>
                        <span className="text-slate-600">
                          {tb.soldCount} / {tb.quantity} ({tb.remaining} left)
                        </span>
                      </div>
                      <Progress percent={pct} showInfo={false} strokeColor="#1d4ed8" />
                    </div>
                  );
                })}
              </div>
            ) : (
              <Empty description="No ticket categories" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            )}
          </Card>
        </Col>

        <Col xs={24} lg={14}>
          <Card title="Registrations Over Time" className="border-slate-200 rounded-xl h-full">
            {analytics && analytics.registrationsOverTime.length > 0 ? (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.registrationsOverTime}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="count"
                      stroke="#1d4ed8"
                      fill="#dbeafe"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <Empty
                description="Chart will populate as participants register"
                image={Empty.PRESENTED_IMAGE_SIMPLE}
              />
            )}
          </Card>
        </Col>
      </Row>

      <Card
        title={`Participants (${total})`}
        className="border-slate-200 rounded-xl"
        extra={
          <Button
            icon={<Download size={14} />}
            loading={exporting}
            onClick={handleExportCsv}
          >
            Export CSV
          </Button>
        }
      >
        <div className="flex flex-wrap gap-3 mb-4">
          <Input
            prefix={<Search size={14} className="text-slate-400" />}
            placeholder="Search name, email, phone, or ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onPressEnter={() => {
              setPage(1);
              fetchRegistrations();
            }}
            allowClear
            className="w-full sm:w-64"
          />
          <Button
            onClick={() => {
              setPage(1);
              fetchRegistrations();
            }}
          >
            Search
          </Button>

          <Select
            value={ticketFilter}
            onChange={(v) => {
              setPage(1);
              setTicketFilter(v);
            }}
            className="w-full sm:w-48"
            options={[
              { value: '', label: 'All Ticket Categories' },
              ...tickets
                .filter((t) => t.id)
                .map((t) => ({ value: String(t.id), label: t.name })),
            ]}
          />

          <RangePicker
            onChange={(vals) => {
              setPage(1);
              setDateRange(vals as [dayjs.Dayjs | null, dayjs.Dayjs | null] | null);
            }}
          />
        </div>

        <Table
          rowKey="id"
          loading={loadingRegs}
          dataSource={registrations}
          columns={columns}
          scroll={{ x: 680 }}
          pagination={{
            current: page,
            pageSize: 15,
            total,
            onChange: (p) => setPage(p),
          }}
        />
      </Card>

      <Drawer
        title={selectedParticipant ? `Participant: ${selectedParticipant.participant_name}` : ''}
        open={Boolean(selectedParticipant)}
        onClose={() => setSelectedParticipant(null)}
        width={480}
      >
        {selectedParticipant && (
          <div className="space-y-4">
            <Descriptions bordered column={1} size="small">
              <Descriptions.Item label="Registration ID">
                <code>{selectedParticipant.registration_code}</code>
              </Descriptions.Item>
              <Descriptions.Item label="Ticket Category">
                <Tag color="blue">{selectedParticipant.ticket_name}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Registered At">
                {formatDateTime(selectedParticipant.created_at)}
              </Descriptions.Item>
            </Descriptions>

            <div className="font-semibold text-sm text-slate-800 pt-2">Submitted Form Responses</div>
            <Descriptions bordered column={1} size="small">
              {Object.entries(selectedParticipant.form_responses || {}).map(([key, val]) => {
                const label = fieldLabelMap.get(key) || key;
                const display = Array.isArray(val) ? val.join(', ') : String(val || '—');
                const isUpload = typeof val === 'string' && val.startsWith('/uploads/');
                return (
                  <Descriptions.Item key={key} label={label}>
                    {isUpload ? (
                      <a
                        href={resolveAssetUrl(val)}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 underline"
                      >
                        View Uploaded File
                      </a>
                    ) : (
                      display
                    )}
                  </Descriptions.Item>
                );
              })}
            </Descriptions>
          </div>
        )}
      </Drawer>
    </div>
  );
};
