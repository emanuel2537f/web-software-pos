import React, { useEffect, useState } from 'react'

export default function App() {
  const [tab, setTab] = useState('dashboard')
  const [clients, setClients] = useState([])
  const [projects, setProjects] = useState([])
  const [stats, setStats] = useState({})
  const [editingClient, setEditingClient] = useState(null)
  const [editingProject, setEditingProject] = useState(null)
  const [filter, setFilter] = useState({ status: '', clientId: '' })
  const [search, setSearch] = useState('')
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const [isFullScreen, setIsFullScreen] = useState(true)

  async function load() {
    try {
      const c = await fetch(`/api/clients${search ? `?search=${search}` : ''}`).then(r => r.json())
      let p = await fetch('/api/projects').then(r => r.json())
      if (filter.status) p = p.filter(x => x.status === filter.status)
      if (filter.clientId) p = p.filter(x => x.client_id === parseInt(filter.clientId))
      const s = await fetch('/api/stats').then(r => r.json()).catch(() => ({}))
      setClients(c)
      setProjects(p)
      setStats(s)
    } catch (err) {
      console.error(err)
    }
  }

  useEffect(() => { load() }, [search, filter])

  // Monitor internet connection
  useEffect(() => {
    window.addEventListener('online', () => setIsOnline(true))
    window.addEventListener('offline', () => setIsOnline(false))
    return () => {
      window.removeEventListener('online', () => setIsOnline(true))
      window.removeEventListener('offline', () => setIsOnline(false))
    }
  }, [])

  // Window control actions (calls backend which talks to pywebview)
  async function windowAction(action) {
    try {
      await fetch('/api/window/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      })
      if (action === 'toggle_fullscreen') setIsFullScreen(s => !s)
    } catch (err) {
      console.error('Window action failed', err)
    }
  }

  async function saveClient(data) {
    try {
      if (editingClient?.id) {
        await fetch(`/api/clients/${editingClient.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      } else {
        await fetch('/api/clients', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      }
      setEditingClient(null)
      load()
    } catch (err) {
      console.error(err)
    }
  }

  async function deleteClient(id) {
    if (!confirm('Delete this client?')) return
    try {
      await fetch(`/api/clients/${id}`, { method: 'DELETE' })
      load()
    } catch (err) {
      console.error(err)
    }
  }

  async function saveProject(data) {
    try {
      if (editingProject?.id) {
        await fetch(`/api/projects/${editingProject.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      } else {
        await fetch('/api/projects', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      }
      setEditingProject(null)
      load()
    } catch (err) {
      console.error(err)
    }
  }

  async function deleteProject(id) {
    if (!confirm('Delete this project?')) return
    try {
      await fetch(`/api/projects/${id}`, { method: 'DELETE' })
      load()
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div className="app">
      <div className="app-header">
        <h1>📊 Project Manager</h1>

        <div style={{display: 'flex', alignItems: 'center', gap: '1rem'}}>
          <div className={`internet-status ${isOnline ? 'online' : 'offline'}`}>
            <div className="status-dot"></div>
            <span>{isOnline ? 'Online' : 'Offline'}</span>
          </div>

          <div className="window-controls">
            <button title="Minimize" className="window-btn" onClick={() => windowAction('minimize')}>─</button>
            <button title="Toggle Fullscreen" className="window-btn" onClick={() => windowAction('toggle_fullscreen')}>{isFullScreen ? '🗖' : '🗗'}</button>
            <button title="Close" className="window-btn close" onClick={() => { if (confirm('Close application?')) windowAction('close') }}>✕</button>
          </div>
        </div>
      </div>

      <div className="nav-tabs">
        <button className={tab === 'dashboard' ? 'active' : ''} onClick={() => setTab('dashboard')}>Dashboard</button>
        <button className={tab === 'clients' ? 'active' : ''} onClick={() => setTab('clients')}>Clients</button>
        <button className={tab === 'projects' ? 'active' : ''} onClick={() => setTab('projects')}>Projects</button>
      </div>

      <div className="content">
        {tab === 'dashboard' && <Dashboard stats={stats} clients={clients} projects={projects} />}
        {tab === 'clients' && <Clients clients={clients} onAdd={() => setEditingClient({})} onEdit={setEditingClient} onDelete={deleteClient} search={search} setSearch={setSearch} />}
        {tab === 'projects' && <Projects projects={projects} clients={clients} onAdd={() => setEditingProject({})} onEdit={setEditingProject} onDelete={deleteProject} filter={filter} setFilter={setFilter} />}
      </div>

      {editingClient !== null && <ClientModal data={editingClient} onSave={saveClient} onClose={() => setEditingClient(null)} />}
      {editingProject !== null && <ProjectModal data={editingProject} clients={clients} onSave={saveProject} onClose={() => setEditingProject(null)} />}
    </div>
  )
}

function Dashboard({ stats, clients, projects }) {
  const remaining = (stats.total_invoiced || 0) - (stats.total_paid || 0)
  return (
    <div>
      <h2>Dashboard</h2>
      <div className="stat-grid">
        <div className="stat-card">
          <h3>Total Clients</h3>
          <div className="value">{clients.length}</div>
        </div>
        <div className="stat-card">
          <h3>Total Projects</h3>
          <div className="value">{projects.length}</div>
        </div>
        <div className="stat-card">
          <h3>Active Projects</h3>
          <div className="value">{stats.active_projects || 0}</div>
        </div>
        <div className="stat-card">
          <h3>Invoiced</h3>
          <div className="value">${(stats.total_invoiced || 0).toFixed(2)}</div>
        </div>
        <div className="stat-card">
          <h3>Paid</h3>
          <div className="value">${(stats.total_paid || 0).toFixed(2)}</div>
        </div>
        <div className="stat-card">
          <h3>Remaining</h3>
          <div className="value">${remaining.toFixed(2)}</div>
        </div>
      </div>
    </div>
  )
}

function Clients({ clients, onAdd, onEdit, onDelete, search, setSearch }) {
  return (
    <div>
      <h2>Clients</h2>
      <div className="search-bar">
        <input placeholder="🔍 Search by name/email..." value={search} onChange={e => setSearch(e.target.value)} />
        <button className="btn-primary" onClick={onAdd} style={{ gridColumn: 'auto' }}>+ Add Client</button>
      </div>
      <div className="table-container">
        <table className="table">
          <thead>
            <tr>
              <th>Business</th>
              <th>Contact</th>
              <th>Phone</th>
              <th>Email</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {clients.map(c => (
              <tr key={c.id}>
                <td><strong>{c.business_name}</strong></td>
                <td>{c.contact_name}</td>
                <td>{c.phone}</td>
                <td>{c.email}</td>
                <td>
                  <div className="actions">
                    <button className="btn-edit" onClick={() => onEdit(c)}>Edit</button>
                    <button className="btn-danger" onClick={() => onDelete(c.id)}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Projects({ projects, clients, onAdd, onEdit, onDelete, filter, setFilter }) {
  return (
    <div>
      <h2>Projects</h2>
      <div className="search-bar">
        <select value={filter.status} onChange={e => setFilter({ ...filter, status: e.target.value })}>
          <option value="">All Status</option>
          <option>Pending</option>
          <option>Në punë</option>
          <option>Gati</option>
          <option>Dorëzuar</option>
          <option>Anuluar</option>
        </select>
        <select value={filter.clientId} onChange={e => setFilter({ ...filter, clientId: e.target.value })}>
          <option value="">All Clients</option>
          {clients.map(c => <option key={c.id} value={c.id}>{c.business_name}</option>)}
        </select>
        <button className="btn-primary" onClick={onAdd} style={{ gridColumn: 'auto' }}>+ Add Project</button>
      </div>
      <div className="table-container">
        <table className="table">
          <thead>
            <tr>
              <th>Project</th>
              <th>Client</th>
              <th>Type</th>
              <th>Price</th>
              <th>Status</th>
              <th>Paid</th>
              <th>Remaining</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {projects.map(p => {
              const remaining = (p.total_price || 0) - (p.amount_paid || 0)
              return (
                <tr key={p.id}>
                  <td><strong>{p.name}</strong></td>
                  <td>{(clients.find(c => c.id === p.client_id) || {}).business_name}</td>
                  <td>{p.type}</td>
                  <td>${(p.total_price || 0).toFixed(2)}</td>
                  <td>{p.status}</td>
                  <td>${(p.amount_paid || 0).toFixed(2)}</td>
                  <td>${remaining.toFixed(2)}</td>
                  <td>
                    <div className="actions">
                      <button className="btn-edit" onClick={() => onEdit(p)}>Edit</button>
                      <button className="btn-danger" onClick={() => onDelete(p.id)}>Delete</button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function ClientModal({ data, onSave, onClose }) {
  const [form, setForm] = useState(data)

  function handleSubmit(e) {
    e.preventDefault()
    onSave(form)
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2>{data.id ? 'Edit Client' : 'New Client'}</h2>
        <form onSubmit={handleSubmit}>
          <input required placeholder="Business Name" value={form.business_name || ''} onChange={e => setForm({ ...form, business_name: e.target.value })} />
          <input placeholder="Contact Person" value={form.contact_name || ''} onChange={e => setForm({ ...form, contact_name: e.target.value })} />
          <input placeholder="Phone" value={form.phone || ''} onChange={e => setForm({ ...form, phone: e.target.value })} />
          <input placeholder="Email" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} />
          <input placeholder="Address" value={form.address || ''} onChange={e => setForm({ ...form, address: e.target.value })} />
          <textarea placeholder="Notes" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
          <div className="modal-actions">
            <button type="button" onClick={onClose} style={{ background: '#ddd', color: '#333', gridColumn: 'auto' }}>Cancel</button>
            <button type="submit" className="btn-primary" style={{ gridColumn: 'auto' }}>Save</button>
          </div>
        </form>
      </div>
    </div>
  )
}

function ProjectModal({ data, clients, onSave, onClose }) {
  const [form, setForm] = useState(data)

  function handleSubmit(e) {
    e.preventDefault()
    onSave({ ...form, client_id: parseInt(form.client_id), total_price: parseFloat(form.total_price || 0), amount_paid: parseFloat(form.amount_paid || 0) })
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2>{data.id ? 'Edit Project' : 'New Project'}</h2>
        <form onSubmit={handleSubmit}>
          <input required placeholder="Project Name" value={form.name || ''} onChange={e => setForm({ ...form, name: e.target.value })} />
          <select required value={form.client_id || ''} onChange={e => setForm({ ...form, client_id: e.target.value })}>
            <option value="">Select Client</option>
            {clients.map(c => <option key={c.id} value={c.id}>{c.business_name}</option>)}
          </select>
          <input placeholder="Type (Website, App, etc)" value={form.type || ''} onChange={e => setForm({ ...form, type: e.target.value })} />
          <input type="number" step="0.01" placeholder="Total Price" value={form.total_price || 0} onChange={e => setForm({ ...form, total_price: e.target.value })} />
          <select value={form.status || 'Pending'} onChange={e => setForm({ ...form, status: e.target.value })}>
            <option>Pending</option>
            <option>Në punë</option>
            <option>Gati</option>
            <option>Dorëzuar</option>
            <option>Anuluar</option>
          </select>
          <input type="date" value={form.start_date || ''} onChange={e => setForm({ ...form, start_date: e.target.value })} />
          <input type="date" value={form.end_date || ''} onChange={e => setForm({ ...form, end_date: e.target.value })} />
          <input type="number" step="0.01" placeholder="Amount Paid" value={form.amount_paid || 0} onChange={e => setForm({ ...form, amount_paid: e.target.value })} />
          <select value={form.payment_method || 'Parapagim'} onChange={e => setForm({ ...form, payment_method: e.target.value })}>
            <option>Parapagim</option>
            <option>Këste</option>
            <option>Paguar plot</option>
          </select>
          <textarea placeholder="Notes" value={form.notes || ''} onChange={e => setForm({ ...form, notes: e.target.value })} />
          <div className="modal-actions">
            <button type="button" onClick={onClose} style={{ background: '#ddd', color: '#333', gridColumn: 'auto' }}>Cancel</button>
            <button type="submit" className="btn-primary" style={{ gridColumn: 'auto' }}>Save</button>
          </div>
        </form>
      </div>
    </div>
  )
}
