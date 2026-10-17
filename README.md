# Infinity Portfolio
A polished personal portfolio and creative showcase built to demonstrate front-end design ability, brand thinking, and digital execution in one place to present:
- creative and brand-focused work
- front-end development capability
- UI/UX thinking
- analytics and visual storytelling
- a professional online presence for freelance and professional opportunities

## Why this project matters
This portfolio is built to communicate a strong personal brand for me as developer, analyst and designer who blends:
- front-end development
- visual communication
- data-informed design thinking
- professional presentation skills
It is designed to help employers, clients, and collaborators quickly understand capability, style, and execution quality without needing a long introduction.

## Stack used

### Frontend
- HTML5
- CSS3
- JavaScript
- Responsive multi-page layout
- Accessible navigation and UI patterns

### Backend
- Node.js
- Express.js
- CORS and security middleware
- Contact form handling
- Structured API endpoints

### Data layer
- PostgreSQL support for dynamic content
- JSON fallback content for resilience and easier maintenance
- Content organized for future expansion

### Tools and workflow
- Git for version control
- VS Code development workflow
- Environment-based configuration for deployment
- Modular structure for future updates

## Project showcase
The portfolio hosts a range of creative and technical work across several categories:

### Web projects
- accommodation landing pages
- food brand experiences
- product-focused landing pages
- modern responsive front-end concepts

### Branding and identity
- logo concepts
- monogram and symbol design exploration
- premium visual identity experiments

### Poster and marketing design
- campaign-style posters
- branded product visuals
- promotional layouts and presentation pieces

### UI/UX concepts
- product-based interface concepts
- clean user flow prototypes
- modern digital product presentation

### Analytics and storytelling visuals
- dashboard-inspired visuals
- business communication design
- presentation-ready conceptual graphics

## Project structure
Portfolio/
├── README.md
├── docs/
│   ├── index.html
│   ├── about.html
│   ├── services.html
│   ├── projects.html
│   ├── contact.html
│   ├── css/
│   ├── JS/
│   └── assets/
├── Back-end/
│   ├── server.js
│   ├── db.js
│   ├── routes/
│   ├── controllers/
│   ├── data/
│   └── package.json
└── .env.example
```


## Google Analytics Setup

The public pages are wired for Google Analytics 4. Add the Measurement ID from your GA4 web data stream to `docs/JS/analytics-config.js`:

```js
window.PORTFOLIO_GA_MEASUREMENT_ID = 'G-XXXXXXXXXX';
```

The tag remains inactive until a visitor allows analytics in the consent prompt. Consent is stored in the browser and can be changed later using Privacy settings. The admin dashboard does not run the client-side tracking tag; it retrieves aggregate reports server-to-server after admin sign-in. When served by the Express backend, Helmet allows only the Google tag and Analytics origins required for GA4.

## Admin Dashboard Analytics

The admin page at `/admin.html` reads aggregate reports through the protected `/api/admin/analytics` endpoint. Configure these values in `Back-end/.env` (never commit that file):

```env
ADMIN_USERNAME=your-admin-username
ADMIN_PASSWORD=use-a-long-unique-password
ADMIN_SESSION_SECRET=at-least-32-random-characters
GA4_PROPERTY_ID=123456789
GOOGLE_APPLICATION_CREDENTIALS=C:\path\to\google-service-account.json
```

`GA4_PROPERTY_ID` is the numeric property ID from Google Analytics Admin, not the `G-...` Measurement ID used by the public-page tag. Enable the Google Analytics Data API in Google Cloud, create a service account, grant its email Viewer access to the GA4 property, and store its JSON key outside this repository. The key path is read only by the backend. Use HTTPS in production so the admin session cookie is Secure. Restart the backend after changing environment values.

The admin Projects view and public Projects page use the same API catalog. With PostgreSQL unavailable, project changes are atomically saved to `Back-end/data/projects.json`. For PostgreSQL deployments, apply `Back-end/migrations/20261017_project_images.sql` before enabling project writes so preview image paths are stored with each record.

### Current status

This portfolio is structured as a functional, presentable showcase with room for scaling. It is suitable for demonstrating creative capability and web development foundations while being easy to update with new work, experiences, and skills.