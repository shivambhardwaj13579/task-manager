import { useState } from 'react';
import api from '../utils/api';

const STATUS_COLORS = {
  'todo': 'bg-gray-100 text-gray-700',
  'in-progress': 'bg-blue-100 text-blue-700',
  'done': 'bg-green-100 text-green-700'
};

const PRIORITY_COLORS = {
  'low': 'bg-slate-100 text-slate-600',
  'medium': 'bg-yellow-100 text-yellow-700',
  'high': 'bg-red-100 text-red-700'
};

export default function TaskCard({ task, onUpdate, onDelete, isAdmin }) {
  const [updating, setUpdating] = useState(false);

  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'done';

  const handleStatusChange = async (newStatus) => {
    setUpdating(true);
    try {
      const res = await api.patch(`/tasks/${task._id}`, { status: newStatus });
      onUpdate(res.data);
    } catch (err) {
      alert(err.response?.data?.message || 'Update failed');
    } finally {
      setUpdating(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${task._id}`);
      onDelete(task._id);
    } catch (err) {
      alert(err.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <div className={`bg-white border rounded-lg p-4 ${isOverdue ? 'border-red-300' : 'border-gray-200'}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-medium text-gray-900 truncate">{task.title}</h3>
          {task.description && (
            <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{task.description}</p>
          )}
        </div>
        {isAdmin && (
          <button onClick={handleDelete} className="text-gray-300 hover:text-red-500 text-xs shrink-0">✕</button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5 mt-2">
        <span className={`px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[task.status]}`}>
          {task.status}
        </span>
        <span className={`px-2 py-0.5 rounded text-xs font-medium ${PRIORITY_COLORS[task.priority]}`}>
          {task.priority}
        </span>
        {isOverdue && (
          <span className="px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-700">overdue</span>
        )}
      </div>

      <div className="mt-2 flex items-center justify-between">
        <div className="text-xs text-gray-500">
          {task.assignedTo && <span>→ {task.assignedTo.name}</span>}
          {task.dueDate && (
            <span className={`ml-2 ${isOverdue ? 'text-red-600' : ''}`}>
              {new Date(task.dueDate).toLocaleDateString()}
            </span>
          )}
          {task.project && <span className="ml-2 text-gray-400">{task.project.name}</span>}
        </div>
        <select
          value={task.status}
          onChange={e => handleStatusChange(e.target.value)}
          disabled={updating}
          className="text-xs border border-gray-200 rounded px-1.5 py-0.5 text-gray-600 focus:outline-none"
        >
          <option value="todo">Todo</option>
          <option value="in-progress">In Progress</option>
          <option value="done">Done</option>
        </select>
      </div>
    </div>
  );
}
