import React, { useState } from 'react';
import { Button, Card, DatePicker, Input, InputNumber, message, Tag } from 'antd';
import { Plus, Save, Trash2 } from 'lucide-react';
import dayjs from 'dayjs';
import type { EventDetailResponse, EventRecord, TicketCategory } from '../../types';
import { api, extractErrorMessage } from '../../utils/api';

interface TicketsManagerProps {
  event: EventRecord;
  initialTickets: TicketCategory[];
  onSaved: (detail: EventDetailResponse) => void;
}

export const TicketsManager: React.FC<TicketsManagerProps> = ({
  event,
  initialTickets,
  onSaved,
}) => {
  const [maxCapacity, setMaxCapacity] = useState<number>(event.max_capacity || 100);
  const [regStart, setRegStart] = useState<dayjs.Dayjs | null>(
    event.registration_start ? dayjs(event.registration_start) : null
  );
  const [regEnd, setRegEnd] = useState<dayjs.Dayjs | null>(
    event.registration_end ? dayjs(event.registration_end) : null
  );
  const [tickets, setTickets] = useState<TicketCategory[]>(
    initialTickets.length > 0
      ? initialTickets
      : [{ name: 'General Pass', description: 'Free entry pass', quantity: event.max_capacity || 100 }]
  );
  const [saving, setSaving] = useState(false);

  const addTicket = () => {
    setTickets((prev) => [
      ...prev,
      { name: '', description: '', quantity: 50, sold_count: 0 },
    ]);
  };

  const updateTicket = (index: number, patch: Partial<TicketCategory>) => {
    setTickets((prev) => prev.map((t, i) => (i === index ? { ...t, ...patch } : t)));
  };

  const handleSave = async () => {
    if (tickets.length === 0) {
      message.error('Add at least one ticket category');
      return;
    }
    for (const t of tickets) {
      if (!t.name.trim()) {
        message.error('Every ticket category needs a name');
        return;
      }
      if (!t.quantity || t.quantity < 1) {
        message.error(`Quantity for "${t.name}" must be at least 1`);
        return;
      }
    }
    if (regStart && regEnd && regEnd.isBefore(regStart)) {
      message.error('Registration end date must be after start date');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        max_capacity: maxCapacity,
        registration_start: regStart ? regStart.toISOString() : null,
        registration_end: regEnd ? regEnd.toISOString() : null,
        tickets: tickets.map((t) => ({
          id: t.id,
          name: t.name.trim(),
          description: t.description || '',
          quantity: Number(t.quantity),
        })),
      };
      const res = await api.put(`/events/${event.id}/tickets`, payload);
      onSaved(res.data.data);
      setTickets(res.data.data.tickets);
      message.success('Ticket categories and capacity updated');
    } catch (err) {
      message.error(extractErrorMessage(err, 'Failed to save tickets'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3">
        <div>
          <div className="font-semibold text-slate-900">Ticket Categories &amp; Capacity</div>
          <div className="text-xs text-slate-500">
            All tickets are free. Registrations stop automatically once seats run out or end date passes.
          </div>
        </div>
        <Button
          type="primary"
          icon={<Save size={14} />}
          loading={saving}
          onClick={handleSave}
          className="bg-slate-900"
        >
          Save Tickets &amp; Window
        </Button>
      </div>

      <Card title="Event Registration Limits & Dates" size="small" className="border-slate-200 rounded-xl">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <div className="text-xs font-medium text-slate-600 mb-1">
              Maximum Event Capacity
            </div>
            <InputNumber
              min={1}
              max={1000000}
              value={maxCapacity}
              onChange={(v) => setMaxCapacity(v || 1)}
              className="w-full"
            />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-600 mb-1">
              Registration Starts (Optional)
            </div>
            <DatePicker
              showTime
              className="w-full"
              value={regStart}
              onChange={setRegStart}
              placeholder="Immediately on publish"
            />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-600 mb-1">
              Registration Ends (Optional)
            </div>
            <DatePicker
              showTime
              className="w-full"
              value={regEnd}
              onChange={setRegEnd}
              placeholder="Until event starts"
            />
          </div>
        </div>
      </Card>

      <Card
        title="Ticket Categories"
        size="small"
        className="border-slate-200 rounded-xl"
        extra={
          <Button size="small" icon={<Plus size={13} />} onClick={addTicket}>
            Add Category
          </Button>
        }
      >
        <div className="space-y-3">
          {tickets.map((ticket, index) => {
            const sold = ticket.sold_count || 0;
            return (
              <div
                key={ticket.id || `new-${index}`}
                className="p-4 border border-slate-200 rounded-xl bg-slate-50 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-slate-900">
                      {ticket.name || `Category #${index + 1}`}
                    </span>
                    <Tag color="green">Free</Tag>
                    {ticket.id && (
                      <Tag color="blue">
                        {sold} claimed · {Math.max(0, ticket.quantity - sold)} remaining
                      </Tag>
                    )}
                  </div>
                  <Button
                    size="small"
                    danger
                    disabled={sold > 0 || tickets.length === 1}
                    icon={<Trash2 size={13} />}
                    onClick={() => setTickets((prev) => prev.filter((_, i) => i !== index))}
                    title={sold > 0 ? 'Cannot remove a ticket with existing registrations' : 'Remove'}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                  <div className="md:col-span-4">
                    <div className="text-xs text-slate-500 mb-1">Category Name</div>
                    <Input
                      value={ticket.name}
                      onChange={(e) => updateTicket(index, { name: e.target.value })}
                      placeholder="e.g. Student Pass"
                    />
                  </div>
                  <div className="md:col-span-5">
                    <div className="text-xs text-slate-500 mb-1">Description</div>
                    <Input
                      value={ticket.description}
                      onChange={(e) => updateTicket(index, { description: e.target.value })}
                      placeholder="Who is this pass for?"
                    />
                  </div>
                  <div className="md:col-span-3">
                    <div className="text-xs text-slate-500 mb-1">Seat Quantity</div>
                    <InputNumber
                      min={Math.max(1, sold)}
                      max={1000000}
                      value={ticket.quantity}
                      onChange={(v) => updateTicket(index, { quantity: v || 1 })}
                      className="w-full"
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
};
