import { createContext, FormEvent, ReactNode, useContext, useEffect, useMemo, useState } from "react";
import { Link, Navigate, Outlet as OutletWithLayout, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  Activity, ArrowRight, ArrowUpRight, BadgeCheck, CalendarDays, Check, ChevronDown,
  CircleHelp, Clock3, HandHeart, HeartHandshake, HeartPulse, Home, LogOut, MapPin, Menu, MessageCircle,
  Search, ShieldCheck, Sparkles, Users, X, Gift, Eye, EyeOff,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import api, { CommunityEvent, DashboardStats, DonationCampaign, HelpRequest, HelpStatus, Role, User, VolunteerStats } from "./api";

type AuthValue = { user: User | null; login: (email: string, password: string) => Promise<void>; register: (body: object) => Promise<void>; logout: () => void; refresh: () => Promise<void> };
const AuthContext = createContext<AuthValue | null>(null);
const useAuth = () => {
  const value = useContext(AuthContext);
  if (!value) throw new Error("Auth context is missing");
  return value;
};
const categories = ["Food Assistance", "Medical Assistance", "Education Support", "Elderly Care", "Blood Donation", "Emergency Support", "Clothing Donations", "Other"];
const statusClass: Record<string, string> = {
  PENDING: "badge-yellow", APPROVED: "badge-blue", ASSIGNED: "badge-violet", IN_PROGRESS: "badge-blue",
  COMPLETED: "badge-green", REJECTED: "badge-red", CANCELLED: "badge-gray",
};
const categoryIcon = (category: string) => category.includes("Medical") || category.includes("Blood") ? HeartPulse : category.includes("Food") ? HandHeart : CircleHelp;
const dateLabel = (date?: string) => date ? new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "Flexible";
const errorMessage = (error: unknown) => {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (error as { response?: { data?: { message?: string } } }).response;
    if (response?.data?.message) return response.data.message;
  }
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
};

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const navigate = useNavigate();
  const refresh = async () => {
    if (!localStorage.getItem("helphub_token")) { setUser(null); return; }
    try { const { data } = await api.get<User>("/users/profile"); setUser(data); }
    catch { localStorage.removeItem("helphub_token"); setUser(null); }
  };
  useEffect(() => { void refresh().finally(() => setAuthLoading(false)); }, []);
  const auth = useMemo<AuthValue>(() => ({
    user,
    login: async (email, password) => {
      const { data } = await api.post<{ token: string }>("/auth/login", { email, password });
      localStorage.setItem("helphub_token", data.token);
      await refresh();
    },
    register: async (body) => {
      await api.post("/auth/register", body);
      const credentials = body as { email: string; password: string };
      const { data } = await api.post<{ token: string }>("/auth/login", credentials);
      localStorage.setItem("helphub_token", data.token);
      await refresh();
    },
    logout: () => { localStorage.removeItem("helphub_token"); setUser(null); navigate("/"); },
    refresh,
  }), [user, navigate]);

  if (authLoading) return <div className="loading-screen"><div className="brand-mark"><HeartHandshake size={23} /></div><div className="spinner" /></div>;
  return <AuthContext.Provider value={auth}><Routes>
    <Route element={<SiteLayout />}>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage />} />
      <Route path="/register" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage register />} />
      <Route path="/requests" element={<RequestsPage />} />
      <Route path="/events" element={<EventsPage />} />
      <Route path="/donations" element={<DonationsPage />} />
      <Route path="/dashboard" element={<Protected><DashboardPage /></Protected>} />
      <Route path="/requests/new" element={<Protected role="REQUESTER"><NewRequestPage /></Protected>} />
      <Route path="/requests/:id/edit" element={<Protected role="REQUESTER"><EditRequestPage /></Protected>} />
      <Route path="/profile" element={<Protected><ProfilePage /></Protected>} />
      <Route path="/admin" element={<Protected role="ADMIN"><AdminPage /></Protected>} />
    </Route>
    <Route path="*" element={<NotFound />} />
  </Routes></AuthContext.Provider>;
}

