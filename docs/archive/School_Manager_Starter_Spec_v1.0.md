# School Manager — Starter Specification v1.0

**Status:** Product requirements agreed during brainstorming  
**Date:** 19 November 2026  
**Audience:** Codex / implementation team  
**Purpose:** Establish a small, dependable starting scope for implementation. This is a product specification, **not** a finished technical design.

## 1. Product goal and scope

School Manager is a platform for one educational organization that manages multiple schools. Its primary purpose is to create and manage lessons and other events, expected participation (registration), actual participation (attendance), personal/public calendars, and notifications.

The first intended context is educational institutions such as ITS foundations in the Marche region, Italy, but the event model must also support conferences, meetings, and other activities.

Deliver a **desktop web application** and a **mobile experience/application**. Mobile users should be able to manage or self-record attendance. Do not assume the implementation technology for mobile has been decided.

**Deliberate exclusions:** Multi-organization tenancy; elaborate organization hierarchies; an admin-specific calendar; unrelated school administration modules; payroll; grades; payments; messaging; speculative integrations. Do not add these without a new decision.

## 2. Organization, schools, users, and roles

- The installation serves **one organization** containing **many schools**.
- There is **one global account per user**, with the same login credentials across schools.
- A user may be associated with **zero, one, or multiple schools**.
- The user's role is assigned **separately in each school**. A teacher in School A might be a student in School B.
- Support **administrator-configured roles and permissions (RBAC)** at school scope.
- A **system administrator** has full authority across all schools.
- Event-specific organizers, professors, managers, and stewards can receive permissions to manage designated events; this need not create an additional general-purpose RBAC scope.
- Server-side authorization must enforce school boundaries. A role in School A grants no automatic administrative rights in School B.

### Event ownership

- A tree/event may be owned by **a school**, managed by its authorized school personnel and system administrators.
- The single central organization may also own **organization-wide events** (for example, conferences shared by schools), managed centrally.
- This does **not** introduce multi-organization support.

## 3. Event tree and access

### Tree

- Events are organized in a **nested tree**, without a fixed depth.
- A **branch** is a container that can hold branches and/or leaf events (for example: Course → Module → Lectures).
- A **leaf** is an actual, individually scheduled event (for example: a single lecture or a single conference).
- **Only leaves** have their own event schedule, registrations, attendance records, and operational attendance settings.
- Each lecture is its **own leaf**. Do **not** implement a single recurring leaf containing multiple lecture sessions.

### Visibility and participation access

Every branch or leaf has an access setting:

| Setting | Meaning |
| --- | --- |
| `OPEN` | The event is publicly visible and open to participation, including by people without School Manager accounts, subject to any explicitly configured advance-registration requirement. |
| `CLOSED` | Only authorized/registered participants and authorized event managers/admins may see or attend it. |
| `INHERIT` | Use the nearest ancestor with an explicit `OPEN` or `CLOSED` setting. |

- The **nearest explicitly configured ancestor** determines inherited access.
- Access can be overridden on a descendant.
- Public visitors can explore `OPEN` events without signing in.
- Being allowed to **discover an event** does not itself create a registration or an attendance record.
- A root with no explicit ancestor must have a defined effective default; **choose and document this during implementation planning** rather than silently inventing one.

## 4. Registration = expected participation

**Registration/enrollment describes who is expected or authorized to participate in a particular leaf event. It is not proof that they attended.**

An event can enable one or more registration methods:

1. **Manager enrollment:** An authorized person registers a participant.
2. **Self-enrollment:** A user registers themselves when the event permits it.
3. **Approval-based enrollment:** A user submits a request that an authorized organizer must approve or reject. A pending request is **not** an approved registration.

Registration policy can be configured per leaf. Some events require advance registration, while others allow unregistered attendance.

- **If advance registration is required:** attendance may be recorded **only for previously registered/approved participants**. A professor or steward **cannot** register or authorize a new person on the fly from the attendance interface. Enrollment management is a **separate action/workflow**.
- **If advance registration is not required:** both registered and unregistered eligible people may attend. Authorized operators may record an external visitor by entering their name, subject to reasonable identity/privacy safeguards.
- Open events may involve anonymous visitors, external identified participants, and registered account holders. Do not force a School Manager account merely to view an open event.
- The exact application process for external visitors requiring advance registration may be designed during implementation, but it must respect the same strict registration-before-attendance rule.

