import mongoose from 'mongoose';

const noteSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    authorName: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: [true, 'Note message is required.'],
      trim: true,
      minlength: [2, 'Note must be at least 2 characters.'],
      maxlength: [1000, 'Note cannot exceed 1000 characters.'],
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

const workItemSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required.'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters.'],
      maxlength: [120, 'Title cannot exceed 120 characters.'],
    },
    description: {
      type: String,
      required: [true, 'Description is required.'],
      trim: true,
      minlength: [5, 'Description must be at least 5 characters.'],
      maxlength: [2000, 'Description cannot exceed 2000 characters.'],
    },
    type: {
      type: String,
      enum: ['task', 'incident'],
      default: 'task',
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
    },
    status: {
      type: String,
      enum: ['open', 'in_progress', 'resolved'],
      default: 'open',
    },
    serviceName: {
      type: String,
      trim: true,
      default: 'Core Platform',
      maxlength: [80, 'Service name cannot exceed 80 characters.'],
    },
    assigneeName: {
      type: String,
      trim: true,
      default: 'Unassigned',
      maxlength: [80, 'Assignee name cannot exceed 80 characters.'],
    },
    dueDate: {
      type: Date,
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    notes: {
      type: [noteSchema],
      default: [],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

workItemSchema.index({ status: 1, priority: 1, type: 1 });
workItemSchema.index({ createdAt: -1 });

export const WorkItem = mongoose.model('WorkItem', workItemSchema);