function SiteLayout() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setMenuOpen(false), [location.pathname]);
  return <div className="app-shell">
    <header className="topbar"><div className="topbar-inner">
      <Link to="/" className="brand"><span className="brand-mark"><HeartHandshake size={21} /></span><span>Help<span className="brand-highlight">Hub</span></span></Link>
      <button className="mobile-menu" onClick={() => setMenuOpen(!menuOpen)} aria-label="Toggle menu">{menuOpen ? <X size={21} /> : <Menu size={21} />}</button>
      <nav className={`main-nav ${menuOpen ? "nav-open" : ""}`}>
        <Link className={location.pathname === "/" ? "nav-active" : ""} to="/">Home</Link>
        <Link className={location.pathname === "/requests" ? "nav-active" : ""} to="/requests">Find help</Link>
        <Link className={location.pathname === "/events" ? "nav-active" : ""} to="/events">Community</Link>
        <Link className={location.pathname === "/donations" ? "nav-active" : ""} to="/donations">Give support</Link>
      </nav>
      <div className={`nav-actions ${menuOpen ? "nav-open" : ""}`}>
        {user ? <><Link className="nav-dashboard" to="/dashboard"><Home size={16} /> Dashboard</Link><Link className="nav-login profile-nav" to="/profile">Profile</Link><button className="avatar-button" onClick={() => logout()} title={`Sign out ${user.fullName}`}><span className="avatar">{user.fullName.charAt(0).toUpperCase()}</span><LogOut size={15} /></button></>
          : <><Link className="nav-login" to="/login">Log in</Link><Link className="button button-primary button-small" to="/register">Join the community <ArrowRight size={15} /></Link></>}
      </div>
    </div></header>
    <main><OutletWithLayout /></main>
    <footer className="footer"><div className="footer-inner">
      <Link to="/" className="brand"><span className="brand-mark"><HeartHandshake size={19} /></span><span>Help<span className="brand-highlight">Hub</span></span></Link>
      <span className="footer-copy">Small acts. Stronger communities.</span>
      <div className="footer-links"><Link to="/requests">Find support</Link><Link to="/events">Community events</Link><Link to="/donations">Donation campaigns</Link><Link to="/register">Become a volunteer</Link></div>
      <span className="footer-legal">© {new Date().getFullYear()} HelpHub</span>
    </div></footer>
  </div>;
}
function HomePage() {
  const [requests, setRequests] = useState<HelpRequest[]>([]);
  const [events, setEvents] = useState<CommunityEvent[]>([]);
  const [loadError, setLoadError] = useState("");
  useEffect(() => {
    void Promise.all([api.get<HelpRequest[]>("/requests?size=3"), api.get<CommunityEvent[]>("/events?upcoming=true&size=3")])
      .then(([r, e]) => { setRequests(r.data.slice(0, 3)); setEvents(e.data.slice(0, 3)); })
      .catch((error: unknown) => setLoadError(errorMessage(error)));
  }, []);
  return <div>
    {loadError && <div className="alert alert-error home-error">{loadError}</div>}
    <section className="hero"><div className="hero-grid">
      <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot" /> GOOD THINGS HAPPEN TOGETHER</div>
        <h1>Together, we make<br />a <span>difference.</span></h1>
        <p>Every community has the power to care. HelpHub brings neighbors together to share support, lend a hand, and make kindness part of everyday life.</p>
        <div className="hero-actions"><Link className="button button-primary" to="/requests">I need a hand <ArrowRight size={17} /></Link><Link className="button button-outline" to="/register">I want to volunteer <HeartHandshake size={17} /></Link></div>
        <div className="hero-trust"><div className="avatar-stack"><span>J</span><span>M</span><span>A</span><span>+</span></div><div><strong>Good neighbors, right around you</strong><small>Support starts with showing up.</small></div></div>
      </div>
      <div className="hero-art">
        <div className="art-glow" /><img src="https://images.unsplash.com/photo-1559027615-cd4628902d4a?auto=format&fit=crop&w=1100&q=85" alt="Volunteers bringing food and support to their community" />
        <div className="floating-note note-top"><span className="note-icon note-teal"><HandHeart size={19} /></span><div><strong>A little help goes a long way</strong><small>Neighbors helping neighbors</small></div></div>
        <div className="floating-note note-bottom"><span className="note-icon note-orange"><MapPin size={19} /></span><div><strong>Close to home</strong><small>Community starts nearby</small></div><Sparkles className="note-sparkle" size={18} /></div>
      </div>
    </div></section>
    <section className="feature-strip"><div className="feature-inner"><div><span className="feature-icon teal-icon"><HeartHandshake size={20} /></span><span><b>Ask for support</b><small>It takes strength to ask</small></span></div><div><span className="feature-icon blue-icon"><Users size={20} /></span><span><b>Offer your time</b><small>Every skill can help</small></span></div><div><span className="feature-icon peach-icon"><CalendarDays size={20} /></span><span><b>Meet your neighbors</b><small>Make good things happen</small></span></div><div><span className="feature-icon green-icon"><BadgeCheck size={20} /></span><span><b>Make it matter</b><small>Small acts, real impact</small></span></div></div></section>
    <section className="section how-section"><SectionHeading eyebrow="A COMMUNITY THAT CARES" title="Good things start with" accent="one small step." /><div className="steps-grid">
      {[{ n: "01", icon: CircleHelp, title: "Share what you need", body: "Tell your neighbors how they can help. Asking is always okay here." }, { n: "02", icon: HeartHandshake, title: "Find your people", body: "A local volunteer connects with you and offers a helping hand." }, { n: "03", icon: Sparkles, title: "Pass it forward", body: "Feel the difference, then help make it happen for someone else." }].map(({ n, icon: Icon, title, body }) => <article className="step-card" key={n}><div className="step-top"><span>{n}</span><Icon size={21} /></div><h3>{title}</h3><p>{body}</p></article>)}
    </div></section>
    <section className="impact-band"><div className="impact-inner"><div><span className="eyebrow light-eyebrow">KINDNESS ADDS UP</span><h2>Every helping hand<br />makes a <span>real difference.</span></h2></div><div className="impact-note"><HeartHandshake size={22} /><p>Our community grows stronger every time someone shows up for a neighbor.</p><Link to="/register">Be part of it <ArrowRight size={15} /></Link></div></div></section>
    <section className="section requests-section"><div className="section-head-row"><SectionHeading eyebrow="A NEIGHBOR COULD USE YOU" title="Help, close to" accent="home." /><Link className="text-link" to="/requests">Explore requests <ArrowRight size={16} /></Link></div>
      {requests.length ? <div className="request-cards">{requests.map((r) => <RequestCard request={r} key={r.id} />)}</div> : <div className="empty-panel"><HandHeart size={22} /><p>New requests from your community will show up here.</p><Link to="/requests">Explore the community <ArrowRight size={14} /></Link></div>}
    </section>
    <section className="section events-section"><div className="section-head-row"><SectionHeading eyebrow="GOOD THINGS ON THE CALENDAR" title="Meet up. Pitch in." accent="Connect." /><Link className="text-link" to="/events">See all events <ArrowRight size={16} /></Link></div>
      {events.length ? <div className="event-grid">{events.map((event) => <EventCard event={event} key={event.id} />)}</div> : <div className="empty-panel"><CalendarDays size={22} /><p>Community events will appear here as they are organized.</p><Link to="/events">Visit community <ArrowRight size={14} /></Link></div>}
    </section>
    <section className="join-banner"><div className="join-icon"><HeartHandshake size={26} /></div><div><h2>There's room for you here.</h2><p>One hour. One kind thing. A community that cares.</p></div><Link className="button button-light" to="/register">Join HelpHub <ArrowRight size={16} /></Link></section>
  </div>;
}

function SectionHeading({ eyebrow, title, accent }: { eyebrow: string; title: string; accent: string }) {
  return <div className="section-heading"><span className="eyebrow">{eyebrow}</span><h2>{title} <span>{accent}</span></h2></div>;
}
function RequestCard({ request, action }: { request: HelpRequest; action?: ReactNode }) {
  const Icon = categoryIcon(request.category);
  return <article className="request-card"><div className="request-card-top"><span className="category-icon"><Icon size={19} /></span><span className={`badge ${statusClass[request.status] ?? "badge-gray"}`}>{request.status.replace("_", " ").toLowerCase()}</span></div><span className="request-category">{request.category}</span><h3>{request.title}</h3><p>{request.description}</p><div className="request-meta"><span><MapPin size={14} />{request.location}</span><span><Clock3 size={14} />{dateLabel(request.requiredDate)}</span></div>{action}</article>;
}
function EventCard({ event, onRegister, onDelete }: { event: CommunityEvent; onRegister?: () => void; onDelete?: () => void }) {
  const date = new Date(event.startsAt);
  return <article className="event-card"><div className="event-date"><span>{date.toLocaleDateString(undefined, { month: "short" }).toUpperCase()}</span><b>{date.getDate()}</b></div><div className="event-body"><span className="event-kicker">COMMUNITY EVENT</span><h3>{event.title}</h3><p>{event.description}</p><div className="request-meta"><span><MapPin size={14} />{event.location}</span><span><Users size={14} />{event.registeredCount} joining{event.capacity ? ` · ${event.capacity} spots` : ""}</span></div><div className="event-actions">{onRegister && <button className="text-link event-action" onClick={onRegister}>Join this event <ArrowRight size={14} /></button>}{onDelete && <button className="text-link event-remove" onClick={onDelete}>Remove event</button>}</div></div></article>;
}

