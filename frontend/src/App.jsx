import React, { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate, useParams, Outlet } from "react-router-dom";
import { API_BASE } from "./constants.js";

// Components & Pages
import Header from "./components/Header.jsx";
import Login from "./Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import CreateEvent from "./pages/CreateEvent.jsx";
import EventDetails from "./pages/EventDetails.jsx";
import AdminEventParticipants from "./AdminEventParticipants.jsx";
import SessionChairConsole from "./pages/SessionChairConsole.jsx";

/* ----------------------------- App Routes ------------------------------ */
function EditEventWrapper({ events, setEvents }) {
  const { id } = useParams();

  return (
    <CreateEvent
      isEdit={true}
      editEventId={id}
      events={events}
      setEvents={setEvents}
      onEventSaved={() => {}}
    />
  );
}

function AppRoutes({ events, setEvents, refreshEvents }) {
  const location = useLocation();
  const hideHeader =
    location.pathname === "/login" ||
    location.pathname.startsWith("/session") ||
    location.pathname.startsWith("/student");

  const [user, setUser] = useState({ name: "Admin", role: "admin" });
  const navigate = useNavigate();

  useEffect(() => {
    const role = sessionStorage.getItem("care_role");
    const email = sessionStorage.getItem("care_email");

    if (role === "sessionChair") {
      setUser({ name: email.split("@")[0], role });
    } else if (role === "studentCoordinator") {
      setUser({ name: "Student Coordinator", role });
    } else {
      setUser({ name: "Admin", role: "admin" });
    }
  }, [location]);

  const handleLogout = () => {
    sessionStorage.clear();
    navigate("/login", { replace: true });
  };

  function ProtectedRoutes({ allowedRoles }) {
    const role = sessionStorage.getItem("care_role");
    const email = sessionStorage.getItem("care_email");

    if (!role || !email) {
      sessionStorage.clear();
      return <Navigate to="/login" replace />;
    }

    if (allowedRoles && !allowedRoles.includes(role)) {
      sessionStorage.clear();
      return <Navigate to="/login" replace />;
    }

    return <Outlet />;
  }

  return (
    <div className="min-h-screen bg-linear-to-br from-green-50 via-green-100 to-green-200 text-gray-800 flex flex-col">
      {!hideHeader && <Header user={user} onLogout={handleLogout} />}

      <Routes>
        {/* ENTRY */}
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />

        {/* ADMIN */}
        <Route element={<ProtectedRoutes allowedRoles={["admin"]} />}>
          <Route path="/dashboard" element={<Dashboard events={events} refreshEvents={refreshEvents} />} />
          <Route path="/create" element={<CreateEvent onEventSaved={(ev) => setEvents((prev) => [ev, ...prev])} events={events} setEvents={setEvents} />} />
          <Route path="/event/:id" element={<EventDetails events={events} setEvents={setEvents} />} />
          <Route path="/edit/:id" element={<EditEventWrapper events={events} setEvents={setEvents} />} />
          <Route path="/admin/events/:eventId/participants" element={<AdminEventParticipants />} />
        </Route>

        {/* SESSION CHAIR */}
        <Route element={<ProtectedRoutes allowedRoles={["sessionChair"]} />}>
          <Route path="/session" element={<SessionChairConsole />} />
        </Route>

        {/* STUDENT */}
        <Route element={<ProtectedRoutes allowedRoles={["studentCoordinator"]} />}>
          <Route
            path="/student"
            element={
              <iframe
                src="/student.html"
                className="w-full h-[calc(100vh-0px)] border-none"
                title="Student Coordinator Dashboard"
              />
            }
          />
        </Route>

        {/* FALLBACK */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </div>
  );
}

/* ------------------------------- Root App ------------------------------- */
export default function App() {
  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);

  const fetchEventsFromBackend = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/events`);
      const data = await res.json();

      if (res.ok && data.success && Array.isArray(data.events)) {
        setEvents(data.events);
      } else {
        console.error("Unexpected response shape:", data);
        setEvents([]);
      }
    } catch (err) {
      console.error("Error fetching events:", err);
      setEvents([]);
    } finally {
      setLoadingEvents(false);
    }
  };

  useEffect(() => {
    fetchEventsFromBackend();
  }, []);

  return (
    <BrowserRouter>
      <AppRoutes
        events={events}
        setEvents={setEvents}
        refreshEvents={fetchEventsFromBackend}
      />
    </BrowserRouter>
  );
}