## 5. Attendance = actual participation

Attendance is always associated with a **leaf event** and represents effective participation. It is separate from registration.

### Independent configuration dimensions

| Dimension | Supported options |
| --- | --- |
| Who records it | Authorized manager/professor/steward; participant self-service; or both |
| Eligibility | Advance registration required; or registration not required |
| Recording detail | Presence only; or timestamped entry and exit |
| Validation | Automatically confirmed; or pending supervisor approval |

### Attendance rules

- On mobile, authorized staff can open an event roster and tap a participant to record **entry** and **exit**, or record presence for a presence-only event.
- Self-service attendance is supported. **NFC-assisted entry/exit** is a desired flow (for example, participant phone with a compatible reader/tablet); the exact NFC protocol, device compatibility, anti-fraud checks, and fallback must be validated before implementation. Do not assume all mobile devices can operate in the same NFC mode.
- When registration is not required, an authorized operator may enter an unregistered attendee's name and record attendance.
- Attendance may have **multiple entry/exit intervals** for the same person/event (e.g., enter, leave for lunch, return, leave). Preserve individual timestamps and the history of actions.
- Attendance may be **corrected by authorized personnel**. Corrections must be audited (actor, timestamp, original information, new information, and reason where applicable). Do not silently overwrite the original history.
- **Supervisor-validation mode:** self-recorded or manager-recorded attendance remains pending until an authorized supervisor approves it; otherwise it is confirmed immediately after normal eligibility checks.
- Recording attendance **must not** automatically enroll a participant.
- Prevent or flag impossible/duplicate event sequences rather than creating contradictory records silently. Exact handling of accidental duplicate taps is an implementation detail to specify and test.

### Example

A lecture leaf has 25 approved registrations (expected presence), but only 22 actually attend (actual presence). The difference must be reportable. A public conference might have unregistered attendees, so actual attendance may exceed advance registrations.

## 6. Recurrence and scheduling

- A leaf has its own scheduled date/time and can be edited independently.
- Provide **bulk/automatic creation of multiple leaf events** from a recurrence pattern (for example, 12 Monday lectures at 09:00–11:00).
- Generated occurrences are **individual leaf records**, not sessions hidden inside one leaf. Each receives its own enrollment and attendance state.
- Editing an individual generated leaf must not unintentionally change the others.
- Later changes to series-wide generation rules and more advanced exceptions are **not yet specified**; keep the first workflow simple and predictable.
- Handle local time zones and daylight-saving changes correctly for event schedules.

## 7. Calendar (initial version)

Implement **exactly two initial calendar views**:

- **My Calendar:** Events where the signed-in user is registered, or has direct event-management responsibilities. It should not be crowded with every public event.
- **Explore Calendar:** Other events the viewer is permitted to see, especially `OPEN` events. The public portion is accessible without login.

- Support basic date navigation and useful school/event filters.
- Available event actions and detail visibility depend on the user's role and event access.
- An admin calendar or other specialized calendars may be added later; do **not** build them in v1.0.

## 8. Notifications (initial version)

Channels:

- **In-app notifications** in the web and mobile experiences.
- **Mobile push notifications** where the selected mobile platform supports them.
- Email/SMS are out of the initial scope.

Triggers:

| Trigger | Primary recipient |
| --- | --- |
| Registration confirmed | Participant |
| Registration request pending review | Authorized manager/supervisor |
| Registration approved/rejected | Applicant |
| Event time/details changed | Registered participants |
| Event cancelled | Registered participants |
| Upcoming event reminder | Registered participants |

- Organizers can configure reminder lead time, defaulting to **24 hours before** the event.
- Users may disable optional reminders; material changes/cancellations should remain enabled.
- A notification cannot expose restricted-event details to an unauthorized recipient.

## 9. Required end-to-end behavior / acceptance checks

