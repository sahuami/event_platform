import React from 'react';
import { Calendar, Clock, Globe, Mail, MapPin, Phone, PlayCircle, Users } from 'lucide-react';
import type {
  EventRecord,
  FormFieldConfig,
  LandingPageConfig,
  LandingSection,
  TicketCategory,
} from '../../types';
import { resolveAssetUrl } from '../../utils/api';
import { formatEventDate, formatTime12h } from '../../utils/formatters';
import { DynamicRegistrationForm } from './DynamicRegistrationForm';

interface LandingPageRendererProps {
  event: Partial<EventRecord>;
  organization?: {
    name?: string;
    logo_url?: string | null;
    description?: string | null;
  };
  landingPage: LandingPageConfig;
  formFields: FormFieldConfig[];
  tickets: TicketCategory[];
  registrationOpen?: boolean;
  closedReason?: string | null;
  previewMode?: boolean;
  onSubmitRegistration?: (payload: {
    ticketCategoryId: number;
    responses: Record<string, any>;
    files: Record<string, File>;
  }) => Promise<void>;
  onReportClick?: () => void;
}

export const LandingPageRenderer: React.FC<LandingPageRendererProps> = ({
  event,
  organization,
  landingPage,
  formFields,
  tickets,
  registrationOpen = true,
  closedReason = null,
  previewMode = false,
  onSubmitRegistration,
  onReportClick,
}) => {
  const theme = landingPage.theme_config || {
    primaryColor: '#2563eb',
    accentColor: '#0f172a',
    bgColor: '#ffffff',
    surfaceColor: '#f8fafc',
    textColor: '#0f172a',
    fontFamily: 'Plus Jakarta Sans',
    buttonStyle: 'rounded',
  };

  const bannerSrc = resolveAssetUrl(theme.heroBannerUrl || event.banner_url);
  const eventLogoSrc = resolveAssetUrl(event.logo_url || organization?.logo_url);
  const enabledSections = (landingPage.sections || []).filter((s) => s.enabled);

  const totalSeatsRemaining =
    event.seats_remaining ??
    tickets.reduce((sum, t) => sum + Math.max(0, t.quantity - (t.sold_count || 0)), 0);

  const renderSection = (section: LandingSection) => {
    switch (section.type) {
      case 'about':
        return (
          <div className="space-y-4">
            {section.data?.heading && (
              <h3 className="text-xl font-semibold m-0" style={{ color: theme.textColor }}>
                {section.data.heading}
              </h3>
            )}
            <p className="text-base leading-relaxed whitespace-pre-line opacity-85 m-0">
              {section.data?.body || event.description}
            </p>
            {section.data?.imageUrl && (
              <img
                src={resolveAssetUrl(section.data.imageUrl)}
                alt={section.title}
                className="w-full max-h-80 object-cover rounded-xl border border-black/10"
              />
            )}
          </div>
        );

      case 'schedule': {
        const items = Array.isArray(section.data?.items) ? section.data.items : [];
        if (items.length === 0) {
          return <p className="text-sm opacity-60 m-0">Schedule details will be announced soon.</p>;
        }
        return (
          <div className="space-y-3">
            {items.map((item: any, idx: number) => (
              <div
                key={idx}
                className="p-4 rounded-xl border border-black/10 flex flex-col sm:flex-row gap-3"
                style={{ backgroundColor: theme.surfaceColor }}
              >
                <div
                  className="text-sm font-semibold shrink-0 sm:w-24"
                  style={{ color: theme.primaryColor }}
                >
                  {item.time || 'TBA'}
                </div>
                <div>
                  <div className="font-semibold text-base">{item.title}</div>
                  {item.speaker && (
                    <div className="text-xs opacity-70 mt-0.5">Speaker: {item.speaker}</div>
                  )}
                  {item.description && (
                    <p className="text-sm opacity-80 mt-1.5 mb-0">{item.description}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        );
      }

      case 'speakers': {
        const items = Array.isArray(section.data?.items) ? section.data.items : [];
        if (items.length === 0) {
          return <p className="text-sm opacity-60 m-0">Speaker lineup will be published shortly.</p>;
        }
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {items.map((sp: any, idx: number) => (
              <div
                key={idx}
                className="p-4 rounded-xl border border-black/10 flex gap-3.5 items-start"
                style={{ backgroundColor: theme.surfaceColor }}
              >
                {sp.avatarUrl ? (
                  <img
                    src={resolveAssetUrl(sp.avatarUrl)}
                    alt={sp.name}
                    className="w-14 h-14 rounded-full object-cover shrink-0 border border-black/10"
                  />
                ) : (
                  <div
                    className="w-14 h-14 rounded-full flex items-center justify-center font-bold text-white shrink-0"
                    style={{ backgroundColor: theme.primaryColor }}
                  >
                    {(sp.name || 'S').charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <div className="font-semibold text-base">{sp.name}</div>
                  {sp.role && <div className="text-xs opacity-75">{sp.role}</div>}
                  {sp.bio && <p className="text-sm opacity-80 mt-1.5 mb-0">{sp.bio}</p>}
                </div>
              </div>
            ))}
          </div>
        );
      }

      case 'sponsors': {
        const items = Array.isArray(section.data?.items) ? section.data.items : [];
        if (items.length === 0) {
          return <p className="text-sm opacity-60 m-0">Partner announcements coming soon.</p>;
        }
        return (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {items.map((sp: any, idx: number) => (
              <div
                key={idx}
                className="p-4 rounded-xl border border-black/10 flex flex-col items-center text-center"
                style={{ backgroundColor: theme.surfaceColor }}
              >
                {sp.logoUrl && (
                  <img
                    src={resolveAssetUrl(sp.logoUrl)}
                    alt={sp.name}
                    className="h-10 object-contain mb-2"
                  />
                )}
                <div className="font-semibold text-sm">{sp.name}</div>
                {sp.tier && <div className="text-xs opacity-65 mt-0.5">{sp.tier}</div>}
              </div>
            ))}
          </div>
        );
      }

      case 'venue':
        return (
          <div
            className="p-5 rounded-xl border border-black/10 space-y-2"
            style={{ backgroundColor: theme.surfaceColor }}
          >
            <div className="flex items-center gap-2 font-semibold">
              {event.event_mode === 'online' ? <Globe size={16} /> : <MapPin size={16} />}
              <span>
                {event.event_mode === 'online'
                  ? 'Online Event Access'
                  : section.data?.venueName || event.venue_name || 'Venue TBA'}
              </span>
            </div>
            {(section.data?.address || event.venue_address) && (
              <p className="text-sm opacity-80 m-0">{section.data?.address || event.venue_address}</p>
            )}
            {section.data?.directionsNote && (
              <p className="text-sm opacity-75 m-0">{section.data.directionsNote}</p>
            )}
            {section.data?.mapLink && (
              <a
                href={section.data.mapLink}
                target="_blank"
                rel="noreferrer"
                className="inline-block text-sm font-medium underline mt-1"
                style={{ color: theme.primaryColor }}
              >
                Open in Maps
              </a>
            )}
          </div>
        );

      case 'faqs': {
        const items = Array.isArray(section.data?.items) ? section.data.items : [];
        if (items.length === 0) return null;
        return (
          <div className="space-y-3">
            {items.map((faq: any, idx: number) => (
              <div
                key={idx}
                className="p-4 rounded-xl border border-black/10"
                style={{ backgroundColor: theme.surfaceColor }}
              >
                <div className="font-semibold text-sm">{faq.question}</div>
                <p className="text-sm opacity-80 mt-1 mb-0">{faq.answer}</p>
              </div>
            ))}
          </div>
        );
      }

      case 'contact':
        return (
          <div
            className="p-5 rounded-xl border border-black/10 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm"
            style={{ backgroundColor: theme.surfaceColor }}
          >
            <div>
              <div className="text-xs opacity-65">Organizer</div>
              <div className="font-semibold">
                {section.data?.contactName || event.organizer_name}
              </div>
            </div>
            {(section.data?.email || event.contact_email) && (
              <div className="flex items-center gap-2">
                <Mail size={14} />
                <span>{section.data?.email || event.contact_email}</span>
              </div>
            )}
            {(section.data?.phone || event.contact_phone) && (
              <div className="flex items-center gap-2">
                <Phone size={14} />
                <span>{section.data?.phone || event.contact_phone}</span>
              </div>
            )}
            {section.data?.website && (
              <div className="flex items-center gap-2">
                <Globe size={14} />
                <a
                  href={section.data.website}
                  target="_blank"
                  rel="noreferrer"
                  style={{ color: theme.primaryColor }}
                  className="underline"
                >
                  {section.data.website}
                </a>
              </div>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  const isEditorial = landingPage.template_id === 'editorial';
  const isMinimal = landingPage.template_id === 'minimal';

  return (
    <div
      style={{
        backgroundColor: theme.bgColor,
        color: theme.textColor,
        fontFamily: `"${theme.fontFamily}", sans-serif`,
      }}
      className="min-h-full"
    >
      {/* Hero section varies meaningfully by template */}
      {isEditorial ? (
        <header className="border-b border-black/10" style={{ backgroundColor: theme.surfaceColor }}>
          <div className="max-w-6xl mx-auto px-5 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center gap-2.5">
                {eventLogoSrc && (
                  <img src={eventLogoSrc} alt="Logo" className="w-9 h-9 rounded-lg object-cover" />
                )}
                <span className="text-xs font-semibold uppercase tracking-widest opacity-70">
                  {organization?.name || event.organizer_name} · {event.category}
                </span>
              </div>
              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-tight m-0">
                {landingPage.headline || event.title}
              </h1>
              {landingPage.subheadline && (
                <p className="text-base sm:text-lg opacity-80 m-0">{landingPage.subheadline}</p>
              )}
              <div className="flex flex-wrap gap-4 pt-2 text-sm opacity-85">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar size={15} /> {formatEventDate(event.event_date)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={15} /> {formatTime12h(event.start_time)} – {formatTime12h(event.end_time)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users size={15} /> {totalSeatsRemaining} seats remaining
                </span>
              </div>
            </div>
            <div className="lg:col-span-5">
              {bannerSrc ? (
                <img
                  src={bannerSrc}
                  alt={event.title}
                  className="w-full h-64 sm:h-72 object-cover rounded-2xl border border-black/10 shadow-sm"
                />
              ) : (
                <div
                  className="w-full h-64 rounded-2xl flex flex-col justify-between p-6 text-white"
                  style={{ backgroundColor: theme.primaryColor }}
                >
                  <span className="text-xs uppercase tracking-wider opacity-80">Free Pass</span>
                  <div className="text-2xl font-bold">{event.venue_name || 'Online Event'}</div>
                </div>
              )}
            </div>
          </div>
        </header>
      ) : isMinimal ? (
        <header className="max-w-3xl mx-auto px-5 pt-12 pb-8 text-center border-b border-black/10">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest opacity-70 mb-3">
            <span>{organization?.name || event.organizer_name}</span>
            <span>·</span>
            <span>{event.category}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight m-0">
            {landingPage.headline || event.title}
          </h1>
          {landingPage.subheadline && (
            <p className="text-base opacity-80 mt-3 mb-0">{landingPage.subheadline}</p>
          )}
          <div className="flex flex-wrap justify-center gap-4 mt-5 text-sm opacity-85">
            <span className="inline-flex items-center gap-1.5">
              <Calendar size={15} /> {formatEventDate(event.event_date)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock size={15} /> {formatTime12h(event.start_time)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users size={15} /> {totalSeatsRemaining} seats left
            </span>
          </div>
          {bannerSrc && (
            <img
              src={bannerSrc}
              alt={event.title}
              className="w-full max-h-80 object-cover rounded-xl mt-6 border border-black/10"
            />
          )}
        </header>
      ) : (
        /* Modern Hero */
        <header
          className="relative overflow-hidden text-white"
          style={{ backgroundColor: theme.accentColor }}
        >
          {bannerSrc && (
            <img
              src={bannerSrc}
              alt={event.title}
              className="absolute inset-0 w-full h-full object-cover opacity-30"
            />
          )}
          <div className="relative max-w-6xl mx-auto px-5 py-14 sm:py-20">
            <div className="flex items-center gap-3 mb-4">
              {eventLogoSrc && (
                <img
                  src={eventLogoSrc}
                  alt="Organizer logo"
                  className="w-10 h-10 rounded-lg object-cover bg-white/10"
                />
              )}
              <span className="text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded bg-white/15">
                {organization?.name || event.organizer_name} · {event.category}
              </span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight max-w-3xl m-0">
              {landingPage.headline || event.title}
            </h1>
            {landingPage.subheadline && (
              <p className="text-base sm:text-lg text-white/85 max-w-2xl mt-3 mb-0">
                {landingPage.subheadline}
              </p>
            )}

            {(landingPage.highlights || []).length > 0 && (
              <div className="flex flex-wrap gap-2 mt-5">
                {landingPage.highlights.map((h, i) => (
                  <span
                    key={i}
                    className="text-xs font-medium px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm"
                  >
                    {h}
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-5 mt-7 text-sm text-white/90">
              <span className="inline-flex items-center gap-1.5">
                <Calendar size={16} /> {formatEventDate(event.event_date)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock size={16} /> {formatTime12h(event.start_time)} – {formatTime12h(event.end_time)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={16} />{' '}
                {event.event_mode === 'online' ? 'Online Event' : event.venue_name || 'Venue TBA'}
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Users size={16} /> {totalSeatsRemaining} seats left
              </span>
            </div>
          </div>
        </header>
      )}

      {/* Main Content + Registration Form */}
      <main
        className={
          isMinimal
            ? 'max-w-3xl mx-auto px-5 py-10 space-y-10'
            : 'max-w-6xl mx-auto px-5 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start'
        }
      >
        <div className={isMinimal ? 'space-y-10' : 'lg:col-span-7 space-y-10'}>
          {enabledSections.map((section) => (
            <section key={section.id} className="space-y-3">
              <div className="flex items-center gap-2.5">
                <span
                  className="w-1.5 h-5 rounded-full"
                  style={{ backgroundColor: theme.primaryColor }}
                />
                <h2 className="text-xl sm:text-2xl font-bold m-0">{section.title}</h2>
              </div>
              {renderSection(section)}
            </section>
          ))}

          {/* Optional Promo Video & Gallery Media */}
          {event.promo_video_url && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold m-0">Event Promo</h2>
              <a
                href={event.promo_video_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-black/15 font-medium text-sm"
                style={{ color: theme.primaryColor }}
              >
                <PlayCircle size={18} /> Watch Promotional Video
              </a>
            </section>
          )}

          {Array.isArray(event.gallery_images) && event.gallery_images.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-xl font-bold m-0">Gallery</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {event.gallery_images.map((imgUrl, idx) => (
                  <img
                    key={idx}
                    src={resolveAssetUrl(imgUrl)}
                    alt={`Gallery ${idx + 1}`}
                    className="w-full h-32 object-cover rounded-lg border border-black/10"
                  />
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className={isMinimal ? 'pt-4 border-t border-black/10' : 'lg:col-span-5 lg:sticky lg:top-6'}>
          <div
            className="rounded-2xl border border-black/10 p-5 sm:p-6 shadow-sm"
            style={{ backgroundColor: '#ffffff', color: '#0f172a' }}
          >
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-lg font-bold m-0 text-slate-900">Register Now</h3>
                <p className="text-xs text-slate-500 m-0 mt-0.5">
                  Instant confirmation · Free entry
                </p>
              </div>
              <span
                className="text-xs font-semibold px-2.5 py-1 rounded-full"
                style={{
                  backgroundColor: `${theme.primaryColor}15`,
                  color: theme.primaryColor,
                }}
              >
                {totalSeatsRemaining} seats left
              </span>
            </div>

            <DynamicRegistrationForm
              fields={formFields}
              tickets={tickets}
              registrationOpen={registrationOpen}
              closedReason={closedReason}
              primaryColor={theme.primaryColor}
              buttonStyle={theme.buttonStyle}
              previewMode={previewMode}
              onSubmitRegistration={onSubmitRegistration}
            />
          </div>

          {!previewMode && onReportClick && (
            <div className="text-center mt-3">
              <button
                type="button"
                onClick={onReportClick}
                className="text-xs opacity-60 hover:opacity-100 underline bg-transparent border-0 cursor-pointer"
                style={{ color: theme.textColor }}
              >
                Report inappropriate event
              </button>
            </div>
          )}
        </aside>
      </main>
    </div>
  );
};
