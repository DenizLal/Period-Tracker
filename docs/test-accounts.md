# AllTrack web test accounts

Sign in as `alltrack` and choose **Invite a tester** on the welcome screen or in Settings. Give each tester a separate username. Save each generated password in a password manager before leaving the screen. The site cannot show it again. There is no self-service password reset. The person issuing the invitation sees the initial password. Use fictional data during testing.

The web build uses an online diary. Wait for **Synced** before closing the page or changing devices. Reopen or refresh on the second device. If another device has saved changes, export your unsynced copy before reloading. Reconcile any missing entries manually. Restoring a file replaces the whole diary.

To move an earlier local diary, open the original browser and site as the owner. Select **Import previous device data** once. The browser copy stays on that device. Importing it again can replace newer entries.

## Migration

Each tester should choose **Export backup** in Settings before the test ends. Keep the downloaded JSON private. It contains readable entries. To verify it, use **Restore backup** under the same username. The current native build does not yet include this importer.

The UTF-8 envelope contains `format` equal to `alltrack-1`, normalized `name`, ISO timestamp `exportedAt` and `diary` with integer `version` 1 and `state` matching the persisted store in src/state/store.ts. A future importer should validate the format and account, migrate older schemas before applying data, and ask before replacing any entries. The name in a file is editable and cannot authenticate the uploader.

## Hosting

The Vercel web build enables EXPO_PUBLIC_ACCOUNT_SYNC. The server requires ALLTRACK_PASSWORD, ALLTRACK_SECRET and a private Blob store with BLOB_READ_WRITE_TOKEN. Keep the original ALLTRACK_SECRET safe. It derives storage paths, credential hashes and diary encryption keys. Changing or losing it without a migration makes existing accounts and diaries inaccessible. Server-side encryption allows the server to decrypt records. The service stores the latest revision only. Export regularly and monitor hosting quotas.
