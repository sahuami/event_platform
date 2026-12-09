import React, { useState } from 'react';
import {
  Button,
  Card,
  Collapse,
  Input,
  Modal,
  Select,
  Switch,
  Tag,
  Upload,
  message,
} from 'antd';
import { UploadOutlined } from '@ant-design/icons';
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
import { ArrowDown, ArrowUp, Eye, GripVertical, Plus, Save, Trash2 } from 'lucide-react';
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

interface SortableSectionWrapperProps {
  id: string;
  children: React.ReactNode;
}

const SortableSectionWrapper: React.FC<SortableSectionWrapperProps> = ({ id, children }) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };
  return (
    <div ref={setNodeRef} style={style}>
      <div className="border border-slate-200 rounded-xl bg-white overflow-hidden">
        <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 border-b border-slate-200">
          <button
            type="button"
            {...attributes}
            {...listeners}
            className="cursor-grab text-slate-400 hover:text-slate-700 bg-transparent border-0 p-1"
            title="Drag to reorder"
          >
            <GripVertical size={16} />
          </button>
          <div className="flex-1">{children}</div>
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

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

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
      message.success('Landing page changes saved');
    } catch (err) {
      message.error(extractErrorMessage(err, 'Failed to save landing page'));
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
              addonBefore="Heading"
              value={sec.data.heading || ''}
              onChange={(e) => updateSectionData(sec.id, { heading: e.target.value })}
            />
            <Input.TextArea
              rows={3}
              placeholder="Write about the event..."
              value={sec.data.body || ''}
              onChange={(e) => updateSectionData(sec.id, { body: e.target.value })}
            />
            <div className="flex items-center gap-3">
              <Upload
                showUploadList={false}
                accept="image/*"
                beforeUpload={(file) => {
                  uploadAsset(file)
                    .then((url) => updateSectionData(sec.id, { imageUrl: url }))
                    .catch((err) => message.error(extractErrorMessage(err)));
                  return false;
                }}
              >
                <Button size="small" icon={<UploadOutlined />}>
                  {sec.data.imageUrl ? 'Replace Section Image' : 'Upload Section Image'}
                </Button>
              </Upload>
              {sec.data.imageUrl && (
                <Button size="small" danger onClick={() => updateSectionData(sec.id, { imageUrl: '' })}>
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
              <div key={idx} className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
                <div className="flex gap-2">
                  <Input
                    placeholder="Time (e.g. 10:00)"
                    value={item.time}
                    className="w-28"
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
                    danger
                    size="small"
                    icon={<Trash2 size={13} />}
                    onClick={() => {
                      updateSectionData(sec.id, { items: items.filter((_, i) => i !== idx) });
                    }}
                  />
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
              size="small"
              icon={<Plus size={13} />}
              onClick={() =>
                updateSectionData(sec.id, {
                  items: [...items, { time: '', title: '', speaker: '', description: '' }],
                })
              }
            >
              Add Schedule Slot
            </Button>
          </div>
        );
      }

      case 'speakers': {
        const items: any[] = sec.data.items || [];
        return (
          <div className="space-y-3">
            {items.map((sp, idx) => (
              <div key={idx} className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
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
                    danger
                    size="small"
                    icon={<Trash2 size={13} />}
                    onClick={() =>
                      updateSectionData(sec.id, { items: items.filter((_, i) => i !== idx) })
                    }
                  />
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
                  <Upload
                    showUploadList={false}
                    accept="image/*"
                    beforeUpload={(file) => {
                      uploadAsset(file).then((url) => {
                        const next = [...items];
                        next[idx] = { ...sp, avatarUrl: url };
                        updateSectionData(sec.id, { items: next });
                      });
                      return false;
                    }}
                  >
                    <Button size="small" icon={<UploadOutlined />}>
                      {sp.avatarUrl ? 'Change Photo' : 'Upload Photo'}
                    </Button>
                  </Upload>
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
              size="small"
              icon={<Plus size={13} />}
              onClick={() =>
                updateSectionData(sec.id, {
                  items: [...items, { name: '', role: '', bio: '', avatarUrl: '' }],
                })
              }
            >
              Add Speaker
            </Button>
          </div>
        );
      }

      case 'sponsors': {
        const items: any[] = sec.data.items || [];
        return (
          <div className="space-y-3">
            {items.map((sp, idx) => (
              <div key={idx} className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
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
                    danger
                    size="small"
                    icon={<Trash2 size={13} />}
                    onClick={() =>
                      updateSectionData(sec.id, { items: items.filter((_, i) => i !== idx) })
                    }
                  />
                </div>
                <Upload
                  showUploadList={false}
                  accept="image/*"
                  beforeUpload={(file) => {
                    uploadAsset(file).then((url) => {
                      const next = [...items];
                      next[idx] = { ...sp, logoUrl: url };
                      updateSectionData(sec.id, { items: next });
                    });
                    return false;
                  }}
                >
                  <Button size="small" icon={<UploadOutlined />}>
                    {sp.logoUrl ? 'Change Logo' : 'Upload Logo'}
                  </Button>
                </Upload>
              </div>
            ))}
            <Button
              size="small"
              icon={<Plus size={13} />}
              onClick={() =>
                updateSectionData(sec.id, {
                  items: [...items, { name: '', tier: 'Sponsor', logoUrl: '', website: '' }],
                })
              }
            >
              Add Sponsor
            </Button>
          </div>
        );
      }

      case 'venue':
        return (
          <div className="space-y-2.5">
            <Input
              addonBefore="Venue Name"
              value={sec.data.venueName || ''}
              onChange={(e) => updateSectionData(sec.id, { venueName: e.target.value })}
            />
            <Input
              addonBefore="Address"
              value={sec.data.address || ''}
              onChange={(e) => updateSectionData(sec.id, { address: e.target.value })}
            />
            <Input.TextArea
              rows={2}
              placeholder="Directions or arrival instructions..."
              value={sec.data.directionsNote || ''}
              onChange={(e) => updateSectionData(sec.id, { directionsNote: e.target.value })}
            />
            <Input
              addonBefore="Map URL"
              placeholder="https://maps.google.com/..."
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
              <div key={idx} className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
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
                    danger
                    size="small"
                    icon={<Trash2 size={13} />}
                    onClick={() =>
                      updateSectionData(sec.id, { items: items.filter((_, i) => i !== idx) })
                    }
                  />
                </div>
                <Input.TextArea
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
              size="small"
              icon={<Plus size={13} />}
              onClick={() =>
                updateSectionData(sec.id, { items: [...items, { question: '', answer: '' }] })
              }
            >
              Add FAQ
            </Button>
          </div>
        );
      }

      case 'contact':
        return (
          <div className="space-y-2.5">
            <Input
              addonBefore="Contact Name"
              value={sec.data.contactName || ''}
              onChange={(e) => updateSectionData(sec.id, { contactName: e.target.value })}
            />
            <Input
              addonBefore="Email"
              value={sec.data.email || ''}
              onChange={(e) => updateSectionData(sec.id, { email: e.target.value })}
            />
            <Input
              addonBefore="Phone"
              value={sec.data.phone || ''}
              onChange={(e) => updateSectionData(sec.id, { phone: e.target.value })}
            />
            <Input
              addonBefore="Website"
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
          <Tag color="blue">{config.template_id.toUpperCase()} layout</Tag>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => setShowSplitPreview((v) => !v)}>
            {showSplitPreview ? 'Hide Live Preview' : 'Show Live Preview'}
          </Button>
          <Button icon={<Eye size={14} />} onClick={() => setFullPreviewOpen(true)}>
            Full Preview
          </Button>
          <Button
            type="primary"
            icon={<Save size={14} />}
            loading={saving}
            onClick={handleSave}
            className="bg-slate-900"
          >
            Save Landing Page
          </Button>
        </div>
      </div>

      <div className={`grid grid-cols-1 gap-5 ${showSplitPreview ? 'xl:grid-cols-12' : ''}`}>
        {/* Left Editor Column */}
        <div className={showSplitPreview ? 'xl:col-span-6 space-y-4' : 'space-y-4'}>
          <Card title="1. Template & Theme Appearance" size="small" className="border-slate-200 rounded-xl">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4">
              {(['modern', 'editorial', 'minimal'] as TemplateId[]).map((tpl) => (
                <button
                  key={tpl}
                  type="button"
                  onClick={() => setConfig((prev) => ({ ...prev, template_id: tpl }))}
                  className={`p-3 rounded-lg border text-left cursor-pointer transition-all ${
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

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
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
                  className="w-full"
                  value={config.theme_config.fontFamily}
                  onChange={(val) => updateTheme({ fontFamily: val })}
                  options={FONT_OPTIONS.map((f) => ({ label: f, value: f }))}
                />
              </div>
              <div>
                <div className="text-xs text-slate-600 mb-1">Button Style</div>
                <Select
                  className="w-full"
                  value={config.theme_config.buttonStyle}
                  onChange={(val) => updateTheme({ buttonStyle: val })}
                  options={[
                    { label: 'Rounded', value: 'rounded' },
                    { label: 'Pill', value: 'pill' },
                    { label: 'Sharp', value: 'sharp' },
                  ]}
                />
              </div>
            </div>
          </Card>

          <Card title="2. Hero Content & Highlights" size="small" className="border-slate-200 rounded-xl">
            <div className="space-y-3">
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
                <Input.TextArea
                  rows={2}
                  value={config.subheadline}
                  onChange={(e) => setConfig((prev) => ({ ...prev, subheadline: e.target.value }))}
                />
              </div>
              <div className="flex items-center gap-3">
                <Upload
                  showUploadList={false}
                  accept="image/*"
                  beforeUpload={(file) => {
                    uploadAsset(file)
                      .then((url) => updateTheme({ heroBannerUrl: url }))
                      .catch((err) => message.error(extractErrorMessage(err)));
                    return false;
                  }}
                >
                  <Button size="small" icon={<UploadOutlined />}>
                    Upload Custom Hero Banner
                  </Button>
                </Upload>
                {config.theme_config.heroBannerUrl && (
                  <Button
                    size="small"
                    danger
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
                    <Tag
                      key={i}
                      closable
                      onClose={() =>
                        setConfig((prev) => ({
                          ...prev,
                          highlights: prev.highlights.filter((_, idx) => idx !== i),
                        }))
                      }
                    >
                      {h}
                    </Tag>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    size="small"
                    placeholder="Add highlight (e.g. Free Lunch)"
                    value={highlightDraft}
                    onChange={(e) => setHighlightDraft(e.target.value)}
                    onPressEnter={() => {
                      if (!highlightDraft.trim()) return;
                      setConfig((prev) => ({
                        ...prev,
                        highlights: [...(prev.highlights || []), highlightDraft.trim()],
                      }));
                      setHighlightDraft('');
                    }}
                  />
                  <Button
                    size="small"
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
            </div>
          </Card>

          <Card
            title="3. Page Sections (Drag or use arrows to reorder)"
            size="small"
            className="border-slate-200 rounded-xl"
          >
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
                  {config.sections.map((sec, idx) => (
                    <SortableSectionWrapper key={sec.id} id={sec.id}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Input
                          size="small"
                          value={sec.title}
                          onChange={(e) => updateSection(sec.id, { title: e.target.value })}
                          className="w-44 sm:w-52 font-medium"
                        />
                        <div className="flex items-center gap-1.5">
                          <Switch
                            size="small"
                            checked={sec.enabled}
                            onChange={(val) => updateSection(sec.id, { enabled: val })}
                          />
                          <Button
                            size="small"
                            disabled={idx === 0}
                            icon={<ArrowUp size={12} />}
                            onClick={() => moveSection(idx, -1)}
                          />
                          <Button
                            size="small"
                            disabled={idx === config.sections.length - 1}
                            icon={<ArrowDown size={12} />}
                            onClick={() => moveSection(idx, 1)}
                          />
                          <Button
                            size="small"
                            danger
                            icon={<Trash2 size={12} />}
                            onClick={() => removeSection(sec.id)}
                          />
                        </div>
                      </div>
                      <Collapse
                        ghost
                        size="small"
                        className="mt-1"
                        items={[
                          {
                            key: 'edit',
                            label: <span className="text-xs text-blue-600">Edit section content</span>,
                            children: renderSectionEditor(sec),
                          },
                        ]}
                      />
                    </SortableSectionWrapper>
                  ))}
                </div>
              </SortableContext>
            </DndContext>

            <div className="flex gap-2 mt-4 pt-3 border-t border-slate-100">
              <Select
                value={addSectionType}
                onChange={setAddSectionType}
                className="flex-1"
                options={SECTION_TEMPLATES.map((t) => ({ label: t.label, value: t.type }))}
              />
              <Button icon={<Plus size={14} />} onClick={addSection}>
                Add Section
              </Button>
            </div>
          </Card>
        </div>

        {/* Right Split Live Preview */}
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

      <Modal
        open={fullPreviewOpen}
        onCancel={() => setFullPreviewOpen(false)}
        footer={null}
        width={1140}
        title={`Landing Page Preview — ${event.title}`}
        styles={{ body: { padding: 0, maxHeight: '80vh', overflowY: 'auto' } }}
      >
        <LandingPageRenderer
          event={event}
          landingPage={config}
          formFields={formFields}
          tickets={tickets}
          previewMode
        />
      </Modal>
    </div>
  );
};
