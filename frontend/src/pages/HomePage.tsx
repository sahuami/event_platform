import React from 'react';
import { ArrowRight, Calendar, Layers, Ticket, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';

export const HomePage: React.FC = () => {
  const { organization } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-bold text-sm">
              ED
            </div>
            <span className="font-bold text-lg tracking-tight">EventDesk</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/event/devsummit-2026"
              className="text-sm text-slate-600 hover:text-slate-900 hidden sm:inline"
            >
              Live Demo Event
            </Link>
            <Link
              to="/admin/login"
              className="text-sm text-slate-600 hover:text-slate-900 hidden sm:inline"
            >
              Admin
            </Link>
            {organization ? (
              <Link to="/dashboard">
                <Button>Go to Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="outline">Sign In</Button>
                </Link>
                <Link to="/register">
                  <Button>Register Org</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
          <div className="max-w-3xl">
            <Badge variant="blue" className="mb-4 px-3 py-1">
              Multi-tenant Event &amp; Registration Platform
            </Badge>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-tight mb-5">
              Publish event pages, collect custom registrations, and manage seats in one place.
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed mb-8 max-w-2xl">
              Built for communities, colleges, and tech organizations. Design your event landing page
              with modular sections, configure dynamic attendee fields, enforce ticket caps, and
              export verified attendee lists.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to={organization ? '/dashboard' : '/register'}>
                <Button size="lg">
                  <span>
                    {organization ? 'Open Organizer Dashboard' : 'Create Organization Account'}
                  </span>
                  <ArrowRight size={16} />
                </Button>
              </Link>
              <Link to="/event/devsummit-2026">
                <Button variant="outline" size="lg">
                  View Sample Public Event
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-14">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <Layers className="text-blue-600 mb-3" size={20} />
              <h3 className="font-semibold text-slate-900 mb-1.5">Landing Page Studio</h3>
              <p className="text-sm text-slate-600">
                Switch between 3 layout templates, reorder sections, upload media, and preview live.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <Calendar className="text-emerald-600 mb-3" size={20} />
              <h3 className="font-semibold text-slate-900 mb-1.5">Dynamic Form Builder</h3>
              <p className="text-sm text-slate-600">
                Add text, dropdown, radio, checkbox, date, or file-upload fields with validation rules.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <Ticket className="text-amber-600 mb-3" size={20} />
              <h3 className="font-semibold text-slate-900 mb-1.5">Ticket &amp; Seat Control</h3>
              <p className="text-sm text-slate-600">
                Set free ticket categories, overall capacity, and windows with atomic seat locking.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <Users className="text-indigo-600 mb-3" size={20} />
              <h3 className="font-semibold text-slate-900 mb-1.5">Participant Tracking</h3>
              <p className="text-sm text-slate-600">
                Search, filter by ticket or date, review responses, generate QR passes, and export CSV.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500 gap-2">
          <span>EventDesk — Event Management &amp; Registration Platform</span>
          <div className="flex gap-4">
            <Link to="/login" className="hover:text-slate-800">Org Sign In</Link>
            <Link to="/admin/login" className="hover:text-slate-800">Admin Login</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
