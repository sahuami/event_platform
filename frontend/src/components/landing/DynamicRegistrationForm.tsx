import React, { useState } from 'react';
import { Upload } from 'lucide-react';
import type { FormFieldConfig, TicketCategory } from '../../types';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import { Alert } from '../ui/alert';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';

interface DynamicRegistrationFormProps {
  fields: FormFieldConfig[];
  tickets: TicketCategory[];
  registrationOpen: boolean;
  closedReason?: string | null;
  primaryColor?: string;
  buttonStyle?: 'rounded' | 'pill' | 'sharp';
  previewMode?: boolean;
  onSubmitRegistration?: (payload: {
    ticketCategoryId: number;
    responses: Record<string, any>;
    files: Record<string, File>;
  }) => Promise<void>;
}

export const DynamicRegistrationForm: React.FC<DynamicRegistrationFormProps> = ({
  fields,
  tickets,
  registrationOpen,
  closedReason,
  primaryColor = '#2563eb',
  buttonStyle = 'rounded',
  previewMode = false,
  onSubmitRegistration,
}) => {
  const availableTickets = tickets.filter(
    (t) => (t.remaining ?? t.quantity - (t.sold_count || 0)) > 0
  );

  const [selectedTicketId, setSelectedTicketId] = useState<number | undefined>(
    availableTickets[0]?.id ?? tickets[0]?.id
  );
  const [values, setValues] = useState<Record<string, any>>({});
  const [selectedFiles, setSelectedFiles] = useState<Record<string, File>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const radiusClass =
    buttonStyle === 'pill'
      ? 'rounded-full'
      : buttonStyle === 'sharp'
        ? 'rounded-none'
        : 'rounded-lg';

  const setFieldValue = (key: string, val: any) => {
    setValues((prev) => ({ ...prev, [key]: val }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRe = /^[0-9+\-\s()]{7,20}$/;

    if (!selectedTicketId) {
      errors._ticket = 'Please choose a ticket category';
    }

    for (const f of fields) {
      const val = values[f.field_key];
      if (f.field_type === 'file') {
        if (f.is_required && !selectedFiles[f.field_key]) {
          errors[f.field_key] = `${f.label} is required`;
        }
        continue;
      }

      if (f.field_type === 'checkbox') {
        const arr = Array.isArray(val) ? val : [];
        if (f.is_required && arr.length === 0) {
          errors[f.field_key] = `Select at least one option for ${f.label}`;
        }
        continue;
      }

      const str = val === undefined || val === null ? '' : String(val).trim();
      if (f.is_required && !str) {
        errors[f.field_key] = `${f.label} is required`;
        continue;
      }
      if (!str) continue;

      if (f.field_type === 'email' && !emailRe.test(str)) {
        errors[f.field_key] = 'Enter a valid email address';
      }
      if (f.field_type === 'phone' && !phoneRe.test(str)) {
        errors[f.field_key] = 'Enter a valid phone number';
      }
      if (f.field_type === 'number') {
        const n = Number(str);
        if (Number.isNaN(n)) {
          errors[f.field_key] = 'Must be a valid number';
        } else {
          if (f.validation_rules?.min != null && n < f.validation_rules.min) {
            errors[f.field_key] = `Minimum value is ${f.validation_rules.min}`;
          }
          if (f.validation_rules?.max != null && n > f.validation_rules.max) {
            errors[f.field_key] = `Maximum value is ${f.validation_rules.max}`;
          }
        }
      }
      if (['short_text', 'long_text'].includes(f.field_type)) {
        if (f.validation_rules?.minLength && str.length < f.validation_rules.minLength) {
          errors[f.field_key] = `Minimum ${f.validation_rules.minLength} characters`;
        }
        if (f.validation_rules?.maxLength && str.length > f.validation_rules.maxLength) {
          errors[f.field_key] = `Maximum ${f.validation_rules.maxLength} characters`;
        }
      }
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (previewMode || !onSubmitRegistration) return;
    setSubmitError(null);
    if (!validateForm() || !selectedTicketId) return;

    setSubmitting(true);
    try {
      const normalizedResponses: Record<string, any> = {};
      for (const field of fields) {
        if (field.field_type === 'file') {
          normalizedResponses[field.field_key] = selectedFiles[field.field_key]?.name || '';
        } else {
          normalizedResponses[field.field_key] = values[field.field_key] ?? '';
        }
      }

      await onSubmitRegistration({
        ticketCategoryId: Number(selectedTicketId),
        responses: normalizedResponses,
        files: selectedFiles,
      });
    } catch (err: any) {
      setSubmitError(err?.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (!registrationOpen && !previewMode) {
    return (
      <Alert
        variant="warning"
        title="Registrations Closed"
        description={closedReason || 'Registrations are currently unavailable for this event.'}
      />
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {submitError && <Alert variant="error" description={submitError} />}

      <div className="space-y-2">
        <Label>Select Ticket Category *</Label>
        <div className="space-y-2">
          {tickets.map((ticket, idx) => {
            const ticketKey = ticket.id ?? idx;
            const remaining =
              ticket.remaining ?? Math.max(0, ticket.quantity - (ticket.sold_count || 0));
            const soldOut = remaining <= 0;
            const isSelected = selectedTicketId === ticket.id;

            return (
              <label
                key={ticketKey}
                className={`flex items-center justify-between gap-3 border rounded-lg px-3.5 py-2.5 cursor-pointer transition-colors ${
                  isSelected
                    ? 'border-slate-900 bg-slate-50'
                    : 'border-slate-200 hover:border-slate-400'
                } ${soldOut && !previewMode ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <input
                    type="radio"
                    name="ticket_category_id"
                    disabled={soldOut && !previewMode}
                    checked={isSelected}
                    onChange={() => ticket.id && setSelectedTicketId(ticket.id)}
                    className="accent-slate-900"
                  />
                  <div className="min-w-0">
                    <div className="font-medium text-slate-900 text-sm">{ticket.name}</div>
                    {ticket.description && (
                      <div className="text-xs text-slate-500">{ticket.description}</div>
                    )}
                  </div>
                </div>
                <span
                  className={`text-xs font-medium px-2 py-0.5 rounded shrink-0 ${
                    soldOut ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  {soldOut ? 'Sold out' : `${remaining} left · Free`}
                </span>
              </label>
            );
          })}
        </div>
        {fieldErrors._ticket && <p className="text-xs text-red-600">{fieldErrors._ticket}</p>}
      </div>

      {fields.map((field) => {
        const err = fieldErrors[field.field_key];
        const val = values[field.field_key];

        return (
          <div key={field.field_key} className="space-y-1.5">
            <Label>
              {field.label}
              {field.is_required && <span className="text-red-500 ml-0.5">*</span>}
            </Label>

            {field.field_type === 'long_text' ? (
              <Textarea
                rows={3}
                value={val || ''}
                placeholder={field.placeholder || ''}
                onChange={(e) => setFieldValue(field.field_key, e.target.value)}
              />
            ) : field.field_type === 'dropdown' ? (
              <Select
                value={val || ''}
                onValueChange={(next) => setFieldValue(field.field_key, next)}
              >
                <SelectTrigger>
                  <SelectValue placeholder={field.placeholder || 'Select an option'} />
                </SelectTrigger>
                <SelectContent>
                  {(field.options || []).map((opt) => (
                    <SelectItem key={opt} value={opt}>
                      {opt}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : field.field_type === 'radio' ? (
              <div className="flex flex-wrap gap-3 pt-1">
                {(field.options || []).map((opt) => (
                  <label key={opt} className="inline-flex items-center gap-1.5 text-sm cursor-pointer">
                    <input
                      type="radio"
                      name={field.field_key}
                      checked={val === opt}
                      onChange={() => setFieldValue(field.field_key, opt)}
                      className="accent-slate-900"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            ) : field.field_type === 'checkbox' ? (
              <div className="flex flex-wrap gap-3 pt-1">
                {(field.options || []).map((opt) => {
                  const arr: string[] = Array.isArray(val) ? val : [];
                  const checked = arr.includes(opt);
                  return (
                    <label
                      key={opt}
                      className="inline-flex items-center gap-1.5 text-sm cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? [...arr, opt]
                            : arr.filter((x) => x !== opt);
                          setFieldValue(field.field_key, next);
                        }}
                        className="accent-slate-900"
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>
            ) : field.field_type === 'file' ? (
              <label className="flex items-center gap-2 border border-dashed border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-600 cursor-pointer hover:bg-slate-50">
                <Upload size={14} />
                <span>
                  {selectedFiles[field.field_key]
                    ? selectedFiles[field.field_key].name
                    : 'Upload File (Image/PDF, max 5MB)'}
                </span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      setSelectedFiles((prev) => ({ ...prev, [field.field_key]: file }));
                      setFieldValue(field.field_key, file.name);
                    }
                  }}
                />
              </label>
            ) : (
              <Input
                type={
                  field.field_type === 'email'
                    ? 'email'
                    : field.field_type === 'number'
                      ? 'number'
                      : field.field_type === 'date'
                        ? 'date'
                        : field.field_type === 'phone'
                          ? 'tel'
                          : 'text'
                }
                value={val ?? ''}
                placeholder={field.placeholder || ''}
                min={field.validation_rules?.min ?? undefined}
                max={field.validation_rules?.max ?? undefined}
                onChange={(e) => setFieldValue(field.field_key, e.target.value)}
              />
            )}

            {err && <p className="text-xs text-red-600">{err}</p>}
          </div>
        );
      })}

      <Button
        type="submit"
        size="lg"
        disabled={previewMode || submitting}
        style={{ backgroundColor: primaryColor }}
        className={`w-full text-white font-semibold mt-2 hover:opacity-90 ${radiusClass}`}
      >
        {previewMode
          ? 'Register (Disabled in Preview)'
          : submitting
            ? 'Submitting...'
            : 'Complete Free Registration'}
      </Button>
    </form>
  );
};
