import mongoose from 'mongoose';
import { AppError } from './AppError.js';

export const WORK_ITEM_TYPES = ['task', 'incident'];
export const WORK_ITEM_PRIORITIES = ['low', 'medium', 'high', 'critical'];
export const WORK_ITEM_STATUSES = ['open', 'in_progress', 'resolved'];
export const USER_ROLES = ['engineer', 'lead'];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Checks whether a string is a valid MongoDB ObjectId.
 */
export function isValidObjectId(value) {
  return mongoose.Types.ObjectId.isValid(value);
}

/**
 * Escapes special regex characters in user search strings
 * to prevent invalid regex errors or ReDoS patterns.
 */
export function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Validates registration payload and returns normalized values.
 */
export function validateRegisterInput(body = {}) {
  const errors = {};
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';
  const role = typeof body.role === 'string' ? body.role.trim().toLowerCase() : 'engineer';

  if (name.length < 2 || name.length > 60) {
    errors.name = 'Name must be between 2 and 60 characters.';
  }
  if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Please provide a valid email address.';
  }
  if (password.length < 6 || password.length > 72) {
    errors.password = 'Password must be between 6 and 72 characters.';
  }
  if (!USER_ROLES.includes(role)) {
    errors.role = `Role must be one of: ${USER_ROLES.join(', ')}.`;
  }

  if (Object.keys(errors).length > 0) {
    throw new AppError('Validation failed for registration data.', 400, errors);
  }

  return { name, email, password, role };
}

/**
 * Validates login credentials and returns normalized values.
 */
export function validateLoginInput(body = {}) {
  const errors = {};
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!password) {
    errors.password = 'Password is required.';
  }

  if (Object.keys(errors).length > 0) {
    throw new AppError('Validation failed for login credentials.', 400, errors);
  }

  return { email, password };
}

/**
 * Validates create or partial update input for a WorkItem.
 */
export function validateWorkItemInput(body = {}, { isUpdate = false } = {}) {
  const errors = {};
  const sanitized = {};

  if (!isUpdate || body.title !== undefined) {
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    if (title.length < 3 || title.length > 120) {
      errors.title = 'Title must be between 3 and 120 characters.';
    } else {
      sanitized.title = title;
    }
  }

  if (!isUpdate || body.description !== undefined) {
    const description = typeof body.description === 'string' ? body.description.trim() : '';
    if (description.length < 5 || description.length > 2000) {
      errors.description = 'Description must be between 5 and 2000 characters.';
    } else {
      sanitized.description = description;
    }
  }

  if (body.type !== undefined) {
    if (!WORK_ITEM_TYPES.includes(body.type)) {
      errors.type = `Type must be one of: ${WORK_ITEM_TYPES.join(', ')}.`;
    } else {
      sanitized.type = body.type;
    }
  }

  if (body.priority !== undefined) {
    if (!WORK_ITEM_PRIORITIES.includes(body.priority)) {
      errors.priority = `Priority must be one of: ${WORK_ITEM_PRIORITIES.join(', ')}.`;
    } else {
      sanitized.priority = body.priority;
    }
  }

  if (body.status !== undefined) {
    if (!WORK_ITEM_STATUSES.includes(body.status)) {
      errors.status = `Status must be one of: ${WORK_ITEM_STATUSES.join(', ')}.`;
    } else {
      sanitized.status = body.status;
    }
  }

  if (body.serviceName !== undefined) {
    const serviceName = typeof body.serviceName === 'string' ? body.serviceName.trim() : '';
    if (serviceName.length > 80) {
      errors.serviceName = 'Service name cannot exceed 80 characters.';
    } else {
      sanitized.serviceName = serviceName || 'Core Platform';
    }
  }

  if (body.assigneeName !== undefined) {
    const assigneeName = typeof body.assigneeName === 'string' ? body.assigneeName.trim() : '';
    if (assigneeName.length > 80) {
      errors.assigneeName = 'Assignee name cannot exceed 80 characters.';
    } else {
      sanitized.assigneeName = assigneeName || 'Unassigned';
    }
  }

  if (body.dueDate !== undefined) {
    if (body.dueDate === null || body.dueDate === '') {
      sanitized.dueDate = null;
    } else {
      const parsed = new Date(body.dueDate);
      if (Number.isNaN(parsed.getTime())) {
        errors.dueDate = 'Due date must be a valid ISO date.';
      } else {
        sanitized.dueDate = parsed;
      }
    }
  }

  if (Object.keys(errors).length > 0) {
    throw new AppError('Validation failed for work item.', 400, errors);
  }

  if (isUpdate && Object.keys(sanitized).length === 0) {
    throw new AppError('Provide at least one valid field to update.', 400);
  }

  return sanitized;
}

/**
 * Validates a resolution or activity note message.
 */
export function validateNoteInput(body = {}) {
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (message.length < 2 || message.length > 1000) {
    throw new AppError('Note message must be between 2 and 1000 characters.', 400, {
      message: 'Note message must be between 2 and 1000 characters.',
    });
  }
  return { message };
}
