import dotenv from 'dotenv';
import { connectDB, disconnectDB } from './config/db.js';
import { User } from './models/User.js';
import { WorkItem } from './models/WorkItem.js';

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/opsboard';

async function seedDatabase() {
  await connectDB(MONGO_URI);

  await WorkItem.deleteMany({});
  await User.deleteMany({});

  const leadUser = await User.create({
    name: 'Praneeta P K',
    email: 'praneeta@opsboard.dev',
    password: 'Password123!',
    role: 'lead',
  });

  const engineerUser = await User.create({
    name: 'Alex Rivera',
    email: 'alex@opsboard.dev',
    password: 'Password123!',
    role: 'engineer',
  });

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  const sampleItems = [
    {
      title: 'Investigate elevated 502 error rate on API Gateway',
      description:
        'Upstream health checks timed out intermittently in us-east-1 during peak traffic. Verify NGINX keepalive timeout and pod readiness probes.',
      type: 'incident',
      priority: 'critical',
      status: 'open',
      serviceName: 'API Gateway',
      assigneeName: 'Praneeta P K',
      dueDate: new Date(now + dayMs),
      createdBy: leadUser._id,
      notes: [
        {
          author: leadUser._id,
          authorName: leadUser.name,
          message: 'Incident opened after alert threshold exceeded 2% 502 responses over 5 minutes.',
        },
      ],
    },
    {
      title: 'Rotate staging TLS wildcard certificates',
      description:
        'Replace expiring staging certificates across ingress controllers and verify automated renewal job logs.',
      type: 'task',
      priority: 'high',
      status: 'in_progress',
      serviceName: 'Edge Ingress',
      assigneeName: 'Alex Rivera',
      dueDate: new Date(now + 2 * dayMs),
      createdBy: engineerUser._id,
      notes: [
        {
          author: engineerUser._id,
          authorName: engineerUser.name,
          message: 'Generated CSR and verified staging DNS-01 challenge propagation.',
        },
      ],
    },
    {
      title: 'Add MongoDB compound index on work item status and priority',
      description:
        'Improve dashboard filter query latency by indexing status, priority, and type fields on the WorkItem collection.',
      type: 'task',
      priority: 'medium',
      status: 'resolved',
      serviceName: 'OpsBoard DB',
      assigneeName: 'Praneeta P K',
      dueDate: new Date(now - dayMs),
      resolvedAt: new Date(now - 6 * 60 * 60 * 1000),
      createdBy: leadUser._id,
      notes: [
        {
          author: leadUser._id,
          authorName: leadUser.name,
          message: 'Verified explain() plan uses IXSCAN on filtered queries. Marked resolved.',
        },
      ],
    },
    {
      title: 'Memory spike on background telemetry worker',
      description:
        'Worker container memory climbed to 88% after batch size increased. Profile heap retention and cap concurrent batches.',
      type: 'incident',
      priority: 'high',
      status: 'in_progress',
      serviceName: 'Telemetry Worker',
      assigneeName: 'Alex Rivera',
      dueDate: new Date(now + dayMs),
      createdBy: leadUser._id,
      notes: [
        {
          author: engineerUser._id,
          authorName: engineerUser.name,
          message: 'Reduced batch concurrency from 32 to 12 while collecting heap snapshot.',
        },
      ],
    },
    {
      title: 'Audit IAM service account permissions for CI runner',
      description:
        'Ensure deployment runner uses least-privilege artifact push permissions across staging and production buckets.',
      type: 'task',
      priority: 'low',
      status: 'open',
      serviceName: 'CI/CD Pipeline',
      assigneeName: 'Unassigned',
      dueDate: new Date(now + 5 * dayMs),
      createdBy: engineerUser._id,
      notes: [
        {
          author: engineerUser._id,
          authorName: engineerUser.name,
          message: 'Created task with low priority for weekly security hygiene review.',
        },
      ],
    },
    {
      title: 'Webhook delivery delay for billing event notifications',
      description:
        'Retry queue backed up for 12 minutes due to downstream partner rate limiting. Confirm exponential backoff jitter.',
      type: 'incident',
      priority: 'medium',
      status: 'resolved',
      serviceName: 'Billing Webhooks',
      assigneeName: 'Praneeta P K',
      dueDate: new Date(now - 2 * dayMs),
      resolvedAt: new Date(now - 24 * 60 * 60 * 1000),
      createdBy: leadUser._id,
      notes: [
        {
          author: leadUser._id,
          authorName: leadUser.name,
          message: 'Enabled jittered backoff and drained backlog cleanly.',
        },
      ],
    },
  ];

  await WorkItem.insertMany(sampleItems);

  console.log('Seeded OpsBoard database with 2 users and 6 work items.');
  console.log('Demo Lead Login: praneeta@opsboard.dev / Password123!');
  console.log('Demo Engineer Login: alex@opsboard.dev / Password123!');

  await disconnectDB();
}

seedDatabase().catch(async (error) => {
  console.error('Failed to seed database:', error);
  await disconnectDB();
  process.exit(1);
});
