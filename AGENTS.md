# Project Development Guidelines

## Version Control
- Keep the main branch in a stable and working state.
- Test application features before committing changes.
- Avoid rewriting published Git history.
- Never commit API keys, passwords, or private credentials.

## Avatar Management
- Keep avatar customization in one serializable configuration.
- Resolve active avatars separately for User A and User B.
- Maintain consistency when creating, saving, and editing avatars.

## User Data and Privacy
- Keep avatar and conversation storage scoped to the signed-in user.
- Prevent unauthorized access to another user's saved data.

## Application Maintenance
- Maintain independent translation controls for both users.
- Preserve existing functionality when introducing new features.
- Verify translation, speech recognition, audio playback, and authentication before deployment.