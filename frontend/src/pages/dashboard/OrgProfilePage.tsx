import React, { useState } from 'react';
import { Avatar, Button, Card, Form, Input, message, Typography, Upload } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import { useAuth } from '../../context/AuthContext';
import { api, extractErrorMessage, resolveAssetUrl } from '../../utils/api';

const { Title, Text } = Typography;

export const OrgProfilePage: React.FC = () => {
  const { organization, updateOrgData } = useAuth();
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [logoUrl, setLogoUrl] = useState<string>(organization?.logo_url || '');

  const handleUploadLogo = async (file: File) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/uploads/image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setLogoUrl(res.data.data.url);
      message.success('Logo uploaded');
    } catch (err) {
      message.error(extractErrorMessage(err, 'Upload failed'));
    } finally {
      setUploading(false);
    }
  };

  const onFinish = async (values: { name: string; phone: string; description?: string }) => {
    setSaving(true);
    try {
      const res = await api.put('/auth/profile', {
        ...values,
        logo_url: logoUrl || null,
      });
      updateOrgData(res.data.data.organization);
      message.success('Organization profile updated');
    } catch (err) {
      message.error(extractErrorMessage(err, 'Failed to update profile'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <Title level={3} className="!mb-1">
          Organization Profile
        </Title>
        <Text type="secondary">Manage your public organizer name, logo, and contact details.</Text>
      </div>

      <Card className="border-slate-200 rounded-xl">
        <div className="flex items-center gap-4 mb-6 pb-5 border-b border-slate-100">
          <Avatar
            size={64}
            src={resolveAssetUrl(logoUrl) || undefined}
            className="bg-slate-900 text-white text-xl"
          >
            {organization?.name?.charAt(0)?.toUpperCase() || 'O'}
          </Avatar>
          <div>
            <Upload
              showUploadList={false}
              accept="image/*"
              beforeUpload={(file) => {
                handleUploadLogo(file);
                return false;
              }}
            >
              <Button icon={<UploadOutlined />} loading={uploading}>
                Change Logo
              </Button>
            </Upload>
            <div className="text-xs text-slate-500 mt-1.5">PNG, JPG, or WebP up to 5MB.</div>
          </div>
        </div>

        <Form
          layout="vertical"
          initialValues={{
            name: organization?.name || '',
            phone: organization?.phone || '',
            description: organization?.description || '',
          }}
          onFinish={onFinish}
        >
          <Form.Item label="Email (read-only)">
            <Input value={organization?.email} disabled />
          </Form.Item>

          <Form.Item
            label="Organization Name"
            name="name"
            rules={[{ required: true, message: 'Organization name is required' }]}
          >
            <Input />
          </Form.Item>

          <Form.Item
            label="Phone Number"
            name="phone"
            rules={[
              { required: true, message: 'Phone number is required' },
              { pattern: /^[0-9+\-\s()]{7,20}$/, message: 'Invalid phone format' },
            ]}
          >
            <Input />
          </Form.Item>

          <Form.Item label="Description" name="description">
            <Input.TextArea rows={4} />
          </Form.Item>

          <Button type="primary" htmlType="submit" loading={saving} className="bg-slate-900">
            Save Profile
          </Button>
        </Form>
      </Card>
    </div>
  );
};
