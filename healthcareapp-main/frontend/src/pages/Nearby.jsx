
import { useState, useEffect } from "react";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  CircleMarker,
  useMap
} from "react-leaflet";

import L from "leaflet";

import {
  MapPin,
  Navigation,
  Hospital,
  Pill,
  Stethoscope,
  Search,
  Phone,
  ExternalLink,
  LoaderCircle
} from "lucide-react";

import "leaflet/dist/leaflet.css";
import "./Nearby.css";

const CATEGORIES = [
  { id: "all", label: "All", icon: MapPin },
  { id: "hospital", label: "Hospitals", icon: Hospital },
  { id: "clinic", label: "Clinics", icon: Stethoscope },
  { id: "pharmacy", label: "Pharmacies", icon: Pill }
];

const DEFAULT_LOCATION = [20.5937, 78.9629];

const OVERPASS_SERVERS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter"
];

function distanceBetween(lat1, lon1, lat2, lon2) {
  const toRadians = (value) => value * Math.PI / 180;
  const earthRadius = 6371;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
    Math.cos(toRadians(lat2)) *
    Math.sin(dLon / 2) ** 2;

  return 2 * earthRadius * Math.atan2(
    Math.sqrt(a),
    Math.sqrt(1 - a)
  );
}

function getFacilityType(tags) {
  if (tags.amenity === "hospital") return "hospital";
  if (tags.amenity === "pharmacy") return "pharmacy";
  return "clinic";
}

