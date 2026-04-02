# BloodConnect

This repository contains a hyperlocal blood coordination platform with separate backend and mobile app.

## Backend

- Node.js + Express
- MongoDB (Atlas)
- JWT authentication

### Setup

```bash
cd backend
copy .env.example .env
# edit .env with your MongoDB URI and JWT secret
npm install
npm run dev
```

To load demo data aligned with matching and notifications:

```bash
cd backend
npm run seed
```

API endpoints:
- `POST /api/auth/register` - register
- `POST /api/auth/login` - login
- `GET /api/auth/user` - get profile
- `PATCH /api/auth/user` - update profile
- `GET /api/donors` - list donors
- `GET /api/donors/nearby` - search compatible nearby donors by location & blood group
- `GET /api/requests` - list requests
- `GET /api/requests/nearby` - search requests by location
- `POST /api/requests` - create request + auto-match eligible nearby donors
- `PATCH /api/requests/respond` - donor accepts/declines a request
- `GET /api/bloodbanks` - list banks
- `GET /api/bloodbanks/nearby` - search banks by location


## Mobile

Built with Expo/React Native.

Implemented screens:
- Login
- Register (captures location)
- Home
- Nearby Requests
- Create Request

### Setup

```bash
cd mobile
copy .env.example .env
# set EXPO_PUBLIC_API_URL to your backend URL when testing on device
npm install
expo start
```

Default API URL behavior:
- Android emulator: `http://10.0.2.2:5000`
- iOS simulator / web: `http://localhost:5000`
- Physical device: set `EXPO_PUBLIC_API_URL` in `mobile/.env`

## Matching Rules Implemented

- 90-day donation gap eligibility check
- ABO compatibility matching (not exact-group only)
- Distance filtering with 10 km radius for donor matching and nearby requests
- Distance-sorted nearby results for requests, donors, and blood banks
- Automatic donor notifications for matched donors via:
	- Expo push notifications (when push token exists)
	- WhatsApp (Twilio WhatsApp API or Meta WhatsApp Cloud API when configured)

## Demo Seeding Coverage

- Users: admin, hospital staff, requesters, and multiple donor-capable users
- Donor profile fields: blood group, phone, location, availability, donation history, last donation date
- Hospitals: approved, pending, and rejected blood banks with inventory and available blood types
- Requests: open, matched, and closed requests with notified donors and donor responses
- Nearby APIs include computed distanceKm in response payloads (distance is calculated dynamically)

### WhatsApp Notification Setup

Configure one provider in `backend/.env`:

- Twilio:
	- `TWILIO_ACCOUNT_SID`
	- `TWILIO_AUTH_TOKEN`
	- `TWILIO_WHATSAPP_FROM` (E.164 format, e.g. `+14155238886`)
- Meta Cloud API:
	- `WHATSAPP_CLOUD_TOKEN`
	- `WHATSAPP_PHONE_NUMBER_ID`

Optional variables:

- `WHATSAPP_DEFAULT_COUNTRY_CODE` to normalize local numbers (e.g. `91`)
- `BLOODCONNECT_DEEP_LINK` or `BLOODCONNECT_PUBLIC_URL` included in WhatsApp message text

## Next Build Targets

- Map view using `react-native-maps` to show blood banks and active requests.
- Donation appointment booking and donation history.
- Role-specific dashboards (donor/requester/bank).

Feel free to extend and adapt as needed!
