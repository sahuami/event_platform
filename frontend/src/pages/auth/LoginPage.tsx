import React, { useState } from 'react';
import { Alert, Button, Card, Form, Input, Typography } from 'antd';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api, extractErrorMessage } from '../../utils/api';

const { Title, Text } = Typography;

export const LoginPage: React.FC = () => {
  const { setOrgSession } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const onFinish = async (values: { email: string; password: string }) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.post('/auth/login', values);
      const { token, organization } = res.data.data;
      setOrgSession(token, organization);
      navigate('/dashboard');
    } catch (err) {
      setErrorMsg(extractErrorMessage(err, 'Unable to sign in'));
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

      <Card className="w-full max-w-md shadow-sm border-slate-200 rounded-xl">
        <Title level={4} className="mb-1">
          Organization Sign In
        </Title>
        <Text type="secondary" className="block mb-5">
          Access your events, landing page builder, and registrations.
        </Text>

        {errorMsg && <Alert type="error" message={errorMsg} showIcon className="mb-4" />}

        <Form layout="vertical" onFinish={onFinish} requiredMark={false}>
          <Form.Item
            label="Work Email"
            name="email"
            rules={[
              { required: true, message: 'Please enter your email' },
              { type: 'email', message: 'Enter a valid email address' },
            ]}
          >
            <Input size="large" placeholder="org@techsphere.dev" />
          </Form.Item>

          <Form.Item
            label="Password"
            name="password"
            rules={[{ required: true, message: 'Please enter your password' }]}
          >
            <Input.Password size="large" placeholder="Enter your password" />
          </Form.Item>

          <Button
            type="primary"
            htmlType="submit"
            size="large"
            block
            loading={loading}
            className="bg-slate-900 mt-2"
          >
            Sign In
          </Button>
        </Form>

        <div className="mt-5 pt-4 border-t border-slate-100 text-center text-sm text-slate-600">
          New organization?{' '}
          <Link to="/register" className="font-medium text-blue-600 hover:underline">
            Create an account
          </Link>
        </div>

        <div className="mt-3 bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-600">
          <div className="font-medium text-slate-700 mb-1">Demo Credentials:</div>
          <div>Email: <code>org@techsphere.dev</code> · Password: <code>Org@1234</code></div>
        </div>
      </Card>
    </div>
  );
};
