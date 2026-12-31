# Firebase Realtime Database setup

The shared tournament-group feature uses Firebase Authentication and Realtime Database.

## Firebase project checklist

1. Enable **Authentication → Sign-in method → Google**.
2. Create **Realtime Database** in the Firebase project. The database region is fixed after creation.
3. In **Realtime Database → Data**, copy the complete database URL.
4. In the app's cloud-sync settings, save the Firebase Web configuration for the same project. It must include the exact `databaseURL` copied in step 3, in addition to `apiKey`, `authDomain`, `projectId`, and `appId`.
5. Open **Realtime Database → Rules**, replace the editor contents with `database.rules.json` from this repository, then publish.
6. Sign in with Google on the organizer device, open a tournament, and create its group code.
7. On a second device/account, sign in with Google and join using the 10-character invitation code.

Do not use Test mode or publish permissive rules.

## Security model

- The root database denies reads and writes by default.
- Each authenticated account can access only its own `eftm_users/{uid}` branch.
- A group is readable only by its organizer and members.
- Only the organizer can create or update the shared group snapshot, tournament, and player data.
- A member can add only their own UID when the invitation record matches both the group's organizer UID and tournament ID.
- A member can remove only their own membership record. The organizer can manage group membership.
- Invitation records can be read by signed-in users who know the code; only the organizer who owns an invitation can create, update, or delete it.

Invitation codes should be treated as private. Share them only with the intended participants.

## Deploy rules with Firebase CLI (optional)

From the repository root, after selecting the correct Firebase project:

```sh
firebase deploy --only database
```

The rules are not active until published to the Firebase project used by the app. Publishing rules alone does not connect the app: the app's Firebase configuration must point to the same project and exact Realtime Database URL.
