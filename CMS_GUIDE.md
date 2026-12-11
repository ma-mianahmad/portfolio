# Content editing and publishing

The site uses [Pages CMS](https://app.pagescms.org/) to edit the existing JSON and Markdown files. Routine edits do not require changes to the site UI.

## Set up Pages CMS

1. Push the `mianos-v2` development branch to the authorized GitHub repository. This workspace has not connected Pages CMS or changed repository permissions.
2. Sign in to Pages CMS with GitHub, select the portfolio repository, and open the `mianos-v2` branch. Grant access only to the portfolio repository.
3. Use the sections in the CMS sidebar to edit the profile, achievements, product areas, career, projects, articles, and “What’s New?” settings.
4. Keep new records unpublished until their details and any employer-specific claims are approved. Unpublished records are excluded from the generated site, but repository files and Git history may still be visible to repository collaborators or the public.

## Content and media

- Article files live in `src/content/articles`. Their filenames determine their public slugs; existing article filenames and legacy paths are protected from CMS rename/delete operations.
- Structured content is stored in the `src/data` JSON files. Use unique lowercase slugs and exact project slugs for relationships. The build rejects duplicate IDs, missing relationships, invalid URLs, and malformed content.
- Upload approved images through the Images library. They are stored under `public/media` and referenced as `/media/...`. Add meaningful alternative text.
- Upload only an approved public PDF CV through the Documents library. It is stored under `public/files` and referenced as `/files/...`.
- Do not add unapproved metrics, private CV details, internal employer material, or a generated portrait. Keep private drafts and assets outside the repository.

## Preview, deployment, and rollback

Saving in Pages CMS creates a Git commit on the selected branch. The `Validate and deploy portfolio` workflow runs the type/content check and static build on pushes and pull requests. The production deploy job is limited to `main` and stays disabled unless the repository variable `ENABLE_PRODUCTION_DEPLOY` is explicitly set to `true`.

Do not set that variable or switch the GitHub Pages source until the owner has approved go-live. Before enabling production, configure the `github-pages` environment with any desired required reviewers. To preview locally, run `npm ci`, `npm run check`, and `npm run build`; use `npm run dev -- --host 127.0.0.1` for the local site.

To undo a content edit, revert its Git commit and let the checks pass again. Do not put confidential material in a commit with the expectation that a later revert will erase it from history.