1. **School-scoped RBAC:** The same account can have different roles in two schools, and privileges do not bleed between them; system admins can manage both.
2. **Tree access:** A closed course branch makes child lectures closed unless one explicitly overrides access; anonymous visitors cannot see closed event details.
3. **Registration strictness:** An attendance-required-registration lecture accepts attendance only for previously approved registrants; operator attendance screens do not offer register-on-the-fly.
4. **Open walk-in:** A public conference can be viewed without an account; if its rules do not require advance registration, authorized staff can record an unregistered visitor's attendance.
5. **Expected vs actual:** Registration counts and attendance counts are stored and displayed separately.
6. **Multiple scans:** One participant can enter, exit, re-enter, and exit; timestamps remain accurate and independently retrievable.
7. **Corrections:** An authorized correction changes the effective attendance view while retaining a readable audit history.
8. **Approval:** A self-recorded check-in can be automatically valid for one event and require supervisor approval for another.
9. **Recurring creation:** Creating 12 weekly lectures results in 12 individual leaf events, independently editable.
10. **Calendars:** My Calendar shows relevant personal/managed events; Explore Calendar displays accessible events, including anonymous public events.
11. **Notifications:** Registration approvals, changes/cancellations, and configurable reminders produce the correct in-app/mobile notifications without leaking closed-event details.

## 10. Implementation approach for Codex

Build incrementally; do not attempt every feature in one task.

### Phase 0 — Design and foundation
- Inspect or establish repository conventions and agree on technical stack; set up development environment, database, authentication approach, test approach, and minimal application shell.
- Produce a short **technical plan** and identify only implementation-blocking ambiguities. Avoid adding unrelated features.

### Phase 1 — Schools, users, permissions, event tree
- Single-organization configuration, school management, shared user accounts, school-scoped RBAC, system-admin override.
- Branch/leaf CRUD; event ownership; effective access calculation; public/private event detail permissions.

### Phase 2 — Registration and calendars
- Three enrollment methods; approval states; strict registration policy for leaves.
- My Calendar and Explore Calendar, including anonymous public exploration.

### Phase 3 — Attendance
- Managed attendance and self-service flows; presence and entry/exit; repeated intervals; strict enrollment checks; approval; corrections and audit trail.
- Provide mobile-capable attendance screens. Demonstrate a simulated self-service check-in before committing to an NFC transport.

### Phase 4 — Scheduling tools and notifications
- Bulk-generation of individual leaves using a recurrence pattern.
- In-app notifications, configurable reminders, and mobile push integration consistent with the chosen mobile platform.

### Phase 5 — NFC integration and hardening
- Validate real devices and NFC interaction model; integrate where compatible.
- Strengthen security, privacy, reporting, accessibility, observability, and deployment readiness.

### Engineering guardrails
- Model access control and enrollment validation on the **server**, not only the client.
- Avoid conflating event registration with attendance, and avoid conflating branch containers with scheduled leaf events.
- Keep durable attendance history; design correction/audit behavior before writing attendance persistence.
- Define test cases for access inheritance, school RBAC, strict eligibility, multiple entry/exit, and approval transitions.
- Prefer a small modular system over speculative distributed architecture.
- Do not silently decide undefined product policies. List the question and propose the simplest safe default for review.

## 11. Decisions intentionally left for technical planning

These do **not** reopen the product brainstorming; they are technical choices for Codex to propose and have reviewed:

- Web/backend/database/mobile framework and authentication provider.
- Root access-policy default when no ancestor supplies an explicit setting.
- Exact identity and anti-abuse mechanism for external attendees and self-service NFC.
- Duplicate-tap handling, attendance correction workflow details, and reporting rules for unmatched entry/exit records.
- Push-notification delivery provider, deployment/hosting environment, operational retention/privacy policies.

## 12. Suggested initial Codex instruction

> Read `School_Manager_Starter_Spec_v1.0.md` as the product source of truth. Do not implement everything at once. First propose a concise technical architecture and a Phase 0–1 implementation plan, including data entities, permission boundaries, test strategy, and a list of blocking decisions. Clearly mark proposals versus confirmed requirements. Do not introduce multi-organization tenancy, a recurring-session leaf model, extra calendars, or registration-on-the-fly during attendance. Wait for approval of the plan before writing broad application code.
