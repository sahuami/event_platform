function buildDefaultLandingPage(event) {
  return {
    template_id: 'modern',
    headline: event.title,
    subheadline: `Hosted by ${event.organizer_name} • ${event.category}`,
    highlights: [
      event.event_mode === 'online' ? 'Live Online Session' : 'In-Person Experience',
      'Free Registration',
      'Curated Networking & Q&A',
    ],
    theme_config: {
      primaryColor: '#2563eb',
      accentColor: '#0f172a',
      bgColor: '#ffffff',
      surfaceColor: '#f8fafc',
      textColor: '#0f172a',
      fontFamily: 'Plus Jakarta Sans',
      buttonStyle: 'rounded',
      heroBannerUrl: event.banner_url || '',
    },
    sections: [
      {
        id: 'sec-about',
        type: 'about',
        title: 'About the Event',
        enabled: true,
        data: {
          heading: 'What to expect',
          body: event.description,
          imageUrl: '',
        },
      },
      {
        id: 'sec-schedule',
        type: 'schedule',
        title: 'Event Schedule',
        enabled: true,
        data: {
          items: [
            {
              time: event.start_time ? event.start_time.slice(0, 5) : '10:00',
              title: 'Check-in & Welcome Note',
              speaker: event.organizer_name,
              description: 'Opening remarks and overview of the sessions.',
            },
          ],
        },
      },
      {
        id: 'sec-speakers',
        type: 'speakers',
        title: 'Speakers & Guests',
        enabled: true,
        data: {
          items: [],
        },
      },
      {
        id: 'sec-sponsors',
        type: 'sponsors',
        title: 'Sponsors & Partners',
        enabled: false,
        data: {
          items: [],
        },
      },
      {
        id: 'sec-venue',
        type: 'venue',
        title: 'Venue Details',
        enabled: true,
        data: {
          mode: event.event_mode,
          venueName: event.venue_name || '',
          address: event.venue_address || '',
          directionsNote:
            event.event_mode === 'online'
              ? 'Joining link will be shared with registered attendees before the session starts.'
              : 'Please arrive 20 minutes early for badge verification.',
          mapLink: '',
        },
      },
      {
        id: 'sec-faqs',
        type: 'faqs',
        title: 'Frequently Asked Questions',
        enabled: true,
        data: {
          items: [
            {
              question: 'Is there any registration fee?',
              answer: 'No, registration is completely free for all ticket categories.',
            },
          ],
        },
      },
      {
        id: 'sec-contact',
        type: 'contact',
        title: 'Contact Information',
        enabled: true,
        data: {
          contactName: event.organizer_name,
          email: event.contact_email,
          phone: event.contact_phone,
          website: '',
        },
      },
    ],
  };
}

function buildDefaultFormFields() {
  return [
    {
      field_key: 'full_name',
      label: 'Full Name',
      field_type: 'short_text',
      placeholder: 'Enter your full name',
      is_required: 1,
      options: null,
      validation_rules: { minLength: 2, maxLength: 120 },
      sort_order: 0,
    },
    {
      field_key: 'email',
      label: 'Email Address',
      field_type: 'email',
      placeholder: 'you@example.com',
      is_required: 1,
      options: null,
      validation_rules: null,
      sort_order: 1,
    },
    {
      field_key: 'phone',
      label: 'Phone Number',
      field_type: 'phone',
      placeholder: '+91 98765 43210',
      is_required: 1,
      options: null,
      validation_rules: null,
      sort_order: 2,
    },
  ];
}

module.exports = {
  buildDefaultLandingPage,
  buildDefaultFormFields,
};
