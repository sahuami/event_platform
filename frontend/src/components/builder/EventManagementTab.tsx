import React, { useEffect, useState } from 'react';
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
import { toast } from 'sonner';
import type {
  EventAnalytics,
  FormFieldConfig,
  RegistrationRecord,
  TicketCategory,
} from '../../types';
import { api, extractErrorMessage, resolveAssetUrl } from '../../utils/api';
import { formatDateTime } from '../../utils/formatters';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Progress } from '../ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { Sheet, SheetContent, SheetTitle } from '../ui/sheet';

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
  const [ticketFilter, setTicketFilter] = useState<string>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedParticipant, setSelectedParticipant] = useState<RegistrationRecord | null>(null);

  const pageSize = 15;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  const buildFilterParams = () => {
    const params: Record<string, string | number> = {
      page,
      limit: pageSize,
    };
    if (search.trim()) params.search = search.trim();
    if (ticketFilter && ticketFilter !== 'all') params.ticketCategoryId = ticketFilter;
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;
    return params;
  };

  const fetchAnalytics = async () => {
    try {
      const res = await api.get(`/events/${eventId}/analytics`);
      setAnalytics(res.data.data);
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to load analytics'));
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
      toast.error(extractErrorMessage(err, 'Failed to fetch participants'));
    } finally {
      setLoadingRegs(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [eventId]);

  useEffect(() => {
    fetchRegistrations();
  }, [eventId, page, ticketFilter, startDate, endDate]);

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
      toast.error(extractErrorMessage(err, 'Failed to export CSV'));
    } finally {
      setExporting(false);
    }
  };

  const fieldLabelMap = new Map(formFields.map((f) => [f.field_key, f.label]));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-5">
            <div className="text-xs font-medium text-slate-500">Total Registrations</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              {analytics?.totalRegistrations || 0}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="text-xs font-medium text-slate-500">Maximum Capacity</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              {analytics?.maxCapacity || 0}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="text-xs font-medium text-slate-500">Seats Remaining</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              {analytics?.seatsRemaining || 0}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-sm">Registrations by Ticket Category</CardTitle>
          </CardHeader>
          <CardContent>
            {analytics && analytics.ticketBreakdown.length > 0 ? (
              <div className="space-y-4">
                {analytics.ticketBreakdown.map((tb) => {
                  const pct = tb.quantity > 0 ? Math.round((tb.soldCount / tb.quantity) * 100) : 0;
                  return (
                    <div key={tb.id}>
                      <div className="flex justify-between text-sm mb-1.5">
                        <span className="font-medium text-slate-800">{tb.name}</span>
                        <span className="text-slate-600 text-xs">
                          {tb.soldCount} / {tb.quantity} ({tb.remaining} left)
                        </span>
                      </div>
                      <Progress value={pct} />
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-sm text-slate-500 py-8 text-center">No ticket categories</div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-sm">Registrations Over Time</CardTitle>
          </CardHeader>
          <CardContent>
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
              <div className="text-sm text-slate-500 py-14 text-center">
                Chart will populate as participants register
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Participants ({total})</CardTitle>
          <Button variant="outline" size="sm" disabled={exporting} onClick={handleExportCsv}>
            <Download size={14} />
            <span>{exporting ? 'Exporting...' : 'Export CSV'}</span>
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-3 items-center">
            <div className="relative w-full sm:w-64">
              <Search size={14} className="text-slate-400 absolute left-3 top-3" />
              <Input
                placeholder="Search name, email, phone, or ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    setPage(1);
                    fetchRegistrations();
                  }
                }}
                className="pl-9"
              />
            </div>

            <Button
              variant="outline"
              onClick={() => {
                setPage(1);
                fetchRegistrations();
              }}
            >
              Search
            </Button>

            <div className="w-full sm:w-48">
              <Select
                value={ticketFilter}
                onValueChange={(v) => {
                  setPage(1);
                  setTicketFilter(v);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Ticket Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Ticket Categories</SelectItem>
                  {tickets
                    .filter((t) => t.id)
                    .map((t) => (
                      <SelectItem key={t.id} value={String(t.id)}>
                        {t.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <Input
              type="date"
              className="w-36"
              value={startDate}
              onChange={(e) => {
                setPage(1);
                setStartDate(e.target.value);
              }}
              title="From date"
            />
            <Input
              type="date"
              className="w-36"
              value={endDate}
              onChange={(e) => {
                setPage(1);
                setEndDate(e.target.value);
              }}
              title="To date"
            />
          </div>

          {loadingRegs ? (
            <div className="py-10 text-center text-sm text-slate-500">Loading participants...</div>
          ) : registrations.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">No participants found</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="py-3 pr-4">Reg ID</th>
                    <th className="py-3 pr-4">Participant</th>
                    <th className="py-3 pr-4">Phone</th>
                    <th className="py-3 pr-4">Ticket</th>
                    <th className="py-3 pr-4">Registered At</th>
                    <th className="py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {registrations.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="py-3 pr-4">
                        <code className="text-xs font-semibold text-blue-700">
                          {r.registration_code}
                        </code>
                      </td>
                      <td className="py-3 pr-4">
                        <div className="font-medium text-slate-900">{r.participant_name}</div>
                        <div className="text-xs text-slate-500">{r.participant_email}</div>
                      </td>
                      <td className="py-3 pr-4 text-slate-700">{r.participant_phone || '—'}</td>
                      <td className="py-3 pr-4">
                        <Badge variant="blue">{r.ticket_name}</Badge>
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-500 whitespace-nowrap">
                        {formatDateTime(r.created_at)}
                      </td>
                      <td className="py-3 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedParticipant(r)}
                        >
                          <Eye size={13} />
                          <span>View</span>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs text-slate-600">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Sheet
        open={Boolean(selectedParticipant)}
        onOpenChange={(open) => !open && setSelectedParticipant(null)}
      >
        <SheetContent>
          <SheetTitle className="text-lg font-semibold text-slate-900 mb-4">
            {selectedParticipant ? `Participant: ${selectedParticipant.participant_name}` : ''}
          </SheetTitle>

          {selectedParticipant && (
            <div className="space-y-5 text-sm">
              <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
                <div className="flex justify-between p-3">
                  <span className="text-slate-500">Registration ID</span>
                  <code className="font-semibold text-blue-700">
                    {selectedParticipant.registration_code}
                  </code>
                </div>
                <div className="flex justify-between p-3">
                  <span className="text-slate-500">Ticket Category</span>
                  <Badge variant="blue">{selectedParticipant.ticket_name}</Badge>
                </div>
                <div className="flex justify-between p-3">
                  <span className="text-slate-500">Registered At</span>
                  <span>{formatDateTime(selectedParticipant.created_at)}</span>
                </div>
              </div>

              <div>
                <div className="font-semibold text-slate-800 mb-2">Submitted Form Responses</div>
                <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
                  {Object.entries(selectedParticipant.form_responses || {}).map(([key, val]) => {
                    const label = fieldLabelMap.get(key) || key;
                    const display = Array.isArray(val) ? val.join(', ') : String(val || '—');
                    const isUpload = typeof val === 'string' && val.startsWith('/uploads/');
                    return (
                      <div key={key} className="p-3 space-y-1">
                        <div className="text-xs font-medium text-slate-500">{label}</div>
                        {isUpload ? (
                          <a
                            href={resolveAssetUrl(val)}
                            target="_blank"
                            rel="noreferrer"
                            className="text-blue-600 underline font-medium"
                          >
                            View Uploaded File
                          </a>
                        ) : (
                          <div className="text-slate-900 break-words">{display}</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
};
