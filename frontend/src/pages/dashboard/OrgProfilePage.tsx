import React, { useState } from 'react';
import { Upload } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { api, extractErrorMessage, resolveAssetUrl } from '../../utils/api';
import { Card, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { Label } from '../../components/ui/label';

export const OrgProfilePage: React.FC = () => {
  const { organization, updateOrgData } = useAuth();
  const [name, setName] = useState(organization?.name || '');
  const [phone, setPhone] = useState(organization?.phone || '');
  const [description, setDescription] = useState(organization?.description || '');
  const [logoUrl, setLogoUrl] = useState<string>(organization?.logo_url || '');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleUploadLogo = async (file: File) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/uploads/image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setLogoUrl(res.data.data.url);
      toast.success('Logo uploaded');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Upload failed'));
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/auth/profile', {
        name,
        phone,
        description,
        logo_url: logoUrl || null,
      });
      updateOrgData(res.data.data.organization);
      toast.success('Organization profile updated');
    } catch (err) {
      toast.error(extractErrorMessage(err, 'Failed to update profile'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Organization Profile</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Manage your public organizer name, logo, and contact details.
        </p>
      </div>

      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-4 mb-6 pb-5 border-b border-slate-100">
            <div className="w-16 h-16 rounded-full bg-slate-900 text-white flex items-center justify-center text-xl font-bold overflow-hidden border border-slate-200 shrink-0">
              {logoUrl ? (
                <img
                  src={resolveAssetUrl(logoUrl)}
                  alt={name}
                  className="w-full h-full object-cover"
                />
              ) : (
                organization?.name?.charAt(0)?.toUpperCase() || 'O'
              )}
            </div>
            <div>
              <label className="inline-flex items-center gap-2 border border-slate-200 bg-white hover:bg-slate-50 rounded-lg px-3 py-2 text-sm font-medium cursor-pointer">
                <Upload size={14} />
                <span>{uploading ? 'Uploading...' : 'Change Logo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleUploadLogo(file);
                  }}
                />
              </label>
              <div className="text-xs text-slate-500 mt-1.5">PNG, JPG, or WebP up to 5MB.</div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Email (read-only)</Label>
              <Input value={organization?.email || ''} disabled />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="org-name">Organization Name</Label>
              <Input
                id="org-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="org-phone">Phone Number</Label>
              <Input
                id="org-phone"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="org-desc">Description</Label>
              <Textarea
                id="org-desc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <Button type="submit" disabled={saving}>
              {saving ? 'Saving...' : 'Save Profile'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};
