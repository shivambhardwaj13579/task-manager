import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import TaskCard from '../components/TaskCard';
import Modal from '../components/Modal';

export default function ProjectView() {
  const { id } = useParams();
  const { user } = useAuth();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [taskForm, setTaskForm] = useState({
    title: '', description: '', status: 'todo',
    priority: 'medium', dueDate: '', assignedTo: ''
  });
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    try {
      const [projRes, taskRes] = await Promise.all([
        api.get(`/projects/${id}`),
        api.get(`/tasks?projectId=${id}`)
      ]);
      setProject(projRes.data);
      setTasks(taskRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    if (user?.role === 'admin') {
      api.get('/auth/users').then(res => setAllUsers(res.data)).catch(() => {});
    }
  }, [id]);

  const openCreateTask = () => {
    setEditTask(null);
    setTaskForm({ title: '', description: '', status: 'todo', priority: 'medium', dueDate: '', assignedTo: '' });
    setShowTaskModal(true);
  };

  const openEditTask = (task) => {
    setEditTask(task);
    setTaskForm({
      title: task.title,
      description: task.description || '',
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate ? task.dueDate.split('T')[0] : '',
      assignedTo: task.assignedTo?._id || ''
    });
    setShowTaskModal(true);
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...taskForm, projectId: id };
      if (!payload.assignedTo) delete payload.assignedTo;
      if (!payload.dueDate) delete payload.dueDate;

      if (editTask) {
        const res = await api.patch(`/tasks/${editTask._id}`, payload);
        setTasks(prev => prev.map(t => t._id === editTask._id ? res.data : t));
      } else {
        const res = await api.post('/tasks', payload);
        setTasks(prev => [res.data, ...prev]);
      }
      setShowTaskModal(false);
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to save task');
    } finally {
      setSaving(false);
    }
  };

  const handleTaskUpdate = (updated) => {
    setTasks(prev => prev.map(t => t._id === updated._id ? updated : t));
  };

  const handleTaskDelete = (id) => {
    setTasks(prev => prev.filter(t => t._id !== id));
  };

  const filteredTasks = tasks.filter(t => filter === 'all' ? true : t.status === filter);

  const members = project ? [project.owner, ...project.members.filter(m => m._id !== project.owner._id)] : [];

  if (loading) return <div className="text-sm text-gray-500">Loading project...</div>;
  if (!project) return <div className="text-sm text-red-500">Project not found</div>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link to="/" className="text-xs text-gray-400 hover:text-gray-600">← Dashboard</Link>
        <div className="flex items-start justify-between mt-1">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">{project.name}</h1>
            {project.description && (
              <p className="text-sm text-gray-500 mt-0.5">{project.description}</p>
            )}
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <span className="text-xs text-gray-400">Owner: {project.owner.name}</span>
              {project.members.map(m => (
                <span key={m._id} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">
                  {m.name}
                </span>
              ))}
            </div>
          </div>
          {user?.role === 'admin' && (
            <button
              onClick={openCreateTask}
              className="bg-blue-600 text-white text-sm px-4 py-2 rounded hover:bg-blue-700 shrink-0"
            >
              + Add Task
            </button>
          )}
        </div>
      </div>

      {/* Task filters */}
      <div className="flex items-center justify-between">
        <div className="flex gap-1">
          {['all', 'todo', 'in-progress', 'done'].map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`text-xs px-2.5 py-1 rounded ${
                filter === f
                  ? 'bg-blue-600 text-white'
                  : 'bg-white border border-gray-200 text-gray-600 hover:border-gray-300'
              }`}
            >
              {f} ({tasks.filter(t => f === 'all' ? true : t.status === f).length})
            </button>
          ))}
        </div>
      </div>

      {/* Tasks grid */}
      {filteredTasks.length === 0 ? (
        <div className="text-sm text-gray-400 text-center py-16 bg-white border border-gray-200 rounded-lg">
          No tasks yet. {user?.role === 'admin' && 'Click "+ Add Task" to create one.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredTasks.map(task => (
            <div key={task._id} className="relative group">
              <TaskCard
                task={task}
                onUpdate={handleTaskUpdate}
                onDelete={handleTaskDelete}
                isAdmin={user?.role === 'admin'}
              />
              {user?.role === 'admin' && (
                <button
                  onClick={() => openEditTask(task)}
                  className="absolute top-2 right-6 text-xs text-gray-300 hover:text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  ✎
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Task Modal */}
      {showTaskModal && (
        <Modal title={editTask ? 'Edit Task' : 'New Task'} onClose={() => setShowTaskModal(false)}>
          <form onSubmit={handleSaveTask} className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
              <input
                type="text"
                required
                value={taskForm.title}
                onChange={e => setTaskForm({ ...taskForm, title: e.target.value })}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                rows={2}
                value={taskForm.description}
                onChange={e => setTaskForm({ ...taskForm, description: e.target.value })}
                className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select
                  value={taskForm.status}
                  onChange={e => setTaskForm({ ...taskForm, status: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none"
                >
                  <option value="todo">Todo</option>
                  <option value="in-progress">In Progress</option>
                  <option value="done">Done</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
                <select
                  value={taskForm.priority}
                  onChange={e => setTaskForm({ ...taskForm, priority: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                <input
                  type="date"
                  value={taskForm.dueDate}
                  onChange={e => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Assign To</label>
                <select
                  value={taskForm.assignedTo}
                  onChange={e => setTaskForm({ ...taskForm, assignedTo: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none"
                >
                  <option value="">Unassigned</option>
                  {(allUsers.length > 0 ? allUsers : members).map(u => (
                    <option key={u._id} value={u._id}>{u.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <button type="button" onClick={() => setShowTaskModal(false)} className="px-4 py-2 text-sm text-gray-600 border border-gray-200 rounded hover:bg-gray-50">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="px-4 py-2 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50">
                {saving ? 'Saving...' : editTask ? 'Update Task' : 'Create Task'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
