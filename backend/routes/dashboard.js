const router = require('express').Router();
const Task = require('../models/Task');
const Project = require('../models/Project');
const { auth } = require('../middleware/auth');

// GET /api/dashboard
router.get('/', auth, async (req, res) => {
  try {
    const now = new Date();
    const taskFilter = req.user.role === 'member' ? { assignedTo: req.user._id } : {};

    const [allTasks, projects] = await Promise.all([
      Task.find(taskFilter)
        .populate('assignedTo', 'name email')
        .populate('project', 'name')
        .populate('createdBy', 'name')
        .sort({ dueDate: 1 }),
      req.user.role === 'admin'
        ? Project.find({ owner: req.user._id }).populate('members', 'name email')
        : Project.find({ members: req.user._id })
    ]);

    const todo = allTasks.filter(t => t.status === 'todo');
    const inProgress = allTasks.filter(t => t.status === 'in-progress');
    const done = allTasks.filter(t => t.status === 'done');
    const overdue = allTasks.filter(t => t.dueDate && new Date(t.dueDate) < now && t.status !== 'done');

    res.json({
      stats: {
        total: allTasks.length,
        todo: todo.length,
        inProgress: inProgress.length,
        done: done.length,
        overdue: overdue.length
      },
      recentTasks: allTasks.slice(0, 10),
      overdueTasks: overdue,
      projects
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
