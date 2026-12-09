import React, { useState } from 'react';
import { Alert, Button, Card, Form, Input, Typography, Upload } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import type { UploadFile } from 'antd/es/upload/interface';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api, extractErrorMessage } from '../../utils/api';

const { Title, Text } = Typography;

export const RegisterPage: React.FC = () => {
  const { setOrgSession } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [logoFileList, setLogoFileList] = useState<UploadFile[]>([]);

  const onFinish = async (values: {
    name: string;
    email: string;
    phone: string;
    password: string;
    description?: string;
  }) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      formData.append('name', values.name);
      formData.append('email', values.email);
      formData.append('phone', values.phone);
      formData.append('password', values.password);
      if (values.description) {
        formData.append('description', values.description);
      }
      const rawFile = logoFileList[0]?.originFileObj;
      if (rawFile) {
        formData.append('logo', rawFile);
      }

      const res = await api.post('/auth/register', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const { token, organization } = res.data.data;
      setOrgSession(token, organization);
      navigate('/dashboard');
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, 'Registration failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center px-4 py-10">
      <div className="mb-6 text-center">
        <Link to="/" className="inline-flex items-center gap-2 text-slate-900 no-underline">
          <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-sm">
            ED
          </div>
          <span className="font-bold text-lg">EventDesk</span>
        </Link>
      </div>

      <Card className="w-full max-w-lg shadow-sm border-slate-200 rounded-xl">
        <Title level={4} className="mb-1">
          Register Your Organization
        </Title>
        <Text type="secondary" className="block mb-5">
          Set up your workspace to create events and publish registration pages.
        </Text>

        {errorMsg && <Alert type="error" message={errorMsg} showIcon className="mb-4" />}

        <Form layout="vertical" onFinish={onFinish}>
          <Form.Item
            label="Organization Name"
            name="name"
            rules={[
              { required: true, message: 'Organization name is required' },
              { min: 2, message: 'Name must be at least 2 characters' },
            ]}
          >
            <Input size="large" placeholder="e.g. Horizon Tech Society" />
          </Form.Item>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4">
            <Form.Item
              label="Email Address"
              name="email"
              rules={[
                { required: true, message: 'Email is required' },
                { type: 'email', message: 'Enter a valid email' },
              ]}
            >
              <Input size="large" placeholder="team@organization.org" />
            </Form.Item>

            <Form.Item
              label="Phone Number"
              name="phone"
              rules={[
                { required: true, message: 'Phone number is required' },
                { pattern: /^[0-9+\-\s()]{7,20}$/, message: 'Invalid phone format' },
              ]}
            >
              <Input size="large" placeholder="+91 98765 43210" />
            </Form.Item>
          </div>

          <Form.Item
            label="Password"
            name="password"
            rules={[
              { required: true, message: 'Password is required' },
              { min: 6, message: 'Minimum 6 characters' },
            ]}
          >
            <Input.Password size="large" placeholder="Create a password" />
          </Form.Item>

          <Form.Item label="Organization Logo (optional)">
            <Upload
              beforeUpload={() => false}
              maxCount={1}
              accept="image/*"
              fileList={logoFileList}
              onChange={({ fileList }) => setLogoFileList(fileList)}
              listType="picture"
            >
              <Button icon={<UploadOutlined />}>Upload Logo</Button>
            </Upload>
          </Form.Item>

          <Form.Item label="Description" name="description">
            <Input.TextArea
              rows={3}
              placeholder="Tell attendees briefly about your organization..."
            />
          </Form.Item>

          <Button
            type="primary"
            htmlType="submit"
            size="large"
            block
            loading={loading}
            className="bg-slate-900 mt-1"
          >
            Create Organization Account
          </Button>
        </Form>

        <div className="mt-5 pt-4 border-t border-slate-100 text-center text-sm text-slate-600">
          Already registered?{' '}
          <Link to="/login" className="font-medium text-blue-600 hover:underline">
            Sign in
          </Link>
        </div>
      </Card>
    </div>
  );
};
