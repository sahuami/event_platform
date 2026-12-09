import React, { useState } from 'react';
import { Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import type { EventMode, EventRecord } from '../../types';
import { api, extractErrorMessage, resolveAssetUrl } from '../../utils/api';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { Label } from '../ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';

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
  const [title, setTitle] = useState(initialEvent?.title || '');
  const [slug, setSlug] = useState(initialEvent?.slug || '');
  const [category, setCategory] = useState(initialEvent?.category || 'Conference');
  const [description, setDescription] = useState(initialEvent?.description || '');
  const [eventDate, setEventDate] = useState(initialEvent?.event_date || '');
  const [startTime, setStartTime] = useState(initialEvent?.start_time || '10:00');
  const [endTime, setEndTime] = useState(initialEvent?.end_time || '17:00');
  const [maxCapacity, setMaxCapacity] = useState<number>(initialEvent?.max_capacity || 100);
  const [eventMode, setEventMode] = useState<EventMode>(initialEvent?.event_mode || 'offline');
  const [venueName, setVenueName] = useState(initialEvent?.venue_name || '');
  const [venueAddress, setVenueAddress] = useState(initialEvent?.venue_address || '');
  const [onlineLink, setOnlineLink] = useState(initialEvent?.online_link || '');
  const [organizerName, setOrganizerName] = useState(initialEvent?.organizer_name || '');
  const [contactEmail, setContactEmail] = useState(initialEvent?.contact_email || '');
  const [contactPhone, setContactPhone] = useState(initialEvent?.contact_phone || '');
  const [promoVideoUrl, setPromoVideoUrl] = useState(initialEvent?.promo_video_url || '');

  const [bannerUrl, setBannerUrl] = useState(initialEvent?.banner_url || '');
  const [logoUrl, setLogoUrl] = useState(initialEvent?.logo_url || '');
  const [galleryImages, setGalleryImages] = useState<string[]>(initialEvent?.gallery_images || []);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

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
      toast.success('Image uploaded');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Image upload failed'));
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
      toast.success('Gallery image added');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Upload failed'));
    } finally {
      setUploadingField(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (description.trim().length < 10) {
      toast.error('Description must be at least 10 characters');
      return;
    }

    setSaving(true);
    try {
      await onSubmitValues({
        title: title.trim(),
        slug: slug.trim() || undefined,
        description: description.trim(),
        category,
        event_mode: eventMode,
        event_date: eventDate,
        start_time: startTime,
        end_time: endTime,
        venue_name: venueName.trim(),
        venue_address: venueAddress.trim(),
        online_link: onlineLink.trim(),
        organizer_name: organizerName.trim(),
        contact_email: contactEmail.trim(),
        contact_phone: contactPhone.trim(),
        banner_url: bannerUrl,
        logo_url: logoUrl,
        gallery_images: galleryImages,
        promo_video_url: promoVideoUrl.trim(),
        max_capacity: Number(maxCapacity) || 100,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle>Basic Information</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="ev-title">Event Name *</Label>
              <Input
                id="ev-title"
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. TechFest 2027"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Category *</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {initialEvent?.id && (
            <div className="space-y-1.5">
              <Label htmlFor="ev-slug">Public URL Slug</Label>
              <div className="flex items-center">
                <span className="h-10 px-3 flex items-center bg-slate-100 border border-r-0 border-slate-200 rounded-l-lg text-sm text-slate-500">
                  /event/
                </span>
                <Input
                  id="ev-slug"
                  pattern="^[a-z0-9-]+$"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase())}
                  placeholder="techfest-2027"
                  className="rounded-l-none"
                />
              </div>
              <p className="text-xs text-slate-500">Lowercase letters, numbers, and hyphens only.</p>
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="ev-desc">Description *</Label>
            <Textarea
              id="ev-desc"
              rows={4}
              required
              minLength={10}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what attendees will learn or experience..."
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="ev-date">Event Date *</Label>
              <Input
                id="ev-date"
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ev-start">Start Time *</Label>
              <Input
                id="ev-start"
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ev-end">End Time *</Label>
              <Input
                id="ev-end"
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ev-cap">Max Capacity *</Label>
              <Input
                id="ev-cap"
                type="number"
                min={1}
                max={1000000}
                required
                value={maxCapacity}
                onChange={(e) => setMaxCapacity(Number(e.target.value))}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Mode &amp; Venue</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="inline-flex rounded-lg border border-slate-200 p-1 bg-slate-50">
            <button
              type="button"
              onClick={() => setEventMode('offline')}
              className={`px-3.5 py-1.5 rounded-md text-sm font-medium transition-colors ${
                eventMode === 'offline' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              Offline (In-Person)
            </button>
            <button
              type="button"
              onClick={() => setEventMode('online')}
              className={`px-3.5 py-1.5 rounded-md text-sm font-medium transition-colors ${
                eventMode === 'online' ? 'bg-slate-900 text-white' : 'text-slate-600'
              }`}
            >
              Online (Virtual)
            </button>
          </div>

          {eventMode === 'offline' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="ev-vname">Venue Name</Label>
                <Input
                  id="ev-vname"
                  value={venueName}
                  onChange={(e) => setVenueName(e.target.value)}
                  placeholder="e.g. Auditorium Hall B"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ev-vaddr">Venue Address</Label>
                <Input
                  id="ev-vaddr"
                  value={venueAddress}
                  onChange={(e) => setVenueAddress(e.target.value)}
                  placeholder="Street, City, Postal Code"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="ev-link">Online Meeting / Stream Link</Label>
              <Input
                id="ev-link"
                type="url"
                value={onlineLink}
                onChange={(e) => setOnlineLink(e.target.value)}
                placeholder="https://meet.google.com/..."
              />
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Organizer &amp; Contact Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="ev-orgname">Organizer Display Name *</Label>
            <Input
              id="ev-orgname"
              required
              value={organizerName}
              onChange={(e) => setOrganizerName(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ev-cemail">Contact Email *</Label>
            <Input
              id="ev-cemail"
              type="email"
              required
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ev-cphone">Contact Phone *</Label>
            <Input
              id="ev-cphone"
              required
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Event Media &amp; Bonus Assets</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label>Event Banner</Label>
              {bannerUrl && (
                <div className="space-y-2">
                  <img
                    src={resolveAssetUrl(bannerUrl)}
                    alt="Banner preview"
                    className="w-full h-36 object-cover rounded-lg border border-slate-200"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="text-red-600"
                    onClick={() => setBannerUrl('')}
                  >
                    Remove Banner
                  </Button>
                </div>
              )}
              <div>
                <label className="inline-flex items-center gap-2 border border-slate-200 bg-white hover:bg-slate-50 rounded-lg px-3 py-2 text-sm font-medium cursor-pointer">
                  <Upload size={14} />
                  <span>
                    {uploadingField === 'banner'
                      ? 'Uploading...'
                      : bannerUrl
                        ? 'Replace Banner'
                        : 'Upload Banner Image'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadSingleImage(f, 'banner');
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Event Logo</Label>
              {logoUrl && (
                <div className="flex items-center gap-3">
                  <img
                    src={resolveAssetUrl(logoUrl)}
                    alt="Logo preview"
                    className="w-16 h-16 object-cover rounded-lg border border-slate-200"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="text-red-600"
                    onClick={() => setLogoUrl('')}
                  >
                    Remove
                  </Button>
                </div>
              )}
              <div>
                <label className="inline-flex items-center gap-2 border border-slate-200 bg-white hover:bg-slate-50 rounded-lg px-3 py-2 text-sm font-medium cursor-pointer">
                  <Upload size={14} />
                  <span>
                    {uploadingField === 'logo'
                      ? 'Uploading...'
                      : logoUrl
                        ? 'Replace Logo'
                        : 'Upload Event Logo'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadSingleImage(f, 'logo');
                    }}
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ev-video">Promotional Video Link (Optional)</Label>
            <Input
              id="ev-video"
              type="url"
              value={promoVideoUrl}
              onChange={(e) => setPromoVideoUrl(e.target.value)}
              placeholder="https://youtube.com/watch?v=..."
            />
          </div>

          <div className="space-y-2">
            <Label>Additional Gallery Images (Optional)</Label>
            {galleryImages.length > 0 && (
              <div className="flex flex-wrap gap-3">
                {galleryImages.map((url, idx) => (
                  <div key={idx} className="relative">
                    <img
                      src={resolveAssetUrl(url)}
                      alt={`Gallery ${idx + 1}`}
                      className="w-24 h-20 object-cover rounded-lg border border-slate-200"
                    />
                    <button
                      type="button"
                      onClick={() => setGalleryImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full p-1"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <label className="inline-flex items-center gap-2 border border-slate-200 bg-white hover:bg-slate-50 rounded-lg px-3 py-2 text-sm font-medium cursor-pointer">
              <Upload size={14} />
              <span>{uploadingField === 'gallery' ? 'Uploading...' : 'Add Gallery Image'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) uploadGalleryImage(f);
                }}
              />
            </label>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" size="lg" disabled={saving}>
          {saving ? 'Saving...' : submitLabel}
        </Button>
      </div>
    </form>
  );
};
