<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep avatar customization in one serializable configuration and resolve active avatars separately for each speaker; this preserves save/edit consistency without coupling User A and User B.
- Keep prototype avatar and conversation storage scoped to the signed-in demo identity; this prevents one identity reading another identity's saved data.
