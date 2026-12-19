# CareBridge design integration

This project ZIP contains the pastel editorial redesign integrated into the existing React + Vite app.

## Run frontend
From `healthcareapp-main/frontend`:
```powershell
npm install
npm run dev
```

## Run backend
From the project root, activate your existing virtual environment and run:
```powershell
.\venv\Scripts\Activate.ps1
python backend/app.py
```

The chatbot API in `Home.jsx` still points to `http://127.0.0.1:5000/chat` for local development.

## Theme
Profile > Appearance offers Light, Dark and System. The selection is saved in localStorage and applied using `data-theme` on the document root.

## Notes
- Existing Flask, ML model, knowledge base, conversation manager and Nearby facility logic are preserved.
- The sample Profile values remain placeholders; they are not connected to authentication/database persistence.
- Nearby uses real browser geolocation and OpenStreetMap/Overpass data. Public map/search services may be rate-limited or incomplete.
- This is a frontend visual integration, not a production deployment. For an installed app or remote use, deploy Flask and configure an HTTPS API URL.
