## Project Structure
```
campus-event-management/
├── backend/
│   ├── config/
│   │   └── database.js           # MySQL connection configuration
│   ├── controllers/
│   │   ├── authController.js     # Authentication logic
│   │   ├── clubController.js     # Club operations
│   │   ├── eventController.js    # Event operations
│   │   └── userController.js     # User management
│   ├── middleware/
│   │   └── auth.js              # JWT authentication middleware
│   ├── routes/
│   │   ├── auth.js              # Authentication endpoints
│   │   ├── clubs.js             # Club endpoints
│   │   ├── events.js            # Event endpoints
│   │   ├── notifications.js     # Notification endpoints
│   │   └── users.js             # User endpoints
│   ├── .env                     # Environment variables
│   ├── server.js                # Express server entry point
│   └── package.json             # Backend dependencies
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── Layout.jsx       # Navigation and layout wrapper
│   │   ├── context/
│   │   │   └── AuthContext.jsx  # Authentication state management
│   │   ├── pages/
│   │   │   ├── AdminDashboard.jsx    # Admin dashboard
│   │   │   ├── ClubLeadDashboard.jsx # Club lead dashboard
│   │   │   ├── Dashboard.jsx         # Student dashboard
│   │   │   ├── Events.jsx            # Events page
│   │   │   ├── Clubs.jsx             # Clubs page
│   │   │   ├── Notifications.jsx     # Notifications page
│   │   │   ├── Profile.jsx           # User profile
│   │   │   ├── Login.jsx             # Login page
│   │   │   └── Register.jsx          # Registration page
│   │   ├── services/
│   │   │   └── api.js           # API service layer
│   │   ├── App.jsx              # Main application component
│   │   ├── main.jsx             # React entry point
│   │   └── index.css            # Global styles
│   ├── index.html               # HTML template
│   ├── vite.config.js           # Vite configuration
│   ├── tailwind.config.js       # Tailwind CSS configuration
│   └── package.json             # Frontend dependencies
├── database/
│   ├── schema.sql               # Complete database schema
│   └── sample_data.sql          # Sample data for testing
└── README.md                    # Project documentation

```
