import { WorkItem } from '../models/WorkItem.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  escapeRegex,
  isValidObjectId,
  validateNoteInput,
  validateWorkItemInput,
  WORK_ITEM_PRIORITIES,
  WORK_ITEM_STATUSES,
  WORK_ITEM_TYPES,
} from '../utils/validators.js';

const PRIORITY_WEIGHT = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

/**
 * Applies a status transition and keeps resolvedAt synchronized.
 */
function applyStatusTransition(workItem, nextStatus) {
  workItem.status = nextStatus;
  if (nextStatus === 'resolved') {
    workItem.resolvedAt = workItem.resolvedAt || new Date();
  } else {
    workItem.resolvedAt = null;
  }
}

/**
 * Verifies the user is either the item creator or a team lead.
 */
function ensureCanModifyItem(workItem, user) {
  const creatorId = workItem.createdBy?._id || workItem.createdBy;
  const isOwner = String(creatorId) === String(user._id);
  const isLead = user.role === 'lead';
  if (!isOwner && !isLead) {
    throw new AppError('Only the item creator or a team lead can modify or delete this item.', 403);
  }
}

/**
 * Loads a WorkItem by ID after validating the ObjectId format.
 */
async function findWorkItemOrThrow(id) {
  if (!isValidObjectId(id)) {
    throw new AppError('Invalid work item ID format.', 400);
  }
  const workItem = await WorkItem.findById(id).populate('createdBy', 'name email role');
  if (!workItem) {
    throw new AppError('Work item not found.', 404);
  }
  return workItem;
}

/**
 * GET /api/work-items
 * Lists work items with filtering, search, sorting, pagination, and KPI counts.
 */
export const listWorkItems = asyncHandler(async (req, res) => {
  const { type, status, priority, search, sort = 'newest' } = req.query;
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));

  const filter = {};
  if (type && type !== 'all') {
    if (!WORK_ITEM_TYPES.includes(type)) {
      throw new AppError(`Invalid type filter. Allowed: ${WORK_ITEM_TYPES.join(', ')}.`, 400);
    }
    filter.type = type;
  }

  if (status && status !== 'all') {
    if (!WORK_ITEM_STATUSES.includes(status)) {
      throw new AppError(`Invalid status filter. Allowed: ${WORK_ITEM_STATUSES.join(', ')}.`, 400);
    }
    filter.status = status;
  }

  if (priority && priority !== 'all') {
    if (!WORK_ITEM_PRIORITIES.includes(priority)) {
      throw new AppError(`Invalid priority filter. Allowed: ${WORK_ITEM_PRIORITIES.join(', ')}.`, 400);
    }
    filter.priority = priority;
  }

  if (typeof search === 'string' && search.trim()) {
    const safeRegex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [
      { title: safeRegex },
      { description: safeRegex },
      { serviceName: safeRegex },
      { assigneeName: safeRegex },
    ];
  }

  const [totalFiltered, summaryAgg] = await Promise.all([
    WorkItem.countDocuments(filter),
    WorkItem.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          open: { $sum: { $cond: [{ $eq: ['$status', 'open'] }, 1, 0] } },
          inProgress: { $sum: { $cond: [{ $eq: ['$status', 'in_progress'] }, 1, 0] } },
          resolved: { $sum: { $cond: [{ $eq: ['$status', 'resolved'] }, 1, 0] } },
          incidents: { $sum: { $cond: [{ $eq: ['$type', 'incident'] }, 1, 0] } },
          tasks: { $sum: { $cond: [{ $eq: ['$type', 'task'] }, 1, 0] } },
          criticalActive: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$priority', 'critical'] },
                    { $ne: ['$status', 'resolved'] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]),
  ]);

  let items;
  if (sort === 'priority') {
    const matched = await WorkItem.find(filter)
      .populate('createdBy', 'name email role')
      .lean();
    matched.sort((a, b) => {
      const diff = (PRIORITY_WEIGHT[b.priority] || 0) - (PRIORITY_WEIGHT[a.priority] || 0);
      return diff !== 0 ? diff : new Date(b.createdAt) - new Date(a.createdAt);
    });
    const start = (page - 1) * limit;
    items = matched.slice(start, start + limit);
  } else {
    const sortOrder = sort === 'oldest' ? { createdAt: 1 } : { createdAt: -1 };
    items = await WorkItem.find(filter)
      .populate('createdBy', 'name email role')
      .sort(sortOrder)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();
  }

  const summary = summaryAgg[0] || {
    total: 0,
    open: 0,
    inProgress: 0,
    resolved: 0,
    incidents: 0,
    tasks: 0,
    criticalActive: 0,
  };
  delete summary._id;

  res.status(200).json({
    success: true,
    data: {
      items,
      summary,
      pagination: {
        page,
        limit,
        total: totalFiltered,
        totalPages: Math.max(1, Math.ceil(totalFiltered / limit)),
      },
    },
  });
});

