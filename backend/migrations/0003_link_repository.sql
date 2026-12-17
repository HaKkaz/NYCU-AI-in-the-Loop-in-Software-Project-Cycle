-- A PR number and decision slug are unique only within their source.
-- All v2 links came from the offline CP2 dataset. Keep their ids and events.
ALTER TABLE link ADD COLUMN repo TEXT NOT NULL COLLATE NOCASE DEFAULT 'snapshot';

DROP INDEX uq_link_active_pair;
CREATE UNIQUE INDEX uq_link_active_pair ON link (repo, decision_id, pr_number)
WHERE status <> 'withdrawn';
