import React, { useState } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowDown, ArrowUp, GripVertical, Plus, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { FormFieldConfig, FormFieldType } from '../../types';
import { api, extractErrorMessage } from '../../utils/api';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Switch } from '../ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';

interface FormBuilderProps {
  eventId: number;
  initialFields: FormFieldConfig[];
  onSaved: (fields: FormFieldConfig[]) => void;
}

const FIELD_TYPES: { value: FormFieldType; label: string }[] = [
  { value: 'short_text', label: 'Short Text' },
  { value: 'long_text', label: 'Long Text' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'number', label: 'Number' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'radio', label: 'Radio Buttons' },
  { value: 'checkbox', label: 'Checkboxes' },
  { value: 'date', label: 'Date' },
  { value: 'file', label: 'File Upload (Bonus)' },
];

const FIELD_PRESETS: FormFieldConfig[] = [
  { field_key: 'college_university', label: 'College / University', field_type: 'short_text', placeholder: 'Enter your college name', is_required: false },
  { field_key: 'course_branch', label: 'Course / Branch', field_type: 'short_text', placeholder: 'e.g. B.Tech CSE', is_required: false },
  { field_key: 'year_of_study', label: 'Year of Study', field_type: 'dropdown', options: ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate'], is_required: false },
  { field_key: 'company', label: 'Company / Organization', field_type: 'short_text', placeholder: 'Where do you work?', is_required: false },
  { field_key: 'designation', label: 'Designation', field_type: 'short_text', placeholder: 'e.g. Software Engineer', is_required: false },
  { field_key: 'age', label: 'Age', field_type: 'number', placeholder: '18', is_required: false, validation_rules: { min: 10, max: 100 } },
  { field_key: 'gender', label: 'Gender', field_type: 'radio', options: ['Male', 'Female', 'Non-binary', 'Prefer not to say'], is_required: false },
  { field_key: 'address', label: 'Address', field_type: 'long_text', placeholder: 'City, State', is_required: false },
  { field_key: 'resume_id_card', label: 'ID Card / Resume', field_type: 'file', is_required: false },
];

function slugifyFieldKey(label: string): string {
  return (
    label
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 60) || `field_${Date.now()}`
  );
}

const SortableFieldRow: React.FC<{ id: string; children: React.ReactNode }> = ({
  id,
  children,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style} className="border border-slate-200 rounded-xl bg-white p-4">
      <div className="flex items-start gap-2.5">
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="cursor-grab text-slate-400 hover:text-slate-700 p-1 mt-1"
          title="Drag to reorder"
        >
          <GripVertical size={16} />
        </button>
        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </div>
  );
};

