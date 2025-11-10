# 🚀 Quick Start - Run Locally in 5 Steps

## Prerequisites

Make sure you have **Node.js** installed:
- Check by typing: `node --version`
- If not installed, download from: https://nodejs.org/ (use LTS version)

---

## Step-by-Step Instructions

### 1️⃣ Open Terminal

**Mac:** `Command + Space` → type "Terminal" → Enter
**Windows:** `Windows + R` → type "cmd" → Enter
**Linux:** `Ctrl + Alt + T`

---

### 2️⃣ Go to Project Folder

```bash
cd /home/user/Eta_new
```

---

### 3️⃣ Install Dependencies

```bash
npm install
```

Wait for it to finish (30 seconds - 2 minutes)

---

### 4️⃣ Start the App

```bash
npm run dev
```

You'll see:
```
➜  Local:   http://localhost:5173/
```

---

### 5️⃣ Open in Browser

Click the link or go to: **http://localhost:5173**

---

## 🎯 Test GPS Tracking

### Try These Tracking Numbers:

1. **Click "Track a Shipment"**
2. **Enter a tracking number:**
   - `MANAGER789` - Full route view (best for testing)
   - `SUPPLIER123` - Supplier view
   - `SUPER8-456` - Recipient view
3. **Click "Track"**

### What You'll See:

- 🗺️ Interactive map with truck marker
- 📍 Truck moves every **1 second** (GPS updates)
- ⏱️ Live ETA countdown
- 🚗 Vehicle accelerates from 0 → 60 mph
- 📊 Status updates as truck progresses

---

## 🐛 Enable GPS Debug Panel

### Quick Copy-Paste Instructions:

1. **Open:** `components/TrackingView.tsx`

2. **Add this import** at line 6:
```typescript
import { GPSDebugPanel } from './GPSDebugPanel';
```

3. **Find line 25** (the `useShipmentData` hook) and add these 3 lines:
```typescript
const {
  shipment: currentShipment,
  truckPosition,
  eta,
  confidence,
  delayReason,
  isLoading,
  isVisible,
  visibleRoute,
  currentGPS,      // ← ADD THIS
  gpsHistory,      // ← ADD THIS
  vehicleState,    // ← ADD THIS
} = useShipmentData(shipment, role, recipientStopId);
```

4. **Add this component** before the final `</div>` closing tag (around line 86):
```typescript
      </div>

      {/* GPS Debug Panel */}
      <GPSDebugPanel
        currentGPS={currentGPS}
        gpsHistory={gpsHistory}
        vehicleState={vehicleState}
        eta={eta}
      />
    </div>
```

5. **Save the file** - browser auto-reloads!

### What You'll See:

A floating panel (bottom-right) showing:
- 🛰️ Live GPS coordinates (updates every 1 second)
- 🚗 Current speed & heading
- 📡 GPS accuracy
- ⏱️ Live ETA
- 📊 GPS history count

---

## 📖 Complete Integration Guide

See: **`INTEGRATION_EXAMPLE.md`** - Full step-by-step with screenshots

---

## 🛠️ Troubleshooting

### Problem: "npm: command not found"

**Solution:** Install Node.js from https://nodejs.org/

---

### Problem: Port 5173 already in use

**Solution:** Kill the existing process:
```bash
# Find process using port 5173
lsof -ti:5173 | xargs kill -9

# Or use a different port
npm run dev -- --port 3000
```

---

### Problem: Page won't load

**Solution:**
1. Check terminal - is the server running?
2. Try: `http://127.0.0.1:5173` instead
3. Clear browser cache (Ctrl+Shift+Delete)

---

### Problem: Truck not moving

**Check:**
1. Did you enter a valid tracking number?
2. Is the browser console showing errors? (F12 to open)
3. Try refreshing the page (F5)

---

### Problem: GPS updates seem slow

**Check:** `constants.ts` has:
```typescript
export const SIMULATION_INTERVAL_MS = 1000;
```

If it says 2000 or higher, change to 1000 and save.

---

## 🎨 Customization Tips

### Make truck faster:
**File:** `constants.ts`
```typescript
export const SIMULATION_SPEED_MPH = 80; // Change from 60 to 80
```

### Make GPS update faster (smoother):
**File:** `constants.ts`
```typescript
export const SIMULATION_INTERVAL_MS = 500; // Change from 1000 to 500
```

### Make acceleration faster:
**File:** `hooks/useShipmentData.ts` (line 85)
```typescript
acceleration: 20, // Change from 10 to 20
```

---

## 🎯 What to Expect

### First 10 Seconds:
- ✅ Vehicle accelerates from 0 → 60 mph
- ✅ GPS updates every second
- ✅ Position changes on map
- ✅ Speed increases gradually

### During Journey:
- ✅ Truck follows waypoints
- ✅ ETA decreases in real-time
- ✅ Vehicle decelerates when approaching stops
- ✅ Stops marked as "Completed" when reached

### At Each Stop:
- ✅ Vehicle stops briefly
- ✅ Status updates (e.g., "At Distribution Hub")
- ✅ Vehicle accelerates again for next leg

---

## 📊 GPS Data Structure

Every second, you get this data:

```javascript
{
  position: [30.267200, -97.743100],  // [lat, lon]
  timestamp: 1731234567890,            // Unix timestamp
  speed: 55.3,                         // mph
  heading: 245,                        // degrees (0-360)
  accuracy: 12.4                       // meters
}
```

---

## 🔄 Stopping the Server

In terminal, press: **`Ctrl + C`**

To restart: `npm run dev`

---

## 📚 Learn More

- **GPS_SIMULATION_GUIDE.md** - Complete technical documentation
- **INTEGRATION_EXAMPLE.md** - Step-by-step integration examples

---

## ✅ Success Checklist

- [ ] Terminal shows "Local: http://localhost:5173/"
- [ ] Browser opens the app
- [ ] Can enter tracking number and see tracking page
- [ ] Map loads with truck marker
- [ ] Truck marker moves every second
- [ ] ETA updates in real-time
- [ ] (Optional) GPS debug panel shows live data

**If all checked, you're ready to go! 🎉**

---

## 🆘 Need Help?

1. Check terminal for error messages
2. Check browser console (F12) for errors
3. Re-read the troubleshooting section above
4. Check that Node.js version is 16+ (`node --version`)

---

**Happy GPS Tracking! 🚚📍**