function AuthPage({ register = false }: { register?: boolean }) {
  const { login, register: signUp } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setError(""); setLoading(true);
    const form = new FormData(e.currentTarget);
    try {
      if (register) {
        if (form.get("password") !== form.get("confirmPassword")) throw new Error("Your passwords don't match.");
        await signUp({ fullName: form.get("fullName"), email: form.get("email"), phone: form.get("phone"), password: form.get("password"), role: form.get("role"), location: form.get("location") });
      } else await login(String(form.get("email")), String(form.get("password")));
      navigate("/dashboard");
    } catch (err) { setError(errorMessage(err)); }
    finally { setLoading(false); }
  };
  return <div className="auth-page"><div className="auth-shell"><div className="auth-aside"><div className="auth-aside-content"><span className="eyebrow light-eyebrow">A LITTLE KINDNESS GOES A LONG WAY</span><h1>{register ? "Your community is better with you in it." : "Here for you. Here for each other."}</h1><p>{register ? "Share a little of what you have. Find the support you need. HelpHub is where neighbors show up." : "Pick up right where you left off. There are neighbors ready to lend a hand."}</p><div className="auth-quote"><HeartHandshake size={21} /><span>“Alone we can do so little; together we can do so much.”<small>Helen Keller</small></span></div></div></div>
    <div className="auth-form-wrap"><Link to="/" className="brand auth-brand"><span className="brand-mark"><HeartHandshake size={20} /></span>Help<span className="brand-highlight">Hub</span></Link><span className="eyebrow">{register ? "JOIN THE NEIGHBORHOOD" : "WELCOME BACK"}</span><h2>{register ? "Make yourself at home." : "Good to see you again."}</h2><p className="auth-subtitle">{register ? "A few details and you're part of something good." : "Sign in to your HelpHub account."}</p>
      <form className="form-stack" onSubmit={submit}>{register && <><Field label="Full name" name="fullName" placeholder="How should we call you?" required minLength={2} /><Field label="Phone number" name="phone" placeholder="Your contact number" type="tel" required /></>}
        <Field label="Email address" name="email" placeholder="you@example.com" type="email" required /><PasswordField label="Password" name="password" placeholder="At least 8 characters" required minLength={8} autoComplete={register ? "new-password" : "current-password"} />
        {register && <><PasswordField label="Confirm password" name="confirmPassword" placeholder="Enter your password again" required minLength={8} /><label className="field"><span>I want to join as</span><select name="role" defaultValue="REQUESTER"><option value="REQUESTER">Someone looking for support</option><option value="VOLUNTEER">A community volunteer</option></select></label><Field label="Your neighborhood" name="location" placeholder="City or neighborhood" required /></>}
        {error && <div role="alert" className="alert alert-error">{error}</div>}<button className="button button-primary form-submit" type="submit" disabled={loading}>{loading ? "One moment..." : register ? "Create my account" : "Sign in"} <ArrowRight size={16} /></button>
      </form><div className="auth-switch">{register ? "Already part of HelpHub?" : "New to HelpHub?"} <Link to={register ? "/login" : "/register"}>{register ? "Sign in" : "Create an account"}</Link></div><p className="auth-safety"><ShieldCheck size={14} />Your information stays private and secure.</p>
    </div></div></div>;
}