/**
 * GET /api/work-items/:id
 * Returns a single work item with full details and notes.
 */
export const getWorkItemById = asyncHandler(async (req, res) => {
  const workItem = await findWorkItemOrThrow(req.params.id);
  res.status(200).json({
    success: true,
    data: { item: workItem },
  });
});

/**
 * POST /api/work-items
 * Creates a new task or incident.
 */
export const createWorkItem = asyncHandler(async (req, res) => {
  const payload = validateWorkItemInput(req.body, { isUpdate: false });
  const initialStatus = payload.status || 'open';

  const created = await WorkItem.create({
    ...payload,
    status: initialStatus,
    resolvedAt: initialStatus === 'resolved' ? new Date() : null,
    createdBy: req.user._id,
    notes: [
      {
        author: req.user._id,
        authorName: req.user.name,
        message: `Created ${payload.type || 'task'} with ${payload.priority || 'medium'} priority.`,
      },
    ],
  });

  const populated = await WorkItem.findById(created._id).populate('createdBy', 'name email role');

  res.status(201).json({
    success: true,
    message: 'Work item created successfully.',
    data: { item: populated },
  });
});

/**
 * PUT /api/work-items/:id
 * Updates fields of an existing work item (creator or team lead only).
 */
export const updateWorkItem = asyncHandler(async (req, res) => {
  const workItem = await findWorkItemOrThrow(req.params.id);
  ensureCanModifyItem(workItem, req.user);

  const updates = validateWorkItemInput(req.body, { isUpdate: true });
  const nextStatus = updates.status;
  delete updates.status;

  Object.assign(workItem, updates);
  if (nextStatus && nextStatus !== workItem.status) {
    applyStatusTransition(workItem, nextStatus);
    workItem.notes.push({
      author: req.user._id,
      authorName: req.user.name,
      message: `Updated status to "${nextStatus.replace('_', ' ')}".`,
    });
  }

  await workItem.save();
  await workItem.populate('createdBy', 'name email role');

  res.status(200).json({
    success: true,
    message: 'Work item updated successfully.',
    data: { item: workItem },
  });
});

/**
 * PATCH /api/work-items/:id/status
 * Transitions workflow status and records an audit note.
 */
export const updateWorkItemStatus = asyncHandler(async (req, res) => {
  const { status } = req.body || {};
  if (!WORK_ITEM_STATUSES.includes(status)) {
    throw new AppError(`Status must be one of: ${WORK_ITEM_STATUSES.join(', ')}.`, 400, {
      status: 'Invalid workflow status.',
    });
  }

  const workItem = await findWorkItemOrThrow(req.params.id);
  const previousStatus = workItem.status;

  if (previousStatus !== status) {
    applyStatusTransition(workItem, status);
    workItem.notes.push({
      author: req.user._id,
      authorName: req.user.name,
      message: `Changed status from "${previousStatus.replace('_', ' ')}" to "${status.replace('_', ' ')}".`,
    });
    await workItem.save();
  }

  res.status(200).json({
    success: true,
    message: 'Status updated successfully.',
    data: { item: workItem },
  });
});

/**
 * POST /api/work-items/:id/notes
 * Appends an operational or resolution note to a work item.
 */
export const addWorkItemNote = asyncHandler(async (req, res) => {
  const { message } = validateNoteInput(req.body);
  const workItem = await findWorkItemOrThrow(req.params.id);

  workItem.notes.push({
    author: req.user._id,
    authorName: req.user.name,
    message,
  });

  await workItem.save();

  res.status(201).json({
    success: true,
    message: 'Note added successfully.',
    data: { item: workItem },
  });
});

/**
 * DELETE /api/work-items/:id
 * Deletes a work item (creator or team lead only).
 */
export const deleteWorkItem = asyncHandler(async (req, res) => {
  const workItem = await findWorkItemOrThrow(req.params.id);
  ensureCanModifyItem(workItem, req.user);

  await workItem.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Work item deleted successfully.',
  });
});
