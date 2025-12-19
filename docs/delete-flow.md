# Server-authoritative delete flows (sequence + pseudocode)

All flows preserve:
- Admin audit logging (admin_audit)
- Idempotence
- Use DB-side wipe function admin_vault.wipe_recipient_messages(target_user UUID) where possible

1) Screenshot-triggered delete (real-time)
Sequence:
Client -> Backend: screenshot event (session_id, signals)
Backend -> DB: mark screenshot_events row, evaluate policy
If policy triggers immediate removal:
Backend -> DB: CALL admin_vault.wipe_recipient_messages(recipient_id)
DB -> DB: overwrite recipient encrypted_payloads + set recipient_deleted_at
DB -> DB: INSERT admin_audit (action='screenshot_delete', target=...)
Backend -> Client/Worker: ack

Pseudocode:
if event.score > threshold:
  db.begin()
  db.insert('screenshot_events', {...})
  db.execute('SELECT admin_vault.wipe_recipient_messages($1)', [recipient_id])
  db.commit()

2) 48-hour inactivity delete (periodic worker)
Sequence:
Scheduler -> Worker: run periodic job
Worker -> DB: find users with last_active_at < now() - interval '48 hours'
For each user:
  Worker -> DB: CALL admin_vault.wipe_recipient_messages(user_id)
  Worker -> DB: CALL admin_vault.invalidate_user_sessions(user_id)
  Worker -> DB: INSERT admin_audit (action='inactivity_delete', target=...)

Pseudocode:
users = db.query("SELECT id FROM users WHERE last_active_at < now() - interval '48 hours'")
for u in users:
  acquire_advisory_lock(u.id)   # prevent concurrent wipes
  db.execute('SELECT admin_vault.wipe_recipient_messages($1)', [u.id])
  db.execute('SELECT admin_vault.invalidate_user_sessions($1)', [u.id])
  db.insert('admin_audit', {...})
  release_advisory_lock(u.id)

3) Manual admin delete (on-demand)
Sequence:
Admin UI -> Backend: request delete user X (manual)
Backend (authz) -> DB: CALL admin_vault.wipe_recipient_messages(user_id)
DB -> DB: mark recipient_deleted_at and audit
Backend -> Admin UI: success

Pseudocode:
if user_is_authorized_admin:
  db.execute('SELECT admin_vault.wipe_recipient_messages($1)', [target_user])
  db.insert('admin_audit', {...})

Security notes:
- Wiping overwrites ciphertext to minimize recoverability, but cannot guarantee physical media erasure.
- Admin-encrypted copies (admin_encrypted_copy) are controlled separately; include admin_deleted_at when admin chooses to remove admin copy.
- Avoid storing plaintext keys anywhere in the app logs or DB.