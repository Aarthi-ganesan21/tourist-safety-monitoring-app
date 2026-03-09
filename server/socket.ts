import { Server } from "socket.io";
import db from "./db";

const activeTourists = new Map();

export function setupSocket(io: Server) {
  io.on("connection", (socket) => {
    socket.on("join", (userData) => {
      socket.data.user = userData;
      if (userData.role === 'Tourist') {
        activeTourists.set(userData.id, { ...userData, socketId: socket.id });
      }
      socket.join(userData.role);
    });

    socket.on("updateLocation", async (location) => {
      const user = socket.data.user;
      if (!user || user.role !== 'Tourist') return;

      try {
        await db.execute(
          "INSERT INTO tourist_locations (user_id, latitude, longitude) VALUES (?, ?, ?)",
          [user.id, location.lat, location.lng]
        );
        
        activeTourists.set(user.id, { ...user, ...location, lastUpdate: Date.now() });

        const [unsafeZones]: any = await db.query("SELECT * FROM unsafe_zones");
        for (const zone of unsafeZones) {
          const dist = getDistance(location.lat, location.lng, zone.latitude, zone.longitude);
          if (dist <= zone.radius) {
            socket.emit("warning", { message: `Warning: You have entered an unsafe zone: ${zone.name}` });
            io.to("Authority").emit("touristWarning", { tourist: user.name, zone: zone.name, location });
            break;
          }
        }

        io.to("Authority").emit("touristLocationUpdate", { userId: user.id, name: user.name, ...location });
      } catch (error) {
        console.error("Socket location update error:", error);
      }
    });

    socket.on("emergency", async (location) => {
      const user = socket.data.user;
      if (!user) return;

      try {
        await db.execute(
          "INSERT INTO emergency_alerts (user_id, latitude, longitude) VALUES (?, ?, ?)",
          [user.id, location.lat, location.lng]
        );
        
        io.to("Authority").emit("emergencyAlert", { 
          id: Date.now(), 
          userId: user.id, 
          tourist_name: user.name, 
          latitude: location.lat, 
          longitude: location.lng,
          timestamp: new Date().toISOString()
        });
      } catch (error) {
        console.error("Socket emergency error:", error);
      }
    });

    socket.on("disconnect", () => {
      if (socket.data.user?.id) {
        activeTourists.delete(socket.data.user.id);
      }
    });
  });
}

function getDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371e3;
  const φ1 = lat1 * Math.PI/180;
  const φ2 = lat2 * Math.PI/180;
  const Δφ = (lat2-lat1) * Math.PI/180;
  const Δλ = (lon2-lon1) * Math.PI/180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
          Math.cos(φ1) * Math.cos(φ2) *
          Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c;
}
