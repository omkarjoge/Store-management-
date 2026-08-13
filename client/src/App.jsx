import { useEffect, useMemo, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, Link } from 'react-router-dom'
import axios from 'axios'
import './App.css'

const API_BASE = 'http://localhost:5000/api'

const api = axios.create({
  baseURL: API_BASE,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

function App() {
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      setAuthLoading(false)
      return
    }

    api
      .get('/me')
      .then((response) => {
        setUser(response.data.user)
      })
      .catch(() => {
        localStorage.removeItem('token')
      })
      .finally(() => setAuthLoading(false))
  }, [])

  const handleLogin = (userData, token) => {
    localStorage.setItem('token', token)
    setUser(userData)
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    setUser(null)
  }

  if (authLoading) {
    return <div className="page-shell"><p>Loading session...</p></div>
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={
            user ? (
              <Navigate to={getDashboardPath(user.role)} replace />
            ) : (
              <LoginPage onLogin={handleLogin} />
            )
          }
        />
        <Route path="/register" element={user ? <Navigate to={getDashboardPath(user.role)} replace /> : <RegisterPage onLogin={handleLogin} />} />
        <Route path="/admin" element={user && user.role === 'admin' ? <AdminDashboard user={user} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
        <Route path="/user" element={user && user.role === 'user' ? <NormalUserDashboard user={user} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
        <Route path="/store-owner" element={user && user.role === 'store_owner' ? <StoreOwnerDashboard user={user} onLogout={handleLogout} /> : <Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

function getDashboardPath(role) {
  if (role === 'admin') return '/admin'
  if (role === 'user') return '/user'
  return '/store-owner'
}

function LoginPage({ onLogin }) {
  const [form, setForm] = useState({ email: 'admin@storehub.com', password: 'Admin@123' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')

    try {
      const response = await api.post('/auth/login', form)
      onLogin(response.data.user, response.data.token)
    } catch (submitError) {
      setError(submitError.response?.data?.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-shell auth-shell">
      <div className="auth-card">
        <h1>Store Rating Portal</h1>
        <p className="subtitle">Single sign-on for admin, users, and store owners</p>
        <form onSubmit={handleSubmit} className="stack-form">
          <label>
            Email
            <input type="email" name="email" value={form.email} onChange={handleChange} required />
          </label>
          <label>
            Password
            <input type="password" name="password" value={form.password} onChange={handleChange} required />
          </label>
          {error && <p className="error-text">{error}</p>}
          <button type="submit" disabled={loading}>{loading ? 'Signing in...' : 'Login'}</button>
        </form>
        <p className="helper-text">
          New user? <Link to="/register">Create account</Link>
        </p>
        <div className="demo-box">
          <strong>Demo credentials</strong>
          <p>Admin: admin@storehub.com / Admin@123</p>
          <p>User: alice@example.com / Alice@123</p>
          <p>Store owner: owner@example.com / Owner@123</p>
        </div>
      </div>
    </div>
  )
}

function RegisterPage({ onLogin }) {
  const [form, setForm] = useState({ name: '', email: '', address: '', password: '' })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setSuccess('')

    if (form.name.length < 20 || form.name.length > 60) {
      setError('Name must be between 20 and 60 characters.')
      return
    }
    if (form.address.length > 400) {
      setError('Address must not exceed 400 characters.')
      return
    }
    if (!/^(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{8,16}$/.test(form.password)) {
      setError('Password must be 8-16 characters and contain uppercase and special character.')
      return
    }

    setLoading(true)

    try {
      const response = await api.post('/auth/register', form)
      setSuccess('Registration successful. Redirecting...')
      onLogin(response.data.user, response.data.token)
    } catch (submitError) {
      setError(submitError.response?.data?.message || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-shell auth-shell">
      <div className="auth-card wide-card">
        <h1>Sign up as a normal user</h1>
        <p className="subtitle">Create an account to rate stores</p>
        <form onSubmit={handleSubmit} className="stack-form">
          <label>
            Name
            <input type="text" name="name" value={form.name} onChange={handleChange} required minLength="20" maxLength="60" />
          </label>
          <label>
            Email
            <input type="email" name="email" value={form.email} onChange={handleChange} required />
          </label>
          <label>
            Address
            <textarea name="address" value={form.address} onChange={handleChange} rows="3" maxLength="400" required />
          </label>
          <label>
            Password
            <input type="password" name="password" value={form.password} onChange={handleChange} required minLength="8" maxLength="16" />
          </label>
          {error && <p className="error-text">{error}</p>}
          {success && <p className="success-text">{success}</p>}
          <button type="submit" disabled={loading}>{loading ? 'Creating account...' : 'Register'}</button>
        </form>
        <p className="helper-text"><Link to="/">Back to login</Link></p>
      </div>
    </div>
  )
}

function AdminDashboard({ user, onLogout }) {
  const [stats, setStats] = useState({ totalUsers: 0, totalStores: 0, totalRatings: 0 })
  const [users, setUsers] = useState([])
  const [stores, setStores] = useState([])
  const [filters, setFilters] = useState({ name: '', email: '', address: '', role: '' })
  const [error, setError] = useState('')
  const [userForm, setUserForm] = useState({ name: '', email: '', address: '', password: '', role: 'user' })
  const [storeForm, setStoreForm] = useState({ name: '', email: '', address: '' })

  const loadDashboard = async () => {
    try {
      const response = await api.get('/dashboard/admin')
      setStats(response.data.stats)
      setUsers(response.data.users)
      setStores(response.data.stores)
    } catch (loadError) {
      setError(loadError.response?.data?.message || 'Unable to load dashboard.')
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  const filteredUsers = useMemo(() => {
    return users.filter((entry) => {
      const matchesName = !filters.name || entry.name.toLowerCase().includes(filters.name.toLowerCase())
      const matchesEmail = !filters.email || entry.email.toLowerCase().includes(filters.email.toLowerCase())
      const matchesAddress = !filters.address || entry.address.toLowerCase().includes(filters.address.toLowerCase())
      const matchesRole = !filters.role || entry.role === filters.role
      return matchesName && matchesEmail && matchesAddress && matchesRole
    })
  }, [users, filters])

  const handleUserSubmit = async (event) => {
    event.preventDefault()
    try {
      await api.post('/users', userForm)
      setUserForm({ name: '', email: '', address: '', password: '', role: 'user' })
      loadDashboard()
    } catch (submitError) {
      setError(submitError.response?.data?.message || 'Unable to create user.')
    }
  }

  const handleStoreSubmit = async (event) => {
    event.preventDefault()
    try {
      await api.post('/stores', storeForm)
      setStoreForm({ name: '', email: '', address: '' })
      loadDashboard()
    } catch (submitError) {
      setError(submitError.response?.data?.message || 'Unable to create store.')
    }
  }

  const sortTable = (field) => {
    const next = users.slice().sort((a, b) => String(a[field]).localeCompare(String(b[field])))
    setUsers(next)
  }

  return (
    <div className="page-shell">
      <nav className="topbar">
        <div>
          <strong>{user.name}</strong>
          <span> ({user.role})</span>
        </div>
        <div className="nav-actions">
          <Link to="/admin">Dashboard</Link>
          <button type="button" onClick={onLogout}>Logout</button>
        </div>
      </nav>

      <section className="stats-grid">
        <div className="stat-card"><span>Total users</span><strong>{stats.totalUsers}</strong></div>
        <div className="stat-card"><span>Total stores</span><strong>{stats.totalStores}</strong></div>
        <div className="stat-card"><span>Submitted ratings</span><strong>{stats.totalRatings}</strong></div>
      </section>

      {error && <p className="error-text">{error}</p>}

      <div className="panel-grid">
        <section className="panel">
          <h2>Add new user</h2>
          <form onSubmit={handleUserSubmit} className="stack-form small-form">
            <input value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} placeholder="Name (20-60 chars)" />
            <input value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} placeholder="Email" type="email" />
            <textarea value={userForm.address} onChange={(e) => setUserForm({ ...userForm, address: e.target.value })} placeholder="Address" rows="2" />
            <input value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} placeholder="Password" type="password" />
            <select value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}>
              <option value="user">Normal User</option>
              <option value="admin">Admin</option>
              <option value="store_owner">Store Owner</option>
            </select>
            <button type="submit">Create user</button>
          </form>
        </section>

        <section className="panel">
          <h2>Add new store</h2>
          <form onSubmit={handleStoreSubmit} className="stack-form small-form">
            <input value={storeForm.name} onChange={(e) => setStoreForm({ ...storeForm, name: e.target.value })} placeholder="Store name" />
            <input value={storeForm.email} onChange={(e) => setStoreForm({ ...storeForm, email: e.target.value })} placeholder="Store email" type="email" />
            <textarea value={storeForm.address} onChange={(e) => setStoreForm({ ...storeForm, address: e.target.value })} placeholder="Store address" rows="2" />
            <button type="submit">Create store</button>
          </form>
        </section>
      </div>

      <section className="panel">
        <h2>Stores</h2>
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Address</th>
              <th>Rating</th>
            </tr>
          </thead>
          <tbody>
            {stores.map((store) => (
              <tr key={store.id}>
                <td>{store.name}</td>
                <td>{store.email}</td>
                <td>{store.address}</td>
                <td>{store.rating ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="panel">
        <h2>Users</h2>
        <div className="filter-row">
          <input value={filters.name} onChange={(e) => setFilters({ ...filters, name: e.target.value })} placeholder="Filter by name" />
          <input value={filters.email} onChange={(e) => setFilters({ ...filters, email: e.target.value })} placeholder="Filter by email" />
          <input value={filters.address} onChange={(e) => setFilters({ ...filters, address: e.target.value })} placeholder="Filter by address" />
          <select value={filters.role} onChange={(e) => setFilters({ ...filters, role: e.target.value })}>
            <option value="">All roles</option>
            <option value="admin">Admin</option>
            <option value="user">User</option>
            <option value="store_owner">Store Owner</option>
          </select>
        </div>
        <table>
          <thead>
            <tr>
              <th onClick={() => sortTable('name')} className="sortable">Name</th>
              <th onClick={() => sortTable('email')} className="sortable">Email</th>
              <th onClick={() => sortTable('address')} className="sortable">Address</th>
              <th onClick={() => sortTable('role')} className="sortable">Role</th>
              <th>Store rating</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((entry) => (
              <tr key={entry.id}>
                <td>{entry.name}</td>
                <td>{entry.email}</td>
                <td>{entry.address}</td>
                <td>{entry.role}</td>
                <td>{entry.storeRating ?? 'N/A'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <PasswordUpdater user={user} />
    </div>
  )
}

function NormalUserDashboard({ user, onLogout }) {
  const [stores, setStores] = useState([])
  const [nameFilter, setNameFilter] = useState('')
  const [addressFilter, setAddressFilter] = useState('')
  const [error, setError] = useState('')
  const [selectedRating, setSelectedRating] = useState({})

  const loadStores = async () => {
    try {
      const response = await api.get('/stores', { params: { name: nameFilter, address: addressFilter } })
      setStores(response.data.stores)
    } catch (loadError) {
      setError(loadError.response?.data?.message || 'Unable to load stores')
    }
  }

  useEffect(() => {
    loadStores()
  }, [nameFilter, addressFilter])

  const submitRating = async (storeId, score) => {
    try {
      await api.post('/ratings', { storeId, score })
      loadStores()
    } catch (submitError) {
      setError(submitError.response?.data?.message || 'Could not submit rating.')
    }
  }

  return (
    <div className="page-shell">
      <nav className="topbar">
        <div><strong>{user.name}</strong> <span> (Normal user)</span></div>
        <div className="nav-actions">
          <Link to="/user">Stores</Link>
          <button type="button" onClick={onLogout}>Logout</button>
        </div>
      </nav>

      {error && <p className="error-text">{error}</p>}

      <section className="panel">
        <h2>Registered stores</h2>
        <div className="filter-row">
          <input value={nameFilter} onChange={(e) => setNameFilter(e.target.value)} placeholder="Filter by store name" />
          <input value={addressFilter} onChange={(e) => setAddressFilter(e.target.value)} placeholder="Filter by address" />
        </div>

        <table>
          <thead>
            <tr>
              <th>Store</th>
              <th>Address</th>
              <th>Overall rating</th>
              <th>Your rating</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {stores.map((store) => (
              <tr key={store.id}>
                <td>{store.name}</td>
                <td>{store.address}</td>
                <td>{store.rating || 0}</td>
                <td>{store.userRating ?? 'Not rated yet'}</td>
                <td>
                  <div className="rating-action">
                    <select value={selectedRating[store.id] ?? store.userRating ?? 1} onChange={(e) => setSelectedRating({ ...selectedRating, [store.id]: Number(e.target.value) })}>
                      {[1, 2, 3, 4, 5].map((score) => (
                        <option key={score} value={score}>{score}</option>
                      ))}
                    </select>
                    <button type="button" onClick={() => submitRating(store.id, selectedRating[store.id] ?? store.userRating ?? 1)}>
                      {store.userRating ? 'Update' : 'Submit'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <PasswordUpdater user={user} />
    </div>
  )
}

function StoreOwnerDashboard({ user, onLogout }) {
  const [dashboard, setDashboard] = useState({ store: null, averageRating: 0, ratings: [] })

  useEffect(() => {
    api
      .get('/dashboard/store-owner')
      .then((response) => setDashboard(response.data))
      .catch((error) => console.error(error))
  }, [])

  return (
    <div className="page-shell">
      <nav className="topbar">
        <div><strong>{user.name}</strong> <span> (Store owner)</span></div>
        <div className="nav-actions">
          <Link to="/store-owner">Dashboard</Link>
          <button type="button" onClick={onLogout}>Logout</button>
        </div>
      </nav>

      <section className="stats-grid">
        <div className="stat-card"><span>Store</span><strong>{dashboard.store?.name || 'N/A'}</strong></div>
        <div className="stat-card"><span>Average rating</span><strong>{dashboard.averageRating || 0}</strong></div>
        <div className="stat-card"><span>Total ratings</span><strong>{dashboard.ratings.length}</strong></div>
      </section>

      <section className="panel">
        <h2>Submitted ratings</h2>
        <table>
          <thead>
            <tr>
              <th>User</th>
              <th>Email</th>
              <th>Score</th>
            </tr>
          </thead>
          <tbody>
            {dashboard.ratings.map((entry) => (
              <tr key={entry.id}>
                <td>{entry.user}</td>
                <td>{entry.email}</td>
                <td>{entry.score}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <PasswordUpdater user={user} />
    </div>
  )
}

function PasswordUpdater({ user }) {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '' })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()
    try {
      await api.put(`/users/${user.id}/password`, form)
      setMessage('Password updated successfully.')
      setError('')
      setForm({ currentPassword: '', newPassword: '' })
    } catch (submitError) {
      setError(submitError.response?.data?.message || 'Password update failed.')
      setMessage('')
    }
  }

  return (
    <section className="panel">
      <h2>Update password</h2>
      <form onSubmit={handleSubmit} className="stack-form small-form">
        <input type="password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} placeholder="Current password" />
        <input type="password" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} placeholder="New password (8-16 chars with uppercase + special)" />
        {error && <p className="error-text">{error}</p>}
        {message && <p className="success-text">{message}</p>}
        <button type="submit">Update password</button>
      </form>
    </section>
  )
}

export default App
