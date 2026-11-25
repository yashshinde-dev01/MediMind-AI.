import React, { useCallback, useEffect, useMemo, useState,useRef } from "react";
import axios from "axios";
import {
  Activity,
  ArrowRight,
  Bell,
  Bot,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Clock3,
  FileImage,
  FileText,
  LogOut,
  Menu,
  MessageCircle,
  Pill,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
  UploadCloud,
  UserRound,
  X,
  AlertCircle,
  LoaderCircle,
  CalendarDays,
  Pencil,
  ScanLine,
} from "lucide-react";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api",
  withCredentials: true,
});

const messageOf = (error) =>
  error?.response?.data?.message ||
  error?.message ||
  "Something went wrong. Please try again.";

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};

const emptyAsArray = (value) => (Array.isArray(value) ? value : []);

function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState("login");
  const [page, setPage] = useState("overview");
  const [mobileNav, setMobileNav] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [prescriptions, setPrescriptions] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [selectedPrescription, setSelectedPrescription] = useState(null);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [medicineEditor, setMedicineEditor] = useState(null);
  const [reminderEditor, setReminderEditor] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [chatBusy, setChatBusy] = useState(false);

  const notify = useCallback((text) => {
    setNotice(text);
    window.clearTimeout(window.__medimindNotice);
    window.__medimindNotice = window.setTimeout(() => setNotice(""), 3500);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [prescriptionResult, reminderResult] = await Promise.allSettled([
        api.get("/prescriptions"),
        api.get("/reminders"),
      ]);
      if (prescriptionResult.status === "fulfilled") {
        setPrescriptions(
          emptyAsArray(prescriptionResult.value.data?.prescriptions),
        );
      } else {
        setPrescriptions([]);
        if (prescriptionResult.reason?.response?.status === 401) setUser(null);
        else notify(messageOf(prescriptionResult.reason));
      }
      if (reminderResult.status === "fulfilled") {
        setReminders(emptyAsArray(reminderResult.value.data?.reminders));
      } else {
        setReminders([]);
        if (reminderResult.reason?.response?.status === 401) setUser(null);
        else notify(messageOf(reminderResult.reason));
      }
    } finally {
      setLoading(false);
    }
  }, [notify]);

  const loadChat = useCallback(async () => {
    try {
      const { data } = await api.get("/ai-assistant/history");
      setChatMessages(
        emptyAsArray(data?.messages).map((item) => ({
          role: item.role === "model" ? "assistant" : "user",
          text: item.text,
          id: item._id,
        })),
      );
    } catch (error) {
      if (error?.response?.status !== 401) notify(messageOf(error));
    }
  }, [notify]);

  useEffect(() => {
    let active = true;
    api
      .get("/auth/me")
      .then(({ data }) => {
        if (active) setUser(data?.user || null);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (user) {
      loadData();
      loadChat();
    }
  }, [user, loadData, loadChat]);

  const handleAuth = async (form) => {
    setLoading(true);
    try {
      const path = authMode === "login" ? "/auth/login" : "/auth/register";
      const { data } = await api.post(path, form);
      setUser(data.user);
      notify(
        authMode === "login"
          ? "Welcome back."
          : "Your account has been created.",
      );
    } catch (error) {
      notify(messageOf(error));
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } catch (error) {
      notify(messageOf(error));
    } finally {
      setUser(null);
      setPrescriptions([]);
      setReminders([]);
      setChatMessages([]);
      setPage("overview");
    }
  };

  const medicines = useMemo(
    () =>
      prescriptions.flatMap((prescription) =>
        emptyAsArray(prescription.medicines).map((medicine) => ({
          ...medicine,
          prescriptionId: prescription._id,
          prescriptionImage: prescription.imageUrl,
          prescriptionDate: prescription.createdAt,
        })),
      ),
    [prescriptions],
  );

  const openPrescription = async (id) => {
    setPage("prescriptions");
    try {
      const { data } = await api.get(`/prescriptions/${id}`);
      setSelectedPrescription(data.prescription);
    } catch (error) {
      notify(messageOf(error));
    }
  };

  const uploadPrescription = async () => {
    if (!file) return notify("Choose a JPG or PNG prescription first.");
    const allowed = ["image/jpeg", "image/png"];
    if (!allowed.includes(file.type))
      return notify("The OCR service currently works with JPG and PNG images.");
    if (file.size > 5 * 1024 * 1024)
      return notify("File size must be 5 MB or less.");
    setUploading(true);
    setAnalysis(null);
    try {
      const body = new FormData();
      body.append("prescription", file);
      const uploaded = await api.post("/prescriptions/upload", body);
      const saved = uploaded.data?.savedImage;
      if (!saved?._id)
        throw new Error(
          "Upload succeeded but no prescription ID was returned.",
        );
      await loadData();
      const analyzed = await api.post(`/prescriptions/${saved._id}/analyze`);
      setAnalysis({
        prescription: saved,
        extractedText: saved.extractedText || "",
        aiExplanation: analyzed.data?.aiExplanation || null,
        medicines: emptyAsArray(analyzed.data?.medicines),
      });
      setFile(null);
      await loadData();
      notify("Prescription uploaded and analyzed.");
    } catch (error) {
      notify(messageOf(error));
    } finally {
      setUploading(false);
    }
  };

  const updateMedicine = async (prescriptionId, medicineId, changes) => {
    try {
      await api.patch(
        `/prescriptions/${prescriptionId}/medicines/${medicineId}`,
        changes,
      );
      await loadData();
      if (selectedPrescription?._id === prescriptionId)
        await openPrescription(prescriptionId);
      notify(
        changes.isConfirmed
          ? "Medicine confirmed."
          : "Medicine updated. Please review and confirm it again.",
      );
      setMedicineEditor(null);
      return true;
    } catch (error) {
      notify(messageOf(error));
      return false;
    }
  };

  const deleteMedicine = async (prescriptionId, medicineId) => {
    if (!window.confirm("Delete this medicine from the prescription?")) return;
    try {
      await api.delete(
        `/prescriptions/${prescriptionId}/medicines/${medicineId}`,
      );
      await loadData();
      if (selectedPrescription?._id === prescriptionId)
        await openPrescription(prescriptionId);
      notify("Medicine deleted.");
    } catch (error) {
      notify(messageOf(error));
    }
  };

  const deletePrescription = async (id) => {
    if (!window.confirm("Delete this prescription and its stored image?"))
      return;
    try {
      await api.delete(`/prescriptions/${id}`);
      setSelectedPrescription(null);
      await loadData();
      notify("Prescription deleted.");
    } catch (error) {
      notify(messageOf(error));
    }
  };

  const saveReminder = async (form) => {
    try {
      if (reminderEditor?._id) {
        await api.put(`/reminders/${reminderEditor._id}`, form);
        notify("Reminder updated.");
      } else {
        await api.post("/reminders", form);
        notify("Reminder created.");
      }
      setReminderEditor(null);
      await loadData();
    } catch (error) {
      notify(messageOf(error));
    }
  };

  const toggleReminder = async (reminder) => {
    try {
      await api.put(`/reminders/${reminder._id}`, {
        isActive: !reminder.isActive,
      });
      await loadData();
      notify(reminder.isActive ? "Reminder paused." : "Reminder activated.");
    } catch (error) {
      notify(messageOf(error));
    }
  };

  const deleteReminder = async (id) => {
    if (!window.confirm("Delete this reminder?")) return;
    try {
      await api.delete(`/reminders/${id}`);
      await loadData();
      notify("Reminder deleted.");
    } catch (error) {
      notify(messageOf(error));
    }
  };

  const sendChat = async (text = chatInput) => {
    const message = text.trim();
    if (!message || chatBusy) return;
    setChatInput("");
    setChatMessages((items) => [
      ...items,
      { role: "user", text: message, temp: true },
    ]);
    setChatBusy(true);
    try {
      const { data } = await api.post("/ai-assistant/message", { message });
      setChatMessages((items) => [
        ...items.filter((item) => !item.temp),
        { role: "user", text: data.userMessage || message },
        {
          role: "assistant",
          text: data.aiResponse || "I couldn't generate a response.",
        },
      ]);
    } catch (error) {
      setChatMessages((items) => items.filter((item) => !item.temp));
      notify(messageOf(error));
    } finally {
      setChatBusy(false);
    }
  };

  const clearChat = async () => {
    if (!window.confirm("Clear your AI assistant conversation history?"))
      return;
    try {
      await api.delete("/ai-assistant/history");
      setChatMessages([]);
      notify("Chat history cleared.");
    } catch (error) {
      notify(messageOf(error));
    }
  };

  if (authLoading) return <FullScreenLoading />;
  if (!user)
    return (
      <AuthScreen
        mode={authMode}
        setMode={setAuthMode}
        onSubmit={handleAuth}
        busy={loading}
      />
    );

  const pageTitle =
    {
      overview: "Overview",
      prescriptions: "Prescriptions",
      medicines: "Medicines",
      reminders: "Reminders",
      assistant: "AI assistant",
      upload: "Upload prescription",
    }[page] || "Overview";

  const go = (next) => {
    setPage(next);
    setMobileNav(false);
    setSelectedPrescription(null);
    setAnalysis(null);
  };

  return (
    <div className="app-shell">
      {mobileNav && (
        <button
          className="mobile-scrim"
          aria-label="Close navigation"
          onClick={() => setMobileNav(false)}
        />
      )}
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-symbol">
            <Activity size={19} />
          </div>
          <div>
            <strong>
              MediMind <span>AI</span>
            </strong>
            <small>PRESCRIPTION ASSISTANT</small>
          </div>
        </div>
        <div className="nav-caption">WORKSPACE</div>
        <nav className="side-nav">
          <NavButton
            active={page === "overview"}
            icon={<ClipboardList size={18} />}
            label="Overview"
            onClick={() => go("overview")}
          />
          <NavButton
            active={page === "prescriptions" || page === "upload"}
            icon={<FileText size={18} />}
            label="Prescriptions"
            onClick={() => go("prescriptions")}
          />
          <NavButton
            active={page === "medicines"}
            icon={<Pill size={18} />}
            label="Medicines"
            onClick={() => go("medicines")}
          />
          <NavButton
            active={page === "reminders"}
            icon={<Bell size={18} />}
            label="Reminders"
            onClick={() => go("reminders")}
          />
          <NavButton
            active={page === "assistant"}
            icon={<Bot size={18} />}
            label="AI assistant"
            onClick={() => go("assistant")}
          />
        </nav>
        <div className="sidebar-bottom">
          <div className="privacy-note">
            <ShieldCheck size={17} />
            <span>Review medicine details with a healthcare professional.</span>
          </div>
          <div className="profile-row">
            <div className="avatar">
              <UserRound size={17} />
            </div>
            <div className="profile-text">
              <strong>{user.name}</strong>
              <small>{user.email}</small>
            </div>
            <button
              className="icon-button logout-button"
              title="Log out"
              onClick={logout}
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-title">
            <button
              className="menu-button"
              onClick={() => setMobileNav(true)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <div>
              <div className="breadcrumb">
                MEDIMIND <ChevronRight size={12} /> WORKSPACE
              </div>
              <h1>{pageTitle}</h1>
            </div>
          </div>
          <div className="topbar-actions">
            <span className="user-greeting">
              Hello, {user.name?.split(" ")[0] || "there"}
            </span>
            <button
              className="button button-primary button-small"
              onClick={() => go("upload")}
            >
              <Plus size={16} /> New prescription
            </button>
          </div>
        </header>

        <div className="content">
          {loading && (
            <div className="loading-line">
              <LoaderCircle size={15} className="spin" /> Syncing your records…
            </div>
          )}
          {page === "overview" && (
            <Overview
              user={user}
              prescriptions={prescriptions}
              medicines={medicines}
              reminders={reminders}
              onNavigate={go}
              onOpenPrescription={openPrescription}
              onRefresh={loadData}
            />
          )}
          {page === "prescriptions" && (
            <Prescriptions
              prescriptions={prescriptions}
              onUpload={() => go("upload")}
              onOpen={openPrescription}
              onDelete={deletePrescription}
              selected={selectedPrescription}
              onClose={() => setSelectedPrescription(null)}
            />
          )}
          {page === "upload" && (
            <UploadPage
              file={file}
              setFile={setFile}
              busy={uploading}
              onUpload={uploadPrescription}
              result={analysis}
              onOpenPrescription={openPrescription}
              onReset={() => setAnalysis(null)}
              onConfirm={(medicine) =>
                updateMedicine(analysis?.prescription?._id, medicine._id, {
                  isConfirmed: true,
                })
              }
            />
          )}
          {page === "medicines" && (
            <MedicinesPage
              medicines={medicines}
              onEdit={setMedicineEditor}
              onDelete={deleteMedicine}
              onConfirm={(medicine) =>
                updateMedicine(medicine.prescriptionId, medicine._id, {
                  isConfirmed: true,
                })
              }
              onOpenPrescription={openPrescription}
              onCreateReminder={(medicine) => setReminderEditor({ medicine })}
            />
          )}
          {page === "reminders" && (
            <RemindersPage
              reminders={reminders}
              medicines={medicines}
              onAdd={() => setReminderEditor({})}
              onEdit={(reminder) => setReminderEditor(reminder)}
              onToggle={toggleReminder}
              onDelete={deleteReminder}
            />
          )}
          {page === "assistant" && (
            <AssistantPage
              messages={chatMessages}
              input={chatInput}
              setInput={setChatInput}
              busy={chatBusy}
              onSend={sendChat}
              onClear={clearChat}
            />
          )}
        </div>
      </main>

      {medicineEditor && (
        <MedicineModal
          medicine={medicineEditor}
          onClose={() => setMedicineEditor(null)}
          onSave={(changes) =>
            updateMedicine(
              medicineEditor.prescriptionId,
              medicineEditor._id,
              changes,
            )
          }
        />
      )}
      {reminderEditor && (
        <ReminderModal
          value={reminderEditor}
          medicines={medicines}
          onClose={() => setReminderEditor(null)}
          onSave={saveReminder}
        />
      )}
      {notice && (
        <div className="toast">
          <CheckCircle2 size={17} />
          {notice}
        </div>
      )}
    </div>
  );
}

function FullScreenLoading() {
  return (
    <div className="full-loading">
      <div className="brand-symbol">
        <Activity size={20} />
      </div>
      <LoaderCircle className="spin" size={20} /> Loading MediMind…
    </div>
  );
}

function AuthScreen({ mode, setMode, onSubmit, busy }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const submit = (event) => {
    event.preventDefault();
    onSubmit(
      mode === "register"
        ? { name: name.trim(), email: email.trim(), password }
        : { email: email.trim(), password },
    );
  };
  return (
    <div className="auth-layout">
      <section className="auth-intro">
        <div className="brand auth-brand">
          <div className="brand-symbol">
            <Activity size={19} />
          </div>
          <div>
            <strong>
              MediMind <span>AI</span>
            </strong>
            <small>PRESCRIPTION ASSISTANT</small>
          </div>
        </div>
        <div className="auth-copy">
          <span className="eyebrow">
            <ShieldCheck size={15} /> INFORMATIONAL SUPPORT, HUMAN JUDGMENT
            FIRST
          </span>
          <h1>
            Make prescription information <em>easier to understand.</em>
          </h1>
          <p>
            Keep prescription records, review extracted medicine details,
            organize reminders, and ask general questions with the AI assistant.
          </p>
          <div className="auth-points">
            <div>
              <FileText size={18} /> Prescription uploads and history
            </div>
            <div>
              <Pill size={18} /> Review and confirm medicine details
            </div>
            <div>
              <Bell size={18} /> Manage medicine reminders
            </div>
          </div>
        </div>
        <p className="auth-foot">
          MediMind AI is an informational and organization tool. It is not a
          doctor, diagnosis system, or prescription verifier.
        </p>
      </section>
      <section className="auth-form-side">
        <form className="auth-card" onSubmit={submit}>
          <div className="form-kicker">
            {mode === "login" ? "WELCOME BACK" : "GET STARTED"}
          </div>
          <h2>
            {mode === "login" ? "Sign in to MediMind" : "Create your account"}
          </h2>
          <p>
            {mode === "login"
              ? "Use your account details to continue."
              : "Create an account to securely manage your records."}
          </p>
          {mode === "register" && (
            <label>
              Full name
              <input
                required
                minLength={3}
                maxLength={50}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
              />
            </label>
          )}
          <label>
            Email address
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </label>
          <label>
            Password
            <input
              required
              type="password"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
            />
          </label>
          <button className="button button-primary auth-submit" disabled={busy}>
            {busy ? <LoaderCircle size={17} className="spin" /> : null}
            {mode === "login" ? "Sign in" : "Create account"}{" "}
            <ArrowRight size={16} />
          </button>
          <div className="auth-switch">
            {mode === "login" ? "New to MediMind?" : "Already have an account?"}{" "}
            <button
              type="button"
              onClick={() => setMode(mode === "login" ? "register" : "login")}
            >
              {mode === "login" ? "Create an account" : "Sign in"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function NavButton({ active, icon, label, onClick }) {
  return (
    <button className={`nav-item ${active ? "active" : ""}`} onClick={onClick}>
      {icon}
      <span>{label}</span>
      {active && <i />}
    </button>
  );
}

function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="page-heading">
      <div>
        <div className="eyebrow-text">{eyebrow}</div>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}

function Stat({ label, value, detail, icon }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <div className="stat-icon">{icon}</div>
      </div>
      <strong>{value}</strong>
      <small>{detail}</small>
    </div>
  );
}

function Overview({
  user,
  prescriptions,
  medicines,
  reminders,
  onNavigate,
  onOpenPrescription,
  onRefresh,
}) {
  const confirmed = medicines.filter((item) => item.isConfirmed).length;
  const activeReminders = reminders.filter((item) => item.isActive).length;
  const recent = prescriptions.slice(0, 4);
  return (
    <>
      <div className="welcome-row">
        <div>
          <div className="eyebrow-text">YOUR WORKSPACE</div>
          <h2>Good to see you, {user.name?.split(" ")[0] || "there"}.</h2>
          <p>Your prescription records and medicine details in one place.</p>
        </div>
        <button className="button button-outline" onClick={onRefresh}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>
      <div className="stats-grid">
        <Stat
          label="Prescriptions"
          value={prescriptions.length}
          detail="Saved records"
          icon={<FileText size={18} />}
        />
        <Stat
          label="Medicines"
          value={medicines.length}
          detail={`${confirmed} confirmed`}
          icon={<Pill size={18} />}
        />
        <Stat
          label="Active reminders"
          value={activeReminders}
          detail={`${reminders.length} total reminders`}
          icon={<Bell size={18} />}
        />
      </div>
      <div className="overview-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <div className="eyebrow-text">RECENT RECORDS</div>
              <h3>Your prescriptions</h3>
            </div>
            <button
              className="text-button"
              onClick={() => onNavigate("prescriptions")}
            >
              View all <ArrowRight size={15} />
            </button>
          </div>
          {recent.length ? (
            <div className="record-list">
              {recent.map((item) => (
                <button
                  className="record-row"
                  key={item._id}
                  onClick={() => onOpenPrescription(item._id)}
                >
                  <div className="record-icon">
                    <FileText size={18} />
                  </div>
                  <div className="record-copy">
                    <strong>Prescription</strong>
                    <small>
                      {formatDate(item.createdAt)} ·{" "}
                      {emptyAsArray(item.medicines).length} medicines
                    </small>
                  </div>
                  <StatusPill status={item.status} />
                  <ChevronRight size={16} className="row-chevron" />
                </button>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<FileText size={21} />}
              title="No prescriptions yet"
              text="Upload a prescription to create your first record."
              action={
                <button
                  className="button button-primary"
                  onClick={() => onNavigate("upload")}
                >
                  <Plus size={16} /> Upload prescription
                </button>
              }
            />
          )}
        </section>
        <section className="panel quick-panel">
          <div className="eyebrow-text">QUICK ACTIONS</div>
          <h3>What would you like to do?</h3>
          <button className="quick-action" onClick={() => onNavigate("upload")}>
            <span>
              <UploadCloud size={18} />
            </span>
            <div>
              <strong>Upload a prescription</strong>
              <small>Extract text and review an explanation</small>
            </div>
            <ArrowRight size={16} />
          </button>
          <button
            className="quick-action"
            onClick={() => onNavigate("medicines")}
          >
            <span>
              <Pill size={18} />
            </span>
            <div>
              <strong>Review medicines</strong>
              <small>Check and confirm extracted details</small>
            </div>
            <ArrowRight size={16} />
          </button>
          <button
            className="quick-action"
            onClick={() => onNavigate("reminders")}
          >
            <span>
              <Clock3 size={18} />
            </span>
            <div>
              <strong>Manage reminders</strong>
              <small>Set times for confirmed medicines</small>
            </div>
            <ArrowRight size={16} />
          </button>
          <div className="safety-inline">
            <ShieldCheck size={17} />
            <span>
              Always verify medicine names, strengths, and instructions with
              your doctor or pharmacist.
            </span>
          </div>
        </section>
      </div>
    </>
  );
}

function StatusPill({ status }) {
  const label = status
    ? status.charAt(0).toUpperCase() + status.slice(1)
    : "Saved";
  return (
    <span className={`status-pill status-${status || "default"}`}>{label}</span>
  );
}

function EmptyState({ icon, title, text, action }) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon}</div>
      <strong>{title}</strong>
      <p>{text}</p>
      {action}
    </div>
  );
}

function Prescriptions({
  prescriptions,
  onUpload,
  onOpen,
  onDelete,
  selected,
  onClose,
}) {
  return (
    <>
      <PageHeading
        eyebrow="YOUR RECORDS"
        title="Prescription history"
        description="View uploaded prescriptions and their analysis status."
        action={
          <button className="button button-primary" onClick={onUpload}>
            <Plus size={16} /> Upload new
          </button>
        }
      />
      {selected ? (
        <section className="panel detail-panel">
          <div className="panel-heading">
            <div>
              <div className="eyebrow-text">PRESCRIPTION DETAILS</div>
              <h3>Uploaded prescription</h3>
            </div>
            <button className="icon-button" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
          <div className="prescription-detail">
            <div className="detail-image">
              {selected.imageUrl ? (
                <img src={selected.imageUrl} alt="Uploaded prescription" />
              ) : (
                <FileImage size={28} />
              )}
            </div>
            <div className="detail-meta">
              <div>
                <small>UPLOADED</small>
                <strong>{formatDate(selected.createdAt)}</strong>
              </div>
              <div>
                <small>STATUS</small>
                <StatusPill status={selected.status} />
              </div>
              <div>
                <small>ANALYZED</small>
                <strong>{formatDate(selected.analyzedAt)}</strong>
              </div>
            </div>
          </div>
          {selected.aiExplanation && (
            <div className="explanation-block">
              <h4>AI explanation</h4>
              <p>
                {selected.aiExplanation.summary || "No summary was returned."}
              </p>
              {emptyAsArray(selected.aiExplanation.warnings).length > 0 && (
                <div className="warning-list">
                  {selected.aiExplanation.warnings.map((warning, i) => (
                    <div key={i}>
                      <AlertCircle size={15} />
                      {warning}
                    </div>
                  ))}
                </div>
              )}
              {selected.aiExplanation.disclaimer && (
                <small>{selected.aiExplanation.disclaimer}</small>
              )}
            </div>
          )}
          <h4 className="section-subtitle">Extracted medicines</h4>
          {emptyAsArray(selected.medicines).length ? (
            <div className="medicine-list">
              {selected.medicines.map((m) => (
                <div className="medicine-row" key={m._id}>
                  <div className="medicine-icon">
                    <Pill size={18} />
                  </div>
                  <div className="medicine-info">
                    <strong>{m.name}</strong>
                    <small>
                      {[m.dosage, m.frequency, m.duration]
                        .filter(Boolean)
                        .join(" · ") || "No additional details extracted"}
                    </small>
                  </div>
                  <StatusPill status={m.isConfirmed ? "confirmed" : "review"} />
                </div>
              ))}
            </div>
          ) : (
            <p className="muted">No medicine details were extracted.</p>
          )}
          {selected.extractedText && (
            <details className="ocr-details">
              <summary>View extracted OCR text</summary>
              <pre>{selected.extractedText}</pre>
            </details>
          )}
          <div className="detail-actions">
            <button
              className="button button-danger-ghost"
              onClick={() => onDelete(selected._id)}
            >
              <Trash2 size={15} /> Delete prescription
            </button>
          </div>
        </section>
      ) : prescriptions.length ? (
        <section className="panel">
          <div className="record-list">
            {prescriptions.map((item) => (
              <div className="record-row record-row-static" key={item._id}>
                <div className="record-icon">
                  <FileText size={18} />
                </div>
                <div className="record-copy">
                  <strong>Prescription</strong>
                  <small>
                    {formatDate(item.createdAt)} ·{" "}
                    {emptyAsArray(item.medicines).length} medicines
                  </small>
                </div>
                <StatusPill status={item.status} />
                <button
                  className="button button-outline button-small"
                  onClick={() => onOpen(item._id)}
                >
                  Details
                </button>
                <button
                  className="icon-button subtle-danger"
                  title="Delete prescription"
                  onClick={() => onDelete(item._id)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <section className="panel">
          <EmptyState
            icon={<FileText size={21} />}
            title="No prescription records"
            text="Upload a JPG or PNG image of your prescription to get started."
            action={
              <button className="button button-primary" onClick={onUpload}>
                <UploadCloud size={16} /> Upload prescription
              </button>
            }
          />
        </section>
      )}
    </>
  );
}

function UploadPage({
  file,
  setFile,
  busy,
  onUpload,
  result,
  onOpenPrescription,
  onReset,
  onConfirm,
}) {
  const [dragging, setDragging] = useState(false);
  const [confirmedIds, setConfirmedIds] = useState([]);
  useEffect(() => {
    setConfirmedIds([]);
  }, [result?.prescription?._id]);
  return (
    <>
      <PageHeading
        eyebrow="PRESCRIPTION WORKFLOW"
        title="Upload prescription"
        description="Upload an image, then review the OCR text and AI explanation returned by the backend."
      />
      {!result ? (
        <div className="upload-layout">
          <section className="panel upload-card">
            <div className="upload-card-icon">
              <UploadCloud size={24} />
            </div>
            <h3>Select a prescription image</h3>
            <p>Choose a clear JPG or PNG image. Maximum file size: 5 MB.</p>
            <label
              className={`drop-area ${dragging ? "dragging" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const picked = e.dataTransfer.files?.[0];
                if (picked) setFile(picked);
              }}
            >
              <input
                type="file"
                accept="image/jpeg,image/png"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
              <FileImage size={27} />
              <strong>{file ? file.name : "Drop your image here"}</strong>
              <span>
                {file
                  ? `${(file.size / 1024 / 1024).toFixed(2)} MB`
                  : "or click to browse your device"}
              </span>
            </label>
            {file && (
              <button className="remove-file" onClick={() => setFile(null)}>
                <X size={14} /> Remove file
              </button>
            )}
            <button
              className="button button-primary upload-submit"
              disabled={!file || busy}
              onClick={onUpload}
            >
              {busy ? (
                <>
                  <LoaderCircle size={17} className="spin" /> Uploading and
                  analyzing…
                </>
              ) : (
                <>
                  <ScanLine size={17} /> Upload and analyze
                </>
              )}
            </button>
            <p className="form-footnote">
              <ShieldCheck size={14} /> Your upload is stored with your
              prescription record.
            </p>
          </section>
          <aside className="panel upload-info">
            <div className="eyebrow-text">WHAT HAPPENS NEXT</div>
            <div className="workflow-item">
              <span>01</span>
              <div>
                <strong>Image upload and OCR</strong>
                <small>
                  The backend stores the image and extracts readable text.
                </small>
              </div>
            </div>
            <div className="workflow-item">
              <span>02</span>
              <div>
                <strong>AI explanation</strong>
                <small>
                  Extracted text is sent for a cautious plain-language
                  explanation.
                </small>
              </div>
            </div>
            <div className="workflow-item">
              <span>03</span>
              <div>
                <strong>Your review</strong>
                <small>Check each medicine detail before confirming it.</small>
              </div>
            </div>
            <div className="safety-inline">
              <ShieldCheck size={17} />
              <span>
                Unclear or missing information must be checked with a healthcare
                professional. Do not rely on AI to verify a prescription.
              </span>
            </div>
          </aside>
        </div>
      ) : (
        <section className="panel analysis-panel">
          <div className="analysis-header">
            <div className="success-icon">
              <Check size={20} />
            </div>
            <div>
              <div className="eyebrow-text">ANALYSIS COMPLETE</div>
              <h3>Your prescription has been processed</h3>
              <p>
                Review the information below. Confirm a medicine only after
                checking the original prescription with a qualified
                professional.
              </p>
            </div>
          </div>
          <div className="analysis-columns">
            <div>
              <h4>AI explanation</h4>
              <div className="explanation-block">
                <p>
                  {result.aiExplanation?.summary || "No summary was returned."}
                </p>
                {emptyAsArray(result.aiExplanation?.warnings).map(
                  (warning, i) => (
                    <div className="warning-line" key={i}>
                      <AlertCircle size={15} />
                      {warning}
                    </div>
                  ),
                )}
                {result.aiExplanation?.disclaimer && (
                  <small>{result.aiExplanation.disclaimer}</small>
                )}
              </div>
            </div>
            <div>
              <h4>Extracted OCR text</h4>
              <pre className="ocr-preview">
                {result.extractedText || "No readable text was extracted."}
              </pre>
            </div>
          </div>
          <h4 className="section-subtitle">Medicine details</h4>
          {result.medicines.length ? (
            <div className="medicine-list">
              {result.medicines.map((m) => (
                <div className="medicine-row" key={m._id}>
                  <div className="medicine-icon">
                    <Pill size={18} />
                  </div>
                  <div className="medicine-info">
                    <strong>{m.name}</strong>
                    <small>
                      {[m.dosage, m.frequency, m.duration]
                        .filter(Boolean)
                        .join(" · ") || "No additional details extracted"}
                    </small>
                  </div>
                  {m.isConfirmed || confirmedIds.includes(m._id) ? (
                    <span className="confirmed-label">
                      <CheckCircle2 size={15} /> Confirmed
                    </span>
                  ) : (
                    <button
                      className="button button-outline button-small"
                      onClick={async () => {
                        const saved = await onConfirm(m);
                        if (saved) setConfirmedIds((ids) => [...ids, m._id]);
                      }}
                    >
                      Confirm details
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="muted">
              No medicines were identified. Please review the extracted text
              with your healthcare professional.
            </p>
          )}
          <div className="analysis-footer">
            <button
              className="button button-outline"
              onClick={() => onOpenPrescription(result.prescription._id)}
            >
              Open saved prescription
            </button>
            <button
              className="button button-primary"
              onClick={() => {
                setFile(null);
                onReset();
              }}
            >
              Upload another
            </button>
          </div>
        </section>
      )}
    </>
  );
}

function MedicinesPage({
  medicines,
  onEdit,
  onDelete,
  onConfirm,
  onOpenPrescription,
  onCreateReminder,
}) {
  const [query, setQuery] = useState("");
  const shown = medicines.filter((m) =>
    `${m.name} ${m.dosage} ${m.frequency}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  return (
    <>
      <PageHeading
        eyebrow="PRESCRIPTION MEDICINES"
        title="Medicine details"
        description="Medicines are extracted from your saved prescriptions. Review and confirm details before setting reminders."
      />
      <section className="panel">
        <div className="list-toolbar">
          <div>
            <strong>{medicines.length} medicine records</strong>
            <small>
              Only medicines from analyzed prescriptions appear here.
            </small>
          </div>
          <input
            className="search-input"
            placeholder="Search medicines…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        {shown.length ? (
          <div className="medicine-list">
            {shown.map((m) => (
              <div
                className="medicine-row medicine-row-expanded"
                key={`${m.prescriptionId}-${m._id}`}
              >
                <div className="medicine-icon">
                  <Pill size={18} />
                </div>
                <div className="medicine-info">
                  <strong>{m.name}</strong>
                  <small>
                    {[m.dosage, m.frequency, m.duration, m.instructions]
                      .filter(Boolean)
                      .join(" · ") || "No additional details extracted"}
                  </small>
                  <button
                    className="inline-link"
                    onClick={() => onOpenPrescription(m.prescriptionId)}
                  >
                    View source prescription
                  </button>
                </div>
                <StatusPill status={m.isConfirmed ? "confirmed" : "review"} />
                <div className="row-actions">
                  <button
                    className="icon-button"
                    title="Edit details"
                    onClick={() => onEdit(m)}
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    className="icon-button subtle-danger"
                    title="Delete medicine"
                    onClick={() => onDelete(m.prescriptionId, m._id)}
                  >
                    <Trash2 size={16} />
                  </button>
                  {m.isConfirmed ? (
                    <button
                      className="button button-outline button-small"
                      onClick={() => onCreateReminder(m)}
                    >
                      <Bell size={14} /> Reminder
                    </button>
                  ) : (
                    <button
                      className="button button-primary button-small"
                      onClick={() => onConfirm(m)}
                    >
                      <Check size={14} /> Confirm
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Pill size={21} />}
            title={query ? "No matching medicines" : "No medicine details yet"}
            text={
              query
                ? "Try another search term."
                : "Upload and analyze a prescription to see extracted medicine details."
            }
          />
        )}
      </section>
    </>
  );
}

function MedicineModal({ medicine, onClose, onSave }) {
  const [form, setForm] = useState({
    name: medicine.name || "",
    dosage: medicine.dosage || "",
    frequency: medicine.frequency || "",
    duration: medicine.duration || "",
    instructions: medicine.instructions || "",
  });
  const change = (key, value) => setForm((old) => ({ ...old, [key]: value }));
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        className="modal-card"
        onSubmit={(e) => {
          e.preventDefault();
          onSave(form);
        }}
      >
        <div className="modal-heading">
          <div>
            <div className="eyebrow-text">MEDICINE REVIEW</div>
            <h3>Edit medicine details</h3>
          </div>
          <button type="button" className="icon-button" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        <p className="modal-note">
          Editing a medicine resets its confirmation. Review the original
          prescription before confirming again.
        </p>
        <label>
          Medicine name
          <input
            required
            value={form.name}
            onChange={(e) => change("name", e.target.value)}
          />
        </label>
        <label>
          Dosage
          <input
            value={form.dosage}
            onChange={(e) => change("dosage", e.target.value)}
            placeholder="As written on prescription"
          />
        </label>
        <label>
          Frequency
          <input
            value={form.frequency}
            onChange={(e) => change("frequency", e.target.value)}
            placeholder="As written on prescription"
          />
        </label>
        <label>
          Duration
          <input
            value={form.duration}
            onChange={(e) => change("duration", e.target.value)}
            placeholder="As written on prescription"
          />
        </label>
        <label>
          Instructions
          <textarea
            rows="2"
            value={form.instructions}
            onChange={(e) => change("instructions", e.target.value)}
          />
        </label>
        <div className="modal-actions">
          <button
            type="button"
            className="button button-outline"
            onClick={onClose}
          >
            Cancel
          </button>
          <button className="button button-primary">Save changes</button>
        </div>
      </form>
    </div>
  );
}

function RemindersPage({
  reminders,
  medicines,
  onAdd,
  onEdit,
  onToggle,
  onDelete,
}) {
  const [notificationPermission, setNotificationPermission] = useState(
    typeof Notification !== "undefined"
      ? Notification.permission
      : "unsupported"
  );

  // Prevent the same reminder from appearing multiple times
  const notifiedRef = useRef(new Set());

  // Get medicine name using medicineId and prescriptionId
  const medicineName = (reminder) =>
    medicines.find(
      (m) =>
        m._id === reminder.medicineId &&
        m.prescriptionId ===
          (reminder.prescription?._id || reminder.prescription)
    )?.name || "Medicine reminder";

  // Request browser notification permission
  const enableNotifications = async () => {
    if (!("Notification" in window)) {
      alert("Your browser does not support notifications.");
      return;
    }

    const permission = await Notification.requestPermission();

    setNotificationPermission(permission);

    if (permission === "granted") {
      alert("Browser notifications enabled successfully!");
    } else if (permission === "denied") {
      alert(
        "Notification permission denied. Please enable it in your browser settings."
      );
    }
  };

  // Check reminders and display browser notifications
  useEffect(() => {
    if (notificationPermission !== "granted") return;

    const checkReminders = () => {
      const now = new Date();

      reminders.forEach((reminder) => {
        // Ignore paused reminders
        if (!reminder.isActive) return;

        const timezone = reminder.timezone || "Asia/Kolkata";

        // Get current date and time in reminder timezone
        const parts = new Intl.DateTimeFormat("en-GB", {
          timeZone: timezone,
          hour: "2-digit",
          minute: "2-digit",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hourCycle: "h23",
        }).formatToParts(now);

        const getPart = (type) =>
          parts.find((part) => part.type === type)?.value;

        const currentTime = `${getPart("hour")}:${getPart("minute")}`;

        const currentDate = `${getPart("year")}-${getPart(
          "month"
        )}-${getPart("day")}`;

        // Convert stored dates into YYYY-MM-DD format
        const getDateKey = (date) => {
          if (!date) return null;

          const dateString = String(date);

          // Preserve date-only values without timezone conversion
          if (/^\d{4}-\d{2}-\d{2}/.test(dateString)) {
            return dateString.slice(0, 10);
          }

          const parsedDate = new Date(date);

          if (Number.isNaN(parsedDate.getTime())) return null;

          return parsedDate.toISOString().slice(0, 10);
        };

        const startDate = getDateKey(reminder.startDate);
        const endDate = reminder.endDate
          ? getDateKey(reminder.endDate)
          : null;

        // Ignore invalid or out-of-range dates
        if (!startDate) return;

        if (
          currentDate < startDate ||
          (endDate && currentDate > endDate)
        ) {
          return;
        }

        // Check each reminder time
        emptyAsArray(reminder.reminderTimes).forEach((time) => {
          const notificationKey = `${reminder._id}-${currentDate}-${time}`;

          // Show notification only once for each scheduled time
          if (
            time === currentTime &&
            !notifiedRef.current.has(notificationKey)
          ) {
            notifiedRef.current.add(notificationKey);

            new Notification("MediMind AI - Medicine Reminder", {
              body: `It's time for ${medicineName(reminder)}.`,
              icon: "/favicon.ico",
            });
          }
        });
      });
    };

    // Check immediately
    checkReminders();

    // Check every 15 seconds
    const interval = setInterval(checkReminders, 15000);

    return () => clearInterval(interval);
  }, [reminders, notificationPermission, medicines]);

  return (
    <>
      <PageHeading
        eyebrow="SCHEDULES"
        title="Medicine reminders"
        description="Create and manage reminder times for confirmed medicines."
        action={
          <div className="row-actions">
            {notificationPermission !== "granted" && (
              <button
                className="button button-outline"
                onClick={enableNotifications}
                disabled={
                  notificationPermission === "unsupported" ||
                  notificationPermission === "denied"
                }
              >
                <Bell size={16} />
                {notificationPermission === "denied"
                  ? "Notifications blocked"
                  : notificationPermission === "unsupported"
                  ? "Notifications unavailable"
                  : "Enable notifications"}
              </button>
            )}

            <button className="button button-primary" onClick={onAdd}>
              <Plus size={16} /> Add reminder
            </button>
          </div>
        }
      />

      <section className="panel">
        {reminders.length ? (
          <div className="reminder-list">
            {reminders.map((reminder) => (
              <div className="reminder-row" key={reminder._id}>
                <div className="reminder-icon">
                  <Bell size={18} />
                </div>

                <div className="reminder-info">
                  <strong>{medicineName(reminder)}</strong>

                  <small>
                    {emptyAsArray(reminder.reminderTimes).join(" · ")} ·{" "}
                    {reminder.timezone || "Asia/Kolkata"}
                  </small>

                  <small>
                    {formatDate(reminder.startDate)}
                    {reminder.endDate
                      ? ` – ${formatDate(reminder.endDate)}`
                      : " · No end date"}
                  </small>
                </div>

                <span
                  className={`active-state ${
                    reminder.isActive ? "is-active" : ""
                  }`}
                >
                  {reminder.isActive ? "Active" : "Paused"}
                </span>

                <div className="row-actions">
                  <button
                    className="button button-outline button-small"
                    onClick={() => onToggle(reminder)}
                  >
                    {reminder.isActive ? "Pause" : "Activate"}
                  </button>

                  <button
                    className="icon-button"
                    title="Edit reminder"
                    onClick={() => onEdit(reminder)}
                  >
                    <Pencil size={16} />
                  </button>

                  <button
                    className="icon-button subtle-danger"
                    title="Delete reminder"
                    onClick={() => onDelete(reminder._id)}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<Bell size={21} />}
            title="No reminders yet"
            text="Confirm a medicine from one of your prescriptions, then create a reminder for it."
            action={
              <button className="button button-primary" onClick={onAdd}>
                <Plus size={16} /> Create reminder
              </button>
            }
          />
        )}
      </section>

      <p className="page-footnote">
        <AlertCircle size={14} /> Browser notifications work while MediMind AI
        is open in your browser. This version does not send SMS, email, or
        notifications when the browser is completely closed.
      </p>
    </>
  );
}

function ReminderModal({ value, medicines, onClose, onSave }) {
  const eligible = medicines.filter((m) => m.isConfirmed);
  const [prescriptionId, setPrescriptionId] = useState(
    value.medicine?.prescriptionId ||
      value.prescription?._id ||
      value.prescription ||
      "",
  );
  const [medicineId, setMedicineId] = useState(
    value.medicine?._id || value.medicineId || "",
  );
  const [times, setTimes] = useState(
    emptyAsArray(value.reminderTimes).join(", ") || "08:00",
  );
  const [startDate, setStartDate] = useState(
    value.startDate
      ? new Date(value.startDate).toISOString().slice(0, 10)
      : new Date().toISOString().slice(0, 10),
  );
  const [endDate, setEndDate] = useState(
    value.endDate ? new Date(value.endDate).toISOString().slice(0, 10) : "",
  );
  const [timezone, setTimezone] = useState(value.timezone || "Asia/Kolkata");
  const [isActive, setIsActive] = useState(value.isActive ?? true);
  const selected = eligible.find(
    (m) => m.prescriptionId === prescriptionId && m._id === medicineId,
  );
  const submit = (e) => {
    e.preventDefault();
    const reminderTimes = times
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const payload = {
      reminderTimes,
      timezone,
      startDate,
      endDate: endDate || null,
    };
    if (value._id) payload.isActive = isActive;
    else {
      payload.prescriptionId = prescriptionId;
      payload.medicineId = medicineId;
    }
    onSave(payload);
  };
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form className="modal-card" onSubmit={submit}>
        <div className="modal-heading">
          <div>
            <div className="eyebrow-text">REMINDER SCHEDULE</div>
            <h3>{value._id ? "Edit reminder" : "Create reminder"}</h3>
          </div>
          <button type="button" className="icon-button" onClick={onClose}>
            <X size={18} />
          </button>
        </div>
        {!value._id && (
          <>
            <label>
              Confirmed medicine
              <select
                required
                value={`${prescriptionId}|${medicineId}`}
                onChange={(e) => {
                  const [p, m] = e.target.value.split("|");
                  setPrescriptionId(p);
                  setMedicineId(m);
                }}
              >
                <option value="|">Select a medicine</option>
                {eligible.map((m) => (
                  <option
                    key={`${m.prescriptionId}|${m._id}`}
                    value={`${m.prescriptionId}|${m._id}`}
                  >
                    {m.name} · {formatDate(m.prescriptionDate)}
                  </option>
                ))}
              </select>
            </label>
            {!eligible.length && (
              <p className="field-hint">
                There are no confirmed medicines yet. Confirm a medicine before
                creating a reminder.
              </p>
            )}
          </>
        )}
        <label>
          Reminder times{" "}
          <span className="label-hint">24-hour format, comma separated</span>
          <input
            required
            value={times}
            onChange={(e) => setTimes(e.target.value)}
            placeholder="08:00, 20:00"
          />
        </label>
        <label>
          Start date
          <input
            required
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </label>
        <label>
          End date <span className="label-hint">Optional</span>
          <input
            type="date"
            value={endDate}
            min={startDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </label>
        <label>
          Timezone
          <input
            required
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
          />
        </label>
        {value._id && (
          <label className="check-label">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />{" "}
            Reminder active
          </label>
        )}
        <div className="modal-actions">
          <button
            type="button"
            className="button button-outline"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            className="button button-primary"
            disabled={!value._id && (!selected || !eligible.length)}
          >
            {value._id ? "Save reminder" : "Create reminder"}
          </button>
        </div>
      </form>
    </div>
  );
}

function AssistantPage({ messages, input, setInput, busy, onSend, onClear }) {
  return (
    <>
      <PageHeading
        eyebrow="GENERAL INFORMATION"
        title="AI assistant"
        description="Ask general questions about medical terminology and health information. The assistant does not diagnose or prescribe."
        action={
          <button className="button button-outline" onClick={onClear}>
            <Trash2 size={15} /> Clear history
          </button>
        }
      />
      <section className="panel chat-panel">
        <div className="chat-header">
          <div className="assistant-avatar">
            <Bot size={19} />
          </div>
          <div>
            <strong>MediMind AI</strong>
            <small>Informational assistant</small>
          </div>
          <span className="chat-secure">
            <ShieldCheck size={14} /> Conversation saved to your account
          </span>
        </div>
        <div className="chat-history">
          {messages.length ? (
            messages.map((item, i) => (
              <div className={`chat-message ${item.role}`} key={item.id || i}>
                <div className="chat-badge">
                  {item.role === "assistant" ? (
                    <Bot size={15} />
                  ) : (
                    <UserRound size={15} />
                  )}
                </div>
                <div className="chat-bubble">{item.text}</div>
              </div>
            ))
          ) : (
            <div className="chat-empty">
              <div className="assistant-avatar">
                <MessageCircle size={20} />
              </div>
              <strong>How can I help you understand?</strong>
              <p>
                Ask a general question. For personal medical decisions, consult
                a qualified healthcare professional.
              </p>
            </div>
          )}
          {busy && (
            <div className="chat-message assistant">
              <div className="chat-badge">
                <Bot size={15} />
              </div>
              <div className="chat-bubble typing-dots">Thinking…</div>
            </div>
          )}
        </div>
        <form
          className="chat-compose"
          onSubmit={(e) => {
            e.preventDefault();
            onSend();
          }}
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a general health or terminology question…"
          />
          <button
            className="button button-primary"
            disabled={!input.trim() || busy}
          >
            <Send size={16} /> Send
          </button>
        </form>
        <p className="chat-disclaimer">
          MediMind AI is not a doctor, diagnosis system, or prescription
          verifier. Do not use AI responses to change medication or dosage.
        </p>
      </section>
    </>
  );
}

export default App;
