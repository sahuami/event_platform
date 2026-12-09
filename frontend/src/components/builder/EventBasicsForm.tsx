import React, { useState } from 'react';
import {
  Button,
  Card,
  DatePicker,
  Form,
  Input,
  InputNumber,
  message,
  Radio,
  Select,
  TimePicker,
  Upload,
} from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import { Trash2 } from 'lucide-react';
import dayjs from 'dayjs';
import type { EventRecord } from '../../types';
import { api, extractErrorMessage, resolveAssetUrl } from '../../utils/api';

interface EventBasicsFormProps {
  initialEvent?: Partial<EventRecord>;
  submitLabel?: string;
  onSubmitValues: (payload: Record<string, any>) => Promise<void>;
}

const CATEGORIES = [
  'Conference',
  'Workshop',
  'Hackathon',
  'Meetup',
  'Webinar',
  'College Fest',
  'Cultural',
  'Networking',
  'Other',
];

export const EventBasicsForm: React.FC<EventBasicsFormProps> = ({
  initialEvent,
  submitLabel = 'Save Event Details',
  onSubmitValues,
}) => {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [bannerUrl, setBannerUrl] = useState<string>(initialEvent?.banner_url || '');
  const [logoUrl, setLogoUrl] = useState<string>(initialEvent?.logo_url || '');
  const [galleryImages, setGalleryImages] = useState<string[]>(initialEvent?.gallery_images || []);
  const eventMode = Form.useWatch('event_mode', form) || initialEvent?.event_mode || 'offline';

  const uploadSingleImage = async (file: File, target: 'banner' | 'logo') => {
    setUploadingField(target);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post('/uploads/image', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (target === 'banner') setBannerUrl(res.data.data.url);
      if (target === 'logo') setLogoUrl(res.data.data.url);
      message.success('Image uploaded');
    } catch (err) {
      message.error(extractErrorMessage(err, 'Image upload failed'));
    } finally {
      setUploadingField(null);
    }
  };

  const uploadGalleryImage = async (file: File) => {
    setUploadingField('gallery');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post('/uploads/image', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setGalleryImages((prev) => [...prev, res.data.data.url]);
      message.success('Gallery image added');
    } catch (err) {
      message.error(extractErrorMessage(err, 'Upload failed'));
    } finally {
      setUploadingField(null);
    }
  };

  const handleFinish = async (values: any) => {
    setSaving(true);
    try {
      const payload = {
        title: values.title,
        slug: values.slug || undefined,
        description: values.description,
        category: values.category,
        event_mode: values.event_mode,
        event_date: values.event_date.format('YYYY-MM-DD'),
        start_time: values.start_time.format('HH:mm'),
        end_time: values.end_time.format('HH:mm'),
        venue_name: values.venue_name || '',
        venue_address: values.venue_address || '',
        online_link: values.online_link || '',
        organizer_name: values.organizer_name,
        contact_email: values.contact_email,
        contact_phone: values.contact_phone,
        banner_url: bannerUrl || '',
        logo_url: logoUrl || '',
        gallery_images: galleryImages,
        promo_video_url: values.promo_video_url || '',
        max_capacity: values.max_capacity || 100,
      };
      await onSubmitValues(payload);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Form
      form={form}
      layout="vertical"
      onFinish={handleFinish}
      initialValues={{
        title: initialEvent?.title || '',
        slug: initialEvent?.slug || '',
        description: initialEvent?.description || '',
        category: initialEvent?.category || 'Conference',
        event_mode: initialEvent?.event_mode || 'offline',
        event_date: initialEvent?.event_date ? dayjs(initialEvent.event_date, 'YYYY-MM-DD') : undefined,
        start_time: initialEvent?.start_time ? dayjs(initialEvent.start_time, 'HH:mm') : dayjs('10:00', 'HH:mm'),
        end_time: initialEvent?.end_time ? dayjs(initialEvent.end_time, 'HH:mm') : dayjs('17:00', 'HH:mm'),
        venue_name: initialEvent?.venue_name || '',
        venue_address: initialEvent?.venue_address || '',
        online_link: initialEvent?.online_link || '',
        organizer_name: initialEvent?.organizer_name || '',
        contact_email: initialEvent?.contact_email || '',
        contact_phone: initialEvent?.contact_phone || '',
        promo_video_url: initialEvent?.promo_video_url || '',
        max_capacity: initialEvent?.max_capacity || 100,
      }}
      className="space-y-4"
    >
      <Card title="Basic Information" className="border-slate-200 rounded-xl">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
          <Form.Item
            label="Event Name"
            name="title"
            rules={[
              { required: true, message: 'Event name is required' },
              { min: 3, message: 'Minimum 3 characters' },
            ]}
          >
            <Input placeholder="e.g. TechFest 2027" />
          </Form.Item>

          <Form.Item
            label="Category"
            name="category"
            rules={[{ required: true, message: 'Please select a category' }]}
          >
            <Select options={CATEGORIES.map((c) => ({ label: c, value: c }))} />
          </Form.Item>
        </div>

        {initialEvent?.id && (
          <Form.Item
            label="Public URL Slug"
            name="slug"
            extra="Only lowercase letters, numbers, and hyphens."
            rules={[{ pattern: /^[a-z0-9-]+$/, message: 'Invalid slug format' }]}
          >
            <Input addonBefore="/event/" placeholder="techfest-2027" />
          </Form.Item>
        )}

        <Form.Item
          label="Description"
          name="description"
          rules={[
            { required: true, message: 'Description is required' },
            { min: 10, message: 'Please write at least 10 characters' },
          ]}
        >
          <Input.TextArea rows={4} placeholder="Describe what attendees will learn or experience..." />
        </Form.Item>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-x-4">
          <Form.Item
            label="Event Date"
            name="event_date"
            rules={[{ required: true, message: 'Event date is required' }]}
          >
            <DatePicker className="w-full" />
          </Form.Item>

          <Form.Item
            label="Start Time"
            name="start_time"
            rules={[{ required: true, message: 'Start time required' }]}
          >
            <TimePicker format="HH:mm" className="w-full" />
          </Form.Item>

          <Form.Item
            label="End Time"
            name="end_time"
            rules={[{ required: true, message: 'End time required' }]}
          >
            <TimePicker format="HH:mm" className="w-full" />
          </Form.Item>

          <Form.Item
            label="Max Capacity"
            name="max_capacity"
            rules={[{ required: true, message: 'Capacity required' }]}
          >
            <InputNumber min={1} max={1000000} className="w-full" />
          </Form.Item>
        </div>
      </Card>

      <Card title="Mode & Venue" className="border-slate-200 rounded-xl">
        <Form.Item label="Event Mode" name="event_mode">
          <Radio.Group>
            <Radio.Button value="offline">Offline (In-Person)</Radio.Button>
            <Radio.Button value="online">Online (Virtual)</Radio.Button>
          </Radio.Group>
        </Form.Item>

        {eventMode === 'offline' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4">
            <Form.Item label="Venue Name" name="venue_name">
              <Input placeholder="e.g. Auditorium Hall B" />
            </Form.Item>
            <Form.Item label="Venue Address" name="venue_address">
              <Input placeholder="Street, City, Postal Code" />
            </Form.Item>
          </div>
        ) : (
          <Form.Item
            label="Online Meeting / Stream Link"
            name="online_link"
            rules={[{ type: 'url', message: 'Enter a valid URL (including https://)' }]}
          >
            <Input placeholder="https://meet.google.com/..." />
          </Form.Item>
        )}
      </Card>

      <Card title="Organizer & Contact Details" className="border-slate-200 rounded-xl">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-x-4">
          <Form.Item
            label="Organizer Display Name"
            name="organizer_name"
            rules={[{ required: true, message: 'Organizer name is required' }]}
          >
            <Input placeholder="e.g. TechSphere Team" />
          </Form.Item>
          <Form.Item
            label="Contact Email"
            name="contact_email"
            rules={[
              { required: true, message: 'Contact email required' },
              { type: 'email', message: 'Invalid email' },
            ]}
          >
            <Input placeholder="events@org.com" />
          </Form.Item>
          <Form.Item
            label="Contact Phone"
            name="contact_phone"
            rules={[
              { required: true, message: 'Contact phone required' },
              { pattern: /^[0-9+\-\s()]{7,20}$/, message: 'Invalid phone number' },
            ]}
          >
            <Input placeholder="+91 98765 43210" />
          </Form.Item>
        </div>
      </Card>

      <Card title="Event Media & Bonus Assets" className="border-slate-200 rounded-xl">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
          <div>
            <div className="font-medium text-sm mb-2">Event Banner</div>
            {bannerUrl && (
              <div className="relative mb-2">
                <img
                  src={resolveAssetUrl(bannerUrl)}
                  alt="Banner preview"
                  className="w-full h-36 object-cover rounded-lg border border-slate-200"
                />
                <Button
                  size="small"
                  danger
                  className="mt-1"
                  onClick={() => setBannerUrl('')}
                >
                  Remove Banner
                </Button>
              </div>
            )}
            <Upload
              showUploadList={false}
              accept="image/*"
              beforeUpload={(file) => {
                uploadSingleImage(file, 'banner');
                return false;
              }}
            >
              <Button icon={<UploadOutlined />} loading={uploadingField === 'banner'}>
                {bannerUrl ? 'Replace Banner' : 'Upload Banner Image'}
              </Button>
            </Upload>
          </div>

          <div>
            <div className="font-medium text-sm mb-2">Event Logo</div>
            {logoUrl && (
              <div className="mb-2 flex items-center gap-3">
                <img
                  src={resolveAssetUrl(logoUrl)}
                  alt="Logo preview"
                  className="w-16 h-16 object-cover rounded-lg border border-slate-200"
                />
                <Button size="small" danger onClick={() => setLogoUrl('')}>
                  Remove
                </Button>
              </div>
            )}
            <Upload
              showUploadList={false}
              accept="image/*"
              beforeUpload={(file) => {
                uploadSingleImage(file, 'logo');
                return false;
              }}
            >
              <Button icon={<UploadOutlined />} loading={uploadingField === 'logo'}>
                {logoUrl ? 'Replace Logo' : 'Upload Event Logo'}
              </Button>
            </Upload>
          </div>
        </div>

        <Form.Item
          label="Promotional Video Link (Optional)"
          name="promo_video_url"
          rules={[{ type: 'url', message: 'Enter a valid URL' }]}
        >
          <Input placeholder="https://youtube.com/watch?v=..." />
        </Form.Item>

        <div>
          <div className="font-medium text-sm mb-2">Additional Gallery Images (Optional)</div>
          <div className="flex flex-wrap gap-3 mb-3">
            {galleryImages.map((url, idx) => (
              <div key={idx} className="relative group">
                <img
                  src={resolveAssetUrl(url)}
                  alt={`Gallery ${idx + 1}`}
                  className="w-24 h-20 object-cover rounded-lg border border-slate-200"
                />
                <button
                  type="button"
                  onClick={() => setGalleryImages((prev) => prev.filter((_, i) => i !== idx))}
                  className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full p-1 border-0 cursor-pointer"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
          <Upload
            showUploadList={false}
            accept="image/*"
            beforeUpload={(file) => {
              uploadGalleryImage(file);
              return false;
            }}
          >
            <Button icon={<UploadOutlined />} loading={uploadingField === 'gallery'}>
              Add Gallery Image
            </Button>
          </Upload>
        </div>
      </Card>

      <div className="flex justify-end">
        <Button type="primary" htmlType="submit" size="large" loading={saving} className="bg-slate-900">
          {submitLabel}
        </Button>
      </div>
    </Form>
  );
};
