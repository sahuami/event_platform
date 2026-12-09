import React, { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api, extractErrorMessage } from '../../utils/api';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Alert } from '../../components/ui/alert';

export const AdminLoginPage: React.FC = () => {
  const { setAdminSession } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.post('/admin/login', { email, password });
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
      <Card className="w-full max-w-md border-slate-800 shadow-lg">
        <CardHeader>
          <div className="flex items-center gap-2 text-slate-900">
            <ShieldCheck size={22} className="text-blue-600" />
            <CardTitle className="text-xl">Platform Admin Sign In</CardTitle>
          </div>
          <p className="text-sm text-slate-500">
            Manage registered organizations, review reported events, and monitor platform activity.
          </p>
        </CardHeader>
        <CardContent>
          {errorMsg && <Alert variant="error" description={errorMsg} className="mb-4" />}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="admin-email">Admin Email</Label>
              <Input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@eventdesk.local"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-password">Password</Label>
              <Input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
              />
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign In to Admin Console'}
            </Button>
          </form>

          <div className="mt-4 bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-600">
            <div className="font-medium text-slate-700 mb-1">Seeded Admin Credentials:</div>
            <div>
              Email: <code>admin@eventdesk.local</code> · Password: <code>Admin@123</code>
            </div>
          </div>

          <div className="mt-4 text-center text-xs">
            <Link to="/" className="text-slate-500 hover:text-slate-800">
              ← Back to EventDesk Home
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