function Field({ label, name, placeholder, type = "text", required = false, minLength, defaultValue }: { label: string; name: string; placeholder: string; type?: string; required?: boolean; minLength?: number; defaultValue?: string }) {
  return <label className="field"><span>{label}</span><input name={name} type={type} placeholder={placeholder} required={required} minLength={minLength} defaultValue={defaultValue} autoComplete={name === "password" ? "new-password" : undefined} /></label>;
}
function PasswordField({ label, name, placeholder, required = false, minLength, autoComplete }: { label: string; name: string; placeholder: string; required?: boolean; minLength?: number; autoComplete?: string }) {
  const [visible, setVisible] = useState(false);
  return <label className="field"><span>{label}</span><div className="password-input"><input name={name} type={visible ? "text" : "password"} placeholder={placeholder} required={required} minLength={minLength} autoComplete={autoComplete ?? (name === "password" ? "current-password" : "new-password")} /><button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}>{visible ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>;
}
function Protected({ role, children }: { role?: Role; children: ReactNode }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  if (role && user.role !== role) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function DashboardPage() {
  const { user } = useAuth();
  if (user?.role === "ADMIN") return <Navigate to="/admin" replace />;
  return user?.role === "VOLUNTEER" ? <VolunteerDashboard /> : <RequesterDashboard />;
}
function RequesterDashboard() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<HelpRequest[]>([]);
  const [notifications, setNotifications] = useState<{ id: number; message: string; readAt?: string; createdAt: string }[]>([]);
  const [error, setError] = useState("");
  const load = async () => {
    try {
      const [requestResponse, notificationResponse] = await Promise.all([
        api.get<HelpRequest[]>("/requests/mine"), api.get<{ id: number; message: string; readAt?: string; createdAt: string }[]>("/notifications"),
      ]);
      setRequests(requestResponse.data);
      setNotifications(notificationResponse.data);
    } catch (e) { setError(errorMessage(e)); }
  };
  useEffect(() => { void load(); }, []);
  const cancel = async (id: number) => {
    try { await api.delete(`/requests/${id}`); await load(); }
    catch (e) { setError(errorMessage(e)); }
  };
  const markRead = async (id: number) => {
    try { await api.put(`/notifications/${id}/read`); setNotifications((items) => items.map((item) => item.id === id ? { ...item, readAt: new Date().toISOString() } : item)); }
    catch (e) { setError(errorMessage(e)); }
  };
  return <DashboardFrame eyebrow="YOUR HELP HUB" title={`Hello, ${user?.fullName.split(" ")[0]}.`} sub="Your community is right here whenever you need it.">
    <div className="dashboard-welcome"><div><span className="eyebrow light-eyebrow">YOU DON'T HAVE TO DO IT ALONE</span><h2>Asking for help is a brave first step.</h2><p>Share what you need and let your neighbors show up for you.</p><Link className="button button-light" to="/requests/new">Ask the community <ArrowRight size={15} /></Link></div><div className="welcome-illustration"><HeartHandshake size={82} strokeWidth={1.1} /></div></div>
    {error && <div className="alert alert-error">{error}</div>}
    {notifications.length > 0 && <><div className="dashboard-section-head"><div><span className="eyebrow">A NOTE FROM YOUR NEIGHBORS</span><h2>Notifications</h2></div></div><div className="dashboard-list">{notifications.slice(0, 5).map((notification) => <div className="dashboard-request" key={notification.id}><span className="category-icon"><MessageCircle size={17} /></span><div className="dashboard-request-main"><b>{notification.message}</b><span>{dateLabel(notification.createdAt)}</span></div>{!notification.readAt && <button className="text-link" onClick={() => void markRead(notification.id)}>Mark read</button>}</div>)}</div></>}
    <div className="dashboard-section-head"><div><span className="eyebrow">YOUR COMMUNITY JOURNEY</span><h2>Your support requests</h2></div><Link className="text-link" to="/requests">Browse all requests <ArrowRight size={14} /></Link></div>
    {requests.length ? <div className="dashboard-list">{requests.map((r) => <div className="dashboard-request" key={r.id}><span className="category-icon"><HandHeart size={18} /></span><div className="dashboard-request-main"><b>{r.title}</b><span>{r.category} · {dateLabel(r.createdAt)}</span></div><span className={`badge ${statusClass[r.status]}`}>{r.status.replace("_", " ").toLowerCase()}</span>{r.volunteerName && <span className="assigned-volunteer"><Check size={14} /> {r.volunteerName}</span>}{r.status === "PENDING" && <Link className="text-link" to={`/requests/${r.id}/edit`}>Edit</Link>}{r.status !== "COMPLETED" && r.status !== "CANCELLED" && r.status !== "REJECTED" && <button className="text-link" onClick={() => void cancel(r.id)}>Cancel</button>}</div>)}</div>
      : <div className="empty-panel"><CircleHelp size={22} /><p>No requests just yet. When you need a hand, the community is here.</p><Link to="/requests/new">Create a request <ArrowRight size={14} /></Link></div>}
  </DashboardFrame>;
}
function VolunteerDashboard() {
  const [tasks, setTasks] = useState<HelpRequest[]>([]);
  const [available, setAvailable] = useState<HelpRequest[]>([]);
  const [events, setEvents] = useState<CommunityEvent[]>([]);
  const [stats, setStats] = useState<VolunteerStats | null>(null);
  const [error, setError] = useState("");
  const load = async () => {
    try { const [t, r, e, s] = await Promise.all([api.get<HelpRequest[]>("/volunteers/my-tasks"), api.get<HelpRequest[]>("/volunteers/requests"), api.get<CommunityEvent[]>("/events?upcoming=true&size=3"), api.get<VolunteerStats>("/volunteers/stats")]); setTasks(t.data); setAvailable(r.data.slice(0, 3)); setEvents(e.data.slice(0, 2)); setStats(s.data); }
    catch (err) { setError(errorMessage(err)); }
  };
  useEffect(() => { void load(); }, []);
  const accept = async (id: number) => { try { await api.post(`/volunteers/accept/${id}`); await load(); } catch (e) { setError(errorMessage(e)); } };
  const complete = async (id: number) => { try { await api.put(`/volunteers/tasks/${id}/complete`); await load(); } catch (e) { setError(errorMessage(e)); } };
  return <DashboardFrame eyebrow="YOUR GOOD WORK" title="Show up. Make a difference." sub="Every hour you share makes your neighborhood stronger.">
    {error && <div className="alert alert-error">{error}</div>}
    <div className="metric-grid"><Metric label="Active tasks" value={stats?.activeTasks ?? "—"} icon={Activity} tone="blue" /><Metric label="Completed" value={stats?.completedTasks ?? "—"} icon={BadgeCheck} tone="green" /><Metric label="Ready to help" value={stats?.availableRequests ?? "—"} icon={HandHeart} tone="peach" /></div>
    <div className="dashboard-section-head"><div><span className="eyebrow">WHERE YOU'RE NEEDED</span><h2>Available requests</h2></div><Link className="text-link" to="/requests">See all requests <ArrowRight size={14} /></Link></div>
    {available.length ? <div className="request-cards">{available.map((r) => <RequestCard request={r} key={r.id} action={<button className="button button-outline button-card" onClick={() => void accept(r.id)}>Offer a hand <ArrowRight size={14} /></button>} />)}</div> : <div className="empty-panel"><HandHeart size={22} /><p>No open requests right now. Check back soon.</p></div>}
    <div className="dashboard-section-head"><div><span className="eyebrow">YOUR COMMITMENTS</span><h2>Tasks you're helping with</h2></div></div>
    {tasks.length ? <div className="dashboard-list">{tasks.map((t) => <div className="dashboard-request" key={t.id}><span className="category-icon"><HandHeart size={18} /></span><div className="dashboard-request-main"><b>{t.title}</b><span>{t.location} · {t.category}</span></div><span className={`badge ${statusClass[t.status]}`}>{t.status.replace("_", " ").toLowerCase()}</span>{t.status !== "COMPLETED" && t.assignmentId && <button className="button button-primary button-small" onClick={() => void complete(t.assignmentId!)}>Mark complete <Check size={14} /></button>}</div>)}</div> : <div className="empty-panel"><p>You haven't accepted a request yet. Find a neighbor to help above.</p></div>}
    {events.length > 0 && <><div className="dashboard-section-head"><div><span className="eyebrow">COME TOGETHER</span><h2>Upcoming community events</h2></div><Link className="text-link" to="/events">Explore events <ArrowRight size={14} /></Link></div><div className="event-grid">{events.map((event) => <EventCard event={event} key={event.id} />)}</div></>}
  </DashboardFrame>;
}
function DashboardFrame({ eyebrow, title, sub, children }: { eyebrow: string; title: string; sub: string; children: ReactNode }) {
  return <div className="dashboard-page"><div className="dashboard-container"><div className="page-heading"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{sub}</p></div>{children}</div></div>;
}
function Metric({ label, value, icon: Icon, tone }: { label: string; value: number | string; icon: typeof Users; tone: string }) {
  return <div className="metric-card"><span className={`metric-icon ${tone}`}><Icon size={20} /></span><div><span>{label}</span><strong>{value}</strong></div><ArrowUpRight className="metric-arrow" size={17} /></div>;
}

function RequestsPage() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<HelpRequest[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState("");
  const [location, setLocation] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [error, setError] = useState("");
  const load = async (targetPage = 0, append = false) => {
    setLoading(!append); setLoadingMore(append); setError("");
    try {
      const { data, headers } = await api.get<HelpRequest[]>("/requests", { params: { search: search || undefined, category: category || undefined, priority: priority || undefined, location: location || undefined, page: targetPage, size: 30 } });
      setRequests((previous) => append ? [...previous, ...data] : data);
      setPage(targetPage);
      setHasNext(headers["x-has-next"] === "true");
    }
    catch (e) { setError(errorMessage(e)); }
    finally { setLoading(false); setLoadingMore(false); }
  };
  useEffect(() => { const timer = window.setTimeout(() => void load(0), 250); return () => window.clearTimeout(timer); }, [search, category, priority, location]);
  const accept = async (id: number) => {
    try { await api.post(`/volunteers/accept/${id}`); setRequests((list) => list.filter((r) => r.id !== id)); }
    catch (e) { setError(errorMessage(e)); }
  };
  return <div className="dashboard-page"><div className="dashboard-container"><div className="page-heading page-heading-row"><div><span className="eyebrow">NEIGHBORS NEED NEIGHBORS</span><h1>Find a way to help.</h1><p>Every request is a chance to make someone's day a little lighter.</p></div>{user && <Link className="button button-primary" to="/requests/new">Ask for help <ArrowRight size={15} /></Link>}</div>
    <div className="filter-bar"><label className="search-field"><Search size={17} /><input placeholder="Search requests..." value={search} onChange={(e) => setSearch(e.target.value)} /></label><select aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value)}><option value="">All categories</option>{categories.map((c) => <option key={c}>{c}</option>)}</select><select aria-label="Filter by priority" value={priority} onChange={(e) => setPriority(e.target.value)}><option value="">Any priority</option>{["LOW", "MEDIUM", "HIGH", "URGENT"].map((p) => <option key={p}>{p}</option>)}</select><input aria-label="Filter by location" placeholder="Neighborhood" value={location} onChange={(e) => setLocation(e.target.value)} /></div>
    {error && <div className="alert alert-error">{error}</div>}{loading ? <div className="loading-inline"><div className="spinner" />Finding community requests...</div> : requests.length ? <><div className="request-cards">{requests.map((r) => <RequestCard key={r.id} request={r} action={user?.role === "VOLUNTEER" ? <button className="button button-primary button-card" onClick={() => void accept(r.id)}>I can help <ArrowRight size={14} /></button> : null} />)}</div>{hasNext && <div className="load-more"><button className="button button-outline" disabled={loadingMore} onClick={() => void load(page + 1, true)}>{loadingMore ? "Loading..." : "Load more requests"} <ArrowRight size={14} /></button></div>}</> : <div className="empty-panel"><Search size={22} /><p>No requests match those filters yet. Try another search or check back later.</p></div>}
  </div></div>;
}