export const FormBuilder: React.FC<FormBuilderProps> = ({ eventId, initialFields, onSaved }) => {
  const [fields, setFields] = useState<FormFieldConfig[]>(
    initialFields.map((f) => ({
      ...f,
      options: f.options || [],
      validation_rules: f.validation_rules || {},
    }))
  );
  const [saving, setSaving] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    setFields((prev) => {
      const oldIdx = prev.findIndex((f) => f.field_key === active.id);
      const newIdx = prev.findIndex((f) => f.field_key === over.id);
      return arrayMove(prev, oldIdx, newIdx);
    });
  };

  const addCustomField = () => {
    const idx = fields.length + 1;
    setFields((prev) => [
      ...prev,
      {
        field_key: `custom_field_${Date.now()}`,
        label: `Custom Field ${idx}`,
        field_type: 'short_text',
        placeholder: '',
        is_required: false,
        options: [],
        validation_rules: {},
      },
    ]);
  };

  const addPreset = (preset: FormFieldConfig) => {
    if (fields.some((f) => f.field_key === preset.field_key)) {
      toast.info(`"${preset.label}" is already in the form`);
      return;
    }
    setFields((prev) => [...prev, { ...preset }]);
  };

  const updateField = (index: number, patch: Partial<FormFieldConfig>) => {
    setFields((prev) => prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item)));
  };

  const moveField = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= fields.length) return;
    setFields((prev) => arrayMove(prev, index, target));
  };

  const handleSave = async () => {
    if (fields.length === 0) {
      toast.error('Add at least one registration field');
      return;
    }

    const prepared = fields.map((f) => ({
      field_key: slugifyFieldKey(f.field_key || f.label),
      label: f.label.trim(),
      field_type: f.field_type,
      placeholder: f.placeholder || '',
      is_required: Boolean(f.is_required),
      options: ['dropdown', 'radio', 'checkbox'].includes(f.field_type)
        ? (f.options || []).map((o) => o.trim()).filter(Boolean)
        : null,
      validation_rules: f.validation_rules || null,
    }));

    for (const f of prepared) {
      if (!f.label) {
        toast.error('Every field must have a label');
        return;
      }
      if (
        ['dropdown', 'radio', 'checkbox'].includes(f.field_type) &&
        (!f.options || f.options.length === 0)
      ) {
        toast.error(`Add at least one option for "${f.label}"`);
        return;
      }
    }

    setSaving(true);
    try {
      const res = await api.put(`/events/${eventId}/form-fields`, { fields: prepared });
      onSaved(res.data.data.formFields);
      setFields(res.data.data.formFields);
      toast.success('Registration form saved');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to save registration form'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3">
        <div>
          <div className="font-semibold text-slate-900">Dynamic Registration Form Builder</div>
          <div className="text-xs text-slate-500">
            Configure the attendee fields shown automatically on the public landing page.
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={addCustomField}>
            <Plus size={14} />
            <span>Add Custom Field</span>
          </Button>
          <Button size="sm" disabled={saving} onClick={handleSave}>
            <Save size={14} />
            <span>{saving ? 'Saving...' : 'Save Form'}</span>
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Quick-Add Common Fields</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {FIELD_PRESETS.map((preset) => (
              <Button
                key={preset.field_key}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => addPreset(preset)}
              >
                <Plus size={12} />
                <span>{preset.label}</span>
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext
          items={fields.map((f) => f.field_key)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-3">
            {fields.map((field, index) => {
              const hasOptions = ['dropdown', 'radio', 'checkbox'].includes(field.field_type);
              const isText = ['short_text', 'long_text'].includes(field.field_type);
              const isNumber = field.field_type === 'number';

              return (
                <SortableFieldRow key={field.field_key} id={field.field_key}>
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge>{index + 1}</Badge>
                        <span className="font-semibold text-slate-900 text-sm">
                          {field.label || 'Untitled Field'}
                        </span>
                        <code className="text-[11px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                          {field.field_key}
                        </code>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-600">Required</span>
                        <Switch
                          checked={field.is_required}
                          onCheckedChange={(val) => updateField(index, { is_required: val })}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          disabled={index === 0}
                          onClick={() => moveField(index, -1)}
                        >
                          <ArrowUp size={12} />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-8 w-8"
                          disabled={index === fields.length - 1}
                          onClick={() => moveField(index, 1)}
                        >
                          <ArrowDown size={12} />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-8 w-8 text-red-600"
                          onClick={() => setFields((prev) => prev.filter((_, i) => i !== index))}
                        >
                          <Trash2 size={12} />
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <div className="text-xs text-slate-500 mb-1">Field Label</div>
                        <Input
                          value={field.label}
                          onChange={(e) => updateField(index, { label: e.target.value })}
                          placeholder="e.g. College Name"
                        />
                      </div>

                      <div>
                        <div className="text-xs text-slate-500 mb-1">Field Type</div>
                        <Select
                          value={field.field_type}
                          onValueChange={(val) =>
                            updateField(index, { field_type: val as FormFieldType })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {FIELD_TYPES.map((ft) => (
                              <SelectItem key={ft.value} value={ft.value}>
                                {ft.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <div className="text-xs text-slate-500 mb-1">Placeholder</div>
                        <Input
                          value={field.placeholder || ''}
                          onChange={(e) => updateField(index, { placeholder: e.target.value })}
                          placeholder="Optional hint text"
                        />
                      </div>
                    </div>

                    {hasOptions && (
                      <div>
                        <div className="text-xs text-slate-500 mb-1">
                          Options (comma-separated, e.g. Student, Working Professional)
                        </div>
                        <Input
                          value={(field.options || []).join(', ')}
                          onChange={(e) =>
                            updateField(index, {
                              options: e.target.value.split(',').map((s) => s.trimStart()),
                            })
                          }
                          placeholder="Option A, Option B, Option C"
                        />
                      </div>
                    )}

                    {isText && (
                      <div className="flex flex-wrap gap-3 items-center pt-1">
                        <span className="text-xs text-slate-500">Length rules (optional):</span>
                        <Input
                          type="number"
                          min={0}
                          className="w-28 h-8 text-xs"
                          placeholder="Min length"
                          value={field.validation_rules?.minLength ?? ''}
                          onChange={(e) =>
                            updateField(index, {
                              validation_rules: {
                                ...field.validation_rules,
                                minLength: e.target.value ? Number(e.target.value) : null,
                              },
                            })
                          }
                        />
                        <Input
                          type="number"
                          min={1}
                          className="w-28 h-8 text-xs"
                          placeholder="Max length"
                          value={field.validation_rules?.maxLength ?? ''}
                          onChange={(e) =>
                            updateField(index, {
                              validation_rules: {
                                ...field.validation_rules,
                                maxLength: e.target.value ? Number(e.target.value) : null,
                              },
                            })
                          }
                        />
                      </div>
                    )}

                    {isNumber && (
                      <div className="flex flex-wrap gap-3 items-center pt-1">
                        <span className="text-xs text-slate-500">Number range (optional):</span>
                        <Input
                          type="number"
                          className="w-28 h-8 text-xs"
                          placeholder="Min value"
                          value={field.validation_rules?.min ?? ''}
                          onChange={(e) =>
                            updateField(index, {
                              validation_rules: {
                                ...field.validation_rules,
                                min: e.target.value !== '' ? Number(e.target.value) : null,
                              },
                            })
                          }
                        />
                        <Input
                          type="number"
                          className="w-28 h-8 text-xs"
                          placeholder="Max value"
                          value={field.validation_rules?.max ?? ''}
                          onChange={(e) =>
                            updateField(index, {
                              validation_rules: {
                                ...field.validation_rules,
                                max: e.target.value !== '' ? Number(e.target.value) : null,
                              },
                            })
                          }
                        />
                      </div>
                    )}
                  </div>
                </SortableFieldRow>
              );
            })}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
};
