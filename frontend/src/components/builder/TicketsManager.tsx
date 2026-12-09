import React, { useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { EventDetailResponse, EventRecord, TicketCategory } from '../../types';
import { api, extractErrorMessage } from '../../utils/api';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';

interface TicketsManagerProps {
  event: EventRecord;
  initialTickets: TicketCategory[];
  onSaved: (detail: EventDetailResponse) => void;
}

function toDatetimeLocalValue(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const TicketsManager: React.FC<TicketsManagerProps> = ({
  event,
  initialTickets,
  onSaved,
}) => {
  const [maxCapacity, setMaxCapacity] = useState<number>(event.max_capacity || 100);
  const [regStart, setRegStart] = useState<string>(toDatetimeLocalValue(event.registration_start));
  const [regEnd, setRegEnd] = useState<string>(toDatetimeLocalValue(event.registration_end));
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
      toast.error('Add at least one ticket category');
      return;
    }
    for (const t of tickets) {
      if (!t.name.trim()) {
        toast.error('Every ticket category needs a name');
        return;
      }
      if (!t.quantity || t.quantity < 1) {
        toast.error(`Quantity for "${t.name}" must be at least 1`);
        return;
      }
    }
    if (regStart && regEnd && new Date(regEnd) <= new Date(regStart)) {
      toast.error('Registration end date must be after start date');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        max_capacity: maxCapacity,
        registration_start: regStart ? new Date(regStart).toISOString() : null,
        registration_end: regEnd ? new Date(regEnd).toISOString() : null,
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
      toast.success('Ticket categories and capacity updated');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to save tickets'));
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
        <Button size="sm" disabled={saving} onClick={handleSave}>
          <Save size={14} />
          <span>{saving ? 'Saving...' : 'Save Tickets & Window'}</span>
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Event Registration Limits &amp; Dates</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <div className="text-xs font-medium text-slate-600 mb-1">Maximum Event Capacity</div>
            <Input
              type="number"
              min={1}
              max={1000000}
              value={maxCapacity}
              onChange={(e) => setMaxCapacity(Number(e.target.value) || 1)}
            />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-600 mb-1">
              Registration Starts (Optional)
            </div>
            <Input
              type="datetime-local"
              value={regStart}
              onChange={(e) => setRegStart(e.target.value)}
            />
          </div>
          <div>
            <div className="text-xs font-medium text-slate-600 mb-1">
              Registration Ends (Optional)
            </div>
            <Input
              type="datetime-local"
              value={regEnd}
              onChange={(e) => setRegEnd(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm">Ticket Categories</CardTitle>
          <Button type="button" size="sm" variant="outline" onClick={addTicket}>
            <Plus size={13} />
            <span>Add Category</span>
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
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
                    <Badge variant="green">Free</Badge>
                    {ticket.id && (
                      <Badge variant="blue">
                        {sold} claimed · {Math.max(0, ticket.quantity - sold)} remaining
                      </Badge>
                    )}
                  </div>
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    className="h-8 w-8 text-red-600"
                    disabled={sold > 0 || tickets.length === 1}
                    onClick={() => setTickets((prev) => prev.filter((_, i) => i !== index))}
                    title={sold > 0 ? 'Cannot remove a ticket with existing registrations' : 'Remove'}
                  >
                    <Trash2 size={13} />
                  </Button>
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
                    <Input
                      type="number"
                      min={Math.max(1, sold)}
                      max={1000000}
                      value={ticket.quantity}
                      onChange={(e) => updateTicket(index, { quantity: Number(e.target.value) || 1 })}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
};
