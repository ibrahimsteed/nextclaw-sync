# 0.2.13 — Community review compliance for the Scan button

No behavior change. The hidden file input behind the Scan button is now
hidden by a stylesheet class instead of an inline style, and the input
and the decode canvas are created with Obsidian's `createEl` helper.
This clears the `obsidianmd/no-static-styles-assignment` error and the
`prefer-create-el` warnings that the community plugin review reported
for 0.2.12.

Scan, decode, fill and notice behavior is unchanged: re-verified on
desktop (match / no-code / wrong-format paths, hidden input confirmed)
and on an Android emulator (stub paths plus a real camera round-trip).

Regression suite: 692 passing, 0 failing.

# 0.2.12 — Fill in account credentials by scanning a QR code

## Scan button in the account settings

A new "Scan" button below the password row opens the system camera so a
customer can point it at the QR code image we send them. The code carries
the account in the form `nextclaw-sync:v1:<username>:<password>`; on a
successful scan both fields are filled and saved through exactly the same
path as typing them by hand, and a notice confirms the username only.

- The camera photo is decoded at several downscaled sizes until a code is
  found, so full-resolution phone photos work without manual resizing.
- If no code is recognized, or the code is not a NextClaw account code, a
  distinct notice explains what to retry; nothing is filled in.
- Cancelling the camera changes nothing.
- On desktop the `capture` hint is ignored by the OS, so the same button
  opens an image file picker instead — scanning a saved QR image works
  there too.
- The password is never shown in notices or logs. The QR image itself
  encodes the app password, so treat it like a credential.

Verified on desktop, an Android emulator and a physical iPad (real camera
round-trips, plus the no-code and wrong-format error paths).

# 0.2.11 — Correct account address auto-fill; username shown as plain text

This release combines two changes. (0.2.10 was tagged but never distributed;
its change is included here.)

## Account address template matches the hosted vault layout

The server address auto-filled for a NextClaw account now includes the
`data/` path segment:

```
https://cloud.nextclaw.chat/remote.php/dav/files/<username>/data/Documents
```

On the NextClaw host, the Nextcloud Files Desktop sync root is
`/home/ctyun/customers/<username>` and the vault lives at
`<sync root>/data/Documents/ObsidianVault_Math`. With the previous template
(`.../files/<username>/Documents`) the synced vault landed one level too
high, so users had to edit the address by hand. The new template fills in
the correct address directly; the remote folder stays `ObsidianVault_Math`.

The address field remains editable, and an address you changed yourself is
never overwritten when the username changes. The read-only demo vault and
other WebDAV servers are unaffected.

## Username field is no longer masked

The username input on the settings page is now plain text. The username is
an account identifier, not a secret, and masking it made it hard to verify
while typing. The password field keeps its mask and show/hide toggle.

The cross-vault session cookie fix from 0.2.9 is included.

Regression suite: 683 passing, 0 failing.