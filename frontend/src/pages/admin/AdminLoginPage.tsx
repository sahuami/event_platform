import React, { useState } from 'react';
import { Alert, Button, Card, Form, Input, Typography } from 'antd';
import { ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api, extractErrorMessage } from '../../utils/api';

const { Title, Text } = Typography;

export const AdminLoginPage: React.FC = () => {
  const { setAdminSession } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const onFinish = async (values: { email: string; password: string }) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.post('/admin/login', values);
      const { token, admin } = res.data.data;
      setAdminSession(token, admin);
      navigate('/admin');
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, 'Admin login failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center items-center px-4 py-10">
      <Card className="w-full max-w-md rounded-xl border-slate-800 shadow-lg">
        <div className="flex items-center gap-2 text-slate-900 mb-2">
          <ShieldCheck size={22} className="text-blue-600" />
          <Title level={4} className="!mb-0">
            Platform Admin Sign In
          </Title>
        </div>
        <Text type="secondary" className="block mb-5">
          Manage registered organizations, review reported events, and monitor platform activity.
        </Text>

        {errorMsg && <Alert type="error" message={errorMsg} showIcon className="mb-4" />}

        <Form layout="vertical" onFinish={onFinish}>
          <Form.Item
            label="Admin Email"
            name="email"
            rules={[
              { required: true, message: 'Email is required' },
              { type: 'email', message: 'Enter a valid email' },
            ]}
          >
            <Input size="large" placeholder="admin@eventdesk.local" />
          </Form.Item>

          <Form.Item
            label="Password"
            name="password"
            rules={[{ required: true, message: 'Password is required' }]}
          >
            <Input.Password size="large" placeholder="Enter admin password" />
          </Form.Item>

          <Button
            type="primary"
            htmlType="submit"
            size="large"
            block
            loading={loading}
            className="bg-slate-900"
          >
            Sign In to Admin Console
          </Button>
        </Form>

        <div className="mt-4 bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-600">
          <div className="font-medium text-slate-700 mb-1">Seeded Admin Credentials:</div>
          <div>Email: <code>admin@eventdesk.local</code> · Password: <code>Admin@123</code></div>
        </div>

        <div className="mt-4 text-center text-xs">
          <Link to="/" className="text-slate-500 hover:text-slate-800">
            ← Back to EventDesk Home
          </Link>
        </div>
      </Card>
    </div>
  );
};
