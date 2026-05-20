import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  CheckCircle2,
  CircleDashed,
  Clock3,
  Database,
  GitBranch,
  Layers3,
  Plus,
  Search,
  Server,
  ShieldCheck,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react";

const API_BASE = "";

const pages = ["dashboard", "tasks", "pipeline", "monitoring", "infrastructure"];
const statusOptions = ["pending", "in-progress", "completed"];
const priorityOptions = ["low", "medium", "high"];

export default function App() {
  const [activePage, setActivePage] = useState("dashboard");
  const [tasks, setTasks] = useState([]);
  const [health, setHealth] = useState(null);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({
    title: "",
    description: "",
    priority: "medium",
    status: "pending",
  });

  const fetchTasks = async () => {
    const res = await fetch(`${API_BASE}/api/tasks`);
    const data = await res.json();
    setTasks(data);
  };

  const fetchHealth = async () => {
  try {
    const res = await fetch("/health");
    const data = await res.json();
    setHealth(data);
  } catch (error) {
    console.error("Health check failed:", error);
    setHealth({
      status: "unreachable",
      database: "unreachable",
      redis: "unreachable",
    });
  }
};

  useEffect(() => {
    fetchTasks();
    fetchHealth();
  }, []);

  const filteredTasks = useMemo(() => {
    return tasks.filter((task) =>
      `${task.title} ${task.description || ""} ${task.status} ${task.priority}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );
  }, [tasks, search]);

  const stats = {
    total: tasks.length,
    pending: tasks.filter((t) => t.status === "pending").length,
    progress: tasks.filter((t) => t.status === "in-progress").length,
    completed: tasks.filter((t) => t.status === "completed").length,
  };

  const createTask = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) return;

    await fetch(`${API_BASE}/api/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    setForm({ title: "", description: "", priority: "medium", status: "pending" });
    fetchTasks();
  };

  const updateTaskStatus = async (task, status) => {
    await fetch(`${API_BASE}/api/tasks/${task.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...task, status }),
    });

    fetchTasks();
  };

  const deleteTask = async (id) => {
    await fetch(`${API_BASE}/api/tasks/${id}`, { method: "DELETE" });
    fetchTasks();
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon"><Zap size={22} /></div>
          <div>
            <h1>TaskFlow</h1>
            <p>DevOps SaaS Demo</p>
          </div>
        </div>

        <nav className="nav">
          {pages.map((page) => (
            <button
              key={page}
              onClick={() => setActivePage(page)}
              className={activePage === page ? "active" : ""}
            >
              {page}
            </button>
          ))}
        </nav>

        <div className="system-card">
          <div className="system-title">
            <Sparkles size={16} /> System Health
          </div>
          <p>API: <strong>{health?.status || "checking"}</strong></p>
          <p>PostgreSQL: <strong>{health?.database || "checking"}</strong></p>
          <p>Redis: <strong>{health?.redis || "checking"}</strong></p>
        </div>
      </aside>

      <main className="main">
        <Header activePage={activePage} search={search} setSearch={setSearch} />

        {activePage === "dashboard" && (
          <>
            <Stats stats={stats} />
            <CreateTask form={form} setForm={setForm} createTask={createTask} />
            <TaskBoard tasks={filteredTasks} updateTaskStatus={updateTaskStatus} deleteTask={deleteTask} />
          </>
        )}

        {activePage === "tasks" && (
          <TasksPage tasks={filteredTasks} updateTaskStatus={updateTaskStatus} deleteTask={deleteTask} />
        )}

        {activePage === "pipeline" && <PipelinePage />}
        {activePage === "monitoring" && <MonitoringPage health={health} stats={stats} />}
        {activePage === "infrastructure" && <InfrastructurePage />}
      </main>
    </div>
  );
}

function Header({ activePage, search, setSearch }) {
  return (
    <header className="topbar">
      <div>
        <span className="eyebrow">Production-Style DevOps Project</span>
        <h2>{activePage === "dashboard" ? "Cloud-Native Task Management Platform" : activePage}</h2>
        <p>Flask, React, PostgreSQL, Redis, Nginx and Docker Compose in one full-stack DevOps project.</p>
      </div>

      <div className="search-box">
        <Search size={18} />
        <input
          type="text"
          placeholder="Search tasks..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
    </header>
  );
}

function Stats({ stats }) {
  return (
    <section className="stats-grid">
      <StatCard label="Total Tasks" value={stats.total} />
      <StatCard label="Pending" value={stats.pending} />
      <StatCard label="In Progress" value={stats.progress} />
      <StatCard label="Completed" value={stats.completed} />
    </section>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function CreateTask({ form, setForm, createTask }) {
  return (
    <section className="create-panel">
      <div>
        <h3>Create a new task</h3>
        <p>Add work items and track their progress across the workflow.</p>
      </div>

      <form onSubmit={createTask} className="task-form">
        <input
          placeholder="Task title"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
        />
        <input
          placeholder="Description"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
        <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
          {priorityOptions.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
        <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
          {statusOptions.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button type="submit"><Plus size={18} /> Add Task</button>
      </form>
    </section>
  );
}

function TaskBoard({ tasks, updateTaskStatus, deleteTask }) {
  const columns = [
    { key: "pending", title: "Pending", icon: <CircleDashed size={18} /> },
    { key: "in-progress", title: "In Progress", icon: <Clock3 size={18} /> },
    { key: "completed", title: "Completed", icon: <CheckCircle2 size={18} /> },
  ];

  return (
    <section className="board">
      {columns.map((col) => (
        <div className="column" key={col.key}>
          <div className="column-header">
            <div>{col.icon}<h3>{col.title}</h3></div>
            <span>{tasks.filter((task) => task.status === col.key).length}</span>
          </div>

          <div className="task-list">
            {tasks.filter((task) => task.status === col.key).map((task) => (
              <TaskCard key={task.id} task={task} updateTaskStatus={updateTaskStatus} deleteTask={deleteTask} />
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

function TaskCard({ task, updateTaskStatus, deleteTask }) {
  return (
    <article className="task-card">
      <div className="task-card-top">
        <span className={`badge ${task.priority}`}>{task.priority}</span>
        <button className="icon-button" onClick={() => deleteTask(task.id)}>
          <Trash2 size={16} />
        </button>
      </div>
      <h4>{task.title}</h4>
      <p>{task.description || "No description provided."}</p>
      <select value={task.status} onChange={(e) => updateTaskStatus(task, e.target.value)}>
        {statusOptions.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
    </article>
  );
}

function TasksPage({ tasks, updateTaskStatus, deleteTask }) {
  return (
    <section className="page-card">
      <h3>All Tasks</h3>
      <div className="table">
        <div className="table-row table-head">
          <span>Title</span><span>Description</span><span>Priority</span><span>Status</span><span>Action</span>
        </div>
        {tasks.map((task) => (
          <div className="table-row" key={task.id}>
            <span>{task.title}</span>
            <span>{task.description || "No description"}</span>
            <span className={`badge ${task.priority}`}>{task.priority}</span>
            <select value={task.status} onChange={(e) => updateTaskStatus(task, e.target.value)}>
              {statusOptions.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <button className="delete-btn" onClick={() => deleteTask(task.id)}>Delete</button>
          </div>
        ))}
      </div>
    </section>
  );
}

function PipelinePage() {
  return (
    <section className="grid-two">
      <InfoCard icon={<GitBranch />} title="CI/CD Pipeline" value="GitHub Actions" detail="Build, test, scan and deploy workflow prepared for automation." />
      <InfoCard icon={<Layers3 />} title="Docker Build" value="Ready" detail="Backend and frontend images are built through Docker Compose." />
      <InfoCard icon={<ShieldCheck />} title="Security Scanning" value="Planned" detail="Trivy, Bandit and secret scanning will be added to the pipeline." />
      <InfoCard icon={<CheckCircle2 />} title="Deployment Status" value="Local Running" detail="Application currently runs through Nginx reverse proxy on localhost:8080." />
    </section>
  );
}

function MonitoringPage({ health, stats }) {
  return (
    <section className="grid-two">
      <InfoCard icon={<Activity />} title="API Health" value={health?.status || "checking"} detail="Flask health endpoint validates backend availability." />
      <InfoCard icon={<Database />} title="PostgreSQL" value={health?.database || "checking"} detail="Database health is checked from the Flask backend." />
      <InfoCard icon={<Server />} title="Redis" value={health?.redis || "checking"} detail="Redis is available for caching and fast temporary data." />
      <InfoCard icon={<CheckCircle2 />} title="Tracked Tasks" value={stats.total} detail="Live task records are stored in PostgreSQL." />
    </section>
  );
}

function InfrastructurePage() {
  return (
    <section className="grid-two">
      <InfoCard icon={<Server />} title="Nginx" value="Reverse Proxy" detail="Single entry point routing frontend, API and health traffic." />
      <InfoCard icon={<Layers3 />} title="Docker Services" value="5 Containers" detail="frontend, web, db, redis and nginx run on one Docker network." />
      <InfoCard icon={<Database />} title="Persistent Storage" value="Postgres Volume" detail="Task data survives container restarts through Docker volumes." />
      <InfoCard icon={<GitBranch />} title="Architecture" value="React → Nginx → Flask → PostgreSQL/Redis" detail="Full-stack cloud-native architecture ready for CI/CD and AWS deployment." />
    </section>
  );
}

function InfoCard({ icon, title, value, detail }) {
  return (
    <div className="info-card">
      <div className="info-icon">{icon}</div>
      <h3>{title}</h3>
      <strong>{value}</strong>
      <p>{detail}</p>
    </div>
  );
}