function getFacilityIcon(type) {
  const colors = {
    hospital: "#713CF4",
    clinic: "#0D9488",
    pharmacy: "#D97706"
  };

  return L.divIcon({
    className: "facility-marker",
    html: `<div style="
      background:${colors[type]};
      width:30px;
      height:30px;
      border:3px solid white;
      border-radius:50%;
      box-shadow:0 2px 8px #0004;
    "></div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15]
  });
}

function RecenterMap({ location }) {
  const map = useMap();

  useEffect(() => {
    map.setView(location, 14);
  }, [location, map]);

  return null;
}

function Nearby() {
  const [location, setLocation] = useState(null);
  const [facilities, setFacilities] = useState([]);
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [locationStatus, setLocationStatus] = useState(
    "Location permission is needed to find nearby facilities."
  );

  // Get current location
  const findNearby = () => {
    if (!navigator.geolocation) {
      setError("Your browser does not support location services.");
      return;
    }

    setLoading(true);
    setError("");
    setLocationStatus("Finding your location...");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const userLocation = [
          position.coords.latitude,
          position.coords.longitude
        ];

        setLocation(userLocation);
        setLocationStatus("Searching around your location...");

        await searchFacilities(userLocation);
      },

      (locationError) => {
        setLoading(false);

        if (locationError.code === 1) {
          setError(
            "Location permission was denied. Please allow location access in Chrome."
          );
        } else if (locationError.code === 2) {
          setError("Your current location could not be determined.");
        } else {
          setError("Location request timed out. Please try again.");
        }

        setLocationStatus("Location unavailable.");
      },

      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 60000
      }
    );
  };

  // Search nearby facilities
  const searchFacilities = async (coordinates) => {
    setLoading(true);
    setError("");

    const [lat, lon] = coordinates;

    const query = `
      [out:json][timeout:25];
      (
        node["amenity"~"^(hospital|clinic|doctors|pharmacy)$"](around:5000,${lat},${lon});
        way["amenity"~"^(hospital|clinic|doctors|pharmacy)$"](around:5000,${lat},${lon});
        relation["amenity"~"^(hospital|clinic|doctors|pharmacy)$"](around:5000,${lat},${lon});
      );
      out center tags;
    `;

    let data = null;
    let lastError = null;

    try {
      for (const server of OVERPASS_SERVERS) {
        const controller = new AbortController();

        const timeout = setTimeout(() => {
          controller.abort();
        }, 35000);

        try {
          console.log("Trying healthcare search server:", server);

          const url =
            `${server}?data=${encodeURIComponent(query)}`;

          const response = await fetch(url, {
            method: "GET",
            signal: controller.signal
          });

          if (!response.ok) {
            throw new Error(
              `Server returned HTTP ${response.status}`
            );
          }

          // Read response BEFORE using responseText
          const responseText = await response.text();

          const contentType =
            response.headers.get("content-type") || "";

          console.log(
            "Overpass HTTP status:",
            response.status
          );

          console.log(
            "Overpass content type:",
            contentType
          );

          console.log(
            "FULL OVERPASS ERROR RESPONSE:",
            responseText.slice(0, 5000)
          );

          let serverData;

          try {
            serverData = JSON.parse(responseText);
          } catch {
            throw new Error(
              `Overpass returned non-JSON data: ${responseText.slice(0, 300)}`
            );
          }

          if (!Array.isArray(serverData.elements)) {
            throw new Error(
              "Server response does not contain facility data."
            );
          }

          data = serverData;

          console.log(
            "Healthcare search successful:",
            server
          );

          break;

        } catch (err) {
          lastError = err;

          console.warn(
            `Overpass server failed: ${server}`,
            err
          );

        } finally {
          clearTimeout(timeout);
        }
      }

      // All servers failed
      if (!data) {
        throw new Error(
          "All healthcare search servers are temporarily unavailable. Please try again later."
        );
      }

      // Process facilities
      const results = data.elements
        .map((item) => {
          const tags = item.tags || {};

          const itemLat = item.lat ?? item.center?.lat;
          const itemLon = item.lon ?? item.center?.lon;

          if (
            typeof itemLat !== "number" ||
            typeof itemLon !== "number"
          ) {
            return null;
          }

          const type = getFacilityType(tags);

          const address = [
            tags["addr:housenumber"],
            tags["addr:street"],
            tags["addr:suburb"],
            tags["addr:city"]
          ]
            .filter(Boolean)
            .join(", ");

          return {
            id: `${item.type}-${item.id}`,

            name:
              tags.name ||
              tags.brand ||
              "Unnamed healthcare facility",

            type,
            lat: itemLat,
            lon: itemLon,

            address: address || "Address not available",

            phone:
              tags.phone ||
              tags["contact:phone"] ||
              "",

            distance: distanceBetween(
              lat,
              lon,
              itemLat,
              itemLon
            ),

            openingHours: tags.opening_hours || ""
          };
        })
        .filter(Boolean);

      const uniqueResults = Array.from(
        new Map(
          results.map((item) => [item.id, item])
        ).values()
      );

      uniqueResults.sort(
        (a, b) => a.distance - b.distance
      );

      setFacilities(uniqueResults);

      setLocationStatus(
        `Found ${uniqueResults.length} facilities within approximately 5 km.`
      );

      if (uniqueResults.length === 0) {
        setError(
          "No mapped healthcare facilities were found nearby. Try another area."
        );
      }

    } catch (err) {
      console.error(
        "Healthcare facility search failed:",
        lastError || err
      );

      setFacilities([]);

      setError(
        err.message || "Unable to load healthcare facilities."
      );

      setLocationStatus("Search unsuccessful.");

    } finally {
      setLoading(false);
    }
  };

  // Filter facilities
  const filteredFacilities = facilities.filter((facility) => {
    const matchesCategory =
      category === "all" || facility.type === category;

    const matchesSearch =
      facility.name.toLowerCase().includes(search.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  const mapLocation = location || DEFAULT_LOCATION;

  return (
    <div className="nearby-page">

      <header className="nearby-header">
        <div>
          <h1>Find Healthcare Near You</h1>
          <p>Healthcare facilities, closer to you.</p>
        </div>

        <div className="nearby-header-icon">
          <MapPin size={25} />
        </div>
      </header>

      <button
        className="location-button"
        onClick={findNearby}
        disabled={loading}
      >
        {loading ? (
          <LoaderCircle className="spin" size={19} />
        ) : (
          <Navigation size={19} />
        )}

        {loading
          ? "Finding facilities..."
          : "Use My Current Location"}
      </button>

      <p className="location-status">
        {locationStatus}
      </p>

      {error && (
        <div className="nearby-error">
          {error}
        </div>
      )}

      <div className="category-filters">
        {CATEGORIES.map((item) => {
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              className={
                category === item.id
                  ? "category-button active"
                  : "category-button"
              }
              onClick={() => setCategory(item.id)}
            >
              <Icon size={17} />
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="nearby-search">
        <Search size={18} />

        <input
          type="text"
          placeholder="Search hospitals, clinics..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <section className="nearby-map-section">
        <div className="section-heading">
          <h2>Map View</h2>
          <span>OpenStreetMap</span>
        </div>

        <MapContainer
          center={mapLocation}
          zoom={13}
          className="nearby-map"
        >
          <RecenterMap location={mapLocation} />

          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {location && (
            <CircleMarker
              center={location}
              radius={9}
              pathOptions={{
                color: "#FFFFFF",
                fillColor: "#713CF4",
                fillOpacity: 1,
                weight: 3
              }}
            >
              <Popup>Your current location</Popup>
            </CircleMarker>
          )}

          {filteredFacilities.map((facility) => (
            <Marker
              key={facility.id}
              position={[facility.lat, facility.lon]}
              icon={getFacilityIcon(facility.type)}
            >
              <Popup>
                <strong>{facility.name}</strong>
                <br />
                {facility.type}
                <br />
                {facility.distance.toFixed(1)} km away
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </section>

      <section className="facility-section">
        <div className="section-heading">
          <h2>Nearby Facilities</h2>
          <span>{filteredFacilities.length} found</span>
        </div>

        {filteredFacilities.length === 0 && !loading ? (
          <div className="empty-facilities">
            <Hospital size={32} />
            <p>No facilities to display yet.</p>
            <span>
              Allow location access to search nearby.
            </span>
          </div>
        ) : (
          filteredFacilities.map((facility) => (
            <div
              className="facility-card"
              key={facility.id}
            >
              <div className={`facility-icon ${facility.type}`}>
                {facility.type === "hospital" && (
                  <Hospital size={22} />
                )}

                {facility.type === "clinic" && (
                  <Stethoscope size={22} />
                )}

                {facility.type === "pharmacy" && (
                  <Pill size={22} />
                )}
              </div>

              <div className="facility-info">
                <h3>{facility.name}</h3>

                <p>
                  {facility.type.charAt(0).toUpperCase() +
                    facility.type.slice(1)}
                  {" • "}
                  {facility.distance.toFixed(1)} km away
                </p>

                <span>{facility.address}</span>

                {facility.openingHours && (
                  <span>
                    Hours: {facility.openingHours}
                  </span>
                )}

                <div className="facility-actions">
                  {facility.phone && (
                    <a href={`tel:${facility.phone}`}>
                      <Phone size={14} />
                      Call
                    </a>
                  )}

                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${facility.lat},${facility.lon}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Directions
                    <ExternalLink size={14} />
                  </a>
                </div>
              </div>
            </div>
          ))
        )}
      </section>

      <p className="nearby-disclaimer">
        Facility information is provided by OpenStreetMap contributors.
        Listings, addresses and opening hours may be incomplete or outdated.
        Please verify details before visiting.
      </p>

    </div>
  );
}

export default Nearby;
