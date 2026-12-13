# Verification checklist

Start the backend and frontend using the root README.

From frontend, run:

```sh
npm install
npm run typecheck
npm run build
npm run smoke
```

The smoke test uses the Next.js API proxy on localhost:3000 by default. Set SMOKE_ORIGIN to another running demo URL if needed. It creates a uniquely named disposable zone, exercises authenticated CRUD and import/export, then deletes its own resources and logs out. Run only against the educational demo. This is an HTTP integration test, not a browser rendering test.

## Browser acceptance checks

- Open /login, sign in with the prefilled demo identity, refresh, sign out and verify redirect.
- Create a zone; edit its description; search/filter/sort/page the hosted zone list.
- Open the zone; create A, AAAA, CNAME, TXT, MX, NS, PTR, SRV and CAA records with valid values; verify errors for invalid values and CNAME conflicts.
- Edit a custom record, refresh, then delete it; confirm default NS/SOA records remain protected.
- Import a BIND file; download JSON and BIND; select custom records for bulk deletion.
- Verify desktop and narrow viewport layouts, focus states and dialogs.
- Toggle dark mode and refresh; verify keyboard shortcuts outside form fields.
- Stop the backend and verify an error state and retry behavior.
- Compare screenshots with the assignment's AWS reference at the same viewport; this project is an educational approximation, not a claim of pixel identity.

Record the actual test results before submission. Do not mark browser checks as passed without running them.
