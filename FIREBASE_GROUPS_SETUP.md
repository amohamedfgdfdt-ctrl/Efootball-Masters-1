# Firebase Realtime Database setup

The tournament group feature uses Firebase Authentication and Realtime Database.

## Before enabling groups
1. In Firebase Console, enable the Google sign-in provider under Authentication.
2. Open Realtime Database → Rules.
3. Publish the rules from `database.rules.json` in this repository.
4. Keep the Firebase config saved in the app's cloud-sync settings on each device.
5. Sign in with Google on the organizer device, open a tournament, and create its group code.
6. Friends sign in with Google on their own devices and enter the 10-character code.

## Security model
- Each account can read/write only its own `eftm_users/{uid}` data.
- Only authenticated group members can read a group's shared tournament and player snapshots.
- Only the tournament organizer can write the shared tournament.
- A member can add only their own UID to a group after presenting its invite code.
- Invite codes are random 10-character values. Treat them like private invitations.

## Deploy rules with Firebase CLI
From the repository root, after selecting the correct Firebase project:
```sh
firebase deploy --only database
```

The rules are not active until they are published to the Firebase project used by the app. Do not enable the group feature against permissive test rules in production.
