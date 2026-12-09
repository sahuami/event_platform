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
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Eye,
  GripVertical,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import type {
  EventRecord,
  FormFieldConfig,
  LandingPageConfig,
  LandingSection,
  LandingSectionType,
  TemplateId,
  TicketCategory,
} from '../../types';
import { api, extractErrorMessage, resolveAssetUrl } from '../../utils/api';
import { LandingPageRenderer } from '../landing/LandingPageRenderer';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Badge } from '../ui/badge';
import { Switch } from '../ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';

interface LandingPageBuilderProps {
  event: EventRecord;
  initialLanding: LandingPageConfig;
  formFields: FormFieldConfig[];
  tickets: TicketCategory[];
  onSaved: (updated: LandingPageConfig) => void;
}

const SECTION_TEMPLATES: { type: LandingSectionType; label: string }[] = [
  { type: 'about', label: 'About the Event' },
  { type: 'schedule', label: 'Event Schedule' },
  { type: 'speakers', label: 'Speakers / Guests' },
  { type: 'sponsors', label: 'Sponsors' },
  { type: 'venue', label: 'Venue Details' },
  { type: 'faqs', label: 'FAQs' },
  { type: 'contact', label: 'Contact Information' },
];

const FONT_OPTIONS = [
  'Plus Jakarta Sans',
  'Inter',
  'Space Grotesk',
  'Playfair Display',
];

function buildEmptySectionData(type: LandingSectionType, event: EventRecord): Record<string, any> {
  switch (type) {
    case 'about':
      return { heading: 'About this event', body: event.description, imageUrl: '' };
    case 'schedule':
      return { items: [{ time: '10:00', title: 'Opening Session', speaker: '', description: '' }] };
    case 'speakers':
      return { items: [{ name: '', role: '', bio: '', avatarUrl: '' }] };
    case 'sponsors':
      return { items: [{ name: '', tier: 'Sponsor', logoUrl: '', website: '' }] };
    case 'venue':
      return {
        mode: event.event_mode,
        venueName: event.venue_name || '',
        address: event.venue_address || '',
        directionsNote: '',
        mapLink: '',
      };
    case 'faqs':
      return { items: [{ question: '', answer: '' }] };
    case 'contact':
      return {
        contactName: event.organizer_name,
        email: event.contact_email,
        phone: event.contact_phone,
        website: '',
      };
  }
}

const SortableSectionWrapper: React.FC<{ id: string; children: React.ReactNode }> = ({
  id,
  children,
}) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };
  return (
    <div ref={setNodeRef} style={style}>
      <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
        <div className="flex items-start gap-2 p-3 bg-slate-50/70">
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
    </div>
  );
};

