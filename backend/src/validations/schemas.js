const Joi = require('joi');

const registerOrgSchema = Joi.object({
  name: Joi.string().trim().min(2).max(150).required(),
  email: Joi.string().trim().email().max(190).required(),
  phone: Joi.string().trim().pattern(/^[0-9+\-\s()]{7,20}$/).required().messages({
    'string.pattern.base': 'Please provide a valid phone number',
  }),
  password: Joi.string().min(6).max(100).required(),
  description: Joi.string().trim().max(2000).allow('', null),
});

const loginSchema = Joi.object({
  email: Joi.string().trim().email().required(),
  password: Joi.string().required(),
});

const updateOrgProfileSchema = Joi.object({
  name: Joi.string().trim().min(2).max(150).required(),
  phone: Joi.string().trim().pattern(/^[0-9+\-\s()]{7,20}$/).required(),
  description: Joi.string().trim().max(2000).allow('', null),
  logo_url: Joi.string().trim().max(500).allow('', null),
});

const createOrUpdateEventSchema = Joi.object({
  title: Joi.string().trim().min(3).max(200).required(),
  slug: Joi.string().trim().pattern(/^[a-z0-9-]+$/).min(3).max(200).allow('', null),
  description: Joi.string().trim().min(10).max(10000).required(),
  category: Joi.string().trim().min(2).max(80).required(),
  event_mode: Joi.string().valid('online', 'offline').required(),
  event_date: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).required(),
  start_time: Joi.string().pattern(/^\d{2}:\d{2}(:\d{2})?$/).required(),
  end_time: Joi.string().pattern(/^\d{2}:\d{2}(:\d{2})?$/).required(),
  venue_name: Joi.string().trim().max(255).allow('', null),
  venue_address: Joi.string().trim().max(1000).allow('', null),
  online_link: Joi.string().trim().uri().max(500).allow('', null),
  organizer_name: Joi.string().trim().min(2).max(150).required(),
  contact_email: Joi.string().trim().email().max(190).required(),
  contact_phone: Joi.string().trim().pattern(/^[0-9+\-\s()]{7,20}$/).required(),
  banner_url: Joi.string().trim().max(500).allow('', null),
  logo_url: Joi.string().trim().max(500).allow('', null),
  gallery_images: Joi.array().items(Joi.string().trim().max(500)).max(10).default([]),
  promo_video_url: Joi.string().trim().uri().max(500).allow('', null),
  max_capacity: Joi.number().integer().min(1).max(1000000).default(100),
  registration_start: Joi.date().iso().allow('', null),
  registration_end: Joi.date().iso().allow('', null),
});

const landingPageSchema = Joi.object({
  template_id: Joi.string().valid('modern', 'editorial', 'minimal').required(),
  headline: Joi.string().trim().max(255).allow('', null),
  subheadline: Joi.string().trim().max(500).allow('', null),
  highlights: Joi.array().items(Joi.string().trim().max(200)).max(12).default([]),
  theme_config: Joi.object({
    primaryColor: Joi.string().trim().max(30).required(),
    accentColor: Joi.string().trim().max(30).required(),
    bgColor: Joi.string().trim().max(30).required(),
    surfaceColor: Joi.string().trim().max(30).required(),
    textColor: Joi.string().trim().max(30).required(),
    fontFamily: Joi.string().trim().max(80).required(),
    buttonStyle: Joi.string().valid('rounded', 'pill', 'sharp').default('rounded'),
    heroBannerUrl: Joi.string().trim().max(500).allow('', null),
  }).required(),
  sections: Joi.array()
    .items(
      Joi.object({
        id: Joi.string().trim().max(80).required(),
        type: Joi.string()
          .valid('about', 'schedule', 'speakers', 'sponsors', 'venue', 'faqs', 'contact')
          .required(),
        title: Joi.string().trim().min(1).max(120).required(),
        enabled: Joi.boolean().required(),
        data: Joi.object().unknown(true).required(),
      })
    )
    .required(),
});

const formFieldsSchema = Joi.object({
  fields: Joi.array()
    .items(
      Joi.object({
        field_key: Joi.string().trim().pattern(/^[a-z0-9_]+$/).min(2).max(80).required(),
        label: Joi.string().trim().min(1).max(150).required(),
        field_type: Joi.string()
          .valid('short_text', 'long_text', 'email', 'phone', 'number', 'dropdown', 'radio', 'checkbox', 'date', 'file')
          .required(),
        placeholder: Joi.string().trim().max(200).allow('', null),
        is_required: Joi.boolean().default(false),
        options: Joi.array().items(Joi.string().trim().min(1).max(150)).allow(null),
        validation_rules: Joi.object({
          minLength: Joi.number().integer().min(0).max(5000).allow(null),
          maxLength: Joi.number().integer().min(1).max(10000).allow(null),
          min: Joi.number().allow(null),
          max: Joi.number().allow(null),
        }).allow(null),
      })
    )
    .min(1)
    .required(),
});

const ticketsSchema = Joi.object({
  max_capacity: Joi.number().integer().min(1).max(1000000).required(),
  registration_start: Joi.date().iso().allow('', null),
  registration_end: Joi.date().iso().allow('', null),
  tickets: Joi.array()
    .items(
      Joi.object({
        id: Joi.number().integer().positive().optional(),
        name: Joi.string().trim().min(1).max(100).required(),
        description: Joi.string().trim().max(300).allow('', null),
        quantity: Joi.number().integer().min(1).max(1000000).required(),
      })
    )
    .min(1)
    .required(),
});

const eventStatusSchema = Joi.object({
  status: Joi.string().valid('draft', 'published', 'closed', 'cancelled').required(),
});

const reportEventSchema = Joi.object({
  reason: Joi.string().trim().min(5).max(500).required(),
  reporter_email: Joi.string().trim().email().allow('', null),
});

module.exports = {
  registerOrgSchema,
  loginSchema,
  updateOrgProfileSchema,
  createOrUpdateEventSchema,
  landingPageSchema,
  formFieldsSchema,
  ticketsSchema,
  eventStatusSchema,
  reportEventSchema,
};