function NewRequestPage() {
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setLoading(true); setError("");
    const f = new FormData(e.currentTarget);
    try {
      await api.post("/requests", { title: f.get("title"), description: f.get("description"), category: f.get("category"), priority: f.get("priority"), location: f.get("location"), contactDetails: f.get("contactDetails"), requiredDate: f.get("requiredDate") || null });
      navigate("/dashboard");
    } catch (err) { setError(errorMessage(err)); }
    finally { setLoading(false); }
  };
  return <div className="dashboard-page"><div className="narrow-container"><Link className="back-link" to="/dashboard">← Back to your dashboard</Link><div className="page-heading"><span className="eyebrow">ASK YOUR NEIGHBORS</span><h1>What do you need?</h1><p>Share a few details so your community knows how they can help.</p></div><form className="panel form-stack request-form" onSubmit={submit}>
    <Field label="A short title" name="title" placeholder="e.g. Help with groceries this week" required minLength={5} />
    <label className="field"><span>What kind of support?</span><select name="category" required defaultValue=""><option value="" disabled>Choose a category</option>{categories.map((c) => <option key={c}>{c}</option>)}</select></label>
    <label className="field"><span>How urgent is it?</span><select name="priority" defaultValue="MEDIUM"><option value="LOW">Whenever you're available</option><option value="MEDIUM">Soon, if possible</option><option value="HIGH">I need help this week</option><option value="URGENT">Urgent</option></select></label>
    <label className="field"><span>Tell us a little more</span><textarea name="description" rows={4} required minLength={15} placeholder="What would be most helpful? Share only what you're comfortable sharing." /></label>
    <Field label="Your neighborhood" name="location" placeholder="City or neighborhood" required />
    <Field label="Best way to reach you" name="contactDetails" placeholder="Phone number or email" required />
    <Field label="When do you need help?" name="requiredDate" type="date" placeholder="" />
    {error && <div role="alert" className="alert alert-error">{error}</div>}<button className="button button-primary form-submit" disabled={loading}>{loading ? "Sharing your request..." : "Share with the community"} <ArrowRight size={16} /></button><small className="form-note"><ShieldCheck size={14} />Your contact details are only shared with volunteers assigned to help.</small>
  </form></div></div>;
}

function EditRequestPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [request, setRequest] = useState<HelpRequest | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    void api.get<HelpRequest>(`/requests/${id}`).then(({ data }) => {
      if (data.requester?.id !== user?.id) { setError("You can only edit a request you created."); return; }
      setRequest(data);
    }).catch((e: unknown) => setError(errorMessage(e))).finally(() => setLoading(false));
  }, [id, user?.id]);
  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setSaving(true); setError("");
    const f = new FormData(e.currentTarget);
    try { await api.put(`/requests/${id}`, { title: f.get("title"), description: f.get("description"), category: f.get("category"), priority: f.get("priority"), location: f.get("location"), contactDetails: f.get("contactDetails"), requiredDate: f.get("requiredDate") || null }); navigate("/dashboard"); }
    catch (err) { setError(errorMessage(err)); }
    finally { setSaving(false); }
  };
  if (loading) return <div className="dashboard-page"><div className="loading-inline"><div className="spinner" />Loading your request...</div></div>;
  return <div className="dashboard-page"><div className="narrow-container"><Link className="back-link" to="/dashboard">← Back to your dashboard</Link><div className="page-heading"><span className="eyebrow">YOUR SUPPORT REQUEST</span><h1>Update your request.</h1><p>Keep the details current so your neighbors know what would help.</p></div>{error && <div className="alert alert-error">{error}</div>}
    {request && <form className="panel form-stack request-form" onSubmit={save}><Field label="A short title" name="title" placeholder="" defaultValue={request.title} required minLength={5} /><label className="field"><span>What kind of support?</span><select name="category" required defaultValue={request.category}>{categories.map((c) => <option key={c}>{c}</option>)}</select></label><label className="field"><span>How urgent is it?</span><select name="priority" defaultValue={request.priority}><option value="LOW">Whenever you're available</option><option value="MEDIUM">Soon, if possible</option><option value="HIGH">I need help this week</option><option value="URGENT">Urgent</option></select></label><label className="field"><span>Tell us a little more</span><textarea name="description" rows={4} defaultValue={request.description} required minLength={15} /></label><Field label="Your neighborhood" name="location" placeholder="" defaultValue={request.location} required /><Field label="Best way to reach you" name="contactDetails" placeholder="" defaultValue={request.contactDetails ?? ""} required /><Field label="When do you need help?" name="requiredDate" type="date" placeholder="" defaultValue={request.requiredDate ?? ""} />{error && <div role="alert" className="alert alert-error">{error}</div>}<button className="button button-primary form-submit" disabled={saving}>{saving ? "Saving changes..." : "Save changes"} <Check size={15} /></button></form>}
  </div></div>;
}

function EventsPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState<CommunityEvent[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const load = async () => { try { const { data } = await api.get<CommunityEvent[]>("/events?upcoming=true"); setEvents(data); } catch (e) { setError(errorMessage(e)); } };
  useEffect(() => { void load(); }, []);
  const join = async (event: CommunityEvent) => {
    if (!user) { setMessage("Sign in to save your spot at this event."); return; }
    try { await api.post(`/events/${event.id}/register`); setMessage(`You're registered for ${event.title}.`); await load(); }
    catch (e) { setError(errorMessage(e)); }
  };
  const remove = async (event: CommunityEvent) => {
    if (!window.confirm(`Remove "${event.title}"? This is only possible if nobody has registered.`)) return;
    try { await api.delete(`/events/${event.id}`); await load(); }
    catch (e) { setError(errorMessage(e)); }
  };
  const create = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setLoading(true); setError("");
    const f = new FormData(e.currentTarget);
    try { await api.post("/events", { title: f.get("title"), description: f.get("description"), location: f.get("location"), startsAt: new Date(String(f.get("startsAt"))).toISOString(), capacity: f.get("capacity") || null }); setShowForm(false); await load(); }
    catch (err) { setError(errorMessage(err)); }
    finally { setLoading(false); }
  };
  return <div className="dashboard-page"><div className="dashboard-container"><div className="page-heading page-heading-row"><div><span className="eyebrow">COME AS YOU ARE</span><h1>Community looks good on you.</h1><p>Good neighbors, good company, and a reason to get together.</p></div>{user?.role === "ADMIN" && <button className="button button-primary" onClick={() => setShowForm(!showForm)}>Organize an event <ArrowRight size={15} /></button>}</div>
    {message && <div className="alert alert-success">{message}<button onClick={() => setMessage("")} aria-label="Dismiss"><X size={15} /></button></div>}{error && <div className="alert alert-error">{error}</div>}
    {showForm && <form className="panel form-stack event-form" onSubmit={create}><h2>Put something good on the calendar</h2><Field label="Event name" name="title" placeholder="Community garden day" required /><label className="field"><span>What will happen?</span><textarea name="description" rows={3} required minLength={10} placeholder="Tell neighbors what to expect..." /></label><Field label="Where" name="location" placeholder="Neighborhood or address" required /><Field label="When" name="startsAt" type="datetime-local" placeholder="" required /><Field label="How many can join? (optional)" name="capacity" type="number" placeholder="No limit" /><button className="button button-primary" disabled={loading}>{loading ? "Publishing..." : "Publish event"}</button></form>}
    <div className="event-list">{events.map((event) => <EventCard event={event} onRegister={() => void join(event)} onDelete={user?.role === "ADMIN" ? () => void remove(event) : undefined} key={event.id} />)}</div>
    {!events.length && !error && <div className="empty-panel"><CalendarDays size={22} /><p>No upcoming events yet. When your neighbors plan something, it will show up here.</p></div>}
    <div className="donation-note"><span className="feature-icon peach-icon"><HandHeart size={20} /></span><div><b>Have something to give?</b><p>From warm clothes to a bag of groceries, your donations can brighten someone's day. <Link to="/donations">Explore community donation campaigns</Link> or <Link to="/requests">browse requests</Link> in your area.</p></div></div>
  </div></div>;
}

