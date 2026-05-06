const router = require('express').Router();
const Task = require('../models/Task');
const Project = require('../models/Project');
const { auth, adminOnly } = require('../middleware/auth');

// GET /api/tasks?projectId=&status=&assignedTo=
router.get('/', auth, async (req, res) => {
  try {
    const { projectId, status, assignedTo } = req.query;
    const filter = {};

    if (projectId) filter.project = projectId;
    if (status) filter.status = status;

    // Members only see their own tasks
    if (req.user.role === 'member') {
      filter.assignedTo = req.user._id;
    } else if (assignedTo) {
      filter.assignedTo = assignedTo;
    }

    const tasks = await Task.find(filter)
      .populate('assignedTo', 'name email')
      .populate('project', 'name')
      .populate('createdBy', 'name')
      .sort({ dueDate: 1, createdAt: -1 });

    res.json(tasks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/tasks (admin only)
router.post('/', auth, adminOnly, async (req, res) => {
  try {
    const { title, description, status, priority, dueDate, projectId, assignedTo } = req.body;
    if (!title || !projectId) {
      return res.status(400).json({ message: 'Title and projectId are required' });
    }

    // Verify project ownership
    const project = await Project.findOne({ _id: projectId, owner: req.user._id });
    if (!project) return res.status(403).json({ message: 'Project not found or access denied' });

    const task = await Task.create({
      title, description, status, priority, dueDate,
      project: projectId,
      assignedTo,
      createdBy: req.user._id
    });

    await task.populate('assignedTo', 'name email');
    await task.populate('project', 'name');
    await task.populate('createdBy', 'name');
    res.status(201).json(task);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/tasks/:id
router.get('/:id', auth, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignedTo', 'name email')
      .populate('project', 'name')
      .populate('createdBy', 'name');

    if (!task) return res.status(404).json({ message: 'Task not found' });

    // Members can only view their tasks
    if (req.user.role === 'member' && !task.assignedTo?._id.equals(req.user._id)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(task);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/tasks/:id
router.patch('/:id', auth, async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });

    if (req.user.role === 'member') {
      // Members can only update status of their own tasks
      if (!task.assignedTo?.equals(req.user._id)) {
        return res.status(403).json({ message: 'Access denied' });
      }
      const { status } = req.body;
      if (!status) return res.status(400).json({ message: 'Members can only update status' });
      task.status = status;
    } else {
      // Admin can update all fields
      const { title, description, status, priority, dueDate, assignedTo } = req.body;
      if (title) task.title = title;
      if (description !== undefined) task.description = description;
      if (status) task.status = status;
      if (priority) task.priority = priority;
      if (dueDate !== undefined) task.dueDate = dueDate;
      if (assignedTo !== undefined) task.assignedTo = assignedTo;
    }

    await task.save();
    await task.populate('assignedTo', 'name email');
    await task.populate('project', 'name');
    res.json(task);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/tasks/:id (admin only)
router.delete('/:id', auth, adminOnly, async (req, res) => {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json({ message: 'Task deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
