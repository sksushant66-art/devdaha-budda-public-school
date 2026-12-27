export const categories = ['Road Damage','Waste Management','Drainage','Water Leakage','Streetlight','Public Infrastructure','Other'];
export const statuses = ['submitted','under_review','in_progress','resolved','rejected'];
export const statusLabel = s => ({submitted:'Submitted',under_review:'Under review',in_progress:'In progress',resolved:'Resolved',rejected:'Rejected'}[s] || s);