function DonationsPage() {
  const { user } = useAuth();
  const [campaigns, setCampaigns] = useState<DonationCampaign[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const load = async () => { try { const { data } = await api.get<DonationCampaign[]>("/donations"); setCampaigns(data); } catch (e) { setError(errorMessage(e)); } };
  useEffect(() => { void load(); }, []);
  const create = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setLoading(true); setError("");
    const f = new FormData(e.currentTarget);
    try { await api.post("/donations", { title: f.get("title"), description: f.get("description"), location: f.get("location"), targetAmount: f.get("targetAmount") || null, endsAt: f.get("endsAt") ? new Date(String(f.get("endsAt"))).toISOString() : null }); setShowForm(false); await load(); }
    catch (err) { setError(errorMessage(err)); }
    finally { setLoading(false); }
  };
  const pledge = async (campaign: DonationCampaign, e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setError(""); setMessage("");
    if (!user) { setError("Sign in to pledge support to a campaign."); return; }
    const form = e.currentTarget;
    const f = new FormData(form);
    try {
      await api.post(`/donations/${campaign.id}/pledge`, { amount: f.get("amount") ? Number(f.get("amount")) : null, itemDescription: f.get("itemDescription") || null });
      setMessage(`Your pledge for ${campaign.title} has been recorded.`); await load(); form.reset();
    } catch (err) { setError(errorMessage(err)); }
  };
  return <div className="dashboard-page"><div className="dashboard-container"><div className="page-heading page-heading-row"><div><span className="eyebrow">GIVE WHAT YOU CAN</span><h1>A little goes a long way.</h1><p>Support local campaigns with a financial pledge or something useful you can share.</p></div>{user?.role === "ADMIN" && <button className="button button-primary" onClick={() => setShowForm(!showForm)}>Start a campaign <ArrowRight size={15} /></button>}</div>
    <div className="donation-disclaimer"><ShieldCheck size={17} /><span><b>Pledges are recorded, not charged.</b> HelpHub does not process payments. Coordinate any financial gift directly with the campaign organizer.</span></div>
    {message && <div className="alert alert-success">{message}<button onClick={() => setMessage("")} aria-label="Dismiss"><X size={15} /></button></div>}{error && <div className="alert alert-error">{error}</div>}
    {showForm && <form className="panel form-stack event-form" onSubmit={create}><h2>Start a community campaign</h2><Field label="Campaign name" name="title" placeholder="Winter essentials drive" required /><label className="field"><span>What is this campaign for?</span><textarea name="description" rows={3} required minLength={10} placeholder="Tell neighbors what you are collecting..." /></label><Field label="Where will contributions go?" name="location" placeholder="Neighborhood or organization" required /><Field label="Optional pledge goal ($)" name="targetAmount" type="number" placeholder="No financial goal" /><Field label="Optional end date" name="endsAt" type="datetime-local" placeholder="" /><button className="button button-primary" disabled={loading}>{loading ? "Publishing..." : "Publish campaign"}</button></form>}
    {campaigns.length ? <div className="donation-grid">{campaigns.map((campaign) => <article className="donation-card" key={campaign.id}><span className="donation-card-icon"><Gift size={20} /></span><span className="event-kicker">COMMUNITY CAMPAIGN</span><h2>{campaign.title}</h2><p>{campaign.description}</p><div className="request-meta"><span><MapPin size={14} />{campaign.location}</span><span><Users size={14} />{campaign.contributors} pledges</span></div>{campaign.targetAmount && <div className="pledge-progress"><div className="pledge-progress-copy"><span>Financial pledges</span><b>${Number(campaign.pledgedAmount).toLocaleString()} / ${Number(campaign.targetAmount).toLocaleString()}</b></div><div className="pledge-progress-track"><i style={{ width: `${Math.min(100, Number(campaign.pledgedAmount) / Number(campaign.targetAmount) * 100)}%` }} /></div></div>}
      <form className="pledge-form" onSubmit={(e) => void pledge(campaign, e)}><Field label="Financial pledge ($), optional" name="amount" type="number" placeholder="Amount to pledge" /><label className="field"><span>Or describe an item you can offer</span><input name="itemDescription" maxLength={500} placeholder="e.g. Warm coats, canned food..." /></label><button className="button button-outline" disabled={!user}>Pledge support <HeartHandshake size={15} /></button>{!user && <small><Link to="/login">Sign in</Link> to pledge.</small>}</form></article>)}</div> : !error && <div className="empty-panel"><Gift size={22} /><p>No active donation campaigns yet. Check back when your community organizes one.</p></div>}
  </div></div>;
}

function ProfilePage() {
  const { user, refresh } = useAuth();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setLoading(true); setError(""); setSuccess("");
    const f = new FormData(e.currentTarget);
    try { await api.put("/users/profile", { fullName: f.get("fullName"), phone: f.get("phone"), location: f.get("location"), skills: f.get("skills"), interests: f.get("interests"), availability: f.get("availability") }); await refresh(); setSuccess("Your profile has been updated."); }
    catch (e) { setError(errorMessage(e)); }
    finally { setLoading(false); }
  };
  const password = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setError(""); setSuccess("");
    const f = new FormData(e.currentTarget);
    if (f.get("newPassword") !== f.get("confirmPassword")) { setError("Your new passwords don't match."); return; }
    try { await api.put("/users/password", { currentPassword: f.get("currentPassword"), newPassword: f.get("newPassword") }); setSuccess("Your password has been updated."); setPasswordOpen(false); }
    catch (e) { setError(errorMessage(e)); }
  };
  return <div className="dashboard-page"><div className="narrow-container"><div className="page-heading"><span className="eyebrow">YOUR NEIGHBORHOOD PROFILE</span><h1>Your profile, your way.</h1><p>Help neighbors know how to reach you and what you can offer.</p></div>{error && <div className="alert alert-error">{error}</div>}{success && <div className="alert alert-success">{success}<button onClick={() => setSuccess("")} aria-label="Dismiss"><X size={15} /></button></div>}
    <form className="panel form-stack" onSubmit={save}><div className="profile-identity"><span className="avatar avatar-large">{user?.fullName.charAt(0).toUpperCase()}</span><div><h2>{user?.fullName}</h2><span className="profile-role">{user?.role.toLowerCase()} · {user?.email}</span></div></div>
      <Field label="Full name" name="fullName" placeholder="" defaultValue={user?.fullName} required minLength={2} /><Field label="Phone number" name="phone" placeholder="" type="tel" defaultValue={user?.phone} required /><Field label="Neighborhood" name="location" placeholder="City or neighborhood" defaultValue={user?.location ?? ""} required />
      {user?.role === "VOLUNTEER" && <><label className="field"><span>Skills you can share</span><textarea name="skills" rows={3} defaultValue={user.skills ?? ""} placeholder="First aid, tutoring, cooking, gardening..." /></label><label className="field"><span>Interests</span><textarea name="interests" rows={2} defaultValue={user.interests ?? ""} placeholder="Food support, elderly care, events..." /></label><label className="field"><span>Availability</span><input name="availability" defaultValue={user.availability ?? ""} placeholder="Weekends, weekday evenings..." /></label></>}
      <button className="button button-primary" disabled={loading}>{loading ? "Saving..." : "Save profile"} <Check size={15} /></button><button type="button" className="text-link password-toggle" onClick={() => setPasswordOpen(!passwordOpen)}>{passwordOpen ? "Cancel password change" : "Change your password"} <ChevronDown size={14} /></button>
    </form>{passwordOpen && <form className="panel form-stack password-form" onSubmit={password}><h2>Update your password</h2><PasswordField label="Current password" name="currentPassword" placeholder="Your current password" required /><PasswordField label="New password" name="newPassword" placeholder="At least 8 characters" required minLength={8} /><PasswordField label="Confirm new password" name="confirmPassword" placeholder="Enter it again" required minLength={8} /><button className="button button-primary">Update password</button></form>}</div></div>;
}

function AdminPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [requests, setRequests] = useState<HelpRequest[]>([]);
  const [tab, setTab] = useState<"overview" | "requests" | "users">("overview");
  const [error, setError] = useState("");
  const load = async () => { try { const [s, u, r] = await Promise.all([api.get<DashboardStats>("/admin/analytics"), api.get<User[]>("/admin/users?size=50"), api.get<HelpRequest[]>("/admin/requests?size=50")]); setStats(s.data); setUsers(u.data); setRequests(r.data); } catch (e) { setError(errorMessage(e)); } };
  useEffect(() => { void load(); }, []);
  const updateStatus = async (id: number, status: HelpStatus) => { try { await api.put(`/requests/${id}/status`, { status }); await load(); } catch (e) { setError(errorMessage(e)); } };
  const updateRole = async (id: number, role: Role) => { try { await api.put(`/admin/users/${id}/role`, { role }); await load(); } catch (e) { setError(errorMessage(e)); } };
  return <div className="dashboard-page"><div className="dashboard-container"><div className="page-heading"><span className="eyebrow">HELPHUB ADMINISTRATION</span><h1>Community, at a glance.</h1><p>Real-time overview of the support happening across your community.</p></div>{error && <div className="alert alert-error">{error}</div>}
    <div className="metric-grid admin-metrics"><Metric label="Community members" value={stats?.totalUsers ?? "—"} icon={Users} tone="blue" /><Metric label="Active volunteers" value={stats?.totalVolunteers ?? "—"} icon={HeartHandshake} tone="green" /><Metric label="Help requests" value={stats?.totalRequests ?? "—"} icon={CircleHelp} tone="peach" /><Metric label="Waiting for help" value={stats?.pendingRequests ?? "—"} icon={Clock3} tone="yellow" /><Metric label="Requests completed" value={stats?.completedRequests ?? "—"} icon={BadgeCheck} tone="green" /><Metric label="Upcoming events" value={stats?.activeEvents ?? "—"} icon={CalendarDays} tone="blue" /></div>
    <div className="admin-tabs"><button className={tab === "overview" ? "tab-active" : ""} onClick={() => setTab("overview")}>Overview</button><button className={tab === "requests" ? "tab-active" : ""} onClick={() => setTab("requests")}>Help requests</button><button className={tab === "users" ? "tab-active" : ""} onClick={() => setTab("users")}>Members</button></div>
    {tab === "overview" && stats && <div className="chart-grid"><div className="chart-card"><h3>Help requests by category</h3><ResponsiveContainer width="100%" height={260}><BarChart data={stats.requestsByCategory} margin={{ left: -18, right: 12, top: 16 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f0" /><XAxis dataKey="name" tick={{ fontSize: 10 }} interval={0} angle={-18} textAnchor="end" height={65} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="value" fill="#16866e" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div><div className="chart-card"><h3>Where things stand</h3><ResponsiveContainer width="100%" height={260}><PieChart><Pie data={stats.requestsByStatus} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={4}>{stats.requestsByStatus.map((_, i) => <Cell key={i} fill={["#e9b54b", "#4d91bd", "#8773c5", "#24a17c", "#e37d6b", "#94a3b8"][i % 6]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer><div className="chart-legend">{stats.requestsByStatus.map((s, i) => <span key={s.name}><i style={{ background: ["#e9b54b", "#4d91bd", "#8773c5", "#24a17c", "#e37d6b", "#94a3b8"][i % 6] }} />{s.name} <b>{s.value}</b></span>)}</div></div><div className="chart-card chart-wide"><h3>Completed requests this year</h3><ResponsiveContainer width="100%" height={230}><BarChart data={stats.monthlyCompleted}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf1f0" /><XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} tick={{ fontSize: 11 }} /><Tooltip /><Bar dataKey="value" fill="#3e9fc3" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer></div></div>}
    {tab === "overview" && stats && <div className="chart-card participation-card"><h3>Volunteer participation</h3>{stats.volunteerParticipation.length ? <ResponsiveContainer width="100%" height={Math.max(180, stats.volunteerParticipation.length * 38)}><BarChart data={stats.volunteerParticipation} layout="vertical" margin={{ left: 12, right: 24 }}><CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#edf1f0" /><XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} /><YAxis type="category" dataKey="name" width={115} tick={{ fontSize: 10 }} /><Tooltip /><Bar dataKey="value" fill="#8a78c4" radius={[0, 5, 5, 0]} /></BarChart></ResponsiveContainer> : <p className="chart-empty">Volunteer tasks will appear when requests are accepted.</p>}</div>}
    {tab === "overview" && stats && <div className="activity-feed"><h2>Recent platform activity</h2>{stats.recentActivity.length ? stats.recentActivity.map((item) => <div className="activity-row" key={item.id}><span className="activity-dot"><Activity size={14} /></span><span><b>{item.actorName ?? "A community member"}</b> {item.action.toLowerCase().replace(/_/g, " ")}<small>{dateLabel(item.createdAt)}</small></span></div>) : <p>No platform activity has been recorded yet.</p>}</div>}
    {tab === "requests" && <div className="admin-table"><div className="table-head"><span>Request</span><span>Neighbor</span><span>Priority</span><span>Status</span><span>Review</span></div>{requests.map((r) => <div className="table-row" key={r.id}><div><b>{r.title}</b><small>{r.category} · {r.location}</small></div><span>{r.requester?.fullName ?? "—"}</span><span className={`priority-${r.priority.toLowerCase()}`}>{r.priority.toLowerCase()}</span><span className={`badge ${statusClass[r.status]}`}>{r.status.toLowerCase().replace("_", " ")}</span>{r.status === "PENDING" ? <select value="" onChange={(e) => { if (e.target.value) void updateStatus(r.id, e.target.value as HelpStatus); }} aria-label={`Review ${r.title}`}><option value="">Review...</option><option value="APPROVED">Approve</option><option value="REJECTED">Reject</option></select> : <span className="table-reviewed">Reviewed</span>}</div>)}</div>}
    {tab === "users" && <div className="admin-table"><div className="table-head user-table-head"><span>Member</span><span>Email</span><span>Location</span><span>Role</span><span>Joined</span></div>{users.map((u) => <div className="table-row user-table-row" key={u.id}><div className="member-name"><span className="avatar">{u.fullName.charAt(0).toUpperCase()}</span><b>{u.fullName}</b></div><span>{u.email}</span><span>{u.location ?? "—"}</span><select value={u.role} onChange={(e) => void updateRole(u.id, e.target.value as Role)} aria-label={`Change role for ${u.fullName}`}>{["REQUESTER", "VOLUNTEER", "ADMIN"].map((r) => <option key={r} value={r}>{r.toLowerCase()}</option>)}</select><span>{dateLabel(u.createdAt)}</span></div>)}</div>}
  </div></div>;
}
function NotFound() { return <div className="not-found"><span className="eyebrow">A LITTLE OFF THE MAP</span><h1>Looks like this page wandered off.</h1><Link className="button button-primary" to="/">Back to HelpHub <ArrowRight size={15} /></Link></div>; }

export default App;
