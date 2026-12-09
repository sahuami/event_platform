import React, { useState } from 'react';
import { Alert, Button, Checkbox, DatePicker, Form, Input, InputNumber, Radio, Select, Upload } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import type { FormFieldConfig, TicketCategory } from '../../types';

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
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<Record<string, File>>({});

  const radiusClass =
    buttonStyle === 'pill'
      ? 'rounded-full'
      : buttonStyle === 'sharp'
        ? 'rounded-none'
        : 'rounded-lg';

  const availableTickets = tickets.filter((t) => (t.remaining ?? t.quantity - (t.sold_count || 0)) > 0);

  const handleFinish = async (values: Record<string, any>) => {
    if (previewMode || !onSubmitRegistration) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const { ticket_category_id, ...rest } = values;
      const normalizedResponses: Record<string, any> = {};

      for (const field of fields) {
        const val = rest[field.field_key];
        if (field.field_type === 'date' && val && typeof val.format === 'function') {
          normalizedResponses[field.field_key] = val.format('YYYY-MM-DD');
        } else if (field.field_type === 'file') {
          normalizedResponses[field.field_key] = selectedFiles[field.field_key]?.name || '';
        } else {
          normalizedResponses[field.field_key] = val;
        }
      }

      await onSubmitRegistration({
        ticketCategoryId: Number(ticket_category_id),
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
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5">
        <Alert
          type="warning"
          showIcon
          message="Registrations Closed"
          description={closedReason || 'Registrations are currently unavailable for this event.'}
        />
      </div>
    );
  }

  return (
    <div>
      {submitError && <Alert type="error" message={submitError} showIcon className="mb-4" />}

      <Form
        form={form}
        layout="vertical"
        onFinish={handleFinish}
        initialValues={{
          ticket_category_id: availableTickets[0]?.id,
        }}
      >
        <Form.Item
          label={<span className="font-medium">Select Ticket Category</span>}
          name="ticket_category_id"
          rules={[{ required: true, message: 'Please choose a ticket category' }]}
        >
          <Radio.Group className="w-full flex flex-col gap-2">
            {tickets.map((ticket) => {
              const remaining = ticket.remaining ?? Math.max(0, ticket.quantity - (ticket.sold_count || 0));
              const soldOut = remaining <= 0;
              return (
                <Radio
                  key={ticket.id || ticket.name}
                  value={ticket.id}
                  disabled={soldOut && !previewMode}
                  className="w-full border border-slate-200 rounded-lg px-3.5 py-2.5 m-0 hover:border-slate-400 transition-colors"
                >
                  <div className="flex items-center justify-between gap-3 w-full">
                    <div>
                      <div className="font-medium text-slate-900 text-sm">{ticket.name}</div>
                      {ticket.description && (
                        <div className="text-xs text-slate-500">{ticket.description}</div>
                      )}
                    </div>
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded ${
                        soldOut ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {soldOut ? 'Sold out' : `${remaining} left · Free`}
                    </span>
                  </div>
                </Radio>
              );
            })}
          </Radio.Group>
        </Form.Item>

        {fields.map((field) => {
          const rules: any[] = [];
          if (field.is_required) {
            rules.push({ required: true, message: `${field.label} is required` });
          }
          if (field.field_type === 'email') {
            rules.push({ type: 'email', message: 'Enter a valid email address' });
          }
          if (field.field_type === 'phone') {
            rules.push({
              pattern: /^[0-9+\-\s()]{7,20}$/,
              message: 'Enter a valid phone number',
            });
          }
          if (
            (field.field_type === 'short_text' || field.field_type === 'long_text') &&
            field.validation_rules?.minLength
          ) {
            rules.push({
              min: field.validation_rules.minLength,
              message: `Minimum ${field.validation_rules.minLength} characters`,
            });
          }
          if (
            (field.field_type === 'short_text' || field.field_type === 'long_text') &&
            field.validation_rules?.maxLength
          ) {
            rules.push({
              max: field.validation_rules.maxLength,
              message: `Maximum ${field.validation_rules.maxLength} characters`,
            });
          }

          return (
            <Form.Item
              key={field.field_key}
              label={<span className="font-medium text-slate-800">{field.label}</span>}
              name={field.field_key}
              rules={rules}
            >
              {renderFieldInput(field, selectedFiles, setSelectedFiles)}
            </Form.Item>
          );
        })}

        <Button
          type="primary"
          htmlType="submit"
          size="large"
          block
          loading={submitting}
          disabled={previewMode}
          style={{ backgroundColor: primaryColor, borderColor: primaryColor }}
          className={`h-11 font-semibold mt-2 ${radiusClass}`}
        >
          {previewMode ? 'Register (Disabled in Preview)' : 'Complete Free Registration'}
        </Button>
      </Form>
    </div>
  );
};

function renderFieldInput(
  field: FormFieldConfig,
  selectedFiles: Record<string, File>,
  setSelectedFiles: React.Dispatch<React.SetStateAction<Record<string, File>>>
) {
  switch (field.field_type) {
    case 'long_text':
      return <Input.TextArea rows={3} placeholder={field.placeholder || ''} />;
    case 'number':
      return (
        <InputNumber
          className="w-full"
          placeholder={field.placeholder || ''}
          min={field.validation_rules?.min ?? undefined}
          max={field.validation_rules?.max ?? undefined}
        />
      );
    case 'dropdown':
      return (
        <Select
          placeholder={field.placeholder || 'Select an option'}
          options={(field.options || []).map((opt) => ({ label: opt, value: opt }))}
        />
      );
    case 'radio':
      return (
        <Radio.Group className="flex flex-wrap gap-3">
          {(field.options || []).map((opt) => (
            <Radio key={opt} value={opt}>
              {opt}
            </Radio>
          ))}
        </Radio.Group>
      );
    case 'checkbox':
      return (
        <Checkbox.Group
          options={(field.options || []).map((opt) => ({ label: opt, value: opt }))}
          className="flex flex-wrap gap-2"
        />
      );
    case 'date':
      return <DatePicker className="w-full" />;
    case 'file':
      return (
        <Upload
          maxCount={1}
          beforeUpload={(file) => {
            setSelectedFiles((prev) => ({ ...prev, [field.field_key]: file }));
            return false;
          }}
          onRemove={() => {
            setSelectedFiles((prev) => {
              const next = { ...prev };
              delete next[field.field_key];
              return next;
            });
          }}
        >
          <Button icon={<UploadOutlined />}>
            {selectedFiles[field.field_key]
              ? selectedFiles[field.field_key].name
              : 'Upload File (Image/PDF, max 5MB)'}
          </Button>
        </Upload>
      );
    default:
      return <Input placeholder={field.placeholder || ''} />;
  }
}