export const LandingPageBuilder: React.FC<LandingPageBuilderProps> = ({
  event,
  initialLanding,
  formFields,
  tickets,
  onSaved,
}) => {
  const [config, setConfig] = useState<LandingPageConfig>(initialLanding);
  const [saving, setSaving] = useState(false);
  const [fullPreviewOpen, setFullPreviewOpen] = useState(false);
  const [showSplitPreview, setShowSplitPreview] = useState(true);
  const [highlightDraft, setHighlightDraft] = useState('');
  const [addSectionType, setAddSectionType] = useState<LandingSectionType>('about');
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const toggleExpand = (id: string) => {
    setExpandedSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const updateTheme = (patch: Partial<LandingPageConfig['theme_config']>) => {
    setConfig((prev) => ({
      ...prev,
      theme_config: { ...prev.theme_config, ...patch },
    }));
  };

  const uploadAsset = async (file: File): Promise<string> => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await api.post('/uploads/image', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data.url;
  };

  const handleDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    setConfig((prev) => {
      const oldIndex = prev.sections.findIndex((s) => s.id === active.id);
      const newIndex = prev.sections.findIndex((s) => s.id === over.id);
      return {
        ...prev,
        sections: arrayMove(prev.sections, oldIndex, newIndex),
      };
    });
  };

  const moveSection = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= config.sections.length) return;
    setConfig((prev) => ({
      ...prev,
      sections: arrayMove(prev.sections, index, target),
    }));
  };

  const updateSection = (id: string, patch: Partial<LandingSection>) => {
    setConfig((prev) => ({
      ...prev,
      sections: prev.sections.map((sec) => (sec.id === id ? { ...sec, ...patch } : sec)),
    }));
  };

  const updateSectionData = (id: string, dataPatch: Record<string, any>) => {
    setConfig((prev) => ({
      ...prev,
      sections: prev.sections.map((sec) =>
        sec.id === id ? { ...sec, data: { ...sec.data, ...dataPatch } } : sec
      ),
    }));
  };

  const addSection = () => {
    const meta = SECTION_TEMPLATES.find((t) => t.type === addSectionType);
    const newSec: LandingSection = {
      id: `sec-${addSectionType}-${Date.now()}`,
      type: addSectionType,
      title: meta?.label || 'New Section',
      enabled: true,
      data: buildEmptySectionData(addSectionType, event),
    };
    setConfig((prev) => ({ ...prev, sections: [...prev.sections, newSec] }));
    setExpandedSections((prev) => ({ ...prev, [newSec.id]: true }));
  };

  const removeSection = (id: string) => {
    setConfig((prev) => ({
      ...prev,
      sections: prev.sections.filter((s) => s.id !== id),
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await api.put(`/events/${event.id}/landing-page`, config);
      onSaved(res.data.data.landingPage);
      toast.success('Landing page changes saved');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to save landing page'));
    } finally {
      setSaving(false);
    }
  };

  const renderSectionEditor = (sec: LandingSection) => {
    switch (sec.type) {
      case 'about':
        return (
          <div className="space-y-3">
            <Input
              placeholder="Heading"
              value={sec.data.heading || ''}
              onChange={(e) => updateSectionData(sec.id, { heading: e.target.value })}
            />
            <Textarea
              rows={3}
              placeholder="Write about the event..."
              value={sec.data.body || ''}
              onChange={(e) => updateSectionData(sec.id, { body: e.target.value })}
            />
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-1.5 border border-slate-200 bg-white hover:bg-slate-50 rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer">
                <Upload size={13} />
                <span>{sec.data.imageUrl ? 'Replace Section Image' : 'Upload Section Image'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      uploadAsset(file)
                        .then((url) => updateSectionData(sec.id, { imageUrl: url }))
                        .catch((err) => toast.error(extractErrorMessage(err)));
                    }
                  }}
                />
              </label>
              {sec.data.imageUrl && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="text-red-600"
                  onClick={() => updateSectionData(sec.id, { imageUrl: '' })}
                >
                  Remove
                </Button>
              )}
            </div>
          </div>
        );

      case 'schedule': {
        const items: any[] = sec.data.items || [];
        return (
          <div className="space-y-3">
            {items.map((item, idx) => (
              <div key={idx} className="p-3 bg-white rounded-lg border border-slate-200 space-y-2">
                <div className="flex gap-2">
                  <Input
                    placeholder="10:00"
                    value={item.time}
                    className="w-24"
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...item, time: e.target.value };
                      updateSectionData(sec.id, { items: next });
                    }}
                  />
                  <Input
                    placeholder="Session Title"
                    value={item.title}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...item, title: e.target.value };
                      updateSectionData(sec.id, { items: next });
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="text-red-600 shrink-0"
                    onClick={() =>
                      updateSectionData(sec.id, { items: items.filter((_, i) => i !== idx) })
                    }
                  >
                    <Trash2 size={13} />
                  </Button>
                </div>
                <Input
                  placeholder="Speaker name (optional)"
                  value={item.speaker}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...item, speaker: e.target.value };
                    updateSectionData(sec.id, { items: next });
                  }}
                />
                <Input
                  placeholder="Short description"
                  value={item.description}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...item, description: e.target.value };
                    updateSectionData(sec.id, { items: next });
                  }}
                />
              </div>
            ))}
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                updateSectionData(sec.id, {
                  items: [...items, { time: '', title: '', speaker: '', description: '' }],
                })
              }
            >
              <Plus size={13} />
              <span>Add Schedule Slot</span>
            </Button>
          </div>
        );
      }

      case 'speakers': {
        const items: any[] = sec.data.items || [];
        return (
          <div className="space-y-3">
            {items.map((sp, idx) => (
              <div key={idx} className="p-3 bg-white rounded-lg border border-slate-200 space-y-2">
                <div className="flex gap-2 items-center">
                  <Input
                    placeholder="Speaker Name"
                    value={sp.name}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...sp, name: e.target.value };
                      updateSectionData(sec.id, { items: next });
                    }}
                  />
                  <Input
                    placeholder="Role / Company"
                    value={sp.role}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...sp, role: e.target.value };
                      updateSectionData(sec.id, { items: next });
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="text-red-600 shrink-0"
                    onClick={() =>
                      updateSectionData(sec.id, { items: items.filter((_, i) => i !== idx) })
                    }
                  >
                    <Trash2 size={13} />
                  </Button>
                </div>
                <Input
                  placeholder="Short bio"
                  value={sp.bio}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...sp, bio: e.target.value };
                    updateSectionData(sec.id, { items: next });
                  }}
                />
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 border border-slate-200 bg-white hover:bg-slate-50 rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer">
                    <Upload size={13} />
                    <span>{sp.avatarUrl ? 'Change Photo' : 'Upload Photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          uploadAsset(file).then((url) => {
                            const next = [...items];
                            next[idx] = { ...sp, avatarUrl: url };
                            updateSectionData(sec.id, { items: next });
                          });
                        }
                      }}
                    />
                  </label>
                  {sp.avatarUrl && (
                    <img
                      src={resolveAssetUrl(sp.avatarUrl)}
                      alt={sp.name}
                      className="w-8 h-8 rounded-full object-cover"
                    />
                  )}
                </div>
              </div>
            ))}
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                updateSectionData(sec.id, {
                  items: [...items, { name: '', role: '', bio: '', avatarUrl: '' }],
                })
              }
            >
              <Plus size={13} />
              <span>Add Speaker</span>
            </Button>
          </div>
        );
      }

      case 'sponsors': {
        const items: any[] = sec.data.items || [];
        return (
          <div className="space-y-3">
            {items.map((sp, idx) => (
              <div key={idx} className="p-3 bg-white rounded-lg border border-slate-200 space-y-2">
                <div className="flex gap-2">
                  <Input
                    placeholder="Sponsor Name"
                    value={sp.name}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...sp, name: e.target.value };
                      updateSectionData(sec.id, { items: next });
                    }}
                  />
                  <Input
                    placeholder="Tier (e.g. Gold)"
                    value={sp.tier}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...sp, tier: e.target.value };
                      updateSectionData(sec.id, { items: next });
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="text-red-600 shrink-0"
                    onClick={() =>
                      updateSectionData(sec.id, { items: items.filter((_, i) => i !== idx) })
                    }
                  >
                    <Trash2 size={13} />
                  </Button>
                </div>
                <label className="inline-flex items-center gap-1.5 border border-slate-200 bg-white hover:bg-slate-50 rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer">
                  <Upload size={13} />
                  <span>{sp.logoUrl ? 'Change Logo' : 'Upload Logo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        uploadAsset(file).then((url) => {
                          const next = [...items];
                          next[idx] = { ...sp, logoUrl: url };
                          updateSectionData(sec.id, { items: next });
                        });
                      }
                    }}
                  />
                </label>
              </div>
            ))}
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                updateSectionData(sec.id, {
                  items: [...items, { name: '', tier: 'Sponsor', logoUrl: '', website: '' }],
                })
              }
            >
              <Plus size={13} />
              <span>Add Sponsor</span>
            </Button>
          </div>
        );
      }

      case 'venue':
        return (
          <div className="space-y-2.5">
            <Input
              placeholder="Venue Name"
              value={sec.data.venueName || ''}
              onChange={(e) => updateSectionData(sec.id, { venueName: e.target.value })}
            />
            <Input
              placeholder="Address"
              value={sec.data.address || ''}
              onChange={(e) => updateSectionData(sec.id, { address: e.target.value })}
            />
            <Textarea
              rows={2}
              placeholder="Directions or arrival instructions..."
              value={sec.data.directionsNote || ''}
              onChange={(e) => updateSectionData(sec.id, { directionsNote: e.target.value })}
            />
            <Input
              placeholder="Map URL (https://maps.google.com/...)"
              value={sec.data.mapLink || ''}
              onChange={(e) => updateSectionData(sec.id, { mapLink: e.target.value })}
            />
          </div>
        );

      case 'faqs': {
        const items: any[] = sec.data.items || [];
        return (
          <div className="space-y-3">
            {items.map((faq, idx) => (
              <div key={idx} className="p-3 bg-white rounded-lg border border-slate-200 space-y-2">
                <div className="flex gap-2">
                  <Input
                    placeholder="Question"
                    value={faq.question}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...faq, question: e.target.value };
                      updateSectionData(sec.id, { items: next });
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="text-red-600 shrink-0"
                    onClick={() =>
                      updateSectionData(sec.id, { items: items.filter((_, i) => i !== idx) })
                    }
                  >
                    <Trash2 size={13} />
                  </Button>
                </div>
                <Textarea
                  rows={2}
                  placeholder="Answer"
                  value={faq.answer}
                  onChange={(e) => {
                    const next = [...items];
                    next[idx] = { ...faq, answer: e.target.value };
                    updateSectionData(sec.id, { items: next });
                  }}
                />
              </div>
            ))}
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                updateSectionData(sec.id, { items: [...items, { question: '', answer: '' }] })
              }
            >
              <Plus size={13} />
              <span>Add FAQ</span>
            </Button>
          </div>
        );
      }

      case 'contact':
        return (
          <div className="space-y-2.5">
            <Input
              placeholder="Contact Name"
              value={sec.data.contactName || ''}
              onChange={(e) => updateSectionData(sec.id, { contactName: e.target.value })}
            />
            <Input
              placeholder="Email"
              value={sec.data.email || ''}
              onChange={(e) => updateSectionData(sec.id, { email: e.target.value })}
            />
            <Input
              placeholder="Phone"
              value={sec.data.phone || ''}
              onChange={(e) => updateSectionData(sec.id, { phone: e.target.value })}
            />
            <Input
              placeholder="Website"
              value={sec.data.website || ''}
              onChange={(e) => updateSectionData(sec.id, { website: e.target.value })}
            />
          </div>
        );
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="font-semibold text-slate-900">Landing Page Studio</span>
          <Badge variant="blue">{config.template_id.toUpperCase()} layout</Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowSplitPreview((v) => !v)}>
            {showSplitPreview ? 'Hide Live Preview' : 'Show Live Preview'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setFullPreviewOpen(true)}>
            <Eye size={14} />
            <span>Full Preview</span>
          </Button>
          <Button size="sm" disabled={saving} onClick={handleSave}>
            <Save size={14} />
            <span>{saving ? 'Saving...' : 'Save Landing Page'}</span>
          </Button>
        </div>
      </div>

      <div className={`grid grid-cols-1 gap-5 ${showSplitPreview ? 'xl:grid-cols-12' : ''}`}>
        <div className={showSplitPreview ? 'xl:col-span-6 space-y-4' : 'space-y-4'}>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">1. Template &amp; Theme Appearance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(['modern', 'editorial', 'minimal'] as TemplateId[]).map((tpl) => (
                  <button
                    key={tpl}
                    type="button"
                    onClick={() => setConfig((prev) => ({ ...prev, template_id: tpl }))}
                    className={`p-3 rounded-lg border text-left transition-all ${
                      config.template_id === tpl
                        ? 'border-blue-600 bg-blue-50 text-blue-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div className="font-semibold capitalize text-sm">{tpl}</div>
                    <div className="text-[11px] opacity-75">
                      {tpl === 'modern'
                        ? 'Full hero banner'
                        : tpl === 'editorial'
                          ? 'Split media hero'
                          : 'Centered minimal'}
                    </div>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="text-xs text-slate-600 block">
                  Primary Color
                  <input
                    type="color"
                    value={config.theme_config.primaryColor}
                    onChange={(e) => updateTheme({ primaryColor: e.target.value })}
                    className="block w-full h-9 mt-1 rounded cursor-pointer border border-slate-200"
                  />
                </label>
                <label className="text-xs text-slate-600 block">
                  Hero / Accent
                  <input
                    type="color"
                    value={config.theme_config.accentColor}
                    onChange={(e) => updateTheme({ accentColor: e.target.value })}
                    className="block w-full h-9 mt-1 rounded cursor-pointer border border-slate-200"
                  />
                </label>
                <label className="text-xs text-slate-600 block">
                  Background
                  <input
                    type="color"
                    value={config.theme_config.bgColor}
                    onChange={(e) => updateTheme({ bgColor: e.target.value })}
                    className="block w-full h-9 mt-1 rounded cursor-pointer border border-slate-200"
                  />
                </label>
                <label className="text-xs text-slate-600 block">
                  Text Color
                  <input
                    type="color"
                    value={config.theme_config.textColor}
                    onChange={(e) => updateTheme({ textColor: e.target.value })}
                    className="block w-full h-9 mt-1 rounded cursor-pointer border border-slate-200"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="text-xs text-slate-600 mb-1">Typography Font</div>
                  <Select
                    value={config.theme_config.fontFamily}
                    onValueChange={(val) => updateTheme({ fontFamily: val })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {FONT_OPTIONS.map((f) => (
                        <SelectItem key={f} value={f}>
                          {f}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <div className="text-xs text-slate-600 mb-1">Button Style</div>
                  <Select
                    value={config.theme_config.buttonStyle}
                    onValueChange={(val: 'rounded' | 'pill' | 'sharp') =>
                      updateTheme({ buttonStyle: val })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="rounded">Rounded</SelectItem>
                      <SelectItem value="pill">Pill</SelectItem>
                      <SelectItem value="sharp">Sharp</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">2. Hero Content &amp; Highlights</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <div className="text-xs text-slate-600 mb-1">Main Page Headline</div>
                <Input
                  value={config.headline}
                  onChange={(e) => setConfig((prev) => ({ ...prev, headline: e.target.value }))}
                  placeholder="Headline shown at the top of the landing page"
                />
              </div>
              <div>
                <div className="text-xs text-slate-600 mb-1">Subheadline</div>
                <Textarea
                  rows={2}
                  value={config.subheadline}
                  onChange={(e) => setConfig((prev) => ({ ...prev, subheadline: e.target.value }))}
                />
              </div>
              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-1.5 border border-slate-200 bg-white hover:bg-slate-50 rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer">
                  <Upload size={13} />
                  <span>Upload Custom Hero Banner</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        uploadAsset(file)
                          .then((url) => updateTheme({ heroBannerUrl: url }))
                          .catch((err) => toast.error(extractErrorMessage(err)));
                      }
                    }}
                  />
                </label>
                {config.theme_config.heroBannerUrl && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="text-red-600"
                    onClick={() => updateTheme({ heroBannerUrl: '' })}
                  >
                    Clear Custom Banner
                  </Button>
                )}
              </div>

              <div>
                <div className="text-xs text-slate-600 mb-1">Event Highlights</div>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {(config.highlights || []).map((h, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1 bg-slate-100 text-slate-800 text-xs font-medium px-2.5 py-1 rounded-full"
                    >
                      {h}
                      <button
                        type="button"
                        onClick={() =>
                          setConfig((prev) => ({
                            ...prev,
                            highlights: prev.highlights.filter((_, idx) => idx !== i),
                          }))
                        }
                        className="text-slate-500 hover:text-slate-900"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    placeholder="Add highlight (e.g. Free Lunch)"
                    value={highlightDraft}
                    onChange={(e) => setHighlightDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (!highlightDraft.trim()) return;
                        setConfig((prev) => ({
                          ...prev,
                          highlights: [...(prev.highlights || []), highlightDraft.trim()],
                        }));
                        setHighlightDraft('');
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      if (!highlightDraft.trim()) return;
                      setConfig((prev) => ({
                        ...prev,
                        highlights: [...(prev.highlights || []), highlightDraft.trim()],
                      }));
                      setHighlightDraft('');
                    }}
                  >
                    Add
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">
                3. Page Sections (Drag or use arrows to reorder)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={config.sections.map((s) => s.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="space-y-3">
                    {config.sections.map((sec, idx) => {
                      const isExpanded = Boolean(expandedSections[sec.id]);
                      return (
                        <SortableSectionWrapper key={sec.id} id={sec.id}>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <Input
                              value={sec.title}
                              onChange={(e) => updateSection(sec.id, { title: e.target.value })}
                              className="h-8 w-44 sm:w-52 font-medium text-sm"
                            />
                            <div className="flex items-center gap-1.5">
                              <Switch
                                checked={sec.enabled}
                                onCheckedChange={(val) => updateSection(sec.id, { enabled: val })}
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                className="h-8 w-8"
                                disabled={idx === 0}
                                onClick={() => moveSection(idx, -1)}
                              >
                                <ArrowUp size={12} />
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                className="h-8 w-8"
                                disabled={idx === config.sections.length - 1}
                                onClick={() => moveSection(idx, 1)}
                              >
                                <ArrowDown size={12} />
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                className="h-8 w-8 text-red-600"
                                onClick={() => removeSection(sec.id)}
                              >
                                <Trash2 size={12} />
                              </Button>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => toggleExpand(sec.id)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 mt-2 hover:underline"
                          >
                            {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                            <span>{isExpanded ? 'Hide section content' : 'Edit section content'}</span>
                          </button>

                          {isExpanded && <div className="mt-3">{renderSectionEditor(sec)}</div>}
                        </SortableSectionWrapper>
                      );
                    })}
                  </div>
                </SortableContext>
              </DndContext>

              <div className="flex gap-2 pt-3 border-t border-slate-100">
                <div className="flex-1">
                  <Select
                    value={addSectionType}
                    onValueChange={(v) => setAddSectionType(v as LandingSectionType)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SECTION_TEMPLATES.map((t) => (
                        <SelectItem key={t.type} value={t.type}>
                          {t.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button type="button" variant="outline" onClick={addSection}>
                  <Plus size={14} />
                  <span>Add Section</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {showSplitPreview && (
          <div className="xl:col-span-6">
            <div className="border border-slate-300 rounded-xl overflow-hidden bg-white shadow-sm sticky top-20">
              <div className="bg-slate-900 text-white px-4 py-2 text-xs flex items-center justify-between">
                <span>Live Preview — /event/{event.slug}</span>
                <span className="text-slate-300">Auto-updates as you edit</span>
              </div>
              <div className="max-h-[78vh] overflow-y-auto">
                <LandingPageRenderer
                  event={event}
                  landingPage={config}
                  formFields={formFields}
                  tickets={tickets}
                  previewMode
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <Dialog open={fullPreviewOpen} onOpenChange={setFullPreviewOpen}>
        <DialogContent className="max-w-6xl p-0 overflow-hidden">
          <DialogHeader className="px-5 py-3 border-b border-slate-200 mb-0">
            <DialogTitle>Landing Page Preview — {event.title}</DialogTitle>
          </DialogHeader>
          <div className="max-h-[82vh] overflow-y-auto">
            <LandingPageRenderer
              event={event}
              landingPage={config}
              formFields={formFields}
              tickets={tickets}
              previewMode
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
