import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import TaskCard from '../components/TaskCard';
import Modal from '../components/Modal';

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [allUsers, setAllUsers] = useState([]);
  const [projectForm, setProjectForm] = useState({ name: '', description: '', members: [] });
  const [saving, setSaving] = useState(false);

  const fetchDashboard = async () => {
    try {
      const res = await api.get('/dashboard');
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
    if (user?.role === 'admin') {
      api.get('/auth/users').then(res => setAllUsers(res.data)).catch(() => {});
    }
  }, [user]);

  const handleTaskUpdate = (updated) => {
    setData(prev => ({
      ...prev,
      recentTasks: prev.recentTasks.map(t => t._id === updated._id ? updated : t),
      overdueTasks: prev.overdueTasks.map(t => t._id === updated._id ? updated : t)
    }));
  };

  const handleTaskDelete = (id) => {
    setData(prev => ({
      ...prev,
      recentTasks: prev.recentTasks.filter(t => t._id !== id),
      overdueTasks: prev.overdueTasks.filter(t => t._id !== id),
      stats: { ...prev.stats, total: prev.stats.total - 1 }
    }));
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/projects', projectForm);
      setShowProjectModal(false);
      setProjectForm({ name: '', description: '', members: [] });
      fetchDashboard();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to create project');
    } finally {
      setSaving(false);
    }
  };

  const filteredTasks = data?.recentTasks?.filter(t => {
    if (filter === 'all') return true;
    if (filter === 'overdue') return data.overdueTasks.some(o => o._id === t._id);
    return t.status === filter;
  }) || [];

  if (loading) return <div className="text-sm text-gray-500">Loading dashboard...</div>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">Welcome back, {user?.name}</p>
        </div>
        {user?.role === 'admin' && (
          <button
            onClick={() => setShowProjectModal(true)}
            className="bg-blue-600 text-white text-sm px-4 py-2 rounded hover:bg-blue-700"
          >
            + New Project
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'Total', value: data?.stats?.total, color: 'text-gray-900' },
          { label: 'Todo', value: data?.stats?.todo, color: 'text-gray-600' },
          { label: 'In Progress', value: data?.stats?.inProgress, color: 'text-blue-600' },
          { label: 'Done', value: data?.stats?.done, color: 'text-green-600' },
          { label: 'Overdue', value: data?.stats?.overdue, color: 'text-red-600' },
        ].map(stat => (
          <div key={stat.label} className="bg-white border border-gray-200 rounded-lg p-4 text-center">
            <div className={`text-2xl font-bold ${stat.color}`}>{stat.value ?? 0}</div>
            <div className="text-xs text-gray-500 mt-0.5">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Projects */}
      {data?.projects?.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-gray-700 mb-2">Projects</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {data.projects.map(project => (
              <Link
                key={project._id}
                to={`/projects/${project._id}`}
                className="bg-white border border-gray-200 rounded-lg p-4 hover:border-blue-300 hover:shadow-sm transition-all"
              >
                <div className="text-sm font-medium text-gray-900">{project.name}</div>
                {project.description && (
                  <div className="text-xs text-gray-500 mt-0.5 line-clamp-1">{project.description}</div>
                )}
                <div className="text-xs text-gray-400 mt-2">
                  {project.members?.length || 0} member{project.members?.length !== 1 ? 's' : ''}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Tasks */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-gray-700">Tasks</h2>
          <div className="flex gap-1">
            {['all', 'todo', 'in-progress', 'done', 'overdue'].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`text-xs px-2.5 py-1 rounded ${
                  filter === f
                    ? 'bg-blue-600 text-white'
                    : 'bg-white border border-gray-200 text-gray-600 hover:border-gray-300'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="text-sm text-gray-400 text-center py-12 bg-white border border-gray-200 rounded-lg">
            No tasks found
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredTasks.map(task => (
              <TaskCard
                key={task._id}
                task={task}
                onUpdate={handleTaskUpdate}
                onDelete={handleTaskDelete}
                isAdmin={user?.role === 'admin'}
              />
            ))}
          </div>
        )}
      </div>

      {/* Overdue section */}
      {data?.overdueTasks?.length > 0 && filter === 'all' && (
        <div>
          <h2 className="text-sm font-semibold text-red-600 mb-2">⚠ Overdue Tasks</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {data.overdueTasks.map(task => (
              <TaskCard
                key={task._id}
                task={task}
                onUpdate={handleTaskUpdate}
                onDelete={handleTaskDelete}
                isAdmin={user?.role === 'admin'}
              />
            ))}
          </div>
        </div>
      )}

      {/* Create Project Modal */}
      {showProjectModal && (
        <Modal title="New Project" onClose={() => setShowProjectModal(false)}>
          <form onSubmit={handleCreateProject} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Project Name *</label>
              <input
                type="text"
                required
                value={projectForm.name}
                onChange={e => setProjectForm({ ...projectForm, name: e.target.value })}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                rows={2}
                value={projectForm.description}
                onChange={e => setProjectForm({ ...projectForm, description: e.target.value })}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            {allUsers.filter(u => u._id !== user?._id).length > 0 && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Add Members</label>
                <div className="border border-gray-200 rounded max-h-32 overflow-y-auto">
                  {allUsers.filter(u => u._id !== user?._id).map(u => (
                    <label key={u._id} className="flex items-center gap-2 px-3 py-2 hover:bg-gray-50 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={projectForm.members.includes(u._id)}
                        onChange={e => {
                          const members = e.target.checked
                            ? [...projectForm.members, u._id]
                            : projectForm.members.filter(id => id !== u._id);
                          setProjectForm({ ...projectForm, members });
                        }}
                        className="rounded"
                      />
                      <span className="text-sm text-gray-700">{u.name} <span className="text-gray-400">({u.email})</span></span>
                    </label>
                  ))}
                </div>
              </div>
            )}
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={() => setShowProjectModal(false)} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded hover:bg-gray-50">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50">
                {saving ? 'Creating...' : 'Create Project'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
