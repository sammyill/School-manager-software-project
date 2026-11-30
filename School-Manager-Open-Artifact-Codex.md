# Developing School Manager with Open Artifact

An Open Artifact is a working prototype that lets reviewers try a business rule from more than one screen or role. In School Manager, a student can register for a lecture and a teacher can later record attendance. The student’s registration becomes visible to both people, while actual attendance stays unmarked until the teacher records it.

[Download the local starter](https://chatgpt.com/library?file_id=libfile_656911efa15c8191927da1ff5e87ef33&account_id=personal) · [Read the reusable Open Artifact convention](https://chatgpt.com/library?file_id=libfile_4550307960808191860d290bc368a359&account_id=personal)

## Run the existing prototype

Extract the starter ZIP. To try the demo immediately, open `school-manager/dist/index.html` in a browser. To develop it locally, open the `school-manager` folder in VS Code or Codex. With Node.js 24 and npm installed, run these commands from that folder.

```sh
npm ci
npm test
npm run build
```

Open or refresh `dist/index.html` after rebuilding. In this starter, switching demo users preserves the in-memory records. Refreshing the page resets the lecture so you can replay the scenario.

## How the simulation works

| Part | Responsibility |
| --- | --- |
| React UI in `app.jsx` | Display the current actor’s view, send asynchronous requests, and show the result or error. |
| Simulated API in `server.mjs` | Receive a browser `Request`, check the actor and business rules, update shared records on success, and return a `Response`. |
| Tests in `test/` | Send requests to the same handler the UI uses. Check accepted actions, rejected actions, and what the next read returns. |
| Build in `build.mjs` | Bundle React, the interface, and the simulated backend into one HTML file for offline review. |

The starter models one lecture. As an experiment grows to several lectures or participants, give each entity a stable ID and derive each view from the shared records. Add browser persistence when a workflow needs to survive a reload.

## Copy-paste prompt for Codex

The local starter already demonstrates registration and attendance. The following prompt adds the calendar experiment.

```text
Work from the repository root. Read AGENTS.md, docs/Open-Artifact.md, and
docs/School_Manager_Starter_Spec_v1.0.md. Inspect the current prototype
and run its baseline tests.

Extend the existing lecture with My Calendar and Explore Calendar. Seed it
as explicitly OPEN, with student self-registration enabled, advance
registration required for attendance, and Luca assigned as its manager.

Keep the Open Artifact API boundary. React sends asynchronous requests to
the local handler. The handler owns permissions, validation, and shared
records. Query those records whenever either calendar or the roster loads.

Use these acceptance checks:
1. An anonymous visitor can discover the lecture in Explore and read its
   public details. The roster endpoint rejects anonymous access.
2. Mara finds the lecture in Explore and registers. It now appears in her
   My Calendar and disappears from her Explore results. Attendance is
   still unmarked.
3. Luca sees the lecture in My Calendar through his management assignment.
   His attempt to mark Mara present before she registers is rejected and
   preserves the roster state. After she registers, the same action succeeds.
4. Switching demo users preserves the shared records. Refreshing resets the
   fixture so a reviewer can repeat the scenario.

Preserve the existing roster workflow. Test calendar membership and access
through the simulated API. Run npm test and npm run build. Report what
passed and give a short browser walkthrough for both roles.
```

## Continue between this project and GitHub

Keep editable source, the lockfile, tests, and the specifications in Git. The starter includes a `.gitignore` for dependencies and generated output. The README includes the commands for initializing a local repository and pushing it to your chosen GitHub remote.

When moving an experiment between local Codex and this ChatGPT project, record the branch and commit. Open that revision through the connected repository or attach its updated source. This gives the next session the same code and acceptance checks you used locally.
